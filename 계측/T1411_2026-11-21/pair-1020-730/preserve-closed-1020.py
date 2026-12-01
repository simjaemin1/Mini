import csv,gzip,hashlib,importlib.util,json,shutil
from pathlib import Path
repo=Path('/workspace/Mini');root=Path('/tmp/t1411');out=repo/'계측/T1411_2026-11-21/pair-1020-730'
read=lambda p:json.loads(p.read_text());sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
spec=importlib.util.spec_from_file_location('terminal',repo/'계측/T1411_2026-11-21/capture-terminal-files.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
records={};raw=[]
for name in ['ON-1020','OFF-1020']:
 src=root/'worlds'/name;p=read(src/'progress.json');e=read(root/'worlds'/(name+'.exit.json'))
 assert p['done'] and p['ck']==730 and e['exit']==0
 # Own-process fd scan: no active native/wrapper may hold the exited world's files.
 for proc in Path('/proc').glob('[0-9]*'):
  try:args=(proc/'cmdline').read_bytes().split(b'\0')
  except OSError:continue
  if not any(x.startswith(b'/tmp/t1411/') and x.endswith((b'/server/zone.js',b'/scripts/t1308-long-run.js',b'/t1411-run.py')) for x in args):continue
  for fd in (proc/'fd').glob('*'):
   try:target=fd.resolve()
   except OSError:continue
   assert not target.is_relative_to(src),(proc.name,str(target))
 records[name]=dict(**mod.capture(src,Path('/workspace/scratch/t1411/terminal-files')/name,required=['progress.json','w.db']),actualWrapperExit=e,progressDone=True,progressDay=730)
 dst=out/name;dst.mkdir(exist_ok=True)
 for f in [src/'progress.json',root/'worlds'/(name+'.exit.json'),root/'worlds'/(name+'.launch.json')]:shutil.copyfile(f,out/(name+'.'+f.name) if f.parent==src else out/f.name)
 for start in [700,710,720]:
  assert read(src/f'seg-{start}.json.zone-exit.json')['code']==0
  for f in sorted(src.glob(f'seg-{start}.*')):
   if not f.is_file() or not f.name.endswith(('.json','.jsonl','.log')):continue
   dest=dst/(f.name+'.gz')
   with f.open('rb') as a,dest.open('wb') as b,gzip.GzipFile(filename='',mode='wb',fileobj=b,mtime=0,compresslevel=5) as g:shutil.copyfileobj(a,g)
   with gzip.open(dest,'rb') as g:assert hashlib.sha256(g.read()).hexdigest()==sha(f)
   raw.append(dict(file=str(dest.relative_to(out)),sha256=sha(f),compressedSha256=sha(dest),bytes=f.stat().st_size))
prior=list(csv.DictReader((out.with_name('pair-1020-700')/'daily.csv').open()));now=list(csv.DictReader((out/'daily.csv').open()));prefix=[r for r in now if int(r['day'])<=700]
assert len(prior)==len(prefix)==1400
assert all(all(r[k]==s[k] for k in r) for r,s in zip(prior,prefix))
(out/'terminal-files.json').write_text(json.dumps(dict(kind='two-actually-exited-world-files',cases=records,worldsLaunched=0),ensure_ascii=False,indent=1)+'\n')
(out/'raw-manifest.json').write_text(json.dumps(dict(newRange=[701,730],priorRange='../pair-1020-700',files=raw,priorDailyRowsUnchanged=1400),ensure_ascii=False,indent=1)+'\n')
print(json.dumps(dict(terminalCases=2,newRawFiles=len(raw),priorDailyRowsUnchanged=1400)))
