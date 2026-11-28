#!/usr/bin/env python3
"""Verify preserved late checkpoint inputs; no copies, launches, or protocol changes."""
import datetime, hashlib, json
from pathlib import Path

out=Path(__file__).resolve().parent
repo=out.parents[2]
root=Path('/tmp/t1411')
manifest=json.loads((root/'candidate-manifest.json').read_text())
assert manifest['methodsVersion']=='method-v2'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for file,digest in manifest['featureSource'].items():
    assert sha(root/'fast'/file)==digest,file
for file,digest in manifest['methods'].items():
    assert sha(root/'method-v2'/file)==digest,file
archives={670:Path('/workspace/scratch/t1411/interruptions/20261126T114620Z'),
          680:Path('/workspace/scratch/t1411/interruptions/20261128T183132Z')}
records={};total=0
for day,archive in archives.items():
    event=json.loads((archive/'interruption.json').read_text())
    old_manifest=json.loads((archive/'candidate-manifest.json').read_text())
    assert old_manifest['featureSource']==manifest['featureSource']
    assert old_manifest['methods']==manifest['methods']
    for name,case in event['cases'].items():
        assert name in ('ON-1020','OFF-1020') and case['checkpoint']==day
        checkpoint=Path(case['preservedBinaryCheckpoint'])
        for file,digest in case['binaryCheckpointHashes'].items():
            assert sha(checkpoint/file)==digest,(name,day,file)
        assert (checkpoint/'day').read_text().strip()==str(day)
        progress_path=archive/name/'progress-before.json'
        progress=json.loads(progress_path.read_text())
        assert (progress['ck'],progress['days'],progress['every'],progress['seed'])==(day,730,10,1020)
        env=progress['env']
        assert env['VILLAGE_NPC_CAP']=='Infinity' and env['VILLAGE_DAY_MS']=='1440000'
        assert env['T745_VCLOCK']=='1' and env['T1244_BODY_MS']=='10000'
        if name.startswith('ON-'):
            assert env['T1411_TERR_FAST']=='1'
        size=sum((checkpoint/file).stat().st_size for file in case['binaryCheckpointHashes'])
        total+=size
        records[f'{name}/{day}']=dict(path=str(checkpoint),day=day,files=case['binaryCheckpointHashes'],
            bytes=size,savedProgress=str(progress_path),savedProgressSha256=sha(progress_path),
            savedEnvSha256=hashlib.sha256(json.dumps(env,sort_keys=True).encode()).hexdigest(),
            criticalFlags={k:env.get(k) for k in ('VILLAGE_NPC_CAP','VILLAGE_DAY_MS','T745_VCLOCK','T1244_BODY_MS','T1411_TERR_FAST')})
for name in ('ON-1020','OFF-1020'):
    assert records[f'{name}/670']['savedEnvSha256']==records[f'{name}/680']['savedEnvSha256']
closed_path=out.parent/'infra-recovery-1126-2/first-closed-segments.json'
closed=json.loads(closed_path.read_text())
for row in closed.values():
    assert (row['segment']['from'],row['segment']['to'],row['segment']['code'])==(670,680,0)
    assert row['zoneExit']['code']==0 and row['clockMeta']['clock']['errs']==0
result=dict(kind='checkpoint-frequency-proof-inputs-only',verifiedAtUTC=datetime.datetime.now(datetime.timezone.utc).isoformat(),
    worldsLaunched=0,protocolAdopted=False,canonicalStudyChanged=False,
    featureSource=manifest['featureSource'],methods=manifest['methods'],checkpoints=records,
    closedReference=dict(path=str(closed_path),sha256=sha(closed_path),
        elapsedSeconds={k:v['segment']['sec'] for k,v in closed.items()}),totalBytes=total)
(out/'inputs.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(verifiedCheckpointFiles=sum(len(c['files']) for c in records.values()),totalBytes=total,
    unchangedSourceAndMethod=True,worldsLaunched=0,protocolAdopted=False)))
