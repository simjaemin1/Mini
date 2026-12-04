import pathlib,json,datetime,os,time,traceback
r=pathlib.Path('/workspace/scratch/t1531-four-year');last={};reached=set();priorArm=None
while True:
 try:
  arm='on' if (r/'on/process.json').exists() else 'off';d=json.loads((r/arm/'process.json').read_text());pid=d['pid'];stat=pathlib.Path(f'/proc/{pid}/stat');alive=stat.exists();cpu=rss=None
  if alive:
   p=stat.read_text().split();cpu=(int(p[13])+int(p[14]))/os.sysconf('SC_CLK_TCK');rss=int(p[23])*os.sysconf('SC_PAGE_SIZE')/1048576
  f=r/arm/'observe/fingerprints.jsonl';rows=f.read_text().splitlines() if f.exists() else [];x=json.loads(rows[-1]) if rows else {};day=x.get('day',-1);errors=[]
  for f in [r/'cas.error',r/arm/'observe/invalid.json']:
   if f.exists():errors.append({'path':str(f),'content':f.read_text()[:3000]})
  status=json.loads((r/'status.json').read_text()) if (r/'status.json').exists() else {};errors+=status.get('compressionErrors',[])
  if status.get('rc',0)!=0:errors.append(status.get('exception','controller nonzero'))
  if alive and last.get('pid')==pid and cpu<=last.get('cpuSeconds',-1):errors.append('child CPU did not advance in heartbeat interval')
  row={'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'arm':arm,'pid':pid,'alive':alive,'cpuSeconds':cpu,'rssMiB':rss,'day':day,'ctx':x.get('ctx'),'gameWall':x.get('wallSeconds'),'gameCPU':x.get('cpuSeconds'),'done':(r/'done').exists(),'errors':errors,'freeGiB':os.statvfs('/workspace').f_bavail*os.statvfs('/workspace').f_frsize/1073741824}
  (r/'heartbeat.jsonl').open('a').write(json.dumps(row)+'\n');(r/'heartbeat-latest.json').write_text(json.dumps(row)+'\n')
  events=[]
  if arm!=priorArm:events.append('arm:'+arm);priorArm=arm
  for mark in [873,900,1000,1246,1460]:
   if day>=mark and (arm,mark) not in reached:reached.add((arm,mark));events.append('passed:'+str(mark))
  if errors:events.append('ERROR')
  if row['done']:events.append('DONE')
  if events:(r/'heartbeat-events.jsonl').open('a').write(json.dumps({'events':events,**row})+'\n')
  last=row
  if row['done']:break
 except BaseException:(r/'heartbeat-error.jsonl').open('a').write(json.dumps({'utc':str(datetime.datetime.now()),'error':traceback.format_exc()})+'\n')
 time.sleep(600)
