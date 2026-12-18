// T2279 — 날 D 의 마을별 나무 들여옴 누계 · 끔 ↔ 켬(세계 합 · 준 마을 ↔ 안 준 마을) · node imp.js <끔> <켬> [날]
'use strict';
const fs = require('fs'), path = require('path');
const [OFF, ON, DD] = process.argv.slice(2);
const load = (dir) => { const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); const days = {}; let cols; for (const j of fl) { if (Object.keys(j.days).length < 2) continue; if (!cols || j.cols.length > cols.length) cols = j.cols; for (const [k, r] of Object.entries(j.days)) if (/^\d+$/.test(k) && (!days[k] || days[k]._seg0)) days[k] = r; } return { days, cols }; };
const A = load(OFF), B = load(ON), I = {}; A.cols.forEach((c, i) => (I[c] = i));
const ds = Object.keys(A.days).map(Number).filter((d) => B.days[d]).sort((a, b) => a - b), E = DD ? +DD : ds[ds.length - 1];
let sa = 0, sb = 0, dropA = 0, dropB = 0, n = 0; const rows = [];
for (const v of Object.keys(A.days[E])) { if (v[0] === '_') continue; const a = A.days[E][v], b = B.days[E][v]; const ia = a[I.woodImpCum] || 0, ib = b[I.woodImpCum] || 0; sa += ia; sb += ib; const d = (b[0] - a[0]) / a[0]; rows.push({ v, ia, ib, d }); if (d < -0.05) { dropA += ia; dropB += ib; n++; } }
console.log(`날 ${E} 나무 들여옴 누계 세계 끔 ${Math.round(sa)} ↔ 켬 ${Math.round(sb)} · 5 % 넘게 준 마을 ${n} 곳 끔 ${Math.round(dropA)} ↔ 켬 ${Math.round(dropB)}`);
rows.sort((x, y) => x.d - y.d); console.log(rows.slice(0, 10).map((r) => `${r.v} ${Math.round(r.ia)}→${Math.round(r.ib)}`).join(' · '));
