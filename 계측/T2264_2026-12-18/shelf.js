// T2264 덧(제품 0) — 구운 작은 물고기 · 날 물고기 · 말린 물고기가 신선(0.6) 밑으로 내려가기까지 게임 날 · 실제 분
//   철 넷(1 · 4 · 7 · 10월 15일 낮 12시에 얻음) × 자리(서버 `PLACES` — 몸에 지님(밖) · 실내 바닥 · 상자 · 실내 상자)
//   서버 함수 그대로: `Spoil.exposureAt`(누적 노출 = 날씨 정본 기온 → Q10 속도 × 자리 seal · damp) · `Spoil.freshnessOf` · 달력 `calendar.dayOf`
//   실행: node 계측/T2264_2026-12-18/shelf.js [구운 물고기 id] [날 물고기 id]
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const Spoil = require(path.join(ROOT, 'server', 'spoil.js'));
const Cal = require(path.join(ROOT, 'server', 'calendar.js'));
const W = require(path.join(ROOT, 'server', 'weather.js'));
const G = process.argv[2] || 'grilled_crucian', RAW = process.argv[3] || 'fish_crucian';
const DRY = (() => { const r = Spoil.PRESERVE.dry_fish; if (!r) return 'dried_fish'; const o = Spoil.resolveFrom(r, { [RAW]: 1 }); return o.out || 'dried_fish'; })();
const DAY_MIN = 24;   // 게임 하루 = 실제 24분(존 `VILLAGE_DAY_MS` 기본)
const places = ['carry', 'indoor', 'chest', 'chest_in'];
const months = [1, 4, 7, 10];
const daysTo = (item, t0, place) => {
  const P = Spoil.placeOf(place), lot = { d: Math.floor(t0), n: 1, e: 0, t: t0, m: P.seal, w: P.damp };
  const f = (x) => Spoil.freshnessOf(item, Spoil.exposureAt(lot, t0 + x, 0));
  let hi = 1 / 64; while (f(hi) >= Spoil.FRESH_AT && hi < 4000) hi *= 2;
  let lo = 0; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) >= Spoil.FRESH_AT) lo = m; else hi = m; }
  return hi;
};
const out = { items: { grilled: G, raw: RAW, dried: DRY }, shelf: { [G]: Spoil.shelfOf(G), [RAW]: Spoil.shelfOf(RAW), [DRY]: Spoil.shelfOf(DRY) }, FRESH_AT: Spoil.FRESH_AT, refC: Spoil.refC(), rows: [] };
for (const mo of months) {
  const t0 = Cal.dayOf(2, mo, 15) + 0.5;
  const tC = { noon: +W.tempAt(Math.floor(t0), false, 0).toFixed(1), night: +W.tempAt(Math.floor(t0), true, 0).toFixed(1) };
  const row = { month: mo, day: t0, tC, rate: {} };
  for (const pl of places) {
    const P = Spoil.placeOf(pl);
    row.rate[pl] = +(Spoil.dayExposure(Math.floor(t0), 0, P.damp) * P.seal).toFixed(3);
    for (const it of [G, RAW, DRY]) { const d = daysTo(it, t0, pl); (row[it] = row[it] || {})[pl] = { days: +d.toFixed(2), min: Math.round(d * DAY_MIN) }; }
  }
  out.rows.push(row);
}
console.log(JSON.stringify(out, null, 1));
