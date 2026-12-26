# from fastapi.middleware.cors import CORSMiddleware
# import os
# import secrets

# from datetime import datetime, timezone, timedelta
# from urllib.parse import urlencode
# from uuid import uuid4, UUID

# import requests

# from dotenv import load_dotenv

# from fastapi import FastAPI, HTTPException
# from fastapi.responses import RedirectResponse

# from sqlalchemy import create_engine, text
# from sqlalchemy.exc import SQLAlchemyError




# # from fastapi import Depends
# # from auth import get_current_user

# from user_service import get_or_create_app_user
# from fastapi import Depends
# from auth import get_current_user



# # ============================================================
# # LOAD ENVIRONMENT VARIABLES
# # ============================================================

# load_dotenv()

# DATABASE_URL = os.getenv("DATABASE_URL")

# GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
# GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

# GOOGLE_REDIRECT_URI = os.getenv(
#     "GOOGLE_REDIRECT_URI",
#     "http://localhost:8000/auth/google/callback"
# )

# # ============================================================
# # DROPBOX OAUTH CONFIGURATION
# # ============================================================

# DROPBOX_APP_KEY = os.getenv("DROPBOX_APP_KEY")

# DROPBOX_APP_SECRET = os.getenv("DROPBOX_APP_SECRET")

# DROPBOX_REDIRECT_URI = os.getenv(
#     "DROPBOX_REDIRECT_URI",
#     "http://localhost:8000/auth/dropbox/callback"
# )

# DROPBOX_AUTH_URL = "https://www.dropbox.com/oauth2/authorize"

# DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"

# DROPBOX_API_BASE_URL = "https://api.dropboxapi.com/2"

# DROPBOX_CONTENT_BASE_URL = "https://content.dropboxapi.com/2"





# # ============================================================
# # VALIDATE ENVIRONMENT VARIABLES
# # ============================================================

# if not DATABASE_URL:
#     raise RuntimeError("DATABASE_URL is not set in .env")

# if not GOOGLE_CLIENT_ID:
#     raise RuntimeError("GOOGLE_CLIENT_ID is not set in .env")

# if not GOOGLE_CLIENT_SECRET:
#     raise RuntimeError("GOOGLE_CLIENT_SECRET is not set in .env")


# # ============================================================
# # DATABASE CONNECTION
# # ============================================================

# engine = create_engine(
#     DATABASE_URL,
#     pool_pre_ping=True
# )


# # ============================================================
# # FASTAPI APPLICATION
# # ============================================================

# app = FastAPI(
#     title="SyncCloud API",
#     description="Cloud-to-cloud file transfer platform",
#     version="1.0.0"
# )

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:3000"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # ============================================================
# # AUTHENTICATED APPLICATION USER DEPENDENCY
# # ============================================================

# def get_current_app_user(
#     current_user: dict = Depends(get_current_user)
# ):
#     return get_or_create_app_user(
#         engine,
#         current_user
#     )


# # ============================================================
# # GOOGLE OAUTH SETTINGS
# # ============================================================

# GOOGLE_AUTH_URL = (
#     "https://accounts.google.com/o/oauth2/v2/auth"
# )

# GOOGLE_TOKEN_URL = (
#     "https://oauth2.googleapis.com/token"
# )

# GOOGLE_USERINFO_URL = (
#     "https://www.googleapis.com/oauth2/v2/userinfo"
# )

# GOOGLE_DRIVE_URL = (
#     "https://www.googleapis.com/drive/v3/files"
# )


# GOOGLE_SCOPES = [
#     "openid",
#     "email",
#     "profile",
#     "https://www.googleapis.com/auth/drive"
# ]


# # Temporary OAuth state storage for local development.
# # Use Redis or a database-backed session store in production.

# oauth_states = {}


# # ============================================================
# # ROOT ENDPOINT
# # ============================================================

# @app.get("/")
# def root():

#     return {
#         "app": "SyncCloud",
#         "status": "running"
#     }


# # ============================================================
# # HEALTH CHECK
# # ============================================================

# @app.get("/health")
# def health():

#     return {
#         "status": "healthy"
#     }


# # ============================================================
# # DATABASE TEST
# # ============================================================

# @app.get("/database-test")
# def database_test():

#     try:

#         with engine.connect() as connection:

#             result = connection.execute(
#                 text("SELECT 1")
#             )

#             return {
#                 "database": "connected",
#                 "test": result.scalar()
#             }

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Database connection failed."
#         )


# # ============================================================
# # GOOGLE LOGIN
# # ============================================================

# @app.get("/auth/google/login")
# def google_login(return_to_app: bool = False):

#     state = secrets.token_urlsafe(32)

#     oauth_states[state] = {
#         "created_at": datetime.now(timezone.utc),
#         "return_to_app": return_to_app
#     }

#     params = {
#         "client_id": GOOGLE_CLIENT_ID,
#         "redirect_uri": GOOGLE_REDIRECT_URI,
#         "response_type": "code",
#         "scope": " ".join(GOOGLE_SCOPES),
#         "access_type": "offline",
#         "prompt": "consent",
#         "state": state
#     }

#     google_url = (
#         f"{GOOGLE_AUTH_URL}?{urlencode(params)}"
#     )

#     return RedirectResponse(url=google_url)


# # ============================================================
# # GOOGLE CALLBACK
# # ============================================================

# @app.get("/auth/google/callback")
# def google_callback(
#     code: str | None = None,
#     state: str | None = None,
#     error: str | None = None
# ):

#     # Handle Google authorization errors.

#     if error:

#         raise HTTPException(
#             status_code=400,
#             detail=f"Google authorization failed: {error}"
#         )

#     if not code:

#         raise HTTPException(
#             status_code=400,
#             detail="Authorization code was not provided."
#         )

#     if not state:

#         raise HTTPException(
#             status_code=400,
#             detail="OAuth state was not provided."
#         )

#     # Validate OAuth state.

#     state_data = oauth_states.pop(state, None)

#     if not state_data:

#         raise HTTPException(
#             status_code=400,
#             detail="Invalid or expired OAuth state."
#         )

#     # Reject old OAuth states.

#     if (
#         datetime.now(timezone.utc) - state_data["created_at"]
#         > timedelta(minutes=10)
#     ):

#         raise HTTPException(
#             status_code=400,
#             detail="OAuth state has expired. Please try again."
#         )

#     # --------------------------------------------------------
#     # EXCHANGE AUTHORIZATION CODE FOR TOKENS
#     # --------------------------------------------------------

#     try:

#         token_response = requests.post(
#             GOOGLE_TOKEN_URL,
#             data={
#                 "code": code,
#                 "client_id": GOOGLE_CLIENT_ID,
#                 "client_secret": GOOGLE_CLIENT_SECRET,
#                 "redirect_uri": GOOGLE_REDIRECT_URI,
#                 "grant_type": "authorization_code"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google's token service."
#         )

#     if not token_response.ok:

#         raise HTTPException(
#             status_code=401,
#             detail="Google authorization code exchange failed."
#         )

#     token_data = token_response.json()

#     access_token = token_data.get("access_token")
#     refresh_token = token_data.get("refresh_token")

#     token_type = token_data.get(
#         "token_type",
#         "Bearer"
#     )

#     expires_in = int(
#         token_data.get("expires_in", 3600)
#     )

#     scope = token_data.get("scope")

#     if not access_token:

#         raise HTTPException(
#             status_code=502,
#             detail="Google did not return an access token."
#         )

#     expires_at = (
#         datetime.now(timezone.utc)
#         + timedelta(seconds=expires_in)
#     )

#     # --------------------------------------------------------
#     # GET GOOGLE ACCOUNT INFORMATION
#     # --------------------------------------------------------

#     try:

#         userinfo_response = requests.get(
#             GOOGLE_USERINFO_URL,
#             headers={
#                 "Authorization": f"Bearer {access_token}"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to retrieve Google account information."
#         )

#     if not userinfo_response.ok:

#         raise HTTPException(
#             status_code=502,
#             detail="Google account information request failed."
#         )

#     google_user = userinfo_response.json()

#     google_id = google_user.get("id")
#     google_email = google_user.get("email")
#     google_name = google_user.get("name")

#     if not google_email:

#         raise HTTPException(
#             status_code=400,
#             detail="Google account email was not returned."
#         )

#     # --------------------------------------------------------
#     # SAVE USER, CLOUD ACCOUNT AND TOKENS
#     # --------------------------------------------------------

#     try:

#         with engine.begin() as connection:

#             # SAVE OR UPDATE USER

#             existing_user = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM users
#                     WHERE email = :email
#                     LIMIT 1
#                 """),
#                 {
#                     "email": google_email
#                 }
#             ).fetchone()

#             if existing_user:

#                 user_id = existing_user[0]

#                 connection.execute(
#                     text("""
#                         UPDATE users
#                         SET
#                             name = :name,
#                             updated_at = NOW()
#                         WHERE id = :user_id
#                     """),
#                     {
#                         "name": google_name,
#                         "user_id": user_id
#                     }
#                 )

#             else:

#                 user_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO users (
#                             id,
#                             name,
#                             email,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :name,
#                             :email,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": user_id,
#                         "name": google_name,
#                         "email": google_email
#                     }
#                 )

#             # SAVE OR UPDATE CLOUD ACCOUNT

#             existing_account = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM cloud_accounts
#                     WHERE user_id = :user_id
#                       AND provider = :provider
#                       AND account_email = :account_email
#                     LIMIT 1
#                 """),
#                 {
#                     "user_id": user_id,
#                     "provider": "google_drive",
#                     "account_email": google_email
#                 }
#             ).fetchone()

#             if existing_account:

#                 cloud_account_id = existing_account[0]

#                 connection.execute(
#                     text("""
#                         UPDATE cloud_accounts
#                         SET
#                             account_name = :account_name,
#                             is_active = TRUE,
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "account_name": google_name,
#                         "id": cloud_account_id
#                     }
#                 )

#             else:

#                 cloud_account_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO cloud_accounts (
#                             id,
#                             user_id,
#                             provider,
#                             account_email,
#                             account_name,
#                             is_active,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :user_id,
#                             :provider,
#                             :account_email,
#                             :account_name,
#                             TRUE,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": cloud_account_id,
#                         "user_id": user_id,
#                         "provider": "google_drive",
#                         "account_email": google_email,
#                         "account_name": google_name
#                     }
#                 )

#             # SAVE OR UPDATE OAUTH TOKENS

#             existing_token = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM oauth_tokens
#                     WHERE cloud_account_id = :cloud_account_id
#                     LIMIT 1
#                 """),
#                 {
#                     "cloud_account_id": cloud_account_id
#                 }
#             ).fetchone()

#             if existing_token:

#                 token_id = existing_token[0]

#                 connection.execute(
#                     text("""
#                         UPDATE oauth_tokens
#                         SET
#                             access_token_encrypted = :access_token,
#                             refresh_token_encrypted = COALESCE(
#                                 :refresh_token,
#                                 refresh_token_encrypted
#                             ),
#                             token_type = :token_type,
#                             expires_at = :expires_at,
#                             scope = COALESCE(:scope, scope),
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope,
#                         "id": token_id
#                     }
#                 )

#             else:

#                 token_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO oauth_tokens (
#                             id,
#                             cloud_account_id,
#                             access_token_encrypted,
#                             refresh_token_encrypted,
#                             token_type,
#                             expires_at,
#                             scope,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :cloud_account_id,
#                             :access_token,
#                             :refresh_token,
#                             :token_type,
#                             :expires_at,
#                             :scope,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": token_id,
#                         "cloud_account_id": cloud_account_id,
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope
#                     }
#                 )

#         if state_data.get("return_to_app"):
#             return RedirectResponse("http://localhost:3000/cloud-accounts")

#         # SUCCESS RESPONSE

#         return {
#             "success": True,
#             "message": "Google account connected successfully",

#             "user": {
#                 "id": str(user_id),
#                 "name": google_name,
#                 "email": google_email
#             },

#             "cloud_account": {
#                 "id": str(cloud_account_id),
#                 "provider": "google_drive",
#                 "email": google_email
#             },

#             "google": {
#                 "google_id": google_id,
#                 "email": google_email,
#                 "name": google_name
#             },

#             "token": {
#                 "token_type": token_type,
#                 "expires_at": expires_at.isoformat(),
#                 "scope": scope,
#                 "refresh_token_received": bool(refresh_token)
#             }
#         }

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Database operation failed while saving Google account."
#         )


# # ============================================================
# # GOOGLE DRIVE TEST
# # ============================================================

# @app.get("/auth/google/drive-test")
# def google_drive_test(access_token: str):

#     try:

#         response = requests.get(
#             GOOGLE_DRIVE_URL,
#             params={
#                 "pageSize": 10,
#                 "q": "trashed = false",
#                 "fields": "files(id,name,mimeType,size,webViewLink)"
#             },
#             headers={
#                 "Authorization": f"Bearer {access_token}"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google Drive."
#         )

#     if not response.ok:

#         raise HTTPException(
#             status_code=response.status_code,
#             detail="Google Drive request failed."
#         )

#     files = response.json().get("files", [])

#     return {
#         "success": True,
#         "message": "Google Drive connected successfully",
#         "files_found": len(files),
#         "files": files
#     }


# # ============================================================
# # GOOGLE ACCESS TOKEN REFRESH
# # ============================================================

# def refresh_google_access_token(
#     cloud_account_id,
#     refresh_token
# ):

#     if not refresh_token:

#         raise HTTPException(
#             status_code=401,
#             detail="Google refresh token is missing. Please reconnect Google Drive."
#         )

#     try:

#         token_response = requests.post(
#             GOOGLE_TOKEN_URL,
#             data={
#                 "client_id": GOOGLE_CLIENT_ID,
#                 "client_secret": GOOGLE_CLIENT_SECRET,
#                 "refresh_token": refresh_token,
#                 "grant_type": "refresh_token"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google's token service."
#         )

#     if not token_response.ok:

#         print(
#             "Google token refresh failed:",
#             token_response.status_code,
#             token_response.text
#         )

#         raise HTTPException(
#             status_code=401,
#             detail="Google token refresh failed. Please reconnect Google Drive."
#         )

#     token_data = token_response.json()

#     new_access_token = token_data.get("access_token")

#     if not new_access_token:

#         raise HTTPException(
#             status_code=502,
#             detail="Google did not return a refreshed access token."
#         )

#     expires_in = int(
#         token_data.get("expires_in", 3600)
#     )

#     new_expires_at = (
#         datetime.now(timezone.utc)
#         + timedelta(seconds=expires_in)
#     )

#     try:

#         with engine.begin() as connection:

#             result = connection.execute(
#                 text("""
#                     UPDATE oauth_tokens
#                     SET
#                         access_token_encrypted = :access_token,
#                         refresh_token_encrypted = COALESCE(
#                             :refresh_token,
#                             refresh_token_encrypted
#                         ),
#                         token_type = :token_type,
#                         expires_at = :expires_at,
#                         scope = COALESCE(:scope, scope),
#                         updated_at = NOW()
#                     WHERE cloud_account_id = :cloud_account_id
#                 """),
#                 {
#                     "access_token": new_access_token,
#                     "refresh_token": token_data.get("refresh_token"),
#                     "token_type": token_data.get(
#                         "token_type",
#                         "Bearer"
#                     ),
#                     "expires_at": new_expires_at,
#                     "scope": token_data.get("scope"),
#                     "cloud_account_id": cloud_account_id
#                 }
#             )

#             if result.rowcount == 0:

#                 raise HTTPException(
#                     status_code=404,
#                     detail="OAuth token record not found."
#                 )

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to save refreshed Google access token."
#         )

#     return new_access_token


# # ============================================================
# # GOOGLE DRIVE FILE LISTING
# # ============================================================

# def require_owned_account(account_id, user_id):
#     with engine.connect() as c:
#         row = c.execute(text("SELECT id FROM cloud_accounts WHERE id=:id AND user_id=:user_id"), {"id": account_id, "user_id": user_id}).first()
#     if not row:
#         raise HTTPException(404, "Cloud account not found.")

# @app.get("/cloud-accounts/{cloud_account_id}/files")
# def owned_files(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(cloud_account_id, app_user["id"])
#     return get_google_drive_files(str(cloud_account_id))

# def get_google_drive_files(cloud_account_id: str):

#     # --------------------------------------------------------
#     # STEP 1: GET ACCOUNT AND OAUTH TOKENS
#     # --------------------------------------------------------

#     try:

#         with engine.connect() as connection:

#             account = connection.execute(
#                 text("""
#                     SELECT
#                         ca.id,
#                         ca.provider,
#                         ca.account_email,
#                         ot.access_token_encrypted,
#                         ot.refresh_token_encrypted,
#                         ot.expires_at
#                     FROM cloud_accounts ca
#                     JOIN oauth_tokens ot
#                         ON ot.cloud_account_id = ca.id
#                     WHERE ca.id = :account_id
#                       AND ca.is_active = TRUE
#                     LIMIT 1
#                 """),
#                 {
#                     "account_id": cloud_account_id
#                 }
#             ).fetchone()

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to retrieve cloud account from database."
#         )

#     if not account:

#         raise HTTPException(
#             status_code=404,
#             detail="Connected cloud account or token not found."
#         )

#     provider = account[1]
#     account_email = account[2]
#     access_token = account[3]
#     refresh_token = account[4]
#     expires_at = account[5]

#     if provider == "dropbox":
#         return get_dropbox_files(cloud_account_id)

#     if provider != "google_drive":

#         raise HTTPException(
#             status_code=400,
#             detail="Unsupported cloud provider."
#         )

#     if not access_token:

#         raise HTTPException(
#             status_code=401,
#             detail="Google access token is missing. Please reconnect Google Drive."
#         )

#     # --------------------------------------------------------
#     # STEP 2: CHECK TOKEN EXPIRATION
#     # --------------------------------------------------------

#     if expires_at:

#         if expires_at.tzinfo is None:

#             expires_at = expires_at.replace(
#                 tzinfo=timezone.utc
#             )

#         else:

#             expires_at = expires_at.astimezone(
#                 timezone.utc
#             )

#     if (
#         not expires_at
#         or expires_at <= (
#             datetime.now(timezone.utc)
#             + timedelta(minutes=2)
#         )
#     ):

#         access_token = refresh_google_access_token(
#             cloud_account_id,
#             refresh_token
#         )

#     # --------------------------------------------------------
#     # STEP 3: PREPARE GOOGLE DRIVE REQUEST
#     # --------------------------------------------------------

#     headers = {
#         "Authorization": f"Bearer {access_token}"
#     }

#     params = {
#         "pageSize": 1000,
#         "q": "trashed = false",
#         "orderBy": "folder,name",
#         "fields": (
#             "nextPageToken,"
#             "files(id,name,mimeType,size,parents,webViewLink,"
#             "md5Checksum,createdTime,modifiedTime)"
#         ),
#         "includeItemsFromAllDrives": "true",
#         "supportsAllDrives": "true"
#     }

#     all_files = []
#     page_token = None

#     # --------------------------------------------------------
#     # STEP 4: FETCH ALL GOOGLE DRIVE FILES
#     # --------------------------------------------------------

#     while True:

#         if page_token:

#             params["pageToken"] = page_token

#         else:

#             params.pop("pageToken", None)

#         try:

#             response = requests.get(
#                 GOOGLE_DRIVE_URL,
#                 headers=headers,
#                 params=params,
#                 timeout=60
#             )

#         except requests.RequestException:

#             raise HTTPException(
#                 status_code=502,
#                 detail="Unable to connect to Google Drive."
#             )

#         # Refresh and retry if Google returns 401.

#         if response.status_code == 401:

#             access_token = refresh_google_access_token(
#                 cloud_account_id,
#                 refresh_token
#             )

#             headers["Authorization"] = (
#                 f"Bearer {access_token}"
#             )

#             try:

#                 response = requests.get(
#                     GOOGLE_DRIVE_URL,
#                     headers=headers,
#                     params=params,
#                     timeout=60
#                 )

#             except requests.RequestException:

#                 raise HTTPException(
#                     status_code=502,
#                     detail="Google Drive retry failed."
#                 )

#         if not response.ok:

#             raise HTTPException(
#                 status_code=502,
#                 detail=(
#                     "Google Drive API error: "
#                     + response.text[:500]
#                 )
#             )

#         data = response.json()

#         all_files.extend(
#             data.get("files", [])
#         )

#         page_token = data.get("nextPageToken")

#         if not page_token:
#             break

#     # --------------------------------------------------------
#     # STEP 5: SAVE FILE METADATA IN DATABASE
#     # --------------------------------------------------------

#     saved_files = []

#     try:

#         with engine.begin() as connection:

#             # FIRST PASS: INSERT OR UPDATE ALL FILES

#             for file in all_files:

#                 provider_file_id = file["id"]

#                 file_name = file.get(
#                     "name",
#                     "Unnamed file"
#                 )

#                 mime_type = file.get("mimeType")

#                 file_size = int(
#                     file.get("size") or 0
#                 )

#                 web_url = file.get("webViewLink")

#                 checksum = file.get("md5Checksum")

#                 is_folder = (
#                     mime_type
#                     == "application/vnd.google-apps.folder"
#                 )

#                 existing = connection.execute(
#                     text("""
#                         SELECT id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :provider_file_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "provider_file_id": provider_file_id
#                     }
#                 ).fetchone()

#                 if existing:

#                     local_id = existing[0]

#                     connection.execute(
#                         text("""
#                             UPDATE cloud_files
#                             SET
#                                 file_name = :file_name,
#                                 mime_type = :mime_type,
#                                 file_size = :file_size,
#                                 is_folder = :is_folder,
#                                 web_url = :web_url,
#                                 checksum = :checksum,
#                                 parent_file_id = NULL,
#                                 updated_at = NOW()
#                             WHERE id = :id
#                         """),
#                         {
#                             "id": local_id,
#                             "file_name": file_name,
#                             "mime_type": mime_type,
#                             "file_size": file_size,
#                             "is_folder": is_folder,
#                             "web_url": web_url,
#                             "checksum": checksum
#                         }
#                     )

#                 else:

#                     local_id = uuid4()

#                     connection.execute(
#                         text("""
#                             INSERT INTO cloud_files (
#                                 id,
#                                 cloud_account_id,
#                                 provider_file_id,
#                                 file_name,
#                                 mime_type,
#                                 file_size,
#                                 is_folder,
#                                 web_url,
#                                 checksum,
#                                 created_at,
#                                 updated_at
#                             )
#                             VALUES (
#                                 :id,
#                                 :account_id,
#                                 :provider_file_id,
#                                 :file_name,
#                                 :mime_type,
#                                 :file_size,
#                                 :is_folder,
#                                 :web_url,
#                                 :checksum,
#                                 NOW(),
#                                 NOW()
#                             )
#                         """),
#                         {
#                             "id": local_id,
#                             "account_id": cloud_account_id,
#                             "provider_file_id": provider_file_id,
#                             "file_name": file_name,
#                             "mime_type": mime_type,
#                             "file_size": file_size,
#                             "is_folder": is_folder,
#                             "web_url": web_url,
#                             "checksum": checksum
#                         }
#                     )

#             # SECOND PASS: RESOLVE PARENT FOLDERS

#             for file in all_files:

#                 parents = file.get("parents", [])

#                 if not parents:
#                     continue

#                 parent = connection.execute(
#                     text("""
#                         SELECT id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :parent_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "parent_id": parents[0]
#                     }
#                 ).fetchone()

#                 if parent:

#                     connection.execute(
#                         text("""
#                             UPDATE cloud_files
#                             SET
#                                 parent_file_id = :parent_id,
#                                 updated_at = NOW()
#                             WHERE cloud_account_id = :account_id
#                               AND provider_file_id = :provider_file_id
#                         """),
#                         {
#                             "parent_id": parent[0],
#                             "account_id": cloud_account_id,
#                             "provider_file_id": file["id"]
#                         }
#                     )

#             # THIRD PASS: PREPARE RESPONSE

#             for file in all_files:

#                 saved = connection.execute(
#                     text("""
#                         SELECT id, parent_file_id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :provider_file_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "provider_file_id": file["id"]
#                     }
#                 ).fetchone()

#                 if saved:

#                     saved_files.append({
#                         "id": str(saved[0]),
#                         "provider_file_id": file["id"],
#                         "file_name": file.get("name"),
#                         "mime_type": file.get("mimeType"),
#                         "file_size": int(
#                             file.get("size") or 0
#                         ),
#                         "is_folder": (
#                             file.get("mimeType")
#                             == "application/vnd.google-apps.folder"
#                         ),
#                         "web_url": file.get("webViewLink"),
#                         "parent_file_id": (
#                             str(saved[1])
#                             if saved[1]
#                             else None
#                         )
#                     })

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to save Google Drive files in database."
#         )

#     # --------------------------------------------------------
#     # STEP 6: RETURN RESPONSE
#     # --------------------------------------------------------

#     return {
#         "success": True,
#         "message": "Google Drive files fetched successfully",

#         "account": {
#             "id": cloud_account_id,
#             "provider": provider,
#             "email": account_email
#         },

#         "total_files": len(saved_files),

#         "files": saved_files
#     }


# # ============================================================
# # DROPBOX INTEGRATION
# # ============================================================
# import json
# import mimetypes
# from urllib.parse import quote
# from pydantic import BaseModel

# DROPBOX_SCOPES = "account_info.read files.metadata.read files.metadata.write files.content.read files.content.write"
# dropbox_states = {}

# def provider_request(method, url, **kwargs):
#     try:
#         response = requests.request(method, url, timeout=60, **kwargs)
#     except requests.RequestException:
#         raise HTTPException(502, "Cloud provider connection failed.")
#     if not response.ok:
#         raise HTTPException(502, f"Cloud provider request failed (HTTP {response.status_code}).")
#     return response

# def dropbox_config():
#     if not DROPBOX_APP_KEY or not DROPBOX_APP_SECRET:
#         raise HTTPException(503, "Dropbox credentials are not configured.")

# @app.get("/auth/dropbox/login")
# def dropbox_login(return_to_app: bool = False):
#     dropbox_config()
#     state = secrets.token_urlsafe(32)
#     dropbox_states[state] = (datetime.now(timezone.utc), return_to_app)
#     return RedirectResponse(DROPBOX_AUTH_URL + "?" + urlencode({
#         "client_id": DROPBOX_APP_KEY, "redirect_uri": DROPBOX_REDIRECT_URI,
#         "response_type": "code", "token_access_type": "offline",
#         "scope": DROPBOX_SCOPES, "state": state
#     }))

# @app.get("/auth/dropbox/callback")
# def dropbox_callback(code: str = None, state: str = None, error: str = None):
#     dropbox_config()
#     state_data = dropbox_states.pop(state, None)
#     created = state_data[0] if state_data else None
#     if not created or datetime.now(timezone.utc) - created > timedelta(minutes=10):
#         raise HTTPException(400, "Invalid or expired Dropbox OAuth state.")
#     if error or not code:
#         raise HTTPException(400, "Dropbox authorization declined or incomplete.")
#     token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={
#         "code": code, "grant_type": "authorization_code", "redirect_uri": DROPBOX_REDIRECT_URI
#     }).json()
#     access_token = token["access_token"]
#     refresh_token = token.get("refresh_token")
#     token_type = token.get("token_type", "Bearer")
#     scope = token.get("scope")
#     expires_at = datetime.now(timezone.utc) + timedelta(seconds=int(token["expires_in"]))
#     profile = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_current_account", headers={"Authorization": "Bearer " + access_token}).json()
#     email = profile.get("email")
#     name = profile.get("name", {}).get("display_name")
#     if not email:
#         raise HTTPException(400, "Dropbox account email missing.")
#     try:

#         with engine.begin() as connection:

#             # SAVE OR UPDATE USER

#             existing_user = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM users
#                     WHERE email = :email
#                     LIMIT 1
#                 """),
#                 {
#                     "email": email
#                 }
#             ).fetchone()

#             if existing_user:

#                 user_id = existing_user[0]

#                 connection.execute(
#                     text("""
#                         UPDATE users
#                         SET
#                             name = :name,
#                             updated_at = NOW()
#                         WHERE id = :user_id
#                     """),
#                     {
#                         "name": name,
#                         "user_id": user_id
#                     }
#                 )

#             else:

#                 user_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO users (
#                             id,
#                             name,
#                             email,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :name,
#                             :email,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": user_id,
#                         "name": name,
#                         "email": email
#                     }
#                 )

#             # SAVE OR UPDATE CLOUD ACCOUNT

#             existing_account = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM cloud_accounts
#                     WHERE user_id = :user_id
#                       AND provider = :provider
#                       AND account_email = :account_email
#                     LIMIT 1
#                 """),
#                 {
#                     "user_id": user_id,
#                     "provider": "dropbox",
#                     "account_email": email
#                 }
#             ).fetchone()

#             if existing_account:

#                 cloud_account_id = existing_account[0]

#                 connection.execute(
#                     text("""
#                         UPDATE cloud_accounts
#                         SET
#                             account_name = :account_name,
#                             is_active = TRUE,
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "account_name": name,
#                         "id": cloud_account_id
#                     }
#                 )

#             else:

#                 cloud_account_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO cloud_accounts (
#                             id,
#                             user_id,
#                             provider,
#                             account_email,
#                             account_name,
#                             is_active,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :user_id,
#                             :provider,
#                             :account_email,
#                             :account_name,
#                             TRUE,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": cloud_account_id,
#                         "user_id": user_id,
#                         "provider": "dropbox",
#                         "account_email": email,
#                         "account_name": name
#                     }
#                 )

#             # SAVE OR UPDATE OAUTH TOKENS

#             existing_token = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM oauth_tokens
#                     WHERE cloud_account_id = :cloud_account_id
#                     LIMIT 1
#                 """),
#                 {
#                     "cloud_account_id": cloud_account_id
#                 }
#             ).fetchone()

#             if existing_token:

#                 token_id = existing_token[0]

#                 connection.execute(
#                     text("""
#                         UPDATE oauth_tokens
#                         SET
#                             access_token_encrypted = :access_token,
#                             refresh_token_encrypted = COALESCE(
#                                 :refresh_token,
#                                 refresh_token_encrypted
#                             ),
#                             token_type = :token_type,
#                             expires_at = :expires_at,
#                             scope = COALESCE(:scope, scope),
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope,
#                         "id": token_id
#                     }
#                 )

#             else:

#                 token_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO oauth_tokens (
#                             id,
#                             cloud_account_id,
#                             access_token_encrypted,
#                             refresh_token_encrypted,
#                             token_type,
#                             expires_at,
#                             scope,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :cloud_account_id,
#                             :access_token,
#                             :refresh_token,
#                             :token_type,
#                             :expires_at,
#                             :scope,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": token_id,
#                         "cloud_account_id": cloud_account_id,
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope
#                     }
#                 )

#         if state_data[1]:
#             return RedirectResponse("http://localhost:3000/cloud-accounts")
#         return {"success": True, "message": "Dropbox account connected successfully", "user": {"id": str(user_id), "email": email}, "cloud_account": {"id": str(cloud_account_id), "provider": "dropbox", "email": email}}
#     except SQLAlchemyError:
#         raise HTTPException(500, "Unable to save Dropbox account.")

# def refresh_dropbox_access_token(account_id, refresh_token):
#     dropbox_config()
#     if not refresh_token:
#         raise HTTPException(401, "Reconnect Dropbox: refresh token missing.")
#     token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={"grant_type": "refresh_token", "refresh_token": refresh_token}).json()
#     with engine.begin() as c:
#         c.execute(text("""UPDATE oauth_tokens SET access_token_encrypted=:token,
#             refresh_token_encrypted=COALESCE(:refresh,refresh_token_encrypted),
#             expires_at=:expires, updated_at=NOW() WHERE cloud_account_id=:id"""),
#             dict(token=token["access_token"], refresh=token.get("refresh_token"), expires=datetime.now(timezone.utc)+timedelta(seconds=int(token["expires_in"])), id=account_id))
#     return token["access_token"]

# def valid_token(account_id, provider, force=False):
#     with engine.connect() as c:
#         row = c.execute(text("""SELECT ca.account_email, ot.access_token_encrypted, ot.refresh_token_encrypted, ot.expires_at
#             FROM cloud_accounts ca JOIN oauth_tokens ot ON ot.cloud_account_id=ca.id
#             WHERE ca.id=:id AND ca.provider=:provider AND ca.is_active=TRUE LIMIT 1"""), dict(id=account_id, provider=provider)).fetchone()
#     if not row:
#         raise HTTPException(404, "Connected account not found for provider.")
#     email, token, refresh, expires = row
#     if expires and expires.tzinfo is None:
#         expires = expires.replace(tzinfo=timezone.utc)
#     if force or not token or not expires or expires <= datetime.now(timezone.utc)+timedelta(minutes=2):
#         fn = refresh_dropbox_access_token if provider == "dropbox" else refresh_google_access_token
#         token = fn(account_id, refresh)
#     return token, email

# def dropbox_rpc(account_id, endpoint, payload):
#     token, _ = valid_token(account_id, "dropbox")
#     return provider_request("POST", DROPBOX_API_BASE_URL + endpoint, headers={"Authorization": "Bearer " + token}, json=payload).json()

# def get_dropbox_files(cloud_account_id):
#     _, email = valid_token(cloud_account_id, "dropbox")
#     page = dropbox_rpc(cloud_account_id, "/files/list_folder", {"path": "", "recursive": True})
#     entries = list(page["entries"])
#     while page["has_more"]:
#         page = dropbox_rpc(cloud_account_id, "/files/list_folder/continue", {"cursor": page["cursor"]})
#         entries.extend(page["entries"])
#     entries = [e for e in entries if e[".tag"] in ("file", "folder")]
#     files, paths = [], {}
#     with engine.begin() as c:
#         for e in entries:
#             folder = e[".tag"] == "folder"
#             row = c.execute(text("SELECT id FROM cloud_files WHERE cloud_account_id=:account AND provider_file_id=:pid LIMIT 1"), dict(account=cloud_account_id,pid=e["id"])).fetchone()
#             local = row[0] if row else uuid4()
#             mime = "application/vnd.dropbox.folder" if folder else (mimetypes.guess_type(e["name"])[0] or "application/octet-stream")
#             p = dict(id=local,account=cloud_account_id,pid=e["id"],name=e["name"],mime=mime,size=e.get("size",0),folder=folder,checksum=e.get("content_hash"))
#             if row:
#                 c.execute(text("""UPDATE cloud_files SET file_name=:name,mime_type=:mime,file_size=:size,is_folder=:folder,checksum=:checksum,web_url=NULL,parent_file_id=NULL,updated_at=NOW() WHERE id=:id"""),p)
#             else:
#                 c.execute(text("""INSERT INTO cloud_files(id,cloud_account_id,provider_file_id,file_name,mime_type,file_size,is_folder,checksum,created_at,updated_at) VALUES(:id,:account,:pid,:name,:mime,:size,:folder,:checksum,NOW(),NOW())"""),p)
#             paths[e["path_lower"]] = local
#             files.append(dict(id=str(local),provider_file_id=e["id"],file_name=e["name"],mime_type=mime,file_size=p["size"],is_folder=folder,web_url=None,parent_file_id=None))
#         for e,f in zip(entries,files):
#             parent = paths.get(e["path_lower"].rsplit("/",1)[0])
#             if parent:
#                 c.execute(text("UPDATE cloud_files SET parent_file_id=:parent WHERE id=:id"),dict(parent=parent,id=f["id"]))
#                 f["parent_file_id"] = str(parent)
#     return dict(success=True,message="Dropbox files fetched successfully",account=dict(id=cloud_account_id,provider="dropbox",email=email),total_files=len(files),files=files)

# @app.get("/dropbox/files/{cloud_account_id}")
# @app.post("/dropbox/sync/{cloud_account_id}")
# def dropbox_files_route(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(cloud_account_id, app_user["id"])
#     return get_dropbox_files(str(cloud_account_id))

# class MigrationRequest(BaseModel):
#     source_account_id: str
#     destination_account_id: str
#     file_ids: list[str]

# MAX_COPY_BYTES = 20 * 1024 * 1024
# EXPORTS = {"application/vnd.google-apps.document": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"), "application/vnd.google-apps.spreadsheet": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"), "application/vnd.google-apps.presentation": ("application/vnd.openxmlformats-officedocument.presentationml.presentation", ".pptx")}

# def bounded_download(url, headers, params=None, method="GET"):
#     try:
#         with requests.request(method,url,headers=headers,params=params,stream=True,timeout=60) as r:
#             if not r.ok:
#                 raise HTTPException(502, f"Download failed (HTTP {r.status_code}).")
#             data = bytearray()
#             for chunk in r.iter_content(65536):
#                 data.extend(chunk)
#                 if len(data)>MAX_COPY_BYTES:
#                     raise HTTPException(413,"File exceeds local 20 MiB copy limit.")
#             return bytes(data)
#     except requests.RequestException:
#         raise HTTPException(502,"Download connection failed.")

# def transfer_with_history(body, source, destination, job_id):
#     results=[]
#     for index, file_id in enumerate(body.file_ids):
#         name = None
#         size = 0
#         try:
#             with engine.connect() as c:
#                 f=c.execute(text("SELECT provider_file_id,file_name,mime_type,is_folder FROM cloud_files WHERE id=:id AND cloud_account_id=:account"),dict(id=file_id,account=body.source_account_id)).fetchone()
#             if not f or f[3]:
#                 raise HTTPException(400,"File missing or folder migration unsupported.")
#             pid,name,mime,_=f
#             src, _ = valid_token(body.source_account_id, source)
#             dst, _ = valid_token(body.destination_account_id, destination)
#             sh={"Authorization":"Bearer "+src}
#             dh={"Authorization":"Bearer "+dst}
#             if source=="google_drive":
#                 url=GOOGLE_DRIVE_URL+"/"+quote(pid,safe="")
#                 if mime in EXPORTS:
#                     mime,ext=EXPORTS[mime]
#                     if not name.lower().endswith(ext): name+=ext
#                     data=bounded_download(url+"/export",sh,{"mimeType":mime})
#                 elif (mime or "").startswith("application/vnd.google-apps."):
#                     raise HTTPException(400,"Unsupported Google native file type.")
#                 else:
#                     data=bounded_download(url,sh,{"alt":"media","supportsAllDrives":"true"})
#             elif source == "dropbox":
#                 sh["Dropbox-API-Arg"] = json.dumps({"path": pid})
#                 data = bounded_download(DROPBOX_CONTENT_BASE_URL + "/files/download", sh, method="POST")
#             else:
#                 raise HTTPException(400, "Unsupported source provider.")

#             if destination == "dropbox":
#                 if "/" in name or "\\" in name or name in (".", ".."):
#                     raise HTTPException(400, "Filename incompatible with Dropbox.")
#                 dh.update({"Content-Type": "application/octet-stream", "Dropbox-API-Arg": json.dumps({"path": "/" + name, "mode": "add", "autorename": True, "mute": False})})
#                 result = provider_request("POST", DROPBOX_CONTENT_BASE_URL + "/files/upload", headers=dh, data=data).json()
#             elif destination == "google_drive":
#                 result = upload_google(dh, name, mime, data)
#             else:
#                 raise HTTPException(400, "Unsupported destination provider.")
#             size = len(data)
#             results.append(dict(file_id=file_id,status="success",destination_file_id=result.get("id"),file_name=result.get("name",name),web_url=result.get("webViewLink")))
#         except HTTPException as exc:
#             results.append(dict(file_id=file_id,status="failed",error=exc.detail))
#         except Exception:
#             results.append(dict(file_id=file_id,status="failed",error="Unexpected transfer error; verify destination before retrying."))
#         record_history_item(job_id, index, results[-1], name, size)
#     return dict(success=all(r["status"]=="success" for r in results),results=results)

# def upload_google(headers,name,mime,data):
#     boundary=uuid4().hex
#     metadata=json.dumps({"name":name}).encode()
#     body=(f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode()+metadata+f"\r\n--{boundary}\r\nContent-Type: {mime or 'application/octet-stream'}\r\n\r\n".encode()+data+f"\r\n--{boundary}--\r\n".encode())
#     return provider_request("POST","https://www.googleapis.com/upload/drive/v3/files",headers={**headers,"Content-Type":f"multipart/related; boundary={boundary}"},params={"uploadType":"multipart","fields":"id,name,webViewLink"},data=body).json()

# @app.post("/migration/google-to-dropbox")
# def google_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "google_drive", "dropbox", app_user["id"])

# @app.post("/migration/dropbox-to-google")
# def dropbox_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "dropbox", "google_drive", app_user["id"])

# @app.post("/migration/google-to-google")
# def google_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "google_drive", "google_drive", app_user["id"])

# @app.post("/migration/dropbox-to-dropbox")
# def dropbox_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "dropbox", "dropbox", app_user["id"])

# # ============================================================
# # LIST AUTHENTICATED USER'S CLOUD ACCOUNTS
# # ============================================================

# @app.get("/cloud-accounts")
# def list_cloud_accounts(
#     app_user: dict = Depends(get_current_app_user)
# ):

#     user_id = app_user["id"]

#     with engine.connect() as c:

#         rows = c.execute(
#             text("""
#                 SELECT
#                     id,
#                     provider,
#                     account_email,
#                     account_name
#                 FROM cloud_accounts
#                 WHERE is_active = TRUE
#                   AND user_id = :user_id
#                 ORDER BY created_at
#             """),
#             {
#                 "user_id": user_id
#             }
#         ).mappings().all()

#     return {
#         "accounts": [
#             dict(row) for row in rows
#         ]
#     }


# # LOCAL DEVELOPMENT ACCOUNT MANAGEMENT
# # Existing /cloud-accounts response remains unchanged.
# from uuid import UUID

# @app.get("/cloud-accounts/manage")
# def manage_accounts(
#     app_user: dict = Depends(get_current_app_user)
# ):
#     with engine.connect() as c:
#         rows = c.execute(text("""SELECT ca.id, ca.provider, ca.account_email,
#             ca.account_name, ca.is_active,
#             EXISTS (SELECT 1 FROM oauth_tokens ot WHERE ot.cloud_account_id=ca.id
#                 AND ot.access_token_encrypted IS NOT NULL) AS has_token,
#             (SELECT MAX(cf.updated_at) FROM cloud_files cf WHERE cf.cloud_account_id=ca.id) AS last_file_update
#             FROM cloud_accounts ca
#             WHERE ca.user_id = :user_id
#             ORDER BY ca.created_at"""), {"user_id": app_user["id"]}).mappings().all()
#     return {"accounts": [dict(r) for r in rows]}

# def managed_provider(account_id):
#     with engine.connect() as c:
#         provider = c.execute(text("SELECT provider FROM cloud_accounts WHERE id=:id AND is_active=TRUE"), {"id": account_id}).scalar()
#     if provider not in ("google_drive", "dropbox"):
#         raise HTTPException(404, "Active supported account not found.")
#     return provider

# @app.get("/cloud-accounts/{account_id}/quota")
# def account_quota(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     provider = managed_provider(account_id)
#     token, _ = valid_token(account_id, provider)
#     headers = {"Authorization": "Bearer " + token}
#     if provider == "google_drive":
#         data = provider_request("GET", "https://www.googleapis.com/drive/v3/about", headers=headers, params={"fields": "storageQuota"}).json()["storageQuota"]
#         return {"used": int(data.get("usage", 0)), "limit": int(data["limit"]) if "limit" in data else None}
#     data = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_space_usage", headers=headers).json()
#     return {"used": data["used"], "limit": data.get("allocation", {}).get("allocated")}

# @app.post("/cloud-accounts/{account_id}/sync")
# def sync_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     managed_provider(account_id)
#     result = get_google_drive_files(str(account_id))
#     return {"success": True, "total_files": result["total_files"]}

# @app.post("/cloud-accounts/{account_id}/disconnect")
# def disconnect_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     with engine.begin() as c:
#         result = c.execute(text("UPDATE cloud_accounts SET is_active=FALSE, updated_at=NOW() WHERE id=:id"), {"id": account_id})
#         if not result.rowcount:
#             raise HTTPException(404, "Account not found.")
#         c.execute(text("DELETE FROM oauth_tokens WHERE cloud_account_id=:id"), {"id": account_id})
#     return {"success": True}


# # STEP 10: Persistent migration history (local development only)
# HISTORY_DDL = [
# """CREATE TABLE IF NOT EXISTS migration_history_jobs (
#  id UUID PRIMARY KEY, source_account_id UUID NOT NULL, destination_account_id UUID NOT NULL,
#  source_provider TEXT NOT NULL, destination_provider TEXT NOT NULL,
#  source_email TEXT, destination_email TEXT, status TEXT NOT NULL DEFAULT 'running',
#  total_files INTEGER NOT NULL, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
#  completed_at TIMESTAMPTZ, error_message TEXT)""",
# """CREATE TABLE IF NOT EXISTS migration_history_items (
#  job_id UUID NOT NULL REFERENCES migration_history_jobs(id), item_index INTEGER NOT NULL,
#  source_file_id TEXT NOT NULL, file_name TEXT, destination_file_id TEXT,
#  status TEXT NOT NULL, transferred_bytes BIGINT NOT NULL DEFAULT 0, error_message TEXT,
#  PRIMARY KEY(job_id,item_index))"""
# ]

# @app.on_event("startup")
# def initialize_history():
#     with engine.begin() as c:
#         for statement in HISTORY_DDL:
#             c.execute(text(statement))

# def record_history_item(job_id, index, result, name, size):
#     with engine.begin() as c:
#         c.execute(text("""INSERT INTO migration_history_items
#           (job_id,item_index,source_file_id,file_name,destination_file_id,status,transferred_bytes,error_message)
#           VALUES (:job,:idx,:fid,:name,:dest,:status,:size,:error)"""),
#           dict(job=job_id,idx=index,fid=result['file_id'],name=result.get('file_name') or name,
#                dest=result.get('destination_file_id'),status=result['status'],size=size,error=result.get('error')))

# def migrate_files(body, source, destination, user_id):
#     if not body.file_ids:
#         raise HTTPException(400, "Select at least one file.")
#     try:
#         src_id, dst_id = UUID(body.source_account_id), UUID(body.destination_account_id)
#         for fid in body.file_ids:
#             UUID(fid)
#     except ValueError:
#         raise HTTPException(400, "Invalid account or file ID.")
#     if src_id == dst_id:
#         raise HTTPException(400, "Choose two different cloud accounts.")
#     if len({UUID(fid) for fid in body.file_ids}) != len(body.file_ids):
#         raise HTTPException(400, "Duplicate file IDs are not allowed.")
#     job = uuid4()
#     with engine.begin() as c:
#         accounts = []
#         for aid, provider in [(src_id,source),(dst_id,destination)]:
#             row = c.execute(text("SELECT account_email FROM cloud_accounts WHERE id=:id AND provider=:provider AND is_active=TRUE AND user_id=:user_id"),dict(id=aid,provider=provider,user_id=user_id)).fetchone()
#             if not row:
#                 raise HTTPException(404,"Active cloud account not found.")
#             accounts.append(row[0])
#         c.execute(text("""INSERT INTO migration_history_jobs
#           (id,user_id,source_account_id,destination_account_id,source_provider,destination_provider,source_email,destination_email,total_files)
#           VALUES (:id,:user_id,:src,:dst,:sp,:dp,:se,:de,:total)"""),dict(id=job,user_id=user_id,src=src_id,dst=dst_id,sp=source,dp=destination,se=accounts[0],de=accounts[1],total=len(body.file_ids)))
#     try:
#         response = transfer_with_history(body,source,destination,job)
#         count = sum(r['status']=='success' for r in response['results'])
#         status = 'completed' if count==len(body.file_ids) else ('partial' if count else 'failed')
#         with engine.begin() as c:
#             c.execute(text("UPDATE migration_history_jobs SET status=:status,completed_at=NOW() WHERE id=:id"),dict(status=status,id=job))
#         return {**response,'migration_id':str(job)}
#     except Exception as exc:
#         with engine.begin() as c:
#             c.execute(text("UPDATE migration_history_jobs SET status='interrupted',completed_at=NOW(),error_message=:error WHERE id=:id"),dict(id=job,error=str(exc.detail) if isinstance(exc,HTTPException) else 'Migration interrupted; verify destination before retrying.'))
#         raise

# @app.get('/migration-history')
# def migration_history(app_user: dict = Depends(get_current_app_user)):
#     with engine.connect() as c:
#         rows=c.execute(text("""SELECT j.*, COALESCE(i.successful_files,0) AS successful_files,
#           COALESCE(i.failed_files,0) AS failed_files, COALESCE(i.total_bytes,0) AS total_bytes
#           FROM migration_history_jobs j LEFT JOIN LATERAL
#           (SELECT COUNT(*) FILTER (WHERE status='success') AS successful_files,
#            COUNT(*) FILTER (WHERE status='failed') AS failed_files,
#            SUM(transferred_bytes) AS total_bytes FROM migration_history_items WHERE job_id=j.id) i ON TRUE
#           WHERE j.user_id = :user_id ORDER BY j.started_at DESC"""), {"user_id": app_user["id"]}).mappings().all()
#     return {'migrations':[dict(r) for r in rows]}

# @app.get('/migration-history/stats')
# def history_stats(app_user: dict = Depends(get_current_app_user)):
#     rows=migration_history(app_user)['migrations']
#     return {'total':len(rows), **{status:sum(r['status']==status for r in rows) for status in ('completed','partial','failed','running','interrupted')}}

# @app.get('/migration-history/{job_id}')
# def history_details(job_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     with engine.connect() as c:
#         job=c.execute(text('SELECT * FROM migration_history_jobs WHERE id=:id AND user_id=:user_id'),dict(id=job_id,user_id=app_user['id'])).mappings().first()
#         if not job:
#             raise HTTPException(404,'Migration not found.')
#         items=c.execute(text('SELECT * FROM migration_history_items WHERE job_id=:id ORDER BY item_index'),dict(id=job_id)).mappings().all()
#     return {'migration':dict(job),'items':[dict(i) for i in items]}


# # ============================================================
# # AUTHENTICATED SYNCCLOUD USER
# # ============================================================

# @app.get("/auth/me")
# def auth_me(
#     current_user: dict = Depends(get_current_user)
# ):
#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     return {
#         "authenticated": True,
#         "user": current_user,
#         "app_user": app_user,
#     }





# from fastapi.middleware.cors import CORSMiddleware
# import os
# import secrets

# from datetime import datetime, timezone, timedelta
# from urllib.parse import urlencode
# from uuid import uuid4, UUID

# import requests

# from dotenv import load_dotenv

# from fastapi import FastAPI, HTTPException
# from fastapi.responses import RedirectResponse

# from sqlalchemy import create_engine, text
# from sqlalchemy.exc import SQLAlchemyError




# # from fastapi import Depends
# # from auth import get_current_user

# from user_service import get_or_create_app_user
# from fastapi import Depends
# from auth import get_current_user



# # ============================================================
# # LOAD ENVIRONMENT VARIABLES
# # ============================================================

# load_dotenv()

# DATABASE_URL = os.getenv("DATABASE_URL")

# GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
# GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

# GOOGLE_REDIRECT_URI = os.getenv(
#     "GOOGLE_REDIRECT_URI",
#     "http://localhost:8000/auth/google/callback"
# )

# # ============================================================
# # DROPBOX OAUTH CONFIGURATION
# # ============================================================

# DROPBOX_APP_KEY = os.getenv("DROPBOX_APP_KEY")

# DROPBOX_APP_SECRET = os.getenv("DROPBOX_APP_SECRET")

# DROPBOX_REDIRECT_URI = os.getenv(
#     "DROPBOX_REDIRECT_URI",
#     "http://localhost:8000/auth/dropbox/callback"
# )

# DROPBOX_AUTH_URL = "https://www.dropbox.com/oauth2/authorize"

# DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"

# DROPBOX_API_BASE_URL = "https://api.dropboxapi.com/2"

# DROPBOX_CONTENT_BASE_URL = "https://content.dropboxapi.com/2"





# # ============================================================
# # VALIDATE ENVIRONMENT VARIABLES
# # ============================================================

# if not DATABASE_URL:
#     raise RuntimeError("DATABASE_URL is not set in .env")

# if not GOOGLE_CLIENT_ID:
#     raise RuntimeError("GOOGLE_CLIENT_ID is not set in .env")

# if not GOOGLE_CLIENT_SECRET:
#     raise RuntimeError("GOOGLE_CLIENT_SECRET is not set in .env")


# # ============================================================
# # DATABASE CONNECTION
# # ============================================================

# engine = create_engine(
#     DATABASE_URL,
#     pool_pre_ping=True
# )


# # ============================================================
# # FASTAPI APPLICATION
# # ============================================================

# app = FastAPI(
#     title="SyncCloud API",
#     description="Cloud-to-cloud file transfer platform",
#     version="1.0.0"
# )

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "http://localhost:3000",
#         "http://127.0.0.1:3000",
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # ============================================================
# # AUTHENTICATED APPLICATION USER DEPENDENCY
# # ============================================================

# def get_current_app_user(
#     current_user: dict = Depends(get_current_user)
# ):
#     return get_or_create_app_user(
#         engine,
#         current_user
#     )


# # ============================================================
# # GOOGLE OAUTH SETTINGS
# # ============================================================

# GOOGLE_AUTH_URL = (
#     "https://accounts.google.com/o/oauth2/v2/auth"
# )

# GOOGLE_TOKEN_URL = (
#     "https://oauth2.googleapis.com/token"
# )

# GOOGLE_USERINFO_URL = (
#     "https://www.googleapis.com/oauth2/v2/userinfo"
# )

# GOOGLE_DRIVE_URL = (
#     "https://www.googleapis.com/drive/v3/files"
# )


# GOOGLE_SCOPES = [
#     "openid",
#     "email",
#     "profile",
#     "https://www.googleapis.com/auth/drive"
# ]


# # Temporary OAuth state storage for local development.
# # Use Redis or a database-backed session store in production.

# oauth_states = {}


# # ============================================================
# # ROOT ENDPOINT
# # ============================================================

# @app.get("/")
# def root():

#     return {
#         "app": "SyncCloud",
#         "status": "running"
#     }


# # ============================================================
# # HEALTH CHECK
# # ============================================================

# @app.get("/health")
# def health():

#     return {
#         "status": "healthy"
#     }


# # ============================================================
# # DATABASE TEST
# # ============================================================

# @app.get("/database-test")
# def database_test():

#     try:

#         with engine.connect() as connection:

#             result = connection.execute(
#                 text("SELECT 1")
#             )

#             return {
#                 "database": "connected",
#                 "test": result.scalar()
#             }

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Database connection failed."
#         )


# # ============================================================
# # GOOGLE LOGIN
# # ============================================================

# @app.get("/auth/google/login")
# def google_login(return_to_app: bool = False):

#     state = secrets.token_urlsafe(32)

#     oauth_states[state] = {
#         "created_at": datetime.now(timezone.utc),
#         "return_to_app": return_to_app
#     }

#     params = {
#         "client_id": GOOGLE_CLIENT_ID,
#         "redirect_uri": GOOGLE_REDIRECT_URI,
#         "response_type": "code",
#         "scope": " ".join(GOOGLE_SCOPES),
#         "access_type": "offline",
#         "prompt": "consent select_account",
#         "state": state
#     }

#     google_url = (
#         f"{GOOGLE_AUTH_URL}?{urlencode(params)}"
#     )

#     return RedirectResponse(url=google_url)


# # ============================================================
# # GOOGLE CALLBACK
# # ============================================================

# @app.get("/auth/google/callback")
# def google_callback(
#     code: str | None = None,
#     state: str | None = None,
#     error: str | None = None
# ):

#     # Handle Google authorization errors.

#     if error:

#         raise HTTPException(
#             status_code=400,
#             detail=f"Google authorization failed: {error}"
#         )

#     if not code:

#         raise HTTPException(
#             status_code=400,
#             detail="Authorization code was not provided."
#         )

#     if not state:

#         raise HTTPException(
#             status_code=400,
#             detail="OAuth state was not provided."
#         )

#     # Validate OAuth state.

#     state_data = oauth_states.pop(state, None)

#     if not state_data:

#         raise HTTPException(
#             status_code=400,
#             detail="Invalid or expired OAuth state."
#         )

#     # Reject old OAuth states.

#     if (
#         datetime.now(timezone.utc) - state_data["created_at"]
#         > timedelta(minutes=10)
#     ):

#         raise HTTPException(
#             status_code=400,
#             detail="OAuth state has expired. Please try again."
#         )

#     # --------------------------------------------------------
#     # EXCHANGE AUTHORIZATION CODE FOR TOKENS
#     # --------------------------------------------------------

#     try:

#         token_response = requests.post(
#             GOOGLE_TOKEN_URL,
#             data={
#                 "code": code,
#                 "client_id": GOOGLE_CLIENT_ID,
#                 "client_secret": GOOGLE_CLIENT_SECRET,
#                 "redirect_uri": GOOGLE_REDIRECT_URI,
#                 "grant_type": "authorization_code"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google's token service."
#         )

#     if not token_response.ok:

#         raise HTTPException(
#             status_code=401,
#             detail="Google authorization code exchange failed."
#         )

#     token_data = token_response.json()

#     access_token = token_data.get("access_token")
#     refresh_token = token_data.get("refresh_token")

#     token_type = token_data.get(
#         "token_type",
#         "Bearer"
#     )

#     expires_in = int(
#         token_data.get("expires_in", 3600)
#     )

#     scope = token_data.get("scope")

#     if not access_token:

#         raise HTTPException(
#             status_code=502,
#             detail="Google did not return an access token."
#         )

#     expires_at = (
#         datetime.now(timezone.utc)
#         + timedelta(seconds=expires_in)
#     )

#     # --------------------------------------------------------
#     # GET GOOGLE ACCOUNT INFORMATION
#     # --------------------------------------------------------

#     try:

#         userinfo_response = requests.get(
#             GOOGLE_USERINFO_URL,
#             headers={
#                 "Authorization": f"Bearer {access_token}"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to retrieve Google account information."
#         )

#     if not userinfo_response.ok:

#         raise HTTPException(
#             status_code=502,
#             detail="Google account information request failed."
#         )

#     google_user = userinfo_response.json()

#     google_id = google_user.get("id")
#     google_email = google_user.get("email")
#     google_name = google_user.get("name")

#     if not google_email:

#         raise HTTPException(
#             status_code=400,
#             detail="Google account email was not returned."
#         )

#     # --------------------------------------------------------
#     # SAVE USER, CLOUD ACCOUNT AND TOKENS
#     # --------------------------------------------------------

#     try:

#         with engine.begin() as connection:

#             # SAVE OR UPDATE USER

#             existing_user = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM users
#                     WHERE email = :email
#                     LIMIT 1
#                 """),
#                 {
#                     "email": google_email
#                 }
#             ).fetchone()

#             if existing_user:

#                 user_id = existing_user[0]

#                 connection.execute(
#                     text("""
#                         UPDATE users
#                         SET
#                             name = :name,
#                             updated_at = NOW()
#                         WHERE id = :user_id
#                     """),
#                     {
#                         "name": google_name,
#                         "user_id": user_id
#                     }
#                 )

#             else:

#                 user_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO users (
#                             id,
#                             name,
#                             email,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :name,
#                             :email,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": user_id,
#                         "name": google_name,
#                         "email": google_email
#                     }
#                 )

#             # SAVE OR UPDATE CLOUD ACCOUNT

#             existing_account = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM cloud_accounts
#                     WHERE user_id = :user_id
#                       AND provider = :provider
#                       AND account_email = :account_email
#                     LIMIT 1
#                 """),
#                 {
#                     "user_id": user_id,
#                     "provider": "google_drive",
#                     "account_email": google_email
#                 }
#             ).fetchone()

#             if existing_account:

#                 cloud_account_id = existing_account[0]

#                 connection.execute(
#                     text("""
#                         UPDATE cloud_accounts
#                         SET
#                             account_name = :account_name,
#                             is_active = TRUE,
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "account_name": google_name,
#                         "id": cloud_account_id
#                     }
#                 )

#             else:

#                 cloud_account_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO cloud_accounts (
#                             id,
#                             user_id,
#                             provider,
#                             account_email,
#                             account_name,
#                             is_active,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :user_id,
#                             :provider,
#                             :account_email,
#                             :account_name,
#                             TRUE,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": cloud_account_id,
#                         "user_id": user_id,
#                         "provider": "google_drive",
#                         "account_email": google_email,
#                         "account_name": google_name
#                     }
#                 )

#             # SAVE OR UPDATE OAUTH TOKENS

#             existing_token = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM oauth_tokens
#                     WHERE cloud_account_id = :cloud_account_id
#                     LIMIT 1
#                 """),
#                 {
#                     "cloud_account_id": cloud_account_id
#                 }
#             ).fetchone()

#             if existing_token:

#                 token_id = existing_token[0]

#                 connection.execute(
#                     text("""
#                         UPDATE oauth_tokens
#                         SET
#                             access_token_encrypted = :access_token,
#                             refresh_token_encrypted = COALESCE(
#                                 :refresh_token,
#                                 refresh_token_encrypted
#                             ),
#                             token_type = :token_type,
#                             expires_at = :expires_at,
#                             scope = COALESCE(:scope, scope),
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope,
#                         "id": token_id
#                     }
#                 )

#             else:

#                 token_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO oauth_tokens (
#                             id,
#                             cloud_account_id,
#                             access_token_encrypted,
#                             refresh_token_encrypted,
#                             token_type,
#                             expires_at,
#                             scope,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :cloud_account_id,
#                             :access_token,
#                             :refresh_token,
#                             :token_type,
#                             :expires_at,
#                             :scope,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": token_id,
#                         "cloud_account_id": cloud_account_id,
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope
#                     }
#                 )

#         if state_data.get("return_to_app"):
#             return RedirectResponse("http://localhost:3000/cloud-accounts")

#         # SUCCESS RESPONSE

#         return {
#             "success": True,
#             "message": "Google account connected successfully",

#             "user": {
#                 "id": str(user_id),
#                 "name": google_name,
#                 "email": google_email
#             },

#             "cloud_account": {
#                 "id": str(cloud_account_id),
#                 "provider": "google_drive",
#                 "email": google_email
#             },

#             "google": {
#                 "google_id": google_id,
#                 "email": google_email,
#                 "name": google_name
#             },

#             "token": {
#                 "token_type": token_type,
#                 "expires_at": expires_at.isoformat(),
#                 "scope": scope,
#                 "refresh_token_received": bool(refresh_token)
#             }
#         }

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Database operation failed while saving Google account."
#         )


# # ============================================================
# # GOOGLE DRIVE TEST
# # ============================================================

# @app.get("/auth/google/drive-test")
# def google_drive_test(access_token: str):

#     try:

#         response = requests.get(
#             GOOGLE_DRIVE_URL,
#             params={
#                 "pageSize": 10,
#                 "q": "trashed = false",
#                 "fields": "files(id,name,mimeType,size,webViewLink)"
#             },
#             headers={
#                 "Authorization": f"Bearer {access_token}"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google Drive."
#         )

#     if not response.ok:

#         raise HTTPException(
#             status_code=response.status_code,
#             detail="Google Drive request failed."
#         )

#     files = response.json().get("files", [])

#     return {
#         "success": True,
#         "message": "Google Drive connected successfully",
#         "files_found": len(files),
#         "files": files
#     }


# # ============================================================
# # GOOGLE ACCESS TOKEN REFRESH
# # ============================================================

# def refresh_google_access_token(
#     cloud_account_id,
#     refresh_token
# ):

#     if not refresh_token:

#         raise HTTPException(
#             status_code=401,
#             detail="Google refresh token is missing. Please reconnect Google Drive."
#         )

#     try:

#         token_response = requests.post(
#             GOOGLE_TOKEN_URL,
#             data={
#                 "client_id": GOOGLE_CLIENT_ID,
#                 "client_secret": GOOGLE_CLIENT_SECRET,
#                 "refresh_token": refresh_token,
#                 "grant_type": "refresh_token"
#             },
#             timeout=30
#         )

#     except requests.RequestException:

#         raise HTTPException(
#             status_code=502,
#             detail="Unable to connect to Google's token service."
#         )

#     if not token_response.ok:

#         print(
#             "Google token refresh failed:",
#             token_response.status_code,
#             token_response.text
#         )

#         raise HTTPException(
#             status_code=401,
#             detail="Google token refresh failed. Please reconnect Google Drive."
#         )

#     token_data = token_response.json()

#     new_access_token = token_data.get("access_token")

#     if not new_access_token:

#         raise HTTPException(
#             status_code=502,
#             detail="Google did not return a refreshed access token."
#         )

#     expires_in = int(
#         token_data.get("expires_in", 3600)
#     )

#     new_expires_at = (
#         datetime.now(timezone.utc)
#         + timedelta(seconds=expires_in)
#     )

#     try:

#         with engine.begin() as connection:

#             result = connection.execute(
#                 text("""
#                     UPDATE oauth_tokens
#                     SET
#                         access_token_encrypted = :access_token,
#                         refresh_token_encrypted = COALESCE(
#                             :refresh_token,
#                             refresh_token_encrypted
#                         ),
#                         token_type = :token_type,
#                         expires_at = :expires_at,
#                         scope = COALESCE(:scope, scope),
#                         updated_at = NOW()
#                     WHERE cloud_account_id = :cloud_account_id
#                 """),
#                 {
#                     "access_token": new_access_token,
#                     "refresh_token": token_data.get("refresh_token"),
#                     "token_type": token_data.get(
#                         "token_type",
#                         "Bearer"
#                     ),
#                     "expires_at": new_expires_at,
#                     "scope": token_data.get("scope"),
#                     "cloud_account_id": cloud_account_id
#                 }
#             )

#             if result.rowcount == 0:

#                 raise HTTPException(
#                     status_code=404,
#                     detail="OAuth token record not found."
#                 )

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to save refreshed Google access token."
#         )

#     return new_access_token


# # ============================================================
# # GOOGLE DRIVE FILE LISTING
# # ============================================================

# def require_owned_account(account_id, user_id):
#     with engine.connect() as c:
#         row = c.execute(text("SELECT id FROM cloud_accounts WHERE id=:id AND user_id=:user_id"), {"id": account_id, "user_id": user_id}).first()
#     if not row:
#         raise HTTPException(404, "Cloud account not found.")

# @app.get("/cloud-accounts/{cloud_account_id}/files")
# def owned_files(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(cloud_account_id, app_user["id"])
#     return get_google_drive_files(str(cloud_account_id))

# def get_google_drive_files(cloud_account_id: str):

#     # --------------------------------------------------------
#     # STEP 1: GET ACCOUNT AND OAUTH TOKENS
#     # --------------------------------------------------------

#     try:

#         with engine.connect() as connection:

#             account = connection.execute(
#                 text("""
#                     SELECT
#                         ca.id,
#                         ca.provider,
#                         ca.account_email,
#                         ot.access_token_encrypted,
#                         ot.refresh_token_encrypted,
#                         ot.expires_at
#                     FROM cloud_accounts ca
#                     JOIN oauth_tokens ot
#                         ON ot.cloud_account_id = ca.id
#                     WHERE ca.id = :account_id
#                       AND ca.is_active = TRUE
#                     LIMIT 1
#                 """),
#                 {
#                     "account_id": cloud_account_id
#                 }
#             ).fetchone()

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to retrieve cloud account from database."
#         )

#     if not account:

#         raise HTTPException(
#             status_code=404,
#             detail="Connected cloud account or token not found."
#         )

#     provider = account[1]
#     account_email = account[2]
#     access_token = account[3]
#     refresh_token = account[4]
#     expires_at = account[5]

#     if provider == "dropbox":
#         return get_dropbox_files(cloud_account_id)

#     if provider != "google_drive":

#         raise HTTPException(
#             status_code=400,
#             detail="Unsupported cloud provider."
#         )

#     if not access_token:

#         raise HTTPException(
#             status_code=401,
#             detail="Google access token is missing. Please reconnect Google Drive."
#         )

#     # --------------------------------------------------------
#     # STEP 2: CHECK TOKEN EXPIRATION
#     # --------------------------------------------------------

#     if expires_at:

#         if expires_at.tzinfo is None:

#             expires_at = expires_at.replace(
#                 tzinfo=timezone.utc
#             )

#         else:

#             expires_at = expires_at.astimezone(
#                 timezone.utc
#             )

#     if (
#         not expires_at
#         or expires_at <= (
#             datetime.now(timezone.utc)
#             + timedelta(minutes=2)
#         )
#     ):

#         access_token = refresh_google_access_token(
#             cloud_account_id,
#             refresh_token
#         )

#     # --------------------------------------------------------
#     # STEP 3: PREPARE GOOGLE DRIVE REQUEST
#     # --------------------------------------------------------

#     headers = {
#         "Authorization": f"Bearer {access_token}"
#     }

#     params = {
#         "pageSize": 1000,
#         "q": "trashed = false",
#         "orderBy": "folder,name",
#         "fields": (
#             "nextPageToken,"
#             "files(id,name,mimeType,size,parents,webViewLink,"
#             "md5Checksum,createdTime,modifiedTime)"
#         ),
#         "includeItemsFromAllDrives": "true",
#         "supportsAllDrives": "true"
#     }

#     all_files = []
#     page_token = None

#     # --------------------------------------------------------
#     # STEP 4: FETCH ALL GOOGLE DRIVE FILES
#     # --------------------------------------------------------

#     while True:

#         if page_token:

#             params["pageToken"] = page_token

#         else:

#             params.pop("pageToken", None)

#         try:

#             response = requests.get(
#                 GOOGLE_DRIVE_URL,
#                 headers=headers,
#                 params=params,
#                 timeout=60
#             )

#         except requests.RequestException:

#             raise HTTPException(
#                 status_code=502,
#                 detail="Unable to connect to Google Drive."
#             )

#         # Refresh and retry if Google returns 401.

#         if response.status_code == 401:

#             access_token = refresh_google_access_token(
#                 cloud_account_id,
#                 refresh_token
#             )

#             headers["Authorization"] = (
#                 f"Bearer {access_token}"
#             )

#             try:

#                 response = requests.get(
#                     GOOGLE_DRIVE_URL,
#                     headers=headers,
#                     params=params,
#                     timeout=60
#                 )

#             except requests.RequestException:

#                 raise HTTPException(
#                     status_code=502,
#                     detail="Google Drive retry failed."
#                 )

#         if not response.ok:

#             raise HTTPException(
#                 status_code=502,
#                 detail=(
#                     "Google Drive API error: "
#                     + response.text[:500]
#                 )
#             )

#         data = response.json()

#         all_files.extend(
#             data.get("files", [])
#         )

#         page_token = data.get("nextPageToken")

#         if not page_token:
#             break

#     # --------------------------------------------------------
#     # STEP 5: SAVE FILE METADATA IN DATABASE
#     # --------------------------------------------------------

#     saved_files = []

#     try:

#         with engine.begin() as connection:

#             # FIRST PASS: INSERT OR UPDATE ALL FILES

#             for file in all_files:

#                 provider_file_id = file["id"]

#                 file_name = file.get(
#                     "name",
#                     "Unnamed file"
#                 )

#                 mime_type = file.get("mimeType")

#                 file_size = int(
#                     file.get("size") or 0
#                 )

#                 web_url = file.get("webViewLink")

#                 checksum = file.get("md5Checksum")

#                 is_folder = (
#                     mime_type
#                     == "application/vnd.google-apps.folder"
#                 )

#                 existing = connection.execute(
#                     text("""
#                         SELECT id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :provider_file_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "provider_file_id": provider_file_id
#                     }
#                 ).fetchone()

#                 if existing:

#                     local_id = existing[0]

#                     connection.execute(
#                         text("""
#                             UPDATE cloud_files
#                             SET
#                                 file_name = :file_name,
#                                 mime_type = :mime_type,
#                                 file_size = :file_size,
#                                 is_folder = :is_folder,
#                                 web_url = :web_url,
#                                 checksum = :checksum,
#                                 parent_file_id = NULL,
#                                 updated_at = NOW()
#                             WHERE id = :id
#                         """),
#                         {
#                             "id": local_id,
#                             "file_name": file_name,
#                             "mime_type": mime_type,
#                             "file_size": file_size,
#                             "is_folder": is_folder,
#                             "web_url": web_url,
#                             "checksum": checksum
#                         }
#                     )

#                 else:

#                     local_id = uuid4()

#                     connection.execute(
#                         text("""
#                             INSERT INTO cloud_files (
#                                 id,
#                                 cloud_account_id,
#                                 provider_file_id,
#                                 file_name,
#                                 mime_type,
#                                 file_size,
#                                 is_folder,
#                                 web_url,
#                                 checksum,
#                                 created_at,
#                                 updated_at
#                             )
#                             VALUES (
#                                 :id,
#                                 :account_id,
#                                 :provider_file_id,
#                                 :file_name,
#                                 :mime_type,
#                                 :file_size,
#                                 :is_folder,
#                                 :web_url,
#                                 :checksum,
#                                 NOW(),
#                                 NOW()
#                             )
#                         """),
#                         {
#                             "id": local_id,
#                             "account_id": cloud_account_id,
#                             "provider_file_id": provider_file_id,
#                             "file_name": file_name,
#                             "mime_type": mime_type,
#                             "file_size": file_size,
#                             "is_folder": is_folder,
#                             "web_url": web_url,
#                             "checksum": checksum
#                         }
#                     )

#             # SECOND PASS: RESOLVE PARENT FOLDERS

#             for file in all_files:

#                 parents = file.get("parents", [])

#                 if not parents:
#                     continue

#                 parent = connection.execute(
#                     text("""
#                         SELECT id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :parent_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "parent_id": parents[0]
#                     }
#                 ).fetchone()

#                 if parent:

#                     connection.execute(
#                         text("""
#                             UPDATE cloud_files
#                             SET
#                                 parent_file_id = :parent_id,
#                                 updated_at = NOW()
#                             WHERE cloud_account_id = :account_id
#                               AND provider_file_id = :provider_file_id
#                         """),
#                         {
#                             "parent_id": parent[0],
#                             "account_id": cloud_account_id,
#                             "provider_file_id": file["id"]
#                         }
#                     )

#             # THIRD PASS: PREPARE RESPONSE

#             for file in all_files:

#                 saved = connection.execute(
#                     text("""
#                         SELECT id, parent_file_id
#                         FROM cloud_files
#                         WHERE cloud_account_id = :account_id
#                           AND provider_file_id = :provider_file_id
#                         LIMIT 1
#                     """),
#                     {
#                         "account_id": cloud_account_id,
#                         "provider_file_id": file["id"]
#                     }
#                 ).fetchone()

#                 if saved:

#                     saved_files.append({
#                         "id": str(saved[0]),
#                         "provider_file_id": file["id"],
#                         "file_name": file.get("name"),
#                         "mime_type": file.get("mimeType"),
#                         "file_size": int(
#                             file.get("size") or 0
#                         ),
#                         "is_folder": (
#                             file.get("mimeType")
#                             == "application/vnd.google-apps.folder"
#                         ),
#                         "web_url": file.get("webViewLink"),
#                         "parent_file_id": (
#                             str(saved[1])
#                             if saved[1]
#                             else None
#                         )
#                     })

#     except SQLAlchemyError:

#         raise HTTPException(
#             status_code=500,
#             detail="Unable to save Google Drive files in database."
#         )

#     # --------------------------------------------------------
#     # STEP 6: RETURN RESPONSE
#     # --------------------------------------------------------

#     return {
#         "success": True,
#         "message": "Google Drive files fetched successfully",

#         "account": {
#             "id": cloud_account_id,
#             "provider": provider,
#             "email": account_email
#         },

#         "total_files": len(saved_files),

#         "files": saved_files
#     }


# # ============================================================
# # DROPBOX INTEGRATION
# # ============================================================
# import json
# import mimetypes
# from urllib.parse import quote
# from pydantic import BaseModel

# DROPBOX_SCOPES = "account_info.read files.metadata.read files.metadata.write files.content.read files.content.write"
# dropbox_states = {}

# def provider_request(method, url, **kwargs):
#     try:
#         response = requests.request(method, url, timeout=60, **kwargs)
#     except requests.RequestException:
#         raise HTTPException(502, "Cloud provider connection failed.")
#     if not response.ok:
#         raise HTTPException(502, f"Cloud provider request failed (HTTP {response.status_code}).")
#     return response

# def dropbox_config():
#     if not DROPBOX_APP_KEY or not DROPBOX_APP_SECRET:
#         raise HTTPException(503, "Dropbox credentials are not configured.")

# @app.get("/auth/dropbox/login")
# def dropbox_login(return_to_app: bool = False):
#     dropbox_config()
#     state = secrets.token_urlsafe(32)
#     dropbox_states[state] = (datetime.now(timezone.utc), return_to_app)
#     return RedirectResponse(DROPBOX_AUTH_URL + "?" + urlencode({
#         "client_id": DROPBOX_APP_KEY, "redirect_uri": DROPBOX_REDIRECT_URI,
#         "response_type": "code", "token_access_type": "offline",
#         "scope": DROPBOX_SCOPES, "state": state
#     }))

# @app.get("/auth/dropbox/callback")
# def dropbox_callback(code: str = None, state: str = None, error: str = None):
#     dropbox_config()
#     state_data = dropbox_states.pop(state, None)
#     created = state_data[0] if state_data else None
#     if not created or datetime.now(timezone.utc) - created > timedelta(minutes=10):
#         raise HTTPException(400, "Invalid or expired Dropbox OAuth state.")
#     if error or not code:
#         raise HTTPException(400, "Dropbox authorization declined or incomplete.")
#     token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={
#         "code": code, "grant_type": "authorization_code", "redirect_uri": DROPBOX_REDIRECT_URI
#     }).json()
#     access_token = token["access_token"]
#     refresh_token = token.get("refresh_token")
#     token_type = token.get("token_type", "Bearer")
#     scope = token.get("scope")
#     expires_at = datetime.now(timezone.utc) + timedelta(seconds=int(token["expires_in"]))
#     profile = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_current_account", headers={"Authorization": "Bearer " + access_token}).json()
#     email = profile.get("email")
#     name = profile.get("name", {}).get("display_name")
#     if not email:
#         raise HTTPException(400, "Dropbox account email missing.")
#     try:

#         with engine.begin() as connection:

#             # SAVE OR UPDATE USER

#             existing_user = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM users
#                     WHERE email = :email
#                     LIMIT 1
#                 """),
#                 {
#                     "email": email
#                 }
#             ).fetchone()

#             if existing_user:

#                 user_id = existing_user[0]

#                 connection.execute(
#                     text("""
#                         UPDATE users
#                         SET
#                             name = :name,
#                             updated_at = NOW()
#                         WHERE id = :user_id
#                     """),
#                     {
#                         "name": name,
#                         "user_id": user_id
#                     }
#                 )

#             else:

#                 user_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO users (
#                             id,
#                             name,
#                             email,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :name,
#                             :email,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": user_id,
#                         "name": name,
#                         "email": email
#                     }
#                 )

#             # SAVE OR UPDATE CLOUD ACCOUNT

#             existing_account = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM cloud_accounts
#                     WHERE user_id = :user_id
#                       AND provider = :provider
#                       AND account_email = :account_email
#                     LIMIT 1
#                 """),
#                 {
#                     "user_id": user_id,
#                     "provider": "dropbox",
#                     "account_email": email
#                 }
#             ).fetchone()

#             if existing_account:

#                 cloud_account_id = existing_account[0]

#                 connection.execute(
#                     text("""
#                         UPDATE cloud_accounts
#                         SET
#                             account_name = :account_name,
#                             is_active = TRUE,
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "account_name": name,
#                         "id": cloud_account_id
#                     }
#                 )

#             else:

#                 cloud_account_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO cloud_accounts (
#                             id,
#                             user_id,
#                             provider,
#                             account_email,
#                             account_name,
#                             is_active,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :user_id,
#                             :provider,
#                             :account_email,
#                             :account_name,
#                             TRUE,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": cloud_account_id,
#                         "user_id": user_id,
#                         "provider": "dropbox",
#                         "account_email": email,
#                         "account_name": name
#                     }
#                 )

#             # SAVE OR UPDATE OAUTH TOKENS

#             existing_token = connection.execute(
#                 text("""
#                     SELECT id
#                     FROM oauth_tokens
#                     WHERE cloud_account_id = :cloud_account_id
#                     LIMIT 1
#                 """),
#                 {
#                     "cloud_account_id": cloud_account_id
#                 }
#             ).fetchone()

#             if existing_token:

#                 token_id = existing_token[0]

#                 connection.execute(
#                     text("""
#                         UPDATE oauth_tokens
#                         SET
#                             access_token_encrypted = :access_token,
#                             refresh_token_encrypted = COALESCE(
#                                 :refresh_token,
#                                 refresh_token_encrypted
#                             ),
#                             token_type = :token_type,
#                             expires_at = :expires_at,
#                             scope = COALESCE(:scope, scope),
#                             updated_at = NOW()
#                         WHERE id = :id
#                     """),
#                     {
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope,
#                         "id": token_id
#                     }
#                 )

#             else:

#                 token_id = uuid4()

#                 connection.execute(
#                     text("""
#                         INSERT INTO oauth_tokens (
#                             id,
#                             cloud_account_id,
#                             access_token_encrypted,
#                             refresh_token_encrypted,
#                             token_type,
#                             expires_at,
#                             scope,
#                             created_at,
#                             updated_at
#                         )
#                         VALUES (
#                             :id,
#                             :cloud_account_id,
#                             :access_token,
#                             :refresh_token,
#                             :token_type,
#                             :expires_at,
#                             :scope,
#                             NOW(),
#                             NOW()
#                         )
#                     """),
#                     {
#                         "id": token_id,
#                         "cloud_account_id": cloud_account_id,
#                         "access_token": access_token,
#                         "refresh_token": refresh_token,
#                         "token_type": token_type,
#                         "expires_at": expires_at,
#                         "scope": scope
#                     }
#                 )

#         if state_data[1]:
#             return RedirectResponse("http://localhost:3000/cloud-accounts")
#         return {"success": True, "message": "Dropbox account connected successfully", "user": {"id": str(user_id), "email": email}, "cloud_account": {"id": str(cloud_account_id), "provider": "dropbox", "email": email}}
#     except SQLAlchemyError:
#         raise HTTPException(500, "Unable to save Dropbox account.")

# def refresh_dropbox_access_token(account_id, refresh_token):
#     dropbox_config()
#     if not refresh_token:
#         raise HTTPException(401, "Reconnect Dropbox: refresh token missing.")
#     token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={"grant_type": "refresh_token", "refresh_token": refresh_token}).json()
#     with engine.begin() as c:
#         c.execute(text("""UPDATE oauth_tokens SET access_token_encrypted=:token,
#             refresh_token_encrypted=COALESCE(:refresh,refresh_token_encrypted),
#             expires_at=:expires, updated_at=NOW() WHERE cloud_account_id=:id"""),
#             dict(token=token["access_token"], refresh=token.get("refresh_token"), expires=datetime.now(timezone.utc)+timedelta(seconds=int(token["expires_in"])), id=account_id))
#     return token["access_token"]

# def valid_token(account_id, provider, force=False):
#     with engine.connect() as c:
#         row = c.execute(text("""SELECT ca.account_email, ot.access_token_encrypted, ot.refresh_token_encrypted, ot.expires_at
#             FROM cloud_accounts ca JOIN oauth_tokens ot ON ot.cloud_account_id=ca.id
#             WHERE ca.id=:id AND ca.provider=:provider AND ca.is_active=TRUE LIMIT 1"""), dict(id=account_id, provider=provider)).fetchone()
#     if not row:
#         raise HTTPException(404, "Connected account not found for provider.")
#     email, token, refresh, expires = row
#     if expires and expires.tzinfo is None:
#         expires = expires.replace(tzinfo=timezone.utc)
#     if force or not token or not expires or expires <= datetime.now(timezone.utc)+timedelta(minutes=2):
#         fn = refresh_dropbox_access_token if provider == "dropbox" else refresh_google_access_token
#         token = fn(account_id, refresh)
#     return token, email

# def dropbox_rpc(account_id, endpoint, payload):
#     token, _ = valid_token(account_id, "dropbox")
#     return provider_request("POST", DROPBOX_API_BASE_URL + endpoint, headers={"Authorization": "Bearer " + token}, json=payload).json()

# def get_dropbox_files(cloud_account_id):
#     _, email = valid_token(cloud_account_id, "dropbox")
#     page = dropbox_rpc(cloud_account_id, "/files/list_folder", {"path": "", "recursive": True})
#     entries = list(page["entries"])
#     while page["has_more"]:
#         page = dropbox_rpc(cloud_account_id, "/files/list_folder/continue", {"cursor": page["cursor"]})
#         entries.extend(page["entries"])
#     entries = [e for e in entries if e[".tag"] in ("file", "folder")]
#     files, paths = [], {}
#     with engine.begin() as c:
#         for e in entries:
#             folder = e[".tag"] == "folder"
#             row = c.execute(text("SELECT id FROM cloud_files WHERE cloud_account_id=:account AND provider_file_id=:pid LIMIT 1"), dict(account=cloud_account_id,pid=e["id"])).fetchone()
#             local = row[0] if row else uuid4()
#             mime = "application/vnd.dropbox.folder" if folder else (mimetypes.guess_type(e["name"])[0] or "application/octet-stream")
#             p = dict(id=local,account=cloud_account_id,pid=e["id"],name=e["name"],mime=mime,size=e.get("size",0),folder=folder,checksum=e.get("content_hash"))
#             if row:
#                 c.execute(text("""UPDATE cloud_files SET file_name=:name,mime_type=:mime,file_size=:size,is_folder=:folder,checksum=:checksum,web_url=NULL,parent_file_id=NULL,updated_at=NOW() WHERE id=:id"""),p)
#             else:
#                 c.execute(text("""INSERT INTO cloud_files(id,cloud_account_id,provider_file_id,file_name,mime_type,file_size,is_folder,checksum,created_at,updated_at) VALUES(:id,:account,:pid,:name,:mime,:size,:folder,:checksum,NOW(),NOW())"""),p)
#             paths[e["path_lower"]] = local
#             files.append(dict(id=str(local),provider_file_id=e["id"],file_name=e["name"],mime_type=mime,file_size=p["size"],is_folder=folder,web_url=None,parent_file_id=None))
#         for e,f in zip(entries,files):
#             parent = paths.get(e["path_lower"].rsplit("/",1)[0])
#             if parent:
#                 c.execute(text("UPDATE cloud_files SET parent_file_id=:parent WHERE id=:id"),dict(parent=parent,id=f["id"]))
#                 f["parent_file_id"] = str(parent)
#     return dict(success=True,message="Dropbox files fetched successfully",account=dict(id=cloud_account_id,provider="dropbox",email=email),total_files=len(files),files=files)

# @app.get("/dropbox/files/{cloud_account_id}")
# @app.post("/dropbox/sync/{cloud_account_id}")
# def dropbox_files_route(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(cloud_account_id, app_user["id"])
#     return get_dropbox_files(str(cloud_account_id))

# class MigrationRequest(BaseModel):
#     source_account_id: str
#     destination_account_id: str
#     file_ids: list[str]

# MAX_COPY_BYTES = 20 * 1024 * 1024
# EXPORTS = {"application/vnd.google-apps.document": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"), "application/vnd.google-apps.spreadsheet": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"), "application/vnd.google-apps.presentation": ("application/vnd.openxmlformats-officedocument.presentationml.presentation", ".pptx")}

# def bounded_download(url, headers, params=None, method="GET"):
#     try:
#         with requests.request(method,url,headers=headers,params=params,stream=True,timeout=60) as r:
#             if not r.ok:
#                 raise HTTPException(502, f"Download failed (HTTP {r.status_code}).")
#             data = bytearray()
#             for chunk in r.iter_content(65536):
#                 data.extend(chunk)
#                 if len(data)>MAX_COPY_BYTES:
#                     raise HTTPException(413,"File exceeds local 20 MiB copy limit.")
#             return bytes(data)
#     except requests.RequestException:
#         raise HTTPException(502,"Download connection failed.")

# def transfer_with_history(body, source, destination, job_id):
#     results=[]
#     for index, file_id in enumerate(body.file_ids):
#         name = None
#         size = 0
#         try:
#             with engine.connect() as c:
#                 f=c.execute(text("SELECT provider_file_id,file_name,mime_type,is_folder FROM cloud_files WHERE id=:id AND cloud_account_id=:account"),dict(id=file_id,account=body.source_account_id)).fetchone()
#             if not f or f[3]:
#                 raise HTTPException(400,"File missing or folder migration unsupported.")
#             pid,name,mime,_=f
#             src, _ = valid_token(body.source_account_id, source)
#             dst, _ = valid_token(body.destination_account_id, destination)
#             sh={"Authorization":"Bearer "+src}
#             dh={"Authorization":"Bearer "+dst}
#             if source=="google_drive":
#                 url=GOOGLE_DRIVE_URL+"/"+quote(pid,safe="")
#                 if mime in EXPORTS:
#                     mime,ext=EXPORTS[mime]
#                     if not name.lower().endswith(ext): name+=ext
#                     data=bounded_download(url+"/export",sh,{"mimeType":mime})
#                 elif (mime or "").startswith("application/vnd.google-apps."):
#                     raise HTTPException(400,"Unsupported Google native file type.")
#                 else:
#                     data=bounded_download(url,sh,{"alt":"media","supportsAllDrives":"true"})
#             elif source == "dropbox":
#                 sh["Dropbox-API-Arg"] = json.dumps({"path": pid})
#                 data = bounded_download(DROPBOX_CONTENT_BASE_URL + "/files/download", sh, method="POST")
#             else:
#                 raise HTTPException(400, "Unsupported source provider.")

#             if destination == "dropbox":
#                 if "/" in name or "\\" in name or name in (".", ".."):
#                     raise HTTPException(400, "Filename incompatible with Dropbox.")
#                 dh.update({"Content-Type": "application/octet-stream", "Dropbox-API-Arg": json.dumps({"path": "/" + name, "mode": "add", "autorename": True, "mute": False})})
#                 result = provider_request("POST", DROPBOX_CONTENT_BASE_URL + "/files/upload", headers=dh, data=data).json()
#             elif destination == "google_drive":
#                 result = upload_google(dh, name, mime, data)
#             else:
#                 raise HTTPException(400, "Unsupported destination provider.")
#             size = len(data)
#             results.append(dict(file_id=file_id,status="success",destination_file_id=result.get("id"),file_name=result.get("name",name),web_url=result.get("webViewLink")))
#         except HTTPException as exc:
#             results.append(dict(file_id=file_id,status="failed",error=exc.detail))
#         except Exception:
#             results.append(dict(file_id=file_id,status="failed",error="Unexpected transfer error; verify destination before retrying."))
#         record_history_item(job_id, index, results[-1], name, size)
#     return dict(success=all(r["status"]=="success" for r in results),results=results)

# def upload_google(headers,name,mime,data):
#     boundary=uuid4().hex
#     metadata=json.dumps({"name":name}).encode()
#     body=(f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode()+metadata+f"\r\n--{boundary}\r\nContent-Type: {mime or 'application/octet-stream'}\r\n\r\n".encode()+data+f"\r\n--{boundary}--\r\n".encode())
#     return provider_request("POST","https://www.googleapis.com/upload/drive/v3/files",headers={**headers,"Content-Type":f"multipart/related; boundary={boundary}"},params={"uploadType":"multipart","fields":"id,name,webViewLink"},data=body).json()

# @app.post("/migration/google-to-dropbox")
# def google_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "google_drive", "dropbox", app_user["id"])

# @app.post("/migration/dropbox-to-google")
# def dropbox_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "dropbox", "google_drive", app_user["id"])

# @app.post("/migration/google-to-google")
# def google_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "google_drive", "google_drive", app_user["id"])

# @app.post("/migration/dropbox-to-dropbox")
# def dropbox_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
#     return migrate_files(body, "dropbox", "dropbox", app_user["id"])

# # ============================================================
# # LIST AUTHENTICATED USER'S CLOUD ACCOUNTS
# # ============================================================

# @app.get("/cloud-accounts")
# def list_cloud_accounts(
#     app_user: dict = Depends(get_current_app_user)
# ):

#     user_id = app_user["id"]

#     with engine.connect() as c:

#         rows = c.execute(
#             text("""
#                 SELECT
#                     id,
#                     provider,
#                     account_email,
#                     account_name
#                 FROM cloud_accounts
#                 WHERE is_active = TRUE
#                   AND user_id = :user_id
#                 ORDER BY created_at
#             """),
#             {
#                 "user_id": user_id
#             }
#         ).mappings().all()

#     return {
#         "accounts": [
#             dict(row) for row in rows
#         ]
#     }


# # LOCAL DEVELOPMENT ACCOUNT MANAGEMENT
# # Existing /cloud-accounts response remains unchanged.
# from uuid import UUID

# @app.get("/cloud-accounts/manage")
# def manage_accounts(
#     app_user: dict = Depends(get_current_app_user)
# ):
#     with engine.connect() as c:
#         rows = c.execute(text("""SELECT ca.id, ca.provider, ca.account_email,
#             ca.account_name, ca.is_active,
#             EXISTS (SELECT 1 FROM oauth_tokens ot WHERE ot.cloud_account_id=ca.id
#                 AND ot.access_token_encrypted IS NOT NULL) AS has_token,
#             (SELECT MAX(cf.updated_at) FROM cloud_files cf WHERE cf.cloud_account_id=ca.id) AS last_file_update
#             FROM cloud_accounts ca
#             WHERE ca.user_id = :user_id
#             ORDER BY ca.created_at"""), {"user_id": app_user["id"]}).mappings().all()
#     return {"accounts": [dict(r) for r in rows]}

# def managed_provider(account_id):
#     with engine.connect() as c:
#         provider = c.execute(text("SELECT provider FROM cloud_accounts WHERE id=:id AND is_active=TRUE"), {"id": account_id}).scalar()
#     if provider not in ("google_drive", "dropbox"):
#         raise HTTPException(404, "Active supported account not found.")
#     return provider

# @app.get("/cloud-accounts/{account_id}/quota")
# def account_quota(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     provider = managed_provider(account_id)
#     token, _ = valid_token(account_id, provider)
#     headers = {"Authorization": "Bearer " + token}
#     if provider == "google_drive":
#         data = provider_request("GET", "https://www.googleapis.com/drive/v3/about", headers=headers, params={"fields": "storageQuota"}).json()["storageQuota"]
#         return {"used": int(data.get("usage", 0)), "limit": int(data["limit"]) if "limit" in data else None}
#     data = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_space_usage", headers=headers).json()
#     return {"used": data["used"], "limit": data.get("allocation", {}).get("allocated")}

# @app.post("/cloud-accounts/{account_id}/sync")
# def sync_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     managed_provider(account_id)
#     result = get_google_drive_files(str(account_id))
#     return {"success": True, "total_files": result["total_files"]}

# @app.post("/cloud-accounts/{account_id}/disconnect")
# def disconnect_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     require_owned_account(account_id, app_user["id"])
#     with engine.begin() as c:
#         result = c.execute(text("UPDATE cloud_accounts SET is_active=FALSE, updated_at=NOW() WHERE id=:id"), {"id": account_id})
#         if not result.rowcount:
#             raise HTTPException(404, "Account not found.")
#         c.execute(text("DELETE FROM oauth_tokens WHERE cloud_account_id=:id"), {"id": account_id})
#     return {"success": True}


# # STEP 10: Persistent migration history (local development only)
# HISTORY_DDL = [
# """CREATE TABLE IF NOT EXISTS migration_history_jobs (
#  id UUID PRIMARY KEY, source_account_id UUID NOT NULL, destination_account_id UUID NOT NULL,
#  source_provider TEXT NOT NULL, destination_provider TEXT NOT NULL,
#  source_email TEXT, destination_email TEXT, status TEXT NOT NULL DEFAULT 'running',
#  total_files INTEGER NOT NULL, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
#  completed_at TIMESTAMPTZ, error_message TEXT)""",
# """CREATE TABLE IF NOT EXISTS migration_history_items (
#  job_id UUID NOT NULL REFERENCES migration_history_jobs(id), item_index INTEGER NOT NULL,
#  source_file_id TEXT NOT NULL, file_name TEXT, destination_file_id TEXT,
#  status TEXT NOT NULL, transferred_bytes BIGINT NOT NULL DEFAULT 0, error_message TEXT,
#  PRIMARY KEY(job_id,item_index))"""
# ]

# @app.on_event("startup")
# def initialize_history():
#     with engine.begin() as c:
#         for statement in HISTORY_DDL:
#             c.execute(text(statement))

# def record_history_item(job_id, index, result, name, size):
#     with engine.begin() as c:
#         c.execute(text("""INSERT INTO migration_history_items
#           (job_id,item_index,source_file_id,file_name,destination_file_id,status,transferred_bytes,error_message)
#           VALUES (:job,:idx,:fid,:name,:dest,:status,:size,:error)"""),
#           dict(job=job_id,idx=index,fid=result['file_id'],name=result.get('file_name') or name,
#                dest=result.get('destination_file_id'),status=result['status'],size=size,error=result.get('error')))

# def migrate_files(body, source, destination, user_id):
#     if not body.file_ids:
#         raise HTTPException(400, "Select at least one file.")
#     try:
#         src_id, dst_id = UUID(body.source_account_id), UUID(body.destination_account_id)
#         for fid in body.file_ids:
#             UUID(fid)
#     except ValueError:
#         raise HTTPException(400, "Invalid account or file ID.")
#     if src_id == dst_id:
#         raise HTTPException(400, "Choose two different cloud accounts.")
#     if len({UUID(fid) for fid in body.file_ids}) != len(body.file_ids):
#         raise HTTPException(400, "Duplicate file IDs are not allowed.")
#     job = uuid4()
#     with engine.begin() as c:
#         accounts = []
#         for aid, provider in [(src_id,source),(dst_id,destination)]:
#             row = c.execute(text("SELECT account_email FROM cloud_accounts WHERE id=:id AND provider=:provider AND is_active=TRUE AND user_id=:user_id"),dict(id=aid,provider=provider,user_id=user_id)).fetchone()
#             if not row:
#                 raise HTTPException(404,"Active cloud account not found.")
#             accounts.append(row[0])
#         c.execute(text("""INSERT INTO migration_history_jobs
#           (id,user_id,source_account_id,destination_account_id,source_provider,destination_provider,source_email,destination_email,total_files)
#           VALUES (:id,:user_id,:src,:dst,:sp,:dp,:se,:de,:total)"""),dict(id=job,user_id=user_id,src=src_id,dst=dst_id,sp=source,dp=destination,se=accounts[0],de=accounts[1],total=len(body.file_ids)))
#     try:
#         response = transfer_with_history(body,source,destination,job)
#         count = sum(r['status']=='success' for r in response['results'])
#         status = 'completed' if count==len(body.file_ids) else ('partial' if count else 'failed')
#         with engine.begin() as c:
#             c.execute(text("UPDATE migration_history_jobs SET status=:status,completed_at=NOW() WHERE id=:id"),dict(status=status,id=job))
#         return {**response,'migration_id':str(job)}
#     except Exception as exc:
#         with engine.begin() as c:
#             c.execute(text("UPDATE migration_history_jobs SET status='interrupted',completed_at=NOW(),error_message=:error WHERE id=:id"),dict(id=job,error=str(exc.detail) if isinstance(exc,HTTPException) else 'Migration interrupted; verify destination before retrying.'))
#         raise

# @app.get('/migration-history')
# def migration_history(app_user: dict = Depends(get_current_app_user)):
#     with engine.connect() as c:
#         rows=c.execute(text("""SELECT j.*, COALESCE(i.successful_files,0) AS successful_files,
#           COALESCE(i.failed_files,0) AS failed_files, COALESCE(i.total_bytes,0) AS total_bytes
#           FROM migration_history_jobs j LEFT JOIN LATERAL
#           (SELECT COUNT(*) FILTER (WHERE status='success') AS successful_files,
#            COUNT(*) FILTER (WHERE status='failed') AS failed_files,
#            SUM(transferred_bytes) AS total_bytes FROM migration_history_items WHERE job_id=j.id) i ON TRUE
#           WHERE j.user_id = :user_id ORDER BY j.started_at DESC"""), {"user_id": app_user["id"]}).mappings().all()
#     return {'migrations':[dict(r) for r in rows]}

# @app.get('/migration-history/stats')
# def history_stats(app_user: dict = Depends(get_current_app_user)):
#     rows=migration_history(app_user)['migrations']
#     return {'total':len(rows), **{status:sum(r['status']==status for r in rows) for status in ('completed','partial','failed','running','interrupted')}}

# @app.get('/migration-history/{job_id}')
# def history_details(job_id: UUID, app_user: dict = Depends(get_current_app_user)):
#     with engine.connect() as c:
#         job=c.execute(text('SELECT * FROM migration_history_jobs WHERE id=:id AND user_id=:user_id'),dict(id=job_id,user_id=app_user['id'])).mappings().first()
#         if not job:
#             raise HTTPException(404,'Migration not found.')
#         items=c.execute(text('SELECT * FROM migration_history_items WHERE job_id=:id ORDER BY item_index'),dict(id=job_id)).mappings().all()
#     return {'migration':dict(job),'items':[dict(i) for i in items]}


# # ============================================================
# # AUTHENTICATED SYNCCLOUD USER
# # ============================================================

# @app.get("/auth/me")
# def auth_me(
#     current_user: dict = Depends(get_current_user)
# ):
#     app_user = get_or_create_app_user(
#         engine,
#         current_user
#     )

#     return {
#         "authenticated": True,
#         "user": current_user,
#         "app_user": app_user,
#     }



























from fastapi.middleware.cors import CORSMiddleware
import os
import secrets

from datetime import datetime, timezone, timedelta
from urllib.parse import urlencode
from uuid import uuid4, UUID

import requests

from dotenv import load_dotenv

from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse

from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError




# from fastapi import Depends
# from auth import get_current_user

from user_service import get_or_create_app_user
from fastapi import Depends
from auth import get_current_user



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
# DROPBOX OAUTH CONFIGURATION
# ============================================================

DROPBOX_APP_KEY = os.getenv("DROPBOX_APP_KEY")

DROPBOX_APP_SECRET = os.getenv("DROPBOX_APP_SECRET")

DROPBOX_REDIRECT_URI = os.getenv(
    "DROPBOX_REDIRECT_URI",
    "http://localhost:8000/auth/dropbox/callback"
)

DROPBOX_AUTH_URL = "https://www.dropbox.com/oauth2/authorize"

DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"

DROPBOX_API_BASE_URL = "https://api.dropboxapi.com/2"

DROPBOX_CONTENT_BASE_URL = "https://content.dropboxapi.com/2"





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
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# AUTHENTICATED APPLICATION USER DEPENDENCY
# ============================================================

def get_current_app_user(
    current_user: dict = Depends(get_current_user)
):
    return get_or_create_app_user(
        engine,
        current_user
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
def google_login(
    return_to_app: bool = False,
    app_user: dict = Depends(get_current_app_user)
):

    state = secrets.token_urlsafe(32)

    oauth_states[state] = {
        "created_at": datetime.now(timezone.utc),
        "return_to_app": return_to_app,
        "user_id": app_user["id"]
    }

    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(GOOGLE_SCOPES),
        "access_type": "offline",
        "prompt": "consent select_account",
        "state": state
    }

    google_url = (
        f"{GOOGLE_AUTH_URL}?{urlencode(params)}"
    )

    return {"authorization_url": google_url}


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

            # LINK TO THE AUTHENTICATED SYNCCLOUD USER
            user_id = state_data["user_id"]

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

        if state_data.get("return_to_app"):
            return RedirectResponse("http://localhost:3000/cloud-accounts")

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

def require_owned_account(account_id, user_id):
    with engine.connect() as c:
        row = c.execute(text("SELECT id FROM cloud_accounts WHERE id=:id AND user_id=:user_id"), {"id": account_id, "user_id": user_id}).first()
    if not row:
        raise HTTPException(404, "Cloud account not found.")

@app.get("/cloud-accounts/{cloud_account_id}/files")
def owned_files(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
    require_owned_account(cloud_account_id, app_user["id"])
    return get_google_drive_files(str(cloud_account_id))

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

    if provider == "dropbox":
        return get_dropbox_files(cloud_account_id)

    if provider != "google_drive":

        raise HTTPException(
            status_code=400,
            detail="Unsupported cloud provider."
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


# ============================================================
# DROPBOX INTEGRATION
# ============================================================
import json
import mimetypes
from urllib.parse import quote
from pydantic import BaseModel

DROPBOX_SCOPES = "account_info.read files.metadata.read files.metadata.write files.content.read files.content.write"
dropbox_states = {}

def provider_request(method, url, **kwargs):
    try:
        response = requests.request(method, url, timeout=60, **kwargs)
    except requests.RequestException:
        raise HTTPException(502, "Cloud provider connection failed.")
    if not response.ok:
        raise HTTPException(502, f"Cloud provider request failed (HTTP {response.status_code}).")
    return response

def dropbox_config():
    if not DROPBOX_APP_KEY or not DROPBOX_APP_SECRET:
        raise HTTPException(503, "Dropbox credentials are not configured.")

@app.get("/auth/dropbox/login")
def dropbox_login(
    return_to_app: bool = False,
    app_user: dict = Depends(get_current_app_user)
):
    dropbox_config()
    state = secrets.token_urlsafe(32)
    dropbox_states[state] = (datetime.now(timezone.utc), return_to_app, app_user["id"])
    authorization_url = DROPBOX_AUTH_URL + "?" + urlencode({
        "client_id": DROPBOX_APP_KEY, "redirect_uri": DROPBOX_REDIRECT_URI,
        "response_type": "code", "token_access_type": "offline",
        "scope": DROPBOX_SCOPES, "state": state
    })
    return {"authorization_url": authorization_url}

@app.get("/auth/dropbox/callback")
def dropbox_callback(code: str = None, state: str = None, error: str = None):
    dropbox_config()
    state_data = dropbox_states.pop(state, None)
    created = state_data[0] if state_data else None
    if not created or datetime.now(timezone.utc) - created > timedelta(minutes=10):
        raise HTTPException(400, "Invalid or expired Dropbox OAuth state.")
    if error or not code:
        raise HTTPException(400, "Dropbox authorization declined or incomplete.")
    token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={
        "code": code, "grant_type": "authorization_code", "redirect_uri": DROPBOX_REDIRECT_URI
    }).json()
    access_token = token["access_token"]
    refresh_token = token.get("refresh_token")
    token_type = token.get("token_type", "Bearer")
    scope = token.get("scope")
    expires_at = datetime.now(timezone.utc) + timedelta(seconds=int(token["expires_in"]))
    profile = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_current_account", headers={"Authorization": "Bearer " + access_token}).json()
    email = profile.get("email")
    name = profile.get("name", {}).get("display_name")
    if not email:
        raise HTTPException(400, "Dropbox account email missing.")
    try:

        with engine.begin() as connection:

            # LINK TO THE AUTHENTICATED SYNCCLOUD USER
            user_id = state_data[2]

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
                    "provider": "dropbox",
                    "account_email": email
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
                        "account_name": name,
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
                        "provider": "dropbox",
                        "account_email": email,
                        "account_name": name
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

        if state_data[1]:
            return RedirectResponse("http://localhost:3000/cloud-accounts")
        return {"success": True, "message": "Dropbox account connected successfully", "user": {"id": str(user_id), "email": email}, "cloud_account": {"id": str(cloud_account_id), "provider": "dropbox", "email": email}}
    except SQLAlchemyError:
        raise HTTPException(500, "Unable to save Dropbox account.")

def refresh_dropbox_access_token(account_id, refresh_token):
    dropbox_config()
    if not refresh_token:
        raise HTTPException(401, "Reconnect Dropbox: refresh token missing.")
    token = provider_request("POST", DROPBOX_TOKEN_URL, auth=(DROPBOX_APP_KEY, DROPBOX_APP_SECRET), data={"grant_type": "refresh_token", "refresh_token": refresh_token}).json()
    with engine.begin() as c:
        c.execute(text("""UPDATE oauth_tokens SET access_token_encrypted=:token,
            refresh_token_encrypted=COALESCE(:refresh,refresh_token_encrypted),
            expires_at=:expires, updated_at=NOW() WHERE cloud_account_id=:id"""),
            dict(token=token["access_token"], refresh=token.get("refresh_token"), expires=datetime.now(timezone.utc)+timedelta(seconds=int(token["expires_in"])), id=account_id))
    return token["access_token"]

def valid_token(account_id, provider, force=False):
    with engine.connect() as c:
        row = c.execute(text("""SELECT ca.account_email, ot.access_token_encrypted, ot.refresh_token_encrypted, ot.expires_at
            FROM cloud_accounts ca JOIN oauth_tokens ot ON ot.cloud_account_id=ca.id
            WHERE ca.id=:id AND ca.provider=:provider AND ca.is_active=TRUE LIMIT 1"""), dict(id=account_id, provider=provider)).fetchone()
    if not row:
        raise HTTPException(404, "Connected account not found for provider.")
    email, token, refresh, expires = row
    if expires and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if force or not token or not expires or expires <= datetime.now(timezone.utc)+timedelta(minutes=2):
        fn = refresh_dropbox_access_token if provider == "dropbox" else refresh_google_access_token
        token = fn(account_id, refresh)
    return token, email

def dropbox_rpc(account_id, endpoint, payload):
    token, _ = valid_token(account_id, "dropbox")
    return provider_request("POST", DROPBOX_API_BASE_URL + endpoint, headers={"Authorization": "Bearer " + token}, json=payload).json()

def get_dropbox_files(cloud_account_id):
    _, email = valid_token(cloud_account_id, "dropbox")
    page = dropbox_rpc(cloud_account_id, "/files/list_folder", {"path": "", "recursive": True})
    entries = list(page["entries"])
    while page["has_more"]:
        page = dropbox_rpc(cloud_account_id, "/files/list_folder/continue", {"cursor": page["cursor"]})
        entries.extend(page["entries"])
    entries = [e for e in entries if e[".tag"] in ("file", "folder")]
    files, paths = [], {}
    with engine.begin() as c:
        for e in entries:
            folder = e[".tag"] == "folder"
            row = c.execute(text("SELECT id FROM cloud_files WHERE cloud_account_id=:account AND provider_file_id=:pid LIMIT 1"), dict(account=cloud_account_id,pid=e["id"])).fetchone()
            local = row[0] if row else uuid4()
            mime = "application/vnd.dropbox.folder" if folder else (mimetypes.guess_type(e["name"])[0] or "application/octet-stream")
            p = dict(id=local,account=cloud_account_id,pid=e["id"],name=e["name"],mime=mime,size=e.get("size",0),folder=folder,checksum=e.get("content_hash"))
            if row:
                c.execute(text("""UPDATE cloud_files SET file_name=:name,mime_type=:mime,file_size=:size,is_folder=:folder,checksum=:checksum,web_url=NULL,parent_file_id=NULL,updated_at=NOW() WHERE id=:id"""),p)
            else:
                c.execute(text("""INSERT INTO cloud_files(id,cloud_account_id,provider_file_id,file_name,mime_type,file_size,is_folder,checksum,created_at,updated_at) VALUES(:id,:account,:pid,:name,:mime,:size,:folder,:checksum,NOW(),NOW())"""),p)
            paths[e["path_lower"]] = local
            files.append(dict(id=str(local),provider_file_id=e["id"],file_name=e["name"],mime_type=mime,file_size=p["size"],is_folder=folder,web_url=None,parent_file_id=None))
        for e,f in zip(entries,files):
            parent = paths.get(e["path_lower"].rsplit("/",1)[0])
            if parent:
                c.execute(text("UPDATE cloud_files SET parent_file_id=:parent WHERE id=:id"),dict(parent=parent,id=f["id"]))
                f["parent_file_id"] = str(parent)
    return dict(success=True,message="Dropbox files fetched successfully",account=dict(id=cloud_account_id,provider="dropbox",email=email),total_files=len(files),files=files)

@app.get("/dropbox/files/{cloud_account_id}")
@app.post("/dropbox/sync/{cloud_account_id}")
def dropbox_files_route(cloud_account_id: UUID, app_user: dict = Depends(get_current_app_user)):
    require_owned_account(cloud_account_id, app_user["id"])
    return get_dropbox_files(str(cloud_account_id))

class MigrationRequest(BaseModel):
    source_account_id: str
    destination_account_id: str
    file_ids: list[str]

MAX_COPY_BYTES = 20 * 1024 * 1024
EXPORTS = {"application/vnd.google-apps.document": ("application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"), "application/vnd.google-apps.spreadsheet": ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ".xlsx"), "application/vnd.google-apps.presentation": ("application/vnd.openxmlformats-officedocument.presentationml.presentation", ".pptx")}

def bounded_download(url, headers, params=None, method="GET"):
    try:
        with requests.request(method,url,headers=headers,params=params,stream=True,timeout=60) as r:
            if not r.ok:
                raise HTTPException(502, f"Download failed (HTTP {r.status_code}).")
            data = bytearray()
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>MAX_COPY_BYTES:
                    raise HTTPException(413,"File exceeds local 20 MiB copy limit.")
            return bytes(data)
    except requests.RequestException:
        raise HTTPException(502,"Download connection failed.")

def transfer_with_history(body, source, destination, job_id):
    results=[]
    for index, file_id in enumerate(body.file_ids):
        name = None
        size = 0
        try:
            with engine.connect() as c:
                f=c.execute(text("SELECT provider_file_id,file_name,mime_type,is_folder FROM cloud_files WHERE id=:id AND cloud_account_id=:account"),dict(id=file_id,account=body.source_account_id)).fetchone()
            if not f or f[3]:
                raise HTTPException(400,"File missing or folder migration unsupported.")
            pid,name,mime,_=f
            src, _ = valid_token(body.source_account_id, source)
            dst, _ = valid_token(body.destination_account_id, destination)
            sh={"Authorization":"Bearer "+src}
            dh={"Authorization":"Bearer "+dst}
            if source=="google_drive":
                url=GOOGLE_DRIVE_URL+"/"+quote(pid,safe="")
                if mime in EXPORTS:
                    mime,ext=EXPORTS[mime]
                    if not name.lower().endswith(ext): name+=ext
                    data=bounded_download(url+"/export",sh,{"mimeType":mime})
                elif (mime or "").startswith("application/vnd.google-apps."):
                    raise HTTPException(400,"Unsupported Google native file type.")
                else:
                    data=bounded_download(url,sh,{"alt":"media","supportsAllDrives":"true"})
            elif source == "dropbox":
                sh["Dropbox-API-Arg"] = json.dumps({"path": pid})
                data = bounded_download(DROPBOX_CONTENT_BASE_URL + "/files/download", sh, method="POST")
            else:
                raise HTTPException(400, "Unsupported source provider.")

            if destination == "dropbox":
                if "/" in name or "\\" in name or name in (".", ".."):
                    raise HTTPException(400, "Filename incompatible with Dropbox.")
                dh.update({"Content-Type": "application/octet-stream", "Dropbox-API-Arg": json.dumps({"path": "/" + name, "mode": "add", "autorename": True, "mute": False})})
                result = provider_request("POST", DROPBOX_CONTENT_BASE_URL + "/files/upload", headers=dh, data=data).json()
            elif destination == "google_drive":
                result = upload_google(dh, name, mime, data)
            else:
                raise HTTPException(400, "Unsupported destination provider.")
            size = len(data)
            results.append(dict(file_id=file_id,status="success",destination_file_id=result.get("id"),file_name=result.get("name",name),web_url=result.get("webViewLink")))
        except HTTPException as exc:
            results.append(dict(file_id=file_id,status="failed",error=exc.detail))
        except Exception:
            results.append(dict(file_id=file_id,status="failed",error="Unexpected transfer error; verify destination before retrying."))
        record_history_item(job_id, index, results[-1], name, size)
    return dict(success=all(r["status"]=="success" for r in results),results=results)

def upload_google(headers,name,mime,data):
    boundary=uuid4().hex
    metadata=json.dumps({"name":name}).encode()
    body=(f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n".encode()+metadata+f"\r\n--{boundary}\r\nContent-Type: {mime or 'application/octet-stream'}\r\n\r\n".encode()+data+f"\r\n--{boundary}--\r\n".encode())
    return provider_request("POST","https://www.googleapis.com/upload/drive/v3/files",headers={**headers,"Content-Type":f"multipart/related; boundary={boundary}"},params={"uploadType":"multipart","fields":"id,name,webViewLink"},data=body).json()

@app.post("/migration/google-to-dropbox")
def google_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
    return migrate_files(body, "google_drive", "dropbox", app_user["id"])

@app.post("/migration/dropbox-to-google")
def dropbox_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
    return migrate_files(body, "dropbox", "google_drive", app_user["id"])

@app.post("/migration/google-to-google")
def google_to_google(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
    return migrate_files(body, "google_drive", "google_drive", app_user["id"])

@app.post("/migration/dropbox-to-dropbox")
def dropbox_to_dropbox(body: MigrationRequest, app_user: dict = Depends(get_current_app_user)):
    return migrate_files(body, "dropbox", "dropbox", app_user["id"])

# ============================================================
# LIST AUTHENTICATED USER'S CLOUD ACCOUNTS
# ============================================================

@app.get("/cloud-accounts")
def list_cloud_accounts(
    app_user: dict = Depends(get_current_app_user)
):

    user_id = app_user["id"]

    with engine.connect() as c:

        rows = c.execute(
            text("""
                SELECT
                    id,
                    provider,
                    account_email,
                    account_name
                FROM cloud_accounts
                WHERE is_active = TRUE
                  AND user_id = :user_id
                ORDER BY created_at
            """),
            {
                "user_id": user_id
            }
        ).mappings().all()

    return {
        "accounts": [
            dict(row) for row in rows
        ]
    }


# LOCAL DEVELOPMENT ACCOUNT MANAGEMENT
# Existing /cloud-accounts response remains unchanged.
from uuid import UUID

@app.get("/cloud-accounts/manage")
def manage_accounts(
    app_user: dict = Depends(get_current_app_user)
):
    with engine.connect() as c:
        rows = c.execute(text("""SELECT ca.id, ca.provider, ca.account_email,
            ca.account_name, ca.is_active,
            EXISTS (SELECT 1 FROM oauth_tokens ot WHERE ot.cloud_account_id=ca.id
                AND ot.access_token_encrypted IS NOT NULL) AS has_token,
            (SELECT MAX(cf.updated_at) FROM cloud_files cf WHERE cf.cloud_account_id=ca.id) AS last_file_update
            FROM cloud_accounts ca
            WHERE ca.user_id = :user_id
            ORDER BY ca.created_at"""), {"user_id": app_user["id"]}).mappings().all()
    return {"accounts": [dict(r) for r in rows]}

def managed_provider(account_id):
    with engine.connect() as c:
        provider = c.execute(text("SELECT provider FROM cloud_accounts WHERE id=:id AND is_active=TRUE"), {"id": account_id}).scalar()
    if provider not in ("google_drive", "dropbox"):
        raise HTTPException(404, "Active supported account not found.")
    return provider

@app.get("/cloud-accounts/{account_id}/quota")
def account_quota(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
    require_owned_account(account_id, app_user["id"])
    provider = managed_provider(account_id)
    token, _ = valid_token(account_id, provider)
    headers = {"Authorization": "Bearer " + token}
    if provider == "google_drive":
        data = provider_request("GET", "https://www.googleapis.com/drive/v3/about", headers=headers, params={"fields": "storageQuota"}).json()["storageQuota"]
        return {"used": int(data.get("usage", 0)), "limit": int(data["limit"]) if "limit" in data else None}
    data = provider_request("POST", DROPBOX_API_BASE_URL + "/users/get_space_usage", headers=headers).json()
    return {"used": data["used"], "limit": data.get("allocation", {}).get("allocated")}

@app.post("/cloud-accounts/{account_id}/sync")
def sync_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
    require_owned_account(account_id, app_user["id"])
    managed_provider(account_id)
    result = get_google_drive_files(str(account_id))
    return {"success": True, "total_files": result["total_files"]}

@app.post("/cloud-accounts/{account_id}/disconnect")
def disconnect_managed_account(account_id: UUID, app_user: dict = Depends(get_current_app_user)):
    require_owned_account(account_id, app_user["id"])
    with engine.begin() as c:
        result = c.execute(text("UPDATE cloud_accounts SET is_active=FALSE, updated_at=NOW() WHERE id=:id"), {"id": account_id})
        if not result.rowcount:
            raise HTTPException(404, "Account not found.")
        c.execute(text("DELETE FROM oauth_tokens WHERE cloud_account_id=:id"), {"id": account_id})
    return {"success": True}


# STEP 10: Persistent migration history (local development only)
HISTORY_DDL = [
"""CREATE TABLE IF NOT EXISTS migration_history_jobs (
 id UUID PRIMARY KEY, source_account_id UUID NOT NULL, destination_account_id UUID NOT NULL,
 source_provider TEXT NOT NULL, destination_provider TEXT NOT NULL,
 source_email TEXT, destination_email TEXT, status TEXT NOT NULL DEFAULT 'running',
 total_files INTEGER NOT NULL, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 completed_at TIMESTAMPTZ, error_message TEXT)""",
"""CREATE TABLE IF NOT EXISTS migration_history_items (
 job_id UUID NOT NULL REFERENCES migration_history_jobs(id), item_index INTEGER NOT NULL,
 source_file_id TEXT NOT NULL, file_name TEXT, destination_file_id TEXT,
 status TEXT NOT NULL, transferred_bytes BIGINT NOT NULL DEFAULT 0, error_message TEXT,
 PRIMARY KEY(job_id,item_index))"""
]

@app.on_event("startup")
def initialize_history():
    with engine.begin() as c:
        for statement in HISTORY_DDL:
            c.execute(text(statement))

def record_history_item(job_id, index, result, name, size):
    with engine.begin() as c:
        c.execute(text("""INSERT INTO migration_history_items
          (job_id,item_index,source_file_id,file_name,destination_file_id,status,transferred_bytes,error_message)
          VALUES (:job,:idx,:fid,:name,:dest,:status,:size,:error)"""),
          dict(job=job_id,idx=index,fid=result['file_id'],name=result.get('file_name') or name,
               dest=result.get('destination_file_id'),status=result['status'],size=size,error=result.get('error')))

def migrate_files(body, source, destination, user_id):
    if not body.file_ids:
        raise HTTPException(400, "Select at least one file.")
    try:
        src_id, dst_id = UUID(body.source_account_id), UUID(body.destination_account_id)
        for fid in body.file_ids:
            UUID(fid)
    except ValueError:
        raise HTTPException(400, "Invalid account or file ID.")
    if src_id == dst_id:
        raise HTTPException(400, "Choose two different cloud accounts.")
    if len({UUID(fid) for fid in body.file_ids}) != len(body.file_ids):
        raise HTTPException(400, "Duplicate file IDs are not allowed.")
    job = uuid4()
    with engine.begin() as c:
        accounts = []
        for aid, provider in [(src_id,source),(dst_id,destination)]:
            row = c.execute(text("SELECT account_email FROM cloud_accounts WHERE id=:id AND provider=:provider AND is_active=TRUE AND user_id=:user_id"),dict(id=aid,provider=provider,user_id=user_id)).fetchone()
            if not row:
                raise HTTPException(404,"Active cloud account not found.")
            accounts.append(row[0])
        c.execute(text("""INSERT INTO migration_history_jobs
          (id,user_id,source_account_id,destination_account_id,source_provider,destination_provider,source_email,destination_email,total_files)
          VALUES (:id,:user_id,:src,:dst,:sp,:dp,:se,:de,:total)"""),dict(id=job,user_id=user_id,src=src_id,dst=dst_id,sp=source,dp=destination,se=accounts[0],de=accounts[1],total=len(body.file_ids)))
    try:
        response = transfer_with_history(body,source,destination,job)
        count = sum(r['status']=='success' for r in response['results'])
        status = 'completed' if count==len(body.file_ids) else ('partial' if count else 'failed')
        with engine.begin() as c:
            c.execute(text("UPDATE migration_history_jobs SET status=:status,completed_at=NOW() WHERE id=:id"),dict(status=status,id=job))
        return {**response,'migration_id':str(job)}
    except Exception as exc:
        with engine.begin() as c:
            c.execute(text("UPDATE migration_history_jobs SET status='interrupted',completed_at=NOW(),error_message=:error WHERE id=:id"),dict(id=job,error=str(exc.detail) if isinstance(exc,HTTPException) else 'Migration interrupted; verify destination before retrying.'))
        raise

@app.get('/migration-history')
def migration_history(app_user: dict = Depends(get_current_app_user)):
    with engine.connect() as c:
        rows=c.execute(text("""SELECT j.*, COALESCE(i.successful_files,0) AS successful_files,
          COALESCE(i.failed_files,0) AS failed_files, COALESCE(i.total_bytes,0) AS total_bytes
          FROM migration_history_jobs j LEFT JOIN LATERAL
          (SELECT COUNT(*) FILTER (WHERE status='success') AS successful_files,
           COUNT(*) FILTER (WHERE status='failed') AS failed_files,
           SUM(transferred_bytes) AS total_bytes FROM migration_history_items WHERE job_id=j.id) i ON TRUE
          WHERE j.user_id = :user_id ORDER BY j.started_at DESC"""), {"user_id": app_user["id"]}).mappings().all()
    return {'migrations':[dict(r) for r in rows]}

@app.get('/migration-history/stats')
def history_stats(app_user: dict = Depends(get_current_app_user)):
    rows=migration_history(app_user)['migrations']
    return {'total':len(rows), **{status:sum(r['status']==status for r in rows) for status in ('completed','partial','failed','running','interrupted')}}

@app.get('/migration-history/{job_id}')
def history_details(job_id: UUID, app_user: dict = Depends(get_current_app_user)):
    with engine.connect() as c:
        job=c.execute(text('SELECT * FROM migration_history_jobs WHERE id=:id AND user_id=:user_id'),dict(id=job_id,user_id=app_user['id'])).mappings().first()
        if not job:
            raise HTTPException(404,'Migration not found.')
        items=c.execute(text('SELECT * FROM migration_history_items WHERE job_id=:id ORDER BY item_index'),dict(id=job_id)).mappings().all()
    return {'migration':dict(job),'items':[dict(i) for i in items]}


# ============================================================
# AUTHENTICATED SYNCCLOUD USER
# ============================================================

@app.get("/auth/me")
def auth_me(
    current_user: dict = Depends(get_current_user)
):
    app_user = get_or_create_app_user(
        engine,
        current_user
    )

    return {
        "authenticated": True,
        "user": current_user,
        "app_user": app_user,
    }