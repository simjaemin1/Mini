const fs=require('fs'); const f=process.argv[2]; const L=fs.readFileSync(f,'utf8').split('\n'); const meta=JSON.parse(L[1]);
const agg={}; const H={}; const add=(k,v)=>{const s=JSON.stringify(v); agg[k]=(agg[k]||0)+(s?s.length:0); (H[k]=H[k]||require('crypto').createHash('sha1')).update(String(s));};
for(const l of L.slice(2)){ if(!l) continue; const id=l.slice(0,l.indexOf('\t')); const v=JSON.parse(l.slice(l.indexOf('\t')+1)); const A=v._t740Side&&v._t740Side.$all; if(A) for(const k of Object.keys(A)) add('$all.'+k,A[k]); const R=v._t747Body&&v._t747Body.rows; if(Array.isArray(R)) for(const r of R) if(r&&typeof r==='object') for(const k of Object.keys(r)) { if(k==='$all'&&r.$all) for(const k2 of Object.keys(r.$all)) add('body.$all.'+k2,r.$all[k2]); else add('body.'+k,r[k]); } }
const g=meta.t1517WarSnap&&meta.t1517WarSnap.graph; if(g&&g.nodes){ const N=g.nodes; const arr=Array.isArray(N)?N:Object.values(N); add('war.graph.nodes(n='+arr.length+')',N); if(arr[0]&&typeof arr[0]==='object') for(const n of arr) for(const k of Object.keys(n)) add('war.node.'+k,n[k]); }
const x=meta.t1034&&meta.t1034.x; if(x&&x.cars){ const C=Array.isArray(x.cars)?x.cars:Object.values(x.cars); for(const c of C) if(c&&typeof c==='object') for(const k of Object.keys(c)) add('t1034.car.'+k,c[k]); }
const out={}; for(const [k,b] of Object.entries(agg)) out[k]={b,h:H[k].digest('hex').slice(0,10)};
fs.writeFileSync(f+'.sub.json',JSON.stringify(out));
for(const [k,o] of Object.entries(out).sort((a,b)=>b[1].b-a[1].b).slice(0,+(process.argv[3]||30))) console.log((o.b/1e6).toFixed(2),k);
