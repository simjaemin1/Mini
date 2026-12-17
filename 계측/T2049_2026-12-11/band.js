// band.js 라벨=o21파일 ... — 날 400 · 날 365 · 날 380 ~ 400 평균
const fs=require('fs');const rows=[];for(const a of process.argv.slice(2)){const [l,f]=a.split('=');const o=JSON.parse(fs.readFileSync(f));const t=d=>{const r=o.D.find(x=>x[0]===d);return r?r[1].reduce((q,x)=>q+x[0],0):null};
 let s=0,n=0;for(let d=380;d<=400;d++){const v=t(d);if(v!=null){s+=v;n++;}}rows.push([l,t(400),t(365),n?Math.round(s/n):null]);}
console.log('| 판 | 날 400 | 날 365 | 날 380 ~ 400 평균 |\n|---|---|---|---|');for(const r of rows)console.log('| '+r.join(' | ')+' |');
const fam=rows.filter(r=>r[0].startsWith('셋42'));if(fam.length>1){const b=i=>{const v=fam.map(r=>r[i]);return Math.max(...v)-Math.min(...v)};console.log(`\n셋 얹은 42 넷(가짜 없음 · 돌 · 쌀 · 통나무) 띠: 날 400 ${b(1)} · 날 365 ${b(2)} · 380 ~ 400 평균 ${b(3)}`);}
