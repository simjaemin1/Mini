// wsum72.js <sbc-1020.json> … — 세계 사람(날 100 · 365 · 400) · 굶어 죽음(fd-deaths) · 빈 마을 · 마을별 꼭대기
const fs=require('fs');
for (const f of process.argv.slice(2)) { const j=JSON.parse(fs.readFileSync(f)); const R=j.rows; const pop=(d)=>{const r=R.find(x=>x[0]===d); return r? r[1].reduce((a,b)=>a+b,0):null};
  let fd=null; try { const F=JSON.parse(fs.readFileSync(f.replace(/\.json$/,'.fd-deaths.json'))); fd=Array.isArray(F)?F.length:(F.total!=null?F.total:JSON.stringify(F).slice(0,120)); } catch(e){}
  const pk={}; for (const n of ['농촌18','농촌9','농촌6','농촌12','농촌7','농촌11']) { const i=j.names.indexOf(n); let m=0,md=0; for (const r of R) if (r[1][i]>m){m=r[1][i];md=r[0]} pk[n]=m+'@'+md+'→'+R[R.length-1][1][i]; }
  console.log(f, 'pop100/365/400', pop(100), pop(365), pop(400), 'eight.pop', j.eight.pop, 'fd', fd, 'empty', j.empty, j.firstEmpty, 'starve(bodyExit)', JSON.stringify(j.bodyExit.died), JSON.stringify(pk)); }
