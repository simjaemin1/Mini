'use strict';
// === server/fell-work.js — T1616: 나무 베는 품 = 굵기(단면) ÷ 한 타 몫(도끼 재질 · 숙련) ==========================================
//   손잡이 `T1616_FELL_WORK`(zone.js — 끔 기본 · 끔 = 이 모듈을 아무도 안 부른다 = 종전 바이트). 순수 함수만 — 플레이어 몸(`gatherResource`)과
//   나무꾼 몸(`T325_WOOD_ACT` · villages.js)이 **같은 함수**를 부른다(사본 0). 난수 0 · 벽시계 0.
//   ★PM 이 고른 "가"(T1600 §3): 그루 무게(kg)는 평균이 그대로 — 쓰러뜨리는 품만 식으로(그림 반경을 줄기로 보는 "다"는 안 간다).
//
//   ① 그루 무게(이어진 꼴) m(r) = U × (offset + r/3) × F  kg.
//        U = 목재 한 단 kg(weights.js · 3) · F = `T1135_FUEL_EQ` 켬이면 그 숲 무게 배수(2.2034 — zone 이 읽어 넘긴다) · 끔이면 1.
//        offset 2.5 = 옛 `3 + floor(r/3)` 의 평균을 그대로 지키는 이어진 꼴 — r ~ 균등 4~20 에서 옛 평균 단 수 6.5 = 3 + E[floor(r/3)] = 3 + 3.5 이고
//        E[r/3] = 4 이므로 offset = 6.5 − 4 = 2.5. 계단(floor)을 없애도 평균 kg 은 변하지 않는다(r 을 조금 바꾸면 m 도 조금만 — 튀는 자리 0).
//        묘목(`1 + floor(r/3)`)은 같은 논리로 offset 0.5.
//   ② 쓰러질 때 단 수 n = floor(m/U) + (frac(m/U) > d ? 1 : 0) — 나눌 때만 정수 · 남는 kg 을 버리지 않는다(기댓값 = m/U).
//        d = 그 그루 자신의 씨에서 낸 0~1 값(자리 해시 — 부르는 쪽이 준다 · 새 난수 뽑기 0).
//   ③ 줄기 지름 D(cm) = exp((ln m − b0)/b1) — Jenkins 2003(Forest Science 49:12-35) 표 4 지상부 총 생체량 m = exp(b0 + b1·ln D):
//        활엽(참나무 무리) b0 −2.0127 · b1 2.4342 / 침엽(소나무 무리) b0 −2.5356 · b1 2.4349.
//        ⚠게임 kg 을 "마른 지상부"로 읽은 가정이다(생 무게로 읽으면 D 가 약 0.8배).
//   ④ 단면 S = π·D²/4 (cm²).
//   ⑤ 한 타 몫 a(cm²) = a0(재질) × (1 + 2·숙련비) — 돌 8(초보 · 오늘 실험가) → 24(숙련) 를 숙련비 0~1 로 이어서.
//        a0: 돌 8 · 청동 32 · 쇠 32. ⚠청동 = 돌 × 4 는 **정성 근거**다("청동 ≈ 쇠" · 같은 실험 안 돌:쇠 2.5~6배의 가운데) —
//        청동 분 실측은 0 이다. **미확인 — 분 실측이 열리면 바꾼다.**
//        bare(마을 곳간에 도구가 없는 나무꾼 몸 · 플레이어는 맨손이면 도구 문이 막는다) = 8 × 0.25/1.4 ≈ 1.43(장부 맨손 배수 비).
//        조잡한 도끼(`crude_axe`) = 돌 초보 띠(a = 8 · 숙련비 0) · 정품 `axe` = 그 도끼를 만든 재료의 띠.
//   ⑥ 한 타마다 깎은 몫 cut += min(a, S − cut) → cut ≥ S 면 쓰러진다(마지막 타는 남은 몫만 · 넘친 몫은 버림). 나무 `hp 3` 고정을 대신한다.
//   박자(실제 1초 = 한 타 = 게임 1분) · 타마다 내구 −1 은 부르는 쪽이 그대로 둔다.

const Weights = require('./weights');

const U_WOOD = Weights.kgOf('wood');   // 목재 한 단 kg(3.00 — weights.js 정본 · 옮겨 적지 않는다)
const OFFSET = { tree: 2.5, sapling: 0.5 };
const JENKINS = { hard: { b0: -2.0127, b1: 2.4342 }, soft: { b0: -2.5356, b1: 2.4349 } };
// 침엽 종 — `server/trees.json` 의 종 id(pine 소나무 · jat 잣나무). 그 밖(참나무 · 밤 · 개암 · 뽕 · 머루 · 버들)과 모르는 종은 참나무 무리.
const CONIFER = new Set(['pine', 'jat']);
const A0 = { stone: 8, bronze: 32, iron: 32, bare: 8 * 0.25 / 1.4 };   // cm²/타(⚠bronze · iron = 정성 근거 — 위 ⑤ · bare = 나무꾼 몸이 도구 없이 칠 때: 돌 초보 8 × 장부 맨손 배수 0.25 ÷ 석기 중심 1.4 — economy-sim.js toolBoostShared)
const R_DEFAULT = 8;   // 반경을 모르는 나무(`lootOfResource` 가 쓰던 그 기본값)

const isConifer = (sp) => CONIFER.has(sp);
// ══ ★★[T2284 2026-12-18 · 끔 기본 시안 손잡이 `T2284_TREE_F` · 재민 판정 전 — 켜지 말 것] 큰 나무 한 그루를 고증 무게로 ══
//   그루 무게 배수 = 나무의 성질을 적는 물리 파라미터(공통 §1 재민 09-23 — 과정을 대신하는 배수가 아님). 고증: 소나무 가슴 높이 지름 20 cm 지상부 ≈ 117 kg
//   (Jenkins et al. 2003 소나무 무리 식 · T2183) ÷ 이 세계 큰 나무 평균 ≈ 18 kg ⇒ 6.5(카드 T2284 ㉢ 값 · 판에서 env 로 준다).
//   미설정 · 0 · 음수 · 숫자 아님 = 1 → 아래 `× 1` 은 부동소수 그대로(종전 바이트). 큰 나무('tree')만 — 어린나무 무게는 그대로.
//   이 한 자리를 다 같이 읽는다: 곁일 몸이 곳간에 넣는 kg(villages `_t2154Kg`) · 판정 111 켬 타 수(`sectionCm2`) · 판정 111 켬 전리품 단 수(zone `_t1616Wood`).
//   판정 111 끔 플레이어 전리품(zone `lootOfResource` 의 `3 + floor(r/3)` 단)은 zone 이 같은 값을 읽어 곱한다(반올림 단).
const T2284_TREE_F = (() => { const v = parseFloat(process.env.T2284_TREE_F); return (Number.isFinite(v) && v > 0) ? v : 1; })();
/** 그루 무게 m(kg) — 이어진 꼴. kind 'tree' | 'sapling'. F = 숲 무게 배수(없으면 1). */
function massKg(r, kind, F, U) {
  const rr = (r > 0) ? r : R_DEFAULT;
  const off = (kind === 'sapling') ? OFFSET.sapling : OFFSET.tree;
  return (U > 0 ? U : U_WOOD) * (off + rr / 3) * (F > 0 ? F : 1) * (kind === 'sapling' ? 1 : T2284_TREE_F);   // ★[T2284] 끔 = × 1
}
/** 쓰러질 때 나오는 단 수 — 나눌 때만 정수(기댓값 m/U). d = 그 그루 씨에서 낸 0~1. */
function units(m, d, U) {
  const q = m / (U > 0 ? U : U_WOOD), f = Math.floor(q), fr = q - f;
  return f + (fr > d ? 1 : 0);
}
/** 줄기 지름 D(cm) — Jenkins 2003 표 4(침엽이면 소나무 무리 · 아니면 참나무 무리). */
function diameterCm(m, conifer) {
  const c = conifer ? JENKINS.soft : JENKINS.hard;
  return Math.exp((Math.log(m) - c.b0) / c.b1);
}
/** 단면 S(cm²). */
function sectionOf(D) { return Math.PI * D * D / 4; }
/** 굵기 → 단면(한 번에) — 몸 둘이 부른다. */
function sectionCm2(r, kind, sp, F, U) { return sectionOf(diameterCm(massKg(r, kind, F, U), isConifer(sp))); }
/** 도끼를 만든 재료(레시피 cost) → 띠 'stone' | 'bronze' | 'iron'. 재료에 쇠가 있으면 쇠 · 구리 · 주석 · 청동이면 청동 · 아니면 돌. */
function bandOfCost(cost) {
  let bronze = false;
  for (const k of Object.keys(cost || {})) {
    if (!(cost[k] > 0)) continue;
    if (k === 'iron' || k === 'meteoric_iron' || k === 'steel') return 'iron';
    if (k === 'bronze' || k === 'copper' || k === 'tin') bronze = true;
  }
  return bronze ? 'bronze' : 'stone';
}
/** 한 타 몫 a(cm²) — 띠 × (1 + 2·숙련비). 숙련비 0~1 로 잘린다. */
function perHit(band, skill01) {
  const a0 = A0[band] > 0 ? A0[band] : A0.stone;
  const s = Math.max(0, Math.min(1, +skill01 || 0));
  return a0 * (1 + 2 * s);
}
/** 숙련 수치 / 그 체계의 최대 → 숙련비 0~1. */
function skillRatio(level, max) { return (max > 0) ? Math.max(0, Math.min(1, (+level || 0) / max)) : 0; }
/** 이 타 — { cut: 깎은 합(S 로 자름) · done: 쓰러졌나 · took: 이번 타가 실제로 깎은 몫 }. */
function strike(cut, S, a) {
  const c0 = Math.max(0, +cut || 0), took = Math.min(a, S - c0), c1 = c0 + Math.max(0, took);
  return { cut: c1 >= S - 1e-9 ? S : c1, done: c1 >= S - 1e-9, took: Math.max(0, took) };
}
/** 남은 몫으로 쓰러뜨리는 데 드는 타 수(깎은 몫 cut 에서 시작). */
function hitsToFell(S, a, cut) { const rest = S - Math.max(0, +cut || 0); return rest <= 1e-9 ? 0 : Math.max(1, Math.ceil(rest / a - 1e-9)); }
/** 화면 몫 — 남은 hp 비율 (1 − cut/S) 를 maxHp 에 곱한다. 쓰러지기 전엔 0 보다 큰 값을 보장한다. */
function shownHp(maxHp, cut, S) { return maxHp * Math.max(1e-6, 1 - cut / S); }

module.exports = {
  U_WOOD, OFFSET, JENKINS, CONIFER, A0, R_DEFAULT,
  T2284_TREE_F, isConifer, massKg, units, diameterCm, sectionOf, sectionCm2, bandOfCost, perHit, skillRatio, strike, hitsToFell, shownHp,
};
