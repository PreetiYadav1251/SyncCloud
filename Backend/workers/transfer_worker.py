import json
import logging
import socket
import time
from uuid import uuid4
from sqlalchemy import text
from database import engine
from main import valid_token
from services.transfer_queue import claim_next_job, renew_job_lease, get_claimed_items
from services.transfer_executor import prepare_transfer, upload_and_get_id, verify_destination
from services.duplicate_service import pause_for_duplicate, write_log

WORKER_ID=f'{socket.gethostname()}-{uuid4().hex[:8]}'
logging.basicConfig(level=logging.INFO)
logger=logging.getLogger('synccloud-worker')

def renew(job):
    if not renew_job_lease(job['id'],WORKER_ID): raise RuntimeError('Worker lease lost.')

def lock(conn,job):
    row=conn.execute(text("""SELECT id FROM public.transfer_jobs WHERE id=:job AND worker_id=:worker
        AND status='running' AND lease_expires_at>clock_timestamp() AND NOT pause_requested AND NOT cancel_requested FOR UPDATE"""),{'job':job['id'],'worker':WORKER_ID}).first()
    if not row: raise RuntimeError('Worker ownership lost.')

def update_item(conn,job,item,sql,params):
    result=conn.execute(text(sql),{'job':job['id'],'item':item['id'],**params})
    if result.rowcount!=1: raise RuntimeError('Transfer item state changed.')

def process(job):
    items=get_claimed_items(job['id'],WORKER_ID)
    if len(items)!=1: raise RuntimeError('Expected one pending item.')
    item=items[0]; renew(job)
    prepared=prepare_transfer(job,item,WORKER_ID); renew(job)
    if prepared['duplicates'] and item.get('duplicate_decision') != 'proceed':
        pause_for_duplicate(job_id=job['id'],item_id=item['id'],worker_id=WORKER_ID,duplicates=prepared['duplicates'])
        return
    token,_=valid_token(job['destination_account_id'],'box'); renew(job)
    checks=prepared['checksums']
    checkpoint={'stage':'upload_started','destination_parent_id':'0','file_name':prepared['file_name'],'expected_size':checks['size'],'expected_sha1':checks['sha1'],'expected_sha256':checks['sha256']}
    with engine.begin() as conn:
        lock(conn,job)
        update_item(conn,job,item,"""UPDATE public.transfer_items SET status='transferring',started_at=COALESCE(started_at,NOW()),destination_parent_id='0',checkpoint=CAST(:checkpoint AS jsonb),updated_at=NOW() WHERE id=:item AND transfer_job_id=:job AND status='pending' AND checkpoint='{}'::jsonb AND duplicate_decision IS NOT DISTINCT FROM CAST(:decision AS varchar)""",{'checkpoint':json.dumps(checkpoint),'decision':item.get('duplicate_decision')})
        write_log(conn,job['id'],item['id'],f"Upload checkpoint saved. Destination name: {prepared['file_name']}")
    file_id=upload_and_get_id(job,prepared,token)
    with engine.begin() as conn:
        lock(conn,job)
        update_item(conn,job,item,"""UPDATE public.transfer_items SET destination_provider_file_id=:fid,checkpoint=checkpoint || jsonb_build_object('stage','uploaded','destination_file_id',CAST(:fid AS text)),updated_at=NOW() WHERE id=:item AND transfer_job_id=:job AND status='transferring' AND destination_provider_file_id IS NULL""",{'fid':file_id})
        write_log(conn,job['id'],item['id'],'Destination file ID recorded.')
    renew(job); sha=verify_destination(job,prepared,file_id)
    with engine.begin() as conn:
        lock(conn,job)
        update_item(conn,job,item,"""UPDATE public.transfer_items SET status='completed',progress_percent=100,transferred_bytes=:size,destination_checksum=:sha,verified_at=NOW(),completed_at=NOW(),error_message=NULL,checkpoint=checkpoint || '{"stage":"verified","destination_checksum_algorithm":"sha1"}'::jsonb,updated_at=NOW() WHERE id=:item AND transfer_job_id=:job AND status='transferring' AND destination_provider_file_id=:fid""",{'size':checks['size'],'sha':sha,'fid':file_id})
        result=conn.execute(text("""UPDATE public.transfer_jobs SET status='completed',transferred_files=1,transferred_bytes=:size,skipped_files=0,failed_files=0,completed_at=NOW(),worker_id=NULL,heartbeat_at=NULL,lease_expires_at=NULL,pause_reason=NULL,error_message=NULL,updated_at=NOW() WHERE id=:job AND worker_id=:worker AND status='running' AND lease_expires_at>clock_timestamp()"""),{'job':job['id'],'worker':WORKER_ID,'size':checks['size']})
        if result.rowcount!=1: raise RuntimeError('Job completion rejected.')
        write_log(conn,job['id'],item['id'],'File uploaded and checksum verified.')

def handle_error(job):
    with engine.begin() as conn:
        row=conn.execute(text("""SELECT * FROM public.transfer_jobs WHERE id=:job AND worker_id=:worker AND status='running' FOR UPDATE"""),{'job':job['id'],'worker':WORKER_ID}).mappings().first()
        if not row: return
        uncertain=conn.execute(text("""SELECT EXISTS(SELECT 1 FROM public.transfer_items WHERE transfer_job_id=:job AND (checkpoint<>'{}'::jsonb OR status='transferring' OR destination_provider_file_id IS NOT NULL))"""),{'job':job['id']}).scalar_one()
        if uncertain: status,reason,message='paused','recovery_required','Upload outcome requires reconciliation; retry blocked.'
        elif row['cancel_requested']: status,reason,message='cancelled',None,'Cancelled before upload.'
        elif row['pause_requested']: status,reason,message='paused','manual','Paused before upload.'
        else: status,reason,message='failed',None,'Transfer failed before upload.'
        if status in ('failed','cancelled'):
            conn.execute(text("""UPDATE public.transfer_items SET status=CAST(:status AS varchar),error_message=:message,completed_at=NOW(),updated_at=NOW() WHERE transfer_job_id=:job AND status='pending'"""),{'job':job['id'],'status':status,'message':message})
        conn.execute(text("""UPDATE public.transfer_jobs SET status=CAST(:status AS varchar),pause_reason=:reason,error_message=:message,failed_files=(SELECT count(*) FROM public.transfer_items WHERE transfer_job_id=:job AND status='failed'),completed_at=CASE WHEN CAST(:status AS varchar) IN ('failed','cancelled') THEN NOW() ELSE NULL END,worker_id=NULL,heartbeat_at=NULL,lease_expires_at=NULL,updated_at=NOW() WHERE id=:job AND worker_id=:worker"""),{'job':job['id'],'worker':WORKER_ID,'status':status,'reason':reason,'message':message})
        write_log(conn,job['id'],None,message)

def main():
    logger.info('Continuous single-file Dropbox to Box copy worker started.')
    while True:
        job=None
        try:
            job=claim_next_job(WORKER_ID)
            if job is None:
                time.sleep(5); continue
            process(job)
        except Exception as exc:
            logger.error('Worker error: %s',type(exc).__name__)
            if job:
                try: handle_error(job)
                except Exception: logger.error('Cleanup failed; inspect job before retrying.')
            time.sleep(5)

if __name__=='__main__': main()
