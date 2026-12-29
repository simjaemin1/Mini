// 같은 갈래로 이어진 토막을 묶어 한 줄씩 — node sum.js <판> <마을> [a] [b]
const fs=require('fs');const [,,d,v,a=0,b=60]=process.argv;const r=JSON.parse(fs.readFileSync(d+'/run.json')).guests.find(x=>x.vname===v),S=r.segs;
const g=s=>/굽기|굽는|받기|받으러|낚|물가로|먹을 것 먹기|배가 고픕/.test(s.item+s.guide)?'먹기 고리':s.item;let c=null;const out=[];
for(let i=0;i<S.length;i++){const s=S[i],e=S[i+1]?S[i+1].start:3600,k=g(s);if(c&&c.k===k)c.e=e;else{c={k,s:s.start,e,g:s.guide};out.push(c)}}
for(const o of out)if(o.e>a*60&&o.s<b*60&&o.e-o.s>=8){const q=(r.sick||[]).filter(x=>x[0]<=o.s+3).pop();console.log((o.s/60).toFixed(1),Math.round(o.e-o.s)+'s',o.k,'|',o.k==='먹기 고리'?'':o.g.slice(0,75),'|hu',q&&Math.round(q[1].hu),'kg',q&&q[1].kg,'mv',q&&q[1].mv)}
