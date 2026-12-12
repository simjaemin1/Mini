const fs=require('fs'); const L=fs.readFileSync(process.argv[2],'utf8').split('\n'); const meta=JSON.parse(L[1]);
const T={}; const tm=(k,v)=>{let best=1e9; for(let i=0;i<3;i++){const t=process.hrtime.bigint(); JSON.stringify(v); const d=Number(process.hrtime.bigint()-t)/1e6; if(d<best) best=d;} T[k]=(T[k]||0)+best;};
for(const l of L.slice(2)){ if(!l) continue; const v=JSON.parse(l.slice(l.indexOf('\t')+1)); const A=v._t740Side&&v._t740Side.$all; if(A) for(const k of ['_t427R','_t719N','_oreCells','_farmArr']) if(A[k]!==undefined) tm('$all.'+k,A[k]); for(const k of ['_t747Body','_t1189Px','_t728Game','npcs','_t732Lots','_priceCache']) if(v[k]!==undefined) tm('row.'+k,v[k]); }
const g=meta.t1517WarSnap; tm('war.graph',g.graph); for(const k of Object.keys(g)) if(k!=='graph') tm('war.'+k,g[k]);
tm('t1034.x.cars',meta.t1034.x.cars); tm('t1034.b',meta.t1034.b); tm('meta.caravans',meta.caravans); tm('meta.t1340',meta.t1340); tm('meta.t742',meta.t742);
for(const [k,v] of Object.entries(T).sort((a,b)=>b[1]-a[1])) console.log(v.toFixed(1),k);
const sz=(x)=>(JSON.stringify(x).length/1e6).toFixed(2); console.log('sizes war', Object.keys(g).map(k=>k+':'+sz(g[k])).join(' '), 't742', sz(meta.t742), 'b', sz(meta.t1034.b), 't742 keys>0.1MB', Object.keys(meta.t742).filter(k=>JSON.stringify(meta.t742[k]).length>1e5).map(k=>k+':'+sz(meta.t742[k])).join(' '));
