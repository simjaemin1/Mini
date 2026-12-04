#!/usr/bin/env python3
# Kernel exit notification, not polling a long simulation. Sequential local arms only.
import os,sys,selectors,subprocess,json,re,time,hashlib,signal
from pathlib import Path
out=Path(__file__).resolve().parent;root=out.parents[1]
env=os.environ.copy();env['PATH']='/workspace/scratch/node-v22.23.4-linux-x64/bin:'+env['PATH']
# The launch shell was reaped by execution-host group cleanup; the setsid supervisor survives.
# Wait directly for its kernel exit notification, preserving the original running simulation.
outer=int((out/'400-supervisor.pid').read_text())
try:
 fd=os.pidfd_open(outer);sel=selectors.DefaultSelector();sel.register(fd,selectors.EVENT_READ);sel.select();sel.close();os.close(fd)
except ProcessLookupError:pass
try:
 # Recover the missing outer-shell bookkeeping without restarting or editing the frozen run.
 sid=int((out/'400-supervisor.sid').read_text());pgid=int((out/'400-timeout.pgid').read_text())
 def owned400():
  records=subprocess.check_output(['ps','-eo','pid,pgid,sid,stat,args'],text=True).splitlines()[1:]
  return [r for r in records if len(r.split(None,4))>=4 and r.split(None,4)[1:3]==[str(pgid),str(sid)]]
 children=owned400()
 if any('Z' not in r.split(None,4)[3] for r in children):
  try:os.killpg(pgid,signal.SIGTERM)
  except ProcessLookupError:pass
  time.sleep(1)
  if any('Z' not in r.split(None,4)[3] for r in owned400()):
   try:os.killpg(pgid,signal.SIGKILL)
   except ProcessLookupError:pass
 before={}
 for line in (out/'400-start.txt').read_text().splitlines():
  m=re.match(r'^([0-9a-f]{64})  (server/.*)$',line)
  if m:before[m[2]]=m[1]
 after={n:hashlib.sha256((root/n).read_bytes()).hexdigest() for n in before}
 result={'sourceSHA256Unchanged':before==after,'sources':after,'childrenBeforeCleanup':children,'childrenAfterCleanup':owned400(),'outerShellLost':True,'simulationRestarted':False,'monitor':'kernel pidfd on original setsid supervisor','endUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
 (out/'400-monitor-verification.json').write_text(json.dumps(result,indent=2)+'\n')
 assert result['sourceSHA256Unchanged'],'400 source changed'
 assert not any('Z' not in r.split(None,4)[3] for r in result['childrenAfterCleanup']),'400 live children remain'
 (out/'400.verified').write_text('verified by independent monitor; outer launch shell reaped, simulation never restarted\n')
 assert (out/'400.exit').read_text().strip()=='0','400 strict proposal comparison failed; STOP without any later arm'
 def folder(label):
  text=(out/(label+'.log')).read_text();m=re.search(r'판 (/tmp/sbc-[^\s]+)',text);assert m,label+' output directory absent';return m[1]
 index=[{'seed':1020,'days':400,'dir':folder('baseline400'),'popFile':str(out/'400-pop.json')}]
 (out/'run-index.json').write_text(json.dumps(index,indent=2)+'\n')
 def audit():
  with (out/'proposal-audit.log').open('w') as f:r=subprocess.run(['node',str(out/'propose-and-audit.js')],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
  assert r.returncode==0,'offline non-pop/three-way audit failed; STOP'
 audit()
 for seed in [7,42]:
  label='seed'+str(seed)
  cmd=['python3',str(out/'run-one.py'),label,'1790','--','node','scripts/server-baseline-check.js','--make',str(out/('observed-'+label+'-60.json')),'--vclock','--days','60','--seeds',str(seed),'--par','1']
  r=subprocess.run(cmd,cwd=root,env=env);assert r.returncode==0,label+' failed; STOP'
  index.append({'seed':seed,'days':60,'dir':folder(label),'popFile':str(out/(label+'-pop.json'))})
  (out/'run-index.json').write_text(json.dumps(index,indent=2)+'\n');audit()
 # Collect all three unchanged serial repeats, including a failed timing verdict.
 for n in [1,2,3]:
  label='slicer'+str(n)
  r=subprocess.run(['python3',str(out/'run-one.py'),label,'1790','--','node','scripts/test-tick-slicer.js'],cwd=root,env=env)
  assert r.returncode in [0,1],label+' infrastructure failure'
  d=json.loads((out/(label+'.done')).read_text());assert d['sourcesUnchanged'],label+' product changed'
 (out/'continuation.done').write_text(json.dumps({'finishedUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'status':'complete through slicer3'},indent=2)+'\n')
except BaseException as e:
 (out/'continuation.stopped').write_text(type(e).__name__+': '+str(e)+'\n');raise
