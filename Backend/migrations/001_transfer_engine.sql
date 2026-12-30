
BEGIN;

-- =====================================================
-- 1. EXTEND EXISTING TRANSFER JOBS
-- =====================================================

ALTER TABLE public.transfer_jobs

    ADD COLUMN IF NOT EXISTS transfer_mode
        TEXT NOT NULL DEFAULT 'copy',

    ADD COLUMN IF NOT EXISTS duplicate_policy
        TEXT NOT NULL DEFAULT 'ask',

    ADD COLUMN IF NOT EXISTS destination_folder_id
        TEXT,

    ADD COLUMN IF NOT EXISTS total_bytes
        BIGINT NOT NULL DEFAULT 0,

    ADD COLUMN IF NOT EXISTS transferred_bytes
        BIGINT NOT NULL DEFAULT 0,

    ADD COLUMN IF NOT EXISTS skipped_files
        INTEGER NOT NULL DEFAULT 0,

    ADD COLUMN IF NOT EXISTS started_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS completed_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS created_at
        TIMESTAMPTZ DEFAULT NOW(),

    ADD COLUMN IF NOT EXISTS updated_at
        TIMESTAMPTZ DEFAULT NOW(),

    ADD COLUMN IF NOT EXISTS error_message
        TEXT,

    ADD COLUMN IF NOT EXISTS worker_id
        TEXT,

    ADD COLUMN IF NOT EXISTS heartbeat_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS lease_expires_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS pause_requested
        BOOLEAN NOT NULL DEFAULT FALSE,

    ADD COLUMN IF NOT EXISTS cancel_requested
        BOOLEAN NOT NULL DEFAULT FALSE;


-- =====================================================
-- 2. EXTEND EXISTING TRANSFER ITEMS
-- =====================================================

ALTER TABLE public.transfer_items

    ADD COLUMN IF NOT EXISTS relative_path
        TEXT,

    ADD COLUMN IF NOT EXISTS is_folder
        BOOLEAN NOT NULL DEFAULT FALSE,

    ADD COLUMN IF NOT EXISTS mime_type
        TEXT,

    ADD COLUMN IF NOT EXISTS source_checksum
        TEXT,

    ADD COLUMN IF NOT EXISTS destination_checksum
        TEXT,

    ADD COLUMN IF NOT EXISTS checksum_algorithm
        TEXT,

    ADD COLUMN IF NOT EXISTS source_version
        TEXT,

    ADD COLUMN IF NOT EXISTS destination_parent_id
        TEXT,

    ADD COLUMN IF NOT EXISTS verified_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS source_deleted_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS next_retry_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS checkpoint
        JSONB NOT NULL DEFAULT '{}'::JSONB;


-- =====================================================
-- 3. EXTEND EXISTING AUTO SYNC JOBS
-- =====================================================

ALTER TABLE public.sync_jobs

    ADD COLUMN IF NOT EXISTS source_folder_id
        TEXT,

    ADD COLUMN IF NOT EXISTS destination_folder_id
        TEXT,

    ADD COLUMN IF NOT EXISTS conflict_policy
        TEXT NOT NULL DEFAULT 'keep_both',

    ADD COLUMN IF NOT EXISTS propagate_deletions
        BOOLEAN NOT NULL DEFAULT FALSE,

    ADD COLUMN IF NOT EXISTS source_cursor
        TEXT,

    ADD COLUMN IF NOT EXISTS destination_cursor
        TEXT,

    ADD COLUMN IF NOT EXISTS last_error
        TEXT;


-- =====================================================
-- 4. CREATE SUPPORTING INDEXES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_transfer_jobs_queue
ON public.transfer_jobs (status, created_at);

CREATE INDEX IF NOT EXISTS idx_transfer_jobs_user
ON public.transfer_jobs (user_id);

CREATE INDEX IF NOT EXISTS idx_transfer_jobs_lease
ON public.transfer_jobs (status, lease_expires_at);

CREATE INDEX IF NOT EXISTS idx_transfer_items_job_status
ON public.transfer_items (transfer_job_id, status);

CREATE INDEX IF NOT EXISTS idx_sync_jobs_schedule
ON public.sync_jobs (is_active, next_run_at);

CREATE INDEX IF NOT EXISTS idx_cloud_files_account_parent
ON public.cloud_files (cloud_account_id, parent_file_id);

CREATE INDEX IF NOT EXISTS idx_cloud_files_account_size
ON public.cloud_files (cloud_account_id, file_size);

COMMIT;
