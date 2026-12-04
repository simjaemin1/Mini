'use strict';
// (계측 자 · 제품 0) T1622 할 일 5 — 봇(사람 흉내 · 반응 0.25초 + 핑) ↔ NPC. T1549 봇.js 와 같은 짝 · 같은 식 — 사기 팔 · 씨 · 판수가 인자다.
//   node 봇2.js [판수=100] [씨 쉼표=1020] → 표_봇2.md · 봇2.json
//   ★T1549 표_봇.md 의 사기 팔 = **끔**(봇.js 가 `L.setKnobs('끔', len)` 로 박았다 · `T1462_MORALE` 미설정).
//   ★길이 값 `dir,k=0.45`: `dir` 없이는 봇의 `_rtOver`(반응 시간 + 핑)가 안 쓰여 핑 0 · 50 · 100 이 똑같다(PM 판단 — dir 켬).
const fs = require('fs'), path = require('path');
const L = require('../T1549_2026-12-04/lib.js');
const N = +(process.argv[2] || 100), SEEDS = (process.argv[3] || '1020').split(',').map(Number), HUMAN = 0.25, PINGS = [0, 50, 100];
const LEN = 'dir,k=0.45';
const ARMS = [['끔 + dir,k=0.45 (= T1549 표_봇 조건)', '끔'], ['다 + dir,k=0.45 (권고)', '다']];
function duel(A, B, ping, seed) {
  const h = L.BC.createBattle({ terrain: 'plain', A: { form: 'line', units: A.map((t, i) => ({ type: t, x: 60, y: 65 + (i - (A.length - 1) / 2) * 3, face: 0 })) }, B: { form: 'line', units: B.map((t, i) => ({ type: t, x: 65, y: 65 + (i - (B.length - 1) / 2) * 3, face: Math.PI })) } }, { rng: L.mkRng(seed) });
  for (const u of h.units) if (u.side === 'A') u._rtOver = (HUMAN + ping / 1000) * (2 - L.BC.MRL0[u.type]) / (2 - L.BC.MRL0.spear);
  for (let t = 0; t < 3000 && !h.result; t++) h.step(0.1);
  return { win: (h.result && h.result.win) || '무', secs: h.ctx.tick };
}
const CASES = [['창 ↔ 창', ['spear'], ['spear']], ['석검 ↔ 석검', ['dagger'], ['dagger']], ['민병 ↔ 민병', ['militia'], ['militia']], ['봇(창) ↔ 청동전사', ['spear'], ['champion']], ['봇 둘(창) ↔ 청동전사', ['spear', 'spear'], ['champion']]];
const R = [];
for (const [an, mor] of ARMS) { L.setKnobs(mor, LEN);
  for (const seed of SEEDS) for (const [nm, A, B] of CASES) { const row = { arm: an, seed, nm, win: {}, secs: {} };
    for (const ping of PINGS) { let w = 0; const s = []; for (let i = 0; i < N; i++) { const o = duel(A, B, ping, seed * 7919 + i * 104729); if (o.win === 'A') w++; s.push(o.secs); } row.win[ping] = Math.round(100 * w / N); row.secs[ping] = +L.med(s).toFixed(1); }
    R.push(row); } }
const out = [`# T1622 할 일 5 — 봇(같은 솜씨 · 반응 0.25초 + 핑) ↔ NPC · 봇 이김 %(${N}판 · 씨 ${SEEDS.join(' · ')} · 길이 값 \`${LEN}\`)`, '',
  '**T1549 표_봇.md 의 사기 팔 = 끔**이었다(`봇.js` 에 `L.setKnobs(\'끔\', len)` 로 박힘 — 보고에도 안 적혔다). 아래는 같은 짝을 (가) 사기 팔 끔 + `dir,k=0.45`(= T1549 표_봇 조건)와 (나) 사기 팔 다 + `dir,k=0.45`(권고) 로 한 번 더.',
  '핑이 효과를 가지려면 `dir` 이 켜져 있어야 한다(없으면 `_rtOver` 가 안 쓰임 — 핑 0 · 50 · 100 이 같다). 권고 값의 `k=0.45` 만으로 돌리면 세 핑이 같아진다.', '',
  '| 사기 팔 · 길 | 씨 | 짝 | 핑 0 | 핑 50 | 핑 100 | 싸움 길이(핑 50) |', '|---|---|---|---|---|---|---|', ...R.map((r) => `| ${r.arm} | ${r.seed} | ${r.nm} | ${r.win[0]} % | ${r.win[50]} % | ${r.win[100]} % | ${r.secs[50]}초 |`), ''];
fs.writeFileSync(path.join(__dirname, '표_봇2.md'), out.join('\n')); fs.writeFileSync(path.join(__dirname, '봇2.json'), JSON.stringify(R));
console.log(out.slice(6, 16).join('\n'));
