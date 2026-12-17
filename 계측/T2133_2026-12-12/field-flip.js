#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2133 덧 · 제품 0) 끔 세계에서 심긴 플레이어 밭이 손잡이를 켠 순간 어떻게 되나 — 존 밭 정산(`_cropSettle`)과 같은 문을 날마다 부른다.
//   심은 날 p = 존 날 1,248,237(봇 판 addon-src 의 밭 두 칸 그대로 · 화면 달력 날 0 = 3월 1일 · 존 자로는 가을).
//   끔 = 원 `crops` · 마을 상태기를 존 날로 · 켬 = off 1,248,237 을 뺀 날로(zone.js `_t2133Ent` · `wrapCrops` 와 같은 셈).
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const Crops = require(path.join(ROOT, 'server/crops')), W = require(path.join(ROOT, 'server/t2133-calendar'));
const V = require(path.join(ROOT, 'server/villages'));
const P = 1248237, K = 1248237;
const out = [];
for (const crop of ['lettuce', 'barley']) for (const arm of ['off', 'on']) {
  const o = arm === 'on' ? K : 0, C = arm === 'on' ? W.wrapCrops(Crops, () => K) : Crops;
  const e = { c: crop, p: P, td: P, w: P, wd: 0, ps: 0, q: 1 };
  let ready = null, dorm = 0, first = null, qAtReady = null;
  for (let t = P + 1; t <= P + 600; t++) {
    e.p -= o; e.td -= o; e.w -= o; V.cropDayTick(e, false, t - o, 'x'); e.p += o; e.td += o; e.w += o;
    if (C.dormantAt(crop, t)) { dorm++; if (first == null) first = t - P; }
    if (ready == null && C.isReady(crop, P, t)) { ready = t - P; qAtReady = +e.q.toFixed(3); }
  }
  const row = { crop, arm, season: C.seasonOfDay(P), readyAfter: ready, readyDayCal: ready != null ? require(path.join(ROOT, 'server/events')).calendarOf(ready).label : null, dormantDays600: dorm, qAtReady, firstDormant: first, q: +e.q.toFixed(3), pest: e.ps };
  out.push(row); console.log(JSON.stringify(row));
}
require('fs').writeFileSync(process.argv[2] || '/dev/null', JSON.stringify(out, null, 1));
process.exit(0);
