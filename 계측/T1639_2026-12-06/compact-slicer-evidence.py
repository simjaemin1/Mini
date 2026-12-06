import json,subprocess,tarfile,shutil,sqlite3,gzip,tempfile,hashlib
from pathlib import Path
out=Path(__file__).resolve().parent;keep=Path('/workspace/scratch/t1639/perf-full');keep.mkdir(exist_ok=True)
for label in ['slicer-preexisting','slicer1','slicer2','slicer3']:
    proof=out/(label+'-raw.json');doc=json.loads(proof.read_text());archive=out/doc['archive']
    assert archive.is_file() and doc['verifiedEveryFile']
    with tempfile.TemporaryDirectory(prefix=label+'-',dir=keep) as td:
        td=Path(td);proc=subprocess.Popen(['zstd','-dc',str(archive)],stdout=subprocess.PIPE)
        with tarfile.open(fileobj=proc.stdout,mode='r|') as tar:
            for m in tar:
                if '-z.db' not in m.name:continue
                assert Path(m.name).name==m.name
                with (td/m.name).open('wb') as f:shutil.copyfileobj(tar.extractfile(m),f)
        assert proc.wait()==0
        villages={}
        for db in td.glob('*-z.db'):
            c=sqlite3.connect('file:'+str(db)+'?mode=ro',uri=True)
            q=c.execute('SELECT * FROM villages ORDER BY id');villages[db.name]={'columns':[d[0] for d in q.description],'rows':q.fetchall()};c.close()
        with gzip.open(out/(label+'-villages.json.gz'),'wt') as f:json.dump(villages,f)
    dest=keep/archive.name;assert not dest.exists();shutil.move(archive,dest)
    doc['workspaceFullArchive']=str(dest);doc['archiveSHA256']=hashlib.sha256(dest.read_bytes()).hexdigest();doc['branchEvidence']=label+'-villages.json.gz';doc['note']='Full raw archive retained unchanged in workspace; branch contains all village state used by mass comparisons plus original logs and per-file hashes.'
    proof.write_text(json.dumps(doc,indent=2)+'\n')
print('All full slicer archives retained; compact village-state evidence prepared for branch.')
