// t1544-keysday.js <안 끊은 판> <켠 판> <첫 날> <끝 날> — 날마다 다른 칸 수 · 새로 다른 칸(잡음 거름 · T1540 NOISE 그대로) · 판 폴더 = 지금 폴더(/root/wt/r1544/runs)
const fs=require('fs'),path=require('path');
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const load=(id)=>{const m=new Map();for(const l of fs.readFileSync(path.join(id,'obs','day-1020.jsonl'),'utf8').split('\n')){if(!l)continue;try{const r=JSON.parse(l);if(r.day!=null)m.set(r.day,r);}catch(e){}}return m;};
const [u,c,from,to]=process.argv.slice(2);const U=load(u),C=load(c);let prev=new Set();
for(let d=+from;d<=+to;d++){const x=U.get(d),y=C.get(d);if(!x||!y)continue;const k=Object.keys(x.h).filter(k=>x.h[k]!==y.h[k]&&!NOISE.test(k));const nw=k.filter(z=>!prev.has(z));console.log(d,'pop',x.pop,y.pop,x.fp===y.fp?'fp=':'fp≠','다른칸',k.length,'새',nw.slice(0,12).join(' '));prev=new Set(k);}
