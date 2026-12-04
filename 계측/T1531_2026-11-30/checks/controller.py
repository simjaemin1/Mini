import os,json,time,subprocess,tarfile,hashlib,shutil,threading,traceback
from pathlib import Path
out=Path(os.environ['T1531_OUT']);out.mkdir(parents=True,exist_ok=True)
root=os.environ['T1531_RUNTIME'];driver=Path(__file__).with_name('run-arm.cjs')
status={'controller':os.getpid(),'started':time.time(),'runtime':root,'arms':[]};error=[];stop=threading.Event()
def digest(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  while b:=f.read(1<<20):h.update(b)
 return h.hexdigest()
def compress():
 try:
  while not stop.is_set():
   for ready in list(out.glob('*/observe/pending/*/ready')):
    folder=ready.parent;archive=folder.parents[1]/'archives'/(folder.name+'.tar.gz');archive.parent.mkdir(exist_ok=True)
    with tarfile.open(str(archive)+'.tmp','w:gz',compresslevel=1) as t:
     for file in sorted(folder.iterdir()):t.add(file,arcname=file.name)
    os.replace(str(archive)+'.tmp',archive)
    m=json.loads((folder/'manifest.json').read_text());verified={}
    with tarfile.open(archive,'r:gz') as t:
     for name,want in m['copies'].items():
      h=hashlib.sha256();f=t.extractfile(name)
      while b:=f.read(1<<20):h.update(b)
      assert h.hexdigest()==want,(archive,name);verified[name]=want
    archive.with_suffix(archive.suffix+'.verified.json').write_text(json.dumps({'archive':str(archive),'sha256':digest(archive),'members':verified,'manifest':m})+'\n')
    shutil.rmtree(folder)
   stop.wait(0.5)
 except BaseException:error.append(traceback.format_exc())
th=threading.Thread(target=compress,daemon=True);th.start();rc=1;p=None
try:
 for arm in ['off','on']:
  armout=out/arm;armout.mkdir(exist_ok=True);env=dict(os.environ,T1531_ARM=arm,T1531_ARM_OUT=str(armout))
  if arm=='on':env['T1531_BASELINE']=str(out/'off/observe/fingerprints.jsonl')
  with open(armout/'driver.log','ab',buffering=0) as log:
   p=subprocess.Popen(['node',str(driver)],env=env,cwd=root,stdin=subprocess.DEVNULL,stdout=log,stderr=log)
   while p.poll() is None:
    if error: p.terminate();raise RuntimeError(error[0])
    time.sleep(1)
   code=p.returncode;p=None
  valid=(armout/'observe/complete.json').exists() and not (armout/'observe/invalid.json').exists()
  status['arms'].append({'arm':arm,'rc':code,'valid':valid,'finished':time.time()});(out/'status.json').write_text(json.dumps(status)+'\n')
  if code!=0 or not valid:raise RuntimeError(f'{arm} failed rc={code}, observation valid={valid}')
  # Closed-process three-file evidence: verify lossless members before reclaiming live files.
  files=[armout/('w.db'+x) for x in ['', '-wal', '-shm'] if (armout/('w.db'+x)).exists()]
  before={f.name:digest(f) for f in files};closed=armout/'closed-db.tar.gz'
  with tarfile.open(str(closed)+'.tmp','w:gz',compresslevel=1) as t:
   for f in files:t.add(f,arcname=f.name)
  os.replace(str(closed)+'.tmp',closed)
  with tarfile.open(closed,'r:gz') as t:
   for name,want in before.items():
    h=hashlib.sha256();f=t.extractfile(name)
    while b:=f.read(1<<20):h.update(b)
    assert h.hexdigest()==want,(closed,name)
  assert before=={f.name:digest(f) for f in files},'closed DB changed'
  (armout/'closed-db.verified.json').write_text(json.dumps({'sha256':digest(closed),'members':before})+'\n')
  for f in files:f.unlink()

 while list(out.glob('*/observe/pending/*/ready')):
  if error:raise RuntimeError(error[0])
  time.sleep(1)
 rc=0
except BaseException as e:
 status['exception']=repr(e);status['traceback']=traceback.format_exc()
finally:
 if p and p.poll() is None:
  p.terminate()
  try:p.wait(60)
  except subprocess.TimeoutExpired:status['running_driver_after_term']=p.pid
 stop.set();th.join(60)
 status.update({'rc':rc,'ended':time.time(),'compressionErrors':error});(out/'status.json').write_text(json.dumps(status)+'\n');(out/'rc').write_text(str(rc)+'\n');(out/'done').write_text('done\n')
