BEGIN;

-- ============================================================
-- 1. ADD DUPLICATE DECISION FIELDS
-- ============================================================

ALTER TABLE public.transfer_items

    ADD COLUMN IF NOT EXISTS duplicate_matches
        JSONB NOT NULL DEFAULT '[]'::jsonb,

    ADD COLUMN IF NOT EXISTS duplicate_decision
        TEXT,

    ADD COLUMN IF NOT EXISTS duplicate_detected_at
        TIMESTAMPTZ,

    ADD COLUMN IF NOT EXISTS duplicate_decided_at
        TIMESTAMPTZ;


-- ============================================================
-- 2. ADD JOB PAUSE REASON
-- ============================================================

ALTER TABLE public.transfer_jobs

    ADD COLUMN IF NOT EXISTS pause_reason
        TEXT;


-- ============================================================
-- 3. VALIDATE DUPLICATE DECISIONS
-- ============================================================

ALTER TABLE public.transfer_items

    DROP CONSTRAINT IF EXISTS valid_duplicate_decision;

ALTER TABLE public.transfer_items

    ADD CONSTRAINT valid_duplicate_decision

    CHECK (
        duplicate_decision IS NULL
        OR duplicate_decision IN (
            'skip',
            'proceed'
        )
    );


-- ============================================================
-- 4. VALIDATE DUPLICATE MATCHES
-- ============================================================

ALTER TABLE public.transfer_items

    DROP CONSTRAINT IF EXISTS valid_duplicate_matches;

ALTER TABLE public.transfer_items

    ADD CONSTRAINT valid_duplicate_matches

    CHECK (
        jsonb_typeof(duplicate_matches) = 'array'
    );


-- ============================================================
-- 5. VALIDATE JOB PAUSE REASON
-- ============================================================

ALTER TABLE public.transfer_jobs

    DROP CONSTRAINT IF EXISTS valid_pause_reason;

ALTER TABLE public.transfer_jobs

    ADD CONSTRAINT valid_pause_reason

    CHECK (
        pause_reason IS NULL
        OR pause_reason IN (
            'manual',
            'duplicate_decision',
            'recovery_required'
        )
    );


-- ============================================================
-- 6. INDEX ITEMS WAITING FOR USER DECISION
-- ============================================================

CREATE INDEX IF NOT EXISTS
    idx_transfer_items_duplicate_pending

ON public.transfer_items (
    transfer_job_id,
    duplicate_detected_at
)

WHERE duplicate_detected_at IS NOT NULL
  AND duplicate_decision IS NULL;


-- ============================================================
-- 7. INDEX JOBS PAUSED FOR DUPLICATE DECISIONS
-- ============================================================

CREATE INDEX IF NOT EXISTS
    idx_transfer_jobs_duplicate_paused

ON public.transfer_jobs (
    user_id,
    updated_at
)

WHERE status = 'paused'
  AND pause_reason = 'duplicate_decision';


-- ============================================================
-- 8. PRESERVE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.transfer_jobs
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.transfer_items
    ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.transfer_logs
    ENABLE ROW LEVEL SECURITY;

COMMIT;