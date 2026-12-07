// T1841 되돌려진 원정 갈래(T1831 바탕 판 ⓐ · ⓐ′ CL 기록 · 해 1 ~ 5) — node an41.js (경로는 /tmp/t1831/y)
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
for(const f of ['k1020base','k7base']){const CL=require('/tmp/t1831/y/'+f+'.jsonl.cl.json').filter(r=>r.length>19);
 const g=(res)=>{const a=res?CL.filter(r=>r[3]===res):CL.filter(r=>r[3]!=='clothes');
  const home=a.filter(r=>r[19]===1),rr=a.filter(r=>r[19]===2),ok=a.filter(r=>!r[19]);
  const st=x=>({n:x.length,settled:x.filter(r=>r[8]!=null).length,bought:x.filter(r=>r[11]>0).length,qty:Math.round(x.reduce((s,r)=>s+(r[11]||0),0)),ret:Math.round(x.reduce((s,r)=>s+(r[9]||0),0)),retDec:Math.round(x.reduce((s,r)=>s+(r[5]-r[6]),0)),out:Math.round(x.reduce((s,r)=>s+(r[8]||0),0))});
  return {all:a.length,home:st(home),reroute:st(rr),ok:st(ok)};};
 console.log(f,'옷',JSON.stringify(g('clothes')));console.log(f,'그 밖',JSON.stringify(g(null)));}
