// === server/fire-fuel.js — 플레이어의 불도 땔감을 먹는다 [T1565 · ★재민 판정 106 "나 — 넣은 만큼 타고 다 타면 꺼진다"] =====
//
// 순수 함수만(존 · 시계 · DB 를 모른다) — 존이 `rateOf`(그날 하루 땔감) 를 주입한다. 손잡이 `T1565_FIRE_FUEL`(끔 기본)은 존이 쥔다.
//
// ★불 곁 따뜻함 φ(d) — 타는 불 하나가 거리 d(px)의 몸에 주는 몫(0..1):  φ(d) = min(1, (R/d)²) · R = 100 px(지금 닿는 거리) · d = 0 → 1
//   몸의 추위 목표 t' = t + φ·(min(t, 0.05) − t) — `body.js` 의 T1518 `fireF` 줄 그대로(한 함수 · 두 벌 금지).
//   φ = 타는 플레이어 불 가운데 가장 큰 φ(가장 가까운 타는 불) · 불끼리 더하지 않는다.
//   d ≤ R: φ = 1 → 0.05(지금 값 그대로) · d > R: 복사열이 퍼지는 넓이(∝ d²)만큼 엷어진다 — 새 수 0(R · 0.05 · 거리 제곱뿐).
//   d = R 양쪽 값이 같고 |dφ/dd| ≤ 2/R(d = R 에서 가장 크다) — 계단 0 · 자르는 거리 없음.
//
// ★땔감 — 불 하나가 하루에 먹는 양 = econ 정본 `t1518FuelPC`(한 사람 하루 땔감 · 새 수 0) × 1. 단위 = econ 땔감 한 단 = 통나무(`wood`) 한 개.
//   시계 = 게임 날(소수) — 서버가 꺼진 동안은 게임 날이 안 가므로 안 탄다(T1034). 하루 안에서는 그날 값(`rateOf(정수 날)`)으로 곧게 탄다.
//   상태 = 건물 행 data 의 `fire: { fuel(단), at(게임 날) }` — 느리게(lazy) 센다: 볼 때 `burnTo` 로 지금까지 태운다.
'use strict';

const R_PX = 100;          // 지금 닿는 거리(`isNearCampfire` 의 반경) — 새 수 아님
const MAX_STEPS = 200000;  // 날 걸음 상한(고장난 rate 에 무한 루프 금지)

function phi(d, R) {
  const r = (R > 0) ? R : R_PX;
  if (!(d > 0)) return 1;
  if (d <= r) return 1;
  const q = r / d;
  return q * q;
}

// 지금(t · 게임 날)까지 태운다 → { fuel, at }. t <= at 이면 그대로. 다 타면 fuel 0 · at = 꺼진 때.
function burnTo(st, t, rateOf) {
  let fuel = +st.fuel > 0 ? +st.fuel : 0, at = Number.isFinite(+st.at) ? +st.at : t;
  if (!(fuel > 0)) return { fuel: 0, at };
  let n = 0;
  while (fuel > 0 && at < t && n++ < MAX_STEPS) {
    const day = Math.floor(at + 1e-12), end = Math.min(t, day + 1);
    const r = rateOf(day);
    if (!(r > 0)) { at = end; continue; }
    const need = r * (end - at);
    if (fuel > need) { fuel -= need; at = end; }
    else { at += fuel / r; fuel = 0; }
  }
  return { fuel, at };
}

// 꺼지는 때(게임 날) — 지금 상태 그대로 타면. 안 타면(fuel 0) at. 끝이 안 보이면 Infinity.
function outAt(st, rateOf) {
  let fuel = +st.fuel > 0 ? +st.fuel : 0, at = +st.at;
  if (!(fuel > 0)) return at;
  let n = 0;
  while (n++ < MAX_STEPS) {
    const day = Math.floor(at + 1e-12), end = day + 1;
    const r = rateOf(day);
    if (!(r > 0)) { at = end; continue; }
    const need = r * (end - at);
    if (fuel > need) { fuel -= need; at = end; }
    else return at + fuel / r;
  }
  return Infinity;
}

function isLit(st, t, rateOf) {
  if (!st) return false;
  const s = burnTo(st, t, rateOf);
  return s.fuel > 0;
}

// 땔감을 넣는다(통나무 units 개 = 단 units) — 지금까지 태운 뒤 얹는다(꺼졌으면 다시 붙는다).
function addFuel(st, units, t, rateOf) {
  const s = st ? burnTo(st, t, rateOf) : { fuel: 0, at: t };
  return { fuel: s.fuel + Math.max(0, +units || 0), at: Math.max(t, s.at) };
}

// 하루치(그날 식 값)가 든 것으로 — 이미 놓인 불 · 새로 놓은 불의 첫 상태.
function seedState(t, rateOf) { return { fuel: rateOf(Math.floor(t)), at: t }; }

// 꺼질 때까지 게임 시(1 게임 날 = 24 게임 시).
function hoursLeft(st, t, rateOf) {
  if (!st) return 0;
  const s = burnTo(st, t, rateOf);
  if (!(s.fuel > 0)) return 0;
  const o = outAt(s, rateOf);
  return Number.isFinite(o) ? Math.max(0, (o - t) * 24) : Infinity;
}

// 건물 data 에 넣고 뺄 꼴(소수 9자리 — 저장 · 되살림이 같은 값)
const _r9 = (x) => Math.round(x * 1e9) / 1e9;
function pack(st) { return { fuel: _r9(st.fuel), at: _r9(st.at) }; }

module.exports = { R_PX, phi, burnTo, outAt, isLit, addFuel, seedState, hoursLeft, pack };
