from uuid import uuid4

from sqlalchemy import text

from database import engine


LEASE_SECONDS = 300


# ============================================================
# ATOMIC JOB CLAIMING
# ============================================================

def claim_next_job(worker_id: str):

    with engine.begin() as connection:

        job = connection.execute(
            text("""
                WITH next_job AS (
                    SELECT tj.id
                    FROM public.transfer_jobs tj

                    JOIN public.cloud_accounts sa
                        ON sa.id = tj.source_account_id

                    JOIN public.cloud_accounts da
                        ON da.id = tj.destination_account_id

                    WHERE tj.status = 'pending'
                      AND tj.transfer_mode = 'copy'
                      AND tj.pause_requested = FALSE
                      AND tj.cancel_requested = FALSE
                      AND tj.worker_id IS NULL

                      AND sa.user_id = tj.user_id
                      AND da.user_id = tj.user_id
                      AND sa.is_active = TRUE
                      AND da.is_active = TRUE

                    ORDER BY tj.created_at, tj.id

                    LIMIT 1
                    FOR UPDATE OF tj SKIP LOCKED
                )

                UPDATE public.transfer_jobs tj

                SET
                    status = 'running',
                    worker_id = :worker_id,
                    started_at = COALESCE(
                        tj.started_at, NOW()
                    ),
                    heartbeat_at = NOW(),
                    lease_expires_at = NOW() +
                        (:lease_seconds * INTERVAL '1 second'),
                    updated_at = NOW()

                FROM next_job

                WHERE tj.id = next_job.id

                RETURNING tj.*
            """),
            {
                "worker_id": worker_id,
                "lease_seconds": LEASE_SECONDS
            }
        ).mappings().first()

        if not job:
            return None

        connection.execute(
            text("""
                INSERT INTO public.transfer_logs (
                    id,
                    transfer_job_id,
                    level,
                    message,
                    created_at
                )
                VALUES (
                    :id,
                    :job_id,
                    'info',
                    :message,
                    NOW()
                )
            """),
            {
                "id": uuid4(),
                "job_id": job["id"],
                "message": "Transfer job claimed by worker."
            }
        )

        return dict(job)


# ============================================================
# RENEW WORKER LEASE
# ============================================================

def renew_job_lease(job_id, worker_id: str):

    with engine.begin() as connection:

        result = connection.execute(
            text("""
                UPDATE public.transfer_jobs

                SET
                    heartbeat_at = NOW(),
                    lease_expires_at = NOW() +
                        (:lease_seconds * INTERVAL '1 second'),
                    updated_at = NOW()

                WHERE id = :job_id
                  AND worker_id = :worker_id
                  AND status = 'running'
                  AND lease_expires_at > NOW()
                  AND pause_requested = FALSE
                  AND cancel_requested = FALSE
            """),
            {
                "job_id": job_id,
                "worker_id": worker_id,
                "lease_seconds": LEASE_SECONDS
            }
        )

        return result.rowcount == 1


# ============================================================
# GET CLAIMED JOB ITEMS
# ============================================================

def get_claimed_items(job_id, worker_id: str):

    with engine.connect() as connection:

        rows = connection.execute(
            text("""
                SELECT ti.*

                FROM public.transfer_items ti

                JOIN public.transfer_jobs tj
                    ON tj.id = ti.transfer_job_id

                WHERE tj.id = :job_id
                  AND tj.worker_id = :worker_id
                  AND tj.status = 'running'
                  AND tj.lease_expires_at > NOW()
                  AND tj.pause_requested = FALSE
                  AND tj.cancel_requested = FALSE
                  AND ti.status = 'pending'

                ORDER BY ti.created_at, ti.id
            """),
            {
                "job_id": job_id,
                "worker_id": worker_id
            }
        ).mappings().all()

        return [dict(row) for row in rows]


# ============================================================
# READ-ONLY QUEUE INSPECTION
# ============================================================

def inspect_pending_jobs():

    with engine.connect() as connection:

        rows = connection.execute(
            text("""
                SELECT
                    tj.id,
                    tj.status,
                    tj.transfer_mode,
                    tj.duplicate_policy,
                    tj.total_files,
                    tj.total_bytes,
                    tj.worker_id,
                    sa.provider AS source_provider,
                    da.provider AS destination_provider

                FROM public.transfer_jobs tj

                JOIN public.cloud_accounts sa
                    ON sa.id = tj.source_account_id

                JOIN public.cloud_accounts da
                    ON da.id = tj.destination_account_id

                WHERE tj.status = 'pending'
                  AND tj.transfer_mode = 'copy'
                  AND tj.pause_requested = FALSE
                  AND tj.cancel_requested = FALSE
                  AND tj.worker_id IS NULL
                  AND sa.user_id = tj.user_id
                  AND da.user_id = tj.user_id
                  AND sa.is_active = TRUE
                  AND da.is_active = TRUE

                ORDER BY tj.created_at, tj.id
            """)
        ).mappings().all()

        return [dict(row) for row in rows]