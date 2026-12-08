const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const load=A=>{const D='/tmp/t1870/ck'+A;const rows=[];let names=null;for(const fn of fs.readdirSync(D).filter(x=>x.startsWith('obs.json.'))){try{const j=JSON.parse(fs.readFileSync(D+'/'+fn));if(j.rows)rows.push(...j.rows);names=names||j.names;}catch(e){}}return {rows,names};};
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:null;};
const O={off:load('off'),on:load('on')};
let out='| 날 | 재봉사 끔 → 켬 | 사람 끔 → 켬 | 굶어 죽음(1,130 뒤 누계) 끔 · 켬 | 옷 덮임(마을 평균) 끔 → 켬 | 곳간 식량 날치 가운데 끔 → 켬 |\n|---|---|---|---|---|---|\n';
const days=[...new Set(O.off.rows.map(r=>r[0]))].sort((a,b)=>a-b);const d0=days[0];
const at=(o,d)=>o.rows.filter(r=>r[0]===d);const base={};for(const A in O){base[A]=at(O[A],d0).reduce((s,r)=>s+r[5],0);}
for(const d of days.filter(d=>d===d0||d%10===0||d===days[days.length-1])){const c=[];for(const A of ['off','on']){const R=at(O[A],d);if(!R.length){c.push(null);continue;}c.push({tl:R.reduce((s,r)=>s+r[3][0],0),pop:R.reduce((s,r)=>s+r[2],0),fd:R.reduce((s,r)=>s+r[5],0)-base[A],cov:R.filter(r=>r[2]>0&&r[6]!=null).reduce((s,r,_,a)=>s+r[6]/a.length,0),fe:med(R.filter(r=>r[2]>0).map(r=>r[4]))});}
 const [a,b]=c;if(!a||!b)continue;out+=`| ${d} | ${a.tl} → ${b.tl} | ${f(a.pop)} → ${f(b.pop)} | ${a.fd} · ${b.fd} | ${f(a.cov,3)} → ${f(b.cov,3)} | ${f(a.fe,1)} → ${f(b.fe,1)} |\n`;}
console.log(out);fs.writeFileSync('/tmp/t1870/anck.md',out);
