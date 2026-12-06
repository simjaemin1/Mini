import json,subprocess,sys,hashlib,tarfile
from pathlib import Path
root=Path(__file__).resolve().parents[2];out=Path(__file__).resolve().parent
def preserve(label):
    files=sorted(p for p in Path('/tmp').glob('slicer-*') if p.is_file())
    if not files:return
    archive=out/(label+'-raw.tar.zst')
    assert not archive.exists()
    manifest={p.name:{'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in files}
    subprocess.run(['tar','-I','zstd -3 -T1','-cf',str(archive),'-C','/tmp',*[p.name for p in files]],check=True)
    proc=subprocess.Popen(['zstd','-dc',str(archive)],stdout=subprocess.PIPE);actual={}
    with tarfile.open(fileobj=proc.stdout,mode='r|') as tar:
        for m in tar:
            f=tar.extractfile(m);h=hashlib.sha256()
            for b in iter(lambda:f.read(1048576),b''):h.update(b)
            actual[m.name]={'bytes':m.size,'sha256':h.hexdigest()}
    assert proc.wait()==0 and actual==manifest
    (out/(label+'-raw.json')).write_text(json.dumps({'archive':archive.name,'verifiedEveryFile':True,'files':manifest},indent=2)+'\n')
if not (out/'slicer-preexisting-raw.json').exists():preserve('slicer-preexisting')
results=json.loads((out/'slicer-summary.json').read_text()) if (out/'slicer-summary.json').exists() else []
assert [r['attempt'] for r in results]==list(range(1,len(results)+1)) and len(results)<=3
for i in range(len(results)+1,4):
    label='slicer'+str(i)
    r=subprocess.run([sys.executable,str(out/'run-one.py'),label,'1790','--','node','scripts/test-tick-slicer.js'],cwd=root)
    text=(out/(label+'.log')).read_text();fail=[s for s in text.splitlines() if '✗' in s]
    done=json.loads((out/(label+'.done')).read_text())
    assert done['sourcesUnchanged'] and not done['childrenAfterCleanup']
    preserve(label)
    results.append({'attempt':i,'rc':r.returncode,'elapsedSec':done['elapsedSec'],'failures':fail})
    (out/'slicer-summary.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
    timingOnly=bool(fail) and all('⑥ 전제 — 자가 믿을 만하다' in f or '⑩ ★쉼표 조각 최대 ≤ 되돌림 한 마을 생활층 최대' in f for f in fail)
    if r.returncode and not(r.returncode==1 and timingOnly):
        print('Unexpected slicer failure; remaining runs stopped.',flush=True);sys.exit(1)
print('Exactly three standalone slicer trials completed; thresholds unchanged.',flush=True)
