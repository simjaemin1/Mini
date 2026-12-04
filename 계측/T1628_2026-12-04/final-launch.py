import os,subprocess
from pathlib import Path
p=Path(__file__).resolve().parent
E=os.environ.copy();E.update(T1621_POP_OUT=str(p/'400-pop.json'),NODE_OPTIONS='--require '+str(p/'pop-hook.js'))
with (p/'400-launch.log').open('w') as f:
 s=subprocess.Popen(['python3',str(p/'run-one.py'),'400','3600','--','node','scripts/server-baseline-check.js','계측/T1621_2026-12-04/PROPOSED-pop-current.json','--vclock','--plan','1020:400'],env=E,stdout=f,stderr=subprocess.STDOUT,start_new_session=True)
(p/'400-launch.pid').write_text(str(s.pid))
print(s.pid)
