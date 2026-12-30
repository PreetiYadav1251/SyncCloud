
# from uuid import UUID

# from fastapi import HTTPException
# from sqlalchemy import text

# from database import engine


# # =====================================================
# # LIST USER TRANSFER JOBS
# # =====================================================

# def list_transfer_jobs(user_id: str):

#     with engine.connect() as conn:

#         jobs = conn.execute(
#             text("""
#                 SELECT
#                     id,
#                     source_account_id,
#                     destination_account_id,
#                     status,
#                     transfer_mode,
#                     duplicate_policy,
#                     total_files,
#                     transferred_files,
#                     failed_files,
#                     skipped_files,
#                     total_bytes,
#                     transferred_bytes,
#                     started_at,
#                     completed_at,
#                     created_at,
#                     updated_at,
#                     error_message
#                 FROM public.transfer_jobs
#                 WHERE user_id = :user_id
#                 ORDER BY created_at DESC
#                 LIMIT 100
#             """),
#             {"user_id": user_id}
#         ).mappings().all()

#         return [dict(job) for job in jobs]


# # =====================================================
# # GET SINGLE TRANSFER JOB
# # =====================================================

# def get_transfer_job(job_id: UUID, user_id: str):

#     with engine.connect() as conn:

#         job = conn.execute(
#             text("""
#                 SELECT
#                     id,
#                     user_id,
#                     source_account_id,
#                     destination_account_id,
#                     status,
#                     transfer_mode,
#                     duplicate_policy,
#                     destination_folder_id,
#                     total_files,
#                     transferred_files,
#                     failed_files,
#                     skipped_files,
#                     total_bytes,
#                     transferred_bytes,
#                     started_at,
#                     completed_at,
#                     created_at,
#                     updated_at,
#                     error_message,
#                     pause_requested,
#                     cancel_requested
#                 FROM public.transfer_jobs
#                 WHERE id = :job_id
#                   AND user_id = :user_id
#             """),
#             {
#                 "job_id": str(job_id),
#                 "user_id": user_id,
#             }
#         ).mappings().first()

#         if job is None:
#             raise HTTPException(
#                 status_code=404,
#                 detail="Transfer job not found"
#             )

#         return dict(job)


# # =====================================================
# # GET TRANSFER ITEMS
# # =====================================================

# def get_transfer_items(
#     job_id: UUID,
#     user_id: str,
#     limit: int = 100,
#     offset: int = 0,
# ):

#     with engine.connect() as conn:

#         job = conn.execute(
#             text("""
#                 SELECT id
#                 FROM public.transfer_jobs
#                 WHERE id = :job_id
#                   AND user_id = :user_id
#             """),
#             {
#                 "job_id": str(job_id),
#                 "user_id": user_id,
#             }
#         ).first()

#         if job is None:
#             raise HTTPException(
#                 status_code=404,
#                 detail="Transfer job not found"
#             )

#         items = conn.execute(
#             text("""
#                 SELECT
#                     ti.id,
#                     ti.file_name,
#                     ti.file_size,
#                     ti.status,
#                     ti.progress_percent,
#                     ti.transferred_bytes,
#                     ti.retry_count,
#                     ti.relative_path,
#                     ti.is_folder,
#                     ti.error_message,
#                     ti.started_at,
#                     ti.completed_at
#                 FROM public.transfer_items ti
#                 JOIN public.transfer_jobs tj
#                     ON tj.id = ti.transfer_job_id
#                 WHERE ti.transfer_job_id = :job_id
#                   AND tj.user_id = :user_id
#                 ORDER BY ti.created_at, ti.id
#                 LIMIT :limit
#                 OFFSET :offset
#             """),
#             {
#                 "job_id": str(job_id),
#                 "user_id": user_id,
#                 "limit": limit,
#                 "offset": offset,
#             }
#         ).mappings().all()

#         return [dict(item) for item in items]





from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import text

from database import engine


SUPPORTED_PROVIDERS = {
    "google_drive",
    "dropbox",
    "box",
}

MAX_FILES_PER_JOB = 1000


# =====================================================
# CREATE PERSISTENT TRANSFER JOB
# =====================================================

def create_transfer_job(
    user_id,
    source_account_id,
    destination_account_id,
    file_ids,
    transfer_mode="copy",
    duplicate_policy="ask",
):

    if source_account_id == destination_account_id:
        raise HTTPException(
            400,
            "Select two different cloud accounts."
        )

    if not file_ids:
        raise HTTPException(
            400,
            "Select at least one file."
        )

    if len(file_ids) > MAX_FILES_PER_JOB:
        raise HTTPException(
            400,
            "Too many files selected."
        )

    if len(set(file_ids)) != len(file_ids):
        raise HTTPException(
            400,
            "Duplicate file IDs are not allowed."
        )

    # Move will be enabled after verification logic
    # and safe source deletion are implemented.

    if transfer_mode != "copy":
        raise HTTPException(
            400,
            "Only copy mode is currently supported."
        )

    if duplicate_policy != "ask":
        raise HTTPException(
            400,
            "Only the ask duplicate policy is currently supported."
        )

    job_id = uuid4()

    with engine.begin() as conn:

        # ---------------------------------------------
        # VALIDATE CLOUD ACCOUNT OWNERSHIP
        # ---------------------------------------------

        accounts = conn.execute(
            text("""
                SELECT
                    id,
                    provider
                FROM public.cloud_accounts
                WHERE user_id = :user_id
                  AND is_active = TRUE
                  AND id IN (:source_id, :destination_id)
                ORDER BY id
                FOR SHARE
            """),
            {
                "user_id": user_id,
                "source_id": source_account_id,
                "destination_id": destination_account_id,
            }
        ).mappings().all()

        account_map = {
            str(account["id"]): account["provider"]
            for account in accounts
        }

        source_provider = account_map.get(
            str(source_account_id)
        )

        destination_provider = account_map.get(
            str(destination_account_id)
        )

        if not source_provider or not destination_provider:
            raise HTTPException(
                404,
                "Active cloud account not found."
            )

        if (
            source_provider not in SUPPORTED_PROVIDERS
            or destination_provider not in SUPPORTED_PROVIDERS
        ):
            raise HTTPException(
                400,
                "Unsupported cloud provider."
            )

        # ---------------------------------------------
        # VALIDATE SELECTED SOURCE FILES
        # ---------------------------------------------

        selected_files = []

        for file_id in file_ids:

            file = conn.execute(
                text("""
                    SELECT
                        id,
                        provider_file_id,
                        file_name,
                        file_size,
                        mime_type,
                        is_folder,
                        checksum
                    FROM public.cloud_files
                    WHERE id = :file_id
                      AND cloud_account_id = :account_id
                    FOR SHARE
                """),
                {
                    "file_id": file_id,
                    "account_id": source_account_id,
                }
            ).mappings().first()

            if file is None:
                raise HTTPException(
                    404,
                    "Selected source file not found."
                )

            if file["is_folder"]:
                raise HTTPException(
                    400,
                    "Folder transfers are not enabled yet."
                )

            if not file["provider_file_id"]:
                raise HTTPException(
                    400,
                    "Source provider file ID is missing."
                )

            selected_files.append(dict(file))

        total_files = len(selected_files)

        total_bytes = sum(
            int(file["file_size"] or 0)
            for file in selected_files
        )

        # ---------------------------------------------
        # CREATE TRANSFER JOB
        # ---------------------------------------------

        conn.execute(
            text("""
                INSERT INTO public.transfer_jobs (
                    id,
                    user_id,
                    source_account_id,
                    destination_account_id,
                    status,
                    transfer_mode,
                    duplicate_policy,
                    total_files,
                    transferred_files,
                    failed_files,
                    skipped_files,
                    total_bytes,
                    transferred_bytes,
                    created_at,
                    updated_at
                )
                VALUES (
                    :id,
                    :user_id,
                    :source_id,
                    :destination_id,
                    'pending',
                    :transfer_mode,
                    :duplicate_policy,
                    :total_files,
                    0,
                    0,
                    0,
                    :total_bytes,
                    0,
                    NOW(),
                    NOW()
                )
            """),
            {
                "id": job_id,
                "user_id": user_id,
                "source_id": source_account_id,
                "destination_id": destination_account_id,
                "transfer_mode": transfer_mode,
                "duplicate_policy": duplicate_policy,
                "total_files": total_files,
                "total_bytes": total_bytes,
            }
        )

        # ---------------------------------------------
        # PREPARE INDIVIDUAL TRANSFER ITEMS
        # ---------------------------------------------

        checksum_algorithms = {
            "google_drive": "md5",
            "dropbox": "dropbox_content_hash",
            "box": "sha1",
        }

        items = []

        for file in selected_files:

            items.append({
                "id": uuid4(),
                "job_id": job_id,
                "source_file_id": file["id"],
                "provider_file_id": file["provider_file_id"],
                "file_name": file["file_name"],
                "file_size": int(file["file_size"] or 0),
                "mime_type": file["mime_type"],
                "relative_path": file["file_name"],
                "source_checksum": file["checksum"],
                "checksum_algorithm": (
                    checksum_algorithms.get(source_provider)
                    if file["checksum"]
                    else None
                ),
            })

        # ---------------------------------------------
        # INSERT ALL TRANSFER ITEMS
        # ---------------------------------------------

        conn.execute(
            text("""
                INSERT INTO public.transfer_items (
                    id,
                    transfer_job_id,
                    source_file_id,
                    source_provider_file_id,
                    file_name,
                    file_size,
                    mime_type,
                    relative_path,
                    is_folder,
                    source_checksum,
                    checksum_algorithm,
                    status,
                    progress_percent,
                    transferred_bytes,
                    retry_count,
                    created_at,
                    updated_at
                )
                VALUES (
                    :id,
                    :job_id,
                    :source_file_id,
                    :provider_file_id,
                    :file_name,
                    :file_size,
                    :mime_type,
                    :relative_path,
                    FALSE,
                    :source_checksum,
                    :checksum_algorithm,
                    'pending',
                    0,
                    0,
                    0,
                    NOW(),
                    NOW()
                )
            """),
            items
        )

        # ---------------------------------------------
        # CREATE INITIAL TRANSFER LOG
        # ---------------------------------------------

        conn.execute(
            text("""
                INSERT INTO public.transfer_logs (
                    transfer_job_id,
                    level,
                    message,
                    created_at
                )
                VALUES (
                    :job_id,
                    'info',
                    :message,
                    NOW()
                )
            """),
            {
                "job_id": job_id,
                "message": (
                    f"Transfer job created with "
                    f"{total_files} file(s)."
                ),
            }
        )

    return {
        "success": True,
        "message": "Transfer job created successfully.",
        "job_id": str(job_id),
        "status": "pending",
        "source_provider": source_provider,
        "destination_provider": destination_provider,
        "transfer_mode": transfer_mode,
        "duplicate_policy": duplicate_policy,
        "total_files": total_files,
        "total_bytes": total_bytes,
    }


# =====================================================
# LIST USER TRANSFER JOBS
# =====================================================

def list_transfer_jobs(user_id):

    with engine.connect() as conn:

        jobs = conn.execute(
            text("""
                SELECT
                    id,
                    source_account_id,
                    destination_account_id,
                    status,
                    transfer_mode,
                    duplicate_policy,
                    pause_reason,
                    total_files,
                    transferred_files,
                    failed_files,
                    skipped_files,
                    total_bytes,
                    transferred_bytes,
                    started_at,
                    completed_at,
                    created_at,
                    updated_at,
                    error_message
                FROM public.transfer_jobs
                WHERE user_id = :user_id
                ORDER BY created_at DESC
                LIMIT 100
            """),
            {"user_id": user_id}
        ).mappings().all()

        return [dict(job) for job in jobs]


# =====================================================
# GET SINGLE TRANSFER JOB
# =====================================================

def get_transfer_job(job_id: UUID, user_id):

    with engine.connect() as conn:

        job = conn.execute(
            text("""
                SELECT
                    id,
                    user_id,
                    source_account_id,
                    destination_account_id,
                    status,
                    transfer_mode,
                    duplicate_policy,
                    pause_reason,
                    destination_folder_id,
                    total_files,
                    transferred_files,
                    failed_files,
                    skipped_files,
                    total_bytes,
                    transferred_bytes,
                    started_at,
                    completed_at,
                    created_at,
                    updated_at,
                    error_message,
                    pause_requested,
                    cancel_requested
                FROM public.transfer_jobs
                WHERE id = :job_id
                  AND user_id = :user_id
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
            }
        ).mappings().first()

        if job is None:
            raise HTTPException(
                404,
                "Transfer job not found."
            )

        return dict(job)


# =====================================================
# GET TRANSFER ITEMS
# =====================================================

def get_transfer_items(
    job_id: UUID,
    user_id,
    limit=100,
    offset=0,
):

    get_transfer_job(job_id, user_id)

    with engine.connect() as conn:

        items = conn.execute(
            text("""
                SELECT
                    ti.id,
                    ti.source_file_id,
                    ti.file_name,
                    ti.file_size,
                    ti.status,
                    ti.progress_percent,
                    ti.transferred_bytes,
                    ti.retry_count,
                    ti.relative_path,
                    ti.is_folder,
                    ti.duplicate_matches,
                    ti.duplicate_decision,
                    ti.duplicate_detected_at,
                    ti.duplicate_decided_at,
                    ti.error_message,
                    ti.started_at,
                    ti.completed_at
                FROM public.transfer_items ti
                JOIN public.transfer_jobs tj
                    ON tj.id = ti.transfer_job_id
                WHERE ti.transfer_job_id = :job_id
                  AND tj.user_id = :user_id
                ORDER BY ti.created_at, ti.id
                LIMIT :limit
                OFFSET :offset
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
                "limit": limit,
                "offset": offset,
            }
        ).mappings().all()

        return [dict(item) for item in items]


# =====================================================
# GET TRANSFER LOGS
# =====================================================

def get_transfer_logs(
    job_id: UUID,
    user_id,
    limit=100,
    offset=0,
):

    get_transfer_job(job_id, user_id)

    with engine.connect() as conn:

        logs = conn.execute(
            text("""
                SELECT
                    tl.id,
                    tl.transfer_item_id,
                    tl.level,
                    tl.message,
                    tl.error_code,
                    tl.created_at
                FROM public.transfer_logs tl
                JOIN public.transfer_jobs tj
                    ON tj.id = tl.transfer_job_id
                WHERE tl.transfer_job_id = :job_id
                  AND tj.user_id = :user_id
                ORDER BY tl.created_at DESC, tl.id
                LIMIT :limit
                OFFSET :offset
            """),
            {
                "job_id": job_id,
                "user_id": user_id,
                "limit": limit,
                "offset": offset,
            }
        ).mappings().all()

        return [dict(log) for log in logs]
