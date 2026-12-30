
BEGIN;

-- Protect migration history tables.

ALTER TABLE public.migration_history_jobs
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.migration_history_items
ENABLE ROW LEVEL SECURITY;

-- Prevent direct client access to OAuth tokens.

REVOKE ALL PRIVILEGES
ON TABLE public.oauth_tokens
FROM anon, authenticated;

COMMIT;
