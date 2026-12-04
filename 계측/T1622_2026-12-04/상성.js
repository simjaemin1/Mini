'use strict';
// (계측 자 · 제품 0) T1622 할 일 3 — 상성 씨 셋 × 32판: T1549 뒤집힘 여섯 + T1462 창 ↔ 궁 = 7 짝 · 팔 {끔 · 권고(사기 다 + k=0.45)}.
//   node 상성.js [판수=32] [씨 쉼표=1020,7,42] → 표_상성.md · 상성.json   (lib.js 의 fight/flips 규칙 그대로 — 씨만 인자: 싸움 씨 = 씨*31 + 판*977 + 5 · 1020 은 T1549 와 같다)
const fs = require('fs'), path = require('path');
const L = require('../T1549_2026-12-04/lib.js');
const N = +(process.argv[2] || 32), SEEDS = (process.argv[3] || '1020,7,42').split(',').map(Number);
const PAIRS = [['greataxe', 'pike'], ['pike', 'archer'], ['pike', 'slinger'], ['greataxe', 'archer'], ['dagger', 'greataxe'], ['archer', 'slinger'], ['spear', 'archer']];
const ARMS = [['끔', '끔', '끔'], ['권고', '다', 'k=0.45']];
const cell = (x, y, seed) => { let w = 0; for (let s = 0; s < N; s++) { const o = L.fight({ A: { [x]: 10, form: 'line' }, B: { [y]: 10, form: 'line' } }, seed * 31 + s * 977 + 5, null, 300); if (o.win === 'A') w++; } return Math.round(100 * w / N); };
const R = {}; const t0 = Date.now();
for (const [nm, mor, len] of ARMS) { L.setKnobs(mor, len); R[nm] = {};
  for (const seed of SEEDS) { R[nm][seed] = {}; for (const [x, y] of PAIRS) { const a = cell(x, y, seed), b = cell(y, x, seed); R[nm][seed][x + '|' + y] = { xy: a, yx: b, dom: (a + 100 - b) / 2 }; } } }
const KO = L.KO; const rows = []; const J = [];
for (const [x, y] of PAIRS) { const k = x + '|' + y; const cells = [], fl = [];
  for (const seed of SEEDS) { const a = R['끔'][seed][k].dom, b = R['권고'][seed][k].dom; const f = (a - 50) * (b - 50) < 0 && Math.abs(a - 50) >= 10; fl.push(f);
    cells.push(`${Math.round(a)} → ${Math.round(b)}${f ? ' ✗뒤집힘' : ''}`); }
  const n = fl.filter(Boolean).length; const verdict = n === SEEDS.length ? '늘 뒤집힘' : n === 0 ? '안 뒤집힘' : `흔들림(${n}/${SEEDS.length})`;
  const mean0 = SEEDS.reduce((s, sd) => s + R['끔'][sd][k].dom, 0) / SEEDS.length, mean1 = SEEDS.reduce((s, sd) => s + R['권고'][sd][k].dom, 0) / SEEDS.length;
  rows.push(`| ${KO[x]} ↔ ${KO[y]} | ${cells.join(' | ')} | ${Math.round(mean0)} → ${Math.round(mean1)} | ${verdict} |`); J.push({ pair: k, perSeed: cells, verdict, mean: [mean0, mean1] }); }
const out = [`# T1622 할 일 3 — 상성 씨 ${SEEDS.join(' · ')} × ${N}판 (10 ↔ 10 · A 이김 평균 dom = (A→B + 100 − B→A)/2 · 끔 → 권고 · 뒤집힘 = 50 을 사이에 두고 갈리고 끔 쪽이 50 에서 10 이상)`,
  '', `권고 = 사기 팔 다(\`self,nodesp,wound,nocommit,instant,breaknow\`) + \`T1549_FIGHT_LEN=k=0.45\` · 끔 = 둘 다 없음 · 판 ${((Date.now() - t0) / 1000).toFixed(0)}초`, '',
  `| 짝 | ${SEEDS.map((s) => '씨 ' + s).join(' | ')} | 씨 평균 | 판정 |`, `|---|${'---|'.repeat(SEEDS.length + 2)}`, ...rows,
  '', `**늘 뒤집힘 ${J.filter((j) => j.verdict === '늘 뒤집힘').length}/${PAIRS.length}** · 흔들림 ${J.filter((j) => /흔들림/.test(j.verdict)).length}/${PAIRS.length} · 안 뒤집힘 ${J.filter((j) => j.verdict === '안 뒤집힘').length}/${PAIRS.length}`, ''];
fs.writeFileSync(path.join(__dirname, '표_상성.md'), out.join('\n')); fs.writeFileSync(path.join(__dirname, '상성.json'), JSON.stringify({ N, SEEDS, R, J }));
console.log(out.slice(0, 14).join('\n'));
