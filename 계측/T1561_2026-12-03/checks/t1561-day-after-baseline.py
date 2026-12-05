import os,select,subprocess,pathlib,json,time
root=pathlib.Path('/workspace/Mini-T1531');out=root/'계측/T1561_2026-12-03';pid=7219
try:
 fd=os.pidfd_open(pid);select.select([fd],[],[]);os.close(fd)
except ProcessLookupError:pass
result={'startedUtc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'waitedBaselinePid':pid,'ticksPerDay':43200,'dayMs':1440000,'hz':30,'runs':{}}
for arm,flag in [('off','0'),('on','1')]:
 env={**os.environ,'T1561_FORM_WAIT':'0','T1531_HOLD_FAST':flag,'T1561_W44_TICKS':'43200'}
 with open(out/f'w44-day-{arm}.json','w')as stdout,open(out/f'w44-day-{arm}.stderr','w')as stderr:
  start=time.monotonic()
  try:p=subprocess.run(['node','/workspace/scratch/t1561-w44-day.cjs'],cwd=root,env=env,stdout=stdout,stderr=stderr,timeout=1740);rc=p.returncode
  except subprocess.TimeoutExpired:rc=124
 result['runs'][arm]={'rc':rc,'externalSec':time.monotonic()-start}
 if rc:break
if len(result['runs'])==2 and all(x['rc']==0 for x in result['runs'].values()):
 a=json.loads((out/'w44-day-off.json').read_text());b=json.loads((out/'w44-day-on.json').read_text());result.update(fingerprintSame=a['fingerprint']==b['fingerprint'],off=a,on=b)
(out/'w44-day-summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(result,ensure_ascii=False))
