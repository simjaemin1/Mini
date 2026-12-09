// === server/fire-items.js — 타는 품목 표 [T1565 덧붙임 둘] =====================================================
//
// 순수 표(존 · 시계 · DB 를 모른다). 불에 넣을 수 있는 품목 = q(발열량)와 τ(다 탈 때까지)가 **둘 다 출처로 선 것**뿐이다.
//   덩이의 열 E = m × q (m = `weights.js` kg — 여기서 안 적는다 · 부르는 쪽이 `kgOf` 를 준다)
//   덩이의 타는 시간 τ(h) — 탄화 기준(PM 결정 2): 나무 = (d/2)/v_EN (EN 1995-1-2 설계 탄화 속도: 연질 0.65 · 활엽 0.50 mm/min)
//                           숯 = 잰 셋(0.8 kg 몫 0.49 · 0.83 · 0.92 h)의 가운데 · 풀 · 이엉 = 줄기 값(하한)
//   새 수는 이 τ 표뿐이다(q 는 출처 값 · 무게는 `weights.js` · 합친 품목은 레시피).
//
// 출처(줄마다 이 이름으로):
//   FR   = https://www.forestresearch.gov.uk/tools-and-resources/biomass-energy-resources/reference-biomass/facts-figures/typical-calorific-values-of-fuels/
//   FAO-B = https://www.fao.org/4/j4504e/j4504e08.htm
//   EN   = https://orbi.uliege.be/bitstream/2268/36036/1/2009%20Assessment%20of%20Eurocode%205%20charring%20rate%20calculation%20methods-FT-Authors.pdf (EN 1995-1-2 설계 탄화 속도 · mm/min)
//   AND  = https://www.fs.usda.gov/rm/pubs_int/int_rp069.pdf (Anderson 1969 USDA FS INT-69 · 불꽃 머무름 8 분/인치)
//   ATK  = https://www.americastestkitchen.com/equipment-reviews/2539-all-about-charcoal (숯 굴뚝 한 통 49 · 73 · 121 분)
'use strict';

// q — MJ/kg
const Q_WOOD = 14.7;    // 나무: Forest Research "Log wood stacked air dry" 수분 20 % 순발열량(FR) — 모든 나무 품목에 한 값(수종별 미확인 · 가정)
const Q_CHARCOAL = 30.8; // 숯: FAO j4504e 표 14 순발열량 · 수분 5 % (FAO-B)
const Q_GRASS = 17.2;   // 풀 · 이엉(짚 갈래): FAO j4504e 표 10 밀짚 순발열량 · 수분 15 % (FAO-B)

// 낱 품목(인벤 키) → { q, tau(h), src }. 줄마다 출처.
const BASE = {
  wood:         { q: Q_WOOD, tau: 2.12, src: 'FR q · EN τ = (d 12.7 cm ÷ 2) ÷ 0.50 mm/min(활엽 · 밀도 0.663) — 통나무 한 단 3 kg' },
  twig:         { q: Q_WOOD, tau: 0.21, src: 'FR q · EN τ = (d 1.27 cm ÷ 2) ÷ 0.50 mm/min' },
  plank:        { q: Q_WOOD, tau: 0.42, src: 'FR q · EN τ = (두께 2.5 cm ÷ 2) ÷ 0.50 mm/min(양면 타 들어감)' },
  pillar:       { q: Q_WOOD, tau: 1.27, src: 'FR q · EN τ = (d 7.6 cm ÷ 2) ÷ 0.50 mm/min' },
  rafter:       { q: Q_WOOD, tau: 0.63, src: 'FR q · EN τ = (d 3.8 cm ÷ 2) ÷ 0.50 mm/min' },
  pine_log:     { q: Q_WOOD, tau: 1.59, src: 'FR q · EN τ = (d 12.4 cm ÷ 2) ÷ 0.65 mm/min(연질)' },
  oak_log:      { q: Q_WOOD, tau: 2.19, src: 'FR q · EN τ = (d 13.1 cm ÷ 2) ÷ 0.50 mm/min(활엽)' },
  birch_log:    { q: Q_WOOD, tau: 1.79, src: 'FR q · EN τ = (d 10.7 cm ÷ 2) ÷ 0.50 mm/min' },
  cedar_log:    { q: Q_WOOD, tau: 1.49, src: 'FR q · EN τ = (d 11.6 cm ÷ 2) ÷ 0.65 mm/min(연질)' },
  teak_log:     { q: Q_WOOD, tau: 2.31, src: 'FR q · EN τ = (d 13.9 cm ÷ 2) ÷ 0.50 mm/min' },
  mahogany_log: { q: Q_WOOD, tau: 2.42, src: 'FR q · EN τ = (d 14.5 cm ÷ 2) ÷ 0.50 mm/min' },
  ebony_log:    { q: Q_WOOD, tau: 2.53, src: 'FR q · EN τ = (d 15.2 cm ÷ 2) ÷ 0.50 mm/min' },
  charcoal:     { q: Q_CHARCOAL, tau: 0.83, src: 'FAO-B q · ATK τ = 잰 셋(0.49 · 0.83 · 0.92 h)의 가운데' },
  fiber:        { q: Q_GRASS, tau: 0.021, src: 'FAO-B q · AND τ = 줄기 값(8 분/인치 × 4 mm) — 다발은 더 길 수 있다(하한)' },
  thatch:       { q: Q_GRASS, tau: 0.021, src: 'FAO-B q · AND τ = 줄기 값(하한)' },
};

// 못 넣는 것(회부 목록) — q 미확인 18종 · τ 미확인 4종 · 돌이 든 것 2종. 거절 말은 "이것은 불에 넣을 수 없습니다".
const NO_Q = ['bamboo', 'ore_coal', 'grain_sheaf', 'flax', 'ramie', 'linen', 'cotton', 'paper', 'scroll', 'resin', 'amber_resin', 'amber_raw',
  'amber_polished', 'beeswax', 'beef_tallow', 'rubber', 'latex', 'cork'];
const NO_TAU = ['coal', 'hemp_plant', 'hemp', 'paper_mulberry'];
const STONY = ['item_workbench', 'item_salt_kiln'];

// 품목 키 → 불에 들어갈 덩이 목록 [{ k: 낱 품목 키, n: 개수 }] — 못 넣으면 null.
//   낱 품목은 그대로 · 레시피가 타는 낱 품목으로만 된 것(건축 품목)은 재료 덩이로 푼다(새 수 0) — recipes = 존의 BUILDING_RECIPES.
function lumpsOf(key, recipes) {
  if (BASE[key]) return [{ k: key, n: 1 }];
  const r = recipes && recipes[key];
  if (!r) return null;
  const out = [];
  for (const [k, v] of Object.entries(r)) {
    if (k[0] === '_' || typeof v !== 'number') continue;   // _useHammer · _buildType 같은 꼬리표
    if (!BASE[k] || !(v > 0)) return null;                  // 돌 · 씨앗처럼 못 타는 재료가 하나라도 있으면 못 넣는다
    out.push({ k, n: v });
  }
  return out.length ? out : null;
}
// 넣을 수 있는 품목 키 전부(낱 + 레시피로 풀리는 것) — 클라 메뉴가 쓴다
function feedableKeys(recipes) {
  const ks = Object.keys(BASE);
  for (const k of Object.keys(recipes || {})) if (!BASE[k] && lumpsOf(k, recipes)) ks.push(k);
  return ks;
}
// 한 덩이(낱 품목 하나)의 열 E = m × q — m 은 부르는 쪽이 준다(`weights.kgOf`)
function heatOf(k, kg) { return BASE[k] ? kg * BASE[k].q : 0; }

module.exports = { Q_WOOD, Q_CHARCOAL, Q_GRASS, BASE, NO_Q, NO_TAU, STONY, lumpsOf, feedableKeys, heatOf };
