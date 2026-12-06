// T1757 ① — 마을마다 광부-날 · 든 덩이(주석 · 구리 · 그 밖) · 걸은 마을-날 · 몸 걸음 · 닿은 칸(관찰기 장부 + t724vs)
const fs=require('fs');
function per(f){const o=JSON.parse(fs.readFileSync(f));const R={};
 for(const v in o.ledger){let mj=0,t=0,c=0,x=0,w=0;for(const b of o.ledger[v].blk){mj+=(b.jobs&&b.jobs.miner)||0;for(const k in b.mOre){const g=b.mOre[k];if(k==='ore_tin')t+=g;else if(k==='ore_copper')c+=g;else x+=g;}w+=b.walk||0;}
  const vs=(o.meta.t724vs||{})[v]; if(mj||t||c||x) R[v]={mj,t,c,x,w,vw:vs?vs.walk:0,d:vs?vs.d:null,lt:(o.meta.landTin||{})[v],lc:(o.meta.landCopper||{})[v]};}
 return {R,t724:o.meta.t724[o.meta.t724.length-1]};}
const A=per(process.argv[2]),B=per(process.argv[3]);
const names=[...new Set([...Object.keys(A.R),...Object.keys(B.R)])].sort();
const f=(x,n=1)=>x==null?'-':(+x).toFixed(n);
console.log('| 마을 | 광부-날 ㉱ · ② | 구리 ㉱ · ② | 주석 ㉱ · ② | 그 밖 ㉱ · ② | 구리/광부-날 ㉱ · ② | 걸은 마을-날 ㉱ · ② | 광맥까지(칸) ㉱ · ② | 땅 주석 · 구리 |');
console.log('|---|---|---|---|---|---|---|---|---|');
let s={};
for(const n of names){const a=A.R[n]||{},b=B.R[n]||{};
 console.log(`| ${n} | ${a.mj||0} · ${b.mj||0} | ${f(a.c)} · ${f(b.c)} | ${f(a.t)} · ${f(b.t)} | ${f(a.x)} · ${f(b.x)} | ${a.mj?f(a.c/a.mj,3):'-'} · ${b.mj?f(b.c/b.mj,3):'-'} | ${a.w||0} · ${b.w||0} | ${f(a.d,0)} · ${f(b.d,0)} | ${f((b.lt!=null?b.lt:a.lt),2)} · ${f((b.lc!=null?b.lc:a.lc),2)} |`);}
for(const [k,X] of [['㉱',A],['②',B]]){let mj=0,c=0,t=0,x=0;for(const n in X.R){mj+=X.R[n].mj;c+=X.R[n].c;t+=X.R[n].t;x+=X.R[n].x;}console.log(k,'광부-날',mj,'구리',c.toFixed(1),'주석',t.toFixed(1),'그 밖',x.toFixed(1),'친 수',X.t724.sw,'수요 다 참',X.t724.done,'부름',X.t724.calls,'친 수/광부-날',(X.t724.sw/mj).toFixed(1),'다 참/부름',(X.t724.done/X.t724.calls).toFixed(3));}
