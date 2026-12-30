# import hashlib
# import json

# from sqlalchemy import text

# from database import engine

# from main import (
#     valid_token,
#     bounded_download,
#     box_get,
#     DROPBOX_CONTENT_BASE_URL,
#     MAX_COPY_BYTES,
# )


# # ============================================================
# # VALIDATE TRANSFER CONTEXT
# # ============================================================

# def validate_transfer_context(job, item):

#     with engine.connect() as connection:

#         row = connection.execute(
#             text("""
#                 SELECT
#                     sa.provider AS source_provider,
#                     da.provider AS destination_provider,
#                     cf.provider_file_id,
#                     cf.file_name,
#                     cf.file_size,
#                     cf.mime_type,
#                     cf.is_folder

#                 FROM public.transfer_jobs tj

#                 JOIN public.cloud_accounts sa
#                     ON sa.id = tj.source_account_id

#                 JOIN public.cloud_accounts da
#                     ON da.id = tj.destination_account_id

#                 JOIN public.transfer_items ti
#                     ON ti.transfer_job_id = tj.id

#                 JOIN public.cloud_files cf
#                     ON cf.id = ti.source_file_id
#                     AND cf.cloud_account_id = sa.id

#                 WHERE tj.id = :job_id
#                   AND ti.id = :item_id
#                   AND sa.user_id = tj.user_id
#                   AND da.user_id = tj.user_id
#                   AND sa.is_active = TRUE
#                   AND da.is_active = TRUE
#                   AND tj.transfer_mode = 'copy'
#                   AND ti.status = 'pending'
#             """),
#             {
#                 "job_id": job["id"],
#                 "item_id": item["id"],
#             }
#         ).mappings().first()

#     if not row:
#         raise RuntimeError(
#             "Invalid transfer context."
#         )

#     context = dict(row)

#     if (
#         context["source_provider"] != "dropbox"
#         or context["destination_provider"] != "box"
#     ):
#         raise RuntimeError(
#             "This executor currently supports Dropbox to Box."
#         )

#     if context["is_folder"]:
#         raise RuntimeError(
#             "Folder transfers are not enabled yet."
#         )

#     if context["provider_file_id"] != item["source_provider_file_id"]:
#         raise RuntimeError(
#             "Source file identity has changed."
#         )

#     if context["file_name"] != item["file_name"]:
#         raise RuntimeError(
#             "Source file name has changed."
#         )

#     if context["file_size"] != item["file_size"]:
#         raise RuntimeError(
#             "Source file size has changed."
#         )

#     if not 0 <= item["file_size"] <= MAX_COPY_BYTES:
#         raise RuntimeError(
#             "File exceeds supported copy size."
#         )

#     return context


# # ============================================================
# # DOWNLOAD DROPBOX FILE
# # ============================================================

# def download_dropbox_file(account_id, provider_file_id):

#     token, _ = valid_token(
#         account_id,
#         "dropbox"
#     )

#     headers = {
#         "Authorization": f"Bearer {token}",
#         "Dropbox-API-Arg": json.dumps({
#             "path": provider_file_id
#         }),
#     }

#     return bounded_download(
#         DROPBOX_CONTENT_BASE_URL + "/files/download",
#         headers,
#         method="POST",
#     )


# # ============================================================
# # CALCULATE CONTENT CHECKSUMS
# # ============================================================

# def calculate_checksums(data):

#     return {
#         "sha1": hashlib.sha1(data).hexdigest(),
#         "sha256": hashlib.sha256(data).hexdigest(),
#         "size": len(data),
#     }


# # ============================================================
# # RECURSIVE BOX DUPLICATE DETECTION
# # ============================================================

# def find_box_duplicates(account_id, checksum, file_size):

#     pending_folders = ["0"]
#     visited_folders = set()
#     duplicates = []

#     while pending_folders:

#         folder_id = pending_folders.pop()

#         if folder_id in visited_folders:
#             continue

#         visited_folders.add(folder_id)

#         marker = None

#         while True:

#             params = {
#                 "limit": 1000,
#                 "usemarker": "true",
#                 "fields": "id,type,name,size,sha1",
#             }

#             if marker:
#                 params["marker"] = marker

#             page = box_get(
#                 account_id,
#                 f"/folders/{folder_id}/items",
#                 params,
#             )

#             for entry in page.get("entries", []):

#                 if entry["type"] == "folder":

#                     pending_folders.append(
#                         str(entry["id"])
#                     )

#                 elif entry["type"] == "file":

#                     same_size = (
#                         entry.get("size") == file_size
#                     )

#                     existing_checksum = (
#                         entry.get("sha1") or ""
#                     ).lower()

#                     if same_size and not existing_checksum:
#                         raise RuntimeError(
#                             "Cannot verify a potential duplicate."
#                         )

#                     if (
#                         same_size
#                         and existing_checksum == checksum.lower()
#                     ):

#                         duplicates.append({
#                             "id": str(entry["id"]),
#                             "name": entry["name"],
#                             "size": entry["size"],
#                             "parent_id": folder_id,
#                             "sha1": existing_checksum,
#                         })

#             marker = page.get("next_marker")

#             if not marker:
#                 break

#     return duplicates


# # ============================================================
# # PREPARE FILE FOR TRANSFER
# # ============================================================

# def prepare_transfer(job, item):

#     context = validate_transfer_context(
#         job,
#         item
#     )

#     data = download_dropbox_file(
#         job["source_account_id"],
#         context["provider_file_id"],
#     )

#     checksums = calculate_checksums(data)

#     if checksums["size"] != item["file_size"]:
#         raise RuntimeError(
#             "Downloaded file size does not match queued file."
#         )

#     duplicates = find_box_duplicates(
#         job["destination_account_id"],
#         checksums["sha1"],
#         checksums["size"],
#     )

#     return {
#         "file_name": context["file_name"],
#         "mime_type": context["mime_type"],
#         "data": data,
#         "checksums": checksums,
#         "duplicates": duplicates,
#     }





import hashlib
import json

from sqlalchemy import text

from database import engine

from main import (
    valid_token,
    bounded_download,
    box_get,
    DROPBOX_CONTENT_BASE_URL,
    MAX_COPY_BYTES,
)


# =====================================================
# VALIDATE TRANSFER CONTEXT
# =====================================================

def validate_transfer_context(
    job,
    item,
    worker_id=None,
):

    with engine.connect() as connection:

        row = connection.execute(
            text("""
                SELECT
                    sa.provider AS source_provider,
                    da.provider AS destination_provider,

                    tj.source_account_id,
                    tj.destination_account_id,

                    cf.provider_file_id,
                    cf.file_name,
                    cf.file_size,
                    cf.mime_type,
                    cf.is_folder

                FROM public.transfer_jobs tj

                JOIN public.cloud_accounts sa
                    ON sa.id = tj.source_account_id

                JOIN public.cloud_accounts da
                    ON da.id = tj.destination_account_id

                JOIN public.transfer_items ti
                    ON ti.transfer_job_id = tj.id

                JOIN public.cloud_files cf
                    ON cf.id = ti.source_file_id
                    AND cf.cloud_account_id = sa.id

                WHERE tj.id = :job_id
                  AND ti.id = :item_id

                  AND sa.user_id = tj.user_id
                  AND da.user_id = tj.user_id

                  AND sa.is_active = TRUE
                  AND da.is_active = TRUE

                  AND tj.transfer_mode = 'copy'
                  AND tj.duplicate_policy = 'ask'

                  AND tj.pause_requested = FALSE
                  AND tj.cancel_requested = FALSE

                  AND ti.status = 'pending'
                  AND ti.duplicate_decision IS NULL
                  AND ti.transferred_bytes = 0

                  AND ti.destination_provider_file_id
                      IS NULL

                  AND ti.destination_file_id IS NULL
                  AND ti.source_deleted_at IS NULL

                  AND (
                      (
                          CAST(:worker_id AS TEXT) IS NULL
                          AND tj.status = 'pending'
                          AND tj.worker_id IS NULL
                      )
                      OR
                      (
                          CAST(:worker_id AS TEXT) IS NOT NULL
                          AND tj.status = 'running'
                          AND tj.worker_id = :worker_id
                          AND tj.lease_expires_at
                              > clock_timestamp()
                      )
                  )
            """),
            {
                "job_id": job["id"],
                "item_id": item["id"],
                "worker_id": worker_id,
            }
        ).mappings().first()

    if not row:
        raise RuntimeError(
            "Invalid transfer context or worker lease."
        )

    context = dict(row)

    if (
        context["source_provider"] != "dropbox"
        or context["destination_provider"] != "box"
    ):
        raise RuntimeError(
            "This executor currently supports Dropbox to Box."
        )

    if context["is_folder"]:
        raise RuntimeError(
            "Folder transfers are not enabled yet."
        )

    if (
        context["provider_file_id"]
        != item["source_provider_file_id"]
    ):
        raise RuntimeError(
            "Source file identity has changed."
        )

    if context["file_name"] != item["file_name"]:
        raise RuntimeError(
            "Source file name has changed."
        )

    if context["file_size"] != item["file_size"]:
        raise RuntimeError(
            "Source file size has changed."
        )

    if item["file_size"] is None:
        raise RuntimeError(
            "Source file size is unavailable."
        )

    if not 0 <= item["file_size"] <= MAX_COPY_BYTES:
        raise RuntimeError(
            "File exceeds supported copy size."
        )

    return context


# =====================================================
# DOWNLOAD DROPBOX FILE
# =====================================================

def download_dropbox_file(
    account_id,
    provider_file_id,
):

    token, _ = valid_token(
        account_id,
        "dropbox",
    )

    headers = {
        "Authorization": f"Bearer {token}",
        "Dropbox-API-Arg": json.dumps({
            "path": provider_file_id,
        }),
    }

    return bounded_download(
        DROPBOX_CONTENT_BASE_URL + "/files/download",
        headers,
        method="POST",
    )


# =====================================================
# CALCULATE CONTENT CHECKSUMS
# =====================================================

def calculate_checksums(data):

    return {
        "sha1": hashlib.sha1(data).hexdigest(),
        "sha256": hashlib.sha256(data).hexdigest(),
        "size": len(data),
    }


# =====================================================
# RECURSIVE BOX DUPLICATE DETECTION
# =====================================================

def find_box_duplicates(
    account_id,
    checksum,
    file_size,
):

    pending_folders = ["0"]

    visited_folders = set()

    duplicates = []

    matched_file_ids = set()

    while pending_folders:

        folder_id = pending_folders.pop()

        if folder_id in visited_folders:
            continue

        visited_folders.add(folder_id)

        marker = None

        visited_markers = set()

        while True:

            params = {
                "limit": 1000,
                "usemarker": "true",
                "fields": "id,type,name,size,sha1",
            }

            if marker:
                params["marker"] = marker

            page = box_get(
                account_id,
                f"/folders/{folder_id}/items",
                params,
            )

            for entry in page.get("entries", []):

                entry_type = entry.get("type")

                if entry_type == "folder":

                    pending_folders.append(
                        str(entry["id"])
                    )

                elif entry_type == "file":

                    if entry.get("size") is None:
                        raise RuntimeError(
                            "Cannot verify destination file size."
                        )

                    same_size = (
                        entry["size"] == file_size
                    )

                    existing_checksum = (
                        entry.get("sha1") or ""
                    ).lower()

                    if same_size and not existing_checksum:

                        raise RuntimeError(
                            "Cannot verify a potential duplicate."
                        )

                    if (
                        same_size
                        and existing_checksum == checksum.lower()
                    ):

                        file_id = str(entry["id"])

                        if file_id in matched_file_ids:
                            continue

                        matched_file_ids.add(file_id)

                        duplicates.append({
                            "id": file_id,
                            "name": entry["name"],
                            "size": entry["size"],
                            "parent_id": folder_id,
                            "sha1": existing_checksum,
                        })

            marker = page.get("next_marker")

            if not marker:
                break

            if marker in visited_markers:
                raise RuntimeError(
                    "Repeated Box pagination marker."
                )

            visited_markers.add(marker)

    return duplicates


# =====================================================
# PREPARE FILE FOR TRANSFER
# =====================================================

def prepare_transfer(
    job,
    item,
    worker_id=None,
):

    context = validate_transfer_context(
        job,
        item,
        worker_id=worker_id,
    )

    data = download_dropbox_file(
        context["source_account_id"],
        context["provider_file_id"],
    )

    checksums = calculate_checksums(data)

    if checksums["size"] != item["file_size"]:

        raise RuntimeError(
            "Downloaded file size does not match queued file."
        )

    validate_transfer_context(
        job,
        item,
        worker_id=worker_id,
    )

    duplicates = find_box_duplicates(
        context["destination_account_id"],
        checksums["sha1"],
        checksums["size"],
    )

    validate_transfer_context(
        job,
        item,
        worker_id=worker_id,
    )

    return {
        "file_name": context["file_name"],
        "mime_type": context["mime_type"],
        "data": data,
        "checksums": checksums,
        "duplicates": duplicates,
    }