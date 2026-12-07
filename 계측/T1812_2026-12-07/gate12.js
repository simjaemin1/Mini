// T1812 — 전사 0 마을과 곳간 날치(관찰기 장부 blk foodDaySum ÷ 50) · 새 판 0
// node gate12.js <run dir> <war.json> <day 150|200>
const fs=require('fs');const [,,dir,wf,day]=process.argv;const bi=day==='150'?2:3;
const L=JSON.parse(fs.readFileSync(dir+'/seg-100.t1696obs')).ledger;const W=JSON.parse(fs.readFileSync(wf))[day].rows;
const g={a:[0,0],b:[0,0]};const z=[];
for(const r of W){const b=L[r.name]&&L[r.name].blk[bi];if(!b||!r.N)continue;const gd=b.foodDaySum/50,wpd=b.jobs.warrior||0;const k=gd>40?'a':'b';g[k][0]++;if(r.warrior>0)g[k][1]++;
 if(r.bzMade>0||(gd>40&&r.warrior===0))z.push(`${r.name} 사람 ${r.N} · 곳간 ${gd.toFixed(1)}일 · 전사 ${r.warrior} · 전사 사람날 ${wpd} · 무기 ${(r.weapon||0).toFixed(1)} · 부은 청동 ${(r.bzMade||0).toFixed(1)}`);}
console.log(`날 ${day}: 곳간 40일 넘는 마을 ${g.a[0]} 가운데 전사 있는 ${g.a[1]} · 40일 밑 ${g.b[0]} 가운데 ${g.b[1]}`);console.log(z.join('\n'));
