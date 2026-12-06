import hashlib,json,subprocess,tarfile,shutil,sqlite3
from pathlib import Path
base=Path('/workspace/scratch/t1639');out=Path(__file__).resolve().parent
manifest={}
for name in ('warm','cold'):
    root=base/name
    assert root.resolve().parent==base and json.loads((root/'progress.json').read_text())['done']
    for db in root.rglob('w.db'):
        conn=sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True)
        assert conn.execute('PRAGMA quick_check').fetchone()[0]=='ok';conn.close()
    for f in root.rglob('*'):
        if f.is_file():manifest[str(f.relative_to(base))]={'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
archive=out/'diagnostic-pair.tar.zst'
assert not archive.exists()
subprocess.run(['tar','-I','zstd -3 -T1','-cf',str(archive),'-C',str(base),'warm','cold'],check=True)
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
(out/'diagnostic-archive.json').write_text(json.dumps({'archive':archive.name,'archiveSHA256':hashlib.sha256(archive.read_bytes()).hexdigest(),'allFilesVerified':True,'files':manifest},indent=2)+'\n')
for name in ('warm','cold'):shutil.rmtree(base/name)
print('owned completed diagnostics archived and every original file verified:',len(manifest))
