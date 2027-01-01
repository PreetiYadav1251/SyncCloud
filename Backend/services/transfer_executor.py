import hashlib
import json
import os
import unicodedata
from sqlalchemy import text
from database import engine
from main import valid_token, bounded_download, box_get, upload_box, DROPBOX_CONTENT_BASE_URL, MAX_COPY_BYTES

def validate_transfer_context(job,item,worker_id=None):
    with engine.connect() as conn:
        row=conn.execute(text("""SELECT j.source_account_id,j.destination_account_id,c.provider_file_id,c.file_name,c.file_size,c.mime_type,c.is_folder,i.duplicate_decision
          FROM public.transfer_jobs j JOIN public.cloud_accounts s ON s.id=j.source_account_id
          JOIN public.cloud_accounts d ON d.id=j.destination_account_id
          JOIN public.transfer_items i ON i.transfer_job_id=j.id
          JOIN public.cloud_files c ON c.id=i.source_file_id AND c.cloud_account_id=s.id
          WHERE j.id=:job AND i.id=:item AND s.user_id=j.user_id AND d.user_id=j.user_id
          AND s.is_active AND d.is_active AND s.provider='dropbox' AND d.provider='box'
          AND j.transfer_mode='copy' AND j.duplicate_policy='ask' AND j.destination_folder_id IS NULL
          AND NOT j.pause_requested AND NOT j.cancel_requested AND i.status='pending'
          AND (i.duplicate_decision IS NULL OR (i.duplicate_decision='proceed' AND i.duplicate_decided_at IS NOT NULL AND i.duplicate_detected_at IS NOT NULL AND jsonb_array_length(i.duplicate_matches)>0)) AND i.checkpoint='{}'::jsonb AND i.transferred_bytes=0
          AND i.destination_provider_file_id IS NULL AND i.destination_file_id IS NULL AND i.source_deleted_at IS NULL
          AND ((CAST(:worker AS text) IS NULL AND j.status='pending' AND j.worker_id IS NULL)
          OR (j.status='running' AND j.worker_id=:worker AND j.lease_expires_at>clock_timestamp()))"""), {'job':job['id'],'item':item['id'],'worker':worker_id}).mappings().first()
    if not row or row['is_folder'] or row['provider_file_id']!=item['source_provider_file_id'] or row['file_name']!=item['file_name'] or row['file_size']!=item['file_size'] or item['file_size'] is None or not 0<=item['file_size']<=MAX_COPY_BYTES:
        raise RuntimeError('Invalid transfer context or source metadata changed.')
    if row['duplicate_decision'] != item.get('duplicate_decision'):
        raise RuntimeError('Duplicate decision changed.')
    return dict(row)

def download_dropbox_file(account_id,provider_file_id):
    token,_=valid_token(account_id,'dropbox')
    return bounded_download(DROPBOX_CONTENT_BASE_URL+'/files/download',{'Authorization':f'Bearer {token}','Dropbox-API-Arg':json.dumps({'path':provider_file_id})},method='POST')

def calculate_checksums(data):
    h=hashlib.sha256()
    for offset in range(0,len(data),4*1024*1024):
        h.update(hashlib.sha256(data[offset:offset+4*1024*1024]).digest())
    return {'sha1':hashlib.sha1(data).hexdigest(),'sha256':hashlib.sha256(data).hexdigest(),'size':len(data),'dropbox_content_hash':h.hexdigest()}

def find_box_duplicates(account_id,checksum,file_size):
    folders=['0']; visited=set(); matches={}
    while folders:
        folder=folders.pop()
        if folder in visited: continue
        visited.add(folder); marker=None; markers=set()
        while True:
            params={'limit':1000,'usemarker':'true','fields':'id,type,name,size,sha1'}
            if marker: params['marker']=marker
            page=box_get(account_id,f'/folders/{folder}/items',params)
            for entry in page['entries']:
                if entry['type']=='folder': folders.append(str(entry['id']))
                elif entry['type']=='file':
                    if entry.get('size') is None: raise RuntimeError('Missing Box file size.')
                    if entry['size']==file_size:
                        sha=(entry.get('sha1') or '').lower()
                        if not sha: raise RuntimeError('Missing potential duplicate checksum.')
                        if sha==checksum.lower():
                            fid=str(entry['id']); matches[fid]={'id':fid,'name':entry['name'],'size':file_size,'parent_id':folder,'sha1':sha}
            marker=page.get('next_marker')
            if not marker: break
            if marker in markers: raise RuntimeError('Repeated Box pagination marker.')
            markers.add(marker)
    return list(matches.values())

def unique_box_name(account_id, original, force_suffix=False):
    """Choose a root name; Box create-only upload rejects concurrent conflicts."""
    def key(value):
        return unicodedata.normalize('NFC', value).casefold()
    names = set()
    marker = None
    seen = set()
    while True:
        params = {'limit': 1000, 'usemarker': 'true', 'fields': 'id,type,name'}
        if marker:
            params['marker'] = marker
        page = box_get(account_id, '/folders/0/items', params)
        names.update(key(entry['name']) for entry in page['entries'])
        marker = page.get('next_marker')
        if not marker:
            break
        if marker in seen:
            raise RuntimeError('Repeated Box pagination marker.')
        seen.add(marker)
    if not force_suffix and key(original) not in names:
        return original
    stem, ext = os.path.splitext(original)
    for number in range(1, 10001):
        suffix = f' ({number})' + ext
        # Keep the candidate within Box's 255-character filename limit.
        if len(suffix) >= 255:
            raise RuntimeError('Filename extension too long.')
        candidate = stem[:255-len(suffix)] + suffix
        if key(candidate) not in names:
            return candidate
    raise RuntimeError('No available destination filename.')

def prepare_transfer(job,item,worker_id=None):
    ctx=validate_transfer_context(job,item,worker_id)
    data=download_dropbox_file(ctx['source_account_id'],ctx['provider_file_id'])
    checks=calculate_checksums(data)
    if checks['size']!=item['file_size']: raise RuntimeError('Source size changed.')
    if item.get('checksum_algorithm')!='dropbox_content_hash' or checks['dropbox_content_hash']!=(item.get('source_checksum') or '').lower(): raise RuntimeError('Source checksum missing or changed.')
    validate_transfer_context(job,item,worker_id)
    duplicates=find_box_duplicates(ctx['destination_account_id'],checks['sha1'],checks['size'])
    validate_transfer_context(job,item,worker_id)
    approved = ctx['duplicate_decision'] == 'proceed'
    target_name = ctx['file_name']
    if approved or not duplicates:
        target_name = unique_box_name(ctx['destination_account_id'], target_name, force_suffix=approved)
    validate_transfer_context(job,item,worker_id)
    return {'file_name':target_name,'mime_type':ctx['mime_type'],'data':data,'checksums':checks,'duplicates':duplicates}

def upload_and_get_id(job,prepared,token):
    result=upload_box({'Authorization':f'Bearer {token}'},prepared['file_name'],prepared['mime_type'],prepared['data'])
    if not result.get('id'): raise RuntimeError('Box file ID missing.')
    return str(result['id'])

def verify_destination(job,prepared,file_id):
    meta=box_get(job['destination_account_id'],f'/files/{file_id}',{'fields':'id,name,size,sha1,parent'})
    sha=(meta.get('sha1') or '').lower()
    if str(meta.get('id'))!=file_id or meta.get('name')!=prepared['file_name'] or str((meta.get('parent') or {}).get('id'))!='0' or meta.get('size')!=prepared['checksums']['size'] or sha!=prepared['checksums']['sha1']:
        raise RuntimeError('Destination verification failed.')
    return sha
