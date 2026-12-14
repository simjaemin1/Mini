# Archive only this card's completed boards; verify every original byte before removal.
import hashlib,json,subprocess,tarfile,shutil,sqlite3,sys
from pathlib import Path
base=Path('/workspace/scratch/t1977');out=Path(__file__).resolve().parent
label=sys.argv[1];assert label in ('main60','merged60','off60-cold','on60-warm','on60-cold','off60-lean0','off60-cheap0','on60-lean0','on60-cheap0','off200','on200','off120','on120')
root=base/label;assert root.resolve().parent==base
assert json.loads((root/'progress.json').read_text())['done']
for db in root.rglob('w.db'):
 c=sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True);assert c.execute('PRAGMA quick_check').fetchone()[0]=='ok';c.close()
manifest={}
for f in root.rglob('*'):
 if f.is_file():manifest[str(f.relative_to(base))]={'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
archive=out/(label+'.tar.zst');assert not archive.exists()
subprocess.run(['tar','-I','zstd -3 -T1','-cf',str(archive),'-C',str(base),label],check=True)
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
# Keep only the exact auditor inputs outside the full archive (no duplicate databases).
keep=base/'audit-input'/label;keep.mkdir(parents=True,exist_ok=False)
for f in root.iterdir():
 if f.is_file() and (f.name=='progress.json' or f.name.endswith(('.json','.json.t740.json','.json.sbc.json','.json.clear.json'))):shutil.copy2(f,keep/f.name)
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
(out/(label+'-archive.json')).write_text(json.dumps(proof,indent=2)+'\n');shutil.rmtree(root)
print(label,'archived and every original byte verified',len(manifest))
