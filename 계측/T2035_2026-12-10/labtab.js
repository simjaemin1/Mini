const fs=require('fs');for(const s of [1020,7,42]){const p=`/tmp/t2035/lab/c-${s}-v.jsonl`;if(!fs.existsSync(p)){console.log(s,'없음');continue;}
const R=fs.readFileSync(p,'utf8').trim().split('\n').map(l=>JSON.parse(l)).filter(r=>r.r);let fd=0,b=0;const e0=new Set(),m={};
for(const r of R)for(const x of r.r){fd+=x[5]||0;b+=x[3]||0;if(x[2]===0)e0.add(x[1]);if(x[5])m[x[1]]=(m[x[1]]||0)+x[5];}
const L=R[R.length-1];const pop=L.r.reduce((t,x)=>t+x[2],0),emp=L.r.filter(x=>x[2]===0).length;
console.log(`랩 ⓒ ${s}: 날 ${L.d} 사람(관찰기 마지막 줄) ${pop} · 굶어 죽음 ${fd} · 빈 끝 ${emp} · 한 번이라도 ${e0.size}${e0.size?' ('+[...e0].join(', ')+')':''} · 출생 ${b} · 굶어 죽음 많은 마을 ${Object.entries(m).sort((p,q)=>q[1]-p[1]).slice(0,4).map(e=>e.join(' ')).join(' · ')||'—'}`);}
