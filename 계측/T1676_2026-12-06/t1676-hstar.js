'use strict';
// T1676 덧붙임 하나 — 판 ⓑ(reach-free)의 t1217Stat().samples 에서 마을별 h*(kg 물고기/시) 가운데 · 폭(10 ~ 90 %) · 멈춘 까닭 수
// node t1676-hstar.js <eat-b-1020.json> [out.json]
const fs = require('fs');
const [EAT, OUT] = process.argv.slice(2);
const j = JSON.parse(fs.readFileSync(EAT, 'utf8')), t = j.t1217 || {};
const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const by = {};
for (const r of t.samples || []) { if (!('hStar' in r)) continue; (by[r.v] = by[r.v] || { h: [], kgH: [], s01: [], why: {} }); const B = by[r.v]; if (r.hStar != null) B.h.push(r.hStar); if (r.kgH != null) B.kgH.push(r.kgH); B.s01.push(r.s01); B.why[r.why] = (B.why[r.why] || 0) + 1; }
const rows = Object.keys(by).sort().map((v) => { const B = by[v]; return { v, n: B.h.length, med: q(B.h, 0.5), p10: q(B.h, 0.1), p90: q(B.h, 0.9), kgHmed: q(B.kgH, 0.5), s01med: q(B.s01, 0.5), why: B.why, cnt: (t.t1676 || {})[v] || null }; });
const all = [].concat(...Object.values(by).map((B) => B.h));
const res = { lastDay: j.lastDay, all: { n: all.length, med: q(all, 0.5), p10: q(all, 0.1), p90: q(all, 0.9) }, rows };
if (OUT) fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log('마을 | 표본 | h* 가운데 | 10 % | 90 % | 그때 kg/시 가운데 | s01 가운데 | 멈춘 까닭');
for (const r of rows) if (/^어촌/.test(r.v)) console.log([r.v, r.n, r.med && r.med.toFixed(2), r.p10 && r.p10.toFixed(2), r.p90 && r.p90.toFixed(2), r.kgHmed && r.kgHmed.toFixed(2), r.s01med && r.s01med.toFixed(3), JSON.stringify(r.cnt || r.why)].join(' | '));
console.log('전체', JSON.stringify(res.all));
