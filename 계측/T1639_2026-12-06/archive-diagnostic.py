import hashlib,json,subprocess,tarfile,shutil,sqlite3,sys
from pathlib import Path
base=Path('/workspace/scratch/t1639');out=Path(__file__).resolve().parent
label=sys.argv[1] if len(sys.argv)>1 else 'diagnostic-pair'
names=tuple(sys.argv[2:]) if len(sys.argv)>2 else ('warm','cold')
assert label in ('diagnostic-pair','postfix60-pair')
assert set(names)<=set(('warm','cold','postfix60-warm','postfix60-cold'))
manifest={}
for name in names:
    root=base/name
    assert root.resolve().parent==base and json.loads((root/'progress.json').read_text())['done']
    for db in root.rglob('w.db'):
        conn=sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True)
        assert conn.execute('PRAGMA quick_check').fetchone()[0]=='ok';conn.close()
    for f in root.rglob('*'):
        if f.is_file():manifest[str(f.relative_to(base))]={'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
archive=out/(label+'.tar.zst')
assert not archive.exists()
subprocess.run(['tar','-I','zstd -3 -T1','-cf',str(archive),'-C',str(base),*names],check=True)
p=subprocess.Popen(['zstd','-dc',str(archive)],stdout=subprocess.PIPE)
actual={}
with tarfile.open(fileobj=p.stdout,mode='r|') as tar:
    for member in tar:
        if not member.isfile():continue
        h=hashlib.sha256();f=tar.extractfile(member)
        while True:
            chunk=f.read(1024*1024)
            if not chunk:break
            h.update(chunk)
        actual[member.name]={'bytes':member.size,'sha256':h.hexdigest()}
assert p.wait()==0 and actual==manifest
proof={'archive':archive.name,'archiveSHA256':hashlib.sha256(archive.read_bytes()).hexdigest(),'allFilesVerified':True,'files':manifest}
if archive.stat().st_size>45*1024*1024:
    parts=[]
    with archive.open('rb') as src:
        while True:
            data=src.read(45*1024*1024)
            if not data:break
            dest=out/(archive.name+'.part'+str(len(parts)).zfill(2));dest.write_bytes(data)
            parts.append({'file':dest.name,'sha256':hashlib.sha256(data).hexdigest()})
    h=hashlib.sha256()
    for part in parts:h.update((out/part['file']).read_bytes())
    assert h.hexdigest()==proof['archiveSHA256'];proof['parts']=parts;archive.unlink()
proofFile='diagnostic-archive.json' if label=='diagnostic-pair' else label+'-archive.json'
(out/proofFile).write_text(json.dumps(proof,indent=2)+'\n')
for name in names:shutil.rmtree(base/name)
print('owned completed diagnostics archived and every original file verified:',len(manifest))
