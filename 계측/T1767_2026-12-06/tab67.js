// T1757 — 400날 끔 ↔ 켬 100날 구간 표(t1696 관찰기 JSON + cohort-hook JSON + 판 JSON)
const fs=require('fs'); const DIR=process.env.TDIR||'/home/user/t1757';
const load=a=>{const o=JSON.parse(fs.readFileSync(`${DIR}/${a}.obs.json`));let c=null;try{c=JSON.parse(fs.readFileSync(`${DIR}/${a}.cohort.json`));}catch(e){}let r=null;try{r=JSON.parse(fs.readFileSync(`${DIR}/${a}.d/${a}.json`));}catch(e){}return {o,c,r};};
const A=load(process.env.TA||'off400'),B=load(process.env.TB||'on400');
const f1=x=>x==null||isNaN(x)?'-':(Math.round(x*10)/10).toLocaleString('en-US'), f2=x=>x==null||isNaN(x)?'-':(+x).toFixed(2);
function blocks(X){const D=X.o.days, S=X.o.snaps||[]; const out=[];
 for(let k=0;k<4;k++){const lo=k*100+1,hi=lo+99; const R=D.filter(r=>r[0]>=lo&&r[0]<=hi); if(!R.length) continue;
  const sum=i=>R.reduce((n,r)=>n+(r[i]||0),0), avg=i=>{const v=R.map(r=>r[i]).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
  const sn=S.find(s=>s[0]===hi), sp=S.find(s=>s[0]===lo-1);
  const pop=sn?sn[1].reduce((n,x)=>n+x[11],0):null;
  let bzV=0,bzW=0,stW=0; if(sn) sn[1].forEach((x,i)=>{const p=sp?sp[1][i]:null; const db=x[6]-(p?p[6]:0), ds=x[7]-(p?p[7]:0); if(db>0.001)bzV++; bzW+=db; stW+=ds;});
  let why={},wn=0; for(const r of R){const w=r[10]||{}; for(const q in w){why[q]=(why[q]||0)+w[q]; wn+=w[q];}}
  const kc=Object.keys(why).find(q=>q.startsWith('굶는 마을 칼 한도')); 
  out.push({lo,hi,pop,starve:sum(20),miner:avg(4),tin:sum(11),cu:sum(12),ore:R[R.length-1][1],pTin:avg(25),pCu:avg(26),sCu:sum(13),sTin:sum(14),bz:sum(7),bzV,bzW,stW,low:sum(23)?sum(24)/sum(23):null,knife:wn&&kc?why[kc]/wn:0,last:R[R.length-1][0]});}
 return out;}
const a=blocks(A),b=blocks(B);
console.log('| 날 | 사람 | 굶어 죽음 | 광부(날 평균) | 캔 주석 · 구리 | 원석 곳간(끝) | 값÷기준 주석 원석 · 구리 원석 | 제련 구리 · 주석 | 청동 부음 | 부은 마을 | 석검 만든 · 청동 날붙이 만든 | 주석 땅 광부 배수 0.05 밑 | 칼 한도 참 몫 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(let i=0;i<Math.max(a.length,b.length);i++){const x=a[i]||{},y=b[i]||{};const P=(p,q)=>`${p} → ${q}`;
 console.log(`| ${x.lo||y.lo}–${x.last||y.last} | ${P(f1(x.pop),f1(y.pop))} | ${P(x.starve,y.starve)} | ${P(f1(x.miner),f1(y.miner))} | ${f1(x.tin)} · ${f1(x.cu)} → ${f1(y.tin)} · ${f1(y.cu)} | ${P(f1(x.ore),f1(y.ore))} | ${f2(x.pTin)} · ${f2(x.pCu)} → ${f2(y.pTin)} · ${f2(y.pCu)} | ${f1(x.sCu)} · ${f1(x.sTin)} → ${f1(y.sCu)} · ${f1(y.sTin)} | ${P(f1(x.bz),f1(y.bz))} | ${P(x.bzV,y.bzV)} | ${f1(x.stW)} · ${f1(x.bzW)} → ${f1(y.stW)} · ${f1(y.bzW)} | ${x.low==null?'-':(100*x.low).toFixed(1)+' %'} → ${y.low==null?'-':(100*y.low).toFixed(1)+' %'} | ${(100*(x.knife||0)).toFixed(1)} % → ${(100*(y.knife||0)).toFixed(1)} % |`);}
const fp=X=>{const D=X.o.days;const r=D.find(r=>(r[25]!=null&&r[25]>=1)||(r[26]!=null&&r[26]>=1));return r?`날 ${r[0]}(주석 원석 ${f2(r[25])} · 구리 원석 ${f2(r[26])})`:'없음';};
console.log('값÷기준 ≥ 1 첫 날: 끔',fp(A),'· 켬',fp(B));
for(const [k,X] of [['끔',A],['켬',B]]) console.log(k,'cohort',JSON.stringify(X.c),'eight',X.r?JSON.stringify(X.r.eight):'-');
