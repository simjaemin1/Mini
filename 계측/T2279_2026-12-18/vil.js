// T2279 — 마을별 날 끝 사람 끔 ↔ 켬 + 가까운 이웃(ccx · ccy) · node vil.js <끔> <켬> <마을,…>
'use strict';
const fs = require('fs'), path = require('path');
const [OFF, ON, VS] = process.argv.slice(2);
const load = (dir) => { const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); const days = {}; let st = {}; for (const j of fl) { Object.assign(st, j.st); Object.assign(days, j.days); } return { days, st }; };
const A = load(OFF), B = load(ON), last = (X) => Math.max(...Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number));
const ea = last(A), eb = last(B), rows = [];
for (const v in A.days[ea]) { if (v[0] === '_') continue; const a = A.days[ea][v][0], b = B.days[eb][v] ? B.days[eb][v][0] : null; rows.push({ v, a, b, d: (b - a) / a, x: A.st[v]['s.ccx'], y: A.st[v]['s.ccy'] }); }
rows.sort((p, q) => p.d - q.d);
console.log(`날 ${ea} · ${eb} · 합 ${rows.reduce((s, r) => s + r.a, 0)} ↔ ${rows.reduce((s, r) => s + r.b, 0)}`);
console.log(rows.slice(0, 12).map((r) => `${r.v} ${r.a}→${r.b} (${(r.d * 100).toFixed(1)} %)`).join(' · '));
console.log('5 % 넘게 준 마을', rows.filter((r) => r.d < -0.05).length);
for (const v of (VS || '').split(',').filter(Boolean)) { const me = rows.find((r) => r.v === v); const nb = rows.filter((r) => r.v !== v).map((r) => Object.assign({ dist: Math.hypot(r.x - me.x, r.y - me.y) }, r)).sort((p, q) => p.dist - q.dist).slice(0, 6);
  console.log(`${v} 이웃: ` + nb.map((r) => `${r.v}(${Math.round(r.dist)} · ${(r.d * 100).toFixed(1)} %)`).join(' · ')); }
