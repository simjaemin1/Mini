#!/usr/bin/env python3
"""Preserve the first real680→690 close; copy immutable ck only, never live DB."""
import argparse,hashlib,json,os,shutil
from datetime import datetime,timezone
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--case',choices=['ON-1020','OFF-1020'],required=True)
args=parser.parse_args()
here=Path(__file__).resolve().parent
repo=here.parents[2]
root=Path('/tmp/t1411')
source=root/'worlds'/args.case
archive=Path('/workspace/scratch/t1411/first-closed-recovery10')/args.case
record=here/f'first-closed-{args.case}.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_text())
if record.exists():
    previous=read(record)
    assert previous['case']==args.case and previous['checkpointDay']==690
    assert all(sha(archive/name)==value for name,value in previous['binaryCheckpointHashes'].items())
    print(json.dumps(dict(case=args.case,alreadyPreserved=True,unchanged=True)))
    raise SystemExit(0)
assert not archive.exists(),'unrecorded archive; inspect instead of overwrite'
progress_bytes=(source/'progress.json').read_bytes()
progress=json.loads(progress_bytes)
assert progress['ck']==690 and int((source/'ck/day').read_text())==690
assert progress['days']==730 and progress['every']==10 and not progress['done']
assert progress['env']['VILLAGE_NPC_CAP']=='Infinity' and progress['env']['VILLAGE_DAY_MS']=='1440000'
segments=[s for s in progress['segs'] if s['from']==680]
assert len(segments)==1 and segments[0]['to']==690 and segments[0]['code']==0
zone=read(source/'seg-680.json.zone-exit.json')
meta=read(source/'seg-680.json.t1274-meta.json')
assert zone['code']==meta['exitEventCode']==meta['clock']['errs']==0
assert meta['requestedDays']=='730' and meta['seed']=='1020' and meta['clock']['fired']>0
manifest=read(root/'candidate-manifest.json')
for file,value in manifest['featureSource'].items():
    assert sha(repo/file)==sha(root/'fast'/file)==value,file
names=['w.db','w.db-wal','w.db-shm','state.json','stop-690.json','phase-690.json','keep-690.json','day']
expected={name:sha(source/'ck'/name) for name in names}
stop=read(source/'ck/stop-690.json')
assert stop['tag']=='stop' and stop['worldDay']==690 and not stop.get('crash')
archive.parent.mkdir(parents=True,exist_ok=True)
stage=archive.with_name(archive.name+'.tmp-'+str(os.getpid()))
assert not stage.exists()
try:
    shutil.copytree(source/'ck',stage)
    assert all(sha(stage/name)==value==sha(source/'ck'/name) for name,value in expected.items())
    assert read(source/'progress.json')['ck']==690 and int((source/'ck/day').read_text())==690
    stage.rename(archive)
finally:
    if stage.exists():shutil.rmtree(stage)
(archive.parent/(args.case+'-progress.json')).write_bytes(progress_bytes)
result=dict(kind='actual-first-closed-segment-after-recovery10',case=args.case,
    capturedAtUTC=datetime.now(timezone.utc).isoformat(),checkpointDay=690,
    actualTarget=730,fullTargetCompleted=False,independentWorld=False,worldsLaunched=0,
    segment=segments[0],zoneExit=zone,clockMeta=meta,featureSource=manifest['featureSource'],
    archive=str(archive),binaryCheckpointHashes=expected,
    progressSha256=hashlib.sha256(progress_bytes).hexdigest(),
    limits='Actual normal segment and immutable checkpoint preservation; no optimization-effect, full730-day completion or resident-link PASS claim.')
record.write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(case=args.case,checkpoint=690,nativeExit=zone['code'],clockErrors=meta['clock']['errs'],copiedFiles=len(expected))))
