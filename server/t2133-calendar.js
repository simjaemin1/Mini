'use strict';
// === server/t2133-calendar.js — 존 자 작물 겉(T2133 · 2026-12-12) ===================================================
//   존 날(`zoneGameDay` · 1970 부터의 24분 날)로 심은 날 · 오늘을 넘기는 존(`zone.js`)이 작물 철을 물을 때 화면 달력(econ 날) 철로 묻게 한다.
//   날 인자는 모두 −off(존 날 − 화면 달력 날) · 날을 돌려주는 함수(`readyDay` · `vernalDay`)는 +off — 날 사이의 차 · 저장 도장은 무변.
//   손잡이 `T2133_ONE_CALENDAR`(zone.js · T2137 켬 기본 · `=0` 끔) 켬에서만 쓰인다. 마을(`villages.js`)은 econ 날로 같은 `crops` 를 부르므로 모듈 안을 밀지 않고 겉만 둔다.
//   겉에 없는 함수 · 상수는 원 모듈 그대로(프로토타입).
function wrapCrops(raw, offFn) {
  const f = Object.create(raw), o = () => (Math.round(+offFn()) || 0), sd = (d) => (d == null ? d : Number(d) - o());
  f.seasonOfDay = (d) => raw.seasonOfDay(sd(d));
  f.canSowOn = (id, d) => raw.canSowOn(id, sd(d));
  f.sowableOn = (d) => raw.sowableOn(sd(d));
  f.monthOf = (d) => raw.monthOf(sd(d));
  f.wildSeedAt = (cx, cy, d, ch) => raw.wildSeedAt(cx, cy, sd(d), ch);
  f.dormantAt = (id, d) => raw.dormantAt(id, sd(d));
  f.rainedOn = (d) => raw.rainedOn(sd(d));
  f.grownDays = (id, p, t) => raw.grownDays(id, sd(p), sd(t));
  f._grownDays0 = (id, p, t) => raw._grownDays0(id, sd(p), sd(t));
  f.isReady = (id, p, t) => raw.isReady(id, sd(p), sd(t));
  f.vernalDay = (id, p) => { const r = raw.vernalDay(id, sd(p)); return r == null ? r : r + o(); };
  f.readyDay = (id, p, m) => { const r = raw.readyDay(id, sd(p), m); return r == null ? r : r + o(); };
  f.daysToFirstHarvest = (d, m) => raw.daysToFirstHarvest(sd(d), m);
  f.__t2133 = raw;
  return f;
}
module.exports = { wrapCrops };
