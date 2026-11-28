#!/usr/bin/env python3
"""Toy filesystem/parent controls only. Never import a product or launch a zone."""
import hashlib, json, os, subprocess, tempfile
from pathlib import Path

out=Path(__file__).resolve().parent
fixtures=Path('/tmp/t1411/checkpoint-proof/fixtures')
fixtures.mkdir(parents=True,exist_ok=True)
environment=dict(os.environ)
environment.pop('NODE_OPTIONS',None)
result={}
source="""const fs=require('fs'),path=require('path');
const a=process.argv.slice(2),dir=a[a.indexOf('--resume')+1],pfile=path.join(dir,'progress.json');
const p=JSON.parse(fs.readFileSync(pfile,'utf8'));p.ck=Number(a[a.indexOf('--fixture-next')+1]);
p.segs.push({from:p.ck-2,to:p.ck,code:0});
const ck=path.join(dir,'ck');fs.mkdirSync(ck,{recursive:true});fs.writeFileSync(path.join(ck,'day'),String(p.ck));
for(const f of ['w.db','state.json',`stop-${p.ck}.json`,`phase-${p.ck}.json`,`keep-${p.ck}.json`])fs.writeFileSync(path.join(ck,f),'fixture only');
fs.writeFileSync(pfile+'.tmp',JSON.stringify(p));fs.renameSync(pfile+'.tmp',pfile);
fs.writeFileSync(path.join(dir,'would-spawn-next-child'),'fixture reached next statement');
"""
with tempfile.TemporaryDirectory(prefix='pause-',dir=fixtures) as td:
    base=Path(td)
    for name,next_day,days,fixture in [('normal-checkpoint',680,730,True),
            ('not-at-goal',678,730,True),('wrong-final-target',680,680,True),
            ('fake-real-case',680,730,False)]:
        case=base/name;tree=case/'source';run=case/'run'
        (tree/'scripts').mkdir(parents=True);run.mkdir()
        driver=tree/'scripts/t1308-long-run.js';driver.write_text(source)
        marker=dict(kind='checkpoint-frequency-proof',stopCheckpoint=680,arm='ON',
            directory=str(run),sourceRoot=str(tree),runnerSha256=hashlib.sha256(driver.read_bytes()).hexdigest(),fixtureOnly=fixture)
        (run/'proof-case.json').write_text(json.dumps(marker))
        p=dict(days=days,every=2,seed=1020,tag='ON',done=False,dir=str(run),ck=next_day-2,segs=[],
            env=dict(VILLAGE_NPC_CAP='Infinity',VILLAGE_DAY_MS='1440000',T745_VCLOCK='1',T1244_BODY_MS='10000',T1411_TERR_FAST='1'))
        (run/'progress.json').write_text(json.dumps(p))
        command=['node','-r',str(out/'pause-after-checkpoint.cjs'),str(driver),'--resume',str(run),
            '--t1411-proof-stop','680','--fixture-next',str(next_day)]
        proc=subprocess.run(command,capture_output=True,text=True,env=environment)
        pause=run/'diagnostic-pause.json'
        after=(run/'would-spawn-next-child').exists()
        if name=='normal-checkpoint':
            assert proc.returncode==0 and pause.exists() and not after,proc.stderr
            record=json.loads(pause.read_text())
            assert not record['fullTargetCompleted'] and not record['equivalenceProven']
        elif name=='not-at-goal':
            assert proc.returncode==0 and not pause.exists() and after,proc.stderr
        else:
            assert proc.returncode!=0 and not pause.exists() and not after
        result[name]=dict(exit=proc.returncode,pauseRecorded=pause.exists(),nextStatementReached=after)
(out/'parent-pause-controls.json').write_text(json.dumps(dict(
    scope='Toy parent/filesystem controls only, not checkpoint equivalence or product harness/baits.',
    worldsLaunched=0,sourceSha256=hashlib.sha256((out/'pause-after-checkpoint.cjs').read_bytes()).hexdigest(),
    results=result),ensure_ascii=False,indent=1)+'\n')
print(json.dumps(result))
