// === server/fire-fuel.js — 플레이어의 불은 덩이로 땔감을 먹는다 [T1565 · 덧붙임 둘 · ★재민 판정 106 "나 — 넣은 만큼 타고 다 타면 꺼진다"] ===
//
// 순수 함수만(존 · 시계 · DB 를 모른다) — 존이 한 걸음의 일(`env`: ρ · D_지붕)을 준다. 손잡이 `T1565_FIRE_FUEL`(★T2113 부터 켬 기본 · `=0` 끔)은 존이 쥔다.
// 품목 표(q · τ · 출처)는 `fire-items.js` · 무게 m 은 `weights.js` — 여기는 식만.
//
//  1. 덩이의 열 E_i = m_i × q_i.                                              (m: weights.js · q: fire-items.js)
//  2. τ_i = 한 덩이가 다 탈 때까지(탄화 기준).                                  (fire-items.js 표 — 새 수는 이 표뿐)
//  3. 덩이 하나가 내는 열의 빠르기 e_k = (2/τ_i)·√(E_i·R_k)  (R_k = 남은 열) — 겉이 고른 빠르기로 물러나는 막대:
//     처음 2E_i/τ_i 에서 시간에 곧게 줄어 꼭 τ_i 에 0. 불꽃 · 숯불을 가르지 않는다(꺼지는 때를 식에 두지 않는다 · 계단 0).
//  4. P = Σ_k e_k (불에 든 덩이 전부 · MJ/h).
//  5. 불이 할 일 D = ρ·D_지붕 + (1−ρ)·D_한데 (MJ/h) · D_한데 = 19 kg ÷ 3.5 h × 14.7 = 79.8
//     (Henry, Büdel & Bazin 2018 "Towards an Understanding of the Costs of Fire" Quaternary International 493:96-105 — 손으로 먹이는 구덩이 불 잰 값).
//     D_지붕 = n × t1518FuelPC × 44.1 ÷ 24 (존이 셈 — `env.Dr`). n = max(1, Σ_j φ_j) (존이 셈).
//  6. dR_k/dt = −e_k·g · g = (1−ρ) + ρ·D_지붕/(P + D_지붕). 모든 덩이가 g 하나를 나눠 쓰므로 "탄 시계" u(du/dt = g)를 두면 덩이마다 닫힌 꼴:
//     √R_k(u) = √R_k(u₀) − (u−u₀)·√E_i/τ_i. 열 보존: 불이 낸 열 = 넣은 E 의 합(g 는 빠르기만 바꾼다 — 걸음 크기와 무관).
//     시간으로 풀기: 덩이가 죽는 때마다 P 가 u 에 곧게 줄므로 한 구간의 걸리는 시간 ∫du/g 가 닫힌 꼴(아래 `_segT`).
//  7. 불의 세기 s = P·g ÷ D.
//  8. 따뜻함 φ = min(1, s·(R/d)²) — 1차 φ(d) 의 d 를 d/√s 로(복사열 ∝ 1/d²). R = 100 px. 꺼진 불 = φ 0 = s → 0 의 극한.
'use strict';

const W = require('./weights');
const Items = require('./fire-items');

const R_PX = 100;                                  // 지금 닿는 거리(`isNearCampfire` 의 반경) — 새 수 아님
const D_OPEN = 19 / 3.5 * Items.Q_WOOD;            // MJ/h — Henry 2018 잰 값(19 kg ÷ 3.5 h × 14.7 MJ/kg = 79.8)
const E_WOOD_UNIT = W.kgOf('wood') * Items.Q_WOOD; // 통나무 한 단의 열(44.1 MJ) — D_지붕의 "한 단"

// 낱 품목의 (E, τ, c = √E/τ) — 처음 한 번만 센다
const _prop = {};
function prop(k) {
  let p = _prop[k];
  if (p) return p;
  const b = Items.BASE[k];
  if (!b) return null;
  const E = Items.heatOf(k, W.kgOf(k));
  p = _prop[k] = { E, tau: b.tau, c: Math.sqrt(E) / b.tau };
  return p;
}

// 따뜻함 φ(d, s) — 거리 d(px) · 불 세기 s. d = 0 → 1 · s ≤ 0 → 0(꺼짐).
function phi(d, s, R) {
  const r = (R > 0) ? R : R_PX;
  if (!(s > 0)) return 0;
  if (!(d > 0)) return 1;
  const v = s * (r / d) * (r / d);
  return v >= 1 ? 1 : v;
}

// ── 덩이 상태: [{ k, R }] (낱 품목 키 · 남은 열 MJ) ───────────────────────────────────────────
function heatSum(lumps) { let h = 0; for (const l of lumps) h += l.R; return h; }
function pOf(lumps) { let P = 0; for (const l of lumps) { const p = prop(l.k); if (p && l.R > 0) P += 2 * p.c * Math.sqrt(l.R); } return P; }
function dOf(env) { return env.rho * env.Dr + (1 - env.rho) * D_OPEN; }
function gOf(P, env) { return (1 - env.rho) + env.rho * env.Dr / (P + env.Dr); }
function sOf(lumps, env) { const P = pOf(lumps); return P > 0 ? P * gOf(P, env) / dOf(env) : 0; }

// 한 구간(P 가 P_a → P_b 로 u 에 곧게 줄 때 · dP = −2C du)의 걸리는 시간 ∫ du/g = (1/2C)∫(P+Dr)/(cP+Dr) dP (c = 1−ρ)
const _GL = [[0.0950125098376374, 0.1894506104550685], [0.2816035507792589, 0.1826034150449236], [0.4580167776572274, 0.1691565193950025], [0.6178762444026438, 0.1495959888165767],
  [0.7554044083550030, 0.1246289712555339], [0.8656312023878318, 0.0951585116824928], [0.9445750230732326, 0.0622535239386479], [0.9894009349916499, 0.0271524594117541]];
function _segT(Pa, Pb, C, env) {
  const dP = Pa - Pb;
  if (!(dP > 0)) return 0;
  const c = 1 - env.rho, Dr = Math.max(env.Dr, 1e-9);
  if (c >= 1e-3) return (dP / c - (env.rho * Dr / (c * c)) * Math.log1p(c * dP / (c * Pb + Dr))) / (2 * C);
  // c → 0(지붕이 다 덮음): 피적분이 매끈하다 — 16점 가우스 구적
  let sum = 0; const h = 0.5 * dP, m = Pb + h;
  for (const [x, w] of _GL) { sum += w * ((m + h * x + Dr) / (c * (m + h * x) + Dr)); sum += w * ((m - h * x + Dr) / (c * (m - h * x) + Dr)); }
  return sum * h / (2 * C);
}

// 걸리는 시간 dtH(시간)만큼 태운다 → { lumps(남은 것 · 새 배열), emitted(낸 열 MJ), used(쓴 시간 h — 다 타면 dtH 보다 작다) }
function burn(lumps, dtH, env) {
  const alive = [];
  for (const l of lumps) { const p = prop(l.k); if (p && l.R > 1e-12) alive.push({ k: l.k, s0: Math.sqrt(l.R), c: p.c, R0: l.R }); }
  const before = alive.reduce((a, l) => a + l.R0, 0);
  for (const l of alive) l.x = l.s0 / l.c;                    // 죽는 u(0 에서 잰)
  alive.sort((a, b) => a.x - b.x);
  let left = dtH, xc = 0, used = 0, i = 0;
  while (i < alive.length && left > 0) {
    let Pa = 0, C = 0;
    for (let j = i; j < alive.length; j++) { const l = alive[j]; Pa += 2 * l.c * (l.s0 - l.c * xc); C += l.c * l.c; }
    const X = alive[i].x - xc, Pb = Pa - 2 * C * X;
    const T = _segT(Pa, Math.max(0, Pb), C, env);
    if (T <= left) { left -= T; used += T; xc = alive[i].x; i++; while (i < alive.length && alive[i].x <= xc + 1e-15) i++; continue; }
    let lo = 0, hi = X;                                         // 이 구간 안에서 끝난다 — 걸리는 시간이 left 인 u 를 이분법으로
    for (let it = 0; it < 80; it++) { const mid = 0.5 * (lo + hi); if (_segT(Pa, Pa - 2 * C * mid, C, env) < left) lo = mid; else hi = mid; }
    xc += 0.5 * (lo + hi); used += left; left = 0;
  }
  const out = [];
  let after = 0;
  for (let j = i; j < alive.length; j++) { const l = alive[j], s = l.s0 - l.c * xc; if (s > 1e-9) { const R = s * s; out.push({ k: l.k, R }); after += R; } }
  return { lumps: out, emitted: before - after, used };
}

// 이대로 두면 꺼질 때까지 시간(h) — 새로 안 넣을 때. 이 env 가 그대로라는 가정.
function outH(lumps, env) { return burn(lumps, Infinity, env).used; }

// 덩이를 얹는다 — items = [{ k, n }](낱 품목 키 · 개수) · 한 덩이의 처음 R = E
function addLumps(lumps, items) {
  const out = lumps.slice();
  for (const it of items) { const p = prop(it.k); if (!p) continue; for (let i = 0; i < it.n; i++) out.push({ k: it.k, R: p.E }); }
  return out;
}

// 첫 땔감 = 모닥불 레시피의 통나무(놓을 때 쓴 그것) — recipe = { wood: 3, ... }
function seedLumps(recipe) {
  const items = [];
  for (const [k, v] of Object.entries(recipe || {})) if (k[0] !== '_' && typeof v === 'number' && Items.BASE[k]) items.push({ k, n: v });
  return addLumps([], items);
}

// 이름별로 묶어 보이기(불 창 · 우클릭) — [{ k, n }]
function groupBy(lumps) {
  const m = new Map();
  for (const l of lumps) m.set(l.k, (m.get(l.k) || 0) + 1);
  return Array.from(m, ([k, n]) => ({ k, n }));
}

// 건물 data 에 넣고 뺄 꼴(소수 9자리 — 저장 · 되살림이 같은 값)
const _r9 = (x) => Math.round(x * 1e9) / 1e9;
function pack(lumps) { return lumps.map((l) => [l.k, _r9(l.R)]); }
function unpack(arr) {
  const out = [];
  for (const e of arr || []) if (Array.isArray(e) && prop(e[0]) && Number.isFinite(+e[1]) && +e[1] > 0) out.push({ k: e[0], R: +e[1] });
  return out;
}
// 옛 꼴(단 수 `fuel` — 앞 걸음) → 통나무 덩이: 단 하나 = 통나무 하나(꽉 찬 덩이) · 남는 소수는 그 몫의 덩이 하나
function fromFuelUnits(fuel) {
  const f = +fuel > 0 ? +fuel : 0, whole = Math.floor(f + 1e-12), frac = f - whole;
  const out = [];
  for (let i = 0; i < whole; i++) out.push({ k: 'wood', R: prop('wood').E });
  if (frac > 1e-9) out.push({ k: 'wood', R: frac * prop('wood').E });
  return out;
}

module.exports = { R_PX, D_OPEN, E_WOOD_UNIT, prop, phi, heatSum, pOf, dOf, gOf, sOf, burn, outH, addLumps, seedLumps, groupBy, pack, unpack, fromFuelUnits };
