import hashlib,json,subprocess
from pathlib import Path
from datetime import datetime,timezone
root=Path('/tmp/t1411');repo=Path('/workspace/Mini');m=json.loads((root/'candidate-manifest.json').read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for name,digest in m['featureSource'].items():assert sha(root/'fast'/name)==sha(repo/name)==digest,name
for name,digest in m['methods'].items():assert sha(root/m['methodsVersion']/name)==digest,name
keys=['VILLAGE_NPC_CAP','VILLAGE_DAY_MS','T1302_TERR_BODY','T1358_STAKE_REQUOTE','T1411_TERR_FAST','T1411_ROOT']
found=[]
for p in Path('/proc').glob('[0-9]*/cmdline'):
 try:a=p.read_bytes().decode().strip('\0').split('\0')
 except (OSError,UnicodeError):continue
 if not a or not (a[0]=='node' or a[0].endswith('/node')):continue
 kind='zone' if a[-1]=='/tmp/t1411/fast/server/zone.js' else 'runner' if len(a)>1 and a[1]=='/tmp/t1411/fast/scripts/t1308-long-run.js' else None
 if not kind:continue
 env=dict(x.split('=',1) for x in (p.parent/'environ').read_bytes().decode().split('\0') if '=' in x)
 selected={k:env.get(k) for k in keys}
 assert selected['VILLAGE_DAY_MS']=='1440000'
 assert selected['VILLAGE_NPC_CAP']==('Infinity' if kind=='runner' else None)
 assert selected['T1411_ROOT']=='/tmp/t1411/fast'
 if kind=='runner':assert a[2:4]==['730','1020']
 found.append(dict(pid=int(p.parent.name),kind=kind,environment=selected))
assert len(found)==4 and sum(x['kind']=='zone' for x in found)==2,found
for kind in ['runner','zone']:
 pair=[r for r in found if r['kind']==kind]
 assert sorted(r['environment']['T1411_TERR_FAST'] or '' for r in pair)==['','1']
 for r in pair:
  on=r['environment']['T1411_TERR_FAST']=='1'
  assert r['environment']['T1302_TERR_BODY']==('1' if on else None)
  assert r['environment']['T1358_STAKE_REQUOTE']==('1' if on else None)
v=json.loads(subprocess.check_output(['node','-e',"const D=require('better-sqlite3');const d=new D(':memory:');d.close();process.stdout.write(JSON.stringify({node:process.versions.node,abi:+process.versions.modules}));"],cwd=repo,text=True))
assert v=={'node':'22.23.0','abi':127}
result=dict(observedAt=datetime.now(timezone.utc).isoformat(),physicalWorlds=2,**v,processes=found,verifiedFrozenMethods=m['methods'],verifiedProductSource=m['featureSource'],note='Whitelisted fields only; absent zone cap is existing Infinity default at frozen villages.js:216. Body/day/method unchanged.')
(repo/'계측/T1411_2026-11-21/infra-recovery-1129/launch-verification.json').write_text(json.dumps(result,indent=1)+'\n')
print(json.dumps(dict(physicalWorlds=2,node=v['node'],abi=v['abi'],pids=[r['pid'] for r in found])))
