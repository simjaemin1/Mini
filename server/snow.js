// === server/snow.js — 적설: **세계가 겨울을 안다** [T487 2026-09-28] ======================
//
// ★재민 실기 09-28: *"지금 겨울에도 전혀 티가 안 나서 겨울인지 직관적으로 안 느껴진다."*
//   있던 겨울 신호는 달력 배지 · 날씨 배지 한 낱말 · 밤에만 그려지는 눈발이 전부였고
//   **땅에 남는 것이 없었다.** 눈이 와도 다음 프레임이면 없던 일이 된다.
//   ⇒ 이 모듈이 적설을 **세계 상태**로 세운다: 그림이 아니라 값이다(관측자와 무관하다).
//
// ★★새 수 0 — 재료는 전부 **이미 있는 정본**이다(읽기만 · `weather.js` 무수정 · T484 자리 무접촉):
//   `precipAt(day)`  그날의 강수 강도(0..1 · T98 · 앵커 = 기상청 부여 평년 강수일수)
//   `tempAt(day, night)`  그날 낮/밤 기온(℃ · econ `temperatureAt` + 편차 + 일교차)
//   그리고 **물의 상변화 0℃** — 세계 규칙이 아니라 물리다(T93 이 눈/비를 가른 그 문턱).
//
// ── ★유도식 표 (카드 ① "계수는 0℃·하루 1 눈금에서 유도") ──────────────────────────
//   │ 항            │ 값                          │ 어디서 왔나                                  │
//   │ 문턱 T₀       │ 0℃                          │ 물의 어는점(물리) · 37-r1-weather 눈/비 문턱   │
//   │ 한 걸음 Δt    │ 1 게임일                    │ 카드 "하루 한 번" · 존 게임일 경계(결산 문)     │
//   │ 눈금          │ snow 0..1 (1 = 땅이 다 덮임) │ 카드 "상한 1" — 강수 강도와 **같은 눈금**       │
//   │ 쌓임(d)       │ precipAt(d)                 │ 그날 밤 기온 < T₀ 일 때만 · 강도 **그대로**      │
//   │ 녹음 계수 k   │ 1 눈금 / (1℃ · 1일)          │ 단위 셋이 전부 1 — "0℃ 위 1℃ 로 하루면 한 눈금" │
//   │ 녹음(d)       │ k · max(0, T낮(d) − T₀) · Δt │ ℃ 비례(도일법 degree-day 의 꼴)               │
//   ⇒ 계수 k 는 **고른 수가 아니다**: 눈금·℃·일이 각각 제 단위 1 일 때의 값이라 곱하면 1 이다.
//     (실세계의 도일 계수를 들이면 그게 새 수다 — 이 카드는 그 길을 안 간다.)
//
// ── ★순서 — 게임일 하나 안에서 **낮이 먼저, 밤이 나중**이다 ─────────────────────────
//   `zone-config.isNight` = 위상 0.7 초과(`dayPhaseRatio`) ⇒ 하루 = 낮(0~0.7) 다음 밤(0.7~1).
//   ⇒ 날 d 의 결산(d → d+1 경계)은 ⓐ 그날 낮이 녹이고 ⓑ 그날 밤이 쌓는다:
//        S(d+1) = min(1, max(0, S(d) − 녹음(d)) + 쌓임(d))        S(0) = 0 (세계가 난 날 · 봄 첫날)
//   S(d) 는 **날 d 내내 보이는 값**이다(하루 한 번 바뀐다). 눈 온 밤의 다음 아침이 하얗고,
//   그날 낮 기온이 영상이면 다음 결산에서 녹는다.
//
// ── ★결정론 · 관측자 무관 ───────────────────────────────────────────────────────
//   재료가 전부 **절대 게임일의 순수 함수**라 S(d) 도 d 의 순수 함수다(씨앗이 같으면 어느 존·어느 재시작이든 같다).
//   ⇒ 저장할 것이 없다: 존이 날 D 에 처음 물으면 0 일부터 재생하고(수천 걸음 · ms 단위),
//     그 뒤로는 하루에 **한 걸음**씩 민다(메모). 재생과 한 걸음씩 민 값은 **같은 식 같은 순서**라 비트까지 같다.
//   ⚠날짜가 뒤로 가면(하네스 시계) 0 일부터 다시 재생한다 — 느려질 뿐 답은 같다.
//
// ★이 파일에 **손잡이가 없다.** 켜고 끄는 것은 `zone.js` 의 `T487_SNOW` 하나다(카드 "손잡이 하나").
//
// ── ★★[T500 2026-09-28] 서리 — "밤 tempC < 0 ∧ snow = 0 인 아침 지면 흰 기미 · 첫 낮에 사라짐" ──
//   재료는 위 적설과 **같은 셋**이다(두 기온 · 어는점 T₀ · 녹음 계수 k = 1) — 새 수 0 · 새 문턱 0(0℃ 하나).
//   │ 항            │ 값                                        │ 어디서 왔나                                 │
//   │ 맺힘 조건      │ T밤(d) < T₀ ∧ S(d+1) = 0                  │ 카드 "밤 tempC < 0 ∧ snow = 0 인 아침"        │
//   │ 양 F₀(d)      │ (T₀ − T밤(d)) / (T낮(d) − T밤(d))  · 0..1  │ 그날 일교차 가운데 **어는점 아래 몫** — 기온 둘 · T₀ 뿐 │
//   │ 눈금          │ 적설과 같은 0..1                           │ 카드 "적설 색의 낮은 값" — 같은 칠(ICE_COLOR)의 알파 │
//   │ 녹음          │ k · max(0, T낮(d+1) − T₀) · (아침부터 흐른 날) │ 위 적설 녹음과 **같은 식 같은 k**              │
//   │ 사라짐        │ 녹은 양 ≥ F₀ 인 순간 0 (그 전까지 F₀ 그대로)  │ 이진 — 값이 바뀔 때마다 땅을 다시 굽지 않는다(판 1장) │
//   ⇒ F₀ 는 밤이 어는점에 **겨우** 닿으면 0 에 가깝고, 하루 전체가 어는점 아래면 1 이다(그때는 서리가 아니라 온 땅이 언 것이다).
//     4씨앗 × 세 해 실측(`test-winter-fx ③` · T500 보고): 언 밤의 67~79% 가 서리 밤 · F₀ 평균 0.29~0.42 · 해 뜨고 평균 0.045~0.11 일(실시간 1.1~2.7 분)에 녹는다.
//   ⚠순서는 적설과 같다 — 날 d = 낮(0~0.7) 다음 밤(0.7~1). 밤 d 에 맺힌 서리가 **날 d+1 아침**에 보이고 그 낮에 녹는다.
//   ⚠밤에 보이는 땅은 S(d)(그날 낮의 적설) 이므로, 그 값이 0 이 아닌 밤엔 서리를 안 얹는다(눈 위에 서리를 두 번 칠하지 않는다).
'use strict';

/**
 * 날씨 모듈 하나에 묶인 적설 계산기를 만든다.
 *   제품: `module.exports` 가 정본 `./weather` 에 묶인 하나를 낸다.
 *   하네스: 씨앗을 갈아 끼운 **새 사본**(`test-weather` `loadWeather` 문법)을 넣어 3시드를 잰다.
 */
// ★★[T1997 2026-12-09 · S3 · T1980 회부 1] **먼 날 · 뒤로 물음 — 눈이 늘 0 인 여름 날부터 굴린다**(늘 켬 · 값 무변 · 손잡이 0 · 새 수 0).
//   종전: 메모(`_d` · `_v`)보다 앞 날을 물으면 날 0 부터 다시 굴렸다 → 날 번호가 1970 년부터 세는 존(`test-t1118-rack-age`)은 첫 물음이 19 초.
//   눈은 해마다 여름에 다 녹아 **정확히 0** 이 된다(`max(0, …)` + 쌓임 0 · 계약 ③ "여름엔 0") ⇒ S(d) 는 d 앞의 가장 가까운 "여름 첫날" s 에서
//   S(s) = 0 으로 굴려도 날 0 부터와 비트로 같다.
//   그 날 = 달력 정본(`events.calendarOf` · 윤해 있음 — 날 번호를 365 로 나눈 나머지는 해마다 밀린다)이 정한 여름 첫날의 해 안 날(여기서 수를 안 적는다).
//   표(`계측/T1997_2026-12-09/여름0_표.json`): 해 1 ~ 21 · 3,366 ~ 3,370(123만 날 앞뒤 두 해) 모든 온 해에서 두 모형(0..1 · 물 mm) 다 0 인 해 안 날 = 102 ~ 284 ∋ 여름 첫날 151.
//   멀리 뛸 때(앞으로 한 해 넘게 · 또는 뒤로)만 옮긴다 — 날마다 한 걸음 미는 보통 길은 종전 그대로(달력도 안 부른다).
let _Ev, _t1997Doy, _t1997Yd;
function _t1997Cal() {   // 달력 정본 · 여름 첫날의 해 안 날 · 한 해 날 수 — 처음 한 번만 센다
  if (_Ev === undefined) {
    try { _Ev = require('./events'); } catch (e) { _Ev = null; }
    if (_Ev && typeof _Ev.calendarOf === 'function') {
      try { let k = 0; const c0 = _Ev.calendarOf(0); _t1997Yd = c0.yearDays; while (k <= _t1997Yd && _Ev.calendarOf(k).season !== 'summer') k++; _t1997Doy = k <= _t1997Yd ? _Ev.calendarOf(k).dayOfYear : undefined; } catch (e) { _t1997Doy = undefined; }
    }
    if (!Number.isFinite(_t1997Doy) || !Number.isFinite(_t1997Yd)) _Ev = null;
  }
  return _Ev;
}
function _t1997ZeroBefore(d) {   // d 이하에서 가장 가까운 "늘 0 인 날"(없으면 -1 = 날 0 부터)
  const E = _t1997Cal(); if (!E) return -1;
  let c = null; try { c = E.calendarOf(d); } catch (e) { c = null; }
  if (!c || !Number.isFinite(c.yearStart)) return -1;
  let s = c.yearStart + _t1997Doy;
  if (s > d) { let p = null; try { p = E.calendarOf(c.yearStart - 1); } catch (e) { p = null; } if (!p || !Number.isFinite(p.yearStart)) return -1; s = p.yearStart + _t1997Doy; }
  return s > 0 && s <= d ? s : -1;   // 달력이 음수 날을 날 0 해로 접어도(첫 해) d 뒤 날은 안 낸다
}
/** 메모를 옮길 자리 — 멀리 뛰거나 뒤로 갈 때만(옮기면 그 날의 값 0 에서 다시 굴린다). */
function _t1997Seek(memoD, d) {
  if (!(d < memoD || (_t1997Cal() && d - memoD > _t1997Yd))) return null;
  const s = _t1997ZeroBefore(d);
  if (s < 0) return d < memoD ? 0 : null;          // 0 인 날이 d 앞에 없다(첫 해) — 뒤로면 종전처럼 날 0 부터
  if (d < memoD || s > memoD) return s;
  return null;
}
function make(W) {
  const T0 = 0;                                     // ℃ — 물의 어는점(물리 · 위 표)
  /** 그날 밤에 쌓이는 몫 — 강수가 있고 **밤 기온이 어는점 아래**면 강도 그대로. */
  function accOf(day) {
    const p = W.precipAt(day);
    if (!(p > 0)) return 0;
    const tN = W.tempAt(day, true, 0);
    if (tN === null || tN === undefined) return 0;    // econ 정본을 못 물면 거짓말을 지어내지 않는다
    return tN < T0 ? p : 0;
  }
  /** 그날 낮에 녹는 몫 — k·max(0, T낮 − T₀)·Δt, k = Δt = 1(위 표). */
  function meltOf(day) {
    const tD = W.tempAt(day, false, 0);
    if (tD === null || tD === undefined) return 0;
    return Math.max(0, tD - T0);
  }
  /** 결산 한 걸음 — 날 d 의 값 `prev` → 날 d+1 의 값. 낮이 먼저 녹이고 밤이 쌓는다. */
  function stepOf(prev, day) {
    return Math.min(1, Math.max(0, prev - meltOf(day)) + accOf(day));
  }
  // ── 메모 — 존 하나에 값 하나(마지막으로 물은 날과 그 값) ──
  let _d = 0, _v = 0;                                // S(0) = 0
  /** 날 `day` 내내 보이는 적설(0..1 · 날것). 하루에 한 걸음씩 민다. */
  function at(day) {
    const d = Math.max(0, day | 0);
    const _s = _t1997Seek(_d, d); if (_s !== null) { _d = _s; _v = 0; }   // ★[T1997] 멀리 · 뒤로 = 늘 0 인 한여름 날부터(종전: 뒤로 가면 날 0 부터)
    while (_d < d) { _v = stepOf(_v, _d); _d++; }
    return _v;
  }
  /** 화면·스냅에 싣는 값 — 넷째 자리까지(다른 날씨 칸과 같은 문법 · `precip` 도 `toFixed(4)`). */
  function snowAt(day) { return +at(day).toFixed(4); }
  /** 하네스용 — 0 일부터 **메모 없이** 재생한 값(메모가 답을 바꾸지 않는가를 잰다). */
  function replay(day) {
    let v = 0;
    for (let d = 0; d < Math.max(0, day | 0); d++) v = stepOf(v, d);
    return v;
  }
  // ── ★[T500] 서리 — 위 머리 표. 메모는 **앞으로만** 민다(`at(d+1)` 대신 `stepOf(at(d), d)` — 뒤로 가면 0 일부터 재생이다) ──
  /** 밤 `dn` 의 서리 양 — 다음 아침 적설 `sMorning` 이 0 이고 그 밤이 얼었을 때만. */
  function _frostFormed(dn, sMorning) {
    if (sMorning !== 0) return 0;                     // 다음 아침에 눈이 덮였으면 서리가 아니라 눈이다
    const tN = W.tempAt(dn, true, 0), tD = W.tempAt(dn, false, 0);
    if (tN === null || tN === undefined || tD === null || tD === undefined) return 0;
    if (!(tN < T0)) return 0;
    const span = tD - tN;
    return span > 0 ? Math.min(1, (T0 - tN) / span) : 1;   // 일교차가 없으면(한 번도 녹을 틈이 없으면) 다 언 것이다
  }
  /** 밤 `day` 에 맺히는 서리 F₀(0..1 · 날것) — 곡선 표·하네스용. */
  function frostOf(day) {
    const d = Math.max(0, day | 0);
    return _frostFormed(d, stepOf(at(d), d));
  }
  /**
   * 지금 땅에 보이는 서리(0..1 · 넷째 자리) — 날 `day` · 밤인가 `night` · 그날 위상 `phase`(낮이면 아침부터 흐른 날).
   *   밤 d  : S(d) = 0 이면 F₀(d)(맺히는 중) · 아니면 0
   *   낮 d  : F₀(d−1)(지난밤 것) — k·max(0, T낮(d))·phase ≥ F₀ 가 되는 순간 0(첫 낮에 사라짐)
   */
  function frostAt(day, night, phase) {
    const d = Math.max(0, day | 0);
    const s = at(d);
    let f;
    if (night) f = (s === 0) ? _frostFormed(d, stepOf(s, d)) : 0;
    else {
      if (d === 0) return 0;                          // 세계가 난 날 아침 — 지난밤이 없다
      f = _frostFormed(d - 1, s);                     // S(d) = 지난밤 d−1 다음 아침의 적설(메모를 뒤로 안 민다)
      if (f > 0 && meltOf(d) * Math.max(0, +phase || 0) >= f) f = 0;
    }
    return +f.toFixed(4);
  }
  return { T0, accOf, meltOf, stepOf, at, snowAt, replay, frostOf, frostAt, memo: () => ({ day: _d, v: _v }) };
}

// ══════════════════════════════════════════════════════════════════════════════════════
// ★★[T1648 할 일 2 · T1660 할 일 1 2026-12-05] **물 높이 mm 판** — `makeMm(W)` (켬 = zone.js `T487_SNOW` 만 이 판을 읽는다)
//   위 `make` 는 **그대로**다(끔 = 종전 바이트 · T500 서리만 켠 판 · 옛 하네스가 그 판을 읽는다). 이 판은 같은 API 이름에 새 뜻:
//   │ 항            │ 값                                            │ 어디서 왔나(출처 줄은 `계측/T1648_2026-12-05/표-먼저.md`)          │
//   │ 눈금          │ S = 쌓인 눈의 **물 높이 mm**(SWE · 위 끝 없음)  │ 카드 T1648 "적설을 물 높이 mm 로"                              │
//   │ 강도 → mm     │ mm = v · 2·R[m] / (N[m] · p[m])               │ 기상청 부여 평년(1991–2020) 달 강수량 R 열둘(`PRECIP_MM`) · N · p 는 weather.js 그 표 │
//   │ 비 · 눈 가름   │ 하루 굽이 48조각 k 마다 p(T_k) > u ⇒ 눈       │ p = 1/(1+e^(−1.54+1.24·T)) Jennings et al. 2018 Nat.Commun. 9:1148 식 2 · Supp.Tab.2 │
//   │  u            │ 강수 해시 `_h(SEED+PRECIP_OFF, d)` 아래 16비트 │ T1660 — 그날 이미 뽑힌 수(새 주사위 0) · 강도는 위 비트(얽힘 r = −0.025) │
//   │ 녹음          │ DDF · (1/48) Σ max(0, T_k) · DDF = 2.74       │ USDA NRCS NEH 630 ch.11 mm/℃·일(범위 1.6–6.0) · 하루 굽이의 0 ℃ 위 시간 │
//   │ 깊이          │ cm = mm · (1000/ρ) / 10 · ρ = 100 kg/m³       │ Niu & Yang 2007 ρnew(갓 온 눈 · 다져짐 0 — 회부)                │
//   │ 덮인 몫       │ f = tanh(4·d / h) · h = 면의 거칠기 높이 cm    │ Yang 1997 · Niu & Yang 2007 식 3 · z0 = h/10(Counehan 1971)     │
//   결산 순서는 위와 같다(그날 낮이 녹이고 · 그날 강수가 쌓는다): S(d+1) = max(0, S(d) − 녹음(d)) + 쌓임(d) · S(0) = 0.
//   ★결정론: 재료가 전부 날의 순수 함수 ⇒ S(d) 도 그렇다 · 메모(`at`)와 재생(`replay`)은 같은 `stepOf` 라 비트까지 같다.
//   ★서리(T500): "아침 적설 = 0" 뜻 그대로(S 는 눈이 다 녹으면 정확히 0 이다 — `max(0, …)` + 쌓임 0) · 서리 녹음은 **서리 제 식**(k = 1 · 위 `make` 와 같음).
//   ★문턱 0: 비 · 눈 가름은 조각마다 p 와 u 를 견줄 뿐이고(여러 날 모으면 기대 몫 = p 평균) · 덮인 몫은 d 의 매끈한 함수다.
const PRECIP_MM = [24.9, 37.6, 50.9, 85.3, 97.5, 157.1, 295.7, 284.8, 146.0, 63.6, 51.8, 31.4];   // 기상청 부여 평년 달 강수량 mm
const MM = Object.freeze({ DDF: 2.74, RHO: 100, NSUB: 48, JEN_A: -1.54, JEN_B: 1.24 });
// 면마다 거칠기 높이 h(cm) — 표-먼저.md ⓒ 표 그대로(출처 · "가정" 표시는 그 표).
//   ★[T1673 할 일 1] 덤불 · 약초는 **제 그림의 키**(덮인 몫 식의 h 를 그 식물에서 읽는다 · 둘이 한 키일 까닭이 없다):
//     키 = 그림 여섯 장의 불투명 높이 평균(그리는 폭 = `NATURE_BASE_W` × 배율 — 덤불 40 × 1.5 · 약초 30 × 1.25 · `40-r2-sprites.js`) ÷ 32 px/m(1칸 = 1 m = 32 px 캐논)
//     덤불 40.35 px → 126 cm · 약초 30.48 px → 95 cm(`node scripts/t1673-plant-h.js` 가 다시 잰다 — 같은 수가 아니면 빨강).
const SURF_H = Object.freeze({ plank: 1, yard: 5, thatch: 5, sgrass: 10, furrow: 20, rock: 30, tgrass: 50, herb: 95, bush: 126 });
const SURF_REF = 'sgrass';   // 스냅 `snow`(0..1) 칸이 읽는 기준 면 = 짧은 풀(땅 기본 · CLM z0g 0.01 m)
/** 덮인 몫 f(d cm, h cm) = tanh(4d/h) — 0..1 · d ≤ 0 이면 0. */
function coverOf(dCm, hCm) { return dCm > 0 && hCm > 0 ? Math.tanh(4 * dCm / hCm) : 0; }
/** 깊이 cm(f 의 역 — 하네스 · 세움 문이 덮인 몫에서 깊이를 되짚는다). f ≥ 1 이면 h(다 덮인 첫 깊이의 넉 배 쯤 — 위 끝을 지어내지 않는다). */
function depthOfCover(f, hCm) { if (!(f > 0)) return 0; if (f >= 1) return hCm; return hCm / 4 * Math.atanh(f); }
const pSnowOf = (T) => 1 / (1 + Math.exp(MM.JEN_A + MM.JEN_B * T));

function makeMm(W) {
  const T0 = 0;
  let _Cr;
  const monthOf = (d) => { if (_Cr === undefined) { try { _Cr = require('./crops'); } catch (e) { _Cr = null; } } return _Cr ? _Cr.monthOf(d) : 0; };
  /** 그날의 u — 강수 해시의 아래 16비트(0..1). */
  function splitU(day) {
    const H = W._internals && W._internals._h;
    if (typeof H !== 'function') return 1;           // 못 물면 눈 0(거짓말을 지어내지 않는다)
    return ((H(W.CFG.SEED + W.PRECIP_OFF, day | 0) * 4294967296) & 0xffff) / 65536;
  }
  /** 그날 하루 굽이 — 눈 조각 몫 · 0 ℃ 위 도일(℃·일). */
  function _curve(day) {
    const u = splitU(day);
    let n = 0, dd = 0;
    for (let k = 0; k < MM.NSUB; k++) {
      const T = W.tempAtT(day + (k + 0.5) / MM.NSUB, 0);
      if (T === null || T === undefined) return null;
      if (pSnowOf(T) > u) n++;
      dd += Math.max(0, T - T0);
    }
    return { fs: n / MM.NSUB, dd: dd / MM.NSUB };
  }
  /** 그날 강수의 물 mm(비 · 눈 합). */
  function precipMmOf(day) {
    const v = W.precipAt(day);
    if (!(v > 0)) return 0;
    const m = monthOf(day);
    if (!(m >= 1 && m <= 12)) return 0;
    const i = m - 1, p = W.precipPOfMonth(m);
    return p > 0 ? v * 2 * (PRECIP_MM[i] / W.PRECIP_DAYS[i]) / p : 0;
  }
  function accOf(day) { const mm = precipMmOf(day); if (!(mm > 0)) return 0; const c = _curve(day); return c ? c.fs * mm : 0; }
  function meltOf(day) { const c = _curve(day); return c ? MM.DDF * c.dd : 0; }
  function stepOf(prev, day) {
    const mm = precipMmOf(day), c = _curve(day);
    if (!c) return prev;
    return Math.max(0, prev - MM.DDF * c.dd) + (mm > 0 ? c.fs * mm : 0);
  }
  let _d = 0, _v = 0;
  /** 날 `day` 내내 쌓인 눈의 물 mm(날것). */
  function at(day) {
    const d = Math.max(0, day | 0);
    const _s = _t1997Seek(_d, d); if (_s !== null) { _d = _s; _v = 0; }   // ★[T1997] 위 `make` 의 `at` 과 같은 길
    while (_d < d) { _v = stepOf(_v, _d); _d++; }
    return _v;
  }
  function replay(day) { let v = 0; for (let d = 0; d < Math.max(0, day | 0); d++) v = stepOf(v, d); return v; }
  /** 물 mm(넷째 자리 — 스냅 문법). */
  function snowAt(day) { return +at(day).toFixed(4); }
  /** 눈 깊이 cm(넷째 자리). */
  function depthCmAt(day) { return +(at(day) * (1000 / MM.RHO) / 10).toFixed(4); }
  /** 그 면의 덮인 몫(0..1 · 넷째 자리) — `surf` 는 SURF_H 열쇠 또는 h cm 수. */
  function coverAt(day, surf) { const h = typeof surf === 'number' ? surf : SURF_H[surf || SURF_REF]; return +coverOf(at(day) * (1000 / MM.RHO) / 10, h).toFixed(4); }
  // ── 서리(T500) — 뜻 그대로: 아침 적설 = 0 일 때만 · 서리 녹음 = 서리 제 식(k = 1 · 낮 정오 기온) ──
  const _frostMelt = (d) => { const tD = W.tempAt(d, false, 0); return (tD === null || tD === undefined) ? 0 : Math.max(0, tD - T0); };
  function _frostFormed(dn, sMorning) {
    if (sMorning !== 0) return 0;
    const tN = W.tempAt(dn, true, 0), tD = W.tempAt(dn, false, 0);
    if (tN === null || tN === undefined || tD === null || tD === undefined) return 0;
    if (!(tN < T0)) return 0;
    const span = tD - tN;
    return span > 0 ? Math.min(1, (T0 - tN) / span) : 1;
  }
  function frostOf(day) { const d = Math.max(0, day | 0); return _frostFormed(d, stepOf(at(d), d)); }
  function frostAt(day, night, phase) {
    const d = Math.max(0, day | 0), s = at(d);
    let f;
    if (night) f = (s === 0) ? _frostFormed(d, stepOf(s, d)) : 0;
    else {
      if (d === 0) return 0;
      f = _frostFormed(d - 1, s);
      if (f > 0 && _frostMelt(d) * Math.max(0, +phase || 0) >= f) f = 0;
    }
    return +f.toFixed(4);
  }
  return { T0, unit: 'mm', accOf, meltOf, stepOf, at, snowAt, replay, frostOf, frostAt, depthCmAt, coverAt, splitU, precipMmOf, memo: () => ({ day: _d, v: _v }) };
}

const _W = require('./weather');
module.exports = Object.assign(make(_W), { make, makeMm, _t1997ZeroBefore, _t1997Doy: () => (_t1997Cal(), _t1997Doy), mm: makeMm(_W), coverOf, depthOfCover, SURF_H, SURF_REF, MM, PRECIP_MM });
