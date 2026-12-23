const fs=require('fs');const R=t=>fs.readFileSync(`/tmp/w/r/${t}/base-42.json.days.jsonl`,'utf8').trim().split('\n').map(JSON.parse);
const [a,b]=[R(process.argv[2]),R(process.argv[3])];const skip=new Set((process.argv[4]||'').split(','));let shown=0;const first={};
for(let i=0;i<Math.min(a.length,b.length);i++){const d=a[i].day;const df={};for(const n in a[i].vs)for(const k of new Set([...Object.keys(a[i].vs[n]),...Object.keys(b[i].vs[n])])){if(skip.has(k))continue;const x=a[i].vs[n][k],y=b[i].vs[n][k];if(x!==y){(df[k]=df[k]||[]).push([n,x,y]);if(!first[k])first[k]=d;}}
 const ks=Object.keys(df);if(ks.length&&shown<4){shown++;console.log('날',d,'시',a[i].hr,b[i].hr,'칸',ks.length);for(const k of ks.slice(0,12))console.log('   ',k,df[k].length,'마을',JSON.stringify(df[k][0]).slice(0,220));}}
console.log('날 수',a.length,b.length,'칸별 첫 갈림',JSON.stringify(first).slice(0,1800));
