# Only these two T1704-owned completed baseline directories. Never another card's /tmp.
import hashlib,json,subprocess,tarfile,shutil,sqlite3,sys,re
from pathlib import Path
out=Path(__file__).resolve().parent;seed=sys.argv[1];assert seed in ('7','42')
summary=json.loads((out/('baseline'+seed+'-summary.json')).read_text())
assert summary['actualRc']==0 and summary['candidateWritten'] and summary['sourcesUnchanged']
assert not summary['countErrors'] and not summary['economicDifferentDays'] and not summary['otherFields']
m=re.search(r'판 (/tmp/sbc-[A-Za-z0-9]+) ===',(out/('baseline'+seed+'.log')).read_text());assert m
root=Path(m[1]);assert str(root)==summary['actualDirectory'];base=root.parent
for db in root.glob('*.db'):
 c=sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True);assert c.execute('PRAGMA quick_check').fetchone()[0]=='ok';c.close()
manifest={}
for f in root.rglob('*'):
 if f.is_file():manifest[str(f.relative_to(base))]={'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
archive=out/('baseline'+seed+'.tar.zst');assert not archive.exists()
subprocess.run(['tar','-I','zstd -3 -T1','-cf',str(archive),'-C',str(base),root.name],check=True)
p=subprocess.Popen(['zstd','-dc',str(archive)],stdout=subprocess.PIPE);actual={}
with tarfile.open(fileobj=p.stdout,mode='r|')as tar:
 for m in tar:
  if m.isfile():
   h=hashlib.sha256();f=tar.extractfile(m)
   while True:
    data=f.read(1048576)
    if not data:break
    h.update(data)
   actual[m.name]={'bytes':m.size,'sha256':h.hexdigest()}
assert p.wait()==0 and actual==manifest
proof={'archive':archive.name,'archiveSHA256':hashlib.sha256(archive.read_bytes()).hexdigest(),'filesVerified':True,'files':manifest}
if archive.stat().st_size>45*1024*1024:
 parts=[]
 with archive.open('rb') as src:
  while True:
   data=src.read(45*1024*1024)
   if not data:break
   dest=out/(archive.name+'.part'+str(len(parts)).zfill(2));dest.write_bytes(data);parts.append({'file':dest.name,'sha256':hashlib.sha256(data).hexdigest()})
 h=hashlib.sha256()
 for part in parts:h.update((out/part['file']).read_bytes())
 assert h.hexdigest()==proof['archiveSHA256'];proof['parts']=parts;archive.unlink()
(out/('baseline'+seed+'-archive.json')).write_text(json.dumps(proof,indent=2)+'\n')
shutil.rmtree(root);print('baseline',seed,'archived and every original file verified',len(manifest))
