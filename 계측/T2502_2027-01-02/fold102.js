#!/usr/bin/env node
// T2502 — node fold102.js <판 폴더> <마을> [분부터] [분까지] [글자 수] : 같은 칸이 이어진 토막을 접어 시작 분 · 든 분 · 허기 · 짐 kg · 걸음 배수 · 칸 · 첫 글
const fs = require('fs'), [d, v, a = 0, b = 60, n = 110] = process.argv.slice(2), r = JSON.parse(fs.readFileSync(d + '/run.json')).guests.find((x) => x.vname === v), O = [];
for (const s of r.segs.filter((x) => x.dur > 0)) { const l = O[O.length - 1]; if (l && l.i === s.item) { l.e = s.start + s.dur; l.n++; l.g2 = s.guide; } else O.push({ i: s.item, s: s.start, e: s.start + s.dur, g: s.guide, g2: '', n: 1 }); }
for (const o of O) if (o.e >= a * 60 && o.s <= b * 60) { const k = (r.sick.filter((x) => x[0] <= o.s + 3 && x[1]).pop() || [0, {}])[1]; console.log(`${(o.s / 60).toFixed(1)} +${((o.e - o.s) / 60).toFixed(1)} 허${Math.floor(k.hu)} ${(+k.kg || 0).toFixed(0)}kg ×${(+k.mv || 1).toFixed(2)} 「${o.i}」×${o.n} ${o.g.slice(0, +n)}`); }
