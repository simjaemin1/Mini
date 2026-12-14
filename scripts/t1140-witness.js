#!/usr/bin/env node
// === scripts/t1140-witness.js — T1140 ③-나 `T1140_LIFE_REQ` 같은 값 증인 (러너 밖 · 서버 0 · 세계 0) ===============================
//   ⓓ [③-나 `T1140_LIFE_REQ`] 켬 `_fishingMod()` 는 `require('./fishing')` 와 같은 객체 · `_tripDayMs()` 같은 수
//   ★[T1922] ⓐ ⓑ ⓒ ⓔ(③-다 `T1140_STUCK_INLINE` · ③-가 `T1140_HOT_ORDER` — 효과 0 손잡이)는 손잡이와 함께 걷음 · ⓓ 만 남는다
// 실행: node scripts/t1140-witness.js
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x != null ? '  ' + x : '')); };
const fnSrc = (S, name) => { const i = S.indexOf(`function ${name}(`); if (i < 0) throw new Error('없음 ' + name); const j = S.indexOf('\n}\n', i); return S.slice(i, j + 2); };
const lineSrc = (S, name) => { const i = S.indexOf(`function ${name}(`); if (i < 0) throw new Error('없음 ' + name); return S.slice(i, S.indexOf('\n', i) + 1); };
console.log('\n=== T1140 ③-나 같은 값 증인 ===');
// ⓓ require 한 번 — 작업본 villages.js 의 두 함수를 글자째 떠서 같은 require(서버 폴더 기준)로 돌린다
{
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const req = require('module').createRequire(path.join(ROOT, 'server', 'villages.js'));
  const mk = (on, trip) => new Function('require', 'const T1140_LIFE_REQ = ' + on + ', T627_TRIP_DAY = ' + trip + '; const state = { dayMs: 4000 }; let _t1140Fish; ' + lineSrc(V, '_zc720').replace(/^/, 'let _zc720m = null;\n') + fnSrc(V, '_fishingMod') + fnSrc(V, '_tripDayMs') + '\nreturn { fish: _fishingMod, trip: _tripDayMs };')(req);
  const F = req('./fishing'), W = req('./zone-config').WORLD;
  let good = true; const seen = [];
  for (const trip of [true, false]) { const on = mk(true, trip), off = mk(false, trip);
    const a1 = on.fish(), a2 = on.fish(), b1 = off.fish();
    good = good && a1 === F && a2 === F && b1 === F && Object.is(on.trip(), off.trip()) && Object.is(on.trip(), trip ? ((W && W.dayLengthMs) || 4000) : 4000);
    seen.push(on.trip()); }
  ok(good, 'ⓓ [③-나] 켬 `_fishingMod()` = `require(\'./fishing\')` 같은 객체(두 번 다) · `_tripDayMs()` 켬 = 끔 = 정본 식', '하루 ' + seen.join(' · '));
}
console.log(`\n=== ${pass} 통과 / ${fail} 실패 ===\n`);
process.exit(fail ? 1 : 0);
