#!/usr/bin/env node
// [T2436] 걸음 합 · 제 불 피운 번(`tab29.js` 표 옆에 붙이는 두 칸).  node walk.js 이름=run.json[,마을] …
//   걸음 합 = 2.5초마다 적은 자리(`R.pos` · 칸 단위) 사이 곧은 길이의 합 — 그새 꺾은 몫은 빠져 아래쪽 셈. 앞뒤 판을 같은 자로만 견준다.
'use strict';
const fs = require('fs');
console.log('| 판 | 걸음 합 | 그 가운데 낚아 굽고 먹기 | 제 불 피운 번(분) |\n| --- | --- | --- | --- |');
for (const a of process.argv.slice(2)) {
  const [nm, f0] = a.split('='), [f, vn] = f0.split(',');
  for (const g of JSON.parse(fs.readFileSync(f)).guests) {
    if (vn && g.vname !== vn) continue;
    const P = g.pos || []; let sum = 0, eat = 0;
    const seg = (t) => g.segs.find((s) => s.start <= t && t < s.end), food = (s) => !!s && /굽기|굽는|물고기|낚|물가로|구운|구울 불|모닥불에/.test(s.item + s.guide);
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); sum += d; if (food(seg(P[i][0]))) eat += d; }
    const F = []; for (let i = 1; i < g.segs.length; i++) if (/모닥불 피우기/.test(g.segs[i - 1].item) && !/모닥불 피우기/.test(g.segs[i].item) && ((g.segs[i - 1].inv || {}).wood | 0) - ((g.segs[i].inv || {}).wood | 0) >= 3) F.push((g.segs[i].start / 60).toFixed(1));
    console.log(`| ${nm} ${g.vname} | ${Math.round(sum)} | ${Math.round(eat)} | ${F.length}(${F.join(' · ')}) |`);
  }
}
