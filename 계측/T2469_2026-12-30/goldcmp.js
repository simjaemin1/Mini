// 정본 둘을 시드마다 견준다: node goldcmp.js <옛> <새> → 여덟 수 · 날 지문 · 칸 지문에서 다른 자리
const fs=require('fs');const [a,b]=process.argv.slice(2,4).map(f=>JSON.parse(fs.readFileSync(f)));
for(const s of Object.keys(b.byseed)){const x=a.byseed[s],y=b.byseed[s];if(!x){console.log(s,'옛 정본에 없음');continue;}
 const e=Object.keys(x.eight).filter(k=>x.eight[k]!==y.eight[k]).map(k=>`${k} ${x.eight[k]}→${y.eight[k]}`);
 console.log(`시드 ${s}: 여덟 수 다름 = ${e.join(' · ')||'없음'}`);
 for(const k of Object.keys(x)){if(k==='eight')continue;const p=JSON.stringify(x[k]),q=JSON.stringify(y[k]);if(p===q){console.log('  =',k,Array.isArray(x[k])?x[k].length:'');continue;}
  let w='';if(Array.isArray(x[k])){const i=x[k].findIndex((v,j)=>JSON.stringify(v)!==JSON.stringify(y[k][j]));w=`첫 다른 자리 ${i}/${x[k].length} : ${JSON.stringify(x[k][i]).slice(0,60)} ↔ ${JSON.stringify(y[k][i]).slice(0,60)}`;}
  else if(typeof x[k]==='object'&&x[k])w=Object.keys(x[k]).filter(z=>JSON.stringify(x[k][z])!==JSON.stringify(y[k][z])).slice(0,8).join(',');else w=p.slice(0,60)+' ↔ '+q.slice(0,60);
  console.log('  ✗',k,w);}}
