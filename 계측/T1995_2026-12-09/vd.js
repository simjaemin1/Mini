// vd.js <ctlDir> <ctlTag> <onDir> <onTag> <seed> — 마을별 날 400 사람 차 · 끝 30날 연장/돌/석공/쥔 몫
const fs=require('fs');const [cd,ct,od,ot,seed]=process.argv.slice(2);
const ld=(d,t)=>{const sb=JSON.parse(fs.readFileSync(`${d}/sbc/${t}/sbc-${seed}.json`));const S=JSON.parse(fs.readFileSync(d+'/'+fs.readdirSync(d).find(x=>x.startsWith(t+'.srv.'))));return {sb,S};};
const C=ld(cd,ct),O=ld(od,ot);const last=x=>x.sb.rows[x.sb.rows.length-1][1];
const avg=(x,i,k)=>{const R=x.S.D.slice(-60);return R.reduce((s,r)=>s+(r[1][i][k]||0),0)/R.length;};
const rows=C.sb.names.map((n,i)=>{const j=C.S.names.indexOf(n);return {n,c:last(C)[i],o:last(O)[i],d:last(O)[i]-last(C)[i],cTool:avg(C,j,4).toFixed(0),oTool:avg(O,j,4).toFixed(0),cShare:avg(C,j,3).toFixed(2),oShare:avg(O,j,3).toFixed(2),cStone:avg(C,j,5).toFixed(0),oStone:avg(O,j,5).toFixed(0),cMason:avg(C,j,6).toFixed(1),oMason:avg(O,j,6).toFixed(1)}});
rows.sort((a,b)=>a.d-b.d);console.log('마을 대조→켬 Δ | 끝 60날 평균 연장 · 쥔 몫 · 돌 · 석공 (대조/켬)');
for(const r of rows.slice(0,10).concat(rows.slice(-5)))console.log(`${r.n} ${r.c}→${r.o} ${r.d} | ${r.cTool}/${r.oTool} · ${r.cShare}/${r.oShare} · ${r.cStone}/${r.oStone} · ${r.cMason}/${r.oMason}`);
