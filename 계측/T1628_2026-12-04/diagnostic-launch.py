import os,subprocess
from pathlib import Path
p=Path(__file__).resolve().parent
E=os.environ.copy();E.update(T1628_TRACE=str(p/'diagnostic-trace.json'),NODE_OPTIONS='--require '+str(p/'trace-hook.js'))
with (p/'diagnostic-launch.log').open('w') as f:
 s=subprocess.Popen(['python3',str(p/'run-one.py'),'diagnostic389','1790','--','node','scripts/server-baseline-check.js','계측/T1621_2026-12-04/PROPOSED-pop-current.json','--vclock','--plan','1020:389'],env=E,stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
(p/'diagnostic-launch.pid').write_text(str(s.pid))
print(s.pid)
