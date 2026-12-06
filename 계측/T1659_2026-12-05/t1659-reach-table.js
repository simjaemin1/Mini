'use strict';
// (@regress 없음 — 러너 밖 · T1659 표 ③ · 제품 무변)
// node 계측/T1659_2026-12-05/t1659-reach-table.js <eat-r json(reach 포함)> <water.json> <표 .md>
//   팔 reach 의 마을별 쓴 물(villages `t1659Stat().vil`): 하루 kg · kg 가중 평균 거리(칸) · 쓴 가장 먼 띠(칸) · 왕복 몫(왕복 ms ÷ 일한 ms)
//   넓이 = 할 일 1 표(water.json · C 닿는 물 칸 · 100 m 띠)에서 가장 먼 띠까지의 물 칸 × 250 m²
const fs = require('fs');
const [EAT, WAT, OUT] = process.argv.slice(2);
const J = JSON.parse(fs.readFileSync(EAT, 'utf8')), W = JSON.parse(fs.readFileSync(WAT, 'utf8'));
const CM = W.CELL_M, byName = {}; for (const v of W.villages) byName[v.name] = v;
const rows = [], L = [`# T1659 표 ③ — 팔 reach 마을별 쓴 물 (시드 1020 · ${J.lastDay}날까지 · 원자료 ${EAT.split('/').pop()})`, '',
  '| 마을 | 하루 kg | 평균 거리 칸(m) | 가장 먼 띠 칸(m) | 그 안 닿는 물 km² | 왕복 몫 % |', '|---|---:|---:|---:|---:|---:|'];
for (const [name, s] of Object.entries(J.reach.vil)) {
  if (!(s.kg > 0)) continue;
  const v = byName[name], far = s.farB, bi = Math.floor(far * CM / 100);
  let cells = 0; if (v) for (let i = 0; i <= bi && i < v.bands.length; i++) cells += (v.bands[i].seaC || 0) + (v.bands[i].freshC || 0);
  const r = { name, kgd: s.kg / s.days, md: s.kgD / s.kg, far, km2: cells * CM * CM / 1e6, rs: s.workMs > 0 ? 100 * s.roundMs / s.workMs : 0 };
  rows.push(r);
}
rows.sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }));
for (const r of rows) L.push(`| ${r.name} | ${r.kgd.toFixed(1)} | ${r.md.toFixed(0)} (${(r.md * CM).toFixed(0)}) | ${r.far} (${(r.far * CM).toFixed(0)}) | ${r.km2.toFixed(2)} | ${r.rs.toFixed(1)} |`);
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };
const F = rows.filter((r) => r.name.startsWith('어촌'));
L.push('', `어촌 ${F.length}곳 중간값 — 하루 kg ${med(F.map((r) => r.kgd)).toFixed(1)} · 평균 거리 ${med(F.map((r) => r.md)).toFixed(0)}칸 · 가장 먼 띠 ${med(F.map((r) => r.far))}칸 · 닿는 물 ${med(F.map((r) => r.km2)).toFixed(2)} km² · 왕복 몫 ${med(F.map((r) => r.rs)).toFixed(1)} %`);
L.push(`전체 ${rows.length}곳 중간값 — 왕복 몫 ${med(rows.map((r) => r.rs)).toFixed(1)} % · 닿는 물 ${med(rows.map((r) => r.km2)).toFixed(2)} km²`);
fs.writeFileSync(OUT, L.join('\n') + '\n'); console.log(L.slice(-2).join('\n'));
