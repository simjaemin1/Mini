import json,subprocess
from pathlib import Path
from datetime import datetime,timezone
repo=Path('/workspace/Mini');root=Path('/tmp/t1411');out=repo/'계측/T1411_2026-11-21/infra-recovery-1130'
assert json.loads(subprocess.check_output(['node','-p','JSON.stringify({node:process.versions.node,abi:process.versions.modules})'],text=True))=={'node':'22.23.0','abi':'127'}
for p in Path('/proc').glob('[0-9]*/cmdline'):
 try:a=p.read_bytes().split(b'\0')
 except OSError:continue
 assert not any(x.startswith(b'/tmp/t1411/') and x.endswith((b'/server/zone.js',b'/scripts/t1308-long-run.js',b'/t1411-run.py')) for x in a),p
 assert not any(x.endswith((b'scripts/t1411-campaign.py',b'scripts/t1411-watch.py',b'scripts/t1411-finish.py',b'scripts/t1411-reattach.py')) for x in a),p
# Verify localhost binding before a campaign can count a pre-native denial as a world outcome.
subprocess.run(['node','-e',"const s=require('net').createServer();s.on('error',e=>{console.error(e.code);process.exit(2)});s.listen(0,'127.0.0.1',()=>s.close());"],check=True)
commands=[('campaign',['python3',str(repo/'scripts/t1411-campaign.py'),'--root',str(root),'--repo',str(repo),'--resume']),('backup',['python3',str(repo/'scripts/t1411-watch.py'),'--runs',str(root/'worlds'),'--out','/workspace/scratch/t1411']),('finisher',['python3',str(repo/'scripts/t1411-finish.py'),'--root',str(root),'--repo',str(repo),'--wait'])]
records=[]
for role,command in commands:
 log=root/(role+'-recovered-11-host.log')
 with log.open('ab') as f:p=subprocess.Popen(command,cwd=repo,stdin=subprocess.DEVNULL,stdout=f,stderr=subprocess.STDOUT,start_new_session=True,close_fds=True)
 records.append(dict(role=role,pid=p.pid,command=command,log=str(log)))
result=dict(kind='detached-infrastructure-resume',observedAt=datetime.now(timezone.utc).isoformat(),newSession=True,stdin='DEVNULL',tasks=records)
(out/'startup.json').write_text(json.dumps(result,indent=1)+'\n')
print(json.dumps(result))
