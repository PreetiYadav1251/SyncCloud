# from sqlalchemy import text

# from database import engine
# from services.transfer_executor import prepare_transfer


# TEST_JOB_ID = "03298577-2b5c-4b45-ae4c-e26c3c46c08a"


# def main():

#     print("=" * 60)
#     print("SYNCCLOUD TRANSFER EXECUTOR TEST")
#     print("=" * 60)

#     with engine.connect() as connection:

#         job = connection.execute(
#             text("""
#                 SELECT *
#                 FROM public.transfer_jobs
#                 WHERE id = :id
#                   AND status = 'pending'
#                   AND worker_id IS NULL
#                   AND pause_requested = FALSE
#                   AND cancel_requested = FALSE
#             """),
#             {"id": TEST_JOB_ID}
#         ).mappings().first()

#         if not job:
#             raise RuntimeError(
#                 "Pending test job not found."
#             )

#         items = connection.execute(
#             text("""
#                 SELECT *
#                 FROM public.transfer_items
#                 WHERE transfer_job_id = :id
#                   AND status = 'pending'
#             """),
#             {"id": TEST_JOB_ID}
#         ).mappings().all()

#     if len(items) != 1:
#         raise RuntimeError(
#             "Expected exactly one test file."
#         )

#     job = dict(job)
#     item = dict(items[0])

#     print("Job ID:", job["id"])
#     print("File:", item["file_name"])
#     print("Expected bytes:", item["file_size"])

#     print("Downloading source and scanning destination...")

#     result = prepare_transfer(job, item)

#     print("Download successful.")
#     print("Downloaded bytes:", result["checksums"]["size"])
#     print("SHA-1:", result["checksums"]["sha1"])
#     print("SHA-256:", result["checksums"]["sha256"])

#     duplicates = result["duplicates"]

#     print("Duplicate files found:", len(duplicates))

#     for duplicate in duplicates:
#         print(
#             "Duplicate:",
#             duplicate["name"],
#             "| Box ID:",
#             duplicate["id"],
#             "| Parent:",
#             duplicate["parent_id"],
#         )

#     if duplicates:
#         print("User decision required before upload.")
#     else:
#         print("No matching duplicates found.")

#     print("=" * 60)
#     print("TRANSFER EXECUTOR TEST PASSED")
#     print("No destination files uploaded.")
#     print("No source files deleted.")
#     print("Transfer job status unchanged.")
#     print("=" * 60)


# if __name__ == "__main__":
#     main()



import os

from sqlalchemy import text

from database import engine

from services.transfer_executor import (
    prepare_transfer,
)


TEST_JOB_ID = os.getenv(
    "TRANSFER_TEST_JOB_ID",
    "03298577-2b5c-4b45-ae4c-e26c3c46c08a",
)


def main():

    print("=" * 60)
    print("SYNCCLOUD TRANSFER EXECUTOR TEST")
    print("=" * 60)

    with engine.connect() as connection:

        job = connection.execute(
            text("""
                SELECT *
                FROM public.transfer_jobs

                WHERE id = :id
                  AND status = 'pending'
                  AND worker_id IS NULL
                  AND pause_requested = FALSE
                  AND cancel_requested = FALSE
            """),
            {"id": TEST_JOB_ID}
        ).mappings().first()

        if not job:
            raise RuntimeError(
                "Pending test job not found."
            )

        items = connection.execute(
            text("""
                SELECT *
                FROM public.transfer_items

                WHERE transfer_job_id = :id
                  AND status = 'pending'
                  AND duplicate_decision IS NULL
            """),
            {"id": TEST_JOB_ID}
        ).mappings().all()

    if len(items) != 1:
        raise RuntimeError(
            "Expected exactly one test file."
        )

    job = dict(job)

    item = dict(items[0])

    print("Job ID:", job["id"])
    print("File:", item["file_name"])
    print("Expected bytes:", item["file_size"])

    print(
        "Downloading source and scanning destination..."
    )

    result = prepare_transfer(
        job,
        item,
        worker_id=None,
    )

    print("Download successful.")

    print(
        "Downloaded bytes:",
        result["checksums"]["size"],
    )

    print(
        "SHA-1:",
        result["checksums"]["sha1"],
    )

    print(
        "SHA-256:",
        result["checksums"]["sha256"],
    )

    duplicates = result["duplicates"]

    print(
        "Duplicate files found:",
        len(duplicates),
    )

    for duplicate in duplicates:

        print(
            "Duplicate:",
            duplicate["name"],
            "| Box ID:",
            duplicate["id"],
            "| Parent:",
            duplicate["parent_id"],
        )

    if duplicates:

        print(
            "User decision required before upload."
        )

    else:

        print("No matching duplicates found.")

    print("=" * 60)
    print("TRANSFER EXECUTOR TEST PASSED")
    print("No destination files uploaded.")
    print("No source files deleted.")
    print("Transfer job status unchanged.")
    print("=" * 60)


if __name__ == "__main__":
    main()