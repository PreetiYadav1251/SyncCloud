from uuid import uuid4
from sqlalchemy import text
from database import engine

LEASE_SECONDS = 300
ELIGIBLE = """
 tj.status='pending' AND tj.worker_id IS NULL
 AND tj.transfer_mode='copy' AND tj.duplicate_policy='ask'
 AND NOT tj.pause_requested AND NOT tj.cancel_requested
 AND tj.destination_folder_id IS NULL AND tj.total_files=1
 AND sa.user_id=tj.user_id AND da.user_id=tj.user_id
 AND sa.is_active AND da.is_active
 AND sa.provider='dropbox' AND da.provider='box'
 AND (SELECT count(*) FROM public.transfer_items i WHERE i.transfer_job_id=tj.id)=1
 AND EXISTS (SELECT 1 FROM public.transfer_items i WHERE i.transfer_job_id=tj.id
 AND i.status='pending' AND NOT i.is_folder AND i.checkpoint='{}'::jsonb
 AND i.transferred_bytes=0 AND i.destination_provider_file_id IS NULL
 AND i.destination_file_id IS NULL AND i.source_deleted_at IS NULL
 AND (i.duplicate_decision IS NULL OR (i.duplicate_decision='proceed' AND i.duplicate_decided_at IS NOT NULL AND i.duplicate_detected_at IS NOT NULL AND jsonb_array_length(i.duplicate_matches)>0)))
"""
JOINS = """ FROM public.transfer_jobs tj
 JOIN public.cloud_accounts sa ON sa.id=tj.source_account_id
 JOIN public.cloud_accounts da ON da.id=tj.destination_account_id """

def claim_next_job(worker_id):
    with engine.begin() as conn:
        row = conn.execute(text(f"""WITH candidate AS (
            SELECT tj.id {JOINS} WHERE {ELIGIBLE}
            ORDER BY tj.created_at,tj.id LIMIT 1 FOR UPDATE OF tj SKIP LOCKED)
            UPDATE public.transfer_jobs tj SET status='running',worker_id=:worker,
            started_at=COALESCE(started_at,NOW()),heartbeat_at=NOW(),
            lease_expires_at=NOW()+interval '300 seconds',updated_at=NOW()
            FROM candidate WHERE tj.id=candidate.id RETURNING tj.*"""), {'worker':worker_id}).mappings().first()
        if row:
            conn.execute(text("""INSERT INTO public.transfer_logs(id,transfer_job_id,level,message,created_at)
                VALUES (:id,:job,'info','Transfer job claimed by worker.',NOW())"""), {'id':uuid4(),'job':row['id']})
        return dict(row) if row else None

def renew_job_lease(job_id, worker_id):
    with engine.begin() as conn:
        return conn.execute(text("""UPDATE public.transfer_jobs SET heartbeat_at=NOW(),
            lease_expires_at=NOW()+interval '300 seconds',updated_at=NOW()
            WHERE id=:job AND worker_id=:worker AND status='running'
            AND lease_expires_at>clock_timestamp() AND NOT pause_requested AND NOT cancel_requested"""), {'job':job_id,'worker':worker_id}).rowcount==1

def get_claimed_items(job_id, worker_id):
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(text("""SELECT i.* FROM public.transfer_items i
            JOIN public.transfer_jobs j ON j.id=i.transfer_job_id WHERE j.id=:job
            AND j.worker_id=:worker AND j.status='running' AND j.lease_expires_at>clock_timestamp()
            AND NOT j.pause_requested AND NOT j.cancel_requested AND i.status='pending'"""), {'job':job_id,'worker':worker_id}).mappings()]

def inspect_pending_jobs():
    with engine.connect() as conn:
        return [dict(r) for r in conn.execute(text(f"SELECT tj.*,sa.provider AS source_provider,da.provider AS destination_provider {JOINS} WHERE {ELIGIBLE} ORDER BY tj.created_at,tj.id")).mappings()]
