'use strict';
// (계측 자 · 제품 0) T1622 덧붙임 — 뒤집히는 상성마다 "왜" 한 줄의 재료: 짝 x ↔ y 를 끔 · 권고로 같은 씨에서 N판씩 돌려
//   편마다 첫 맞닿음(초) · 첫 꺾임(초) · 꺾이기 전에 죽은 몸 · 처음 맞고 죽기까지(초) · 끝에 꺾여 있던 몸 · 죽은 몸 · 이김 을 가운데로 낸다.
//   node 까닭.js [판수=16] [씨=1020,7,42] → 표_까닭.md
const fs = require('fs'), path = require('path');
const L = require('../T1549_2026-12-04/lib.js');
const N = +(process.argv[2] || 16), SEEDS = (process.argv[3] || '1020,7,42').split(',').map(Number);
const PAIRS = [['greataxe', 'pike'], ['pike', 'archer'], ['pike', 'slinger'], ['dagger', 'greataxe'], ['archer', 'slinger']];
const ARMS = [['끔', '끔', '끔'], ['권고', '다', 'k=0.45']];
const med = L.med;
function side(o, sd) {
  const U = o.U.filter((u) => u.side === sd); let firstRout = null, contact = null, deadBefore = 0, dead = 0, routEnd = 0; const ttk = [];
  for (const u of U) { const s = o.S.get(u);
    if (s.routAt != null && (firstRout == null || s.routAt < firstRout)) firstRout = s.routAt;
    if (s.tc != null && (contact == null || s.tc < contact)) contact = s.tc;
    if (s.td != null) { dead++; if (s.t1 != null) ttk.push(s.td - s.t1); }
    else if (u.routing) routEnd++; }
  for (const u of U) { const s = o.S.get(u); if (s.td != null && (firstRout == null || s.td < firstRout)) deadBefore++; }
  return { firstRout, contact, deadBefore, dead, routEnd, ttk: med(ttk) };
}
const out = [`# T1622 덧붙임 — 뒤집히는 상성의 까닭 재료(10 ↔ 10 · 줄 대형 · 씨 ${SEEDS.join(' · ')} × ${N}판 · x 가 A 편) · 칸 = 판들의 가운데`, '',
  '첫 꺾임 = 그 편에서 처음 꺾인(궤주) 몸의 초 · 꺾이기 전 죽음 = 그 편 첫 꺾임 전에 죽은 몸 수 · 맞고 죽기까지 = 처음 맞은 때 → 죽음(초) · 끝 꺾임 = 판 끝에 살아서 달아나는 몸 · 이김 = x 편 이긴 %', '',
  '| 짝 x ↔ y | 팔 | x 이김 % | 길이(초) | 첫 맞닿음 x · y | 첫 꺾임 x · y | 꺾이기 전 죽음 x · y | 맞고 죽기까지 x · y | 죽음 x · y | 끝 꺾임 x · y |',
  '|---|---|---|---|---|---|---|---|---|---|'];
const f = (v) => v == null ? '—' : (+v).toFixed(1);
for (const [x, y] of PAIRS) for (const [nm, mor, len] of ARMS) { L.setKnobs(mor, len);
  const A = [], B = [], secs = []; let w = 0, n = 0;
  for (const seed of SEEDS) for (let s = 0; s < N; s++) { n++;
    const o = L.fight({ A: { [x]: 10, form: 'line' }, B: { [y]: 10, form: 'line' } }, seed * 31 + s * 977 + 5, null, 300);
    if (o.win === 'A') w++; secs.push(o.secs); A.push(side(o, 'A')); B.push(side(o, 'B')); }
  const m = (arr, k) => med(arr.map((r) => r[k]));
  out.push(`| ${L.KO[x] || x} ↔ ${L.KO[y] || y} | ${nm} | ${Math.round(100 * w / n)} | ${f(med(secs))} | ${f(m(A, 'contact'))} · ${f(m(B, 'contact'))} | ${f(m(A, 'firstRout'))} · ${f(m(B, 'firstRout'))} | ${f(m(A, 'deadBefore'))} · ${f(m(B, 'deadBefore'))} | ${f(m(A, 'ttk'))} · ${f(m(B, 'ttk'))} | ${f(m(A, 'dead'))} · ${f(m(B, 'dead'))} | ${f(m(A, 'routEnd'))} · ${f(m(B, 'routEnd'))} |`);
}
fs.writeFileSync(path.join(__dirname, '표_까닭.md'), out.join('\n') + '\n');
console.log(out.join('\n'));
