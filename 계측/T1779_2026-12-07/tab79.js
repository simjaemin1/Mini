// T1779 표 — 마디 조각(seg-<시작>.t1696obs · .cohort · .gate)을 이어 50날 덩이(끔 ↔ 켬) + 켠 뒤 30날 10날 덩이
// 쓰기: node tab79.js <바탕 run 폴더> <켬 run 폴더>
const fs=require('fs'), path=require('path');
const [BD,OD]=process.argv.slice(2);
const rd=(d,s,k)=>{try{return JSON.parse(fs.readFileSync(path.join(d,`seg-${s}.${k}`)));}catch(e){return null;}};
function arm(segDirs){ // [[dir,seg],...] → 날 줄 · 마을 날 칸
  const days=new Map(), gate={}, led={}, snaps=[];
  for(const [d,s] of segDirs){ const o=rd(d,s,'t1696obs'); if(o){ o.days.forEach((r,i)=>{ const x=r.slice(); if(s>0&&i===0){x[13]=null;x[14]=null;x[15]=null;} days.set(r[0],x);}); for(const v in o.ledger){ (led[v]||(led[v]=[])).push(o.ledger[v]); } (o.snaps||[]).forEach(q=>snaps.push(q)); }
    const g=rd(d,s,'gate'); if(g) for(const v in g){ if(v==='__err') continue; for(const r of g[v]) ((gate[v]||(gate[v]=new Map())).set(r[0],r)); } }
  const W={}; for(const v in led){ const per={}; for(const L of led[v]){ for(const d in (L.fd||{})) per[d]=Math.max(per[d]||0,L.fd[d]); } for(const d in per) W[d]=(W[d]||0)+per[d]; }
  const fdc=new Map(); let run=0; for(let d=0; d<=700; d++){ if(W[d]!=null) run=Math.max(run,W[d]); fdc.set(d,run); }
  return {days,gate,led,snaps,fdc};}
const A=arm([[BD,0],[BD,200],[BD,400]]), B=arm([[BD,0],[BD,200],[OD,400]]);
const f1=x=>x==null||isNaN(x)?'-':(Math.round(x*10)/10).toLocaleString('en-US'), f2=x=>x==null||isNaN(x)?'-':(+x).toFixed(2);
function blk(X,lo,hi){ const R=[...X.days.values()].filter(r=>r[0]>=lo&&r[0]<=hi).sort((a,b)=>a[0]-b[0]); if(!R.length) return null;
  const sum=i=>R.reduce((n,r)=>n+(r[i]||0),0), avg=i=>{const v=R.map(r=>r[i]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
  // 마을 칸(gate): 사람 끝 · _fdDeadTot 날 차 · 굶는 사람 있던 마을-날 · 곳간 날치(끝날 세계 · 아래 사분위) · 식량 일꾼
  let pop=0, fdD=0, spVD=0, fw=0, fwN=0, feW=0, feN=0; const feV=[]; let born=0;
  for(const v in X.gate){ const G=X.gate[v]; const e=G.get(hi)||G.get(hi-1); if(e){ pop+=e[1]; if(e[2]!=null){feW+=e[2]*e[1]; feN+=e[1]; feV.push(e[2]);} }
    for(let d=lo; d<=hi; d++){ const r=G.get(d), p=G.get(d-1); if(r&&p&&r[14]!=null&&p[14]!=null) fdD+=Math.max(0,r[14]-p[14]); if(r&&r[13]!=null&&r[13]>0) spVD++; if(r&&r[11]!=null){fw+=r[11]; fwN++;} } }
  fdD=X.fdc.get(hi)-X.fdc.get(lo-1); let has13=false; for(const v in X.gate){ for(let d=lo; d<=hi && !has13; d++){ const r=X.gate[v].get(d); if(r&&r[13]!=null) has13=true; } if(has13) break; } if(!has13){ spVD=null; fwN=0; }
  feV.sort((a,b)=>a-b); const q1=feV.length?feV[Math.floor(feV.length/4)]:null;
  const fwDay=fwN? fw/ (hi-lo+1) : null;
  let bornS=null; if((hi-lo+1)===50||(hi-lo+1)===200){ bornS=0; for(const v in X.led){ for(let i=(lo-1)/50;i<=(hi-50)/50;i++){ for(const L of X.led[v]){ const b=L.blk&&L.blk[i]; if(b){ bornS+=b.born||0; break; } } } } }
  return {lo,hi,born:bornS,pop,fdD,spVD,miner:avg(4),tin:sum(11),cu:sum(12),pT:avg(25),pC:avg(26),sCu:sum(13),sTin:sum(14),bz:sum(7),bzVD:sum(9),stW:sum(15),fe:feN?feW/feN:null,q1,fw:fwDay};}
function line(a,b){ const P=(x,y)=>`${x} → ${y}`; return `| ${a.lo}–${a.hi} | ${P(f1(a.pop),f1(b.pop))} | ${P(f1(a.born),f1(b.born))} | ${P(a.fdD,b.fdD)} | ${P(a.spVD==null?'-':a.spVD,b.spVD==null?'-':b.spVD)} | ${P(f1(a.fw),f1(b.fw))} | ${P(f1(a.miner),f1(b.miner))} | ${f1(a.tin)} · ${f1(a.cu)} → ${f1(b.tin)} · ${f1(b.cu)} | ${f2(a.pT)} · ${f2(a.pC)} → ${f2(b.pT)} · ${f2(b.pC)} | ${f1(a.sCu)} · ${f1(a.sTin)} → ${f1(b.sCu)} · ${f1(b.sTin)} | ${P(f1(a.bz),f1(b.bz))} | ${P(a.bzVD,b.bzVD)} | ${P(f1(a.stW),f1(b.stW))} | ${f1(a.fe)} · ${f1(a.q1)} → ${f1(b.fe)} · ${f1(b.q1)} |`; }
const H='| 날 | 사람(끝) | 출생 | `_fdDeadTot` | 굶는 사람 있던 마을-날 | 식량 일꾼(날 평균) | 광부(날 평균) | 캔 주석 · 구리 | 값÷기준 주석 원석 · 구리 원석 | 제련 구리 · 주석 | 청동 부음(= 청동 날붙이) | 부은 마을-날 | 석검 만든 | 곳간 날치 세계 · 아래 사분위(끝날) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|';
console.log('## 50날 덩이(끔 → 켬 · 날 1 ~ 400 은 같은 바탕)'); console.log(H);
for(let lo=1; lo<=551; lo+=50){ const a=blk(A,lo,lo+49), b=blk(B,lo,lo+49); if(a&&b) console.log(line(a,b)); }
console.log('\n## 켠 뒤 30날(10날 덩이)'); console.log(H);
for(let lo=401; lo<=421; lo+=10){ const a=blk(A,lo,lo+9), b=blk(B,lo,lo+9); if(a&&b) console.log(line(a,b)); }
const T=(X,lo,hi)=>blk(X,lo,hi);
const a=T(A,401,600), b=T(B,401,600); if(a&&b){ console.log('\n## 날 401 ~ 600 합'); console.log(H); console.log(line(a,b)); }
const first=(X,i,lo)=>{const r=[...X.days.values()].filter(r=>r[0]>=lo).sort((x,y)=>x[0]-y[0]).find(r=>r[i]!=null&&r[i]>=1); return r?r[0]:'없음';};
console.log(`\n값÷기준 ≥ 1 첫 날(날 401 ~): 주석 원석 끔 ${first(A,25,401)} · 켬 ${first(B,25,401)} · 구리 원석 끔 ${first(A,26,401)} · 켬 ${first(B,26,401)}`);
