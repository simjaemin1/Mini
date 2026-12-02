"""Lossless checkpoint dedup: immutable, closed tar members -> SHA256 chunks.
Usage: checkpoint-cas.py ROOT [--once]; checkpoint-cas.py --restore MANIFEST DEST.
Only verified gzip archives are eligible. Reconstruction is checked before removal.
"""
import pathlib,json,hashlib,zlib,tarfile,os,sys,time,traceback
CHUNK=65536
def digest(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  while b:=f.read(1<<20):h.update(b)
 return h.hexdigest()
def chunkpath(cas,sha):return cas/sha[:2]/(sha[2:]+'.z')
def consume(manifest,cas,dest=None):
 for name,entry in manifest['members'].items():
  h=hashlib.sha256();n=0;f=None
  if dest:dest.mkdir(parents=True,exist_ok=True);f=open(dest/name,'wb')
  try:
   for sha in entry['chunks']:
    b=zlib.decompress(chunkpath(cas,sha).read_bytes());assert hashlib.sha256(b).hexdigest()==sha;h.update(b);n+=len(b)
    if f:f.write(b)
   assert n==entry['bytes'] and h.hexdigest()==entry['sha256'],name
  finally:
   if f:f.close()
def convert(arc,verified,cas):
 check=json.loads(verified.read_text());assert digest(arc)==check['sha256'],arc
 manifest={'format':'T1531-lossless-CAS-v1','chunkBytes':CHUNK,'cas':str(cas),'sourceArchive':str(arc),'sourceArchiveSHA256':check['sha256'],'originalVerification':check,'members':{}}
 with tarfile.open(arc,'r:gz') as t:
  for info in t.getmembers():
   if not info.isfile():continue
   assert pathlib.Path(info.name).name==info.name,'unsafe member'
   f=t.extractfile(info);h=hashlib.sha256();n=0;chunks=[]
   while b:=f.read(CHUNK):
    sha=hashlib.sha256(b).hexdigest();target=chunkpath(cas,sha);chunks.append(sha);h.update(b);n+=len(b)
    if not target.exists():
     target.parent.mkdir(parents=True,exist_ok=True);tmp=pathlib.Path(str(target)+'.tmp');tmp.write_bytes(zlib.compress(b,6));os.replace(tmp,target)
   want=check.get('members',check.get('originalMembers',{})).get(info.name)
   assert not want or want==h.hexdigest()
   manifest['members'][info.name]={'sha256':h.hexdigest(),'bytes':n,'chunks':chunks}
 consume(manifest,cas)
 out=pathlib.Path(str(arc)+'.lossless-cas.json');out.write_text(json.dumps(manifest)+'\n');assert digest(arc)==check['sha256'];arc.unlink()
 return out
if sys.argv[1]=='--restore':
 manifest=json.loads(pathlib.Path(sys.argv[2]).read_text());consume(manifest,pathlib.Path(manifest['cas']),pathlib.Path(sys.argv[3]));sys.exit(0)
root=pathlib.Path(sys.argv[1]);cas=root/'checkpoint-cas';cas.mkdir(exist_ok=True);once='--once' in sys.argv
try:
 while True:
  for verified in root.glob('*/observe/archives/*.tar.gz.verified.json'):
   arc=pathlib.Path(str(verified).removesuffix('.verified.json'))
   if arc.exists():convert(arc,verified,cas)
  if once or (root/'done').exists():break
  time.sleep(1)
 (root/'cas.done').write_text('done\n')
except BaseException:
 (root/'cas.error').write_text(traceback.format_exc());raise
