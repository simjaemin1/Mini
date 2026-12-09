#!/usr/bin/env python3
# One frozen, isolated process group with preconditions, timeout, exit and source evidence.
import sys,os,subprocess,json,time,hashlib,signal
from pathlib import Path
root=Path(os.environ['T1911_ROOT']).resolve();out=Path(__file__).resolve().parent
label,limit,*cmd=sys.argv[1:];assert cmd.pop(0)=='--'
assert not (out/(label+'.started')).exists(), 'one invocation per unique label'
def active():
 rows=subprocess.check_output(['ps','-eo','pid,ppid,pgid,sid,comm,args'],text=True).splitlines()[1:]
 return [r for r in rows if len(r.split(None,5))==6 and r.split(None,5)[4]=='node' and any(s in r.split(None,5)[5] for s in ['server/zone.js','server/central.js','server-baseline-check.js','test-tick-slicer.js','t1308-long-run.js'])]
products=['server/villages.js','server/zone.js','server/bandits.js','server/war-snapshot-host.js','server/village-site-rows.js','server/zone-local-db.js','sim/economy-sim.js','sim/economy-sim-v2.js','sim/war-core.js']
def sources():return {n:(hashlib.sha256((root/n).read_bytes()).hexdigest() if (root/n).exists() else None) for n in products}
pre=active()
if label=='sbc400':assert not pre,pre
else:assert sum('server/zone.js' in r for r in pre)<2,pre
env=os.environ.copy();env['PATH']='/workspace/scratch/node-v22.23.4-linux-x64/bin:'+env['PATH']
start=time.time();frozen={'label':label,'command':cmd,'timeoutSec':int(limit),'startUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'sourceRoot':str(root),'head':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'observerSHA256':hashlib.sha256((out/'clear-observe.js').read_bytes()).hexdigest(),'sources':sources(),'activeLocalSimulationBefore':pre,'node':subprocess.check_output(['node','--version'],env=env,text=True).strip()}
(out/(label+'.started')).write_text(json.dumps(frozen,indent=2)+'\n')
with (out/(label+'.log')).open('w') as log:
 p=subprocess.Popen(['timeout','-k','5',limit]+cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
 (out/(label+'.pid')).write_text(str(p.pid)+'\n');rc=p.wait()
 # Only this task's exact group/session, including descendants of a completed timeout.
 def owned():
  rows=subprocess.check_output(['ps','-eo','pid,pgid,sid,stat,args'],text=True).splitlines()[1:]
  return [r for r in rows if len(r.split(None,4))>=4 and r.split(None,4)[1:3]==[str(p.pid),str(p.pid)]]
 children=owned()
 if any('Z' not in r.split(None,4)[3] for r in children):
  try:os.killpg(p.pid,signal.SIGTERM)
  except ProcessLookupError:pass
  time.sleep(1)
  if any('Z' not in r.split(None,4)[3] for r in owned()):
   try:os.killpg(p.pid,signal.SIGKILL)
   except ProcessLookupError:pass
 final={'rc':rc,'elapsedSec':round(time.time()-start,3),'endUTC':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'sourcesUnchanged':sources()==frozen['sources'],'sources':sources(),'childrenBeforeCleanup':children,'childrenAfterCleanup':owned()}
 (out/(label+'.exit')).write_text(str(rc)+'\n');(out/(label+'.done')).write_text(json.dumps(final,indent=2)+'\n')
 sys.exit(rc if rc>=0 else 128-rc)
