// T2216 obs216 서른 날 묶음: 걸음 시간(날 가운데의 가운데 · 가장 긴) · 거리 · T566 포장 벤 나무 누계
const fs=require('fs');
for (const f of process.argv.slice(2)) {
  const L=fs.readFileSync(f,'utf8').trim().split('\n').map(s=>{try{return JSON.parse(s)}catch(e){return null}}).filter(r=>r&&r.day!=null);
  const d=L.filter(r=>r.trips>0);
  const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length?a[a.length>>1]:null};
  const trips=d.reduce((s,r)=>s+r.trips,0);
  const wmed=d.reduce((s,r)=>s+r.trips*r.tripMin.med,0)/Math.max(1,trips);
  const pc=L.reduce((s,r)=>s+(r.d566?r.d566.pavedCut:0),0), pv=L.reduce((s,r)=>s+(r.d566?r.d566.paved:0),0);
  console.log(JSON.stringify({f,days:L.length,lastDay:L[L.length-1].day,trips,
    tripMedOfDayMed:+med(d.map(r=>r.tripMin.med)).toFixed(1), tripWMed:+wmed.toFixed(1),
    tripP90max:+Math.max(...d.map(r=>r.tripMin.p90)).toFixed(1), tripMax:+Math.max(...d.map(r=>r.tripMin.max)).toFixed(1),
    distMedOfMed:med(d.map(r=>r.distM.med)), distMax:Math.max(...d.map(r=>r.distM.max)), paved:pv, pavedCut:pc}));
}
