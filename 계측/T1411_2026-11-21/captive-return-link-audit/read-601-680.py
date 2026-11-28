#!/usr/bin/env python3
"""Freeze only the already closed ON-1020 suffix, keeping strict resident RED."""
import gzip,hashlib,json,sys
from pathlib import Path

here=Path(__file__).resolve().parent
repo=here.parents[2]
sys.path.insert(0,str(repo/'scripts'))
from t1411_resident_audit import resident_link_audit

source=Path('/tmp/t1411/worlds/ON-1020')
out=here.parent/'resident-links-601-680'
out.mkdir(exist_ok=True)
sha=lambda data:hashlib.sha256(data).hexdigest()
read=lambda p:json.loads(p.read_text())
progress_bytes=(source/'progress.json').read_bytes()
progress=json.loads(progress_bytes)
assert progress['ck']>=680 and int((source/'ck/day').read_text())>=680
assert progress['days']==730 and progress['every']==10
rows=[];details=[];segments=[];inputs={}
for start in range(600,680,10):
    matches=[s for s in progress['segs'] if s['from']==start]
    assert len(matches)==1
    segment=matches[0]
    assert segment['to']==start+10 and segment['code']==0
    zone=read(source/f'seg-{start}.json.zone-exit.json')
    meta=read(source/f'seg-{start}.json.t1274-meta.json')
    assert zone['code']==meta['exitEventCode']==meta['clock']['errs']==0
    assert meta['requestedDays']=='730' and meta['clock']['fired']>0
    segments.append(dict(segment=segment,zoneExit=zone,clockMeta=meta))
    p=source/f'seg-{start}.json.t1302-days.jsonl'
    data=p.read_bytes();assert data.endswith(b'\n')
    rr=[json.loads(line) for line in data.splitlines()]
    assert [r['day'] for r in rr]==list(range(start+1,start+11))
    target=out/(p.name+'.gz')
    if target.exists():assert gzip.decompress(target.read_bytes())==data
    else:target.write_bytes(gzip.compress(data,compresslevel=5,mtime=0))
    assert gzip.decompress(target.read_bytes())==data
    inputs[p.name]=dict(source=str(p),sourceSha256=sha(data),gzipSha256=sha(target.read_bytes()))
    for r in rr:
        missing=[{k:v[k] for k in ['name','population','bodies','missingPeople']}
                 for v in r['villages'] if v['missingPeople']]
        rows.append(dict(day=r['day'],pop=r['population'],bodies=r['bodies'],
            missingResidents=sum(len(v['missingPeople']) for v in missing)))
        if missing:details.append(dict(day=r['day'],villages=missing))
    assert sha(p.read_bytes())==inputs[p.name]['sourceSha256']
assert [r['day'] for r in rows]==list(range(601,681))
audit=resident_link_audit(rows,enforce=True,report_gaps=True,details=details)
assert audit['passed'] is False and audit['status']=='RED'
try:resident_link_audit(rows,enforce=True,report_gaps=False,details=details)
except AssertionError:strict_rejected=True
else:raise AssertionError('Strict resident audit accepted real gaps')
prefix=read(here.parent/'pair-1020-600/resident-link-audit.json')
summary=dict(kind='closed-existing-world-resident-link-suffix',case='ON-1020',
    sourceDays=[601,680],observedDays=len(rows),actualTarget=730,independentWorld=False,
    fullTargetCompletionClaim=False,worldsLaunched=0,productChanges=0,
    strictResidentAuditRejected=strict_rejected,audit=audit,
    prior600AffectedDays=prefix['affectedDays'],
    combinedKnownAffectedDays=prefix['affectedDays']+audit['affectedDays'],
    combinedKnownMaximumMissing=max(prefix['maxMissingResidents'],audit['maxMissingResidents']),
    sourceProgressSha256=sha(progress_bytes),inputs=inputs,
    limits='Closed resident-link observations only, not a complete680-day archive, a new trial, a full stored-state fingerprint, a cause attribution, a fix, or a730-day result. In-flight days681+ excluded.')
(out/'audit.json').write_text(json.dumps(summary,ensure_ascii=False,indent=1)+'\n')
(out/'normal-segments.json').write_text(json.dumps(segments,ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(closedDays=len(rows),additionalAffectedDays=len(audit['affectedDays']),
    maxMissing=audit['maxMissingResidents'],strictRejected=True,worldsLaunched=0)))
