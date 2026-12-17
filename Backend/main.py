from fastapi.middleware.cors import CORSMiddleware
import os
import secrets

from datetime import datetime, timezone, timedelta
from urllib.parse import urlencode
from uuid import uuid4

import requests

from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse

from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

GOOGLE_REDIRECT_URI = os.getenv(
    "GOOGLE_REDIRECT_URI",
    "http://localhost:8000/auth/google/callback"
)


# ============================================================
# VALIDATE ENVIRONMENT VARIABLES
# ============================================================

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set in .env")

if not GOOGLE_CLIENT_ID:
    raise RuntimeError("GOOGLE_CLIENT_ID is not set in .env")

if not GOOGLE_CLIENT_SECRET:
    raise RuntimeError("GOOGLE_CLIENT_SECRET is not set in .env")


# ============================================================
# DATABASE CONNECTION
# ============================================================

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="SyncCloud API",
    description="Cloud-to-cloud file transfer platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# GOOGLE OAUTH SETTINGS
# ============================================================

GOOGLE_AUTH_URL = (
    "https://accounts.google.com/o/oauth2/v2/auth"
)

GOOGLE_TOKEN_URL = (
    "https://oauth2.googleapis.com/token"
)

GOOGLE_USERINFO_URL = (
    "https://www.googleapis.com/oauth2/v2/userinfo"
)

GOOGLE_DRIVE_URL = (
    "https://www.googleapis.com/drive/v3/files"
)


GOOGLE_SCOPES = [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/drive"
]


# Temporary OAuth state storage for local development.
# Use Redis or a database-backed session store in production.

oauth_states = {}


# ============================================================
# ROOT ENDPOINT
# ============================================================

@app.get("/")
def root():

    return {
        "app": "SyncCloud",
        "status": "running"
    }


# ============================================================
# HEALTH CHECK
# ============================================================

@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


# ============================================================
# DATABASE TEST
# ============================================================

@app.get("/database-test")
def database_test():

    try:

        with engine.connect() as connection:

            result = connection.execute(
                text("SELECT 1")
            )

            return {
                "database": "connected",
                "test": result.scalar()
            }

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Database connection failed."
        )


# ============================================================
# GOOGLE LOGIN
# ============================================================

@app.get("/auth/google/login")
def google_login():

    state = secrets.token_urlsafe(32)

    oauth_states[state] = {
        "created_at": datetime.now(timezone.utc)
    }

    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(GOOGLE_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "state": state
    }

    google_url = (
        f"{GOOGLE_AUTH_URL}?{urlencode(params)}"
    )

    return RedirectResponse(url=google_url)


# ============================================================
# GOOGLE CALLBACK
# ============================================================

@app.get("/auth/google/callback")
def google_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None
):

    # Handle Google authorization errors.

    if error:

        raise HTTPException(
            status_code=400,
            detail=f"Google authorization failed: {error}"
        )

    if not code:

        raise HTTPException(
            status_code=400,
            detail="Authorization code was not provided."
        )

    if not state:

        raise HTTPException(
            status_code=400,
            detail="OAuth state was not provided."
        )

    # Validate OAuth state.

    state_data = oauth_states.pop(state, None)

    if not state_data:

        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OAuth state."
        )

    # Reject old OAuth states.

    if (
        datetime.now(timezone.utc) - state_data["created_at"]
        > timedelta(minutes=10)
    ):

        raise HTTPException(
            status_code=400,
            detail="OAuth state has expired. Please try again."
        )

    # --------------------------------------------------------
    # EXCHANGE AUTHORIZATION CODE FOR TOKENS
    # --------------------------------------------------------

    try:

        token_response = requests.post(
            GOOGLE_TOKEN_URL,
            data={
                "code": code,
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "redirect_uri": GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code"
            },
            timeout=30
        )

    except requests.RequestException:

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Google's token service."
        )

    if not token_response.ok:

        raise HTTPException(
            status_code=401,
            detail="Google authorization code exchange failed."
        )

    token_data = token_response.json()

    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")

    token_type = token_data.get(
        "token_type",
        "Bearer"
    )

    expires_in = int(
        token_data.get("expires_in", 3600)
    )

    scope = token_data.get("scope")

    if not access_token:

        raise HTTPException(
            status_code=502,
            detail="Google did not return an access token."
        )

    expires_at = (
        datetime.now(timezone.utc)
        + timedelta(seconds=expires_in)
    )

    # --------------------------------------------------------
    # GET GOOGLE ACCOUNT INFORMATION
    # --------------------------------------------------------

    try:

        userinfo_response = requests.get(
            GOOGLE_USERINFO_URL,
            headers={
                "Authorization": f"Bearer {access_token}"
            },
            timeout=30
        )

    except requests.RequestException:

        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve Google account information."
        )

    if not userinfo_response.ok:

        raise HTTPException(
            status_code=502,
            detail="Google account information request failed."
        )

    google_user = userinfo_response.json()

    google_id = google_user.get("id")
    google_email = google_user.get("email")
    google_name = google_user.get("name")

    if not google_email:

        raise HTTPException(
            status_code=400,
            detail="Google account email was not returned."
        )

    # --------------------------------------------------------
    # SAVE USER, CLOUD ACCOUNT AND TOKENS
    # --------------------------------------------------------

    try:

        with engine.begin() as connection:

            # SAVE OR UPDATE USER

            existing_user = connection.execute(
                text("""
                    SELECT id
                    FROM users
                    WHERE email = :email
                    LIMIT 1
                """),
                {
                    "email": google_email
                }
            ).fetchone()

            if existing_user:

                user_id = existing_user[0]

                connection.execute(
                    text("""
                        UPDATE users
                        SET
                            name = :name,
                            updated_at = NOW()
                        WHERE id = :user_id
                    """),
                    {
                        "name": google_name,
                        "user_id": user_id
                    }
                )

            else:

                user_id = uuid4()

                connection.execute(
                    text("""
                        INSERT INTO users (
                            id,
                            name,
                            email,
                            created_at,
                            updated_at
                        )
                        VALUES (
                            :id,
                            :name,
                            :email,
                            NOW(),
                            NOW()
                        )
                    """),
                    {
                        "id": user_id,
                        "name": google_name,
                        "email": google_email
                    }
                )

            # SAVE OR UPDATE CLOUD ACCOUNT

            existing_account = connection.execute(
                text("""
                    SELECT id
                    FROM cloud_accounts
                    WHERE user_id = :user_id
                      AND provider = :provider
                      AND account_email = :account_email
                    LIMIT 1
                """),
                {
                    "user_id": user_id,
                    "provider": "google_drive",
                    "account_email": google_email
                }
            ).fetchone()

            if existing_account:

                cloud_account_id = existing_account[0]

                connection.execute(
                    text("""
                        UPDATE cloud_accounts
                        SET
                            account_name = :account_name,
                            is_active = TRUE,
                            updated_at = NOW()
                        WHERE id = :id
                    """),
                    {
                        "account_name": google_name,
                        "id": cloud_account_id
                    }
                )

            else:

                cloud_account_id = uuid4()

                connection.execute(
                    text("""
                        INSERT INTO cloud_accounts (
                            id,
                            user_id,
                            provider,
                            account_email,
                            account_name,
                            is_active,
                            created_at,
                            updated_at
                        )
                        VALUES (
                            :id,
                            :user_id,
                            :provider,
                            :account_email,
                            :account_name,
                            TRUE,
                            NOW(),
                            NOW()
                        )
                    """),
                    {
                        "id": cloud_account_id,
                        "user_id": user_id,
                        "provider": "google_drive",
                        "account_email": google_email,
                        "account_name": google_name
                    }
                )

            # SAVE OR UPDATE OAUTH TOKENS

            existing_token = connection.execute(
                text("""
                    SELECT id
                    FROM oauth_tokens
                    WHERE cloud_account_id = :cloud_account_id
                    LIMIT 1
                """),
                {
                    "cloud_account_id": cloud_account_id
                }
            ).fetchone()

            if existing_token:

                token_id = existing_token[0]

                connection.execute(
                    text("""
                        UPDATE oauth_tokens
                        SET
                            access_token_encrypted = :access_token,
                            refresh_token_encrypted = COALESCE(
                                :refresh_token,
                                refresh_token_encrypted
                            ),
                            token_type = :token_type,
                            expires_at = :expires_at,
                            scope = COALESCE(:scope, scope),
                            updated_at = NOW()
                        WHERE id = :id
                    """),
                    {
                        "access_token": access_token,
                        "refresh_token": refresh_token,
                        "token_type": token_type,
                        "expires_at": expires_at,
                        "scope": scope,
                        "id": token_id
                    }
                )

            else:

                token_id = uuid4()

                connection.execute(
                    text("""
                        INSERT INTO oauth_tokens (
                            id,
                            cloud_account_id,
                            access_token_encrypted,
                            refresh_token_encrypted,
                            token_type,
                            expires_at,
                            scope,
                            created_at,
                            updated_at
                        )
                        VALUES (
                            :id,
                            :cloud_account_id,
                            :access_token,
                            :refresh_token,
                            :token_type,
                            :expires_at,
                            :scope,
                            NOW(),
                            NOW()
                        )
                    """),
                    {
                        "id": token_id,
                        "cloud_account_id": cloud_account_id,
                        "access_token": access_token,
                        "refresh_token": refresh_token,
                        "token_type": token_type,
                        "expires_at": expires_at,
                        "scope": scope
                    }
                )

        # SUCCESS RESPONSE

        return {
            "success": True,
            "message": "Google account connected successfully",

            "user": {
                "id": str(user_id),
                "name": google_name,
                "email": google_email
            },

            "cloud_account": {
                "id": str(cloud_account_id),
                "provider": "google_drive",
                "email": google_email
            },

            "google": {
                "google_id": google_id,
                "email": google_email,
                "name": google_name
            },

            "token": {
                "token_type": token_type,
                "expires_at": expires_at.isoformat(),
                "scope": scope,
                "refresh_token_received": bool(refresh_token)
            }
        }

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Database operation failed while saving Google account."
        )


# ============================================================
# GOOGLE DRIVE TEST
# ============================================================

@app.get("/auth/google/drive-test")
def google_drive_test(access_token: str):

    try:

        response = requests.get(
            GOOGLE_DRIVE_URL,
            params={
                "pageSize": 10,
                "q": "trashed = false",
                "fields": "files(id,name,mimeType,size,webViewLink)"
            },
            headers={
                "Authorization": f"Bearer {access_token}"
            },
            timeout=30
        )

    except requests.RequestException:

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Google Drive."
        )

    if not response.ok:

        raise HTTPException(
            status_code=response.status_code,
            detail="Google Drive request failed."
        )

    files = response.json().get("files", [])

    return {
        "success": True,
        "message": "Google Drive connected successfully",
        "files_found": len(files),
        "files": files
    }


# ============================================================
# GOOGLE ACCESS TOKEN REFRESH
# ============================================================

def refresh_google_access_token(
    cloud_account_id,
    refresh_token
):

    if not refresh_token:

        raise HTTPException(
            status_code=401,
            detail="Google refresh token is missing. Please reconnect Google Drive."
        )

    try:

        token_response = requests.post(
            GOOGLE_TOKEN_URL,
            data={
                "client_id": GOOGLE_CLIENT_ID,
                "client_secret": GOOGLE_CLIENT_SECRET,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token"
            },
            timeout=30
        )

    except requests.RequestException:

        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Google's token service."
        )

    if not token_response.ok:

        print(
            "Google token refresh failed:",
            token_response.status_code,
            token_response.text
        )

        raise HTTPException(
            status_code=401,
            detail="Google token refresh failed. Please reconnect Google Drive."
        )

    token_data = token_response.json()

    new_access_token = token_data.get("access_token")

    if not new_access_token:

        raise HTTPException(
            status_code=502,
            detail="Google did not return a refreshed access token."
        )

    expires_in = int(
        token_data.get("expires_in", 3600)
    )

    new_expires_at = (
        datetime.now(timezone.utc)
        + timedelta(seconds=expires_in)
    )

    try:

        with engine.begin() as connection:

            result = connection.execute(
                text("""
                    UPDATE oauth_tokens
                    SET
                        access_token_encrypted = :access_token,
                        refresh_token_encrypted = COALESCE(
                            :refresh_token,
                            refresh_token_encrypted
                        ),
                        token_type = :token_type,
                        expires_at = :expires_at,
                        scope = COALESCE(:scope, scope),
                        updated_at = NOW()
                    WHERE cloud_account_id = :cloud_account_id
                """),
                {
                    "access_token": new_access_token,
                    "refresh_token": token_data.get("refresh_token"),
                    "token_type": token_data.get(
                        "token_type",
                        "Bearer"
                    ),
                    "expires_at": new_expires_at,
                    "scope": token_data.get("scope"),
                    "cloud_account_id": cloud_account_id
                }
            )

            if result.rowcount == 0:

                raise HTTPException(
                    status_code=404,
                    detail="OAuth token record not found."
                )

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Unable to save refreshed Google access token."
        )

    return new_access_token


# ============================================================
# GOOGLE DRIVE FILE LISTING
# ============================================================

@app.get("/cloud-accounts/{cloud_account_id}/files")
def get_google_drive_files(cloud_account_id: str):

    # --------------------------------------------------------
    # STEP 1: GET ACCOUNT AND OAUTH TOKENS
    # --------------------------------------------------------

    try:

        with engine.connect() as connection:

            account = connection.execute(
                text("""
                    SELECT
                        ca.id,
                        ca.provider,
                        ca.account_email,
                        ot.access_token_encrypted,
                        ot.refresh_token_encrypted,
                        ot.expires_at
                    FROM cloud_accounts ca
                    JOIN oauth_tokens ot
                        ON ot.cloud_account_id = ca.id
                    WHERE ca.id = :account_id
                      AND ca.is_active = TRUE
                    LIMIT 1
                """),
                {
                    "account_id": cloud_account_id
                }
            ).fetchone()

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve cloud account from database."
        )

    if not account:

        raise HTTPException(
            status_code=404,
            detail="Connected cloud account or token not found."
        )

    provider = account[1]
    account_email = account[2]
    access_token = account[3]
    refresh_token = account[4]
    expires_at = account[5]

    if provider != "google_drive":

        raise HTTPException(
            status_code=400,
            detail="This endpoint supports Google Drive only."
        )

    if not access_token:

        raise HTTPException(
            status_code=401,
            detail="Google access token is missing. Please reconnect Google Drive."
        )

    # --------------------------------------------------------
    # STEP 2: CHECK TOKEN EXPIRATION
    # --------------------------------------------------------

    if expires_at:

        if expires_at.tzinfo is None:

            expires_at = expires_at.replace(
                tzinfo=timezone.utc
            )

        else:

            expires_at = expires_at.astimezone(
                timezone.utc
            )

    if (
        not expires_at
        or expires_at <= (
            datetime.now(timezone.utc)
            + timedelta(minutes=2)
        )
    ):

        access_token = refresh_google_access_token(
            cloud_account_id,
            refresh_token
        )

    # --------------------------------------------------------
    # STEP 3: PREPARE GOOGLE DRIVE REQUEST
    # --------------------------------------------------------

    headers = {
        "Authorization": f"Bearer {access_token}"
    }

    params = {
        "pageSize": 1000,
        "q": "trashed = false",
        "orderBy": "folder,name",
        "fields": (
            "nextPageToken,"
            "files(id,name,mimeType,size,parents,webViewLink,"
            "md5Checksum,createdTime,modifiedTime)"
        ),
        "includeItemsFromAllDrives": "true",
        "supportsAllDrives": "true"
    }

    all_files = []
    page_token = None

    # --------------------------------------------------------
    # STEP 4: FETCH ALL GOOGLE DRIVE FILES
    # --------------------------------------------------------

    while True:

        if page_token:

            params["pageToken"] = page_token

        else:

            params.pop("pageToken", None)

        try:

            response = requests.get(
                GOOGLE_DRIVE_URL,
                headers=headers,
                params=params,
                timeout=60
            )

        except requests.RequestException:

            raise HTTPException(
                status_code=502,
                detail="Unable to connect to Google Drive."
            )

        # Refresh and retry if Google returns 401.

        if response.status_code == 401:

            access_token = refresh_google_access_token(
                cloud_account_id,
                refresh_token
            )

            headers["Authorization"] = (
                f"Bearer {access_token}"
            )

            try:

                response = requests.get(
                    GOOGLE_DRIVE_URL,
                    headers=headers,
                    params=params,
                    timeout=60
                )

            except requests.RequestException:

                raise HTTPException(
                    status_code=502,
                    detail="Google Drive retry failed."
                )

        if not response.ok:

            raise HTTPException(
                status_code=502,
                detail=(
                    "Google Drive API error: "
                    + response.text[:500]
                )
            )

        data = response.json()

        all_files.extend(
            data.get("files", [])
        )

        page_token = data.get("nextPageToken")

        if not page_token:
            break

    # --------------------------------------------------------
    # STEP 5: SAVE FILE METADATA IN DATABASE
    # --------------------------------------------------------

    saved_files = []

    try:

        with engine.begin() as connection:

            # FIRST PASS: INSERT OR UPDATE ALL FILES

            for file in all_files:

                provider_file_id = file["id"]

                file_name = file.get(
                    "name",
                    "Unnamed file"
                )

                mime_type = file.get("mimeType")

                file_size = int(
                    file.get("size") or 0
                )

                web_url = file.get("webViewLink")

                checksum = file.get("md5Checksum")

                is_folder = (
                    mime_type
                    == "application/vnd.google-apps.folder"
                )

                existing = connection.execute(
                    text("""
                        SELECT id
                        FROM cloud_files
                        WHERE cloud_account_id = :account_id
                          AND provider_file_id = :provider_file_id
                        LIMIT 1
                    """),
                    {
                        "account_id": cloud_account_id,
                        "provider_file_id": provider_file_id
                    }
                ).fetchone()

                if existing:

                    local_id = existing[0]

                    connection.execute(
                        text("""
                            UPDATE cloud_files
                            SET
                                file_name = :file_name,
                                mime_type = :mime_type,
                                file_size = :file_size,
                                is_folder = :is_folder,
                                web_url = :web_url,
                                checksum = :checksum,
                                parent_file_id = NULL,
                                updated_at = NOW()
                            WHERE id = :id
                        """),
                        {
                            "id": local_id,
                            "file_name": file_name,
                            "mime_type": mime_type,
                            "file_size": file_size,
                            "is_folder": is_folder,
                            "web_url": web_url,
                            "checksum": checksum
                        }
                    )

                else:

                    local_id = uuid4()

                    connection.execute(
                        text("""
                            INSERT INTO cloud_files (
                                id,
                                cloud_account_id,
                                provider_file_id,
                                file_name,
                                mime_type,
                                file_size,
                                is_folder,
                                web_url,
                                checksum,
                                created_at,
                                updated_at
                            )
                            VALUES (
                                :id,
                                :account_id,
                                :provider_file_id,
                                :file_name,
                                :mime_type,
                                :file_size,
                                :is_folder,
                                :web_url,
                                :checksum,
                                NOW(),
                                NOW()
                            )
                        """),
                        {
                            "id": local_id,
                            "account_id": cloud_account_id,
                            "provider_file_id": provider_file_id,
                            "file_name": file_name,
                            "mime_type": mime_type,
                            "file_size": file_size,
                            "is_folder": is_folder,
                            "web_url": web_url,
                            "checksum": checksum
                        }
                    )

            # SECOND PASS: RESOLVE PARENT FOLDERS

            for file in all_files:

                parents = file.get("parents", [])

                if not parents:
                    continue

                parent = connection.execute(
                    text("""
                        SELECT id
                        FROM cloud_files
                        WHERE cloud_account_id = :account_id
                          AND provider_file_id = :parent_id
                        LIMIT 1
                    """),
                    {
                        "account_id": cloud_account_id,
                        "parent_id": parents[0]
                    }
                ).fetchone()

                if parent:

                    connection.execute(
                        text("""
                            UPDATE cloud_files
                            SET
                                parent_file_id = :parent_id,
                                updated_at = NOW()
                            WHERE cloud_account_id = :account_id
                              AND provider_file_id = :provider_file_id
                        """),
                        {
                            "parent_id": parent[0],
                            "account_id": cloud_account_id,
                            "provider_file_id": file["id"]
                        }
                    )

            # THIRD PASS: PREPARE RESPONSE

            for file in all_files:

                saved = connection.execute(
                    text("""
                        SELECT id, parent_file_id
                        FROM cloud_files
                        WHERE cloud_account_id = :account_id
                          AND provider_file_id = :provider_file_id
                        LIMIT 1
                    """),
                    {
                        "account_id": cloud_account_id,
                        "provider_file_id": file["id"]
                    }
                ).fetchone()

                if saved:

                    saved_files.append({
                        "id": str(saved[0]),
                        "provider_file_id": file["id"],
                        "file_name": file.get("name"),
                        "mime_type": file.get("mimeType"),
                        "file_size": int(
                            file.get("size") or 0
                        ),
                        "is_folder": (
                            file.get("mimeType")
                            == "application/vnd.google-apps.folder"
                        ),
                        "web_url": file.get("webViewLink"),
                        "parent_file_id": (
                            str(saved[1])
                            if saved[1]
                            else None
                        )
                    })

    except SQLAlchemyError:

        raise HTTPException(
            status_code=500,
            detail="Unable to save Google Drive files in database."
        )

    # --------------------------------------------------------
    # STEP 6: RETURN RESPONSE
    # --------------------------------------------------------

    return {
        "success": True,
        "message": "Google Drive files fetched successfully",

        "account": {
            "id": cloud_account_id,
            "provider": provider,
            "email": account_email
        },

        "total_files": len(saved_files),

        "files": saved_files
    }
