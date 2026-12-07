const fs=require('fs'),zlib=require('zlib');
const L=f=>JSON.parse(f.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(f)):fs.readFileSync(f));
function one(tag,files,lo,hi){ const days=new Map(); let snaps=[]; let names=null;
  for(const f of files){const o=L(f); names=o.names||names; o.days.forEach(r=>days.set(r[0],r)); snaps=snaps.concat(o.snaps||[]);}
  const R=[...days.values()].filter(r=>r[0]>=lo&&r[0]<=hi).sort((a,b)=>a[0]-b[0]);
  const sum=i=>R.reduce((n,r)=>n+(r[i]||0),0), avg=i=>{const v=R.map(r=>r[i]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const bz=sum(7), st=sum(15); const first=(R.find(r=>(r[9]||0)>0)||[])[0];
  const sEnd=snaps.filter(q=>q[0]<=hi).sort((a,b)=>b[0]-a[0])[0], sLo=snaps.filter(q=>q[0]<=lo-1).sort((a,b)=>b[0]-a[0])[0];
  let vil=0,vilStock=0,n=0; const who=[];
  if(sEnd){ for(const k in sEnd[1]){ n++; const a=sEnd[1][k], b=sLo?sLo[1][k]:null; const d=(a[6]||0)-((b&&b[6])||0); if(d>0){vil++; who.push(names?names[k]:k);} } }
  const tinV=avg(23), miners=avg(4);
  console.log(`| ${tag} | ${lo}–${hi} | ${bz.toFixed(1)} | ${st.toFixed(1)} | ${(100*bz/(bz+st)).toFixed(1)} % | ${vil}/${n} | ${first??'없음'} | ${tinV==null?'-':tinV.toFixed(1)} | ${who.join(' · ')} |`);
}
const T='/home/user/Mini/계측';
console.log('| 판 | 날 | 청동 부음 | 석검 만듦 | 청동 몫(만든 검) | 부은 마을 | 처음 부은 날 | 주석 캐는 마을(날 평균) | 부은 마을 |\n|---|---|---|---|---|---|---|---|---|');
one('1020 부팅 끔',[`${T}/T1757_2026-12-06/off400.obs.json.gz`],1,400);
one('1020 부팅 켬',[`${T}/T1757_2026-12-06/on400.obs.json.gz`],1,400);
one('7 부팅 끔',[`${T}/T1767_2026-12-06/off7.obs.json.gz`],1,400);
one('7 부팅 켬',[`${T}/T1767_2026-12-06/on7.obs.json.gz`],1,400);
const O=`${T}/T1779_2026-12-07/obs`;
one('1020 뜬 세계 끔',[`${O}/base-seg-0.t1696obs.gz`,`${O}/base-seg-200.t1696obs.gz`,`${O}/base-seg-400.t1696obs.gz`],401,600);
one('1020 뜬 세계 켬',[`${O}/base-seg-0.t1696obs.gz`,`${O}/base-seg-200.t1696obs.gz`,`${O}/on-seg-400.t1696obs.gz`],401,600);
