// 판마다 조각별 틱 ms(구간 합 ÷ 틱) · 덩이 몫 — 흔들림 표
const fs=require('fs');const tags=process.argv.slice(2);
const K=['결정 문(순회)','화살·걸음 커널 준비','이동 문(순회)','econ(마을 하루 조각·캐러밴 몸)','몹 AI','계단·낙하·게이지·HP'];
for(const t of tags){const L=fs.readFileSync(t+'.log','utf8').split('\n').filter(l=>l.startsWith('[T646] {'));
 const rows=L.map(l=>JSON.parse(l.slice(7))).filter(j=>j.phase!=null&&j.phase>=0.10&&j.phase<0.62);
 console.log(t+' 낮 조각 '+rows.length+': '+rows.map(j=>`${j.phase.toFixed(3)} ${(j.tot/j.n).toFixed(2)}ms[결${(j.seg[K[0]]/j.n).toFixed(1)} 커${(j.seg[K[1]]/j.n).toFixed(1)} 이${(j.seg[K[2]]/j.n).toFixed(1)} 몹${(j.seg[K[4]]/j.n).toFixed(1)}]`).join(' | '));}
