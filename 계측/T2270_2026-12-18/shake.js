// 흔들림 표: 잰 낮 창(첫 6 조각) · 그중 아침 몰림(결정 문 ≥ 8 ms/틱) 조각 수 · 몰림 뺀 조각 · 낮 전체 24 조각 가운데 — µs/사람
const fs=require('fs');const K='결정 문(순회)';const md=v=>{const s=[...v].sort((a,b)=>a-b);return s.length?(s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2):NaN};
console.log('| 판 | 잰 창 6조각 µs/사람(평균) | 아침 몰림 조각 수(결정 문 ≥ 8 ms/틱) | 몰림 뺀 창 조각 | 낮 전체 24조각 가운데 | 밤 전체 가운데 |\n|---|---|---|---|---|---|');
for(const t of process.argv.slice(2)){const R=fs.readFileSync(t+'.log','utf8').split('\n').filter(l=>l.startsWith('[T646] {')).map(l=>JSON.parse(l.slice(7))).filter(j=>j.phase!=null);
 const pop=1933,us=j=>j.tot/j.n/pop*1000;const day=R.filter(j=>j.phase>=0.10&&j.phase<0.62),win=day.slice(0,6),night=R.filter(j=>j.phase>=0.72&&j.phase<0.97);
 const hump=win.filter(j=>j.seg[K]/j.n>=8),rest=win.filter(j=>j.seg[K]/j.n<8);
 const avg=v=>v.reduce((a,b)=>a+b,0)/v.length;
 console.log(`| ${t} | ${avg(win.map(us)).toFixed(3)} | ${hump.length} | ${avg(rest.map(us)).toFixed(3)} | ${md(day.map(us)).toFixed(3)} | ${md(night.map(us)).toFixed(3)} |`);}
