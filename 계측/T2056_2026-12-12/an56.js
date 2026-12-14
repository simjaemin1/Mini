// T2035 표 — node an35.js tag:seed ...  (T2032 an.js 꼴)
const fs=require('fs');const D='/tmp/t2056/';
const isTrap=(r)=>{const h=r.hcap!=null?r.hcap:r.housing;return r.N-h>=3&&r.wood<1;};
const f0=(x)=>x==null?'-':Math.round(x).toLocaleString('en-US');
for(const ts of process.argv.slice(2)){const [tag,s]=ts.split(':');
 const rd=(f)=>{try{return JSON.parse(fs.readFileSync(D+f,'utf8'));}catch(e){return null;}};
 const o=rd(`obs-${tag}.s${s}.json`),t=rd(`t04-${tag}.s${s}.json`);let b=null;
 try{const tx=fs.readFileSync(D+tag+'-'+s+'.txt','utf8');const m=tx.match(/판 (\/tmp\/sbc-\w+)/);const sec=(tx.match(/sec=(\d+)/)||[])[1];b={sec,rc:(tx.match(/rc=(\d+)/)||[])[1]};
  try{const j=JSON.parse(fs.readFileSync(m[1]+'/sbc-'+s+'.json','utf8'));b.pop=j.eight&&j.eight.pop;b.empty=j.empty;}catch(e){}
  try{b.fd=JSON.parse(fs.readFileSync(m[1]+'/sbc-'+s+'.fd-deaths.json','utf8')).fdDeadTot;}catch(e){}}catch(e){}
 if(!o||!t){console.log(ts,'없음');continue;}
 const days=Object.keys(t.snaps).map(Number).sort((a,b)=>a-b);const last=days[days.length-1];
 const sumN=(d)=>t.snaps[d]?Object.values(t.snaps[d]).reduce((x,r)=>x+r.N,0):null;const emp=(d)=>t.snaps[d]?Object.entries(t.snaps[d]).filter(([n,r])=>r.N===0).map(([n])=>n):[];
 const traps=[100,250,400,500].map(d=>t.snaps[d]?Object.entries(t.snaps[d]).filter(([n,r])=>isTrap(r)).map(([n])=>n):null);
 let cut=0,house=0;for(const X of Object.values(o.LED)){cut+=(X['economy-sim.js:6494']||[0])[0];house+=(X['economy-sim.js:7447']||[0,0])[1];}
 let lj=0;for(const L of Object.values(o.LJ))lj+=L[0];
 const hg=(t.snaps[400]&&t.snaps[50])?Object.keys(t.snaps[400]).reduce((x,n)=>x+(t.snaps[400][n].housing-((t.snaps[50][n]||{}).housing||0)),0):null;
 const pd=[100,200,300,400,450,500].filter(d=>t.snaps[d]).map(d=>d+':'+f0(sumN(d))).join(' ');
 console.log(`[${tag} ${s}] 사람(스냅) ${pd} · 곳간 0 마을-날 ${o.EX.zeroVD||0} ${JSON.stringify(o.EX.zeroV||{})} · 판 ${b?b.sec:'-'}초 rc ${b?b.rc:'-'} · 사람(기준선 판) ${f0(b&&b.pop)} · 사람(덫 스냅 합) 날400 ${f0(sumN(400))}${last>400?' · 날'+last+' '+f0(sumN(last)):''} · 굶어 죽음 ${b?b.fd:'-'} · 빈(판) ${b?b.empty:'-'} · 빈(스냅 날 ${last}) ${emp(last).join(' ')||0} · 덫 100/250/400${last>=500?'/500':''} ${traps.filter(x=>x).map(x=>x.length).join('/')} · 날400 덫 ${(traps[2]||[]).join(' ')} · 나무꾼 명-날 ${f0(lj)} · 벰 ${f0(cut)} · 집에 든 나무 ${f0(house)} · 주거 늘어남(50→400) ${f0(hg)} · 출생 ${f0(o.EX.births)} · 굶어 죽은 마을-날 ${o.EX.starveVD} ${JSON.stringify(o.EX.starveV)} · 땔감 모자란 마을-날 ${f0(o.EX.fuelShortVD)}`);}
