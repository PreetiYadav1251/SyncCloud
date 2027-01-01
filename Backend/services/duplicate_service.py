import json
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text

from database import engine


# ============================================================
# CREATE TRANSFER LOG
# ============================================================

def write_log(conn, job_id, item_id, message):

    conn.execute(
        text("""
            INSERT INTO public.transfer_logs (
                id,
                transfer_job_id,
                transfer_item_id,
                level,
                message,
                created_at
            )
            VALUES (
                :id,
                :job_id,
                :item_id,
                'info',
                :message,
                NOW()
            )
        """),
        {
            "id": uuid4(),
            "job_id": job_id,
            "item_id": item_id,
            "message": message,
        }
    )


# ============================================================
# PAUSE JOB WHEN DUPLICATE IS DETECTED
# ============================================================

def pause_for_duplicate(
    job_id,
    item_id,
    worker_id,
    duplicates,
):

    if not isinstance(duplicates, list) or not duplicates:
        raise ValueError(
            "Duplicate matches are required."
        )

    with engine.begin() as conn:

        # Lock and validate worker ownership.

        job = conn.execute(
            text("""
                SELECT id
                FROM public.transfer_jobs
                WHERE id = :job_id
                  AND status = 'running'
                  AND worker_id = :worker_id
                  AND lease_expires_at > clock_timestamp()
                  AND transfer_mode = 'copy'
                  AND duplicate_policy = 'ask'
                  AND pause_requested = FALSE
                  AND cancel_requested = FALSE
                FOR UPDATE
            """),
            {
                "job_id": job_id,
                "worker_id": worker_id,
            }
        ).mappings().first()

        if not job:
            raise RuntimeError(
                "Worker does not own an active job lease."
            )

        # Save duplicate information.

        result = conn.execute(
            text("""
                UPDATE public.transfer_items

                SET
                    duplicate_matches =
                        CAST(:duplicates AS JSONB),

                    duplicate_detected_at = NOW(),
                    duplicate_decision = NULL,
                    duplicate_decided_at = NULL,
                    updated_at = NOW()

                WHERE id = :item_id
                  AND transfer_job_id = :job_id
                  AND status = 'pending'
                  AND duplicate_decision IS NULL
                  AND checkpoint = '{}'::jsonb
                  AND transferred_bytes = 0
                  AND destination_provider_file_id IS NULL
                  AND destination_file_id IS NULL
                  AND source_deleted_at IS NULL
            """),
            {
                "job_id": job_id,
                "item_id": item_id,
                "duplicates": json.dumps(duplicates),
            }
        )

        if result.rowcount != 1:
            raise RuntimeError(
                "Transfer item cannot be paused."
            )

        # Pause the job and release the worker lease.

        result = conn.execute(
            text("""
                UPDATE public.transfer_jobs

                SET
                    status = 'paused',
                    pause_reason = 'duplicate_decision',
                    worker_id = NULL,
                    heartbeat_at = NULL,
                    lease_expires_at = NULL,
                    updated_at = NOW()

                WHERE id = :job_id
                  AND worker_id = :worker_id
                  AND status = 'running'
                  AND lease_expires_at > clock_timestamp()
                  AND pause_requested = FALSE
                  AND cancel_requested = FALSE
            """),
            {
                "job_id": job_id,
                "worker_id": worker_id,
            }
        )

        if result.rowcount != 1:
            raise RuntimeError(
                "Unable to pause transfer job."
            )

        write_log(
            conn,
            job_id,
            item_id,
            "Duplicate content detected. "
            "Waiting for user decision."
        )

    return {
        "success": True,
        "job_id": str(job_id),
        "item_id": str(item_id),
        "status": "paused",
        "pause_reason": "duplicate_decision",
        "duplicate_count": len(duplicates),
    }


# ============================================================
# GET PENDING DUPLICATE DECISIONS
# ============================================================

def get_pending_duplicates(job_id, user_id):

    with engine.begin() as conn:

        job = conn.execute(
            text("""
                SELECT
                    id,
                    status,
                    pause_reason
                FROM public.transfer_jobs
                WHERE id = :job_id
                  AND user_id = :user_id
                FOR SHARE
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
            }
        ).mappings().first()

        if not job:
            raise HTTPException(
                404,
                "Transfer job not found."
            )

        duplicates = conn.execute(
            text("""
                SELECT
                    ti.id AS item_id,
                    ti.file_name,
                    ti.file_size,
                    ti.relative_path,
                    ti.duplicate_matches,
                    ti.duplicate_detected_at,
                    ti.duplicate_decision

                FROM public.transfer_items ti

                JOIN public.transfer_jobs tj
                    ON tj.id = ti.transfer_job_id

                WHERE tj.id = :job_id
                  AND tj.user_id = :user_id
                  AND tj.status = 'paused'
                  AND tj.pause_reason = 'duplicate_decision'
                  AND tj.cancel_requested = FALSE
                  AND ti.status = 'pending'
                  AND ti.duplicate_detected_at IS NOT NULL
                  AND ti.duplicate_decision IS NULL
                  AND jsonb_array_length(
                      ti.duplicate_matches
                  ) > 0

                ORDER BY
                    ti.duplicate_detected_at,
                    ti.id
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
            }
        ).mappings().all()

        return {
            "job_id": str(job_id),
            "status": job["status"],
            "pause_reason": job["pause_reason"],
            "duplicates": [
                dict(item) for item in duplicates
            ],
            "count": len(duplicates),
        }


# ============================================================
# RESUME OR COMPLETE JOB AFTER DECISION
# ============================================================

def resume_after_decision(conn, job_id):

    counts = conn.execute(
        text("""
            SELECT
                COUNT(*) AS total_items,

                COUNT(*) FILTER (
                    WHERE status = 'pending'
                      AND duplicate_detected_at IS NOT NULL
                      AND duplicate_decision IS NULL
                ) AS waiting_items,

                COUNT(*) FILTER (
                    WHERE status = 'skipped'
                ) AS skipped_items,

                COUNT(*) FILTER (
                    WHERE status = 'completed'
                ) AS completed_items,

                COUNT(*) FILTER (
                    WHERE status = 'failed'
                ) AS failed_items,

                COUNT(*) FILTER (
                    WHERE status NOT IN (
                        'completed',
                        'skipped'
                    )
                ) AS unfinished_items

            FROM public.transfer_items
            WHERE transfer_job_id = :job_id
        """),
        {"job_id": job_id}
    ).mappings().one()

    if counts["waiting_items"] > 0:
        next_status = "paused"
        pause_reason = "duplicate_decision"

    elif (
        counts["total_items"] > 0
        and counts["unfinished_items"] == 0
    ):
        next_status = "completed"
        pause_reason = None

    else:
        next_status = "pending"
        pause_reason = None

    result = conn.execute(
        text("""
            UPDATE public.transfer_jobs

            SET
                status = CAST(:status AS VARCHAR),
                pause_reason = :pause_reason,
                skipped_files = :skipped_files,
                worker_id = NULL,
                heartbeat_at = NULL,
                lease_expires_at = NULL,

                completed_at = CASE
                    WHEN CAST(:status AS VARCHAR) = 'completed'
                    THEN NOW()
                    ELSE NULL
                END,

                updated_at = NOW()

            WHERE id = :job_id
              AND status = 'paused'
              AND pause_reason = 'duplicate_decision'
              AND worker_id IS NULL
              AND pause_requested = FALSE
              AND cancel_requested = FALSE
        """),
        {
            "job_id": job_id,
            "status": next_status,
            "pause_reason": pause_reason,
            "skipped_files": counts["skipped_items"],
        }
    )

    if result.rowcount != 1:
        raise HTTPException(
            409,
            "Transfer job state has changed."
        )

    return next_status


# ============================================================
# SUBMIT USER DUPLICATE DECISION
# ============================================================

def submit_duplicate_decision(
    job_id,
    item_id,
    user_id,
    decision,
):

    if decision not in ("skip", "proceed"):
        raise HTTPException(
            400,
            "Decision must be skip or proceed."
        )

    with engine.begin() as conn:

        # Lock the job to prevent simultaneous decisions.

        job = conn.execute(
            text("""
                SELECT
                    id,
                    status,
                    pause_reason,
                    worker_id,
                    pause_requested,
                    cancel_requested,
                    transfer_mode,
                    duplicate_policy

                FROM public.transfer_jobs

                WHERE id = :job_id
                  AND user_id = :user_id

                FOR UPDATE
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
            }
        ).mappings().first()

        if not job:
            raise HTTPException(
                404,
                "Transfer job not found."
            )

        item = conn.execute(
            text("""
                SELECT
                    id,
                    status,
                    duplicate_matches,
                    duplicate_decision,
                    duplicate_detected_at,
                    transferred_bytes,
                    checkpoint,
                    destination_provider_file_id,
                    destination_file_id,
                    source_deleted_at

                FROM public.transfer_items

                WHERE id = :item_id
                  AND transfer_job_id = :job_id

                FOR UPDATE
            """),
            {
                "job_id": job_id,
                "item_id": item_id,
            }
        ).mappings().first()

        if not item:
            raise HTTPException(
                404,
                "Transfer item not found."
            )

        # Repeated identical requests are harmless.

        if item["duplicate_decision"] == decision:
            return {
                "success": True,
                "job_id": str(job_id),
                "item_id": str(item_id),
                "decision": decision,
                "job_status": job["status"],
                "item_status": item["status"],
                "already_decided": True,
            }

        if item["duplicate_decision"] is not None:
            raise HTTPException(
                409,
                "A different decision has already been saved."
            )

        if (
            job["status"] != "paused"
            or job["pause_reason"] != "duplicate_decision"
            or job["worker_id"] is not None
            or job["pause_requested"]
            or job["cancel_requested"]
            or job["transfer_mode"] != "copy"
            or job["duplicate_policy"] != "ask"
        ):
            raise HTTPException(
                409,
                "Job is not waiting for a duplicate decision."
            )

        if (
            item["status"] != "pending"
            or item["duplicate_detected_at"] is None
            or not item["duplicate_matches"]
            or item["checkpoint"] != {}
            or item["transferred_bytes"] != 0
            or item["destination_provider_file_id"] is not None
            or item["destination_file_id"] is not None
            or item["source_deleted_at"] is not None
        ):
            raise HTTPException(
                409,
                "Item is not waiting for a duplicate decision."
            )

        item_status = (
            "skipped"
            if decision == "skip"
            else "pending"
        )

        conn.execute(
            text("""
                UPDATE public.transfer_items

                SET
                    duplicate_decision = :decision,
                    duplicate_decided_at = NOW(),
                    status = :item_status,

                    completed_at = CASE
                        WHEN :decision = 'skip'
                        THEN NOW()
                        ELSE NULL
                    END,

                    updated_at = NOW()

                WHERE id = :item_id
                  AND transfer_job_id = :job_id
            """),
            {
                "job_id": job_id,
                "item_id": item_id,
                "decision": decision,
                "item_status": item_status,
            }
        )

        write_log(
            conn,
            job_id,
            item_id,
            f"User selected duplicate decision: {decision}."
        )

        next_status = resume_after_decision(
            conn,
            job_id
        )

        write_log(
            conn,
            job_id,
            item_id,
            f"Transfer job status: {next_status}."
        )

    return {
        "success": True,
        "job_id": str(job_id),
        "item_id": str(item_id),
        "decision": decision,
        "job_status": next_status,
        "item_status": item_status,
        "already_decided": False,
    }