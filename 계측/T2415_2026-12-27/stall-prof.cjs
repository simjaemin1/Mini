// T2415 — 존 멎음 자: zone.js 에만 걸려 뜬 뒤 600 ~ 760초의 CPU 를 재어 /tmp/zone.cpuprofile 에 적는다(NODE_OPTIONS='-r <이 파일>' CAP=14 bash run.sh …)
if (/zone\.js$/.test(process.argv[1]||'')) {
  const ins=require('inspector'),fs=require('fs');const s=new ins.Session();s.connect();
  setTimeout(()=>{s.post('Profiler.enable');s.post('Profiler.setSamplingInterval',{interval:2000});s.post('Profiler.start');},600e3).unref();
  setTimeout(()=>s.post('Profiler.stop',(e,r)=>{fs.writeFileSync('/tmp/zone.cpuprofile',JSON.stringify(r.profile));}),760e3).unref();
}
