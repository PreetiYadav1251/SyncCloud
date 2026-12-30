
# # from uuid import UUID

# # from fastapi import APIRouter, Depends, Query

# # from auth import get_current_user
# # from database import engine
# # from user_service import get_or_create_app_user

# # from services.transfer_service import (
# #     list_transfer_jobs,
# #     get_transfer_job,
# #     get_transfer_items,
# # )


# # router = APIRouter(
# #     prefix="/api/transfers",
# #     tags=["Transfers"],
# # )


# # # =====================================================
# # # GET ALL TRANSFER JOBS
# # # =====================================================

# # @router.get("")
# # def list_transfers(
# #     current_user: dict = Depends(get_current_user),
# # ):

# #     app_user = get_or_create_app_user(
# #         engine,
# #         current_user
# #     )

# #     jobs = list_transfer_jobs(
# #         app_user["id"]
# #     )

# #     return {
# #         "jobs": jobs,
# #         "count": len(jobs),
# #     }


# # # =====================================================
# # # GET TRANSFER JOB DETAILS
# # # =====================================================

# # @router.get("/{job_id}")
# # def transfer_details(
# #     job_id: UUID,
# #     current_user: dict = Depends(get_current_user),
# # ):

# #     app_user = get_or_create_app_user(
# #         engine,
# #         current_user
# #     )

# #     return get_transfer_job(
# #         job_id,
# #         app_user["id"]
# #     )


# # # =====================================================
# # # GET INDIVIDUAL TRANSFER ITEMS
# # # =====================================================

# # @router.get("/{job_id}/items")
# # def transfer_items(
# #     job_id: UUID,
# #     limit: int = Query(default=100, ge=1, le=200),
# #     offset: int = Query(default=0, ge=0),
# #     current_user: dict = Depends(get_current_user),
# # ):

# #     app_user = get_or_create_app_user(
# #         engine,
# #         current_user
# #     )

# #     items = get_transfer_items(
# #         job_id,
# #         app_user["id"],
# #         limit,
# #         offset,
# #     )

# #     return {
# #         "job_id": str(job_id),
# #         "items": items,
# #         "count": len(items),
# #         "limit": limit,
# #         "offset": offset,
# #     }




# from uuid import UUID
# from typing import Literal

# from fastapi import APIRouter, Depends, Query
# from pydantic import BaseModel, Field

# from auth import get_current_user
# from database import engine
# from user_service import get_or_create_app_user

# from services.transfer_service import (
#     create_transfer_job,
#     list_transfer_jobs,
#     get_transfer_job,
#     get_transfer_items,
#     get_transfer_logs,
# )


# router = APIRouter(
#     prefix="/api/transfers",
#     tags=["Transfers"],
# )


# # =====================================================
# # TRANSFER REQUEST MODEL
# # =====================================================

# class CreateTransferRequest(BaseModel):

#     source_account_id: UUID

#     destination_account_id: UUID

#     file_ids: list[UUID] = Field(
#         min_length=1,
#         max_length=1000
#     )

#     transfer_mode: Literal["copy"] = "copy"

#     duplicate_policy: Literal["ask"] = "ask"


# # =====================================================
# # CREATE PERSISTENT TRANSFER JOB
# # =====================================================

# @router.post("", status_code=201)
# def create_transfer(
#     body: CreateTransferRequest,
#     current_user: dict = Depends(get_current_user),
# ):

#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     return create_transfer_job(
#         user_id=app_user["id"],
#         source_account_id=body.source_account_id,
#         destination_account_id=body.destination_account_id,
#         file_ids=body.file_ids,
#         transfer_mode=body.transfer_mode,
#         duplicate_policy=body.duplicate_policy,
#     )


# # =====================================================
# # LIST ALL USER TRANSFER JOBS
# # =====================================================

# @router.get("")
# def list_transfers(
#     current_user: dict = Depends(get_current_user),
# ):

#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     jobs = list_transfer_jobs(
#         app_user["id"]
#     )

#     return {
#         "jobs": jobs,
#         "count": len(jobs),
#     }


# # =====================================================
# # GET TRANSFER JOB DETAILS
# # =====================================================

# @router.get("/{job_id}")
# def transfer_details(
#     job_id: UUID,
#     current_user: dict = Depends(get_current_user),
# ):

#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     return get_transfer_job(
#         job_id,
#         app_user["id"]
#     )


# # =====================================================
# # GET INDIVIDUAL TRANSFER ITEMS
# # =====================================================

# @router.get("/{job_id}/items")
# def transfer_items(
#     job_id: UUID,
#     limit: int = Query(default=100, ge=1, le=200),
#     offset: int = Query(default=0, ge=0),
#     current_user: dict = Depends(get_current_user),
# ):

#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     items = get_transfer_items(
#         job_id,
#         app_user["id"],
#         limit,
#         offset,
#     )

#     return {
#         "job_id": str(job_id),
#         "items": items,
#         "count": len(items),
#         "limit": limit,
#         "offset": offset,
#     }


# # =====================================================
# # GET TRANSFER LOGS
# # =====================================================

# @router.get("/{job_id}/logs")
# def transfer_logs(
#     job_id: UUID,
#     limit: int = Query(default=100, ge=1, le=200),
#     offset: int = Query(default=0, ge=0),
#     current_user: dict = Depends(get_current_user),
# ):

#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     logs = get_transfer_logs(
#         job_id,
#         app_user["id"],
#         limit,
#         offset,
#     )

#     return {
#         "job_id": str(job_id),
#         "logs": logs,
#         "count": len(logs),
#         "limit": limit,
#         "offset": offset,
#     }










from uuid import UUID
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field

from auth import get_current_user
from database import engine
from user_service import get_or_create_app_user

from services.transfer_service import (
    create_transfer_job,
    list_transfer_jobs,
    get_transfer_job,
    get_transfer_items,
    get_transfer_logs,
)

from services.duplicate_service import (
    get_pending_duplicates,
    submit_duplicate_decision,
)


router = APIRouter(
    prefix="/api/transfers",
    tags=["Transfers"],
)


# =====================================================
# TRANSFER REQUEST MODEL
# =====================================================

class CreateTransferRequest(BaseModel):

    source_account_id: UUID

    destination_account_id: UUID

    file_ids: list[UUID] = Field(
        min_length=1,
        max_length=1000
    )

    transfer_mode: Literal["copy"] = "copy"

    duplicate_policy: Literal["ask"] = "ask"


# =====================================================
# DUPLICATE DECISION REQUEST MODEL
# =====================================================

class DuplicateDecisionRequest(BaseModel):

    decision: Literal["skip", "proceed"]


# =====================================================
# CREATE PERSISTENT TRANSFER JOB
# =====================================================

@router.post("", status_code=201)
def create_transfer(
    body: CreateTransferRequest,
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    return create_transfer_job(
        user_id=app_user["id"],
        source_account_id=body.source_account_id,
        destination_account_id=body.destination_account_id,
        file_ids=body.file_ids,
        transfer_mode=body.transfer_mode,
        duplicate_policy=body.duplicate_policy,
    )


# =====================================================
# LIST ALL USER TRANSFER JOBS
# =====================================================

@router.get("")
def list_transfers(
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    jobs = list_transfer_jobs(
        app_user["id"]
    )

    return {
        "jobs": jobs,
        "count": len(jobs),
    }


# =====================================================
# GET TRANSFER JOB DETAILS
# =====================================================

@router.get("/{job_id}")
def transfer_details(
    job_id: UUID,
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    return get_transfer_job(
        job_id,
        app_user["id"]
    )


# =====================================================
# GET INDIVIDUAL TRANSFER ITEMS
# =====================================================

@router.get("/{job_id}/items")
def transfer_items(
    job_id: UUID,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    items = get_transfer_items(
        job_id,
        app_user["id"],
        limit,
        offset,
    )

    return {
        "job_id": str(job_id),
        "items": items,
        "count": len(items),
        "limit": limit,
        "offset": offset,
    }


# =====================================================
# GET TRANSFER LOGS
# =====================================================

@router.get("/{job_id}/logs")
def transfer_logs(
    job_id: UUID,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    logs = get_transfer_logs(
        job_id,
        app_user["id"],
        limit,
        offset,
    )

    return {
        "job_id": str(job_id),
        "logs": logs,
        "count": len(logs),
        "limit": limit,
        "offset": offset,
    }


# =====================================================
# GET PENDING DUPLICATE DECISIONS
# =====================================================

@router.get("/{job_id}/duplicates")
def transfer_duplicates(
    job_id: UUID,
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    return get_pending_duplicates(
        job_id=job_id,
        user_id=app_user["id"],
    )


# =====================================================
# SUBMIT DUPLICATE DECISION
# =====================================================

@router.post(
    "/{job_id}/duplicates/{item_id}/decision"
)
def decide_duplicate(
    job_id: UUID,
    item_id: UUID,
    body: DuplicateDecisionRequest,
    current_user: dict = Depends(get_current_user),
):

    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    return submit_duplicate_decision(
        job_id=job_id,
        item_id=item_id,
        user_id=app_user["id"],
        decision=body.decision,
    )