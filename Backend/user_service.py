from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError


def get_or_create_app_user(engine, current_user: dict):

    auth_user_id = current_user["auth_user_id"]
    email = current_user["email"]
    full_name = current_user.get("full_name")

    try:
        with engine.begin() as conn:

            # Find an existing authenticated SyncCloud user.
            existing_user = conn.execute(
                text("""
                    SELECT
                        id,
                        name,
                        email,
                        auth_user_id
                    FROM public.users
                    WHERE auth_user_id = :auth_user_id
                """),
                {
                    "auth_user_id": auth_user_id
                }
            ).mappings().first()

            if existing_user:
                return {
                    "id": str(existing_user["id"]),
                    "auth_user_id": str(
                        existing_user["auth_user_id"]
                    ),
                    "email": existing_user["email"],
                    "name": existing_user["name"],
                }

            # Do not automatically claim legacy users
            # based only on a matching email address.
            legacy_user = conn.execute(
                text("""
                    SELECT id
                    FROM public.users
                    WHERE LOWER(email) = LOWER(:email)
                      AND auth_user_id IS NULL
                """),
                {
                    "email": email
                }
            ).first()

            if legacy_user:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        "An existing legacy user requires "
                        "administrator-approved account mapping."
                    )
                )

            # Create a new internal SyncCloud user.
            new_user = conn.execute(
                text("""
                    INSERT INTO public.users (
                        id,
                        name,
                        email,
                        auth_user_id,
                        created_at,
                        updated_at
                    )
                    VALUES (
                        :id,
                        :name,
                        :email,
                        :auth_user_id,
                        NOW(),
                        NOW()
                    )
                    ON CONFLICT (auth_user_id)
                    DO NOTHING
                    RETURNING
                        id,
                        name,
                        email,
                        auth_user_id
                """),
                {
                    "id": str(uuid4()),
                    "name": full_name,
                    "email": email,
                    "auth_user_id": auth_user_id,
                }
            ).mappings().first()

            # Handle simultaneous requests from the same user.
            if new_user is None:
                new_user = conn.execute(
                    text("""
                        SELECT
                            id,
                            name,
                            email,
                            auth_user_id
                        FROM public.users
                        WHERE auth_user_id = :auth_user_id
                    """),
                    {
                        "auth_user_id": auth_user_id
                    }
                ).mappings().first()

            if new_user is None:
                raise HTTPException(
                    status_code=500,
                    detail="Unable to create SyncCloud user"
                )

            return {
                "id": str(new_user["id"]),
                "auth_user_id": str(
                    new_user["auth_user_id"]
                ),
                "email": new_user["email"],
                "name": new_user["name"],
            }

    except HTTPException:
        raise

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="User mapping conflict"
        )

    except SQLAlchemyError:
        raise HTTPException(
            status_code=500,
            detail="Database user mapping failed"
        )
        