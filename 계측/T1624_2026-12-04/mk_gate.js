'use strict';
// T1624 ③ — 전환 문 얻는 쪽(gain ÷ h ÷ w(food)) ÷ 그 마을 그 열흘 실현(직업 1인 하루 · 식량 단위) — trace sw 사건 + probe 줄. 사용: node mk_gate.js <tr.json> <pr.json> [마을,…]
const fs = require('fs');
const tr = JSON.parse(fs.readFileSync(process.argv[2])), pr = JSON.parse(fs.readFileSync(process.argv[3]));
const VS = process.argv[4] ? new Set(process.argv[4].split(',')) : null;
const real = {}, wf = {};
for (const r of pr.rows) { const k = r.v + '|' + Math.floor(r.day / 10); (real[k] = real[k] || {}); for (const j in r.prod) { const o = real[k][j] || (real[k][j] = { p: 0, n: 0 }); o.p += r.prod[j]; o.n += (r.wk[j] || 0); } (wf[k] = wf[k] || []).push(r.wf); }
const out = {};
for (const s of tr.sw) { const c = s.ctx || {}; if (!(c.gain > 0) || !(c.h > 0) || s.day < 150 || s.day > 250) continue; if (VS && !VS.has(s.v)) continue;
  const k = s.v + '|' + Math.floor(s.day / 10), R = real[k] && real[k][s.to], W = wf[k]; if (!R || !(R.n > 0) || !W) continue;
  const w = W.reduce((a, b) => a + b, 0) / W.length, x = c.gain / c.h / w / (R.p / R.n);
  (out[s.to] = out[s.to] || []).push(x); }
for (const j in out) { const a = out[j].sort((x, y) => x - y); console.log(j, '사건', a.length, '중앙', a[a.length >> 1].toFixed(2), '평균', (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2)); }
