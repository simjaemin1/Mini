// === server/snow-foot.js — 눈 온 뒤 발길: 칸마다 다진 눈 [T1686 2026-12-06 · S3 · PM 결정 ① ②] ==================
//
// ★왜: T1673 표 — 칸마다 "눈이 온 뒤 밟은 수"를 아는 자리가 서버에 없었다(길 장부 `roads.js` 의 v 는 몇 달 치 닳음이라 눈을 모른다).
//   PM 결정 ①: **서버가 센다**(한 정본 — 창마다 같은 길 · 아침에 들어온 사람에게도 밤새 다닌 길이 보인다).
//   셈 자리는 이미 도는 발길 도장 `Roads.stampEntityPx`(플레이어 · 마을 몸 · 사냥꾼 · 캐러밴 · 행군) 곁이다 — 그 함수 머리가 이 모듈을 부른다
//   (`roads.setStepHook` · 길 장부 손잡이 `ENABLE_ROADS` 와 무관 — 길을 꺼도 눈 발길은 센다).
//
// ── ★식(PM 결정 ② — 밀도로) ──────────────────────────────────────────────────────────────
//   │ 항        │ 값                                         │ 어디서 왔나                                                       │
//   │ ρ₀        │ 100 kg/m³ (새 눈)                           │ `snow.js MM.RHO` — Niu & Yang 2007 ρnew(이미 있는 수)              │
//   │ ρ_c       │ 370 kg/m³ (다진 눈)                         │ 다진 눈 370–560 kg/m³ 의 아래 끝(T1673 표-먼저 ⓓ 출처 1 · 압축 눈 역학 총설) │
//   │ a         │ 0.045 (한 번 지날 때 칸 넓이 가운데 발이 누르는 몫) │ 신 바닥 0.27 × 0.11 m ≈ 0.03 m² × 칸(1 m)을 지나는 발자국 1.4(걸음 0.7 m) ÷ 칸 1 m² │
//   │ 한 걸음    │ ρ ← ρ + a · (ρ_c − ρ)                       │ 걸음마다 ρ_c 로 이어 다가간다(문턱 0 · 계단 0)                      │
//   │ n 걸음 뒤  │ ρ(n) = ρ_c − (ρ_c − ρ₀)(1 − a)ⁿ             │ 위 걸음을 n 번                                                     │
//   │ 깊이(T1686)│ d = 물 높이 ÷ ρ = d_풀밭 · ρ₀ / ρ(n)        │ 물(SWE)은 밟아도 그대로 — 눈은 얇아질 뿐 남는다(바닥 27 %)            │
//   │ ★b(T1963)  │ 0.03 (한 번 지날 때 칸에서 흩어져 사라지는 눈 몫) │ 재민 판정 122 "잦은 길만 흙이 드러남" — 신이 차 올리고 끌고 가는 눈. 길가 둔덕은 안 만든다(사라짐) │
//   │ 물(T1963)  │ W(n) = W_풀밭 · (1 − b)ⁿ                    │ 걸음마다 남은 눈의 b 가 흩어진다(문턱 0 · 계단 0 · n → ∞ 이면 0)      │
//   │ 깊이(T1963)│ d = d_풀밭 · ρ₀ / ρ(n) · (1 − b)ⁿ            │ 4번 0.61 · 10번 0.37 · 30번 0.13 · 100번 0.013(흙) — 아래 `depthRatio` │
//   │ 녹음       │ 지금 식 그대로(물 mm · 도일) — 새 항 0       │ 다진 칸도 같은 물 mm 가 같은 때 녹는다(밀도는 녹음에 안 든다)         │
//   │ 새 눈      │ 남은 물 W 위에 ΔW(ρ₀)가 얹힌다: 칸 깊이 비 r' = (W · r(n) + ΔW) / (W + ΔW) → n' = r 의 역 │ 다짐 · 흩어짐이 새 눈 몫만큼 풀린다(0 으로 뚝 끊지 않는다) · b = 0 이면 T1686 의 섞인 밀도 식과 같다 │
//   ⇒ (T1686) 흙은 녹음에서만 나왔다 — 발길은 깊이를 27 % 까지만 줄였다.
//   ⇒ ★(T1963 · 판정 122) 많이 밟힌 칸은 가장 깊은 날에도 흙빛 — 깊이 비가 밟은 수에 따라 이어서 0 으로 간다. 가끔 다닌 칸(몇 번)은 흰 채 조금 얇다.
//   ⇒ 그리기(클라)의 덮인 몫은 지금 식 tanh(4 · d ÷ h) 그대로 · d 만 위 깊이(얇은 다진 눈은 덮인 몫이 낮다 — 흙빛이 섞여 보인다).
//
// ── ★싣기(PM 결정 ①) — 화면 상자 한 칸 한 바이트 ──────────────────────────────────────────
//   상자 = 플레이어 칸 둘레 등각 마름모(화면 1400 × 900 px · 칸 다이아 64 × 32 px): u = dx − dy ∈ [−U, U] · v = dx + dy ∈ [−V, V] · u + v 짝(칸이 서는 자리)
//   차례 = v 오름 → u 오름. 바이트 = min(255, round(n)). 땅에 눈이 없거나 상자 안 발길이 다 0 이면 싣지 않는다(+0 B).
'use strict';

const RHO0 = require('./snow').MM.RHO;   // 100 — 새 눈(이미 있는 수)
const FOOT = Object.freeze({ RHO0, RHO_C: 370, A: 0.045, B: 0.03, U: 22, V: 28 });   // ★[T1963] B = 걸음마다 흩어져 사라지는 눈 몫(클라도 이 값을 welcome `snowSurf.foot` 으로 받는다)

function rhoOf(n) { return FOOT.RHO_C - (FOOT.RHO_C - FOOT.RHO0) * Math.pow(1 - FOOT.A, Math.max(0, n)); }
function nOfRho(rho) {
  if (!(rho > FOOT.RHO0)) return 0;
  if (rho >= FOOT.RHO_C) return 1e6;
  return Math.log((FOOT.RHO_C - rho) / (FOOT.RHO_C - FOOT.RHO0)) / Math.log(1 - FOOT.A);
}
/** 다진 칸 깊이 ÷ 옆 풀밭 깊이(1 → 0 · 이어짐 · ★[T1963] 흩어짐 (1 − b)ⁿ). */
function depthRatio(n) { const k = Math.max(0, n); return FOOT.RHO0 / rhoOf(k) * Math.pow(1 - FOOT.B, k); }
/** depthRatio 의 역(단조 줄어듦 · 이분법) — 새 눈 섞기에서 칸 깊이 비를 n 으로 되돌린다. */
function nOfRatio(r) {
  if (!(r < 1)) return 0;
  if (!(r > depthRatio(1e6))) return 1e6;
  let lo = 0, hi = 1; while (depthRatio(hi) > r && hi < 1e6) hi *= 2;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (depthRatio(m) > r) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
/** 상자 칸 차례 — 클라와 같은 식(사본은 `10-r1-terrain.js _t1686Box`). cb(dx, dy, i). */
function eachBox(cb) {
  let i = 0;
  for (let v = -FOOT.V; v <= FOOT.V; v++) for (let u = -FOOT.U; u <= FOOT.U; u++) {
    if ((u + v) & 1) continue;
    cb((u + v) / 2, (v - u) / 2, i++);
  }
  return i;
}
const BOX_N = eachBox(() => {});

/**
 * deps: { zoneId, cellsW, cellsH, mod (snow.mm — at · accOf · meltOf), day() (게임일), cmNow() (지금 깊이 cm — e2e 세움 문을 따른다), db (world_meta) }
 */
function make(deps) {
  const W = deps.cellsW, H = deps.cellsH, M = deps.mod;
  const S = { m: new Map(), day: null, dirty: false, steps: 0 };
  const KEY = `${deps.zoneId}#t1686-snowfoot`;
  function _roll(day) {
    if (S.day === null) { S.day = day; return; }
    while (S.day < day) {
      const d = S.day;
      if (S.m.size) {
        const W0 = M.at(d), rem = Math.max(0, W0 - M.meltOf(d)), dW = M.accOf(d);
        if (!(rem + dW > 0)) S.m.clear();          // 눈이 다 녹았다 — 발길도 없다(흙)
        else if (dW > 0) {                          // 새 눈 — 다짐이 새 눈 몫만큼 풀린다
          for (const [k, n] of S.m) {
            const n2 = nOfRatio((rem * depthRatio(n) + dW) / (rem + dW));   // ★[T1963] 칸 깊이 = 남은 눈(다짐 · 흩어짐) + 새 눈(ρ₀)
            if (n2 < 1e-3) S.m.delete(k); else S.m.set(k, n2);
          }
        }
        S.dirty = true;
      }
      S.day = d + 1;
    }
  }
  function step(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= W || cy >= H) return;
    const day = deps.day();
    if (S.day !== day) _roll(day);
    if (!(deps.cmNow() > 0)) return;              // 땅에 눈이 없다 — 셀 것이 없다
    const k = cy * W + cx;
    S.m.set(k, Math.min(1e6, (S.m.get(k) || 0) + 1)); S.dirty = true; S.steps++;
  }
  function stepEntityPx(ent, x, y) {
    const cx = (x / 32) | 0, cy = (y / 32) | 0, k = cy * W + cx;
    if (ent._sfK === k) return;
    ent._sfK = k;
    step(cx, cy);
  }
  function nAt(cx, cy) { return S.m.get(cy * W + cx) || 0; }
  /** 화면 상자 한 바이트 — 실을 것이 없으면 null(+0 B). */
  function box(cx, cy) {
    if (!S.m.size || !(deps.cmNow() > 0)) return null;
    const b = Buffer.alloc(BOX_N); let any = false;
    eachBox((dx, dy, i) => { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= H) return; const n = S.m.get(y * W + x); if (n) { const q = Math.min(255, Math.round(n)); if (q) { b[i] = q; any = true; } } });
    return any ? { c: [cx, cy], b: b.toString('base64') } : null;
  }
  function dayTick() { _roll(deps.day()); }
  function save() {
    if (!deps.db || !S.dirty) return false;
    const a = []; for (const [k, n] of S.m) a.push(k, +n.toFixed(3));
    try { deps.db.upsertWorldMeta(KEY, JSON.stringify({ day: S.day, m: a }), S.day | 0); S.dirty = false; return true; } catch (e) { return false; }
  }
  /** ★[T1980] 세계 저장 묶음(`t742Bind`) 칸 — 장부를 그 순간 그대로(n 은 끝자리까지 · 옛 행 `save` 는 소수 셋째 자리). */
  function dump() { const a = []; for (const [k, n] of S.m) a.push(k, n); return { day: S.day, m: a }; }
  function restore(o) {
    if (!o || !Array.isArray(o.m)) return -1;
    S.m.clear(); for (let i = 0; i + 1 < o.m.length; i += 2) S.m.set(o.m[i], o.m[i + 1]); S.day = (o.day === null || o.day === undefined) ? null : o.day; S.dirty = false; _roll(deps.day());
    return S.m.size;
  }
  function load() {
    if (!deps.db) return 0;
    let row = null; try { row = deps.db.getWorldMeta(KEY); } catch (e) { row = null; }
    if (!row) return 0;
    try { const o = JSON.parse(row.data); S.m.clear(); for (let i = 0; i + 1 < o.m.length; i += 2) S.m.set(o.m[i], o.m[i + 1]); S.day = o.day; _roll(deps.day()); } catch (e) { return 0; }
    return S.m.size;
  }
  return { step, stepEntityPx, nAt, box, dayTick, save, load, dump, restore, size: () => S.m.size, steps: () => S.steps, _S: S };
}

module.exports = { FOOT, rhoOf, nOfRho, nOfRatio, depthRatio, eachBox, BOX_N, make };
