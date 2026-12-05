'use strict';
// (계측 자) T1549 덧붙임 5 — 사람 흉내 봇(반응 시간 = 사람 0.25초 + 핑) ↔ NPC(몸의 한계 식). 봇은 NPC 와 같은 몸 · 같은 고르는 식 — 반응 시간 출처만 다르다(u._rtOver).
//   node 봇.js "<길이 값>" ... > 봇.jsonl
const L = require('./lib.js');
const N = +(process.env.N || 100), HUMAN = 0.25;
function duel(A, B, ping, seed) {
  const h = L.BC.createBattle({ terrain: 'plain', A: { form: 'line', units: A.map((t, i) => ({ type: t, x: 60, y: 65 + (i - (A.length - 1) / 2) * 3, face: 0 })) }, B: { form: 'line', units: B.map((t, i) => ({ type: t, x: 65, y: 65 + (i - (B.length - 1) / 2) * 3, face: Math.PI })) } }, { rng: L.mkRng(seed) });
  for (const u of h.units) if (u.side === 'A') u._rtOver = (HUMAN + ping / 1000) * (2 - L.BC.MRL0[u.type]) / (2 - L.BC.MRL0.spear);   // 같은 솜씨 — 사람 바탕 = 창(훈련된 병사) · 몸 솜씨만큼 늘고 준다(NPC 와 같은 몫)
  for (let t = 0; t < 3000 && !h.result; t++) h.step(0.1);
  return { win: (h.result && h.result.win) || '무', secs: h.ctx.tick };
}
const CASES = [
  ['같은 무기 · 같은 솜씨 — 창 ↔ 창', ['spear'], ['spear']],
  ['같은 무기 · 같은 솜씨 — 석검 ↔ 석검', ['dagger'], ['dagger']],
  ['같은 무기 · 같은 솜씨 — 민병 ↔ 민병', ['militia'], ['militia']],
  ['봇(창) ↔ 청동전사', ['spear'], ['champion']],
  ['봇 둘(창) ↔ 청동전사', ['spear', 'spear'], ['champion']],
];
for (const len of process.argv.slice(2)) { L.setKnobs('끔', len);
  for (const ping of [0, 50, 100]) for (const [nm, A, B] of CASES) { let w = 0, d = 0; const s = [];
    for (let i = 0; i < N; i++) { const o = duel(A, B, ping, 1020 * 7919 + i * 104729); if (o.win === 'A') w++; else if (o.win === '무') d++; s.push(o.secs); }
    console.log(JSON.stringify({ len, ping, nm, win: Math.round(100 * w / N), draw: Math.round(100 * d / N), secs: +L.med(s).toFixed(1) })); } }
