import os

from sqlalchemy import text

from database import engine

from services.duplicate_service import (
    get_pending_duplicates,
)


TEST_JOB_ID = os.getenv(
    "TRANSFER_TEST_JOB_ID",
    "03298577-2b5c-4b45-ae4c-e26c3c46c08a",
)


def require(condition, message):

    if not condition:
        raise RuntimeError(message)


def main():

    print("=" * 60)
    print("SYNCCLOUD DUPLICATE WORKFLOW TEST")
    print("=" * 60)

    with engine.connect() as conn:

        job = conn.execute(
            text("""
                SELECT *
                FROM public.transfer_jobs
                WHERE id = :job_id
            """),
            {"job_id": TEST_JOB_ID}
        ).mappings().first()

        require(
            job is not None,
            "Test job not found."
        )

        items = conn.execute(
            text("""
                SELECT *
                FROM public.transfer_items
                WHERE transfer_job_id = :job_id
            """),
            {"job_id": TEST_JOB_ID}
        ).mappings().all()

        log_count = conn.execute(
            text("""
                SELECT COUNT(*)
                FROM public.transfer_logs

                WHERE transfer_job_id = :job_id
                  AND message =
                      'Duplicate content detected. '
                      'Waiting for user decision.'
            """),
            {"job_id": TEST_JOB_ID}
        ).scalar_one()

    require(
        job["status"] == "paused",
        "Job is not paused."
    )

    require(
        job["pause_reason"] == "duplicate_decision",
        "Incorrect pause reason."
    )

    require(
        job["worker_id"] is None,
        "Worker ownership was not released."
    )

    require(
        job["heartbeat_at"] is None,
        "Heartbeat was not cleared."
    )

    require(
        job["lease_expires_at"] is None,
        "Worker lease was not released."
    )

    require(
        job["transferred_files"] == 0,
        "Unexpected transferred files."
    )

    require(
        job["transferred_bytes"] == 0,
        "Unexpected transferred bytes."
    )

    require(
        len(items) == 1,
        "Expected exactly one test item."
    )

    item = items[0]

    require(
        item["status"] == "pending",
        "Item must remain pending."
    )

    require(
        bool(item["duplicate_matches"]),
        "Duplicate matches were not saved."
    )

    require(
        item["duplicate_decision"] is None,
        "Unexpected duplicate decision."
    )

    require(
        item["duplicate_detected_at"] is not None,
        "Duplicate detection timestamp missing."
    )

    require(
        item["duplicate_decided_at"] is None,
        "Unexpected decision timestamp."
    )

    require(
        item["transferred_bytes"] == 0,
        "Unexpected item transfer bytes."
    )

    require(
        item["destination_provider_file_id"] is None,
        "Unexpected destination provider file."
    )

    require(
        item["destination_file_id"] is None,
        "Unexpected destination database file."
    )

    require(
        item["source_deleted_at"] is None,
        "Unexpected source deletion."
    )

    require(
        log_count > 0,
        "Duplicate detection log missing."
    )

    response = get_pending_duplicates(
        job["id"],
        job["user_id"],
    )

    require(
        response["count"] == 1,
        "Duplicate service returned unexpected item count."
    )

    print("Job ID:", job["id"])
    print("Job status:", job["status"])
    print("Pause reason:", job["pause_reason"])
    print("Worker ID:", job["worker_id"])
    print("Lease:", job["lease_expires_at"])
    print("File:", item["file_name"])
    print("Item status:", item["status"])

    print(
        "Duplicate matches:",
        len(item["duplicate_matches"]),
    )

    print(
        "Duplicate decision:",
        item["duplicate_decision"],
    )

    print(
        "Duplicate service count:",
        response["count"],
    )

    print("=" * 60)
    print("DUPLICATE WORKFLOW TEST PASSED")
    print("Waiting for frontend user decision.")
    print("=" * 60)


if __name__ == "__main__":
    main()