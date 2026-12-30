
# import logging
# import os
# import socket
# from uuid import uuid4

# from sqlalchemy import text

# from database import engine


# # =====================================================
# # WORKER CONFIGURATION
# # =====================================================

# WORKER_ID = f"{socket.gethostname()}-{uuid4().hex[:8]}"

# SUPPORTED_PROVIDERS = {
#     "google_drive",
#     "dropbox",
#     "box",
# }

# MAX_COPY_BYTES = 20 * 1024 * 1024

# TEST_JOB_ID = os.getenv(
#     "TRANSFER_TEST_JOB_ID",
#     "03298577-2b5c-4b45-ae4c-e26c3c46c08a",
# )

# logging.basicConfig(
#     level=logging.INFO,
#     format="%(asctime)s [%(levelname)s] %(message)s",
# )

# logger = logging.getLogger("synccloud-worker")


# # =====================================================
# # DATABASE CONNECTION
# # =====================================================

# def check_database():

#     with engine.connect() as conn:
#         conn.execute(text("SELECT 1"))

#     logger.info("Database connection successful.")


# # =====================================================
# # FIND THE CONTROLLED TEST JOB
# # =====================================================

# def get_pending_job():

#     with engine.connect() as conn:

#         job = conn.execute(
#             text("""
#                 SELECT
#                     tj.id,
#                     tj.user_id,
#                     tj.source_account_id,
#                     tj.destination_account_id,
#                     tj.status,
#                     tj.transfer_mode,
#                     tj.duplicate_policy,
#                     tj.total_files,
#                     tj.total_bytes,
#                     sa.provider AS source_provider,
#                     da.provider AS destination_provider
#                 FROM public.transfer_jobs tj
#                 JOIN public.cloud_accounts sa
#                     ON sa.id = tj.source_account_id
#                     AND sa.user_id = tj.user_id
#                 JOIN public.cloud_accounts da
#                     ON da.id = tj.destination_account_id
#                     AND da.user_id = tj.user_id
#                 WHERE tj.id = :job_id
#                   AND tj.status = 'pending'
#                   AND tj.pause_requested = FALSE
#                   AND tj.cancel_requested = FALSE
#                   AND sa.is_active = TRUE
#                   AND da.is_active = TRUE
#             """),
#             {"job_id": TEST_JOB_ID},
#         ).mappings().first()

#         return dict(job) if job else None


# # =====================================================
# # LOAD AND VALIDATE TRANSFER ITEMS
# # =====================================================

# def get_transfer_items(job):

#     with engine.connect() as conn:

#         items = conn.execute(
#             text("""
#                 SELECT
#                     ti.id,
#                     ti.source_file_id,
#                     ti.source_provider_file_id,
#                     ti.file_name,
#                     ti.file_size,
#                     ti.status,
#                     ti.is_folder,
#                     ti.relative_path,
#                     ti.source_checksum,
#                     cf.provider_file_id AS current_provider_file_id
#                 FROM public.transfer_items ti
#                 LEFT JOIN public.cloud_files cf
#                     ON cf.id = ti.source_file_id
#                     AND cf.cloud_account_id = :source_account_id
#                 WHERE ti.transfer_job_id = :job_id
#                 ORDER BY ti.created_at, ti.id
#             """),
#             {
#                 "job_id": job["id"],
#                 "source_account_id": job["source_account_id"],
#             },
#         ).mappings().all()

#         return [dict(item) for item in items]


# # =====================================================
# # VALIDATE JOB
# # =====================================================

# def validate_job(job, items):

#     if job["source_provider"] not in SUPPORTED_PROVIDERS:
#         raise RuntimeError("Unsupported source provider.")

#     if job["destination_provider"] not in SUPPORTED_PROVIDERS:
#         raise RuntimeError("Unsupported destination provider.")

#     if job["source_account_id"] == job["destination_account_id"]:
#         raise RuntimeError("Source and destination must differ.")

#     if job["transfer_mode"] != "copy":
#         raise RuntimeError("Only copy mode is supported.")

#     if job["duplicate_policy"] != "ask":
#         raise RuntimeError("Unsupported duplicate policy.")

#     if not items:
#         raise RuntimeError("No transfer items found.")

#     if len(items) != job["total_files"]:
#         raise RuntimeError("Transfer item count mismatch.")

#     for item in items:

#         if item["status"] != "pending":
#             raise RuntimeError("Unexpected item status.")

#         if item["is_folder"]:
#             raise RuntimeError("Folder transfers are not enabled.")

#         if not item["current_provider_file_id"]:
#             raise RuntimeError("Source file is missing.")

#         if (
#             item["source_provider_file_id"]
#             != item["current_provider_file_id"]
#         ):
#             raise RuntimeError("Source file identity changed.")

#         if int(item["file_size"] or 0) > MAX_COPY_BYTES:
#             raise RuntimeError("File exceeds the 20 MiB limit.")

#     logger.info("Job validation successful.")


# # =====================================================
# # WORKER ENTRY POINT - DRY RUN
# # =====================================================

# def main():

#     logger.info("====================================")
#     logger.info("SyncCloud Transfer Worker")
#     logger.info("Worker ID: %s", WORKER_ID)
#     logger.info("Mode: DRY RUN")
#     logger.info("====================================")

#     try:

#         check_database()

#         job = get_pending_job()

#         if job is None:
#             logger.warning(
#                 "No eligible pending test job found."
#             )
#             return

#         logger.info("Job ID: %s", job["id"])

#         logger.info(
#             "Transfer route: %s -> %s",
#             job["source_provider"],
#             job["destination_provider"],
#         )

#         logger.info(
#             "Total files: %s",
#             job["total_files"],
#         )

#         logger.info(
#             "Total bytes: %s",
#             job["total_bytes"],
#         )

#         items = get_transfer_items(job)

#         validate_job(job, items)

#         for item in items:

#             logger.info(
#                 "Ready: %s | %s bytes | %s",
#                 item["file_name"],
#                 item["file_size"],
#                 item["status"],
#             )

#         logger.info("====================================")
#         logger.info("DRY RUN COMPLETED SUCCESSFULLY")
#         logger.info("No files were uploaded or deleted.")
#         logger.info("Database records remain unchanged.")
#         logger.info("====================================")

#     except Exception as exc:

#         logger.error(
#             "Worker validation failed: %s",
#             type(exc).__name__,
#         )

#         if isinstance(exc, RuntimeError):
#             logger.error("%s", exc)

#         raise SystemExit(1) from None


# if __name__ == "__main__":
#     main()



import logging
import os
import socket
from uuid import uuid4

from sqlalchemy import text

from database import engine

from services.transfer_queue import (
    renew_job_lease,
    get_claimed_items,
)

from services.transfer_executor import prepare_transfer

from services.duplicate_service import (
    pause_for_duplicate,
    write_log,
)


# =====================================================
# WORKER CONFIGURATION
# =====================================================

WORKER_ID = f"{socket.gethostname()}-{uuid4().hex[:8]}"

LEASE_SECONDS = 300

TEST_JOB_ID = os.getenv(
    "TRANSFER_TEST_JOB_ID",
    "03298577-2b5c-4b45-ae4c-e26c3c46c08a",
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)

logger = logging.getLogger("synccloud-worker")


# =====================================================
# DATABASE CONNECTION
# =====================================================

def check_database():

    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))

    logger.info("Database connection successful.")


# =====================================================
# CLAIM ONLY THE CONTROLLED TEST JOB
# =====================================================

def claim_test_job():

    with engine.begin() as conn:

        job = conn.execute(
            text("""
                WITH next_job AS (
                    SELECT tj.id

                    FROM public.transfer_jobs tj

                    JOIN public.cloud_accounts sa
                        ON sa.id = tj.source_account_id

                    JOIN public.cloud_accounts da
                        ON da.id = tj.destination_account_id

                    WHERE tj.id = :job_id
                      AND tj.status = 'pending'
                      AND tj.worker_id IS NULL
                      AND tj.transfer_mode = 'copy'
                      AND tj.duplicate_policy = 'ask'
                      AND tj.pause_requested = FALSE
                      AND tj.cancel_requested = FALSE

                      AND sa.user_id = tj.user_id
                      AND da.user_id = tj.user_id
                      AND sa.is_active = TRUE
                      AND da.is_active = TRUE

                      AND sa.provider = 'dropbox'
                      AND da.provider = 'box'

                      AND tj.total_files = 1

                      AND EXISTS (
                          SELECT 1
                          FROM public.transfer_items ti
                          WHERE ti.transfer_job_id = tj.id
                            AND ti.status = 'pending'
                            AND ti.duplicate_decision IS NULL
                            AND ti.transferred_bytes = 0
                            AND ti.destination_provider_file_id
                                IS NULL
                            AND ti.destination_file_id IS NULL
                            AND ti.source_deleted_at IS NULL
                      )

                    FOR UPDATE OF tj SKIP LOCKED
                )

                UPDATE public.transfer_jobs tj

                SET
                    status = 'running',
                    worker_id = :worker_id,
                    started_at = COALESCE(
                        tj.started_at,
                        NOW()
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
                "job_id": TEST_JOB_ID,
                "worker_id": WORKER_ID,
                "lease_seconds": LEASE_SECONDS,
            }
        ).mappings().first()

        if not job:
            return None

        write_log(
            conn,
            job["id"],
            None,
            "Test job claimed for duplicate workflow."
        )

        return dict(job)


# =====================================================
# RELEASE TEST JOB WITHOUT UPLOADING
# =====================================================

def release_test_job(job_id):

    with engine.begin() as conn:

        result = conn.execute(
            text("""
                UPDATE public.transfer_jobs

                SET
                    status = 'pending',
                    worker_id = NULL,
                    heartbeat_at = NULL,
                    lease_expires_at = NULL,
                    updated_at = NOW()

                WHERE id = :job_id
                  AND status = 'running'
                  AND worker_id = :worker_id
                  AND lease_expires_at > clock_timestamp()
                  AND pause_requested = FALSE
                  AND cancel_requested = FALSE
                  AND transferred_files = 0
                  AND transferred_bytes = 0

                  AND NOT EXISTS (
                      SELECT 1
                      FROM public.transfer_items ti
                      WHERE ti.transfer_job_id = :job_id
                        AND (
                            ti.status IS DISTINCT FROM 'pending'
                            OR ti.transferred_bytes
                                IS DISTINCT FROM 0
                            OR ti.destination_provider_file_id
                                IS NOT NULL
                            OR ti.destination_file_id IS NOT NULL
                            OR ti.source_deleted_at IS NOT NULL
                        )
                  )
            """),
            {
                "job_id": job_id,
                "worker_id": WORKER_ID,
            }
        )

        if result.rowcount != 1:
            return False

        write_log(
            conn,
            job_id,
            None,
            "Controlled duplicate test released job."
        )

        return True


# =====================================================
# PROCESS DUPLICATE WORKFLOW
# =====================================================

def process_job(job):

    items = get_claimed_items(
        job["id"],
        WORKER_ID,
    )

    if len(items) != 1:
        raise RuntimeError(
            "Expected exactly one pending test item."
        )

    item = items[0]

    logger.info("Job ID: %s", job["id"])
    logger.info("File: %s", item["file_name"])
    logger.info("Transfer route: Dropbox -> Box")

    if not renew_job_lease(job["id"], WORKER_ID):
        raise RuntimeError(
            "Unable to renew worker lease."
        )

    logger.info(
        "Downloading source and scanning destination..."
    )

    prepared = prepare_transfer(
        job,
        item,
        worker_id=WORKER_ID,
    )

    checksums = prepared["checksums"]
    duplicates = prepared["duplicates"]

    logger.info(
        "Downloaded bytes: %s",
        checksums["size"],
    )

    logger.info(
        "SHA-1: %s",
        checksums["sha1"],
    )

    logger.info(
        "SHA-256: %s",
        checksums["sha256"],
    )

    logger.info(
        "Duplicate files found: %s",
        len(duplicates),
    )

    if not renew_job_lease(job["id"], WORKER_ID):
        raise RuntimeError(
            "Worker lease expired during duplicate scan."
        )

    if not duplicates:

        if not release_test_job(job["id"]):
            raise RuntimeError(
                "Unable to release test job safely."
            )

        logger.info("No duplicate files found.")
        logger.info("Job returned to pending.")
        logger.info("Upload is disabled in this test.")

        return "pending"

    for duplicate in duplicates:

        logger.info(
            "Duplicate: %s | ID: %s | Parent: %s",
            duplicate["name"],
            duplicate["id"],
            duplicate["parent_id"],
        )

    result = pause_for_duplicate(
        job_id=job["id"],
        item_id=item["id"],
        worker_id=WORKER_ID,
        duplicates=duplicates,
    )

    logger.info("Job status: %s", result["status"])

    logger.info(
        "Pause reason: %s",
        result["pause_reason"],
    )

    logger.info("Worker lease released.")
    logger.info("Waiting for user decision.")

    return result["status"]


# =====================================================
# WORKER ENTRY POINT
# =====================================================

def main():

    logger.info("====================================")
    logger.info("SyncCloud Transfer Worker")
    logger.info("Worker ID: %s", WORKER_ID)
    logger.info("Mode: CONTROLLED DUPLICATE TEST")
    logger.info("====================================")

    job = None

    try:

        check_database()

        job = claim_test_job()

        if job is None:

            logger.warning(
                "No eligible pending test job found."
            )

            return

        logger.info("Test job claimed successfully.")

        status = process_job(job)

        logger.info("====================================")

        if status == "paused":
            logger.info(
                "DUPLICATE WORKFLOW COMPLETED SUCCESSFULLY"
            )
        else:
            logger.info(
                "SCAN COMPLETED WITHOUT DUPLICATES"
            )

        logger.info("No destination files uploaded.")
        logger.info("No source files deleted.")
        logger.info("====================================")

    except Exception as exc:

        logger.error(
            "Worker failed: %s",
            type(exc).__name__,
        )

        if isinstance(exc, RuntimeError):
            logger.error("%s", exc)

        if job is not None:

            try:

                released = release_test_job(
                    job["id"]
                )

                logger.info(
                    "Test job released: %s",
                    released,
                )

            except Exception as cleanup_error:

                logger.error(
                    "Job cleanup failed: %s",
                    type(cleanup_error).__name__,
                )

        raise SystemExit(1) from None


if __name__ == "__main__":
    main()