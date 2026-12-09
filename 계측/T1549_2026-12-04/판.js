'use strict';
// (계측 자) T1549 본문 판 — 길(㉠ k · ㉡ dir · ㉢ dir + k) × 값 × 사기 팔(끔 · 가 · 다). 줄마다 JSON 한 줄.
//   node 판.js "<사기>|<길이 값>" ... > 판.jsonl   (길이 값 '끔' = 손잡이 없음)
const L = require('./lib.js');
const NB = +(process.env.NB || 20), NS = +(process.env.NS || 100), NM = +(process.env.NM || 10);
for (const arg of process.argv.slice(2)) {
  const [mor, len] = arg.split('|'); L.setKnobs(mor, len);
  const t0 = Date.now(); const row = { mor, len };
  const big = L.BIG.map(([nm, spec]) => ({ nm, ...L.many(spec, NB, null) }));
  row.big = big;
  row.scenes = L.SCENES.map(([nm, spec, hp]) => ({ nm, ...L.many(spec, /20|40/.test(nm) ? NB : 50, hp) }));
  row.solo = [1, 0.9, 0.7, 0.55, 0.4].map((hp) => { let die = 0; for (let s = 0; s < NS; s++) { const o = L.fight({ A: { militia: 1, form: 'line' }, B: { dagger: 1, form: 'line' } }, 104729 * s + 1020, hp); if (o.U[0].hp <= 0) die++; } return Math.round(200 * die / NS); });
  if (NM > 0) row.M = L.matchup(NM);
  row.ms = Date.now() - t0;
  console.log(JSON.stringify(row));
}
