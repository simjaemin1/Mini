// first.js <a> <b> : 날마다 맞대기 — 첫 갈림 칸 · 견줌 밖 = t2351 의 다섯
const fs=require('fs');const S=new Set(['_world','_near20','_t312Cells','_t325Cells','_fieldCells','_t1444Rest']);
const R=t=>fs.readFileSync(`/tmp/w/r/${t}/base-42.json.days.jsonl`,'utf8').trim().split('\n').map(l=>{try{return JSON.parse(l)}catch(e){return null}}).filter(Boolean);
const a=R(process.argv[2]),b=R(process.argv[3]);let shown=0,nd=0;const n=Math.min(a.length,b.length);
for(let i=0;i<n;i++){const o=[];for(const v in a[i].vs)for(const k of new Set([...Object.keys(a[i].vs[v]),...Object.keys(b[i].vs[v]||{})])){if(S.has(k))continue;const x=a[i].vs[v][k],y=(b[i].vs[v]||{})[k];if(x!==y)o.push([v,k,x,y]);}
 if(o.length){nd++;if(shown++<(+process.argv[4]||3)){console.log('날',a[i].day,b[i].day,'칸',o.length);for(const r of o.slice(0,14))console.log('  ',r.join(' | ').slice(0,200));}}}
console.log(process.argv[2],process.argv[3],'견준 날',n,'갈린 날',nd);
