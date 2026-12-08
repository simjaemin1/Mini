// node l8.js <dir> <arm> — 랩 800날 사람 · 굶어 죽음 · 빈 마을(끝) · 여덟 수
const fs=require('fs'),path=require('path');const [D,A]=process.argv.slice(2);
for(const sd of [1020,7,42]){const lf=path.join(D,`${sd}-${A}.log`);if(!fs.existsSync(lf))continue;const log=fs.readFileSync(lf,'utf8');
const m=log.match(/여덟 수\s+(인구 \d+ · 소멸 \d+\/\d+ · 무기Q \d+ · 확장셀 \d+ · 게시 \d+[^\n]*)/);
const L=fs.readFileSync(path.join(D,`${sd}-${A}.jsonl`),'utf8').trim().split('\n').map(JSON.parse).filter(x=>x.r);
let fd=0;for(const x of L)for(const r of x.r)fd+=r[5];const last=L[L.length-1];
console.log(sd,A,'pop',last.r.reduce((s,r)=>s+r[2],0),'fd',fd,'empty',last.r.filter(r=>r[2]===0).length,'|',m?m[1].slice(0,90):'?');}
