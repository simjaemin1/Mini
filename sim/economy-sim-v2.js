// =============================================================================
// economy-sim-v2.js — 경제학 모델 기반 시뮬 (튜닝용 격리 파일)
//
// 핵심 변경 (vs v1):
//   1. shadow price = BASE_VALUE × (target/stock)^elasticity  — hyperbolic
//      자원별 elasticity 다르게 (식량 ↑, 사치품 ↓).
//   2. 마을 = production cooperative. NPC가 자유 인출 (subsistence만).
//      자급 수요는 price-inelastic. 외부거래만 가격 반응.
//   3. 행상 = LOP arbitrage. 이익 = N×(p_to(1-τ) − p_from(1+τ) − 운반비/N − 위험)
//      이익 > 0인 (자원, 목적지) 쌍 중 max 골라 출발.
//   4. 양쪽 거래소 수수료 τ → 마을 treasury.
//   5. 이동 시간 3~7일 (거리 + random jitter).
//   6. 화폐·임금 없음. credit은 거래 한 사이클 안에서 청산 (= 회계단위).
//
// 사용법: node sim/economy-sim-v2.js [days] [villages] [seed]
// =============================================================================

const v1 = require('./economy-sim');
const OreGoods=v1.OreGoods,T1188_ORE_SPLIT=v1.T1188_ORE_SPLIT;
const T1188_HEAD_CACHE=T1188_ORE_SPLIT&&!(typeof process!=='undefined'&&process.env&&process.env.T1188_HEAD_CACHE==='0');   // ★[PM land1049] 세계 공급 · 이웃 값표 캐시를 머리에서(마을 차례 무관 — head() 주석)
const FishGoods=v1.FishGoods;
// T1192: observed catch energy divides the old dried-fish target once. Mixed vegetable pickle stock has no historical fish fraction: flow only.
function _fishTarget(v,r,target){
 if(!v1.T1192_FISH_SPECIES)return target;
 if(FishGoods.isItem(r)){const it=FishGoods.items()[r],split=it.kind==='dry'?FishGoods.reserve(v,r,(SUBSISTENCE_PER_NPC.dried_fish||0)*30,0,v1.PRESERVE_FOOD_FACTOR)*(v.npcs.length||1):0;return Math.max(target,split);}
 if(r==='dried_fish'&&Object.keys(FishGoods.shares(v)).length)return((v._consEMA||{})[r]||0)*30;
 return target;
}
const _oreShares=OreGoods.shares(),_orePart=r=>FishGoods.isItem(r)?0:T1188_ORE_SPLIT&&OreGoods.isOre(r)?(_oreShares[OreGoods.mineralOf(r)]||0):1;
const _oreQuote=(p,r,f=1)=>T1188_ORE_SPLIT&&OreGoods.isOre(r)?(p[r]??f):(p[r]||f);
// ★[T180] 되돌림 — 끄면 종전(굶는 마을도 돌을 판다) **비트 동일**. 채택값은 ON(한 줄 결함 수리).
const T180_STONE_EXPORT = !(typeof process !== 'undefined' && process.env && process.env.T180_STONE_EXPORT === '0');
// ★[T1049 · ★재민 11-01 "처음 마을들은 터지면 안 된다"] 손잡이 `T1049_FLOOR_STONE` — 돌 바닥 마을(land.stone ≤ 바닥 · 바위 지형 0)은 **제 돌을 안 판다**.
//   T1049 실측: 판 자 800날 12판 해체 12곳 중 7곳이 돌 바닥 마을의 '돌 나선'이고, 그 마을들은 처음 곳간 돌(≈190)을 교역으로 판다(랩 1020 농촌10 D1~75 에 100 · 판 전체 154).
//     ⚠이 손잡이는 그 새는 문만 막는다 — 나머지(제 살림 돌 소비 > 바닥 채집 · K 넘침)는 손잡이 밖이다(보고 T1049 회부).
//   바닥 마을은 돌을 다시 못 채운다(채집 상한 0.225/인·일 · T152) — 판 돌은 도구 재료였다. 돌이 0 이 되면 석공이 멈추고 도구가 닳아
//   맨손(0.25×)이 되고 곡 산출이 1/5 로 떨어져 두 번째 겨울에 굶는다(보고 T1049 §1). 도구는 이미 자본재로 묶여 있다(CAPITAL) — 그 재료가 안 묶여 있었다.
//   끔 = 종전 바이트(이 줄 무동작).
const T1049_FLOOR_STONE = (typeof process !== 'undefined' && process.env && process.env.T1049_FLOOR_STONE === '1');   // 기본 끔 · 켬 = '1' — 판 자 대조(보고 T1049 §3)에서 해체가 안 줄어 켬 기본 후보에서 내렸다
//   두 문을 같이 막는다 — ⓐ 떠나는 캐러밴 수출 후보(아래 `stock < STONE_NET_STOCK` 곁) · ⓑ 도착한 캐러밴이 대금으로 사 가는 귀환 화물(`_caravanTrade` — 파는 쪽 유보 없이 `> 1` 이면 다 판다).
const _t1049Floor = (r, vil) => T1049_FLOOR_STONE && r === 'stone' && !!vil && ((vil.land && vil.land.stone) || 0) <= v1.STONE_FLOOR_LAND;
// ★★[T825 2026-10-20 · T796 회부 4] **곳간이 바닥인 마을은 먹을 것을 내다 팔지 않는다** — 손잡이 `T825_FOOD_KEEP`(★[T935] 켬 기본 · 되돌림 `=0` · ★[T928] 하한 = 하루치).
//   아래 잉여 셈은 식량류 넷(`FOODR` — food · fish · meat · cooked_food)만 식량 하한(36일치 = `target × 1.2`)으로 본다.
//   생곡(쌀 · 밀 · 보리 — 도정 수율 0.72) · 채집 · 보존식 · 작물은 **식량 환산에 드는데**(`v1.totalFoodEquivalent` — 곳간 · K · 사다리가 먹는다)
//   "그 외: 15일치" 줄로 잡혀, 하루치도 안 남은 마을이 쌀을 실어 보냈다(T796 · 3시드 800일 굶는 날 수출 식량 환산 1,700 ~ 2,500).
//   켬: 그런 품목의 잉여 = 곳간 식량 환산이 **하루치**(`SUBSISTENCE_PER_NPC.food × N` — 그 마을 하루 먹는 양 · 굶는 날 선)를 넘는 몫까지(그 품목 단위로) · 넘는 몫이 없으면 후보가 아니다.
//   ★[T928 · T905 ㄴ] 처음엔 식량류 `keep`(36일치)을 하한으로 썼다 — 1 ~ 36일치 마을(농촌 · 어촌)의 교역이 막혀 굶는 마을로 가는 캐러밴이 줄고 굶는 마을-날이 늘었다(T905 · +2,408 띠 밖). 하루치로 좁혔다.
//   품목 하나의 식량 값은 `v1.totalFoodEquivalent` 를 그 품목 1 만 든 곳간에 물어 얻는다(사본 0 · 새 수 0).
const T825_FOOD_KEEP = !(typeof process !== 'undefined' && process.env && process.env.T825_FOOD_KEEP === '0');   // ★[T935 · PM 10-26 · T928 회부 1 ㄱ] 켬 기본 · 되돌림 `=0`(랩 = 번들 shim 빈 env = 켬 · 서버와 같다)
const _t825FW = new Map();
// ★★[T1384 ① 2026-11-19 · T1347 회부 4] **굶는 마을은 지나가는 먹을 것을 붙든다** — 손잡이 `T1384_FOOD_KEEP`('1' 만 켬 · 끔 기본 = 아래 줄이 한 번도 안 선다 = 종전 바이트).
//   진단(보고 T1384 §2 · §3): 제 생산이 필요에 못 미치는 마을(식량 흐름 EMA < 0 — P1 · P2 · 위기 동원과 같은 신호)이 제 캐러밴으로 먹을 것을 사 오고(P1 귀로) 다음 캐러밴의
//   첫째 화물로 다시 내보낸다 — 생곡 · 고기는 "그 외 15일치" · 품목 몫 36일치 줄로 잡혀 곳간 식량이 하루치만 넘으면 후보다(위 T825 하한).
//   서버 자 400날 끔 1020: 광산1 · 광산3 · 광산7 이 굶는 날 내보낸 먹을 것(제 짐 + 남의 캐러밴이 사 간 것) = 그날 필요의 91 · 72 · 158 %(지나가는 마을 — 표 §8).
//   켬: 굶는 마을의 먹을 것(식량 환산에 드는 품목 다 — `_t825FoodPer` > 0 · 품목 특례 0)은 곳간 식량 환산이 식량류 하한(36일치 — 위 식량 줄 `keep` 과 같은 식
//   `SUBSISTENCE_PER_NPC.food × N × 30 × 1.2`)을 넘는 몫만 후보다(그 품목 단위로 · 넘는 몫이 없으면 후보가 아니다). 굶지 않는 마을(농촌 · 어촌 — 파는 쪽)은 종전 그대로
//   (T928 · T905: 36일치를 모든 마을 하한으로 쓰면 1 ~ 36일치 파는 마을의 교역이 막혀 굶는 마을-날이 늘었다 — 이 문은 굶는 마을 하나에만 선다).
const T1384_FOOD_KEEP = (typeof process !== 'undefined' && process.env && (process.env.T1384_FOOD_KEEP === '1' || process.env.T1384_MINE_FOOD === '1'));
// ★★[T1384 ② 2026-11-19 · T1347 회부 4] **파는 쪽이 길 위의 먹을 것을 센다** — 손잡이 `T1384_FOOD_ROUTE`('1' 만 켬 · 끔 기본 = 아래 두 줄이 한 번도 안 선다 = 종전 바이트).
//   진단(보고 T1384 §4): 굶는 마을은 먹을 것 값이 천장(1000 배)에 붙어 서로 같은 값이고 — 그러면 가까운 곳이 이긴다. 같은 날 먹을 것 짐의 62 ~ 64 % 가
//   그날 다른 먹을 것 짐도 받는 마을로 갔다(한 마을 하루 최대 11 ~ 18 짐 · 서버 자 끔 1020 · 7). 값표는 사흘마다 서고 도착은 이튿날이라 먼저 떠난 짐이 값을 못 내린다.
//   켬: 먹을 것(식량 환산에 드는 품목 — `_t825FoodPer` > 0 · 품목 특례 0) 다리의 받는 값 = 값표 값 × (길 위의 같은 품목이 그 다리보다 먼저 닿은 곳간의 값 ÷ 지금 곳간의 값)
//   — 바구니(T1136)의 예약 ①(떼 몰림 — 가는 중인 짐을 받는 마을 재고에 미리 더한다 · 먼저 닿을 짐만)과 같은 셈을 첫째 화물 다리에(값 = 결정층 한 줄 `_priceFromV2(_targetV2)` ·
//   그 짐이 닿은 곳간은 `_t1157View` 꼴 겉 — 세계 무변). 길 위에 짐이 없으면 비 = 1 · 새 수 0.
const T1384_FOOD_ROUTE = (typeof process !== 'undefined' && process.env && (process.env.T1384_FOOD_ROUTE === '1' || process.env.T1384_MINE_FOOD === '1'));
function _t825FoodPer(v, r) {   // 품목 1 단위의 식량 환산(정본 `totalFoodEquivalent` 그대로 · 세계가 주입한 작물 표는 그 마을의 `_world` 로)
  const k = r + '|' + ((v && v._world) ? 'w' : '-');
  if (_t825FW.has(k)) return _t825FW.get(k);
  let f = 0;
  try { const st = { food: 0, fish: 0, meat: 0, cooked_food: 0 }; st[r] = (st[r] || 0) + 1; f = +v1.totalFoodEquivalent({ storage: st, npcs: [], _world: v ? v._world : undefined }) || 0; } catch (e) { f = 0; }
  _t825FW.set(k, f);
  return f;
}
// ★★[T859 2026-10-22 · PM 결정 ㄷ · 재민 10-21 "굶으면 식량 가치가 높아야"] **식량 값의 희소도를 굶주림으로** — 손잡이 `T859_FOOD_HUNGER`('1' 만 켬 · 없음 · 다른 값 = 끔 = main 바이트).
//   `food` 그림자가격의 유효 재고는 `storage.food` 한 칸이었다(T842 뿌리 · T842 하한 `T842_FOOD_FLOOR` 은 T879 · T928 에서 걷었다 — 두 판 다 띠 밖 나빠짐 — 쌀 · 생선을 쌓은 배부른 마을도 `food` 칸이 얇으면 값이 높고, 곳간 0.9일 마을은 그보다 낮았다).
//   켬: `food` 값의 유효 재고 = 곳간 식량 환산(정본 `v1.totalFoodEquivalent` — 식량류 · 생곡 · 채집 · 보존식 · 작물 전부) · 흐름 선반영(`surplusEMA.food × 30`)은 그대로 더한다.
//   값이 서는 자리 전부(결정층 `_targetV2` · 정산 종전 식 `_priceParamsV2` · 출발 직후 종전 축약식 둘) · 3사본(번들 · 랩 두 개). 물리 재고(`physical` — 살 수 있는 양)는 `storage.food` 그대로다. 새 수 0.
const T859_FOOD_HUNGER = (typeof process !== 'undefined' && process.env && process.env.T859_FOOD_HUNGER === '1');   // ★[T928] '1' 만 켬 — 켬 기본은 회부
function _t859Stock(v, r) { return ((T859_FOOD_HUNGER || v1.T1243_FARM_ON) && r === 'food') ? (+v1.totalFoodEquivalent(v) || 0) : (v.storage[r] || 0); }   // 값의 재고 칸(끔 = 그 품목 곳간)

// === 새 상수 — v1과 분리 ===
// v2 round 2: 가격 완화 + weapon/tool BASE 낮춤 + 외곽 살리기 + cargo↑

const ELASTICITY = {
  // 생존필수 — 부족시 폭등, 그러나 너무 가파르지 않게
  food: 1.2, fish: 1.2, meat: 1.2, cooked_food: 1.2,
  // 중간재
  wood: 0.9, stone: 0.9, ore: 0.9, hide: 0.9, herb: 0.9,   // ★약재(§9 2차) — 치료·복용재(중간 탄력)
  bone: 0.9,   // ★뼈(§9 3차) — 무기장 투입재(중간 탄력, specialty livestock 1.1을 명시 정의로 대체)
  // 사치/생산수단 — 완만
  tool: 0.7, weapon: 0.6, armor: 0.6,
  clothes: 0.7,   // ★의복(2026-07-12) — 내구 자본재(도구 동형 탄력). 1인 1벌 커버리지·한랭 수요는 v1 스탯/마모가 처리
  ramie: 0.9,   // ★모시(저마·苧麻, 2026-07-13) — 고급 식물섬유(재봉 CLOTH_MATS). flax(아마)·cotton(목화)은 고증 제외(economy-sim.js:156 — 서구/조선 도입) → 한국 전통 bast 섬유 모시로 대체. subs 미등재 = flowT 수요(flow-EMA 첫 수혜: 재봉 _cons가 수요 자동 등록). bone/tigerhide 선례로 v2 명시 정의(specialty.js 불변)
  obsidian: 0.9, jade: 0.6,   // ★S5 흑요석(광물 탄력) · 옥(위세재 완만 탄력)
  bronze_tool: 0.7, iron_tool: 0.7,   // ★도구 대체재(청동·철) — tool과 동일 탄력. 누락 시 satiation taper 미발동 → 글럿에도 대장장이 무한 생산(인구당 무한↑) 버그.
  tigerhide: 0.6,   // ★호피(§9 3차) — 위신재(사치 완만 — 부족해도 폭등 대신 프리미엄)
  // 채집물 — 자체 가치 낮음
  fruit: 1.0, vegetable: 1.0, mushroom: 1.0, twig: 0.7, pebble: 0.7,
};

const TRADABLE = Object.keys(ELASTICITY);

// v2 자체 BASE_VALUE override — weapon/tool 만성부족 완화 (BASE 낮춤)
//   원래 v1: weapon=8, tool=5. 너무 anchor가 높아 cap에 박힘.
const BASE_VALUE_V2 = {
  food: 1.0, fish: 1.25, meat: 2.14, cooked_food: 2.0, hide: 2.0,
  herb: 4.0,   // ★약재(§9 2차): 채집 산출 ~15%·호골 — 노동집약 anchor(v1 BASE_VALUE와 동일)
  bone: 1.5, tigerhide: 40,   // ★§9 3차: 뼈(풍부 저가 투입재) · 호피(최고가 위신재 — 희소 0.3/일 사냥 위험이 anchor 근거, v1 동일)
  ramie: 6,   // ★모시(2026-07-13) — 고급 직물 앵커(거친 삼베 hemp 4보다↑·cotton 6급): 저마 방적·표백이 노동집약(한산모시 고증). 산지=고가 수출 특산
  // ★★노동가치 재정합(v1 BASE_VALUE 와 같은 근거 — scripts/test-valuechain.js 참조).
  //   v2 는 v1 대비 무기·도구를 0.625 배로 낮춰 쓰던 이력이 있다(교역 쏠림 억제). 그 비를 유지한다.
  wood: 1.67, stone: 1.67, ore: 1.0,
  tool: 3.0, weapon: 7.5, armor: 7.5,   // v1 12 × 0.625(v2 관행 비)
  bronze_tool: 3.0, iron_tool: 3.0,   // ★도구 대체재(청동·철) — tool과 동일 anchor. satiation 판정용 기준값(누락 시 adj=1 고정→taper 무발동).
  fruit: 1.5, vegetable: 1.5, mushroom: 1.5, twig: 1.0, pebble: 1.0,
  obsidian: 15, jade: 80,   // ★S5 흑요석(예리 교역재, 화살촉·소형칼날) · 옥(위세품 교역재 — 고가). 비교우위 특산.
};

// NPC 1인당 일일 subsistence — 자급 인출량. price-inelastic.
const SUBSISTENCE_PER_NPC = {
  food: 1.0,
  cooked_food: 0.05,
  tool: 0.005,
  // ★무기·갑옷은 *인구당이 아니라 전사(사용자)당* 마모 — tickSubsistence에서 전사 비례 처리.
  //   (옛 weapon/armor 0.002/명: 280명 마을이 0.56/일 소비 > 무기장 생산 → 전사 무장해제 버그)
  // ★주거 수요: 집(한옥)의 건축·보수에 목재·석재 소비. 인구↑(새 집)·유지보수로 지속 수요.
  //   효과: ① 숲 마을 → 나무꾼 수요 ② 석재 시장 형성 → 산골 마을이 석재 수출로 식량 구입(채광 자립).
  wood: 0.05,
  // ★[2026-08-02e ①] 이 0.04 는 **주거 본체**(집·구들·바닥) 몫이다. 담장·숫돌 등 부대 시설 0.02 는
  //   v1 `STONE_MAINT_PC` 가 따로 적는다 — 총 실물 소비 0.06/인/일. **분할 기재이지 이중 기재가 아니다.**
  //   합치는 실험(STONE_MAINT_UNIFY=1 → 여기 0.06 · v1 0)은 3시드 실측이 **기각**했다(인구 −11%):
  //   총 소비는 같은데 가격·부패 목표(subs×30)가 50% 뛰어 노동이 석재로 쏠린다. 손잡이는 남긴다.
  stone: (typeof process !== 'undefined' && process.env && process.env.STONE_MAINT_UNIFY === '1') ? 0.06 : 0.04,
  // ★의류 소비계층(H): 가죽·모피·직물을 마모분 소비 → 이 재화들이 *진짜 수요*(의류)를 가짐.
  //   기존엔 사냥 부산물이 "대리수요"로만 거래됐는데, 이제 명시적 소비 니즈가 demand를 근거지음.
  hide: 0.012, leather: 0.008, fur: 0.005, cotton: 0.006, flax: 0.005, hemp: 0.004,
};

// 거래 수수료 — 양쪽 끝에 부과. 3%면 spread 6%. 사용자 의도: default 3%.
const TAU = 0.03;

// 운반비 — 거리당. 1000 거리당 2.0 가치 손실 (iceberg).
const TRANSPORT_COST_PER_1000 = 2.0;
// ═══ ★★[2026-08-02e ⑥ 말 사역 — 시대 뒤에서 미리 완성] ═════════════════════
//   재민 회부 ⑦의 답. "말 시대가 열리는 날 소비처가 없으면 길들이기만 하는 짐승이 된다."
//   ★소비처를 **교역 EV 안**에 둔다 — `netExportValue`·발주 EV 가 이미 운반비 항을 갖고 있으므로,
//     말은 그 항을 낮추는 것으로 자연 편입된다. 새 재화도, 새 직업도, 새 상태도 만들지 않는다.
//     (고증: 등짐 → 바리·수레. 육상 운반비 하락이 말 보급의 실체다.)
//   ★★열기 전 영향은 **정확히 0 이어야 한다**(배치 1 원칙 — 시대 열기 전후 흥망 분리).
//     그래서 닫힌 시대의 반환값은 곱셈 항등원 `1` 이다: IEEE 에서 `x * 1 === x` 라 **비트 동일**이다.
//     (0.999 같은 '거의 1'을 쓰면 그 순간 궤적이 갈린다 — era-rehearsal 이 그걸 잡는다.)
const HORSE_HAUL_MUL = 0.62;   // 말 보급 후 육상 운반비 배수(등짐 대비 바리·수레). 시대가 열려야 적용.
// ═══ ★★[2026-08-02f ①-3] 원석 교역 금지 — **정합 판단이 먼저다** ════════════════════
//   회부_구리부존과_원석적체 ③ 의 (나)안. 고증은 정확히 이쪽이다: 광석은 무겁고 값이 싸 멀리 안 갔다.
//   ⚠그런데 그 회부가 쓰인 **뒤에** (가)안이 채택됐다 — `_oreMixEff`(원석 조성 장부, 배치 3).
//     (나)는 (가)가 없던 세계의 처방이었다. "수입 원석은 영원히 못 녹는 죽은 돌"이라는 전제가
//     지금은 **거짓**이다. 지금 (나)를 켜면 (가)의 유입 경로(캐러밴이 출발지 조성으로 폴드)가 통째로 죽는다.
//     인계 문서가 그 채택을 "소멸 −50%·주조 +71%의 주역"이라 적는다.
//   ⇒ 그래서 **논증이 아니라 실측으로** 판정한다: 금지 전후로 주조 마을 수·원석 적체·기준선을 같이 잰다.
//     이 손잡이는 그 실측을 하기 위해 존재한다. 기본 OFF.
const ORE_TRADE_BAN = (typeof process !== 'undefined' && process.env && process.env.ORE_TRADE_BAN === '1');
const _oreBanned = (r) => ORE_TRADE_BAN && (r === 'ore'||(T1188_ORE_SPLIT&&OreGoods.isOre(r)));
let _eraModV2;
function _eraV2() { if (_eraModV2 === undefined) { try { _eraModV2 = require('../server/era'); } catch (e) { _eraModV2 = null; } } return _eraModV2; }
function haulMul() {
  const E = _eraV2();
  if (!E || !E.canTame) return 1;
  try { return E.canTame('horse') ? HORSE_HAUL_MUL : 1; } catch (e) { return 1; }
}

// 행상 carry capacity — 한 번에 N단위
const CARGO_PER_TRIP = 100;   // ★처리량 ↑(50→100): 차익거래가 실제로 가격을 청산하도록(LOP 개선). 가격피드백이 과수출 방지.

// v2 r8: 가격 cap 사실상 제거 — 자연 시장 청산.
//   진짜 부족 = ∞에 가까이 가능. 잉여 = ~0.
//   안전장치는 cap이 아니라 carry capacity + stock 비례 부패율로.
const PRICE_ADJ_MIN = 0.01;   // 100배까지 싸짐 (잉여 신호)
const PRICE_ADJ_MAX = 1000;   // 사실상 풀림 (부족 신호 자유)

// === 마을 평균 효용 가중치 (Cobb-Douglas 풍의 α[r]) ===
//   target 계산에 사용. 가중치 높은 자원 = 마을이 더 비축하려 함 → 가격 시그널 강함.
// v2 r13: 영토 확장 자원 (food/wood/stone) utility ↑ — 시장 수요 정합.
//   고대 도시의 자본재 (개간·관개·성벽) 수요 반영.
const UTILITY_WEIGHT = {
  food: 1.5, cooked_food: 0.4, fish: 0.6, meat: 0.6,
  // 유용재 효용(원래값). 철은 야금투입이라 적당히. (부산물 fur·cotton·통나무 등은 의류·직물·건축 대리수요로 정당 → 유지)
  tool: 0.5, weapon: 0.3, armor: 0.3, hide: 0.2, herb: 0.3,   // ★약재: 실수요(요양 단축+일상 복용) — target ~0.5/인, maxAdj ~40
  bone: 0.25, tigerhide: 0.3,   // ★§9 3차: 뼈=저효용 투입재(specialty 0.4를 명시 대체 — 풍부재 과대 target 방지) · 호피=위신 실수요(maxAdj ~40)
  ramie: 0.05,   // ★모시(2026-07-13) — 순수 flow-EMA 수요재: buffer=N×util×1.2를 최소화(0.24N→0.06N). util 0.2는 전 마을에 0.24N 보유수요→비생산 마을이 모시를 *수입*(식량 구매력 소모)→신선 짝비교 s505 605→19 붕괴(식량 드레인)의 진범. 모시는 잉여 산지가 짜서 *수출*하는 고급 직물이지 만인이 쟁여두는 재화 아님 — 수요는 재봉 _cons(flowT)만
  wood: 0.9, stone: 0.7, ore: 0.3, iron: 0.4, iron_tool: 0.5,
  copper: 0.45, tin: 0.55, bronze_tool: 0.6,   // ★청동 투입재(구리·주석)에 실수요. 주석이 희소해 더 높게.
  fruit: 0.1, vegetable: 0.1, mushroom: 0.1, twig: 0.05, pebble: 0.05,
  obsidian: 0.35, jade: 0.4,   // ★S5 흑요석(화살촉·소형칼날 실수요) · 옥(위세재 — ORNAMENTAL LUX_TARGET_PC가 수요 부여)
};
// ★순수 장식재 — use-value 없음(못 먹고 못 만듦). 화폐/위신재 모델링 전엔 수요 0에 가깝게(가짜 수요 제거).
//   (예외적으로 LUX_TARGET_PC 목표 보유 수요는 있음 — 아래 computeShadowPrices. ★호피(§9 3차)도 이 장식재 프레임에 편입: 마을 내 소비 없음·교역 전용)
//   ★iron_relic(철제 위세품, 2026-08-02b) — NPC 는 **생산하지 않는다**. 플레이어가 판 것만 세상에 있다.
//     그래서 세계 재고 = "몇 자루가 세상에 나왔나"이고, 아래 _worldStockOf 유효수요 상한이
//     희소성을 자동으로 값에 반영한다(별도 감쇠 장치를 만들지 않는 이유).
const ORNAMENTAL = { gold: 1, silver: 1, gem: 1, pearl: 1, amber: 1, jade: 1, ivory: 1, tigerhide: 1, iron_relic: 1 };

// === 자원 부패율 — base는 약하게 (인구 영향 X), excess만 강하게 ===
//   stock 비례 부패에서 multiplier가 진짜 일함.
const DECAY_V2 = {
  meat: 0.0005, fish: 0.0005, cooked_food: 0.001,
  fruit: 0.0015, vegetable: 0.0015, mushroom: 0.0015,
  tool: 0.0005, weapon: 0.0002, armor: 0.0002,
  clothes: 0.0008,   // ★의복: 보관 손실(좀·습기) — 착용 마모는 v1 tickVillage의 CLOTH_WEAR가 별도(주 소모)
  hide: 0.001,   // ★생가죽 부패 고증 상향(2026-07-12 수급 감사 v2, 절충 0.0015→0.001): 무두질 없는 생가죽은 빨리 상함 — 0.0005는 호피(애장 0.0003)급 보존이었음(글럿 평형 ~1272/村의 근원). ★0.0015+xm3은 앙상블 기각: s505 623→21 붕괴(널 ×1/1000=636/8 생존 → 칼날 아닌 실기제 — hide 더미가 저축[수출 자본]인 마을의 기반 소각). 잔여 글럿은 무두질(leather 전환, 가치 보존 싱크) 사슬로
  herb: 0.0008,   // ★약재: 말린 약재 — 느린 변질(무한 비축 방지)
  bone: 0.0008, tigerhide: 0.0003,   // ★§9 3차: 뼈=풍화(무한 축적 방지) · 호피=애장 보존(느린 손실 — 세대 단위 상한)
  twig: 0.001, pebble: 0.0002,
  // food도 명시 (v1엔 있지만 v2 자체식 사용)
  food: 0.001,
  // ★비축 손실(과잉 더미) — 돌·광석·나무·곡물은 안 썩는다고 두면 성장기 더미가 영구 잔존.
  //   풍화·흩어짐·도둑·쥐로 *과잉분만* 천천히 손실(excess 가속). 생산은 안 자르니 수출 안전.
  stone: 0.0003, ore: 0.0008, wood: 0.0003,
  obsidian: 0.0003, jade: 0.0002,   // ★S5 석재류 — 거의 안 썩음(과잉 더미만 느린 손실)
  wheat: 0.0012, rice: 0.0012, barley: 0.0012,
  ramie: 0.001,   // ★모시(2026-07-13) — 식물섬유(농산 등가 부패). ramie는 specialty 미등재라 자동 부패 루프 밖 → 명시 필수(누락 시 무부패 무한축적)
  // ★유령 박멸(§9): 비-specialty 산출물의 부패 정의 — 견과는 벌레먹고(구황식량 편입분), 꺾은 꽃은 시듦(산출 중단된 잔존 재고 소진용).
  acorn: 0.001, chestnut: 0.001, walnut: 0.001, wildflower: 0.002,
};

// === Phase 5-5-econ-a: specialty.js 195 자원 통합 ===
//   옛 자원(17종) 호환 유지. 새 자원은 category 따라 elasticity 자동 부여.
try {
  const { RESOURCES: SPECIALTY } = require('../server/specialty');
  for (const [id, r] of Object.entries(SPECIALTY)) {
    if (!(id in ELASTICITY)) {
      // category별 elasticity 자동
      if (r.category === 'agri' || r.category === 'aqua') ELASTICITY[id] = 1.2;
      else if (r.category === 'mineral') ELASTICITY[id] = 0.9;
      else if (r.category === 'gem') ELASTICITY[id] = 0.6;
      else if (r.category === 'spice' || r.category === 'craft') ELASTICITY[id] = 0.7;
      else if (r.category === 'livestock') ELASTICITY[id] = 1.1;
      else if (r.category === 'forest' || r.category === 'forage') ELASTICITY[id] = 1.0;
      else ELASTICITY[id] = 1.0;
      TRADABLE.push(id);
    }
    if (!(id in BASE_VALUE_V2)) BASE_VALUE_V2[id] = r.baseValue || 1;
    if (!(id in UTILITY_WEIGHT)) UTILITY_WEIGHT[id] = r.utility || 0.1;
    // contributes.subsistence 기반 자동 SUBSISTENCE
    if (r.contributes?.subsistence && !(id in SUBSISTENCE_PER_NPC)) {
      SUBSISTENCE_PER_NPC[id] = 0.05 * r.contributes.subsistence;
    }
    // DECAY 자동 — 부패성 자원 (농산물·수산물·꺽채취)
    if (!(id in DECAY_V2)) {
      if (r.category === 'agri' || r.category === 'aqua' || r.category === 'forage') DECAY_V2[id] = 0.001;
      else if (r.category === 'livestock') DECAY_V2[id] = 0.0008;
      else if (r.category === 'spice') DECAY_V2[id] = 0.0002;  // 향신료 보존 잘됨
      else DECAY_V2[id] = 0.0002;
    }
  }
  // ★★[T635 ① 2026-10-04] 조개 팔찌감 = **옥과 같은 꼴의 위신재** — 손잡이 `T635_SHELL_ORNAMENT=1`(기본 끔 · 품목은 `T574_NEW_ITEMS=1` 일 때만 있다).
  //   탄력 · 효용 · 위신재 표 · 부패를 옥(`jade`)의 그 수 그대로(새 수 0) · 기준값은 품목표 값 그대로(위 통합 줄 — 재민 값 칸).
  if (typeof process !== 'undefined' && process.env && process.env.T635_SHELL_ORNAMENT === '1' && SPECIALTY.shell_bangle) {
    ELASTICITY.shell_bangle = ELASTICITY.jade; UTILITY_WEIGHT.shell_bangle = UTILITY_WEIGHT.jade;
    ORNAMENTAL.shell_bangle = ORNAMENTAL.jade; DECAY_V2.shell_bangle = DECAY_V2.jade;
  }
  console.log(`[econ-sim-v2] specialty.js 통합: ${Object.keys(SPECIALTY).length}종 → 총 ${TRADABLE.length} TRADABLE`);
} catch (e) {
  console.warn('[econ-sim-v2] specialty.js 로드 실패 (옛 17종만 사용):', e.message);
}
if(T1188_ORE_SPLIT){
  TRADABLE.splice(TRADABLE.indexOf('ore'),1);
  for(const id of OreGoods.ids){const f=OreGoods.shares()[OreGoods.mineralOf(id)]||0;if(!TRADABLE.includes(id))TRADABLE.push(id);ELASTICITY[id]=ELASTICITY.ore;BASE_VALUE_V2[id]=BASE_VALUE_V2.ore;UTILITY_WEIGHT[id]=UTILITY_WEIGHT.ore*f;DECAY_V2[id]=DECAY_V2.ore;}
}
// ※금 디버그(가치 50000) 제거 — 금은 use-value가 없어 진짜 수요가 없음(사용자 지적).
//   광산촌은 실제 수요재(ore→대장간, stone→주거)로만 자생해야 경제적으로 옳음.

// === 계절 시스템 ===
//   v2 r7: 진폭 축소 — 인구 cycle 진동 완화. 평년 평균 = 1.0 유지.
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
// ★★[T1373 ⑤ 2026-11-18 · ★재민 11-18 "애초에 계절별로 나는 작물이 정해져 있잖아"] 손잡이 `T1373_NO_SEASON_YIELD`(끔 기본 · `'1'` 만 켬 · 끔 = 종전 바이트) —
//   켜면 아래 계절 배수를 전부 1 로(겨울 지력 0.80 · 물 0.85 · 사냥감 0.90 · 나무 0.90 등 · 날씨 · 풍흉 배수는 그대로). 작물 철(`T1179_CROP_SEASON` — 작물마다 심는 달 · 익는 날)과
//   실제 밭(`T1243_FARM_ON`)이 겨울을 따로 내므로 둘을 켠 세계에서 이 배수는 겨울을 두 번 센다(보고 T1373 §5 — 켤지는 재민).
const T1373_NO_SEASON_YIELD = (typeof process !== 'undefined' && process.env && process.env.T1373_NO_SEASON_YIELD === '1');
const SEASON_MULT = {
  spring: { fertility: 1.10, water: 1.0, game: 1.05, wood: 1.0, stone: 1.0, ore: 1.0 },
  summer: { fertility: 1.0, water: 1.15, game: 1.0, wood: 1.05, stone: 1.0, ore: 1.0 },
  autumn: { fertility: 1.15, water: 0.95, game: 1.0, wood: 1.0, stone: 1.0, ore: 1.0 },
  winter: { fertility: 0.80, water: 0.85, game: 0.90, wood: 0.90, stone: 0.95, ore: 0.95 },
};
if (T1373_NO_SEASON_YIELD) for (const _s of SEASONS) for (const _k of Object.keys(SEASON_MULT[_s])) SEASON_MULT[_s][_k] = 1;   // ★[T1373 ⑤] 켬 = 네 철 여섯 칸 다 1(위 표 글자는 그대로 — `test-t931-slotk-ema` 가 글자에서 읽는다)
if (v1.T1419_FOOD_NEED || v1.T1619_BIRTH_AHEAD) v1.t1419Season(SEASON_MULT);   // ★[T1419] 켬 = 버틸 날 함수가 철 배수를 읽는다(끔 = 이 줄 무동작) · ★[T1619] 출생 문(장부 첫 해 흐름)도
// ★★[T570 재민 10-02] 계절 = **달력 정본** `server/calendar.js` 의 달(기상청 봄 3~5 · 여름 6~8 · 가을 9~11 · 겨울 12~2 ·
//   게임일 0 = 1년 3월 1일 · 윤년 4/100/400) — 이 줄 하나가 econ 의 계절이다(사본 0 · `events.seasonOf` 도 같은 함수를 부른다).
//   되돌림 `T570_CALENDAR=0` = 옛 줄(`day % 365` · 경계 90/180/270) 글자 그대로(`calendar.legacySeasonOf`).
const CAL = require('../server/calendar');
function seasonOf(day) { return CAL.seasonOf(day); }

// === 기온 모델(2026-07-12 — 의복·겨울) ===
//   실축(1셀=1m, 존 1.6km)에서 존 *내부* 기온차는 위도가 아니라 고도가 지배(감률 −6.5℃/km) —
//   위도는 존 단위 상수(zoneLatBase — 북방존은 낮게, 존 생성 시 오버라이드). 사계 위상 정합:
//   최한 = 동절 중간(doy 315; seasonOf winter=270~365) · 연교차 ±annualAmp · 일교차 ±diurnalAmp.
//   econ(일 틱)은 일평균·야간최저만 소비 — 시간 곡선(hourFrac: 0=자정 최저, 0.5=정오 최고)은 생활층(밤낮) 인계용 노출.
const CLIMATE = { zoneLatBase: 12, annualAmp: 12, diurnalAmp: 5, lapsePerKm: 6.5, coldRef: 5 };
//   ★[T570] 켬: 연주기 위상 = 달력 `solarFrac`(그해 1월 1일 기점 0..1 · 윤년에도 하루씩 안 밀린다).
//     최한 = `CLIMATE.coldFrac`(존 평년값이 있으면 `weather.applyZoneClimate` 가 1차 조화에서 얹는다) · 없으면 **옛 최한일 doy 315 의
//     달력 자리** `solarFrac(315)`(= 2년 1월 10일 → 평년에선 옛 곡선과 같은 위상 · 새 수 0). 끔은 옛 두 줄 그대로.
function temperatureAt(day, hourFrac, elevKm) {
  let annual;
  if (CAL.ON) {
    const cold = (CLIMATE.coldFrac != null) ? CLIMATE.coldFrac : CAL.solarFrac(315);
    annual = -Math.cos(2 * Math.PI * (CAL.solarFrac(day) - cold));
  } else {
    const doy = ((day % 365) + 365) % 365;
    annual = -Math.cos(2 * Math.PI * (doy - 315) / 365);   // doy315=−1(최한) · doy~132=+1(최난)
  }
  const diurnal = hourFrac == null ? 0 : -Math.cos(2 * Math.PI * hourFrac);
  return CLIMATE.zoneLatBase + CLIMATE.annualAmp * annual + CLIMATE.diurnalAmp * diurnal - CLIMATE.lapsePerKm * (elevKm || 0);
}

// === 이동시간 — 모든 caravan 같은 속도 (NPC_SPEED). 시간 = 거리/속도 (시뮬 1초=1day).
//   평균 마을 거리 ~2500px → 평균 5일. 거리 800~5000 → 시간 자연 결정.
//   사용자 의도: 모든 행상 같은 속도로 걷는 시각.
const NPC_SPEED = 500; // px/sec (= px/시뮬-day)
function travelDaysForDistance(dist) {
  return Math.max(1, Math.round(dist / CARAVAN_DAY_SPEED));
}
// ═══ ★★[T474 2026-09-28 · 표만 · **기본 끔** · 켜기는 재민] 캐러밴 시계를 **몸 걸음에서 유도**하는 팔 ═══════════════
//   T468(고증): 위 500 은 econ 단위(셀×2.5 → 1단위 = 0.4m)로 **200m/일**이다. 몸은 2m/s × 게임일 1,440s = 2.88km/일 — 그 1/14.4.
//   출처: 이 수는 몸에서 온 적이 없다. canadia 시절 "시뮬 1초 = 1일" 의 **동기 수**였다(존 NPC 가 초당 500px 로 걸어 시뮬을
//     따라갔다 — `server/zone.js` `canadiaCaravanSpeed = c.npcSpeed || 500; // px/sec — 시뮬과 동기화`). econ 좌표가
//     셀×2.5 로 바뀐 뒤에도 수는 그대로 남아 단위만 0.4m 로 옮겨 갔다(보고/T474 ⓑ).
//   캐논(모든 NPC 는 일관된 물리 엔티티 · 몸 걸음 하나)에선 **캐러밴 날 = 거리 ÷ 몸 하루 걸음**이다.
//   ⇒ `T474_CARAVAN_WALK=1` 이면 하루 걸음(econ 단위/일) = 몸 px/s × 게임일 초 × 셀당 econ 단위 ÷ 셀 px — **새 수 0**:
//       몸 px/s        = `public/move-model.js` 표의 `baseSpeed`(존 `MOVE_SPEED` 64 가 이 표로 간다 — 계약 test-move-soa ⑱)
//       게임일 초      = `server/zone-config.js` `WORLD.dayLengthMs` ÷ 1000(T368 자 · 존이 econ 을 하루 한 번 굴리는 그 길이)
//       셀 px          = `WORLD.tileSize`(1셀 = 1m = 32px)
//       셀당 econ 단위 = 2.5(호스트 좌표 규약 "econ 좌표 = 셀×2.5" 의 **거울** — 아래 한 줄 · 계약 test-move-soa ⑱)
//     = 64 × 1,440 × 2.5 ÷ 32 = **7,200** econ 단위/일(2.88km/일 · 끔의 ×14.4).
//   ⚠끔(기본 · 미설정 · `1` 밖의 모든 값)이면 `CARAVAN_DAY_SPEED === NPC_SPEED` — 같은 두 수의 나눗셈이라 **비트 동일**이고
//     아래 두 require 는 불리지 않는다(번들 무변).
//   ⚠켬은 node(env) 만이다 — 번들(랩)은 process.env 가 비어 **구조적으로 끔**이다(번들엔 move-model 표가 없다 — WORLD 는 T471 이 실었다 ·
//     켤 때 move-model 을 같이 싣는다 · 안 실으면 아래 함수가 소리 내 던진다).
//   ⚠[T496] 소문은 이제 이 시계의 거울이 아니다 — 소문 = 몸(아래 T489 · **기본 켬**)이라 이 손잡이를 켜면 캐러밴·소문이 **같은 몸 시계**에 선다
//     (T474 켜기 조건 ① 이 풀렸다). `T489_RUMOR_SPLIT=0`(종전 거울 500)과 같이 켜면 그땐 시계 둘이다 — `test-events ⑲` 의 종전 갈래가 빨개진다.
//   ★★[PM land1045 · ★재민 11-04 "걸음도 반드시 켜야 해"] **켬 기본** — `0` 한 글자만 끔(= 종전 500 · 비트 동일). 번들은 몸 정본(`public/move-model.js`)을 싣는다(build-econ-bundle).
const T474_CARAVAN_WALK = (typeof process !== 'undefined' && process.env && process.env.T474_CARAVAN_WALK !== '0');
const ECON_PER_CELL = 2.5;   // ★거울 — 호스트 좌표 규약(villages.js `PX_PER_ECON = SZ / 2.5` · `ev.coord = 셀×2.5` · t17-metrics · 랩) · 계약 ⑱
function caravanWalkPerDay() {   // 몸 하루 걸음(econ 단위/일) — 켬이 쓰고, 표(scripts/t474-clocks.js)가 부른다(사본 0)
  const MM = require('../public/move-model');
  const W = (require('../server/zone-config') || {}).WORLD;
  if (!MM || !MM.DEFAULTS || !(MM.DEFAULTS.baseSpeed > 0) || !W || !(W.dayLengthMs > 0) || !(W.tileSize > 0)) {
    throw new Error('[T474] 몸 걸음 정본(move-model 표 · WORLD)을 못 읽었다 — 번들에선 켤 수 없다');
  }
  return MM.DEFAULTS.baseSpeed * (W.dayLengthMs / 1000) * ECON_PER_CELL / W.tileSize;
}
// ═══ ★★[T489 2026-09-28 → ★T496 **기본 켬**(PM · 재민 거부권) · 되돌림 `T489_RUMOR_SPLIT=0`] 소문 분리 — 소문 = 몸 ═══════════
//   T489: 소문 시계를 캐러밴 시계(T7 거울)에서 떼어 **몸**에 태운다 — 사람이 걸어서 옮기는 소식은 몸 걸음으로 온다(캐논 · 일관된 물리 엔티티).
//     `server/rumor.js` 가 아래 `rumorDaySpeed()`(= `caravanWalkPerDay()` 7,200 econ/일)를 읽는다(사본 0).
//     t17 3시드 **바이트 동일**(장부 안 소문 그래프를 몸 속도로 실제로 돌린 판) — 밀도 ㉮ 는 소문 시계에 안 기댄다 · 소문 평균 지연 8.2 → 1일.
//   T496 ①: **기본 켬** — `0` 한 글자만 끔(종전: 소문 = `NPC_SPEED` 거울 · 비트 동일). 번들(랩)은 빈 env shim 이라 기본(켬)으로 읽히지만
//     **읽는 곳이 없다**(소문이 번들에 없다 · 아래 `rumorDaySpeed()` 를 부르는 곳 0) — 부르면 몸 정본(move-model 표)이 번들에 없어 소리 내 던진다.
//   ⚠T489 가 품었던 캐러밴 갈래(짐 배수 `1` 시속 비 · `day` 하루 비)는 **T496 이 뗐다** — 이 손잡이는 이제 소문만 가른다.
//     캐러밴의 짐은 아래 `T496_CARAVAN_REST` 하나다(PM 이 T489 권고 ③ 에서 하루 비를 골랐다 · 시속 비는 표에만 남는다 — `cargoWalkMul('1')`).
// ★★[T530 2026-09-29 · T521 발견 "캐러밴 283번 중 무기·갑옷·도구 0"] 팔 `T530_TRADE_ARMS`(끔 = 비트 동일).
//   막던 문 = **한 수레 한 품목 · 총이익 최대**(아래 첫째 화물 고르기): 무기·도구는 잉여 문턱은 넘는데(시드 1020 · 800일 · 무기 33%의 마을-날)
//   총이익에서 쌀·생선에 진다(무기 3,557 후보 중 3,377 번 짐 · 떠난 수레 8,832 중 무기 17 · 도구 8 · 갑옷 0).
//   켬이면 잉여(있는 문턱)이고 이익이 나는(있는 관문 `_legProfitPerUnit × 수량 > 0`) 무기·갑옷·도구 다리가 있으면 그 다리를 첫째 화물로 싣는다.
//   식량 끌기(위기 마을)·기회비용 관문은 그 뒤에 그대로 선다. 새 수 0.
const T530_TRADE_ARMS = (typeof process !== 'undefined' && process.env) ? process.env.T530_TRADE_ARMS === '1' : false;
const T489_RUMOR_SPLIT = (typeof process !== 'undefined' && process.env) ? process.env.T489_RUMOR_SPLIT !== '0' : false;
const T468_PORTER = { kmh: [2.4, 3.2], kmDay: [19.3, 24.1] };   // ★T468 짐꾼 자(설계/고증_교역.md §②) — 계약 test-move-soa ⑲
//   짐 배수(새 수 0 · 있는 짐꾼 자 T468 = `설계/고증_교역.md` §② · 보고/T468 §0-ⓑ):
//     `1`   시속 비 = 짐 진 짐꾼 시속(보이저 포티지 실측 2.4~3.2km/h · 짐 41kg — 가운데) ÷ 몸 시속(move-model 표 baseSpeed ÷ 칸 px = 2m/s)
//           = 2.8 ÷ 7.2 = 0.389 — 짐 무게만 뺀다(쉬는 시간은 안 뺀다) · 표에만 쓴다(T489 둘 다·시속 비 판)
//     `day` 하루 비 = 짐꾼 하루 거리(아즈텍 짐꾼 "하루 종일 12~15마일" = 19.3~24.1km — 가운데) ÷ 몸 연속 하루(2m/s × 86,400s = 172.8km)
//           = 21.7 ÷ 172.8 = 0.126 — 짐꾼이 **쉬는 시간까지** 친 읽기(짐 진 시속 2.8km 로 ≈ 7.8시간 걷고 나머지는 쉰다 — 한 표 안에서 맞는다) · T496 팔
//     (86,400 = 하루 초 · 3.6 = km/h ÷ m/s — 단위 환산일 뿐 세계의 수가 아니다)
function cargoWalkMul(mode) {   // 짐 배수 — `1`(시속 비) · `day`(하루 비) — 켬이 쓰고, 표(scripts/t489-table.js)가 부른다(사본 0)
  const MM = require('../public/move-model');
  const W = (require('../server/zone-config') || {}).WORLD;
  if (!MM || !MM.DEFAULTS || !(MM.DEFAULTS.baseSpeed > 0) || !W || !(W.tileSize > 0)) {
    throw new Error('[T489] 몸 걸음 정본(move-model 표 · WORLD)을 못 읽었다 — 번들에선 켤 수 없다');
  }
  const bodyMs = MM.DEFAULTS.baseSpeed / W.tileSize;                 // 몸 m/s(1칸 = 1m) = 2
  const mid = (a) => (a[0] + a[1]) / 2;
  return mode === 'day' ? mid(T468_PORTER.kmDay) * 1000 / (bodyMs * 86400)
                        : mid(T468_PORTER.kmh) / 3.6 / bodyMs;
}
// ═══ ★★[T496 2026-09-28 · 표만 · **기본 끔** · 켜기는 재민 #82] 쉬는 짐꾼 — 캐러밴(몸 시계 위) = 몸 × 하루 비 ═══════════════════
//   T489 ③ 권고(PM 채택): 캐러밴을 걷게 하는 조합 중 가장 덜 움직인다(T489 3시드 ㉮ 1.39~1.50 · 인구 +8.5 %) · 존 캐러밴 몸이 몸의 0.11~0.19배로 걷는다.
//   켬(몸 시계 위)이면 캐러밴 하루 = 몸 7,200 × 하루 비 0.126 = **904** econ/일(0.36km/일 · 새 수 0 — 위 `cargoWalkMul('day')`).
//   몸 시계가 아니면(T474 끔) 곱할 곳이 없다 — 이 손잡이 혼자면 캐러밴 = 종전 500(비트 동일).
//   ⚠끔(기본 · `1` 밖의 모든 값) = T474 그대로(비트 동일 · 아래 require 는 안 불린다) · 번들(랩)은 process 가 없어 구조적으로 끔.
const T496_CARAVAN_REST = (typeof process !== 'undefined' && process.env && process.env.T496_CARAVAN_REST === '1');
function rumorDaySpeed() { return T489_RUMOR_SPLIT ? caravanWalkPerDay() : NPC_SPEED; }   // 소문 시계(econ 단위/일) — rumor.js 가 읽는다(`=0` 이면 종전 거울)
const CARAVAN_DAY_SPEED = T474_CARAVAN_WALK
  ? (T496_CARAVAN_REST ? caravanWalkPerDay() * cargoWalkMul('day') : caravanWalkPerDay())
  : NPC_SPEED;

// 이동 시간 범위 (일) — 거리 무관 3~7일 random (사용자 요청)
const TRAVEL_DAY_MIN = 3;
const TRAVEL_DAY_MAX = 7;

// 거래 사이클
const TRADE_INTERVAL = 3;   // (구 3일 게이트용. 연속교역 전환 후엔 가격캐시 갱신 주기로만 잔존)
// ★교역 동시성 = 여유노동(spare labor)에서 창발 — 하드 %캡·3일게이트 없음.
//   협업·무임금 모델은 1 NPC가 100단위 가치를 날라서 per-NPC 기회비용이 캐러밴 이익에 늘 압도됨
//   → per-NPC 신호로는 동시성 제어 불가(측정 결과 폭주). 대신 "글럿(포만)된 생산능력 = 여유노동"으로 상한.
//   spareCap = N × 포만스로틀 × UTIL. 광석 등 SAT_ALWAYS는 늘 포만 신호 → 식량난 광산촌도 교역 가능.
//   포만스로틀(v._idleFrac) = 1 − 실제생산/잠재생산 (tickVillage에서 누적). UTIL로 안정본 강도(~4%)에 맞춤.
const TRADE_SPARE_UTIL = 0.11;
// ★[T233 2026-09-13] 원정 한 단위의 기대 순이익 — **첫째 화물의 세 줄을 이름만 올린 것**이다(값·순서 무변).
//   `revenuePerUnit = pTo*(1-TAU)` · `costPerUnit = pFrom*(1+TAU) + tc` · `(rev*(1-loss)) - cost`.
//   T231 이 코드로 보인 비대칭 — 첫째는 이 관문을 지나고 둘째는 **관문이 아예 없어** 단위의 62~74%가
//   단위당 적자로 실려 나갔다 — 을 고치려면 둘이 **같은 것**을 불러야 한다. 사본을 만들면 그 순간 갈린다.
function _legProfitPerUnit(pFrom, pTo, transportCostPerUnit, expectedLossRatio) {
  const revenuePerUnit = pTo * (1 - TAU);
  const costPerUnit = pFrom * (1 + TAU) + transportCostPerUnit;
  return revenuePerUnit * (1 - expectedLossRatio) - costPerUnit;
}
// ═══ ★★[T525 2026-09-29 · 재민 확정 "NPC 교역이나 전쟁은 zone 을 넘어서도 발생해야 해 · 거리가 가까우면 상호작용은 완전히 정상"] ═══
//   존 경계를 넘는 교역 — **뼈대**(팔 `T525_CROSS_ZONE` · 기본 끔 · 끔 = `world.xzone` 을 안 읽는다 = 비트 동일).
//   ★econ 은 존마다 그대로다(세계를 합치지 않는다 — 하루 틱·RNG·세계 공급 `_worldStockOf` 전부 제 존). 호스트(존 서버 · 자)가 꽂는 것:
//     world.xzone = { zone, stubs: [xzoneStub(...)], dist(a, b) → econ 거리(걸음 · 두 존 합친 지형) | Infinity, out: [], inbox: [] }
//   ★스텁 = **이웃 존 마을의 질의 캐시**(값·재고·인구 · 시효 하루) — 사본이 아니다: econ 은 스텁에 **쓰지 않는다**(값을 빌려 고를 뿐).
//   ★몸은 넘긴다(순간이동 0): 스텁이 목적지인 캐러밴은 `out` 에 'arrive' 기록(짐·호위·집 값표)을 남기고 기다린다
//     (state 'xzone' · 상인은 계속 묶여 있다). 이웃 존이 **같은 도착 함수**(`_caravanArrive`)로 제 마을에서 팔고 사고(우회도 그 존 안)
//     'return' 기록을 돌려준다 → 이 존이 inbound 로 이어 받아 **종전 귀환 갈래**가 곳간에 넣는다(귀환 약탈도 종전 자리).
//   ★★[T533 2026-09-30] **기록은 몸이 경계 칸에 선 날 넘어간다**(T525 뼈대는 도착일이었다 — 그러면 이웃 존에 몸이 없다).
//     호스트가 `split(제 마을, 스텁)` 을 주면(합친 지형 정본 교역로 — 길 중 제 존 몫 `fLocal` · 경계 칸) 출발 때 넘는 날을 적는다
//     (`_xzCross` = 출발일 + 여정 × fLocal · 몸이 걸을 하루는 있어야 하므로 1일 이상). 받는 존은 **남은 일수**를 제 날에 더해
//     제 몫을 걷고(state 'outbound' · 도착일에 같은 도착 함수) → 팔고 산 뒤 돌아가는 길도 제 몫만큼 걸어(`_xzBack`)
//     경계 칸에 선 날 'return' 을 돌려준다. 여정 전체 일수는 같은 존 교역과 같다(한 경계 늦게 닿는 날은 받는 쪽이 뺀다).
//     `split` 이 없으면(호스트가 안 줌) T525 뼈대 그대로 — 도착일에 넘긴다.
//   ⚠기록은 절대 날짜가 아니라 **남은 일수**를 싣는다 — 존마다 econ 하루 수가 다르다(기동 시각·재부팅).
//   ⚠가는 길 약탈은 **도착 존 호스트**가 정한다(`banditGang(from, to)` 에 스텁이 든다 — 지금 호스트는 스텁 쌍에 갱 0 · 회부).
const T525_CROSS_ZONE = (typeof process !== 'undefined' && process.env && process.env.T525_CROSS_ZONE === '1');
function _xzOn(world) { return !!(T525_CROSS_ZONE && world && world.xzone && typeof world.xzone.dist === 'function'); }
// ★★[T1030 2026-10-31 · T952 회부 2 ㄱ] 손잡이 `T1030_XZ_MARKET`('1' 만 켬 · 끔 기본 · **팔 `T525_CROSS_ZONE` 켬일 때만** 선다 · 끔 = main 바이트) —
//   **교차 존 캐러밴도 장을 연다.** 받는 존(`c._xzHome`)의 도착이 같은 존 T707 장 갈래를 탄다(값만 찍고 `c._mktD` · 정산은 다음 econ 틱 머리 `settleMarketsV2`).
//   계약(기록 셋 — 교역 행 · 돌려보낼 짐 · 짐 레코드)은 **글자 그대로**, 적는 **때**만 옮긴다:
//     ⓐ 도착(D) — 몸 길(`_xzBack` 경계 칸 · 남은 일수)은 종전대로 도착 때 정한다(길은 정산과 무관 · 몸이 장 끝에 그 길로 떠난다).
//     ⓑ 정산(D+1 머리) — 교역 행이 그때 선다(`_t1030Settled` 가 `c._xzRow` 로 쥔다 · 돌려보낼 짐 · 짐 레코드도 `_caravanTrade` 가 그때 싣는다).
//     ⓒ 'return'(`_xzHandBack`) — 장이 선 날(`_mktD`)엔 안 적는다. 귀환 갈래가 `_xzBack.day` 에(경계에 붙은 마을 `leg 0` 이면 정산한 날 = D+1) 적는다.
//   ⓓ 존이 죽으면 — 장 중인 캐러밴은 받는 존 world 에 있다(정산 전 `_t707` 칸까지 · 서버 T728 메타가 마을 행과 같은 경계에 싣는다 — 서버 몫).
//     다시 뜬 존이 호스트를 아직 안 꽂았으면(걸음표 전 `_xzOn` 거짓) 이웃 존 캐러밴의 도착 · 'return' 을 하루씩 미룬다(`_t1030Hold` — 짐은 그 캐러밴에 그대로).
//   ★★[T1376 2026-11-18 · 세션8 · 카드 할 일 2 "제품 결함이면 고친다 · 손잡이는 있는 것 안에서" · 캐논 재민 09-29 "존 경계가 없는 것처럼"] **팔 안 켬 기본**(되돌림 `T1030_XZ_MARKET=0`).
//     결함: 같은 존 상인은 장 명부에 들어 다음 econ 머리 정산까지 장 마당에 서는데(T707 · T1182 — 가상 시계 두 존 판 보인 머묾 3,067ms) 이웃 존 상인은 장 밖에서
//     종전 1게임시간(125ms)만 머물렀고 그 머묾은 현지 자정 창(333ms) 안에서 다 지나 보인 머묾 0 이었다(e2e-xzone-caravan ⓖ0 · ⓘ0 스무 판 다 빨강 — T1352 §6).
//     켬이면 이웃 존 상인도 같은 장 갈래 — 보인 머묾 3,067ms(같은 존과 같다). 이 줄은 팔 `T525_CROSS_ZONE` 켬일 때만 참 ⇒ 팔 끔 세계(기준선 · 라이브) = 바이트 같음.
const T1030_XZ_MARKET = T525_CROSS_ZONE && (typeof process !== 'undefined' && process.env && process.env.T1030_XZ_MARKET !== '0');
function _t1030Hold(world, c) { return T1030_XZ_MARKET && !!(c && c._xzHome) && !_xzOn(world); }
// ★★[T1321 2026-11-14 · T1292 회부 6] 손잡이 `T1321_XZ_DRAIN`('1' 만 켬 · 끔 기본 · 끔 = 아래 줄 늘 false = 종전 바이트) — **끈 판의 안전망.**
//   팔이 꺼졌거나(`T525_CROSS_ZONE` 끔으로 다시 뜬 판) 호스트 · 걸음표가 아직이면(`_xzOn` 거짓) 메타에서 되돌린 이웃 존 캐러밴(`_xzHome`)의 도착 · 'return' 을 적지 않고
//   경계에 선 채 하루씩 미룬다(T1030 미룸과 같은 꼴 — 팔 켬 · 장 손잡이와 무관). 종전: `_xzHandBack` 이 `world.xzone.zone` 을 읽다 예외 → 그날 캐러밴 고리가 통째로 멈췄다.
//   이 존 캐러밴으로 저쪽에 가 있는 것('xzone')은 원래 갈래가 없다(돌아올 'return' 을 기다린다 — 예외 0). 팔이 다시 켜지면 그날부터 종전 그대로 간다.
const T1321_XZ_DRAIN = (typeof process !== 'undefined' && process.env && process.env.T1321_XZ_DRAIN === '1');
// ★★[T1352 2026-11-17 · 세션8 · T1324 회부 15] 손잡이 `T1352_XZ_HOLD`('1' 만 켬 · 끔 기본 · 끔 = 아래 줄 종전 글자 그대로 = 바이트 같음) — **위 안전망을 비우기 명령과 떼어 낸다.**
//   다시 뜬 존(팔 켬)은 이웃 존 걸음표가 서기 전(`_xzOn` 거짓 — 이웃 명부가 와야 워커)에 첫 하루를 연다. 메타에서 되돌린 이웃 존 캐러밴의 'return' 날이 그 하루면
//   `_xzHandBack` 이 `world.xzone.zone` 을 읽다 예외 → 서버 현지 자정 창(T731)이 안 닫혀 그 존 econ 이 멎는다(e2e-xzone-caravan ⓗ4 · ⓗ5 — 실시간 판은 걸음표 · 첫 창 경주라
//   가끔 · 가상 시계 판은 매번 · land1077 한 판 · T1324 판 13). 위 안전망(`_t1321Hold`)은 비우기 env(`T1321_XZ_DRAIN` — 새 넘김 0 · 끄기 절차)와 한 글자라 평소 판엔 없다 ⇒
//   이 손잡이는 미룸만 켠다(비우기 0 · 새 수 0 — 미룸은 T1321 그 꼴: 경계에 선 채 하루씩 · 걸음표가 서면 그날부터 종전 그대로).
//   ★★[T1376 2026-11-18 · 세션8 · T1352 회부 5 · 카드 할 일 2 "제품 결함이면 고친다 · 손잡이는 있는 것 안에서"] **켬 기본**(되돌림 `T1352_XZ_HOLD=0` = 종전 TypeError 글자).
//     가상 시계 두 존 판 스물 판의 끔 열 열 판 다 다시 뜬 닛폰 econ 이 멎었다(ⓗ4 · ⓗ5 · ⓗ'0 · ⓕ) — 결함이다. 미룸 술어는 이웃 존 캐러밴(`_xzHome`)에만 닿는다 —
//     그 캐러밴은 팔 `T525_CROSS_ZONE` 을 켠 판(과 그 판의 메타를 되돌린 판)에만 있다 ⇒ 팔을 안 켠 세계(기준선 · 라이브) = 이 줄 무동작 = 바이트 같음.
const T1352_XZ_HOLD = (typeof process !== 'undefined' && process.env && process.env.T1352_XZ_HOLD !== '0');
function _t1321Hold(world, c) { return (T1321_XZ_DRAIN || T1352_XZ_HOLD) && !!(c && c._xzHome) && !_xzOn(world); }
// 거리 — 스텁이 끼면 호스트에 묻는다(걸음 · 존 경계 너머) · 아니면 종전 정본(`villageDist`) 그대로.
function _xzDist(world, a, b) {
  if ((a && a._xz) || (b && b._xz)) {
    const X = world && world.xzone;
    const d = (X && typeof X.dist === 'function') ? X.dist(a, b) : Infinity;
    return (typeof d === 'number' && !(d !== d)) ? d : Infinity;
  }
  return v1.villageDist(a, b);
}
// 스냅 — **질의에 답하는 쪽**이 부른다(값은 제 존이 이미 가진 것 · 읽기만). 스텁도 핸드오프의 집 값표도 이 한 함수다(사본 0).
//   fresh = 값표를 오늘 다시 셈(핸드오프 — 같은 존 도착이 `computeShadowPrices(c.from)` 를 부르는 그 자리) · 아니면 제 캐시.
function xzoneSnapshot(v, day, fresh) {
  const prices = fresh ? computeShadowPrices(v) : (v._priceCache || computeShadowPrices(v));
  return {
    name: v.name, n: (v.npcs && v.npcs.length) || 0, storage: Object.assign({}, v.storage || {}), prices: Object.assign({}, prices),
    isolated: !!v.isolated, isolatedUntilDay: v.isolatedUntilDay || 0, grudge: v._grudgeBlock ? Object.assign({}, v._grudgeBlock) : null,
    counts: { warrior: (v.counts && v.counts.warrior) || 0, hunter: (v.counts && v.counts.hunter) || 0 },
    foodEMA: (v.surplusEMA && v.surplusEMA.food) || 0, weapQ: v._weapQ, oreMix: (v.land && v.land.oreMix) || null,
    ...(v1.T1192_FISH_SPECIES?{fishCatchMix:v._t1192CatchMix||null}:{}),
    oreMixEff: v._oreMixEff ? Object.assign({}, v._oreMixEff) : null, day,
  };
}
// 스텁 — 받는 쪽이 스냅을 마을 꼴로 편다(econ 이 읽는 칸만). 쓰는 칸은 `tradeStats`(도착 존의 델타 — 집으로 돌려보낸다) 하나.
//   `_xzDay` 는 **받는 존의 날**이다(호스트가 받은 날로 찍는다 — 존마다 날 수가 다르니 보낸 쪽 날로 시효를 재면 안 된다).
function xzoneStub(snap, zone, extra) {
  return Object.assign({
    _xz: true, zone, name: snap.name, npcs: { length: snap.n }, storage: snap.storage, _xzPrices: snap.prices,
    isolated: snap.isolated, isolatedUntilDay: snap.isolatedUntilDay, _grudgeBlock: snap.grudge,
    counts: snap.counts, surplusEMA: { food: snap.foodEMA }, _weapQ: snap.weapQ, land: { oreMix: snap.oreMix },
    ...(v1.T1192_FISH_SPECIES?{_t1192CatchMix:snap.fishCatchMix||null}:{}),
    _oreMixEff: snap.oreMixEff, tradeStats: { caravansRaided: 0, cargoLost: 0, banditsRepelled: 0 }, _xzDay: snap.day,   // 도착 존 약탈 델타(`_caravanArrive` 가 더하는 칸 · 0 에서)
  }, extra || {});
}
// 교역 후보에 얹을 스텁 — 시효 하루 안의 것만(호스트가 못 물었으면 그날은 없다).
function _xzStubData(X, day, evToData) {
  const out = [];
  for (const s of (X.stubs || [])) {
    if (!s || !s._xz || !(day - (s._xzDay == null ? -99 : s._xzDay) <= 1)) continue;
    const d = { v: s, i: -1, prices: s._xzPrices || {}, sent: 0 };
    evToData.set(s, d); out.push(d);
  }
  return out;
}
// 약탈 사상 — 도착 존에서 **집 마을의 스텁**에 떨어지면 델타로 쌓아 집으로 보낸다(스텁엔 사람이 없다 · 쓰지 않는다).
function _xzKillW(c, v, n) { if (v && v._xz) { c._xzEsc = (c._xzEsc || 0) + n; return; } _killWarriors(v, n); }
function _xzKillT(c, v) { if (v && v._xz) { c._xzTraderDead = true; c._done = true; c._abandoned = true; return; } killTrader(c, v); }
// ★[T533] 제 존 몫의 일수 — 여정 `days` 중 길 비 `f` 만큼(반올림) · 두 구간 다 몸이 걸을 하루는 있어야 하므로 [1, days−1]
//   (1일 여정은 그 1일 — 받는 쪽 몫 0 · 한 경계 늦게 닿는 하루가 곧 그 몫이다).
function _xzLeg(days, f) { return days >= 2 ? Math.min(days - 1, Math.max(1, Math.round(days * (f == null ? 1 : f)))) : days; }
// ★[T533] 넘는 날 — `sp` = 호스트 `split(제 마을, 스텁)` 의 답({ fLocal, ptLocal, ptPeer }) · 경계 칸은 호스트가 몸을 세울 자리(econ 은 싣기만).
function _xzCrossOf(day, days, sp) {
  const leg = _xzLeg(days, sp.fLocal);
  return { day: day + leg, leg, f: sp.fLocal, ptLocal: sp.ptLocal || null, ptPeer: sp.ptPeer || null };
}
// ★[T533] 이 존이 받은 오늘 스텁(같은 존·같은 이름 · 시효 하루) — 이웃 존 캐러밴의 집 값표를 도착일 것으로(질의 캐시 · 사본 0).
//   공유 스텁에 쓰지 않도록 얕은 새 겉을 만든다(약탈 델타 `tradeStats` 는 이 캐러밴 것 그대로).
function _xzFreshHome(world, c, day) {
  const X = world.xzone; if (!X || !c.from || !c.from._xz) return;
  for (const s of (X.stubs || [])) {
    if (s && s._xz && s.zone === c.from.zone && s.name === c.from.name && day - (s._xzDay == null ? -99 : s._xzDay) <= 1) {
      c.from = Object.assign({}, s, { tradeStats: c.from.tradeStats || s.tradeStats });
      return;
    }
  }
}
// ═══ ★★★[T299 · ★재민 판정 2026-09-19 로 정정] 둘째 화물과 그 관문 — **기본 끔** ═══════════
//
// 이 절은 T299 가 "기본 켬"으로 앉혔던 자리다. **재민이 같은 날 끔으로 되돌렸다.** 근거는 T299 가 낸 표다:
//   · `twogate` 를 정당화한 근거는 꼬리였다(셋째 판 `<20명` 7곳 · 원안 `two` 소멸 3/15 · T256·T271).
//     **넷째 판에는 그 꼬리가 없다** — 끔 팔이 15시드 전부 `<20명` **0곳** · 소멸 **0/15** ·
//     최소 마을 중앙 36명이다. T244(손잡이 셋 기본 켬)가 이미 들어올렸다.
//   · 그래서 15시드 짝 Δ 는 **여덟 수 · 꼬리 두 집합 · 지니 전부 "못 가름"** 이다(보고/T299 §4).
//   · 15/15 로 남는 유일한 수는 **사건 밀도 ㉯ −7.44%**(2.010 → 1.870)인데, 그 값이
//     **밀도 캐논 띠(2~3일/건) 밖**이다 ⇒ 이롭다는 근거 0 · 캐논을 벗는 비용 1 ⇒ **끔.**
//   · `twobest`(T239) · 관문 셋(T280 ⓐⓑⓒ) 도 그대로 **끔**이다.
//
// 읽는 자리는 이 파일에 **하나**로 남긴다(자리는 T299 가 세운 그것이다 — 값만 뒤집혔다).
//   `server/villages.js` 에는 안 심는다 — T244 가 남긴 그 이유 그대로: 기준선의 자(`scripts/t17-metrics.js`)와
//   랩은 그 파일을 안 지나므로 거기 심으면 **서버만** 켜지고 표와 랩은 다른 세계를 잰다(T221 의 거울상).
//
// ⚠**미설정 = 끔**이고, 켜는 것은 **명시 `1`** 하나다 — `L_CARGO_TWO=1 L_CARGO_TWO_GATE=1`(env) ·
//   `window.L_CARGO_TWO=1`(랩). 손잡이를 안 주면 이 파일은 **다섯째 판과 비트 동일**이다(보고/T299 §7 · 3시드 `cmp`).
//   켠 팔(`=1` 둘)은 보고/T299 §3 의 여섯째 판 수를 그대로 다시 낸다 — 표를 버리지 않는다.
// ⚠명시 주입(`world.cargoTwo` · `world.cargoTwoGate`)이 **가장 세다** — A/B·계측기가 팔을 손으로 잡는다.
//   `false` 주입도 존중한다 — 그래서 `undefined` 검사지 진리값 검사가 아니다.
// ⚠**새 수 0** — 이 절은 문의 기본값만 정한다. 용량·후보·관문식은 한 글자도 안 건드렸다.
function _cargoKnob(name) {                       // 손잡이 문법은 하나다(랩 `window` → node `env`) — `_allocKnob` 과 같은 꼴
  const g = (typeof window !== 'undefined') ? window : null;
  if (g && g[name] !== undefined && g[name] !== null) return String(g[name]);
  if (typeof process !== 'undefined' && process.env && process.env[name] !== undefined) return String(process.env[name]);
  return null;
}
function cargoTwoOn(world) {
  if (world && world.cargoTwo !== undefined && world.cargoTwo !== null) return !!world.cargoTwo;
  const x = _cargoKnob('L_CARGO_TWO'); return x !== null && x !== '0';                  // 미설정 = 끔(기본 · 재민 09-19)
}
function cargoTwoGateOn(world) {
  if (world && world.cargoTwoGate !== undefined && world.cargoTwoGate !== null) return !!world.cargoTwoGate;
  const x = _cargoKnob('L_CARGO_TWO_GATE'); return x !== null && x !== '0';             // 미설정 = 끔(기본 · 재민 09-19)
}
// ★위기 교역 동원(2026-07-13 실험 K): 식량 적자 마을(surplusEMA.food<0)은 포만 유휴노동(_idleFrac)이
//   ~0이라 spareCap=1로 묶여, 글럿된 자산(가죽 등)을 식량과 바꿀 캐러밴을 못 냄(묶인 재산=Sen 자격 붕괴의 기계적 원인).
//   적자 마을에 한해 유휴노동 밖 노동을 소폭 교역에 동원 — 하단 기회비용 게이트가 각 원정 순이익성을 여전히
//   검증하므로 "살 식량이 근방에 있을 때만" 실발주(지역 흉작이면 헛 원정 자동차단). 자기-차익거래(빠진 시장청산력) 주입.
const CRISIS_TRADE_PC = 0.015;   // 적자 마을 위기 동원 상한 = N×0.015 캐러밴(0.03서 하향 — 과동원 제로섬 마을사망 억제 시도)
const FOOD_PULL_TOL = 0.7;   // ★식량 pull(P2): 위기 마을 목적지 관용 — best 이익의 70% 이상이면 식량 잉여 목적지 우선(랭킹 크기 비왜곡)
const FOOD_CLASSES = { food: 1, fish: 1, meat: 1, cooked_food: 1 };   // ★식량 pull: 대금으로 인정하는 칼로리류
// ★식용 등가 전체 편입(스트레스 시험이 잡은 구멍): 실제 칼로리 순환은 연어·해조·견과 등 구황·해산물로도 돈다(158 유령 해산물).
//   staple 4종만으론 위기 마을이 '연어로 대금 받기'를 못 해 고가치 신상품에 생명선을 내줌(synthC 스트레스 505 21/3촌 실측).
//   단일 진실 = v1.FORAGE_FOOD_FACTOR(식량 환산과 동일 집합 — 밀·보리·쌀은 비식용 품종재라 자동 제외).
for (const _fk in (v1.FORAGE_FOOD_FACTOR || {})) FOOD_CLASSES[_fk] = 1;
// ★위신재(사치) 수요 — 장식재의 use-value는 물리소비가 아니라 위신·심리(positional good). 1인당 목표 보유로 수요 부여.
//   없는 마을은 교역으로 수입, 광산촌(부산물로 쟁여둠)은 잉여 수출 → 죽어있던 장식교역이 살아나고 광산촌 수입원 다각화.
// ★위신재 지불의사 상한 — 기준가의 이 배수까지만 낸다.
//   근거: 위신재는 **필수재가 아니다.** 없어도 마을이 안 망하므로 수요가 가격에 탄력적이다.
//   지금까지는 식량과 같은 희소도 곱셈을 써서 "없으면 값이 발산"했다(상아 3,185 = 식량의 2,900배).
//   그 위신재가 줄 수 있는 효용에는 천장이 있다(PRESTIGE_MOD_CAP 0.25 · sat 1인당 2개에서 포화) —
//   천장이 있는 효용에 무한한 값을 치르는 건 경제적 오류다.
const LUX_ADJ_MAX = 3.0;
// ★유효수요(effective demand) — **구할 수 없는 것을 목표로 삼지 않는다.**
//   전에는 target 이 오로지 인구 비례였다. 세계에 한 개도 없는 자원(상아 등)도 target 이 붙고
//   stock 은 0(→0.1 바닥)이라 희소도가 발산했다 — 실측 상아 3,184.9 = 같은 마을 식량의 2,900배.
//   경제학적으로 수요는 **실현 가능할 때만 유효**하다. 세계 총공급 중 내 인구 몫이 상한이다.
//   ⚠"공급 0 이면 가격 0" 으로 하면 안 된다 — 그러면 아무도 캘 이유가 없어져 영영 공급이 안 생기는
//     자기실현적 소멸이 된다(실측: 금·은·옥 재고가 전부 0 으로 사라졌다). 가격은 기준가 근처에 두고
//     **목표만** 제한한다. 캘 유인은 남기고 발산만 막는 것이 옳다.
const EFFDEM_SHARE = 1.5;   // 인구 비례 몫의 이 배수까지만 목표로 삼는다
function _worldStockOf(v, r) {
  const w = v._world;
  if (!w || !Array.isArray(w.villages)) return null;    // 월드 문맥 없으면 판단 보류(기존 거동)
  if (T1625_KNOWN_WORLD && _t1625Ready(w)) { const S = _t1625Sum(w, v, true); return { stock: S.stock[r] || 0, pop: Math.max(1, S.pop) }; }   // ★[T1625] 켬 = A 가 아는 마을들의 합(모르는 마을은 빠진다 · 아래 T1625 머리말) · 끔 = 이 줄 무동작
  let c = w._effDemCache;
  if (!c || c.day !== w.day) {
    c = w._effDemCache = { day: w.day, stock: {}, pop: 0 };
    for (const u of w.villages) {
      c.pop += (u.npcs && u.npcs.length) || 0;
      const st = u.storage || {};
      for (const k in st) if (st[k] > 0) c.stock[k] = (c.stock[k] || 0) + st[k];
      const pb = u.dailyProductionBuf || {};           // 오늘 생산분도 공급이다(첫 산출 즉시 반영)
      for (const k in pb) if (pb[k] > 0) c.stock[k] = (c.stock[k] || 0) + pb[k] * 30;
    }
  }
  return { stock: c.stock[r] || 0, pop: Math.max(1, c.pop) };
}
// ═══ ★★[T1625 2026-12-05 · ★재민 판정 112 "캐러밴이 오가면, 해당 마을끼리 즉시 정보교환. 그렇지 않아도 천천히 거리비례 소문 전파."] 마을은 제가 들은 것만 안다 ═══
//   ★[T1626 덧붙임 하나 · PM 12-05 밤 고침] 소식은 **실제로 마을 사이를 오간 사람만** 나른다 — 종전 "거리 ÷ 소문 하루 걸음" 소문(T1625 꼴)은 **두 팔 다 뺐다**.
//   손잡이 `T1625_KNOWN_WORLD`(★T2095 부터 **켬 기본 `2`** · `=0` 끔 = 아래 함수가 하나도 안 불린다 = 종전 바이트) — 켬 안의 팔을 **값 하나로** 고른다:
//     `=1` ㉮ 배경 소문 0 — 접점(마을 사이 왕래)마다 아는 것 전부를 합친다.
//     `=2` ㉯ ㉮ + 이웃 사슬 — 반경 R 안 이웃끼리 한 고리에 하루(R = 지도에서 나오는 수 · `t1625ChainRadius` · 장부가 선 날 한 번 · 시드마다 다시 셈).
//     `=0` = 끔 · 그 밖의 값(미설정 포함) = `2`.
//   아는 것 장부 `world._t1625` — know: 마을 A → (마을 B → B 의 어느 날 스냅{날 · 곳간 · 생산 버퍼 · 사람 · 값표}). A 가 아는 B = 그 스냅 그대로(잇기 0).
//   ① 하루 머리에 마을마다 그날 스냅(today). 첫날(장부가 선 날) = 모두가 날 0 스냅을 다 아는 채 시작(PM 결정 · T1625 그대로). 자기 자신 = 오늘 스냅.
//   ② 합침(`_t1625Merge`) — 마을마다 **더 새 날**의 스냅만 덮는다(같은 스냅 물체를 옮긴다 = 소식의 나이는 그대로 · 젊어지지 않는다).
//   ③ 접점(표 `계측/T1626_2026-12-05/표-접점.md`): 캐러밴 — 떠날 때 떠난 마을이 아는 것 전부(+ 그날 제 스냅)를 싣고 · 닿은 틱에 도착 마을에 합치고 ·
//      도착 마을이 아는 것 전부(+ 그날 제 스냅)를 싣고 · 돌아온 틱에 떠난 마을에 합친다(제3 마을 소식도 옮긴다 · 길에서 죽으면 안 닿는다).
//      전쟁 층(`sim/war-core.js`) 원정 · 조공은 `world._t1625C`(켬에서만 선다)로 같은 합침을 부른다.
//   ④ ㉯ 사슬: 하루 머리에 A 가 이웃 N 이 **어제 끝에** 알던 것 전부(+ N 의 어제 스냅)를 합친다 — k 고리 = k 날.
//   ⑤ 모르는 마을(장부에 그 마을 스냅이 없다)은 합에서 **빠진다**(0 으로 치지 않는다).
//   읽는 자리(켬): `_worldStockOf`(세계 곳간 · 사람 합 → A 가 아는 합) · v1 `computeVillagePrices` 세계 몫(`world._t1625Ws`) · 캐러밴 재경로 · `netExportValue` ·
//   첫째 · 둘째 화물 받는 값 · 되사 올 짐(받는 마을 곳간 · 사람 · 값) · 목적지 거름(사람 0) — 표 `계측/T1625_2026-12-05/표-읽는자리.md`.
//   ★★[T2095 · PM 12-12 · 재민 판정 112 · 118] **켬 기본** — 미설정(번들 · 랩 포함) = ㉯ `2` · `=1` = ㉮ · `=0` = 끔(되돌림 · 종전 바이트). 그 밖의 값도 `2`.
const T1625_ARM = (() => { const e = (typeof process !== 'undefined' && process.env) ? process.env.T1625_KNOWN_WORLD : undefined; return e === '0' ? 0 : e === '1' ? 1 : 2; })();
const T1625_KNOWN_WORLD = T1625_ARM > 0;
function _t1625Ready(w) { return T1625_KNOWN_WORLD && !!(w && w._t1625 && w._t1625.today); }
//   ㉯ 사슬 반경(econ 단위 — econ 1 = 0.4 m) = 모든 마을이 이어지는 가장 작은 반경 = (곧은 거리 최소 신장 나무의 가장 긴 변) ÷ 2.
//   두 마을이 이웃 = 곧은 거리 ≤ 2R 이고 길(`villageDist`)이 막히지 않음. 길이 막힌 쌍은 변에서 뺀다(섬이면 섬마다 나무 · 그 가운데 가장 긴 변).
function t1625ChainRadius(world) {
  const vs = (world.villages || []).filter((u) => u && !u._xz && u.coord), n = vs.length; if (n < 2) return 0;
  const eu = (i, j) => Math.hypot(vs[i].coord.x - vs[j].coord.x, vs[i].coord.y - vs[j].coord.y);
  const ok = (i, j) => isFinite(v1.villageDist(vs[i], vs[j]));
  const inT = new Array(n).fill(false), best = new Array(n).fill(Infinity); let mx = 0, left = n;
  while (left > 0) {
    let s = -1; for (let i = 0; i < n; i++) if (!inT[i] && (s < 0 || best[i] < best[s])) s = i;
    if (isFinite(best[s]) && best[s] > mx) mx = best[s];
    inT[s] = true; left--;
    for (let j = 0; j < n; j++) if (!inT[j] && ok(s, j)) { const e = eu(s, j); if (e < best[j]) best[j] = e; }
  }
  return mx / 2;
}
function _t1625Nb(world, L) {
  const vs = (world.villages || []).filter((u) => u && !u._xz && u.coord && u.name != null), nb = new Map(), D = 2 * L.R * (1 + 1e-12);
  for (const a of vs) nb.set(a.name, []);
  for (let i = 0; i < vs.length; i++) for (let j = i + 1; j < vs.length; j++) {
    const a = vs[i], b = vs[j]; if (Math.hypot(a.coord.x - b.coord.x, a.coord.y - b.coord.y) > D || !isFinite(v1.villageDist(a, b))) continue;
    nb.get(a.name).push(b.name); nb.get(b.name).push(a.name); }
  L.nb = nb; L.nbN = vs.length;
}
function _t1625Row(L, a) { let r = L.know.get(a); if (!r) L.know.set(a, r = new Map()); return r; }
//   합침 — A 가 표 T(B → 스냅)를 듣는다 · 더 새 날만 덮는다 · 덮은 칸 수를 접점 종류별로 센다
function _t1625Merge(L, aName, T, kind) {
  if (!L || !T || aName == null) return 0;
  const r = _t1625Row(L, aName); let n = 0;
  for (const [b, s] of T) { if (!s || b === aName) continue; const o = r.get(b); if (!o || s.day > o.day) { r.set(b, s); n++; } }
  if (n) { L.stat[kind] = (L.stat[kind] || 0) + n;
    if (L.kc && L.kc.m) L.kc.m.delete(aName); if (L.sc && L.sc.m) { L.sc.m.delete(aName + '\u0001p'); L.sc.m.delete(aName + '\u0001s'); } }
  return n;
}
//   A 가 지금 들려줄 수 있는 것 = A 가 아는 것 전부 + A 의 오늘 스냅(새 Map — 나르는 사람이 들고 간다)
function _t1625Carry(L, aName) { const T = new Map(L.know.get(aName) || []); const s = L.today && L.today.get(aName); if (s) T.set(aName, s); return T; }
//   하루 머리 스냅(곳간 > 0 칸 · 오늘 생산 버퍼 > 0 칸 · 사람 수 — 값표는 값을 매긴 뒤 `_t1625Prices` 가 채운다)
function _t1625Snap(world) {
  let L = world._t1625;
  if (!L) L = world._t1625 = { arm: T1625_ARM, day0: null, snap0: null, today: null, know: new Map(), stat: {}, R: 0, nb: null, nbN: 0, kc: null, sc: null };
  const d = world.day || 0, m = new Map();
  for (const u of world.villages || []) {
    if (!u || u._xz || u.name == null) continue;
    const st = {}, s = u.storage || {}; for (const k in s) if (s[k] > 0) st[k] = s[k];
    const pb = {}, b = u.dailyProductionBuf || {}; for (const k in b) if (b[k] > 0) pb[k] = b[k];
    m.set(u.name, { name: u.name, day: d, storage: st, prod: pb, pop: (u.npcs && u.npcs.length) || 0, prices: null });
  }
  if (L.snap0 == null) {
    L.snap0 = m; L.day0 = d;
    for (const a of m.keys()) { const r = _t1625Row(L, a); for (const [b, s] of m) if (b !== a) r.set(b, s); }
    if (L.arm === 2) L.R = t1625ChainRadius(world);
  } else if (L.arm === 2 && L.today) {
    //   ④ 사슬 — 어제 끝에 알던 것(얼린 표)을 이웃마다 한 고리 건넨다
    const nv = (world.villages || []).filter((u) => u && !u._xz && u.coord && u.name != null).length;
    if (!L.nb || L.nbN !== nv) _t1625Nb(world, L);
    const F = new Map(); for (const a of L.nb.keys()) F.set(a, _t1625Carry(L, a));
    for (const [a, ns] of L.nb) for (const nName of ns) { const T = F.get(nName); if (T) _t1625Merge(L, a, T, 'chain'); }
  }
  L.today = m;
  L.kc = null; L.sc = null; world._t1625Ws = _t1625WsV1;
  if (!world._t1625C) world._t1625C = { carry: (E) => (E && E.name != null ? _t1625Carry(L, E.name) : null), hand: (E, T, kind) => (E && E.name != null ? _t1625Merge(L, E.name, T, kind) : 0) };
}
function _t1625Prices(world, px) {
  const L = world._t1625, m = L && L.today; if (!m) return;
  for (const u of world.villages || []) { const s = u && m.get(u.name); if (!s || s.prices) continue;
    s.prices = Object.assign({}, (px && px.get(u)) || computeShadowPrices(u)); }
}
//   A 가 B 에 대해 아는 것 — { tau(소식의 날) · s0 · s1(늘 null) · f(늘 0) } · 모르면 null · 장부 밖(이웃 존 스텁)이면 undefined
function _t1625Desc(world, a, b) {
  const L = world && world._t1625; if (!L || !L.today || !a || !b || b._xz || a._xz) return undefined;
  const t = world.day || 0;
  let kc = L.kc; if (!kc || kc.day !== t) kc = L.kc = { day: t, m: new Map() };
  let row = kc.m.get(a.name); if (!row) kc.m.set(a.name, row = new Map());
  if (row.has(b.name)) return row.get(b.name);
  const s = (a === b || a.name === b.name) ? L.today.get(b.name) : (L.know.get(a.name) || new Map()).get(b.name);
  const r = s ? { tau: s.day, s0: s, s1: null, f: 0 } : null;
  row.set(b.name, r);
  return r;
}
function _t1625V(d, field, k) {
  const x0 = (d.s0[field] && d.s0[field][k]) || 0;
  if (!d.s1 || !(d.f > 0)) return x0;
  return (1 - d.f) * x0 + d.f * ((d.s1[field] && d.s1[field][k]) || 0);
}
function _t1625Pop(d) { return d.s1 && d.f > 0 ? (1 - d.f) * d.s0.pop + d.f * d.s1.pop : d.s0.pop; }
function _t1625Price(d, res) { const p0 = d.s0.prices ? d.s0.prices[res] : undefined; if (!d.s1 || !(d.f > 0)) return p0;
  const p1 = d.s1.prices ? d.s1.prices[res] : undefined; return (p0 == null && p1 == null) ? undefined : (1 - d.f) * (p0 || 0) + d.f * (p1 || 0); }
//   A 가 아는 값표 한 장(받는 마을 B — 첫째 · 둘째 화물 · 되사 올 짐이 읽는다)
// ★★[T2486 ③ · 답 같음] 손잡이 `T2486_ECON_ONCE`(켬 기본 · `=0` = 종전) — 섞을 둘째 소식(`s1`)이 없으면(지금 늘 그렇다) 아는 값표 = 그 소식의 값표 그대로다: 품목 수백 칸을
//   마을 짝마다 베끼지 않고 그 표를 그대로 읽는다(읽는 이는 안 고친다). 세계 합도 같은 차례로 바로 더한다(중간 모음 없음).
const T2486_ECON_ONCE = !(typeof process !== 'undefined' && process.env && process.env.T2486_ECON_ONCE === '0');
const _T2486_NONE = Object.freeze({});
function _t1625PriceTable(d) { if (T2486_ECON_ONCE && !d.s1) return d.s0.prices || _T2486_NONE; const o = {}; const ks = new Set([...Object.keys(d.s0.prices || {}), ...Object.keys((d.s1 && d.s1.prices) || {})]); for (const k of ks) o[k] = _t1625Price(d, k); return o; }
//   A 가 아는 세계 합(곳간 + 생산 버퍼 × 30 = `_worldStockOf` 의 그 셈 · `withProd` 거짓 = 곳간만 = v1 시세 셈) — 하루 한 번 A 마다
function _t1625Sum(world, a, withProd) {
  const L = world._t1625, t = world.day || 0;
  let sc = L.sc; if (!sc || sc.day !== t) sc = L.sc = { day: t, m: new Map() };
  const key = a.name + (withProd ? '\u0001p' : '\u0001s');
  let S = sc.m.get(key); if (S) return S;
  S = { stock: {}, pop: 0, known: 0 };
  for (const b of world.villages || []) {
    const d = _t1625Desc(world, a, b); if (!d) continue;
    S.known++; S.pop += _t1625Pop(d);
    if (T2486_ECON_ONCE && !d.s1) {   // ★[T2486 ③] 아래 두 줄과 같은 칸 · 같은 차례 · 같은 더하기
      const st = d.s0.storage, K = S.stock; for (const k in st) { const x = st[k] || 0; if (x > 0) K[k] = (K[k] || 0) + x; }
      if (withProd) { const pr = d.s0.prod; for (const k in pr) { const x = pr[k] || 0; if (x > 0) K[k] = (K[k] || 0) + x * 30; } }
      continue;
    }
    const ks = new Set(Object.keys(d.s0.storage)); if (d.s1 && d.f > 0) for (const k in d.s1.storage) ks.add(k);
    for (const k of ks) { const x = _t1625V(d, 'storage', k); if (x > 0) S.stock[k] = (S.stock[k] || 0) + x; }
    if (withProd) { const kp = new Set(Object.keys(d.s0.prod)); if (d.s1 && d.f > 0) for (const k in d.s1.prod) kp.add(k);
      for (const k of kp) { const x = _t1625V(d, 'prod', k); if (x > 0) S.stock[k] = (S.stock[k] || 0) + x * 30; } }
  }
  sc.m.set(key, S);
  return S;
}
function _t1625Dest(a, b) { const w = a && a.v && a.v._world; return (T1625_KNOWN_WORLD && b && b.v && _t1625Ready(w)) ? _t1625Desc(w, a.v, b.v) : undefined; }
function _t1625PbOf(world, av) { const M = new Map(); return (bd) => { let t = M.get(bd); if (t) return t; const d = _t1625Desc(world, av, bd.v); t = d ? _t1625PriceTable(d) : (d === undefined ? bd.prices : {}); M.set(bd, t); return t; }; }
function _t1625WsV1(v) { const w = v && v._world; if (!_t1625Ready(w)) return null; const S = _t1625Sum(w, v, false); return { stock: S.stock, pop: S.pop }; }
//   캐러밴 — 떠날 때 떠난 마을의 그날 스냅 · 떠난 마을이 그날 알던 것 전부(재경로도 읽는다)
function _t1625Depart(world, from) {
  if (!_t1625Ready(world)) return {};
  const L = world._t1625, s = L.today.get(from.name);
  return s ? { _t1625S: s, _t1625K: _t1625Carry(L, from.name), _t1625B: null } : {};
}
//   닿은 틱 — 도착 마을이 캐러밴이 든 것 전부를 합친다 · 캐러밴은 도착 마을이 아는 것 전부(+ 그날 제 스냅)를 싣는다(돌아가 집에 내린다)
function _t1625Arrive(world, c) {
  if (!_t1625Ready(world) || !c._t1625S || !c.to) return;
  const L = world._t1625;
  _t1625Merge(L, c.to.name, c._t1625K || new Map([[c._t1625S.name, c._t1625S]]), 'caravan_arrive');
  c._t1625B = _t1625Carry(L, c.to.name);
}
//   돌아온 틱 — 떠난 마을이 캐러밴이 실어 온 것 전부를 합친다
function _t1625Home(world, c) { if (!_t1625Ready(world) || !c._t1625B || !c.from) return; _t1625Merge(world._t1625, c.from.name, c._t1625B, 'caravan_home'); }
//   캐러밴이 아는 B(= 떠난 마을이 떠난 날 알던 것 + 지금 선 마을이 아는 것 중 더 새 것)
function _t1625CarDesc(world, c, b) {
  const dh = _t1625Desc(world, c.to, b), s = c._t1625K ? c._t1625K.get(b.name) : null, df = s ? { tau: s.day, s0: s, s1: null, f: 0 } : null;
  if (dh === undefined) return undefined;
  if (!dh) return df || null; if (!df) return dh;
  return df.tau > dh.tau ? df : dh;
}
//   껐다 켜기(장부를 들고 나가 다시 들인다) — 스냅은 이름 · 날로 짚어 같은 물체를 다시 잇는다
function t1625Export(world) {
  const L = world && world._t1625; if (!L) return null;
  const P = new Map(), key = (s) => s.name + '\u0001' + s.day, put = (s) => { P.set(key(s), s); return key(s); };
  const today = [...L.today.values()].map(put), snap0 = [...L.snap0.values()].map(put);
  const know = [...L.know.entries()].map(([a, r]) => [a, [...r.values()].map(put)]);
  //   ★[T2292] 길 위 캐러밴이 든 소식(`_t1625S` 떠난 날 스냅 · `_t1625K` 떠날 때 실은 것 · `_t1625B` 닿은 곳에서 실은 것)도 장부의 일부다 —
  //   종전 내보냄은 이 셋을 안 실어, 들인 세계는 그 캐러밴이 닿는 날부터 갈렸다(랩 8마을 날 20 → 날 18 째 갈림 · 서버 `_t2073Pack` 은 실었다). 꼴은 서버 덩이와 같다([id, S, K, B]).
  const mk = (M) => (M instanceof Map ? [...M.values()].map(put) : null), car = [];
  for (const c of (world.caravans || [])) { if (!c || !(c._t1625S || c._t1625K || c._t1625B)) continue; car.push([c.id, c._t1625S ? put(c._t1625S) : null, mk(c._t1625K), mk(c._t1625B)]); }
  return JSON.parse(JSON.stringify({ arm: L.arm, day0: L.day0, R: L.R, stat: L.stat, pool: [...P.values()], today, snap0, know, car }));
}
function t1625Import(world, X) {
  if (!X) return;
  const P = new Map(X.pool.map((s) => [s.name + '\u0001' + s.day, s])), g = (k) => P.get(k);
  const L = world._t1625 = { arm: X.arm, day0: X.day0, snap0: null, today: null, know: new Map(), stat: Object.assign({}, X.stat), R: X.R, nb: null, nbN: 0, kc: null, sc: null };
  L.today = new Map(X.today.map((k) => [g(k).name, g(k)])); L.snap0 = new Map(X.snap0.map((k) => [g(k).name, g(k)]));
  for (const [a, arr] of X.know) L.know.set(a, new Map(arr.map((k) => [g(k).name, g(k)])));
  world._t1625Ws = _t1625WsV1; world._t1625C = null;
  //   ★[T2292] 캐러밴 칸(내보냄에 `car` 가 있을 때만 — 없는 옛 꼴은 종전대로 손대지 않는다) · 같은 열쇠 = 같은 물체
  if (Array.isArray(X.car)) { const mm = (ks) => (Array.isArray(ks) ? new Map(ks.map(g).filter(Boolean).map((s) => [s.name, s])) : null), byId = new Map((world.caravans || []).map((c) => [c.id, c]));
    for (const [id, S, K, B] of X.car) { const c = byId.get(id); if (!c) continue; c._t1625S = S != null ? (g(S) || null) : null; c._t1625K = mm(K); c._t1625B = mm(B); } }
}
const LUX_TARGET_PC = 0.08;   // 1인당 위신재 목표(각 장식재). 이 근처서 만족(체감), 광산촌은 훨씬 위라 수출.
// ★호피(§9 3차) 수출 유보점 = v1 위신 포화점(CAP/W = 0.025/인)×1.2 — 위신 상한을 채우는 만큼만 쥐고 잉여는 교역재(외생 수요는 ORNAMENTAL·LUX_TARGET_PC가 부여).
const TIGERHIDE_KEEP_PC = 1.2 * ((v1.TIGERHIDE_PRESTIGE_CAP && v1.TIGERHIDE_PRESTIGE_W) ? v1.TIGERHIDE_PRESTIGE_CAP / v1.TIGERHIDE_PRESTIGE_W : 0.025);
// ★식량 다양성 수요 — 자체 생산 못 하는 식품군(생선·고기·과일·채소·버섯)은 소량 수입 수요를 가짐.
//   "식량 충분해도 한 가지뿐이면 싼 걸 비싼 다른 식량과 바꿔온다"(사용자). 결핍 시 target↑ → 가격↑ → 교역이 채움.
const VARIETY_FOOD = { fish: 1, meat: 1, fruit: 1, vegetable: 1, mushroom: 1 };
const VARIETY_TARGET_PC = 0.6;   // 자체생산 못 하는 식품군의 1인당 수입 목표(다양성 문턱 0.4 위 — 소비로 깎여도 유지)
// ★청동 희소성: 주석 수출 규칙 — 산지 마을이 전략 비축(자체 청동 독점·위세) 후 얇은 잉여만 수출. 무산지 마을은 만성 주석 부족(청동 편중 유지).
//   keep 크게(1인당) + surplus 얇게 → 소수 교역 마을만 간헐적 청동, 대다수는 석기. TIN_DEPOSIT_RATE·YIELD와 함께 청동무기/명 목표(~0.2) 튜닝 레버.
const TIN_EXPORT_KEEP_PC = 1.2;      // 산지 마을 주석 비축(1인당) — 이만큼 쥐고(자체 청동 병기고 + 위세) 잉여만 수출. 높게=산지 청동 안정+수출 억제(교역 편중 변동↓).
const TIN_EXPORT_SURPLUS_PC = 0.3;   // 이 초과분(1인당)만 수출 후보 — 얇게(전략재 소량 유통). 산지 편차(지리·연결)로 인한 청동 홍수 변동을 억제 → 소수 허브만 청동.
// ★return-glut-cap 배수 — 귀환 마을이 목표재고의 이 배수 이상이면 그 재화는 안 실어옴. 무기(청동검·활)의 과잉 귀환·비축을 차단(청동 수입은 소량만).
const WEAPON_RETURN_GLUT_MULT = 1.3;   // 무기/일반재 공통. 1.3 = 목표(사용자×1.3 등)의 1.3배까지만 허용 → 청동검 소수 수입, 과잉 시 자국 석기로 자급 유도

// 정보 도달 거리 — v1과 동일하게 사용 (createWorld opts.infoRange)

// 약탈 — v1과 같은 식이지만 v2 caravan 구조용으로 재정의
const RAID_BASE = 0.03;
const RAID_PER_100 = 0.04;
const RAID_MAX = 0.5;

// =============================================================================
// 1. shadow price — hyperbolic scarcity
// =============================================================================
// ★동기 계약(2026-07-12): 자원별 산식(target·stock·maxAdj·elast)은 _priceParamsV2(아래 1b. 시장 충격 정산)와
//   동일 유지해야 함 — 수정 시 반드시 양쪽 동기(결정층 가격과 정산층 적분의 일물일가).
// ★★[T726 2026-10-13 · T718 회부 1 · 재민 08-01 "모든 기본 비축 목표 없애라"] **목표 식은 하나다.** 위 동기 계약은 글로만 있었고
//   실제 식은 넷이었다 — 결정(여기) · 정산(`_priceParamsV2`) · 부패(`tickDecay`) · 출발 직후 가격(`tickTradeV2Steps` 두 자리).
//   정산 · 부패엔 08-01 에 결정층에서만 지운 보유 수요 `N × util × 1.2` 가, 출발 직후엔 `N × max(0.5, util × 1.2)` 가 남아 있었고
//   정산 곡선엔 위신재 웃돈 상한 · 원석 상한이 없었다(T718 표본: 결정 ≠ 정산 목표 72,801/102,816 칸 · 정산 값 중앙 3,981배).
//   ⇒ 결정층 식을 그대로 셋으로 뺐다 — `_targetCtxV2`(마을 하나: 자본재 커버리지) · `_targetV2`(품목 하나: 목표 · 유효 재고 · 웃돈 상한)
//     · `_oreCapV2`(원석 상한) + 값 한 줄 `_priceFromV2`. 결정층은 늘 이 넷을 부른다(식을 옮겼을 뿐 — 비트 동일).
//   손잡이 `T726_ONE_TARGET=1`(기본 끔): 정산 · 부패 · 출발 직후도 같은 넷을 부른다(새 수 0). 끔 = 세 자리 종전 식 = main 비트.
const T726_ONE_TARGET = (typeof process !== 'undefined' && process.env && process.env.T726_ONE_TARGET === '1');
// ★★[T732 2026-10-14] **캐러밴 짐에 로트가 실려 다닌다** — 호스트(존 서버 · 손잡이 `T732_MOMENT_LOT=1`)가 곳간 장부 훅을 꽂을 때만.
//   랩 · CLI · 끈 서버는 안 꽂는다 = `_LOTH` null = 아래 훅 줄이 전부 무동작(비트 동일). 훅은 **관측자**다 — 값을 하나도 안 바꾼다:
//   출발(곳간에서 뗀 레코드 → 짐) · 도착(짐 → 받는 곳간 · 약탈·우회로 준 몫은 비율대로) · 되사 옴(받는 곳간에서 뗀 레코드 → 짐) · 귀환(짐 → 집 곳간) · 빈손 귀환(안 판 짐 그대로).
//   짐은 길 위에서 늙는다(자리 = 몸에 지님 · 정산은 꺼낼 때 조회 함수가 한다 — 도착 때 f 를 값에 쓰는 것은 T730 몫).
let _LOTH = null;
function setLotHook(h) { _LOTH = (h && typeof h === 'object') ? h : null; }
// ★★[T784 2026-10-18 · 재민 10-14 · 손잡이 `T784_CARGO_AGE`(T795 켬 기본 · `=0` 끔 = 아래 네 자리가 종전 식 = T784 앞 바이트)] **짐이 길 위에서 늙는다 — 값으로.**
//   T732 는 짐 로트를 관측만 했다(자리 = 몸에 지님 · 도착 때 f 를 값에 쓰는 것은 미뤘다). 켬이면:
//   ⓐ 출발 결정 — 기대 값의 도착 쪽 값 `pTo` 에 **도착 날 신선도**를 곱한다(다리 날 수 `travelDaysForDistance` · 품목 곡선 `spoil.freshnessOf` 정본).
//   ⓑ 도착 매도 — 판 값(`_impactSellV2`)에 **그 짐의 도착 날 신선도**를 곱한다(길 위 실제 날 수 · 우회로 늘어난 날까지 · 같은 곡선).
//      짐 로트(T732 · 켠 서버)는 종전대로 나이째 받는 곳간에 든다 — 값은 장부를 안 읽는다(훅은 관측자 그대로 · 서버 = 랩 = CLI 한 식).
//   짐 수량은 그대로 받는 곳간에 든다(소멸 · 생성 0) — 상한 몫이 곳간에서 어떻게 되는지는 econ 의 상한 규칙 그대로.
//   늙는 품목 = `lots.isLot`(먹을 것 + 썩는 것 · T725) — 그 밖(돌 · 도구 · 원석 …)은 1(spoil 기본 5일을 안 먹는다).
//   랩: 번들이 spoil · lots 를 같이 싣는다(`sim/build-econ-bundle.js` — 곡선 표가 서버와 한 벌).
//   ★[T795 2026-10-18 · PM · 재민 10-14 판정의 결과라 켬 기본] 없음 = 켬 · 되돌림 `T784_CARGO_AGE=0`(= main 10-18 앞 바이트).
const T784_CARGO_AGE = !(typeof process !== 'undefined' && process.env && process.env.T784_CARGO_AGE === '0');
let _t784M;
function _t784Mods() {
  if (_t784M === undefined) {
    try {
      const S = require('../server/spoil'), L = require('../server/lots');
      _t784M = (S && typeof S.freshnessOf === 'function' && L && typeof L.isLot === 'function') ? { S, L } : null;
    } catch (e) { _t784M = null; }
  }
  return _t784M;
}
// ★★[T812 2026-10-19 · T795 회부 2 · 손잡이 `T812_CARGO_TEMP`(T820 켬 기본 · `=0` 끔 = 아래 두 함수가 날 수 그대로 = T820 앞 바이트)] **짐은 장부 시계로 늙는다.**
//   T784 는 길 위 **달력 날 수**를 곡선에 넣었다 — 장부(T732)는 같은 짐을 **기온 가중 노출**(`spoil` · 몸에 지님 seal 1 · damp 0)로 늙힌다.
//   한 해 평균은 같고 철 · 빨리 상하는 짐에서 갈렸다(T795 §3 — 여름 1.76배 · 겨울 0.41배 · 생선 −0.28).
//   켬이면 다리의 나이 = 그 다리 날들의 **하루 노출 합**(`spoil.dayExposure` — `cumExposure` 가 쌓는 그 하루치 · 기온은 날씨 정본 `server/weather.js`).
//   고도 0 · 자리 carry(`spoil.placeFields`) — 장부가 짐에 매기는 그 자리(장부의 정산 `_settle` 도 고도 0). 새 수 0.
//   ⚠공유 누적표(`cumExposure` 의 `_cum`)는 안 건드린다 — 장부는 순간 날(벽시계)로, econ 은 econ 날로 같은 표를 물어 창이 앞뒤로 뛰지 않게(T795 §3 · 벤치 시계 비 5~8).
//     같은 하루치의 합이라 값은 `cumExposure(d0 + n) − cumExposure(d0)` 와 같다(test-cargo-age ⑦).
//   랩: 번들이 날씨 정본을 싣는다(없으면 하루 노출 1 = 날 수 — 서버와 갈린다).
//   ★[T820 2026-10-20 · PM 결정 — 곡선 하나 · 장부와 econ 이 같은 노출을 읽는다] 켬 기본 · 되돌림 `T812_CARGO_TEMP=0`(= T820 앞 바이트).
const T812_CARGO_TEMP = !(typeof process !== 'undefined' && process.env && process.env.T812_CARGO_TEMP === '0');
// ★★[T840 2026-10-21 · T812 회부 4 · 손잡이 `T840_LEG_ELEV`('1' 만 켬 · 끔 = 다리 고도 0 = main 바이트)] **다리 노출에 마을 고도를 — 장부와 같이.**
//   다리의 고도 = 그 다리를 **장부가 정산하는 자리**의 고도 = 도착 마을(짐이 받는 곳간에 내려질 때 장부가 몸에 지님 구간을 정산한다 —
//   장부의 `unload` · 같은 손잡이). 정산 정본(`spoil.exposureAt` · `dayExposure`)은 구간 하나에 고도 하나다 — 섞는 꼴을 새로 안 짓는다.
//   고도 값 = econ 기온이 이미 쓰는 그 값(`_elevKmOf` — 호스트 지형층 주입 훅 · 미설치 0). ⚠지금 어떤 호스트도 넣지 않는다(산 높이 35m 캐논 ·
//   존 `elevKmAt` 도 0) ⇒ 오늘의 세계에선 켜도 값이 같다(보고/T840 §0).
const T840_LEG_ELEV = (typeof process !== 'undefined' && process.env && process.env.T840_LEG_ELEV === '1');
// ★[T1148] 다가오는 겨울 끝까지 H 날 · 그 날들의 추위 합 — 위 기온 정본(`temperatureAt` · 밤 = 낮 − 일교차 · 추위 = (기준 − 밤) ÷ 15 — 마을 틱의 그 식)을 내일부터 센다.
//   추위가 > 0 인 첫 철을 만나 그 철이 끝나는 날에서 멈춘다 · 두 해(730날) 안에 추운 날이 없으면 H = 0(추위 빚 없음). 새 수 0(730 = 두 해 — 철 하나를 반드시 지나는 창).
// ★[T1565 · 순수 뽑아내기 — 값 무변] 한랭 스트레스 = (기준 − 밤 기온) ÷ 15 를 0..1 로 — 마을 틱(`_villageBody`)이 쓰던 그 식. 플레이어 불의 하루 땔감(`t1518FuelPC`)이 그 자리 · 그날의 값을 같은 함수로 묻는다.
function coldStressOfNight(tNight) { return Math.max(0, Math.min(1, (CLIMATE.coldRef - tNight) / 15)); }
function coldStressAt(day, elevKm) { return coldStressOfNight(temperatureAt(day, null, elevKm) - CLIMATE.diurnalAmp); }
function _t1148Ahead(day, elevKm) {
  let H = 0, cs = 0, seen = false;
  for (let t = 1; t <= 730; t++) {
    const c = Math.max(0, Math.min(1, (CLIMATE.coldRef - (temperatureAt(day + t, null, elevKm) - CLIMATE.diurnalAmp)) / 15));
    if (c > 0) { seen = true; cs += c; H = t; } else if (seen) break;
  }
  return seen ? { H, cs } : { H: 0, cs: 0 };
}
function _elevKmOf(v) { return (v && v.land && v.land.elev) || 0; }   // 호스트(지형층) 고도 주입 훅 — 미설치=0(해수면) 무해
const _t812Pre = new Map();   // 떠난 날 · 고도 → [0, 첫날 노출, 둘째 날까지 …] (그 날부터의 누적 · 날마다 한 번만 센다)
function _t812Exp(day0, days, elevKm) {   // 떠난 날 · 날 수(· 고도 km — T840) → 길 위 노출(소수 날이면 그 몫만큼 다음 날 하루치)
  const M = _t784Mods(), S = M && M.S;
  if (!S || typeof S.dayExposure !== 'function') return days;
  const d0 = Math.floor(Number(day0) || 0), x = Math.max(0, Number(days) || 0), n = Math.floor(x), fr = x - n;
  const e = +(elevKm || 0), key = e ? `${d0}|${e}` : d0;   // 고도 0 은 종전 열쇠 그대로
  let P = _t812Pre.get(key);
  if (!P) { P = [0]; _t812Pre.set(key, P); if (_t812Pre.size > 64) _t812Pre.delete(_t812Pre.keys().next().value); }
  const pf = S.placeFields('carry');
  const need = fr > 0 ? n + 1 : n;
  while (P.length <= need) P.push(P[P.length - 1] + S.dayExposure(d0 + P.length - 1, e, pf.w) * pf.m);
  return fr > 0 ? P[n] + fr * (P[n + 1] - P[n]) : P[n];
}
function _t784F(res, days, day0, elevKm) {   // 품목 · 길 위 날 수(· 떠난 날 — T812 켬이면 그 날부터의 노출 · 고도 — T840 켬이면 그 다리의 고도) → 신선도(늙지 않는 품목 1)
  const M = _t784Mods();
  if (!M || !M.L.isLot(res)) return 1;
  const f = M.S.freshnessOf(res, (T812_CARGO_TEMP && day0 != null) ? _t812Exp(day0, days, T840_LEG_ELEV ? elevKm : 0) : days);
  return f > 0 ? f : 0;
}
function _t784Arrive(c, res, day) {   // 도착 순간 그 짐의 신선도 — 길 위 날 수(출발 결정과 같은 곡선 · 같은 날 셈)
  const d0 = day - c.departDay;
  const n = Math.max(0, c._xzHome ? Math.max(d0, +c.travelDays || 0) : d0);   // 이웃 존에서 넘어온 짐은 departDay 가 넘어온 날이다
  return _t784F(res, n, day - n, _elevKmOf(c.to));   // ★[T812] 떠난 날 = 도착 날 − 길 날 수(이웃 존 짐도 같은 셈) · ★[T840] 도착 마을 고도
}
// ═══ ★★[T1152 2026-11-04 · ★재민 11-04 T1136 ㄱ "교역 바구니는 최종적으로 도달해야 할 목표"] **바구니가 서는 값 곡선 — 시장 깊이 · 운반비**
//   손잡이 `T1152_MARKET`('1' 만 켬 · 끔 기본 = 아래 갈래가 한 줄도 안 닿는다 = 종전 바이트 · 번들(랩)은 process 가 없어 끔).
//   ① **식량 값 곡선의 두 수(목표 30날 · 탄력 1.2)를 유도한 수로**(카드 식 `1.0 × (목표 ÷ 재고)^1.2 · 목표 = 인구 × 30날` 의 그 `food` 한 품목 · 품목마다의 곡선 그대로).
//      읽는 정본은 **지금 세계의 곳간**이다(기본 판 — 밭은 날마다 곳간에 든다 `T100_FIELD_YIELD` 끔 · 곳간 손실은 econ `tickDecay` · `T789` 끔):
//      · H(목표 날) = **달력의 고비** — 한 해(봄 기점 · 윤년) 날마다 밭 배수 m(d) = `SEASON_MULT[seasonOf(d)].fertility`, 평균 m̄ 에 맞춘 마을이
//        (1 − m/m̄) 를 쌓아 가장 깊이 파이는 구간 합(= 겨울 · 18.9날) — 그만큼 먹을 것을 쥐고 들어가야 다음 밭이 메운다.
//      · 반값 재고 X = 목표 위 낱개가 먹히기까지(재고가 H 날치로 내려오기까지) 곳간 손실로 반이 사라지는 재고 — ∫_H^X ρ(x) dx = ln 2 ·
//        ρ(x) = x 날치를 쥔 곳간의 하루 손실률(정본 `tickDecay` 를 가짜 마을 하나에 그대로 — 과잉 가속 포함 · 사본 0) ⇒ 반값 배수 m = X ÷ H · 탄력 e = ln 2 ÷ ln m.
//      · 유효 재고의 구조 적자 선반영(`surplusEMA.food` < 0)도 × H(종전 × 30). 천장 · 바닥 · 기준값 · 다른 품목은 그대로.
//      (측정 갈래) `T1152_SRC=life` = 생활층 읽기(밭 달력 `crops.daysToFirstHarvest` · 길 위 신선도 `spoil` — `T100_FIELD_YIELD` 켬 세계의 수):
//        H = 다음 거둠까지 날(수명 180 상한) · m = 1 + 반감(90) ÷ H. `T1152_POOL=1` = 열량 하나의 시장(식량 환산 25종을 한 곡선에 — 낱개 값 = φ × p열량).
//        `T1152_CAL_LEGACY=1` = H 30 · 탄력 1.2(종전 수) · `T1152_DEF30=1` = 적자 선반영만 30날 · `T1152_ONLY=cal|tc` = 한 갈래만.
//   ② **운반비 = 상인 하루 몫 × 다리 날 × 낱개 kg ÷ 몸 짐.** 종전 낱개당 2/1,000 거리(빙산 — 무게 · 걸음 · 사람과 무관)를
//      몸 걸음(`CARAVAN_DAY_SPEED` — T474 켬 7,200/일) · 상인 하루 몫(그 원정의 가장 값싼 생산자 한계값 `lowestProducer.mv` — 기회비용 관문과 같은 수) ·
//      짐 kg(정본 `weights` · 몸 짐 정본 `carry.CAP_KG`)에서: 낱개 하나가 차지한 몸 짐 몫만큼의 걸음 값 · 말 시대 배수(`haulMul`) 그대로.
//   ③ 치를 힘(받는 마을이 내줄 수 있는 것)은 표만 — 새 장치(외상 · 구호 · 금고 · 사람 손 · 교환 조건)는 회부(보고/T1152 §3).
const T1152_MARKET = (typeof process !== 'undefined' && process.env && process.env.T1152_MARKET === '1');
const _T1152_ENV = (typeof process !== 'undefined' && process.env) ? process.env : {};
const T1152_CAL = T1152_MARKET && _T1152_ENV.T1152_ONLY !== 'tc';
const T1152_TC = T1152_MARKET && _T1152_ENV.T1152_ONLY !== 'cal';
const T1152_POOL = T1152_CAL && _T1152_ENV.T1152_POOL === '1';
const T1152_SRC_LIFE = T1152_CAL && _T1152_ENV.T1152_SRC === 'life';
const T1152_CAL_LEGACY = T1152_CAL && _T1152_ENV.T1152_CAL_LEGACY === '1';
const T1152_DEF30 = T1152_CAL && _T1152_ENV.T1152_DEF30 === '1';
let _t1152Mods;
function _t1152M() {
  if (_t1152Mods === undefined) {
    let Cr = null, Sp = null;
    try { Cr = require('../server/crops'); } catch (e) { Cr = null; }
    try { Sp = require('../server/spoil'); } catch (e) { Sp = null; }
    _t1152Mods = (Cr && typeof Cr.daysToFirstHarvest === 'function' && Sp && typeof Sp.shelfOf === 'function' && typeof Sp.freshnessOf === 'function') ? { Cr, Sp } : null;
  }
  if (!_t1152Mods) throw new Error('[T1152] 달력 · 저장 정본(crops · spoil)을 못 읽었다 — 번들에선 켤 수 없다');
  return _t1152Mods;
}
let _t1152Keep = null;
function _t1152KeepHalf() {   // (생활층 읽기) 저장 수명 · 반감 날(길 위 신선도 정본 — 신선도 0 · 0.5 가 되는 나이 · 이분법)
  if (_t1152Keep) return _t1152Keep;
  const S = _t1152M().Sp, keep = S.shelfOf('food');
  let lo = 0, hi = keep;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (S.freshnessOf('food', mid) > 0.5) lo = mid; else hi = mid; }
  _t1152Keep = { keep, half: (lo + hi) / 2 };
  return _t1152Keep;
}
// 달력의 고비(곳간 읽기) — 그 날이 든 봄 기점 해의 날마다 밭 배수로 (1 − m/m̄) 의 가장 깊은 구간 합(두 해를 이어 해 경계를 넘는 구간도 · 평년은 겨울 한 덩이)
const _t1152LeanY = new Map();
function _t1152Lean(day) {
  const y = CAL.springYearOf(Math.floor(+day || 0));
  let c = _t1152LeanY.get(y);
  if (c) return c;
  const d0 = CAL.dayOf(y, 3, 1), d1 = CAL.dayOf(y + 1, 3, 1), m = [];
  for (let d = d0; d < d1; d++) m.push((SEASON_MULT[seasonOf(d)] || {}).fertility || 1);
  let sum = 0; for (const q of m) sum += q;
  const mean = sum / m.length;
  let best = 0, cur = 0;
  for (let k = 0; k < 2 * m.length; k++) { cur = Math.max(0, cur + (1 - m[k % m.length] / mean)); if (cur > best) best = cur; }
  c = { y, len: m.length, mean, H: best };
  _t1152LeanY.set(y, c);
  return c;
}
// 곳간 식량 하루 손실률 — x 날치(인구 100 · 식량 100x)를 쥔 가짜 마을에 정본 `tickDecay` 를 한 번(옹기 0 · 다른 품목 0 · 사본 0)
let _t1152Probing = false;
function _t1152Rho(x) {
  const N = 100, v = { npcs: new Array(N).fill(null).map(() => ({})), storage: { food: x * N }, counts: {}, _consEMA: {}, surplusEMA: {}, dailyProductionBuf: {}, treasury: {} };
  const L = _LOTH; _LOTH = null;   // 가짜 마을은 호스트 곳간 장부에 없다(장부 훅을 잠깐 내린다 · 랩은 늘 null)
  _t1152Probing = true;            // (T726 켬이면 부패 목표가 `_targetV2` 를 부른다 — 재는 동안 식량 곡선 훅은 쉰다 · 되부름 0 · 부패 물리 = 종전 목표 30날)
  try { tickDecay(v); } finally { _LOTH = L; _t1152Probing = false; }
  return 1 - v.storage.food / (x * N);
}
const _t1152HalfX = new Map();
function _t1152Half(H) {   // ∫_H^X ρ = ln 2 인 X(사다리꼴 · 걸음 0.25날 · 결정론)
  let X = _t1152HalfX.get(H);
  if (X != null) return X;
  let I = 0, x = H, a = _t1152Rho(x);
  const dx = 0.25;
  while (I < Math.LN2 && x < 1e5) { const b = _t1152Rho(x + dx); I += (a + b) / 2 * dx; x += dx; a = b; }
  X = x; _t1152HalfX.set(H, X);
  return X;
}
const _t1152Day = new Map();
function _t1152Cal(day) {   // 그날의 식량 곡선 { H 날 · 탄력 e · 반값 배수 m · 읽기 src · (곳간) 반값 재고 X · (생활층) 다음 거둠 · 수명 · 반감 }
  const d = Math.floor(+day || 0);
  let c = _t1152Day.get(d);
  if (c) return c;
  if (T1152_CAL_LEGACY) { const m = Math.pow(2, 1 / (ELASTICITY.food || 1)); c = { src: 'legacy', H: 30, e: ELASTICITY.food || 1, m }; }
  else if (T1152_SRC_LIFE) {
    const K = _t1152KeepHalf(), next = _t1152M().Cr.daysToFirstHarvest(d);
    const H = Math.max(1, Math.min(K.keep, next != null && next > 0 ? next : K.keep)), m = 1 + K.half / H;
    c = { src: 'life', H, e: Math.LN2 / Math.log(m), m, next, keep: K.keep, half: K.half };
  } else {
    const L = _t1152Lean(d), H = Math.max(1, L.H), X = _t1152Half(H), m = X / H;
    c = { src: 'granary', H, e: Math.LN2 / Math.log(m), m, X, y: L.y };
  }
  _t1152Day.set(d, c); if (_t1152Day.size > 1000) _t1152Day.delete(_t1152Day.keys().next().value);
  return c;
}
// 식량 곡선(풀지 않은 판 · 기본) — 그 품목 곡선의 날 수(목표의 닻 subs × 30 = 인구 × 30)를 H 로 · 탄력을 e 로 · 적자 선반영 × H. `food` 밖은 그대로(같은 객체).
//   목표 = max(subs × 30, 보유 · 흐름 · 파생 항) — 식량은 subs × 30(= 30N)이 늘 이긴다(보유 1.8N · 흐름 가드 0 · 파생 0 · 다양성 표 밖 — 하네스가 잰다) ⇒ × H/30 = 인구 × H.
function _t1152Food(v, r, P) {
  if (!T1152_CAL || T1152_POOL || r !== 'food' || !P || _t1152Probing) return P;
  const C = _t1152Cal(v._world ? v._world.day : 0);
  P.target = P.target * C.H / 30;
  if (v.surplusEMA && v.surplusEMA.food < 0) P.sEff = Math.max(0.1, Math.max(0.1, _t859Stock(v, r)) + v.surplusEMA.food * (T1152_DEF30 ? 30 : C.H));   // 종전 두 줄과 같은 차례(바닥 → 선반영 → 바닥)
  P.e = C.e;
  return P;
}
// 그 곡선이 선 품목인가(출발 직후 값 · 계측) — 풀지 않은 판 = `food` · 열량 시장 = 식량 환산이 있는 품목
function _t1152Own(v, r) { return T1152_CAL && (T1152_POOL ? _t825FoodPer(v, r) > 0 : r === 'food'); }
// (측정 · `T1152_POOL=1`) 열량 하나의 시장 — 열량 곡선을 품목 r 의 낱개 좌표로(φ = 낱개 하나의 식량 환산) · 반환 꼴은 `_targetV2` 와 같다(같은 적분 · 같은 클램프).
//   목표 = 인구 × H(위 읽기) · 유효 재고 = 곳간 열량(정본 `totalFoodEquivalent`) + 구조 적자 × H · 낱개 좌표 = 열량 좌표 ÷ φ · 다양성 · 품목 제 목표는 이 품목들에선 안 쓴다.
//   문맥(ctx)이 있으면 마을 열량 · 목표를 한 번만 센다(결정층 값표 226 품목 가운데 25 가 이 자리).
function _t1152CalParams(v, r, phi, ctx) {
  let K = ctx ? ctx._t1152 : null;
  if (!K) {
    const N = v.npcs.length || 1, w = v._world, C = _t1152Cal(w ? w.day : 0);
    let S = +v1.totalFoodEquivalent(v) || 0;
    if (v.surplusEMA && v.surplusEMA.food < 0) S += v.surplusEMA.food * (T1152_DEF30 ? 30 : C.H);
    const util = UTILITY_WEIGHT.food || 0.1;
    K = { T: (SUBSISTENCE_PER_NPC.food || 0) * N * C.H, S: Math.max(0.1, S), e: C.e, maxAdj: Math.min(PRICE_ADJ_MAX, 10 * Math.pow(10, util * 2)) };
    if (ctx) ctx._t1152 = K;
  }
  return { base: (BASE_VALUE_V2.food || 1) * phi, e: K.e, target: K.T / phi, sEff: K.S / phi, physical: Math.max(0, v.storage[r] || 0), maxAdj: K.maxAdj };
}
// 낱개 운반비 — 상인 하루 몫 × 다리 날(몸 걸음) × 낱개 kg ÷ 몸 짐 kg × 말 시대 배수(종전 항 그대로)
function _t1152TcD(mv, days, r) { return Math.max(0, +mv || 0) * Math.max(0, +days || 0) * _t1136Kg(r) / _t1136CapKg() * haulMul(); }
function _t1152Tc(mv, dist, r) { return _t1152TcD(mv, Math.max(0, +dist || 0) / CARAVAN_DAY_SPEED, r); }
// 바구니 예약(T1136 ①)의 열량 몫 — 그 마을에 먼저 닿을 짐 가운데 식량 환산이 있는 품목의 열량 합(같은 열량 곡선을 민다 · φ 로 나누면 품목 낱개 좌표)
function _t1152RvCal(R, v, tBy) {
  const a = R && R.get(v); if (!a) return 0;
  let s = 0; for (let i = 0; i < a.length; i += 3) if (a[i + 2] <= tBy) { const f = _t825FoodPer(v, a[i]); if (f > 0) s += a[i + 1] * f; }
  return s;
}
// 마을 하나의 문맥 — 자본재 커버리지(결정층 식 그대로).
function _targetCtxV2(v) {
  const N = v.npcs.length || 1;
  // ★자본재(capital goods) 커버리지 — 도구·무기·갑옷은 *소비재가 아니라 내구 자본*.
  //   목표재고 = 사용자 1인당 1개(소비재 버퍼 N×0.5 폐지 — 인구 절반을 무기로 두려던 가짜수요).
  //   • 도구 3종(돌·청동·철)은 *대체재* → 합산 재고로 평가(청동 마을서 돌도구 고갈→가짜 폭등→대장장이 폭주 방지).
  //   • 무기/갑옷 = 전사 1인당 1개(+선제 비축 바닥). 충원되면(coverage≥1) 추가분 가치 ~0 → 가격 바닥 → 쏠림·과잉생산 해소.
  const cnt = v.counts || {};
  let toolDeps = 0;
  for (const j in cnt) { const jd = v1.JOBS[j]; if (jd && jd.toolDependent) toolDeps += cnt[j] || 0; }
  const warN = cnt.warrior || 0;
  const toolStock = (v.storage.tool || 0) + (v.storage.bronze_tool || 0) + (v.storage.iron_tool || 0);
  const CAP_TARGET = {
    tool: Math.max(1, toolDeps), bronze_tool: Math.max(1, toolDeps), iron_tool: Math.max(1, toolDeps),
    weapon: Math.max(2, warN * 1.2), armor: Math.max(1, warN),   // 무기 바닥2 = 약탈위협 선제비축 시드. (★§9 3차 실측: 사냥꾼 포함 시 t=0 전 마을 무기 희소폭등 → 캐러밴이 식량 대신 무기 쏠림 → 시드7 인구 -36%·마을 소멸 — 활 조달은 가격 신호 아닌 마을 내 무기장 노동(weaponsmithTarget)+시드 재고로)
    clothes: Math.max(2, N * 1.2),   // ★의복(2026-07-12): 1인 1벌+여벌 — 자본재 커버리지(도구 동형)
  };
  const CAP_STOCK = { tool: toolStock, bronze_tool: toolStock, iron_tool: toolStock };  // 도구는 *합산* 재고로 희소도 평가
  return { N, CAP_TARGET, CAP_STOCK };
}
// 품목 하나 — 목표 · 유효 재고 · 웃돈 상한(결정층 식 그대로 · 네 자리가 부른다). 값은 `_priceFromV2`.
// ★[T1149 ⓒ] 가을 · 겨울이면 다가오는 겨울에 남은 날(econ 달력 정본 — v1 `t1149WinterDays`) · 그 밖 · 끔 = 0
function _t1149Wd(v) {
  if (!(v1.T1149 && v1.T1149.buy)) return 0;
  const day = v && v._world && Number.isFinite(v._world.day) ? v._world.day : null; if (day == null) return 0;
  const s = seasonOf(day);
  return (s === 'autumn' || s === 'winter') ? v1.t1149WinterDays(day) : 0;
}
// ★[T1419] 생존 목표 날 수 — 끔 = 30(종전 글자 · v1 함수 안 부름) · 켬 = v1 `t1419Subs`(식량 4류만 한 함수 · 그 밖 30)
// ★[T1725 ⓑ] 생존 몫 항 — 켬 · 나무 = 그날 바란 땔감 통나무 × 같은 날 수(바란 칸이 아직 없으면 0) · 그 밖 · 끔 = 종전 `subs × _t1419Sub` 그대로(동기 계약 세 자리 `_targetV2` · `_priceParamsV2` · `tickDecay` + PM 덧붙임: `_exportCandidatesV2` 남길 양 · 짐 떠난 뒤 값 다시 셈 두 곳 · `_returnGluttedV2`)
function _t1725Subs(v, r, subs) { if (v1.T2177_WOOD_AHEAD && r === 'wood' && v._t2177Ah > 0 && v._t2177B > 0) return Math.max(_t1725Subs0(v, r, subs), v._t2177B * v._t2177Ah);   // ★[T2179] 켬 = max(종전, 다가오는 H 날 땔감 바람 · 끔 = 아래 종전 줄 그대로)
  return _t1725Subs0(v, r, subs); }
function _t1725Subs0(v, r, subs) { return (v1.T1725_WOOD_NEED && r === 'wood') ? (v._t1725Want || 0) * _t1419Sub(v, r, 'ref') : subs * _t1419Sub(v, r, 'ref'); }
function _t1419Sub(v, r, tag) { return v1.T1419_FOOD_NEED ? v1.t1419Subs(v, r, tag) : 30; }
function _targetV2(v, r, ctx) {
  if (T1152_POOL) { const _phi = _t825FoodPer(v, r); if (_phi > 0) return _t1152CalParams(v, r, _phi, ctx); }   // ★[T1152 ① 측정] 열량 하나의 시장(끔 = 이 줄 무동작)
  const N = ctx.N, CAP_TARGET = ctx.CAP_TARGET, CAP_STOCK = ctx.CAP_STOCK;
  const base = BASE_VALUE_V2[r] || 1;
  const elast = ELASTICITY[r] || 1.0;
  // v2 r6.1: target에 효용 가중치 약하게 — 너무 크면 모두 부족 신호로 식량 폭주
  const subs = (SUBSISTENCE_PER_NPC[r] || 0) * N;
  const util = (T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1);
  let target, stock;
  if (CAP_TARGET[r] !== undefined) {
    // 자본재: 커버리지 기반(사용자 1인당 1개). 도구는 합산 재고.
    target = CAP_TARGET[r];
    stock = Math.max(0.1, CAP_STOCK[r] !== undefined ? CAP_STOCK[r] : (v.storage[r] || 0));
  } else {
    // ★장식재(위신재)에 진짜 수요 부여 — use-value = 위신·심리(prestige). 1인당 LUX_TARGET_PC 목표.
    //   (옛 N×0.02 = 수요 죽임. 이제 위신재를 없는 마을은 수입하고 광산촌은 잉여 수출)
    // ★flow-EMA target(2026-07-12, CHECKLIST 154 해소): 유령 보유 하한 max(0.5,·) 제거 — 소비재 수요는
    //   실소비 흐름 flowT(=_consEMA×30, v1 _cons 계측 16사이트)가 만든다. 잡화 롱테일(util 0.1)의 가짜 보유
    //   수요 소멸, 실소비 재화(연료·옷감·투입재·식단·봉헌)는 흐름이 target을 정직 견인 — 신규 재화는 소비처에
    //   _cons 한 줄이면 끝(CAP_TARGET·시드·글럿가드·감산 4종 수동 통합 부채 해소).
    //   동기 계약: _priceParamsV2·tickDecay 동일 공식. 분별 프로브(하한 제거 비치명)·A/B 근거 CHECKLIST 참조.
    // ★subs 가드(A/B 실측): SUBSISTENCE_PER_NPC 등재 재화(주식·연료·석재·의류 사슬)는 subs×30이 이미 손튜닝
    //   흐름 target — flowT 중복 적용 시 실측(한랭 연료 등)이 캘리브를 2~3배 덮어써 시장 전체 유보 인플레
    //   (s505 576→17 붕괴 실측). flowT는 손튜닝 없는 롱테일 전용.
    const flowT = subsGuard(r, 'price') ? 0 : ((v._consEMA || {})[r] || 0) * 30;
    // ★★★[재민 지시 2026-08-01] "모든 기본 비축 목표 없애라"
    //   "전혀 안 쓰는데 최소한의 비축을 위한 수요 때문에 철을 사는 거 아냐..
    //    그걸 완전히 없애도 잘 작동해야 하는 거 아냐?"
    //   맞다. N × util × 1.2 는 **용도와 무관하게 항상 깔리는 보유 수요**였다. 그래서
    //   아무도 안 쓰는 철이 재고 0일 때 "부족 프리미엄"을 받아 구리와 같은 값(5.60)이 됐고,
    //   그 값이 중간재 상한을 통해 원석값을 떠받쳐 광부가 계속 뽑혔다(실측: 철 91% 광맥 마을에 광부 2명).
    //   가격이 "부족하면 비싸다"만 알고 "아무도 안 원한다"를 몰랐던 것 — 직업 선택은 그 거짓말을 정직히 따랐다.
    //   ⇒ 수요는 **실소비 흐름(flowT)**과 생존필수(subs)와 자본재 커버리지(CAP_TARGET)만이 만든다.
    //     안 쓰면 0이고, 플레이어가 철검을 들여와 마을이 쓰기 시작하면 _cons 가 잡혀 저절로 생긴다.
    //   ※장식재(ORNAMENTAL)의 위신 수요는 남긴다 — 그건 '쓰지 않는 재화'가 아니라 보유 자체가 효용이다.
    const buffer = ORNAMENTAL[r] ? N * LUX_TARGET_PC : 0;
    // ★[2026-08-02f ①-2] 파생 투입수요 — 판정은 v1 한 곳에서만(사본 금지). 손잡이 OFF 면 항상 0.
    //   동기 계약: 아래 `_priceParamsV2`·`tickDecay` 도 같은 줄을 갖는다.
    const derivT = v1.derivedInputTarget ? v1.derivedInputTarget(v, r) : 0;
    const buildT = v1.buildInputTarget ? v1.buildInputTarget(v, r) : 0;   // ★[T1213] 짓는 파생수요(말뚝 · 집 · 다리 · 숯가마) — 생존과 다른 쓰임이라 **더한다**(T1207 끔 = 0 · 종전 비트) · 동기 계약 세 자리
    target = _fishTarget(v,r,Math.max(_t1725Subs(v, r, subs), buffer, flowT, derivT) + buildT);
    // ★식량 다양성 수요 — 자체 생산 못 하는 식품군은 다양성 위해 소량 수입 목표. 자체 생산하면(≥0.05/명) 보너스 없음.
    //   ★식량안보 게이트: 주식(곡물) 25일치 이상일 때만 — 굶는 마을은 다양성보다 생존(주식) 우선(변방 마을 아사 방지).
    if (VARIETY_FOOD[r] && (v.dailyProductionBuf ? (v.dailyProductionBuf[r] || 0) / N : 0) < 0.05
        && ((v1.T1243_FARM_ON || v1.T1260_FOOD_READS) ? v1.totalFoodEquivalent(v) : (v.storage.food || 0)) / N > 25) {
      target = Math.max(target, N * VARIETY_TARGET_PC);
    }
    // ★[T1149 ⓒ 가을 사 모으기 · `T1149_WINTER` 의 `buy` 갈래 · 끔 = 무동작] 가을 · 겨울엔 주식 목표가 **다가오는 겨울**을 안다 —
    //   목표 = max(종전, 하루 생존량 × 겨울에 남은 날)(종전 `subs × 30` 과 같은 꼴 · 30 대신 달력이 준 날 · 새 수 0). 모자란 마을은 값이 올라 가을에 사 모은다.
    if (r === 'food') { const _wd = _t1149Wd(v); if (_wd > 0) target = Math.max(target, subs * _wd); }
    stock = Math.max(0.1, (T859_FOOD_HUNGER || v1.T1243_FARM_ON) ? _t859Stock(v, r) : (v.storage[r] || 0));   // ★[T859] 켬 — food 는 곳간 식량 환산
    // ★선견적 가격(flow 반영): 구조적 식량적자(생산<소비)를 30일 선반영 → 적자 마을은 *초기재고 무관하게* 수입.
    //   재고(stock)만 보면 근시안 — 큰 buffer에 가려 적자가 안 보여 교역이 stock에 휘둘림(경제적 오류).
    //   surplusEMA.food = 자체생산−소비(수입 제외) → 구조적 비교우위 적자를 정확히 포착.
    if (r === 'food' && v.surplusEMA && v.surplusEMA.food < 0) {
      stock = Math.max(0.1, stock + v.surplusEMA.food * _t1419Sub(v, 'food', 'ref'));
    }
  }
  // ★★[재민 지적] "당장 필요하지 않은데 엄청난 자원을 들여 이상한 걸 사오는 장치가 있지는 않은가"
  //   있었다. 두 겹이었다.
  //   ① **세계에 존재하지도 않는 자원에 수요가 붙어 있었다.** specialty 196종이 전부 TRADABLE 로
  //      들어오는데, 그중 상아(ivory) 같은 건 이 세계의 어떤 직업도 생산하지 않는다. 그런데
  //      target 은 인구 비례로 붙고 stock 은 0(→ 0.1 바닥) 이라 희소도가 발산했다.
  //      실측: 상아 그림자가격 **3,184.9** — 같은 마을 식량 1.09 의 **2,900배**다.
  //      공급이 없어 거래가 성사되지 않았을 뿐, 누가 한 개라도 내놓는 순간 마을이 식량을 쏟아붓는다.
  //      ⇒ **본 적도 없는 것을 원하지 않는다.** 세계 어디에도 공급된 적 없는 자원은 수요가 0이다.
  //   ② 사치재는 웃돈에 상한이 있다 — 굶으면 식량에 전 재산을 내지만 위신재엔 그러지 않는다.
  //      필수재의 희소도 곱셈을 위신재에 그대로 쓰면 "없으면 값이 무한대"가 된다.
  //   ⇒ 목표를 **세계 총공급 중 내 인구 몫**으로 제한한다(위 _worldStockOf 주석 참조).
  const _ws = _worldStockOf(v, r);
  //   ⚠**필수재와 자본재는 제외한다.** 식량은 세계에 없어도 원해야 한다 — 그 절박함이 곧
  //     기근 신호이고 교역을 부른다. 거기에 "구할 수 있는 만큼만 원해라"를 걸면 흉년에
  //     가격이 안 올라 캐러밴이 식량을 안 옮긴다(실측: 삼림 마을 식량가격이 1000 으로 튀며 기근).
  //     제한은 **없어도 죽지 않는 것들**(위신재·잡화 롱테일)에만 건다.
  //   ★[T1333 ④ 실험 · 끔 기본] 생산 투입재(원석 · 합금 재료)는 인구 몫 상한 밖 — 수요가 사람 수가 아니라 노 · 주조 한 곳에 몰린다(판정 v1 `t1333WsFree` · 끔 = 이 항 거짓 = 종전).
  if (_ws && !SUBSISTENCE_PER_NPC[r] && CAP_TARGET[r] === undefined && !VARIETY_FOOD[r] && !(v1.t1333WsFree && v1.t1333WsFree(r))) {
    target = Math.min(target, Math.max(0.2, _ws.stock * (N / _ws.pop) * EFFDEM_SHARE));
  }
  // ★효용가중 가격상한: 고효용(식량 util1.5→상한1000)은 격차 자유, 저효용 외래품(util0.1→상한16)은 억제.
  //   외래 부산물이 재고0→550배 폭발해 교역 독식하는 걸 막아 staple(돌·식량) 재분배가 캐러밴을 잡게 함.
  let maxAdj = Math.min(PRICE_ADJ_MAX, 10 * Math.pow(10, util * 2));
  if (ORNAMENTAL[r]) maxAdj = Math.min(maxAdj, LUX_ADJ_MAX);   // ②위신재는 웃돈 상한
  return _t1152Food(v, r, { base, e: elast, target, sEff: stock, physical: Math.max(0, v.storage[r] || 0), maxAdj });   // ★[T1152 ①] 식량 곡선의 두 수(끔 = 같은 객체 그대로)
}
// 값 한 줄 — 목표 · 유효 재고 · 탄력 · 웃돈 상한 → 그림자가격(원석 상한 앞).
function _priceFromV2(T) { return T.base * Math.max(PRICE_ADJ_MIN, Math.min(T.maxAdj, Math.pow(T.target / T.sEff, T.e))); }
// ★★[재민 지적] "중간재라 불렀나? 그게 오류를 만들지는 않겠지?" — 만들고 있었다.
//   실측: 원석 그림자가격 **39.81** vs 같은 마을 구리 **0.47**. 원석이 그것으로 만드는 금속보다
//   85배 비쌌다. 제련이 원석을 소진시키면 원석 재고가 0 이 되고, 희소도(target/stock)가 폭발한다.
//   그런데 금속은 쌓여서 가격이 바닥이다 — 그러면 "녹여봐야 손해"가 되어 제련이 **영구 정지**한다.
//   제련이 자기 원료를 비싸게 만들어 자기를 죽이는 악순환이다.
//   ⇒ 사슬 항등식을 가격에 직접 건다: **중간재는 그것이 될 최종재보다 비쌀 수 없다.**
//     P(원석) ≤ 제련수율 × P(그 마을 광종의 금속)
//   priceOf(금속 id) → 그 마을 결정층 값(원석 상한 앞). 조성이 없거나 합이 0 이면 null(상한 없음).
function _oreCapV2(v, priceOf, raw) {
  if(T1188_ORE_SPLIT&&OreGoods.isOre(raw)){const m=OreGoods.mineralOf(raw),id=m==='jade_raw'?'jade':m;return v1._eraMetalKnown&&!v1._eraMetalKnown(id)?0:v1._SMELT_YIELD*(priceOf(id)||0);}

  const mix = v1.oreMixOf ? v1.oreMixOf(v) : (v.land && v.land.oreMix);   // ★유효 조성(수입 원석 포함)
  if (!mix) return null;
  let mv = 0, tot = 0;
  for (const k in mix) { const q = mix[k]; if (!(q > 0)) continue; tot += q;
    const _id = k === 'jade_raw' ? 'jade' : k;
    // ★시대 게이트 — 못 뽑는 금속(철 등)은 분자에서 뺀다. 분모엔 남긴다(그 몫은 슬래그 = 실손실).
    if (v1._eraMetalKnown && !v1._eraMetalKnown(_id)) continue;
    mv += q * (priceOf(_id) || 0); }
  return tot > 0 ? (v1._SMELT_YIELD || 0.33) * (mv / tot) : null;
}
// 결정층 값 하나(원석 상한 앞 — `computeShadowPrices` 의 그 값). TRADABLE 밖은 값표에 없다(= 0).
function _priceOfV2(v, k, ctx) { return ELASTICITY[k] === undefined ? 0 : _priceFromV2(_targetV2(v, k, ctx)); }
// 결정층 값 하나 — 원석이면 상한까지(출발 직후 가격이 부른다 · 켬).
function _priceNowV2(v, r) {
  const ctx = _targetCtxV2(v);
  let p = _priceOfV2(v, r, ctx);
  if (r === 'ore'||(T1188_ORE_SPLIT&&OreGoods.isOre(r))) { const cap = _oreCapV2(v, (k) => _priceOfV2(v, k, ctx),r); if (cap != null) p = Math.min(p, cap); }
  return p;
}
// ★[T1650 ㉮ 값 몫] 나무 값 곡선 — `computeShadowPrices` 의 그 칸(`_priceFromV2(_targetV2)`)에서 곳간만 S 로 바꾼 값(재고 바닥 sEff = max(0.1, S) 그대로 · 새 수 0) ·
//   hi = 값이 바닥(PRICE_ADJ_MIN)에 닿는 곳간(그 위로 값이 안 내린다 — 3구간 경계 sHi 와 같은 식). v1 `t1650Plan` 이 `world.t1650PriceFn` 으로 읽는다(손잡이 `T1650_WOOD_VALUE` 켬만 붙는다).
function t1650PriceFn(v, r) {
  const T = _targetV2(v, r, _targetCtxV2(v));
  return { base: T.base, at: (S) => _priceFromV2(Object.assign({}, T, { sEff: Math.max(0.1, S) })), hi: (T.target > 0 && T.e > 0) ? T.target * Math.pow(PRICE_ADJ_MIN, -1 / T.e) : 0 };
}
// ★★[T1995 2026-12-09 · 끔 기본 · `'1'` 만 켬] **연장을 쓰는 값 밑으로는 안 판다** — 연장 결손(`t1580ToolGap` > 0 · 도구 쓰는 일꾼 > 곳간 연장)인 마을은
//   연장(tool · bronze_tool · iron_tool) 한 자루 값을 그 마을에서 그 연장이 제 수명 동안 더 내는 먹을 것(`t1580ToolGain` · 식량 단위) × 그 마을 먹을 것 값 아래로 안 매긴다.
//   두 곳에 같은 바닥: ⓐ 그림자 값(`computeShadowPrices` · `shadowPricesOf` — 플레이어 견적 · 마을 결정이 읽는 값) ⓑ 파는 쪽 정산(`_impactBuyV2` — 찾아온 상인 · 되사 가는 짐).
//   결손 없는 마을 · 다른 품목 = 종전 값. 새 수 0(0.02 · 0.4 · 0.25 · 1.4 는 T1580 의 값). 끔 = 이 함수를 안 부름 = 종전 바이트.
// ★[T2000] 값 `sell` = 파는 자리에만 — 정산(`_impactBuyV2`) 바닥과 플레이어가 그 마을에서 연장을 사는 견적(`server/trade.js` 가 `t1995SellPx` 로 받을 것 칸에) ·
//   그림자 값 표(`computeShadowPrices` · `shadowPricesOf` — 마을 결정층이 읽는 칸)는 안 올린다. `=1` = T1995 그대로(두 곳 다) · 그 밖 = 끔.
const T1995_MODE = (() => { const r = typeof process !== 'undefined' && process.env ? process.env.T1995_TOOL_USE_FLOOR : undefined; return r === '1' ? '1' : (r === 'sell' ? 'sell' : null); })();
const T1995_TOOL_USE_FLOOR = T1995_MODE != null;   // 정산 바닥(두 값 다)
const T1995_PX_FLOOR = T1995_MODE === '1';          // 그림자 값 표 바닥(`=1` 만)
const _T1995_TOOLS = { tool: 1, bronze_tool: 1, iron_tool: 1 };
const _t1995Stat = { floorN: 0, bindN: 0, heldQ: 0, soldAtFloorQ: 0, pxN: 0, pxBind: 0, qN: 0, qBind: 0 };
function _t1995Floor(v, ctx) {   // 0 = 바닥 없음
  if (!(v1.t1580ToolGap(v) > 0)) return 0;
  const g = v1.t1580ToolGain(v);
  if (!(g > 0)) return 0;
  return g * _priceFromV2(_targetV2(v, 'food', ctx || _targetCtxV2(v)));
}
// ★[T2000] `sell` — 플레이어가 그 마을에서 연장 r 을 받을(마을이 팔) 때의 한 자루 값 = max(그림자 값, 바닥) · 그 밖(끔 · `=1` · 연장 아님) = p 그대로
function t1995SellPx(v, r, p) {
  if (T1995_MODE !== 'sell' || !_T1995_TOOLS[r]) return p;
  const X = _t1995Floor(v);
  _t1995Stat.qN++;
  if (X > 0 && p < X) { _t1995Stat.qBind++; return X; }
  return p;
}
function _t1995Px(v, prices, ctx) {   // 그림자 값표의 연장 칸에 바닥(있는 칸만)
  let X = null;
  for (const r in _T1995_TOOLS) {
    if (prices[r] == null) continue;
    if (X == null) X = _t1995Floor(v, ctx);
    if (!(X > 0)) return;
    _t1995Stat.pxN++;
    if (prices[r] < X) { prices[r] = X; _t1995Stat.pxBind++; }
  }
}
function computeShadowPrices(v) {
  if(T1188_ORE_SPLIT)v1.migrateOre(v);
  const prices = {};
  const ctx = _targetCtxV2(v);
  for (const r of TRADABLE) prices[r] = _priceFromV2(_targetV2(v, r, ctx));
  if(T1188_ORE_SPLIT)for(const k of OreGoods.ids){const cap=_oreCapV2(v,id=>prices[id],k);prices[k]=Math.min(prices[k]||0,cap);}
  if (prices.ore != null) {
    const cap = _oreCapV2(v, (k) => prices[k]);
    if (cap != null) prices.ore = Math.min(prices.ore, cap);
  }
  if (T1995_PX_FLOOR) _t1995Px(v, prices, ctx);   // ★[T1995] 켬 = 결손 마을 연장 칸 ≥ 쓰는 값(끔 = 무동작)
  return prices;
}
// ★[T1161 · K13] 값표의 **몇 칸만** — `computeShadowPrices(v)` 의 그 칸과 같은 값(같은 함수 · 같은 차례 · 새 수 0).
//   거래소 견적 · 실행(`server/trade.js planSliced` · 조각 12 × 이분 탐색)은 두 칸(낼 것 · 받을 것)만 읽는데
//   전 품목(226)을 매겨 왔다 — t988 하네스 시간의 95%(T1121 §2-3). 그 칸들만 같은 길로 매긴다.
//   · 값표 밖 품목(ELASTICITY 에 없음) = 칸 없음(전 표와 같이 `undefined`).
//   · 원석 상한은 금속 칸을 같은 함수(`_priceFromV2(_targetV2)`)로 매겨 견준다 — 전 표의 `prices[k]` 와 같은 값 · 표 밖 금속 = 0(전 표의 `|| 0`).
//   · 세계 공급 캐시(`_worldStockOf` · 하루 한 번 세계 곳간을 센다)를 전 표와 **같은 순간**에 세운다 — 전 표는 부를 때마다 그 캐시를 묻는다(값표 밖
//     두 칸만 묻는 판이 그 순간을 늦추면 그날 캐시가 다른 재고로 서서 뒤 값이 갈린다). 계산이지 세계를 안 바꾼다(전 표와 같은 쓰기 한 곳).
// ★★[T1203 2026-11-07 · T1161 ↔ T1188 만남 결함] 손잡이 `T1188_ORE_SPLIT` 켬(land1048 뒤 기본)에선 전 표가 세 가지를 더 한다 —
//   ⓐ 값표 칸 = `TRADABLE`(옛 `ore` 를 빼고 광물별 원석을 넣는다 · 251 줄) — `ELASTICITY` 에는 옛 `ore` 가 남아 있어 그것으로 물으면 전 표에 없는 `ore` 칸을 매긴다
//   ⓑ 광물별 원석 칸마다 금속 값 상한(`_oreCapV2(v, 금속 값, 원석)` — 금속 칸은 상한이 없는 칸이라 순서 무관)
//   ⓒ 머리에서 옛 원석 곳간을 광물별로 옮긴다(`v1.migrateOre` — 세계에 쓴다 · 전 표와 같은 순간)
//   종전 두 칸 길은 셋 다 없어 견적 · 실행의 원석 값이 전 표와 갈렸다(`test-t1161-two-prices` ①-1 · ②-1 · ④-1). 셋을 전 표와 같은 길로 탄다(새 수 0).
//   끔(`T1188_ORE_SPLIT=0`)이면 `TRADABLE` 과 `ELASTICITY` 열쇠가 같고(86 줄) ⓑ ⓒ 가 안 돌아 종전 값 그대로다.
let _t1203TrSet = null, _t1203TrN = -1;
function _t1203Tradable() { if (_t1203TrN !== TRADABLE.length) { _t1203TrSet = new Set(TRADABLE); _t1203TrN = TRADABLE.length; } return _t1203TrSet; }
function shadowPricesOf(v, keys) {
  if (T1188_ORE_SPLIT) v1.migrateOre(v);   // ★[T1203 ⓒ] 전 표 머리와 같은 쓰기
  const prices = {};
  const ctx = _targetCtxV2(v);
  if (TRADABLE.length) _worldStockOf(v, TRADABLE[0]);
  const own = Object.prototype.hasOwnProperty, inT = _t1203Tradable();
  const base = (k) => (inT.has(k) ? _priceFromV2(_targetV2(v, k, ctx)) : undefined);   // ★[T1203 ⓐ] 전 표의 `prices[k]`(상한 앞)
  for (const r of keys) {
    if (own.call(prices, r) || !inT.has(r)) continue;
    if (T1188_ORE_SPLIT && OreGoods.isOre(r)) prices[r] = Math.min(base(r) || 0, _oreCapV2(v, base, r));   // ★[T1203 ⓑ] 전 표의 그 줄 그대로
    else prices[r] = base(r);
  }
  if (prices.ore != null) {
    const cap = _oreCapV2(v, (k) => own.call(prices, k) ? prices[k] : base(k));
    if (cap != null) prices.ore = Math.min(prices.ore, cap);
  }
  if (T1995_PX_FLOOR) _t1995Px(v, prices, ctx);   // ★[T1995] 켬 = 결손 마을 연장 칸 ≥ 쓰는 값(끔 = 무동작)
  return prices;
}

// =============================================================================
// ★★★[T1217 2026-11-07 · ★재민 11-07 "시세가 하루 한 번이면 하루 안 변화를 못 따라간다 · 자주 하면 안 돼?"] **시세 하루 안 갱신** — 손잡이 v1 `T1217_MARGIN`(끔 기본).
//   곳간이 바뀐 마을만 · 게임 1시간에 한 번까지 다시 매긴다(같은 함수 `computeShadowPrices` · 새 수 0). 시각은 호스트가 준다(`world.t1217Hour()` — 서버 게임 시간 번호 ·
//   가상 시계 판이면 결정론). 호스트가 시각을 안 주면(랩 · 헤드리스 · 끔) `null` — 부르는 쪽이 종전 길(그날 값)을 그대로 간다.
//   같은 날 · 같은 곳간(지문 `_t1217Fp`)이면 지난 시간의 표를 그대로 쓴다(값을 다시 안 매긴다 — 날이 바뀌면 다시: 이웃 공급 · 소비 흐름이 하루 단위로 바뀐다).
//   캐러밴 주문(`tickTradeV2` 출발 마을 표 · 이웃 표 `pricesFor`)과 순수출가(`netExportValue`)도 켬이면 이 표를 읽는다 — 어부의 한 시간 값과 주문 · 시세 해상도가 같다
//   (`netExportValue` 머리말의 경고: 한쪽만 더 자주 재면 정합이 아니라 불일치).
const _t1217PxStat = { n: 0, hit: 0, same: 0 };
function _t1217Fp(v) { let h = 0, i = 0; const st = v.storage || {}; for (const k in st) { const q = st[k]; if (q) h = (h * 31 + Math.round(q * 1000) + i) % 2147483647; i++; } return h; }
function t1217Hour(v) { const w = v && v._world; return (v1.T1217_MARGIN && w && typeof w.t1217Hour === 'function') ? w.t1217Hour() : null; }
function t1217PricesOf(v, key) {   // key = 시간 열쇠를 부르는 쪽이 줄 때(서버 일괄이 흉내 내는 시간 · 없으면 호스트 시각)
  const H = key != null ? key : t1217Hour(v);
  if (H == null || !v || !v._world) return null;
  const w = v._world, C = v._t1217Px;
  if (C && C.hour === H) { _t1217PxStat.hit++; return C.prices; }
  const fp = _t1217Fp(v);
  if (C && C.day === w.day && C.fp === fp) { C.hour = H; _t1217PxStat.same++; return C.prices; }
  const prices = computeShadowPrices(v);
  v._t1217Px = { hour: H, day: w.day, fp, prices };
  _t1217PxStat.n++;
  return prices;
}
//   ★[T1217] 어부 한 단위 · 한 시간의 값(행복 목표 단위 · v1 머리말) — 서버가 낮 시간 수 H(정본 운영 하루 × 낮 비율 ÷ 게임 1시간)를 준다.
//     unit = 빚이 있으면 1 ÷ (N × 죽음 날 수) · 없으면 max(그 마을 생선 값, 순수출가) × λ (λ = 행복 물건 하나의 기울기 ÷ 그 값 중 가장 큰 것 — 세계 어디에도 없는 물건은 뺀다)
//     rest = 한 사람이 한 시간 쉰 값 = `LEISURE_HAPPY_W` ÷ (N × H)
//   ★[T1217] 행복 물건 하나의 기울기 ÷ 그 값 중 가장 큰 것(λ · 세계 어디에도 없는 물건은 뺀다) — 어부 · ★[T1266] 광부 한 시간 값이 같은 함수를 읽는다(사본 0 · 종전 줄을 함수로 옮김 · 값 무변).
//   ★[T1313 ② · T1293 회부 ② · PM 카드] 손잡이 v1 `T1313_LAMBDA_ZERO`(끔 기본) 켬 = 그 마을 값표 목표(`_targetV2` 그 칸)가 0 인 물건은 후보가 아니다 —
//     그 마을이 원하지 않는(목표 0 · 값 바닥) 물건을 바닥 값에 사 온다고 셈하지 않는다(T1277 §1: 광산 마을의 과일). 끔 = 이 줄 무동작(종전 산술).
function _t1217Lam(v, px, N) {
  let lam = 0, best = null;
  const lz = v1.T1313_LAMBDA_ZERO ? _targetCtxV2(v) : null;
  for (const r of TRADABLE) {
    const p = px[r]; if (!(p > 0)) continue;
    const mu = v1.t1217HappyMu(v, r, N); if (!(mu > 0)) continue;
    const ws = _worldStockOf(v, r); if (ws && !(ws.stock > 0)) continue;
    if (lz) { const T = _targetV2(v, r, lz); if (!(T && T.target > 0)) continue; }   // ★[T1313 ②] 목표 0 물건 뺌
    const l = mu / p; if (l > lam) { lam = l; best = r; }
  }
  return { lam, best };
}
//   ★[T1271 · T1266 회부 1] 한 사람이 한 시간 쉰 값 — 어부 · 광부가 같은 함수(종전 두 줄의 같은 식을 하나로 · 값 무변).
function t1217RestValue(N, H) { return H > 0 ? v1.LEISURE_HAPPY_W / (N * H) : Infinity; }
function t1217Value(v, H, key) {
  if (!v || !v.npcs) return null;
  const N = Math.max(1, v.npcs.length), px = t1217PricesOf(v, key) || computeShadowPrices(v);
  const fd = v1.T1074_FOOD_DEBT ? v1.foodDebtOf(v) : null, debt = fd ? fd.mean : 0;
  const vEat = debt > 0 ? 1 / (N * v1.t1197DieDays()) : 0;
  const { lam, best } = _t1217Lam(v, px, N);
  //   생선 한 단위 = 곳간 식량 한 단위(econ `totalFoodEquivalent` 1:1 — 먹으면 그만큼 다른 식량이 남는다) ⇒ 그 시세 = 생선 값 · 식량 값 중 큰 쪽(· 이웃이 사 주는 순수취)
  const pFish = px.fish || 0, pFood = px.food || 0, nev = v._world ? netExportValue(v._world, v, 'fish') : 0;
  const vSur = Math.max(pFish, pFood, nev) * lam;
  return { N, H, unit: vEat > 0 ? vEat : vSur, vEat, vSur, lam, best, pFish, pFood, nev, debt, rest: t1217RestValue(N, H) };
}
//   ★★[T1266 · 캐논 797 "몸이 한 일만 센다"] 광부 원석 한 단위 · 한 시간의 값 — 어부(위)와 같은 꼴 · 같은 단위(행복 목표). 원석은 먹지 못한다(빚 칸 없음):
//     unit = Σ 그 자리 광물 몫 × 그 마을 원석 그림자 값 × λ · rest = 한 사람이 한 시간 쉰 값(어부와 같은 줄).
//   ★★[T1277 · PM 판정 (가) "일한 값이 그 원석의 그림자 값(곳간 재고 ÷ 목표 — 정본 computeShadowPrices)을 읽는다"] 값 칸 = 그 마을 값표(`t1217PricesOf` → `computeShadowPrices` —
//     목표 = 녹임 흐름 × 30날 · 유효 재고 = 곳간) 그 원석 칸 하나. 종전 줄은 순수출가(`netExportValue` — 이웃 한 곳이 첫 한 단위에 줄 값)와 큰 쪽을 썼다 —
//     곳간이 녹임 목표를 몇 배 넘어도 이웃 값이 크면 덩이 값이 안 떨어진다. 이 함수에서 순수출가를 안 읽는다(사본 0 · 새 수 0).
//     mix = { 원석 품목: 몫 }(쪼개기 켬 — 그 셀에서 나올 광물의 기댓값 몫 · 몫 합 1) · 없으면 `ore` 한 칸(쪼개기 끔). 새 수 0 · 주사위 0.
//   ★★[T1293 · T1277 회부 ① ⓐ · PM 판정 "녹일 수 있는 것보다 많이 캔 원석은 값이 없다"] 손잡이 v1 `T1293_ORE_SAT`(끔 기본 · `T1266_ORE_BODY` 켬 안에서만) —
//     units = 그 시간 캘 원석 단위(부르는 쪽 `_t1266Keep` 의 그 수). 품목마다 그 시간 덩이(units × 몫) 가운데 곳간(유효 재고 `sEff`)이 값표 목표(`target` — 녹임 흐름 × 30날 ·
//     그 칸 값이 읽는 그 목표)에 닿기까지의 빈자리에 드는 몫만 그 칸 값을 받는다(`_t1293Fill`) — 넘는 몫은 값 0. units 를 안 주면 첫 한 단위(빈자리가 있으면 몫 그대로 · 없으면 0).
//     끔 = 아래 줄 종전 산술 그대로(몫 × 그 칸 값). 새 수 0 · 사본 0(목표 · 유효 재고는 `_targetV2` 하나 — 값 칸이 읽는 그 둘).
function _t1293Fill(v, id, ctx, f, units) {
  const T = _targetV2(v, id, ctx), room = T ? Math.max(0, T.target - T.sEff) : 0;   // 녹임 목표까지 남은 빈자리(원석 단위)
  if (!(room > 0)) return 0;
  return units > 0 ? Math.min(f, room / units) : f;
}
//   ★★[T1313 ⓑ · T1293 회부 ① · PM 카드] 손잡이 v1 `T1313_SURPLUS_EXPORT`(끔 기본 · `T1293_ORE_SAT` 켬 안에서만) 켬 = 넘는 몫(몫 − 빈자리 몫)의 덩이 값 =
//     이웃이 쳐 줄 값(`_t1313Over` — 순수출가 `netExportValue` 의 빈자리 갈래: 그 원석을 더 녹일 빈자리가 있는 이웃만 · 정보 거리 안 · 다 차면 0).
//     목표 밑 몫은 그대로 그 마을 그림자 값이다(T1277 (가)는 목표 밑 몫에서 그대로 산다). 끔 = 넘는 몫 값 0(T1293 그대로).
function _t1313Over(v, id) { return v && v._world ? netExportValue(v._world, v, id, true) : 0; }
//   ★★[T1407 ㉡] 원석 품목 한 단위의 값(쓸 곳 + 팔 곳) — 위 두 줄(`_t1293Fill` 빈자리 몫 × 그 칸 그림자 값 + 넘는 몫 × `_t1313Over`)을 수식 세계 광부가 부른다
//     (v1 손잡이 `T1407_ORE_WORTH` 켬일 때만 `world.oreWorthFn` 이 선다 — 산출 포만 · `oreValue`). p = 부르는 쪽이 이미 든 그 칸 값(값표 · 원석 상한 뒤). units = 그 덩이(0 이면 첫 한 단위).
function t1407OreWorth(v, id, units, p) {
  if (!v || !v._world) return p;
  const g = _t1293Fill(v, id, _targetCtxV2(v), 1, units);
  return g * p + (g < 1 ? (1 - g) * _t1313Over(v, id) : 0);
}
function t1266OreValue(v, H, key, mix, units) {
  if (!v || !v.npcs) return null;
  const N = Math.max(1, v.npcs.length), px = t1217PricesOf(v, key) || computeShadowPrices(v);
  const { lam, best } = _t1217Lam(v, px, N);
  const M = mix && Object.keys(mix).length ? mix : { ore: 1 };
  const sat = v1.T1293_ORE_SAT ? _targetCtxV2(v) : null;   // ★[T1293] 켬 = 녹임 목표 문맥(끔 = null · 아래 줄 종전 산술)
  const sur = sat && v1.T1313_SURPLUS_EXPORT;   // ★[T1313 ⓑ] 켬 = 넘는 몫에 이웃 값
  let p = 0;
  for (const id in M) {
    const f = M[id]; if (!(f > 0)) continue;
    const g = sat ? _t1293Fill(v, id, sat, f, units) : f;
    p += g * (px[id] || 0);   // ★[T1277] 그림자 값 한 칸(순수출가 안 읽음) · ★[T1293] 켬 = 목표 밑 빈자리 몫만
    if (sur && f > g) p += (f - g) * _t1313Over(v, id);   // ★[T1313 ⓑ] 넘는 몫 = 빈자리 있는 이웃이 쳐 줄 값
  }
  return { N, H, unit: p * lam, p, lam, best, rest: t1217RestValue(N, H) };
}

// =============================================================================
// 1b. 시장 충격 정산(price-impact settlement) — 2026-07-12 (b00c9f4 50% 하드캡의 창발 대체)
//   종전 정산은 '그날 스냅샷 flat × 수량' — 대량 거래가 호가를 안 움직여 글럿 마을 곳간 전량
//   매입이 헐값에 가능(시드7 마을7 1862→0, 5f55850 수사). 이제 정산은 재고 함수
//   p(s)=base·clamp(ADJ_MIN, maxAdj, (target/s)^e)의 적분:
//     매수 비용 = ∫[s−Q→s]p(u)du (파고들수록 비쌈) · 매도 수익 = ∫[s→s+Q]p(u)du (덤핑이 가격을 누름)
//   멱법칙+클램프 3구간 piecewise 닫힌형 → O(1)(루프·수치적분 없음). e>1(식량 1.2)은 재고→0에서
//   비용 발산(천장 클램프 구간만 유한·1000×) — 잉여(바닥 클램프 구간)는 헐값에 흐르되 유보 스케일
//   (target 근방)부터 시장이 스스로 방어(창발). 절대 플로어·하드캡 없음(빈곤맵 재분배 생존 —
//   카오스 컨트롤·신선 앙상블 4/4 근거는 CHECKLIST 2026-07-12). 순수 float — 결정론.
//   출발 EV(totalProfit)는 flat+0.95 마진 휴리스틱 유지 — 기대는 근사, 정산은 진실(후속 정합 후보).
// =============================================================================
function _priceParamsV2(v, r) {
  if (T1152_POOL) { const _phi = _t825FoodPer(v, r); if (_phi > 0) return _t1152CalParams(v, r, _phi, null); }   // ★[T1152 ① 측정] 정산도 같은 열량 곡선(끔 = 이 줄 무동작)
  // ★★[T726] 켬 — 결정층과 같은 함수 · 같은 상한 둘(위신재 웃돈은 `_targetV2` 안 · 원석은 `_settleParamsV2`). 끔 = 아래 종전 식(main 비트).
  if (T726_ONE_TARGET) return _settleParamsV2(v, r);
  const N = v.npcs.length || 1;
  const cnt = v.counts || {};
  const base = BASE_VALUE_V2[r] || 1;
  const e = ELASTICITY[r] || 1.0;
  const util = (T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1);
  let target, stock;
  if (r === 'tool' || r === 'bronze_tool' || r === 'iron_tool') {
    let toolDeps = 0;
    for (const j in cnt) { const jd = v1.JOBS[j]; if (jd && jd.toolDependent) toolDeps += cnt[j] || 0; }
    target = Math.max(1, toolDeps);
    stock = Math.max(0.1, (v.storage.tool || 0) + (v.storage.bronze_tool || 0) + (v.storage.iron_tool || 0));
  } else if (r === 'weapon') { target = Math.max(2, (cnt.warrior || 0) * 1.2); stock = Math.max(0.1, v.storage[r] || 0); }
  else if (r === 'armor') { target = Math.max(1, cnt.warrior || 0); stock = Math.max(0.1, v.storage[r] || 0); }
  else if (r === 'clothes') { target = Math.max(2, N * 1.2); stock = Math.max(0.1, v.storage[r] || 0); }   // ★의복(동기 계약: computeShadowPrices CAP_TARGET와 동일)
  else {
    const subs = (SUBSISTENCE_PER_NPC[r] || 0) * N;
    const flowT = subsGuard(r, 'price') ? 0 : ((v._consEMA || {})[r] || 0) * 30;   // ★flow-EMA(동기 계약: computeShadowPrices와 동일 공식·subs 가드)
    const buffer = ORNAMENTAL[r] ? N * LUX_TARGET_PC : N * (util * 1.2);
    const derivT = v1.derivedInputTarget ? v1.derivedInputTarget(v, r) : 0;   // ★[2026-08-02f ①-2] 동기 계약
    const buildT = v1.buildInputTarget ? v1.buildInputTarget(v, r) : 0;   // ★[T1213] 동기 계약(결정층 `_targetV2` 와 같은 항)
    target = _fishTarget(v,r,Math.max(_t1725Subs(v, r, subs), buffer, flowT, derivT) + buildT);
    if (VARIETY_FOOD[r] && (v.dailyProductionBuf ? (v.dailyProductionBuf[r] || 0) / N : 0) < 0.05
        && ((v1.T1243_FARM_ON || v1.T1260_FOOD_READS) ? v1.totalFoodEquivalent(v) : (v.storage.food || 0)) / N > 25) target = Math.max(target, N * VARIETY_TARGET_PC);
    stock = Math.max(0.1, (T859_FOOD_HUNGER || v1.T1243_FARM_ON) ? _t859Stock(v, r) : (v.storage[r] || 0));   // ★[T859] 켬 — food 는 곳간 식량 환산(결정층과 같은 칸)
    if (r === 'food' && v.surplusEMA && v.surplusEMA.food < 0) stock = Math.max(0.1, stock + v.surplusEMA.food * _t1419Sub(v, 'food', 'ref'));
  }
  const maxAdj = Math.min(PRICE_ADJ_MAX, 10 * Math.pow(10, util * 2));
  return _t1152Food(v, r, { base, e, target, sEff: stock, physical: Math.max(0, v.storage[r] || 0), maxAdj });   // ★[T1152 ①] 정산 종전 식도 같은 두 수(끔 = 같은 객체 그대로)
}
// ★★[T726] 정산 곡선 = 결정층 값 곡선 — p(s) = base × clamp(바닥 0.01, 천장, (목표/s)^e) 에 원석 상한(값 ≤ cap)까지 같이.
//   결정층은 원석 값을 min(·, cap) 으로 깎는다 ⇒ 곡선 천장을 cap/base 로 낮춘 것과 같다(cap 이 바닥 밑이면 곡선 전체가 cap 에서 평평).
//   목표 0(안 쓰는 품목)이면 결정층 값은 바닥(base × 0.01) — 곡선도 거기서 평평(`flat`). 평평한 곡선은 켬에서만 선다.
//   유효 재고 sEff 에서 이 곡선의 값 = `computeShadowPrices` 의 값(같은 함수 · 같은 상한).
function _settleParamsV2(v, r) {
  const ctx = _targetCtxV2(v);
  const P = _targetV2(v, r, ctx);
  if (r === 'ore'||(T1188_ORE_SPLIT&&OreGoods.isOre(r))) {
    const cap = _oreCapV2(v, (k) => _priceOfV2(v, k, ctx),r);
    if (cap != null) P.maxAdj = Math.min(P.maxAdj, cap / P.base);
  }
  if (!(P.target > 0) || !(P.maxAdj > PRICE_ADJ_MIN)) P.flat = P.base * Math.min(PRICE_ADJ_MIN, P.maxAdj);
  return P;
}
// 가격 3구간 경계(유효재고 좌표): s≤sLo 천장 flat(base·maxAdj) · [sLo,sHi] 멱법칙 k·s^−e · s≥sHi 바닥 flat(base·ADJ_MIN)
function _impactSegs(P) {
  if (P.flat != null) return { flat: P.flat };   // ★[T726] 평평한 곡선(켬에서만 — 목표 0 · 원석 상한이 바닥 밑)
  return { sLo: P.target * Math.pow(P.maxAdj, -1 / P.e), sHi: P.target * Math.pow(PRICE_ADJ_MIN, -1 / P.e),
    pLo: P.base * P.maxAdj, pHi: P.base * PRICE_ADJ_MIN, k: P.base * Math.pow(P.target, P.e) };
}
// 부정적분 F(s)=∫[0→s]p(u)du — 연속·순증(구간 경계에서 가격 일치: k·sLo^−e=base·maxAdj, k·sHi^−e=base·ADJ_MIN)
function _impactF(P, S, s) {
  if (s <= 0) return 0;
  if (S.flat != null) return S.flat * s;   // ★[T726] 평평한 곡선
  if (s <= S.sLo) return S.pLo * s;
  const b = Math.min(s, S.sHi), e = P.e;
  const pw = Math.abs(e - 1) < 1e-9 ? S.k * Math.log(b / S.sLo)
    : S.k * (Math.pow(b, 1 - e) - Math.pow(S.sLo, 1 - e)) / (1 - e);
  return S.pLo * S.sLo + pw + (s > S.sHi ? S.pHi * (s - S.sHi) : 0);
}
// 매수: 예산 C로 재고를 s0→s1까지 파고듦 — F(s1)=F(s0)−C 구간별 닫힌형 역산. 물리 재고 상한.
// 예산 C 로 s0 에서 파고들어 닿는 재고 s1(곡선 그대로 · 닫힌형)
function _impactSolveS1(P, S, s0, budget) {
  const Ft = _impactF(P, S, s0) - budget;
  if (Ft <= 0) return 0;
  if (S.flat != null) return Ft / S.flat;   // ★[T726] 평평한 곡선(값 0 이면 위 줄에서 이미 s1 = 0)
  if (Ft <= S.pLo * S.sLo) return Ft / S.pLo;
  if (Ft <= _impactF(P, S, S.sHi)) {
    const g = Ft - S.pLo * S.sLo, e = P.e;
    return Math.abs(e - 1) < 1e-9 ? S.sLo * Math.exp(g / S.k)
      : Math.pow(Math.pow(S.sLo, 1 - e) + g * (1 - e) / S.k, 1 / (1 - e));
  }
  return S.sHi + (Ft - _impactF(P, S, S.sHi)) / S.pHi;
}
function _impactBuyV2(v, r, budget, held) {   // ★[T692] held = 곳간 가운데 팔지 않는 몫(시딩 비축 · 없으면 0 → 종전 비트)
  const P = _priceParamsV2(v, r);
  if (!(budget > 0) || P.physical <= 0) return { qty: 0, cost: 0 };
  const S = _impactSegs(P), s0 = P.sEff, F0 = _impactF(P, S, s0);
  const s1 = _impactSolveS1(P, S, s0, budget);
  const qty = Math.min(Math.max(0, s0 - s1), P.physical - (held || 0));
  if (T1995_TOOL_USE_FLOOR && _T1995_TOOLS[r]) { const f = _t1995Buy(v, P, S, s0, budget, P.physical - (held || 0), qty); if (f) return f; }   // ★[T1995] 켬 = 결손 마을은 쓰는 값 밑으로 안 판다(끔 = 무동작)
  if (qty <= 0) return { qty: 0, cost: 0 };
  return { qty, cost: F0 - _impactF(P, S, s0 - qty) };
}
// ★[T1995] 바닥 X 를 건 곡선 p'(s) = max(p(s), X) 로 같은 예산을 푼다 — p(s0) ≥ X 면 곡선 그대로(null). s* = p(s*) = X 인 재고(곡선이 X 에 못 닿으면 0) ·
//   (s*, s0] 는 X 에 · 그 아래는 곡선 그대로. 못 판 몫(바닥 없는 양 − 바닥 양)을 센다.
function _t1995Buy(v, P, S, s0, budget, cap, qty0) {
  _t1995Stat.floorN++;
  const X = _t1995Floor(v);
  if (!(X > 0)) return null;
  const p0 = S.flat != null ? S.flat : (s0 <= S.sLo ? S.pLo : (s0 >= S.sHi ? S.pHi : S.k * Math.pow(s0, -P.e)));
  if (!(p0 < X)) return null;
  let sx;
  if (S.flat != null || X >= S.pLo) sx = 0;
  else sx = Math.min(s0, Math.pow(S.k / X, 1 / P.e));
  const band = s0 - sx;
  let s1;
  if (budget <= X * band) s1 = s0 - budget / X;
  else s1 = _impactSolveS1(P, S, sx, budget - X * band);
  const qty = Math.min(Math.max(0, s0 - s1), cap);
  _t1995Stat.bindN++;
  if (qty0 > qty) _t1995Stat.heldQ += qty0 - qty;
  if (qty <= 0) return { qty: 0, cost: 0 };
  const atX = Math.min(qty, band);
  _t1995Stat.soldAtFloorQ += atX;
  return { qty, cost: X * atX + (qty > band ? _impactF(P, S, sx) - _impactF(P, S, s0 - qty) : 0) };
}
// 매도: qty를 시장에 투하 — 수익 = F(s0+qty)−F(s0) < flat×qty. 반드시 재고 가산 '전'에 호출.
// ★[T1637] 한 단위 더 팔 때 장이 쳐 주는 값 — 판 양 q 뒤 한 단위(`_impactSellV2(q + 1) − _impactSellV2(q)` · 짐 신선도 포함) × q 를 판 마을 장부 'M' 에.
//   재고 가산 전에 부른다(`_impactSellV2` 규약). 켬에서만.
function _t1637Sold(c, r, q, day) {
  if (!(q > 0)) return;
  const mc = (_impactSellV2(c.to, r, q + 1) - _impactSellV2(c.to, r, q)) * (T784_CARGO_AGE ? _t784Arrive(c, r, day) : 1);
  v1.t1637Note(c.from, 'M', r, q * mc);
}
// ★[T1637] 찾아온 상인이 q 를 사 간 뒤 한 단위 더 사 갈 때의 값 = 그 곳간 곡선 F(s0 − q) − F(s0 − q − 1)(바닥 0 · 곳간 빼기 전에 부른다).
function _t1637BuyMc(v, r, q) {
  const P = _priceParamsV2(v, r), S = _impactSegs(P), s1 = P.sEff - q;
  return _impactF(P, S, s1) - _impactF(P, S, Math.max(0, s1 - 1));
}
function _impactSellV2(v, r, qty) {
  if (!(qty > 0)) return 0;
  const P = _priceParamsV2(v, r), S = _impactSegs(P);
  return _impactF(P, S, P.sEff + qty) - _impactF(P, S, P.sEff);
}

// =============================================================================
// 2. NPC 자급 인출 (subsistence withdrawal) — 매일.
//    v1 tickVillage가 이미 consumeFood로 식량은 처리. 여기선 그 외 자원만.
// =============================================================================
// ★★[T2112 · 2026-12-12 · PM 결정(T2107 갈래 ㉠)] **두 번 잡히던 살림 몫 여섯** — 손잡이 `T2112_SUBSIST_NO_DUP`(T2140 켬 기본 · `'0'` 만 끔 = 아래 줄 무동작 = 종전 바이트).
//   같은 쓰임이 이미 실제 길로 나가는 칸은 자급 인출(아래 `tickSubsistence`)이 또 당기지 않는다(새 수 0):
//     · 옷감 넷(hide · leather · fur · hemp) — 표 주석 "의류 소비계층 · 마모분 소비" ↔ 실제 길 = 재봉(v1 tailor 갈래 옷감 → clothes) + 옷 닳음(`clothWearDay` · CLOTH_WEAR_PC)
//     · 소금(salt · 특산 자동 줄) ↔ 실제 길 = T17 소금 먹음(v1 `SALT_DAILY_PC`)
//     · 도구(tool · 손 표 0.005) ↔ 실제 길 = 연장 닳음(v1 `toolWear` · 일하는 몸) + 삭음(× (1 − 0.0006))
//   목표 · 값 · 썩음 목표 · 내보낼 문턱은 그대로 `SUBSISTENCE_PER_NPC` 를 읽는다(당김 한 줄만 건너뜀 · T1725 나무 · T2093 꼴).
//   값: '1'/미설정 = 여섯 다 · 'tool' · 'cloth'(옷감 넷) · 'salt' 를 쉼표로 = 그 갈래만(갈라 보기용) · '0' = 끔.
//   잰 것(T2107 · 정본 1020:400): 당김 ÷ 만든 합 = 모피 50 % · 가죽 38 % · 소금 31 % · 도구 26 % · 날가죽 16 % · 삼 11 %.
const T2112_SUBSIST_NO_DUP = (() => {
  let x = (typeof process !== 'undefined' && process.env && process.env.T2112_SUBSIST_NO_DUP) || '';
  if (x === '0') return null;
  if (!x) x = '1';   // ★[T2140] 켬 기본(미설정 = 여섯 다 · '0' 만 끔 = 종전 바이트)
  const G = { tool: ['tool'], cloth: ['hide', 'leather', 'fur', 'hemp'], salt: ['salt'] };
  const S = new Set();
  for (const k of (x === '1' ? Object.keys(G) : x.split(','))) for (const r of (G[k.trim()] || [])) S.add(r);
  return S.size ? S : null;
})();
// ★★[T2203 2026-12-13 · S16 · PM 결정 "같은 땔감을 두 번 빼는 것은 규칙이 아니라 셈 잘못"(T2191 · 족보 1624)] 손잡이 `T2203_SUBSIST_NO_WOOD`(끔 기본 · `'1'` 만 켬 · 끔 = 종전 바이트) —
//   켬 = 아래 `tickSubsistence` 가 나무 당김(사람 × 0.05)만 건너뛴다. 사람이 때는 나무는 v1 연료 단계(`fuelFromWood` · `_cons` 에 적힘)가 이미 뺀다 — 둘째 몫은 화덕 · 추위 · 건강에 득 0(T2191 글자 표).
//   목표 · 값 · 썩음 문턱 · 내보낼 문턱은 그대로 `SUBSISTENCE_PER_NPC.wood` 를 읽는다(가장 작은 고침 · `T1725_WOOD_NEED` 는 그 위에 목표까지 바꾼다 — 둘 다 켜면 T1725 그대로). 새 수 0.
const T2203_SUBSIST_NO_WOOD = (typeof process !== 'undefined' && process.env && process.env.T2203_SUBSIST_NO_WOOD === '1');
function tickSubsistence(v, day) {
  const N = v.npcs.length;
  for (const [r, perNpc] of Object.entries(SUBSISTENCE_PER_NPC)) {
    if (r === 'food') continue; // v1 tickVillage가 처리
    if (r === 'wood' && v1.T1725_WOOD_NEED) continue;   // ★[T1725 ⓐ] 켬 = 나무는 안 당긴다(효과 0 당김 · 끔 = 무동작)
    if (r === 'wood' && T2203_SUBSIST_NO_WOOD) continue;   // ★[T2203] 켬 = 나무 당김만 건너뜀(두 번 빼기 · 목표 · 값은 종전 · 끔 = 무동작)
    if (v1.T2093_SUBSIST_NO_FOOD && v1.t2093DietEats(v, r)) continue;   // ★[T2093] 켬 = 식단이 먹는 칸은 안 당긴다(먹은 만큼만 열량 · 끔 = 무동작)
    if (T2112_SUBSIST_NO_DUP !== null && T2112_SUBSIST_NO_DUP.has(r)) continue;   // ★[T2112] 켬 = 실제 길로 이미 나가는 여섯은 안 당긴다(끔 = 무동작)
    const need = N * perNpc;
    const have = v.storage[r] || 0;
    const take = Math.min(need, have);
    v.storage[r] = have - take;
    // 부족분은 누락 (NPC는 그 자원 없이 살아감 — 효용 손실로 모델링 가능하지만 단순화)
  }
  // ★무기·갑옷 마모 = 전사(사용자) 비례 — 인구 전체가 아님(내구 자본). 전사 1명당 0.01/일.
  //   대장간 1명(≈0.45/일)이 전사 수십까지 충분히 유지 → 전사 무장 안정.
  //   ★활(§9 3차): 사냥꾼도 무기(활) 마모 — 전투 무기의 절반(0.005/일, 활 수명 ~200일: 일상 손질 전제). 흐름이 있어야 무기장·bone 투입이 1회성으로 안 죽음.
  const warN = v.counts.warrior || 0;
  const huntN2 = v.counts.hunter || 0;
  for (const r of ['weapon', 'armor']) {
    const wear = (r === 'weapon' ? warN + huntN2 * 0.5 : warN) * 0.01;
    const have = v.storage[r] || 0;
    v.storage[r] = Math.max(0, have - Math.min(wear, have));
  }
}

// ★기회비용(개인 단위 + 숙련 반영): 교역 차출 1순위 = 한계가치가 가장 낮은 생산자 NPC.
//   한계가치 = 산출계수(JOBS.base) × land[자원] × (1+레벨×0.05) × 그림자가격.
//   → 글럿 재화 생산자 + *저숙련*일수록 MV 낮음 → 그가 교역 감(명인은 생산에 남음 = 마을 내 비교우위).
const JOB_LAND = { farmer: 'fertility', fisher: 'water', hunter: 'game', lumberjack: 'wood', miner: 'stone' };   // 통일 광부(탐사꾼 통합)
const JOB_OUT  = { farmer: 'food', fisher: 'fish', hunter: 'meat', lumberjack: 'wood', miner: 'stone' };
function lowestProducer(v, prices, day) {
  let best = null, bestMV = Infinity;
  for (const npc of v.npcs) {
    if (npc._tradingUntil && npc._tradingUntil > day) continue;   // 이미 교역 원정 중인 NPC 제외
    const j = npc.currentJob;
    let mv;
    if (j === 'forager') {
      mv = 1.0 * 0.3 * (1 + (npc.skills.foraging || 0) * 0.05) * (prices.vegetable || 1);
    } else {
      const landKey = T1188_ORE_SPLIT&&j==='miner'?'ore':JOB_LAND[j];
      if (!landKey) continue;   // 비생산직(대장·요리·전사 등)은 교역 차출 대상 아님
      const jd = v1.JOBS[j];
      const skillMul = 1 + (j === 'hunter' ? ((npc.skills.hunting || 0) + (npc.skills.archery || 0)) / 2 : (npc.skills[jd.field] || 0)) * 0.05;   // ★사냥꾼=두 숙련 평균(활+사냥)
      mv = jd.base * (v.land[landKey] || 0) * skillMul * (T1188_ORE_SPLIT&&j==='miner'?v1.oreValue(v,k=>prices[k]??0):(prices[JOB_OUT[j]]||1));
    }
    if (mv < bestMV) { bestMV = mv; best = npc; }
  }
  return { npc: best, mv: bestMV };
}
// =============================================================================
// 3. 교역 의사결정 — LOP arbitrage. ★전담 행상 없음: 기본 NPC가 남는 시간(생산<교역일 때) 왕복.
//    "남는 시간" = 원정 이익 > 왕복 일수×기회비용(가장 값싼 생산자 일당)일 때. 매 원정 후 가격 갱신(자기제한).
// =============================================================================
// ★가격표 캐시 — 마을 시세를 TRADE_INTERVAL일마다만 재계산(매일 전 마을 재계산 방지 = 스케일). 결정 마을은 아래서 fresh로 덮음.
function pricesFor(v, day) {
  const _t1217 = t1217PricesOf(v); if (_t1217) return _t1217;   // ★[T1217] 켬(서버가 시각을 줄 때) = 그 시간의 표(어부와 같은 해상도) · 끔 = 아래 종전 줄
  if (!v._priceCache || (day - (v._priceCacheDay == null ? -99 : v._priceCacheDay)) >= TRADE_INTERVAL) {
    v._priceCache = computeShadowPrices(v);
    v._priceCacheDay = day;
  }
  return v._priceCache;
}
// ★★[T1136] 호위 수 — 종전 출발 자리의 세 줄을 **이름만 올렸다**(값 · 차례 무변 · 바구니가 같은 함수를 부른다 · 사본 0). `units` = 짐 낱개(종전 식의 단위).
function _escortOfV2(world, a, b, N_units) {   // a · b = 마을 칸({ v }) · N_units = 짐 낱개(종전 식의 단위) — 몸통 줄은 종전 출발 자리 그대로(들여쓰기까지 · 바이트 같은 줄)
      let requested = Math.ceil((N_units / 20) * (1 + 2 * Math.min(0.6, a.v._banditRisk || 0)));
      // ★[convoy — 위험 경로 호위 pooling] 길목에 실제 갱 있으면 호위를 격퇴 규모(갱×1.5)로 뭉쳐 보냄(각개격파 대신 대상단). 전사 수에 캡 — 부족하면 warriorTarget이 모집(피드백).
      const _gRoute = world.banditGang ? world.banditGang(a.v, b.v) : null;
      if (_gRoute && _gRoute.n > 0) requested = Math.max(requested, Math.ceil(_gRoute.n * 1.5));
      const escort = Math.min((a.v.counts && a.v.counts.warrior) || 0, requested);
  return escort;
}
// ★★[T1136] 한 다리의 운반비 · 기대 손실 — 종전 첫째 화물 안쪽 고리의 줄을 **이름만 올렸다**(값 · 부르는 차례 무변 · 바구니가 같은 함수를 부른다 · 사본 0).
// ★★[T1978 2026-12-09 · S9] 짝 장부 위험(호스트 `world.banditPairRisk` — 켬만 설치 · 랩 · 끔 = 안 불림). 아래 갱 줄과 같은 식에서 상수 0.6 자리만 그 짝의 위험 기억 r(0 ~ 0.6 · 털림 +0.15 · 날 ×0.985)로:
//   손실 = max(바탕, (1 − repelP) × r). repelP 는 종전 그대로(길목 표의 단 머릿수 · 전사 상한) — 길목 표에 단이 없으면 repelP 0. r 0 이면 바탕 그대로.
function _t1978Loss(world, av, bv, base) {
  const r = +world.banditPairRisk(av, bv) || 0;
  if (!(r > 0)) return base;
  const _g = world.banditGang ? world.banditGang(av, bv) : null, gn = _g && _g.n > 0 ? _g.n : 0;
  const _escEst = Math.min((av.counts && av.counts.warrior) || 0, Math.ceil(gn * 1.5));
  const _repelP = gn > 0 ? Math.max(0, Math.min(1, (_escEst - gn) / Math.max(1, gn * 0.5))) : 0;
  return Math.max(base, (1 - _repelP) * r);
}
function _legRiskV2(world, a, b, dist) {   // a · b = 마을 칸({ v }) — 몸통 줄은 종전 안쪽 고리 그대로(들여쓰기까지 · 바이트 같은 줄 — test-econ-fast 허용 꼴이 글자로 잡는다)
          const transportCostPerUnit = (TRANSPORT_COST_PER_1000 * dist / 1000) * haulMul();   // ★말 사역(⑥): 닫힌 시대엔 ×1 = 비트 동일
          // ★도적 길목(§도적): 호스트(지형층)가 '이 마을쌍 경로 30m 내 도적단' 위험을 주입 — econ은 지형을 모름(계약).
          //   상인이 기대손실에 반영 → 위험한 길은 이익↓(기피·호위 강화가 창발). 훅 미설치(서버/단독)면 0 — 기존과 동일.
          const banditX0 = world.banditRouteRisk ? (world.banditRouteRisk(a.v, b.v) || 0) : 0;
          const raidProb = Math.min(RAID_MAX, RAID_BASE + banditX0 + (dist / 100) * (world.raidPer100 || RAID_PER_100));
          let expectedLossRatio = raidProb * 0.5;   // 기존 baseline(경로 위험) — 갱 미상시 유지(회귀 무영향)
          // ★★[T329] **전쟁 위협도 길의 위험이다** — 출발·도착 마을의 T(호스트가 쓰는 연속 값)를
          //   독립 위험으로 합친다: 1 − (1−손실)(1−T_a)(1−T_b). 포위 '상태' 로 길을 막던 자리가 여기다.
          //   미설치(평시·랩)면 T=0 이라 곱이 1 — **종전 비트 동일**.
          { const _ta = a.v._warThreat || 0, _tb = b.v._warThreat || 0;
            if (_ta > 0 || _tb > 0) expectedLossRatio = 1 - (1 - expectedLossRatio) * (1 - _ta) * (1 - _tb); }
          const _t1978B = expectedLossRatio;   // ★[T1978] 갱 줄 앞 손실(켬에서 아래 짝 장부 줄이 읽음 · 끔 = 안 읽힘)
          // ★[위험 인지 방어 피드백 — 통합 발주] 경로에 실제 갱이 있으면 손실을 '호위 충분성'으로 재추정.
          //   호위≥격퇴규모(1.5×갱)→repelP≈1(손실↓·교역 유지) · 호위≤갱→repelP≈0(손실↑ → 음수 EV → 자동 포기/기피).
          //   전사의 한계가치=교역손실 감소분이 profitPerUnit에 창발 반영(총비용 항 없이 한계 프레임 유지). 정산(_raidScrum)과 정합.
          //   ※호위 추정은 availW(이 cycle 선행 캐러밴 미차감 — line 648 실배정과 동형 근사). 진성 convoy 배칭은 후속.
          if (world.banditGang) {
            const _g = world.banditGang(a.v, b.v);
            if (_g && _g.n > 0) {
              const _availW = (a.v.counts && a.v.counts.warrior) || 0;
              const _escEst = Math.min(_availW, Math.ceil(_g.n * 1.5));            // line 648 실호위 배정과 동형
              const _repelP = Math.max(0, Math.min(1, (_escEst - _g.n) / Math.max(1, _g.n * 0.5)));   // 갱→0, 1.5×갱→1
              expectedLossRatio = Math.max(expectedLossRatio, (1 - _repelP) * 0.6);   // 격퇴 실패 기대손실(_raidScrum 정산 0.25~0.85 중앙 근사) — baseline 초과분만 채택
            }
          }
          if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);   // ★[T1978] 켬(서버만 설치) = 짝 장부 위험으로 갈음(소굴 원 0.6 대신)
  return { transportCostPerUnit, expectedLossRatio };
}
// ★★[T1136] 내보낼 후보(잉여) — 종전 첫째 화물 고리 안의 후보 고르기를 **이름만 올렸다**(값 · 차례 무변 · 바구니가 받는 마을 쪽 내보낼 몫에도 같은 함수를 부른다 · 사본 0).
// 후보 자원 — 잉여. ★식량류(food/fish/meat/cooked_food)는 넉넉히 보유 후 *진짜* 잉여만 수출.
//   기존엔 15일치만 남겨(< 기근 문턱 30일치) 식량 마을이 수출 후 식량불안 → 비식량 직업 선점. 이젠 36일치 보유.
const EXPORT_FOODR = { food: 1, fish: 1, meat: 1, cooked_food: 1 };
const EXPORT_CAPITAL = { tool: 1, bronze_tool: 1, iron_tool: 1, clothes: 1 };   // ★도구=자본재(돌·청동·철). 팔아치우면 생산 0.25×로 붕괴 → 1인당 1개 보유 후 잉여만. ★의복도 자본재(1인 1벌 — 팔면 동상)
const EXPORT_WEAPONR = { weapon: 1, armor: 1 };      // ★무기·갑옷=전사 장비. 전사 수만큼 보유(팔면 전사 무장해제).
function _exportCandidatesV2(a, N) {   // a = 마을 칸({ v }) — 몸통 줄은 종전 고리 그대로(들여쓰기까지 · 바이트 같은 줄 — test-seed-reserve ⓔ ⓕ 와 그 미끼가 글자로 잡는다)
      const FOODR = EXPORT_FOODR, CAPITAL = EXPORT_CAPITAL, WEAPONR = EXPORT_WEAPONR;
      const warN = (a.v.counts && a.v.counts.warrior) || 0;
      const huntN3 = (a.v.counts && a.v.counts.hunter) || 0;   // ★활(§9 3차): 사냥꾼 활도 마을 장비 — 수출 유보에 포함(마을 활을 팔아치우면 사냥 무장해제)
      const candidates = [];
      for (const r of TRADABLE) {
        if (_oreBanned(r)) continue;   // ★[2026-08-02f ①-3] 원석은 산지에서만 녹인다 — 발주 후보에서 제외
        const stock = v1.seedReserveAvail(a.v, r);   // ★[T692] 곳간 − 시딩 비축(끔 = `a.v.storage[r] || 0` 그대로)
        const subs = (SUBSISTENCE_PER_NPC[r] || 0) * N;
        const buffer = N * 0.8 * _orePart(r);
        const target = Math.max(_t1725Subs(a.v, r, subs), buffer);
        let keep, thresh;
        if (FOODR[r]) { keep = target * 1.2; thresh = target * 1.4; }       // 식량: 36일치 보유(>기근30), 42일치 초과만 수출
        else if (CAPITAL[r]) { keep = N * 1.2; thresh = N * 1.5; }          // 도구: 1.2개/명 보유, 1.5개/명 초과만 수출(덤핑 금지)
        else if (r === 'weapon') { keep = Math.max(2, (warN + huntN3) * 1.3); thresh = keep + N * 0.1; }   // ★무기: 전사+사냥꾼(활 — §9 3차) ×1.3 보유 후 잉여만
        else if (WEAPONR[r]) { keep = Math.max(2, warN * 1.3); thresh = keep + N * 0.1; }   // 갑옷: 전사 수×1.3 보유 후 잉여만
        else if (r === 'tigerhide') { keep = Math.max(1, N * TIGERHIDE_KEEP_PC); thresh = Math.max(2, N * TIGERHIDE_KEEP_PC * 1.6); }   // ★호피(§9 3차): 한계 위신 포화점(CAP/W≈0.025/인)×1.2만 쥐고 잉여=순수출재 — 일반칙(0.4N)이면 희소 위신재는 영영 수출 불가. 금·은·보석은 위신 포화(2/인)가 일반칙 위라 기존 규칙 유지
        else if (r === 'tin' && !v1.T1398_BRONZE_BAND) { keep = Math.max(3, N * TIN_EXPORT_KEEP_PC); thresh = keep + N * TIN_EXPORT_SURPLUS_PC; }   // ★청동 희소성: 주석=전략재. 산지 마을이 대량 비축(자체 청동 독점 + 위세) 후 얇은 잉여만 수출 → 무산지 마을은 만성 주석 기근(청동 편중 유지, 무산지는 석기)
        else { keep = target * 0.5; thresh = target * 0.8; }                // 그 외: 15일치
        if (a.t1157Release && !(FOODR[r] && _t1149Wd(a.v) > 0)) { keep = 0; thresh = 0; } // T1157 c: preserve active winter rule, seed reserve, and food/debt guards
        if (FOODR[r] && _t1149Wd(a.v) > 0) {   // ★[T1149 ⓒ] (위 if/else 사슬 뒤 — 사슬에 끼우면 식량이 `else` 갈래로 떨어져 끔에도 keep · thresh 가 바뀐다) 가을 · 겨울 — 제 겨울 몫(하루 생존량 × 겨울에 남은 날 · 곳간 식량 환산)을 넘는 몫만 판다
          const _room = v1.totalFoodEquivalent(a.v) - (SUBSISTENCE_PER_NPC.food || 0) * N * _t1149Wd(a.v);
          if (!(_room > 0)) continue;
          if (stock > thresh) candidates.push({ res: r, surplus: Math.min(Math.max(1, stock - keep), _room) });
          continue;
        }
        // ★★★[T180 2026-09-12 · 한 줄 결함 수리] **굶는 마을은 제 돌을 팔지 않는다.**
        //   T173 §0-ⓑ 실측: 절반 넘는 날을 `돌<0.2`(STONE_NET 1차 문턱) 아래서 사는 바닥 36마을이
        //   800일에 돌 **8,110~11,947 단위**를 수출한다. 위 문턱(`target×0.8`)은 STONE_NET 문턱을
        //   **모른다** — 어쩌다 재고가 차면 그걸 잉여로 읽고 실어 보내고, 그 자리에서 다시 0 이 된다.
        //   ⇒ 돌 수출 후보는 **안전망 문턱 위**일 때만. 수는 v1 정본에서 읽는다(사본 0 · 새 수 0).
        //   되돌림 `T180_STONE_EXPORT=0` → 종전 비트 동일.
        if (T1384_FOOD_KEEP && a.v.surplusEMA && a.v.surplusEMA.food < 0) {   // ★[T1384 ①] 굶는 마을의 먹을 것 = 곳간 식량 환산의 36일치 위 몫만(위 손잡이 주석 · 끔 = 이 블록 무동작)
          const _f84 = _t825FoodPer(a.v, r);
          if (_f84 > 0) {
            const _room84 = (v1.totalFoodEquivalent(a.v) - (SUBSISTENCE_PER_NPC.food || 0) * N * _t1419Sub(a.v, 'food', 'ref') * 1.2) / _f84;
            if (!(_room84 > 0)) continue;
            if (stock > thresh) candidates.push({ res: r, surplus: Math.min(Math.max(1, stock - keep), _room84) });
            continue;
          }
        }
        if (r === 'stone' && T180_STONE_EXPORT && stock < v1.stoneWorkStock(a.v)) continue;
        if (_t1049Floor(r, a.v)) continue;   // ★[T1049] ⓐ 돌 바닥 마을은 제 돌을 안 판다(위 손잡이 주석)
        if (T825_FOOD_KEEP && !FOODR[r] && stock > thresh) {   // ★[T825 · T928] 켬 — 먹을 것은 곳간 식량이 하루치를 넘는 몫까지만
          const _f = _t825FoodPer(a.v, r);
          if (_f > 0) {
            const _fKeep = (SUBSISTENCE_PER_NPC.food || 0) * N;   // ★[T928 · T905 ㄴ] 하한 = 그 마을 하루 먹는 양(굶는 날 선) — 종전 식량류 `keep`(36일치)은 1 ~ 36일치 마을의 교역을 막아 굶는 마을-날을 늘렸다
            const _room = (v1.totalFoodEquivalent(a.v) - _fKeep) / _f;
            if (!(_room > 0)) continue;
            candidates.push({ res: r, surplus: Math.min(Math.max(1, stock - keep), _room) });
            continue;
          }
        }
        if (stock > thresh) candidates.push({ res: r, surplus: Math.max(1, stock - keep) });
      }
  return candidates;
}

// ═══ ★★[T1136 2026-11-04 · ★재민 11-03 교역 ⓐ] 바구니 교역 · 캐러밴 = 몸 걸음(소수 날 · 밤에도 걷는다) · 짐은 kg ═══════════════════
//   손잡이 `T1136_BASKET`('1' 만 켬 · 끔 기본 = 아래 갈래가 한 줄도 안 닿는다 = 종전 바이트 · 번들(랩)은 process.env 가 비어 구조적으로 끔).
//   ① 바구니 — 실을 수 있는 품목 전부(종류 상한 0)에서 "1 kg 더 실었을 때 한계 이득이 가장 큰 품목"을 한 낱개씩 싣는다 · 짐이 차거나 한계 이득 ≤ 0 이면 멈춘다.
//      한계 이득 = T233 정본 `_legProfitPerUnit`(첫째 화물이 쓰던 그 함수) — 출발 값 = 내 곳간에서 그 낱개를 꺼낸 내 값(기회비용 · 결정층 곡선) ·
//      도착 값 = B 장터가 그 낱개에 쳐 주는 값(정산 곡선 · 가는 중인 짐을 미리 더한 재고 — 예약 ①) × 선도 할인(종전 0.95) × 도착 신선도(T784 · 소수 날 노출) ·
//      운반비(낱개당 · 종전 식) · 기대 손실(종전 식 `_legRiskV2`). 내 값 = T726 결정층 곡선(`_settleParamsV2` — 그 재고에서의 값 = `_priceNowV2` · 사본 0) ·
//      B 장터의 교환 조건(판 값 · 사는 값) = 실제로 치르는 정산 곡선(`_impactSellV2` · `_priceParamsV2` — T726 켬이면 같은 함수) — 그래야 계획한 남는 값이 도착 때와 맞는다.
//      k 번째 낱개의 이득은 k 에 대해 내려간다(두 곡선이 오목) ⇒ 낱개 탐욕이 곧 물 채우기다.
//   ② 받아 올 짐 — B 에서 같은 물 채우기(물물 — 화폐 0): 예산 = 판 값(세금 뒤) · B 는 제 내보낼 몫 규칙(`_exportCandidatesV2` — 안전 재고 위 잉여만)으로만 판다 ·
//      남는 값은 B 몫(외상 0 · 거래소 캐논 문 22). ⑥ 계획에서 남을 값이 실은 낱개의 받을 값보다 크면 그 낱개를 덜 싣고(계획 ㄱ) · 받아 올 수 있는 값에 맞춘
//      가장 싼 몫(계획 ㄴ)과 견줘 이득 큰 쪽 · 도착해서는 받아 올 짐 값만큼만 팔고 남는 낱개는 짐째 집으로(빈손 귀환 — 받을 게 없으면 안 판다).
//   ③ 짐 상한 = kg — `carry.js CAP_KG`(25 · 몸 짐 정본) × 사람(상인 하나 — 호위는 손을 비운다 · 회부) · 짐승 0(econ 에 짐승 칸 없음 · 회부) · 낱개 무게 = `weights.kgOfOrDefault`.
//   ④ 시계 = 몸 걸음 — 다리 날 = 거리 ÷ `CARAVAN_DAY_SPEED`(T474 켬 = 몸 7,200/일 · 끔 = 500) **소수 그대로**(올림 0 · 최소 1일 0) · 밤에도 걷는다(T496 끔 그대로 · 야영 0).
//      닿은 그 시각에 거래한다 — `basketFlush(world, t)` 가 시각 차례로(같은 시각 = id 차례) 도착 · 집 도착을 치른다. 헤드리스(CLI · 자)는 날 머리
//      (`tickWorldV2Parts.head` — 날을 올린 뒤)에 지난 하루 사건을 다 치르고 · 서버 호스트는 몸 시계로 그때그때(남은 것은 같은 날 머리에서).
//      장(T707)은 안 선다 — 정산을 떠날 때로 미루지 않는다(닿은 시각에 거래 · 회부). 교역 기록의 날 = 그 시각 뒤 첫 장부 날(⌊t⌋ + 1 — T707 기록과 같은 규약).
//   ⑤ 막을 것 — 예약(①②) · 마진 문턱(종전 선도 할인 · 기회비용 관문 그대로) · 안전 재고 위 잉여만 · 식량 빚 마을(T1074)은 먹을 것을 못 낸다 · 씨앗(T692) ·
//      쓰는 도구(자본재 문턱) · 원석 금지 · 돌 바닥(T1049) · 신선도 · 낱개 단위 · 외상 0 · 위신재 웃돈 상한(곡선 안) · 동점 = 정해진 차례(후보 차례 · 목적지 차례 · 캐러밴 id).
const T1136_BASKET = (typeof process !== 'undefined' && process.env && process.env.T1136_BASKET === '1');
function _t1136On(world) { return T1136_BASKET || !!(world && world.t1136Basket); }   // 주입(`world.t1136Basket`)은 하네스 몫(한 판에서 켬 · 끔)
const ARRIVE_BAIL_FRAC = 0.5;   // 도착 손절 문턱(종전 `_caravanArrive` 의 0.5 에 이름만 — 수익 < 출발 값 × 이 몫이면 빈손 귀환 · 바구니 도착이 같은 수를 읽는다)
let _t1136Mods;
function _t1136M() {
  if (_t1136Mods === undefined) {
    let W = null, C = null;
    try { W = require('../server/weights'); } catch (e) { W = null; }
    try { C = require('../server/carry'); } catch (e) { C = null; }
    _t1136Mods = (W && typeof W.kgOfOrDefault === 'function' && C && C.CFG && C.CFG.CAP_KG > 0) ? { W, C } : null;
  }
  if (!_t1136Mods) throw new Error('[T1136] 짐 무게 정본(weights · carry)을 못 읽었다 — 번들에선 켤 수 없다');
  return _t1136Mods;
}
function _t1136Kg(r) { const k = +_t1136M().W.kgOfOrDefault(r); return k > 0 ? k : 0; }   // 낱개 하나의 kg(정본 · 표에 없으면 정본 기본값)
function _t1136CapKg() { return _t1136M().C.CFG.CAP_KG; }   // 짐 상한 = 몸 짐 정본 × 사람 1(상인) — 호위 · 짐승 몫은 회부
// ★[T1182 · 기본 켬 · =0 되돌림] `T1136_ESCORT_CARRY` — 사람 = 상인 + 호위: 호위 수 = 종전 만재(100 낱개) 호위 식(`_escortOfV2` · 그 길 위험 · 갱 · 전사 수 상한) ·
//   짐 상한 = 몸 짐 × (1 + 호위). 끔 = 상인 하나(호위는 손을 비운다). 카드 "25 kg × 사람"의 사람이 누구인가는 판정(회부) — 두 읽기를 같은 자로 재려고 둔다(새 수 0).
const T1136_ESCORT_CARRY = (typeof process !== 'undefined' && process.env && process.env.T1136_ESCORT_CARRY !== '0');
// ★★[T1344 2026-11-16 · T1333 카드 밖 줄] 손잡이 `T1344_MIX_LOAD`('1' 만 켬 · 끔 기본 = 첫째 화물 고리의 `else if` 가 안 선다 = 종전 바이트 · 번들(랩)은 process.env 가 비어 구조적으로 끔)
//   **섞어 싣기** — 캐러밴이 첫째 화물(종전 규칙 그대로 — 짐 몫 합 최대 다리 · 낱개 100 상한)을 고른 뒤, 그 수레의 **남는 무게**에 그 다리(같은 목적지 · 같은 길)에서
//   짐 몫이 가장 큰 품목 하나를 얹는다. 둘째 화물 자리는 T206 의 것(`giveRes2` — 차감 · 도착 매도 `_gross2` · 습격 · 빈손 귀환 · 이웃 존 기록 그대로)을 쓴다(사본 0).
//   ① 남는 무게 = 짐 상한 − 첫째 화물 무게. 짐 상한 = 몸 짐 정본(`carry.js CAP_KG` 25) × 사람(상인 + 그 다리 호위 — `_escortOfV2` 출발 자리와 같은 부름 ·
//      T1182 `T1136_ESCORT_CARRY` 켬 기본 = 호위도 진다 · 끔 = 상인 하나) — 바구니(T1136)의 그 식. 낱개 무게 = `weights.kgOfOrDefault`(`_t1136Kg`).
//      첫째 화물이 이미 상한을 넘으면(종전 낱개 100 상한은 무게를 안 본다 — 쌀 100 = 75 kg) 남는 무게 0 = 안 얹는다. 첫째 화물은 **한 낱개도 안 줄인다**.
//   ② 후보 = 첫째 화물과 같은 내보낼 후보(`_exportCandidatesV2` — 비축 · 문턱 위 몫) 가운데 첫째 품목이 아닌 것 · 얹는 양 = ⌊min(내보낼 몫, 곳간, 남는 무게 ÷ 낱개 무게)⌋ ≥ 1 낱개.
//   ③ 낱개 몫 = 첫째 화물과 같은 식(`_legProfitPerUnit` — 출발 값 · 도착 값 × 선도 할인 0.95 × 도착 신선도(T784) · 운반비(그 품목 — T1152 켬이면 품목 무게 식 · 끔이면
//      종전 낱개 운반비 그대로) · 기대 손실(첫째 다리 그대로)) > 0 이어야 한다(T233 관문). 고르는 자 = 짐 몫(낱개 몫 × 얹는 양)이 가장 큰 하나 — 첫째 화물이 다리를 고르는 그 자.
//      품목 특례 0(금속 · 식량 · 무엇이든 같은 규칙) · 동점 = 후보 차례.
//   ★T206 둘째 화물(`L_CARGO_TWO` · 낱개 자리)이 켜져 있으면 그쪽이 먼저다(이 갈래는 `else if`).
const T1344_MIX_LOAD = (typeof process !== 'undefined' && process.env && process.env.T1344_MIX_LOAD === '1');
function _t1344MixPick(world, a, best, candidates, lp, day, fwd) {   // a = 마을 칸({ v · prices }) · best = 첫째 화물(다리 · 양 · 운반비 · 기대 손실) → { res, q, pFrom, pu, tot, kg, room } | null
  const b = best.b, esc = _escortOfV2(world, a, b, best.N_units);
  const cap = _t1136CapKg() * (1 + (T1136_ESCORT_CARRY ? (esc || 0) : 0));
  const room = cap - best.N_units * _t1136Kg(best.cand.res);
  if (!(room > 0)) return null;
  const days = travelDaysForDistance(best.dist);
  let pick = null;
  for (const c2 of candidates) {
    if (c2.res === best.cand.res) continue;
    if (T1347_MIX_DEST && !_t1347Ordered(b.v, c2.res, day)) continue;   // ★[T1347 ⓑ] 켬 = 그 다리 목적지가 발주한 품목만(아래 `_t1347Orders` · 끔 = 이 줄 무동작)
    const kg = _t1136Kg(c2.res); if (!(kg > 0)) continue;
    const q = Math.floor(Math.min(c2.surplus, a.v.storage[c2.res] || 0, room / kg));
    if (!(q >= 1)) continue;
    const pFrom = a.prices[c2.res] || 0, pTo = ((b.prices && b.prices[c2.res]) || 0) * fwd;
    const tc = T1152_TC ? _t1152Tc(lp.mv, best.dist, c2.res) : best.transportCostPerUnit;
    const pu = _legProfitPerUnit(pFrom, T784_CARGO_AGE ? pTo * _t784F(c2.res, days, day, _elevKmOf(b.v)) : pTo, tc, best.expectedLossRatio);
    if (!(pu > 0)) continue;
    const tot = pu * q;
    if (!pick || tot > pick.tot) pick = { res: c2.res, q, pFrom, pu, tot, kg: q * kg, room };
  }
  return pick;
}
// ★★[T1347 2026-11-17 · T1344 회부 3] **발주** = 생산 투입재의 파생수요(`v1.derivedInputTarget` — 합금 재료 · 숯 · 말뚝 통나무 · 석기 돌 …)가 곳간보다 큰 품목.
//   그 마을이 일을 하려고 모자란 재료다 — 무엇이 발주인지는 정본 함수 하나가 정한다(품목 특례 0 · 새 수 0). 마을-날 한 번 센다(칸 `_t1347O` — 켬일 때만 선다).
//   손잡이 둘(둘 다 `'1'` 만 켬 · 끔 기본 = 아래 줄들이 한 줄도 안 선다 = 종전 바이트 · 번들(랩)은 process.env 가 비어 구조적으로 끔):
//   ⓐ `T1347_FETCH` **받아 올 짐 — 발주한 마을이 제 캐러밴으로 가서 사 온다.** 식량 pull 두 자리(P2 다리 · P1b 받아 올 짐)와 T173 돌 pull(랩 `L_STONE_TRADE`)의 문법 그대로:
//      ① 다리 — 굶지 않는 발주 마을은 이익 관용범위(`FOOD_PULL_TOL` — P2 와 같은 수) 안에서 발주 품목을 파는 목적지 다리를 고른다(굶는 마을은 P2 가 먼저 — 생존 우선).
//      ② 받아 올 짐 — 굶지 않는 발주 마을의 캐러밴은 그곳이 파는 발주 품목을 대금으로 사 온다(여럿이면 값 비 최대 — 종전 받아 올 짐의 자 · 굶는 마을은 P1b 가 먼저).
//      파는 쪽 문은 종전 받아 올 짐 문 그대로(실물 = 비축 뺀 곳간 > 1 · 돌 바닥 아님 · 사는 쪽 글럿 아님)에 하나 — 파는 마을이 그 품목을 제가 발주했으면 안 판다.
//   ⓑ `T1347_MIX_DEST` **섞어 싣기를 목적지 발주로 좁힌다** — 둘째 화물(`_t1344MixPick` · T1344)은 그 다리 목적지가 발주한 품목만(무게 · 짐 몫 · 나머지 무변).
const T1347_FETCH = (typeof process !== 'undefined' && process.env && process.env.T1347_FETCH === '1');
const T1347_MIX_DEST = (typeof process !== 'undefined' && process.env && process.env.T1347_MIX_DEST === '1');
function _t1347Orders(v, day) {   // 발주 품목 열(파생수요 목표 > 곳간 · 원석 금지 품목 빼고 · TRADABLE 차례) — 이웃 존 스텁은 없다(목표를 모른다)
  if (!v || v._xz || !v.storage || !v1.derivedInputTarget) return [];
  const c = v._t1347O;
  if (c && c.day === day) return c.list;
  const list = [];
  for (const r of TRADABLE) { if (_oreBanned(r)) continue; if (v1.derivedInputTarget(v, r) > (v.storage[r] || 0)) list.push(r); }
  v._t1347O = { day, list };
  return list;
}
function _t1347Ordered(v, r, day) { return _t1347Orders(v, day).includes(r); }
function _t1347Sells(v, r, day) {   // 파는 쪽 문 — 종전 받아 올 짐 문(실물 · 돌 바닥) + 제가 발주한 품목은 안 판다
  return !!v && !v._xz && !_t1049Floor(r, v) && v1.seedReserveAvail(v, r) > 1 && !_t1347Ordered(v, r, day);
}
function _t1347Buys(av, bv, give, day) {   // 다리 문 — 집(av)이 발주한 품목 가운데 그곳(bv)이 파는 것이 있나(판 짐 · 집 글럿은 빼고 — 받아 올 짐 문과 같은 셋)
  for (const r of _t1347Orders(av, day)) if (r !== give && !_returnGluttedV2(av, r) && _t1347Sells(bv, r, day)) return true;
  return false;
}
function _t1136Days(dist) { return Math.max(0, +dist || 0) / CARAVAN_DAY_SPEED; }   // 다리 날(소수 그대로)
// 길 위 신선도(t0 → t1 · 소수 날) — T784 곡선 · T812 노출 정본(`_t812Exp` 의 누적 차) · T840 고도. 늙지 않는 품목 1.
function _t1136F(res, t0, t1, elevKm) {
  if (!T784_CARGO_AGE) return 1;
  const M = _t784Mods();
  if (!M || !M.L.isLot(res)) return 1;
  let x = Math.max(0, t1 - t0);
  if (T812_CARGO_TEMP) { const d0 = Math.floor(t0), e = T840_LEG_ELEV ? (elevKm || 0) : 0; x = Math.max(0, _t812Exp(d0, t1 - d0, e) - _t812Exp(d0, t0 - d0, e)); }
  const f = M.S.freshnessOf(res, x);
  return f > 0 ? f : 0;
}
// 값 곡선 하나 — 'd' = 결정층(`_settleParamsV2` · 정본) · 's' = 정산(`_priceParamsV2` — 실제 매도 · 매수가 치르는 곡선 · T726 켬이면 같은 함수). 한 차례 안에서 마을 · 품목마다 한 번.
function _t1136Cv(cache, v, r, kind) {
  let M = cache ? cache.get(v) : null;
  const key = kind + r;
  if (M) { const C0 = M.get(key); if (C0) return C0; }
  const view = _t1157View(v);
  const P = kind === 's' ? _priceParamsV2(view, r) : _settleParamsV2(view, r);
  const C = { P, S: _impactSegs(P) };
  if (cache) { if (!M) { M = new Map(); cache.set(v, M); } M.set(key, C); }
  return C;
}
const _t1136I = (C, s) => _impactF(C.P, C.S, s);   // 곡선 적분 F(s) — [s, s+1] 한 낱개의 값 = F(s+1) − F(s)
// 예약(①) — 가는 중인 짐을 받는 마을 재고에 미리 더한다: 가는 길 바구니 → B(그 도착 시각) · 계획한 받아 올 짐 → A(계획 집 도착 시각) · 귀로 짐 → A(집 도착 시각).
//   값을 매기는 쪽은 **제 짐이 닿는 시각까지** 먼저 닿을 짐만 더한다(뒤에 올 짐은 그때 그 마을 재고에 없다). 그 캐러밴 `skip` 빼고 · world.caravans 에서 그때 센다(저장 칸 0).
//   ★파는 쪽도 같다(떼 몰림 ① — 같은 B 잉여로 몰린다): 먼저 닿을 캐러밴이 B 에서 사 갈 계획 짐은 B 가 내놓을 몫 · B 재고에서 미리 뺀다(`R.out` — 그 도착 시각).
function _t1136Resv(world, skip) {
  const R = new Map();
  R.out = new Map();
  for (const c of world.caravans || []) {
    if (!c.basket || c._done || c === skip) continue;
    if (c.state === 'outbound') { _t1136RvAdd(R, c.to, c.basket, c.arriveDay); if (c._t1136) { _t1136RvAdd(R, c.from, c._t1136.ret, c.arriveDay + (c._t1136.tBack || 0)); _t1136RvAdd(R.out, c.to, c._t1136.ret, c.arriveDay); } }
    else if (c.state === 'inbound') _t1136RvAdd(R, c.from, c._retBasket, c.returnArriveDay);
  }
  return R;
}
function _t1136RvAdd(R, v, list, t) { if (!v || !list) return; let a = R.get(v); if (!a) { a = []; R.set(v, a); } for (const it of list) if (it.amt > 0) a.push(it.res, it.amt, t); }
function _t1136Rv(R, v, r, tBy) { const a = R && R.get(v); if (!a) return 0; let s = 0; for (let i = 0; i < a.length; i += 3) if (a[i] === r && a[i + 2] <= tBy) s += a[i + 1]; return s; }
// 내보낼 몫(바구니) — 종전 후보 함수 그대로 + 식량 빚 마을(T1074 · 켬 판에서만 빚이 선다)은 먹을 것(식량류 · 식량 환산이 있는 품목)을 못 낸다
function _t1136DebtFood(v) { return !!(v1.foodDebtOf && v1.T1074_FOOD_DEBT && v1.foodDebtOf(v).max > 0); }
// T1157: separate, default OFF. Only the basket reads public inventory.
const T1157_SETTLE_VAULT = _T1152_ENV.T1157_SETTLE_VAULT === '1';
const T1157_RELEASE_RESERVE = _T1152_ENV.T1157_RELEASE_RESERVE === '1';
function _t1157Stock(v, r) {
  return (v.storage[r] || 0) + (T1157_SETTLE_VAULT ? Math.max(0, (v.treasury || {})[r] || 0) : 0);
}
function _t1157View(v) {
  if (!T1157_SETTLE_VAULT) return v;
  const storage = { ...v.storage };
  for (const r of TRADABLE) storage[r] = _t1157Stock(v, r);
  return { ...v, storage };
}
// Move only the units actually sold. Public stock has no private lot record;
// existing lot capture begins after the transfer and follows the normal path.
function _t1157Fund(v, r, q) {
  if (!T1157_SETTLE_VAULT) return;
  const n = Math.min(Math.max(0, q - (v.storage[r] || 0)), Math.max(0, (v.treasury || {})[r] || 0));
  if (n > 0) { v.treasury[r] -= n; v.storage[r] = (v.storage[r] || 0) + n; }
}
function _t1136Cands(v) {
  const view = _t1157View(v);
  const C = _exportCandidatesV2({ v: view, t1157Release: T1157_RELEASE_RESERVE }, v.npcs.length);
  return _t1136DebtFood(v) ? C.filter((c) => !(EXPORT_FOODR[c.res] || _t825FoodPer(v, c.res) > 0)) : C;
}
// 물 채우기 — items[i] = { res, kg, max, at(k) → { g, cr, spend, c } }(k 번째 낱개). 다음 낱개 가운데 점수가 가장 큰 것(같으면 앞 차례)을 하나 싣는다.
//   점수 'kg' = g ÷ kg(카드 규칙 — 1 kg 당 한계 이득) · 'cr' = −(내 값 ÷ 받을 값)(⑥ 받아 올 수 있는 값에 맞춘 가장 싼 몫 — 아래 계획 ㄴ).
//   멈춤: 그 품목의 다음 낱개가 kg 남은 자리 · 낱개 상한 · 예산(spend 합 ≤ budget)을 넘거나 g ≤ 0 이면 그 품목은 끝 · 받을 값 합이 target 에 닿으면 전체 끝.
function _t1136Fill(items, capKg, budget, rank, target) {
  const n = items.length, k = new Array(n).fill(0), done = new Array(n).fill(false), nx = new Array(n).fill(null);
  let kgLeft = capKg, left = budget == null ? Infinity : budget, spent = 0, cr = 0;
  const units = [], why = { max: 0, cap: 0, gain: 0, budget: 0, target: 0 };   // 품목이 끝난 까닭(계측 — 값 무변)
  for (;;) {
    if (target != null && cr >= target - 1e-12) { for (let i = 0; i < n; i++) if (!done[i]) why.target++; break; }
    let bi = -1, bv = 0;
    for (let i = 0; i < n; i++) {
      if (done[i]) continue;
      const it = items[i];
      if (k[i] >= it.max) { done[i] = true; why.max++; continue; }
      if (it.kg > kgLeft + 1e-9) { done[i] = true; why.cap++; continue; }
      let q = nx[i];
      if (!q || q.k !== k[i] + 1) { q = it.at(k[i] + 1); q.k = k[i] + 1; nx[i] = q; }
      if (!(q.g > 0)) { done[i] = true; why.gain++; continue; }
      if (q.spend > left + 1e-9) { done[i] = true; why.budget++; continue; }
      const pk = rank === 'cr' ? -(q.c / Math.max(1e-12, q.cr)) : q.g / it.kg;
      if (bi < 0 || pk > bv) { bi = i; bv = pk; }
    }
    if (bi < 0) break;
    const q = nx[bi];
    units.push({ i: bi, g: q.g, cr: q.cr, spend: q.spend, c: q.c });
    k[bi]++; kgLeft -= items[bi].kg; left -= q.spend; spent += q.spend; cr += q.cr;
  }
  return { k, units, kg: capKg - kgLeft, spent, cr, why };
}
// 가는 길 품목 — A 의 내보낼 몫 → B(받는 쪽 = 예약을 더한 재고)
function _t1136OutItems(ctx, av, bv, t0, tOut, risk) {
  const items = [];
  for (const cand of ctx.candA) {
    const r = cand.res, kg = _t1136Kg(r);
    if (!(kg > 0) || kg > ctx.capKg) continue;
    const max = Math.floor(Math.min(cand.surplus, _t1157Stock(av, r)) + 1e-9);
    if (max < 1) continue;
    const CA = _t1136Cv(ctx.cache, av, r, 'd'), CB = _t1136Cv(ctx.cache, bv, r, 's');   // 내 값 = 결정층 곡선 · B 장터에서 받을 값 = 정산 곡선(실제로 치르는 값 — 받아 올 짐을 사는 값과 같은 곡선이라 남는 값이 계획과 맞는다)
    const _phB = T1152_POOL ? _t825FoodPer(bv, r) : 0;   // ★[T1152 ① 측정 · 열량 시장] 열량 품목이면 먼저 닿을 짐의 열량 전부가 같은 곡선을 민다(그 밖 = 0 → 종전 줄)
    const sA = CA.P.sEff, sB = CB.P.sEff + (_phB > 0 ? _t1152RvCal(ctx.R, bv, t0 + tOut) / _phB : _t1136Rv(ctx.R, bv, r, t0 + tOut));
    const f = _t1136F(r, t0, t0 + tOut, _elevKmOf(bv)), fwd = ctx.fwd, tc = T1152_TC ? _t1152TcD(risk.mv, tOut, r) : risk.transportCostPerUnit, loss = risk.expectedLossRatio;   // ★[T1152 ②] 운반비 = 상인 하루 몫 × 다리 날 × kg ÷ 몸 짐
    items.push({ res: r, kg, max, at: (j) => {
      const c = _t1136I(CA, sA - j + 1) - _t1136I(CA, sA - j);            // 꺼낸 j 번째 낱개의 내 값(기회비용)
      const pTo = (_t1136I(CB, sB + j) - _t1136I(CB, sB + j - 1)) * fwd * f;   // 받는 j 번째 낱개의 그쪽 값 × 선도 할인 × 도착 신선도
      return { g: _legProfitPerUnit(c, pTo, tc, loss), cr: pTo * (1 - TAU) * (1 - loss), spend: 0, c: c * (1 + TAU) + tc };
    } });
  }
  return items;
}
// 받아 올 품목 — B 의 내보낼 몫(보낸 품목 · 원석 금지 · A 글럿 빼고) → A(받는 쪽 = 예약을 더한 재고) · B 값 곡선 = kind('d' 계획 · 's' 도착 실제)
function _t1136RetItems(cache, R, av, bv, sent, candB, capKg, t1, tBack, risk, fwd, kind) {
  const items = [];
  for (const cand of candB) {
    const r = cand.res;
    if (sent.has(r) || _oreBanned(r) || _returnGluttedV2(av, r)) continue;
    const kg = _t1136Kg(r);
    if (!(kg > 0) || kg > capKg) continue;
    const ro = R && R.out ? _t1136Rv(R.out, bv, r, t1) : 0;   // 먼저 닿을 캐러밴이 사 갈 몫(예약 ① 파는 쪽)
    const max = Math.floor(Math.min(cand.surplus - ro, _t1157Stock(bv, r) - ro) + 1e-9);
    if (max < 1) continue;
    const CB = _t1136Cv(cache, bv, r, kind), CA = _t1136Cv(cache, av, r, 'd');
    const _phA = T1152_POOL ? _t825FoodPer(av, r) : 0;   // ★[T1152 ① 측정 · 열량 시장] A 쪽 예약은 열량 합 · B 쪽 파는 몫(먼저 사 갈 짐)도 열량 합이 곡선을 민다(그 밖 = 종전 줄)
    const sB = CB.P.sEff - (_phA > 0 && R && R.out ? _t1152RvCal(R.out, bv, t1) / _phA : ro), sA = CA.P.sEff + (_phA > 0 ? _t1152RvCal(R, av, t1 + tBack) / _phA : _t1136Rv(R, av, r, t1 + tBack));
    const f = _t1136F(r, t1, t1 + tBack, _elevKmOf(av)), tc = T1152_TC ? _t1152TcD(risk.mv, tBack, r) : risk.transportCostPerUnit, loss = risk.expectedLossRatio;   // ★[T1152 ②]
    items.push({ res: r, kg, max, at: (j) => {
      const c = _t1136I(CB, sB - j + 1) - _t1136I(CB, sB - j);            // B 에서 사는 j 번째 낱개 값
      const pTo = (_t1136I(CA, sA + j) - _t1136I(CA, sA + j - 1)) * fwd * f;   // 집에 든 j 번째 낱개의 내 값 × 선도 할인 × 집 도착 신선도
      return { g: _legProfitPerUnit(c, pTo, tc, loss), cr: 0, spend: c * (1 + TAU), c };
    } });
  }
  return items;
}
// 한 다리 계획 — 가는 길 물 채우기 → 받아 올 짐 물 채우기(예산 = 받을 값) → 덜 싣기(⑥) · 이득 = 실은 낱개 이득 + 받아 올 낱개 이득 − 남는 값.
//   계획 ㄱ = 가는 길을 1 kg 당 한계 이득 순(카드 규칙). 받아 올 짐이 짐 자리 · B 잉여에 걸려 받을 값을 다 못 쓰면(남는 값 > 0)
//   계획 ㄴ(⑥ 덜 싣기의 다른 길) = 받아 올 수 있는 값(예산 없이 채운 받아 올 짐 값)까지만 "받을 값 대비 내 값"이 가장 싼 낱개부터 — 둘 중 이득이 큰 쪽(같으면 ㄱ).
//   (값이 큰 낱개 하나가 받아 올 값을 크게 넘으면 그 몫이 B 에 남는다 — 낱개 단위 손해 ⑤ · 계획 ㄴ 이 그 자리를 작은 낱개로 메운다.)
function _t1136Plan(world, ctx, a, bv, dist) {
  const av = a.v, risk = _legRiskV2(world, a, { v: bv }, dist);
  if (T1152_MARKET) risk.mv = ctx.mv;   // ★[T1152 ②] 상인 하루 몫(그 원정의 가장 값싼 생산자 — 관문과 같은 수)
  const tOut = _t1136Days(dist), tBack = tOut;   // 거리는 대칭(종전 왕복 = 가는 날 × 2 와 같은 가정)
  const outItems = _t1136OutItems(ctx, av, bv, ctx.t0, tOut, risk);
  if (!outItems.length) return null;
  let candB = ctx.candB.get(bv); if (!candB) { candB = _t1136Cands(bv); ctx.candB.set(bv, candB); }
  const retFor = (sent) => _t1136RetItems(ctx.cache, ctx.R, av, bv, sent, candB, ctx.capKg, ctx.t0 + tOut, tBack, risk, ctx.fwd, 's');
  const one = (O) => {
    if (!O.units.length) return null;
    const credit = O.cr;
    const sent = new Set(); O.k.forEach((n, i) => { if (n > 0) sent.add(outItems[i].res); });
    const retItems = retFor(sent);
    const RT = _t1136Fill(retItems, ctx.capKg, credit, 'kg', null);
    // ⑥ 덜 싣기 — 남을 값(예산 − 쓴 값)이 어느 품목 마지막 낱개의 받을 값 이상이면 그 낱개를 뺀다(받을 값 대비 내 값이 가장 비싼 것부터 · 같으면 뒤 차례)
    let leftover = credit - RT.spent;
    const kOut = O.k.slice(), last = outItems.map(() => []);
    O.units.forEach((u) => last[u.i].push(u));
    for (;;) {
      let bi = -1, br = -Infinity;
      for (let i = 0; i < outItems.length; i++) {
        if (!(kOut[i] > 0)) continue;
        const u = last[i][kOut[i] - 1];
        if (!(u.cr <= leftover + 1e-12)) continue;
        const ratio = u.c / Math.max(1e-12, u.cr);
        if (ratio >= br) { br = ratio; bi = i; }
      }
      if (bi < 0) break;
      leftover -= last[bi][kOut[bi] - 1].cr; kOut[bi]--;
    }
    let gain = 0, kg = 0, units = 0;
    const out = [];
    for (let i = 0; i < outItems.length; i++) {
      if (!(kOut[i] > 0)) continue;
      for (let j = 0; j < kOut[i]; j++) gain += last[i][j].g;
      out.push({ res: outItems[i].res, amt: kOut[i], lastCr: last[i][kOut[i] - 1].cr }); kg += kOut[i] * outItems[i].kg; units += kOut[i];
    }
    if (!out.length) return null;
    const ret = [];
    let kgRet = 0;
    for (const u of RT.units) gain += u.g;
    RT.k.forEach((n, i) => { if (n > 0) { ret.push({ res: retItems[i].res, amt: n }); kgRet += n * retItems[i].kg; } });
    leftover = Math.max(0, leftover);
    gain -= leftover;
    return { bv, dist, tOut, tBack, risk, out, ret, gain, kg, kgRet, units, credit: RT.spent + leftover, spent: RT.spent, leftover };   // credit = 덜 실은 뒤 받을 값
  };
  const OA = _t1136Fill(outItems, ctx.capKg, null, 'kg', null), PA = one(OA);
  if (PA) PA.outWhy = OA.why;   // 가는 길 물 채우기가 품목마다 멈춘 까닭(계측)
  if (!PA || !(PA.leftover > 1e-9)) { if (PA) PA.how = 'kg'; return PA; }
  const sMax = _t1136Fill(retFor(new Set()), ctx.capKg, Infinity, 'kg', null).spent;   // 받아 올 수 있는 값(예산 없이 — 짐 자리 · B 잉여만)
  const PB = sMax > 0 ? one(_t1136Fill(outItems, ctx.capKg, null, 'cr', sMax)) : null;
  if (PB && PB.gain > PA.gain) { PB.how = 'cr'; return PB; }
  PA.how = 'kg'; return PA;
}
// T1156: quote a production window through the SAME basket plan, including
// reachable destinations, their actual exportable stock, prices, losses and travel.
// This is a forecast, never a deposit, order, RNG draw or promise of credit.
const _t1156Quotes = new WeakMap();
function _t1156Specialty(v, world) {
  if (!world || !v.coord) return [];
  const cached = _t1156Quotes.get(v);
  if (cached && cached.day === world.day) return cached.rows;
  const days = v1.T1419_FOOD_NEED ? v1.t1419Days(v, null, 30, 'famine') : 30; // the famine block's existing food horizon · ★[T1419] 켬 = 기근 문 한 함수
  const base = v1.JOBS.miner.base;
  const ore = base * (v.land.ore || 0) * (1 - (v._metalGlut || 0));
  const forecasts = [
    ['miner', { obsidian: base * (v.land.obsidian || 0) * (1 - (v._obsGlut || 0)), jade: base * (v.land.jade || 0) * (1 - (v._jadeGlut || 0)), salt: ore * 0.05, clay: ore * 0.08 }],
    ['lumberjack', { wood: v1.JOBS.lumberjack.base * (v.land.wood || 0) }],
  ];
  const prices = computeShadowPrices(v), mv = lowestProducer(v, prices, world.day).mv;
  const rows = [];
  for (const [job, yields] of forecasts) {
    const storage = { ...v.storage }, candA = [];
    for (const r in yields) if (yields[r] > 0 && !_oreBanned(r)) {
      const q = yields[r] * days;
      storage[r] = (storage[r] || 0) + q; candA.push({ res: r, surplus: q });
    }
    if (!candA.length) continue;
    const av = { ...v, storage }, a = { v: av, prices };
    let best = 0;
    for (const bv of world.villages) {
      if (bv === v || bv._xz || !bv.npcs.length || !bv.coord || _destBlockedV2({v}, {v:bv}, world.day)) continue;
      const dist = v1.villageDist(v, bv);
      if (dist > (world.infoRange || 400)) continue;
      // Only purchasable food belongs in a famine job comparison.
      const candB = new Map([[bv, _t1136Cands(bv).filter(c => _t825FoodPer(v, c.res) > 0)]]);
      const ctx = {t0:world.day + days, fwd:FORWARD_PRICE_MARGIN_NEV, capKg:_t1136CapKg(), cache:new Map(), candB, R:_t1136Resv(world), candA, mv:Number.isFinite(mv)?mv:0};
      const plan = _t1136Plan(world, ctx, a, bv, dist);
      if (!plan || !(plan.gain > 0)) continue;
      let food = 0;
      for (const it of plan.ret) food += it.amt * _t825FoodPer(v, it.res);
      // Include production time AND the existing round trip; no instantaneous import.
      best = Math.max(best, food / (days + plan.tOut + plan.tBack));
    }
    if (best > 0) rows.push({ job, foodPerDay:best });
  }
  _t1156Quotes.set(v, {day:world.day, rows});
  return rows;
}
if (v1.T1156_SPECIALTY_JOB) v1.setT1156Quote(_t1156Specialty);
// 마을 하나의 하루 발주(바구니) — 종전 고리와 같은 문(여유 노동 · 가장 값싼 생산자 · 목적지 거름 · 정보 반경 · 기회비용 관문) · 다리는 목적지마다 계획해 이득 최대(같으면 앞 목적지)
function _t1136Village(world, a, evToData, nbList, spareCap, currentlyTrading, day, fwd, stepCache) {
  let launched = 0;
  const ctx = { t0: day, fwd, capKg1: _t1136CapKg(), capKg: _t1136CapKg(), cache: stepCache.cache, candB: stepCache.candB, R: stepCache.R, candA: null };
  while (launched + currentlyTrading < spareCap) {
    const lp = lowestProducer(a.v, a.prices, day);
    if (!lp.npc) break;
    ctx.mv = lp.mv;   // ★[T1152 ②] 운반비의 상인 하루 몫(끔 = 안 읽는다)
    ctx.candA = _t1136Cands(a.v);
    if (!ctx.candA.length) break;
    let best = null;
    for (const nb of nbList) {
      const b = evToData.get(nb);
      if (!b || a === b || b.v._xz) continue;   // 이웃 존 스텁 — 바구니는 제 존 안만(회부)
      if (_destBlockedV2(a, b, day)) continue;
      const dist = v1.villageDist(a.v, b.v);
      if (dist > (world.infoRange || 400)) continue;
      const esc = T1136_ESCORT_CARRY ? _escortOfV2(world, a, b, CARGO_PER_TRIP) : null;   // (회부 판) 호위도 진다 — 종전 만재 호위 식
      ctx.capKg = ctx.capKg1 * (1 + (esc || 0));
      const P = _t1136Plan(world, ctx, a, b.v, dist);
      if (P) { P.capKg = ctx.capKg; P.esc = esc; }
      if (P && (!best || P.gain > best.gain)) best = P;
    }
    if (!best) break;
    const tripDays = best.tOut + best.tBack;
    const slack = Math.max(0, Math.min(1, a.v._slack || 0));
    if (best.gain <= lp.mv * tripDays * (1 - 0.5 * slack)) break;   // 종전 기회비용 관문(왕복 날 · 여유) 그대로
    _t1136Launch(world, a, best, lp, day, ctx);
    launched++;
  }
}
function _t1136Launch(world, a, P, lp, day, ctx) {
  const av = a.v, bv = P.bv;
  lp.npc._tradingUntil = day + P.tOut + P.tBack;
  const basket = [], lots = [];
  let kg = 0, val = 0;
  for (const it of P.out) {
    const r = it.res, q = it.amt, kgU = _t1136Kg(r);
    _t1157Fund(av, r, q);
    if (_LOTH) _LOTH.capBegin(av, r);
    av.storage[r] -= q;
    if (v1.T1650_WOOD_VALUE) v1.t1665Out(av, r, q);   // ★[T1665 가] 켬 = 나간 나무(흐름의 나감 몫 · 끔 = 무동작)
    lots.push(_LOTH ? _LOTH.capEnd(av, r) : null);
    const pFrom = a.prices[r] || 0;
    a.sent += q * pFrom; val += q * pFrom;
    basket.push({ res: r, amt: q, pFrom, kg: q * kgU });
    kg += q * kgU;
    a.prices[r] = _priceNowV2(av, r);   // 꺼낸 뒤 내 값(정본 한 함수 — T726)
  }
  ctx.cache.delete(av); ctx.candB.delete(av);   // A 곳간이 바뀌었다 — A 곡선 · A 내보낼 몫을 다시 센다
  const capKg = P.capKg || ctx.capKg1;
  const escort = P.esc != null ? P.esc : _escortOfV2(world, a, { v: bv }, CARGO_PER_TRIP * kg / capKg);   // 호위 식의 낱개 = 만재(종전 100 낱개)에 맞춘 kg 비(회부) · (회부 판) 호위가 지면 계획 때 정한 그 수
  let first = basket[0]; for (const it of basket) if (it.kg > first.kg) first = it;   // 겉 칸(몸 이름 · 로그 · 화면) = 가장 무거운 품목
  world._caravanIdCounter = (world._caravanIdCounter || 0) + 1;
  const ret = P.ret.map((x) => ({ res: x.res, amt: x.amt }));
  const c = {
    id: world._caravanIdCounter, trader: lp.npc, from: av, to: bv,
    giveRes: first.res, giveAmt: first.amt, giveRes2: null, giveAmt2: 0, pFrom2_at_depart: 0,
    pFrom_at_depart: first.pFrom, pTo_at_depart: (_priceNowV2(bv, first.res) || 0) * ctx.fwd,
    returnRes: null, distance: P.dist, escort,
    departDay: day, arriveDay: day + P.tOut, returnArriveDay: day + P.tOut + P.tBack,
    state: 'outbound', travelDays: P.tOut,
    basket, kg, capKg,
    _t1136: { ret, tBack: P.tBack, gain: P.gain, val, kgRet: P.kgRet, credit: P.credit, spent: P.spent, leftover: P.leftover, how: P.how, fwd: ctx.fwd, ...(T1152_MARKET ? { mv: ctx.mv } : {}) },   // 계획(받아 올 짐 · 받을 값 · 쓸 값 · 남는 값 · 계획 ㄱ/ㄴ) — 예약 · 계측이 읽는다
    ...(T1625_KNOWN_WORLD ? _t1625Depart(world, av) : {}),   // ★[T1626] 켬 = 바구니 캐러밴도 떠난 마을이 아는 것 전부를 싣는다(T1625 가 빠뜨린 길 · 끔 = 칸 없음 = 종전 레코드)
  };
  world.caravans.push(c);
  if (_LOTH) basket.forEach((it, i) => { if (lots[i]) _LOTH.cargo(c, 'b:' + it.res, lots[i]); });
  _t1136RvAdd(ctx.R, bv, basket, c.arriveDay); _t1136RvAdd(ctx.R, av, ret, c.returnArriveDay); if (ctx.R.out) _t1136RvAdd(ctx.R.out, bv, ret, c.arriveDay);
  if (av.tradeStats) {
    av.tradeStats.caravansSent++;
    const eb = av.tradeStats.exportBy || (av.tradeStats.exportBy = {});
    for (const it of basket) { av.tradeStats.cargoSent += it.amt; eb[it.res] = (eb[it.res] || 0) + it.amt; }
  }
  if (world.onBasket) { try { world.onBasket('launch', { c, t: day, plan: P, mv: lp.mv }); } catch (e) {} }
  return c;
}
// 다음 사건 시각 — 가는 길이면 도착 · 귀로면 집 도착
function _t1136Next(c) { return c.state === 'outbound' ? c.arriveDay : (c.state === 'inbound' ? c.returnArriveDay : Infinity); }
// 사건 처리기 — tEnd 앞(inclusive 면 같거나 앞)의 바구니 사건을 시각 차례로(같은 시각 = id 차례) · 치른 사건 [{ c, kind, t }]
function basketFlush(world, tEnd, inclusive) {
  const out = [];
  if (!world || !world.caravans || !world.caravans.length) return out;
  for (;;) {
    let best = null, bt = Infinity;
    for (const c of world.caravans) {
      if (!c.basket || c._done) continue;
      if (!caravanBodyAllows(world, c, c.state)) continue;
      const t = typeof world.caravanBodyReady === 'function' ? tEnd : _t1136Next(c);
      if (typeof world.caravanBodyReady !== 'function' && !(inclusive ? t <= tEnd : t < tEnd)) continue;
      if (t < bt || (t === bt && c.id < best.id)) { bt = t; best = c; }
    }
    if (!best) break;
    const kind = best.state === 'outbound' ? _t1136Arrive(world, best, bt) : _t1136Home(world, best, bt);
    out.push({ c: best, kind, t: bt });
  }
  if (out.length) world.caravans = world.caravans.filter((c) => !c._done);
  return out;
}
// 귀로 겉 칸(로그 · 화면 — 종전 읽는 쪽이 보는 한 품목 · 짐은 `_retBasket`) — 바구니 세 자리(손절 · 도착 · 고립)가 이 한 함수로 쓴다
//   (종전 빈손 귀환 구간의 첫 문장이 test-events ⑲d 의 자르기 앵커다 — 바구니 줄이 그 글자를 먼저 가지면 앵커가 이 쪽으로 옮는다)
function _t1136FaceRet(c, res, amt) { c._returningRes = res; c._returningAmt = amt; }
// 도착(B · 시각 t) — 가는 길 약탈 → (종전 문) 바구니 합이 출발 값의 반도 안 되면 짐째 돌아온다 → 받아 올 짐을 먼저 셈(B 곳간 · 정산 곡선 · 예산 = 다 팔면 받을 값)
//   → 그 값을 치를 만큼만 판다(⑥ 외상 0 — 받을 게 모자라면 남는 낱개는 팔지 않고 집으로 · "B 가 쳐 주는 값 ÷ 내 값"이 큰 낱개부터 · 마지막 낱개의 넘침은 B 몫)
//   → 판 몫만 B 곳간에(정산 곡선 × 신선도 · 세금) → 받아 올 짐을 산다(예산 = 받은 값).
function _t1136Arrive(world, c, t) {
  const A = c.from, B = c.to, day = Math.floor(t);
  const gangO = world.banditMeet ? null : (world.banditGang ? world.banditGang(A, B) : null);
  const lossOut = world.banditMeet ? _raidTaken(c, 'outbound') : _raidOut(world, c, day, gangO);
  if (c._done) { if (world.onBasket) { try { world.onBasket('dead', { c, t, leg: 'outbound' }); } catch (e) {} } return 'dead'; }
  const tBack = (c._t1136 && c._t1136.tBack != null) ? c._t1136.tBack : _t1136Days(c.distance);
  const rowBase = { day: day + 1, t: +t.toFixed(4), from: A.name, to: B.name, distance: +(+c.distance || 0).toFixed(0), escort: c.escort, raided: lossOut > 0, travelDays: +(+c.travelDays || 0).toFixed(4) };
  // ① 다 팔면 받을 값(품목마다 — 아직 곳간에 안 넣었다) · 낱개 값표(정산 곡선 적분의 차 × 신선도)
  const L = c.basket.map((it) => {
    const q = it.amt * (1 - lossOut), f = _t1136F(it.res, c.departDay, t, _elevKmOf(B));
    const n = Math.floor(q + 1e-9), cum = [0];
    for (let j = 1; j <= n; j++) cum.push(_impactSellV2(_t1157View(B), it.res, j) * f);
    if (q - n > 1e-9) cum.push(_impactSellV2(_t1157View(B), it.res, q) * f);   // 약탈로 남은 끝 조각(낱개 밑)
    const pA = (_priceNowV2(A, it.res) || 0) * _t1136F(it.res, t, t + tBack, _elevKmOf(A));   // 집에 되가져가면 내 값(지금 값 × 귀로 신선도)
    return { it, q, n, cum, pA, sold: 0 };
  });
  let full = 0; for (const x of L) full += x.cum[x.cum.length - 1];
  //   종전 문(빈손 귀환) — 다 팔면 받을 값(B 가 실제로 치르는 값 · 세금 뒤)이 떠날 때 내 값의 반도 안 되면 짐째 돌아온다(다른 마을로 돌리기는 바구니에 안 한다 · 회부)
  let sunk = 0; for (const it of c.basket) sunk += it.amt * (it.pFrom || 0);
  if (full * (1 - TAU) < sunk * ARRIVE_BAIL_FRAC) {
    c._retBasket = c.basket.map((it) => ({ res: it.res, amt: it.amt * (1 - lossOut), slot: 'b:' + it.res, back: true }));
    _t1136FaceRet(c, c.giveRes, c.giveAmt * (1 - lossOut));
    c._abandoned = true; c.state = 'inbound'; c.returnArriveDay = t + tBack;
    world.tradeLog.push(Object.assign(rowBase, { sent: { res: c.giveRes, amt: +(c.giveAmt * (1 - lossOut)).toFixed(2), pAtFrom: +(+c.pFrom_at_depart || 0).toFixed(2), pAtTo: +(_priceNowV2(B, c.giveRes) || 0).toFixed(2) },
      basket: c.basket.map((it) => ({ res: it.res, amt: +(it.amt * (1 - lossOut)).toFixed(2) })), bought: null, retBasket: null, abandoned: true, note: '빈손 귀환(바구니)' }));
    if (world.onBasket) { try { world.onBasket('bail', { c, t, lossOut }); } catch (e) {} }
    return 'bail';
  }
  const cache = new Map(), R = _t1136Resv(world, c);
  const sent = new Set(c.basket.map((it) => it.res));
  const capKg = c.capKg || _t1136CapKg();
  const fwd = (c._t1136 && c._t1136.fwd != null) ? c._t1136.fwd : FORWARD_PRICE_MARGIN_NEV;   // 떠날 때 쓴 선도 할인(종전 0.95 — 두 리터럴은 test-valuechain ⑥ 이 같음을 지킨다)
  const _risk = _legRiskV2(world, { v: A }, { v: B }, c.distance);
  if (T1152_MARKET) _risk.mv = (c._t1136 && c._t1136.mv != null) ? c._t1136.mv : 0;   // ★[T1152 ②] 떠날 때 그 상인 하루 몫
  const items = _t1136RetItems(cache, R, A, B, sent, _t1136Cands(B), capKg, t, tBack, _risk, fwd, 's');
  const need = _t1136Fill(items, capKg, full * (1 - TAU), 'kg', null).spent;   // 받아 올 수 있는 값(다 판 값을 예산으로)
  // ② 치를 만큼만 판다 — 다 팔아도 모자라거나 같으면 다 판다
  if (need >= full * (1 - TAU) - 1e-9) for (const x of L) x.sold = x.cum.length - 1;
  else {
    let got = 0;
    while (got < need - 1e-12) {
      let bx = null, br = -Infinity;
      for (const x of L) {
        if (x.sold >= x.cum.length - 1) continue;
        const v = x.cum[x.sold + 1] - x.cum[x.sold], u = (x.sold + 1 <= x.n) ? 1 : (x.q - x.n);
        const r = v / Math.max(1e-12, x.pA * u);
        if (r > br) { br = r; bx = x; }
      }
      if (!bx) break;
      got += (bx.cum[bx.sold + 1] - bx.cum[bx.sold]) * (1 - TAU); bx.sold++;
    }
  }
  let gross = 0;
  const sold = [], back = [];
  for (const x of L) {
    const it = x.it, qs = x.sold <= x.n ? x.sold : x.q;   // 판 양(낱개 · 끝 조각까지 팔았으면 전량)
    if (qs > 0) {
      const g = x.cum[x.sold];
      if (it.res === 'ore' && v1.foldOreMix) v1.foldOreMix(B, B.storage.ore || 0, qs, v1.oreMixOf(A));
      if (v1.T1532_CAST_SOLD) v1.t1532Moved(A, B, it.res, qs);   // ★[T1532] 바구니 판 몫도 같은 문
      if (_LOTH) { if (qs < x.q - 1e-9 && _LOTH.unloadPart) _LOTH.unloadPart(c, 'b:' + it.res, B, it.res, qs); else _LOTH.unload(c, 'b:' + it.res, B, it.res, qs); }
      B.storage[it.res] = (B.storage[it.res] || 0) + qs;
      if (_LOTH) _LOTH.clearIn(B, it.res);
      gross += g; sold.push({ res: it.res, amt: qs, val: g });
    }
    if (x.q - qs > 1e-9) back.push({ res: it.res, amt: x.q - qs, slot: 'b:' + it.res, back: true });   // 안 판 짐 — 집으로(세금 0 · 수입 셈 0)
  }
  const taxTo = gross * TAU, credit = gross - taxTo;
  B.treasury._cash = (B.treasury._cash || 0) + taxTo;
  // ③ 받아 올 짐 — 그 순간 B 곳간 · 실제 정산 곡선으로(예산 = 받은 값 · 판 품목은 다시 안 산다)
  const F = sold.length ? _t1136Fill(items, capKg, credit, 'kg', null) : { k: items.map(() => 0) };
  const ret = [];
  let spent = 0, kgRet = 0;
  F.k.forEach((n, i) => {
    if (!(n > 0)) return;
    const r = items[i].res, C = _t1136Cv(cache, B, r, 's');
    const cost = _t1136I(C, C.P.sEff) - _t1136I(C, C.P.sEff - n);   // n 낱개 값(곡선 적분 — 낱개 값의 합과 같다)
    _t1157Fund(B, r, n);
    if (_LOTH) _LOTH.capBegin(B, r);
    B.storage[r] = (B.storage[r] || 0) - n;
    if (v1.T1650_WOOD_VALUE) v1.t1665Out(B, r, n);   // ★[T1665 가] 켬 = 나간 나무(흐름의 나감 몫 · 끔 = 무동작)
    if (v1.T1532_CAST_SOLD) v1.t1532Sold(B, r, n);   // ★[T1532] 바구니 받아 올 짐 — 판 마을(B)은 이때
    if (_LOTH) _LOTH.cargo(c, 'r:' + r, _LOTH.capEnd(B, r));
    B.treasury._cash = (B.treasury._cash || 0) + cost * TAU;
    spent += cost * (1 + TAU); kgRet += n * items[i].kg;
    ret.push({ res: r, amt: n, slot: 'r:' + r });
  });
  c._retBasket = ret.concat(back);
  _t1136FaceRet(c, ret.length ? ret[0].res : null, ret.length ? ret[0].amt : 0);
  c.state = 'inbound'; c.returnArriveDay = t + tBack;
  if (c._t1136) { c._t1136.kgRetAct = kgRet; c._t1136.leftAct = credit - spent; }
  world.tradeLog.push(Object.assign(rowBase, {
    sent: { res: c.giveRes, amt: +(c.giveAmt * (1 - lossOut)).toFixed(2), pAtFrom: +(+c.pFrom_at_depart || 0).toFixed(2), pAtTo: +(_priceNowV2(B, c.giveRes) || 0).toFixed(2) },
    bought: ret.length ? { res: ret[0].res, amt: +ret[0].amt.toFixed(2) } : null,
    basket: sold.map((x) => ({ res: x.res, amt: +x.amt.toFixed(2) })), retBasket: ret.map((x) => ({ res: x.res, amt: +x.amt.toFixed(2) })),
    back: back.length ? back.map((x) => ({ res: x.res, amt: +x.amt.toFixed(2) })) : undefined,
    kg: +(+c.kg || 0).toFixed(2), kgRet: +kgRet.toFixed(2) }));
  if (world.onBasket) { try { world.onBasket('arrive', { c, t, lossOut, gross, credit, spent, sold, ret, back, kgRet, full }); } catch (e) {} }
  return 'arrive';
}
// 집 도착(A · 시각 t) — 귀로 약탈 → 품목마다 집 곳간(종전 귀환 몸통 그대로 · 짐 레코드 칸 = 그 품목 칸)
function _t1136Home(world, c, t) {
  const A = c.from, day = Math.floor(t);
  const gangI = world.banditMeet ? null : (world.banditGang ? world.banditGang(A, c.to) : null);
  const lossIn = world.banditMeet ? _raidTaken(c, 'inbound') : _raidIn(world, c, day, gangI);
  if (c._done) { if (world.onBasket) { try { world.onBasket('dead', { c, t, leg: 'inbound' }); } catch (e) {} } return 'dead'; }
  for (const it of c._retBasket || []) { const rec = it.amt * (1 - lossIn); if (rec > 0) _homeDepositV2(c, it.res, rec, it.slot, !!it.back); }   // 안 판 짐(back) = 세금 · 수입 셈 0(종전 빈손 귀환과 같은 뜻)
  c._done = true;
  if (world.onBasket) { try { world.onBasket('home', { c, t, lossIn }); } catch (e) {} }
  return 'home';
}
// 몸이 막혀 되돌아선다(서버 고립 §5.5b) — 안 판 바구니가 짐째 집으로(가는 길에서만 · 시각 t 에 돌아서 `days` 뒤 집)
function basketBounce(world, c, t, days) {
  if (!c || !c.basket || c.state !== 'outbound') return false;
  c._retBasket = c.basket.map((it) => ({ res: it.res, amt: it.amt, slot: 'b:' + it.res }));
  _t1136FaceRet(c, c.giveRes, c.giveAmt);
  c._abandoned = true; c.state = 'inbound'; c.arriveDay = t; c.returnArriveDay = t + Math.max(0, +days || 0);   // 가는 길은 돌아선 그 시각에 끝났다(귀로 장부의 시작)
  if (world && world.onBasket) { try { world.onBasket('bounce', { c, t }); } catch (e) {} }
  return true;
}
// 목적지 거름 — 종전 첫째 화물 고리의 세 줄을 이름만 올렸다(값 · 차례 무변 · 바구니가 같은 함수를 부른다)
function _destBlockedV2(a, b, day) {
  // ★★[2026-08-03e 배치 12] 인구 0 마을은 발주 대상에서 뺀다(아래 종전 주석 그대로 — 수주 쪽 대칭)
  const _kd = _t1625Dest(a, b);   // ★[T1625] 켬 = 아는 사람 수(모르는 마을은 거른다) · 끔 = undefined = 종전 줄
  if (_kd !== undefined ? !(_kd && _t1625Pop(_kd) > 0) : b.v.npcs.length === 0) return true;
  if (b.v.isolated && day < b.v.isolatedUntilDay) return true;
  if ((a.v._grudgeBlock && a.v._grudgeBlock[b.v.name]) || (b.v._grudgeBlock && b.v._grudgeBlock[a.v.name])) return true;   // ★[원한 제재 훅] 상호 교역 기피(발주·수주 대칭) · 미설치 = 무해
  return false;
}

// ★★[T698 2026-10-11] 교역 몸통을 발생기 하나(`tickTradeV2Steps`)로 — 마을(a) 하나 사이에서 쉰다(같은 차례 · 같은 값).
//   `tickTradeV2` 는 종전 그대로 끝까지 돈다(헤드리스 자 · 랩 · `tickWorldV2` 무변). 서버 하루 마감만 `tickWorldV2Parts().tradeSteps()` 로 조각을 민다.
//   ⚠쉬는 사이 곳간·시세가 바뀌면 값이 갈린다 — 그 짝(마감 중 몸 결정 얼림 · 대기 큐)은 부르는 쪽(villages.js `T698_BOUNDARY_SLICE`) 몫이다.
function tickTradeV2(world, day) { const g = tickTradeV2Steps(world, day); while (!g.next().done); }
// ★[T1384 ②] 길 위의 먹을 것 — 바구니 예약 ①의 열(`_t1136RvAdd` · `_t1136Rv` — 받는 마을 → [품목, 양, 닿는 날])에 첫째 화물 캐러밴의 가는 길 먹을 것(첫째 · 둘째 화물)을 담는다.
//   마을 차례마다 `world.caravans` 에서 다시 센다(저장 칸 0 · 같은 마을 차례 안의 둘째 캐러밴은 같은 (품목, 목적지)를 못 가므로(`alreadySent`) 차례마다 세면 넉넉하다).
function _t1384Resv(world) {
  const R = new Map();
  for (const c of world.caravans || []) if (c.state === 'outbound' && !c._done && c.to) _t1136RvAdd(R, c.to, [{ res: c.giveRes, amt: c.giveAmt }, { res: c.giveRes2, amt: c.giveAmt2 }].filter((x) => x.res && _t825FoodPer(c.to, x.res) > 0), c.arriveDay);
  return R;
}
// 받는 값 비 — 그 다리보다 먼저 닿을 같은 품목을 더한 곳간의 값 ÷ 지금 곳간의 값(결정층 한 줄 · 곳간 칸만 바꾼 겉 · 길 위 0 이면 1)
function _t1384Disc(R, v, r, tBy) {
  const q = _t1136Rv(R, v, r, tBy);
  if (!(q > 0)) return 1;
  const p0 = _priceFromV2(_targetV2(v, r, _targetCtxV2(v)));
  const view = Object.assign({}, v, { storage: Object.assign({}, v.storage, { [r]: (v.storage[r] || 0) + q }) });
  const p1 = _priceFromV2(_targetV2(view, r, _targetCtxV2(view)));
  return p0 > 0 ? Math.min(1, p1 / p0) : 1;
}
function* tickTradeV2Steps(world, day) {
  // ★자정 일괄 폐지 — 매일 실행하되 마을별로 교역일을 분산((day+idx)%INTERVAL). 스파이크·시세 staleness↓.
  // 1) 가격표(캐시 — 이웃 시세 조회용)
  const data = world.villages.map((v, i) => ({
    v, i,
    prices: pricesFor(v, day),
    sent: 0,
  }));
  const byName = new Map(data.map(d => [d.v.name, d]));
  const evToData = new Map(data.map(d => [d.v, d]));   // ev → data 조회(top-20 순회용)
  // ★★[T525] 이웃 존 스텁 — 팔 켬 + 호스트가 `world.xzone` 을 꽂았을 때만(끔 = null · 아래 두 자리가 종전 그대로 돈다).
  const _XZ = _xzOn(world) ? world.xzone : null;
  const _xzData = _XZ ? _xzStubData(_XZ, day, evToData) : null;

  // 2) 마을마다 merchant 수만큼 caravan 출장 (최소 1, max merchant + 1).
  //    매 caravan마다 새 best 검색 (이미 출장한 자원·목적지 제외).
  //    출발 의사결정에 forward price 위험 마진 (도착 가격 5% 낮을 가정).
  const FORWARD_PRICE_MARGIN = 0.95; // 도착 시 가격 5% 낮을 거라 가정 (forward discount)
  let _t1136Step = null;   // ★[T1136] 이 교역 차례의 곡선 · 내보낼 몫 · 예약(켬일 때만 선다)
  let _t698n = 0;
  for (const a of data) {
    if (_t698n++) yield 'a';   // ★[T698] 쉼표 — 마을 하나 사이(첫 마을 앞은 안 쉰다 · `continue` 와 무관하게 사이마다 한 번)
    const _r84 = T1384_FOOD_ROUTE ? _t1384Resv(world) : null;   // ★[T1384 ②] 길 위의 먹을 것(끔 = null · 아래 받는 값 곱 무동작)
    // ★3일 게이트·동시8%·가치상한 전부 폐지 — 매일 검사, 조건 되면 연속 교역.
    //   실질 제한은 아래 spareCap(여유노동)뿐 — 마을 글럿도에서 창발(하드 %캡 아님).
    if (a.v.isolated && day < a.v.isolatedUntilDay) continue;
    // ★★[T329] 포위 봉쇄 훅(`_siegeBlock`)은 걷어냈다 — 상태도 금지도 없다. 대신 **같은 위협 T** 가
    //   아래 기대손실(`expectedLossRatio`)에 연속으로 들어간다(전쟁이 없으면 T 미설치 = 종전 비트).
    if (a.v.npcs.length < 2) continue;
    a.prices = t1217PricesOf(a.v) || computeShadowPrices(a.v);   // 매일 fresh 시세로 결정(출발-도착 불일치↓) · ★[T1217] 켬 = 그 시간의 표(어부와 같은 표)
    a.v._priceCache = a.prices; a.v._priceCacheDay = day;
    const N = a.v.npcs.length;
    const currentlyTrading = a.v.npcs.filter(n => n._tradingUntil && n._tradingUntil > day).length;
    a.v._tradingN = currentlyTrading;   // ★교역 인원 발행 → v1 여가 행복 항이 차감(원정 = 생산도 쉼도 못 함: 여가 기회비용의 실물화)
    // ★동시 교역 상한 = 여유노동(글럿된 생산능력). 하드 %캡 아님 — 마을 글럿도(_idleFrac)에서 창발.
    //   여유 많은 마을(잉여 폭발)은 많이, 빠듯한 마을(다 needed)은 적게 → 자연 자기제한 + 붕괴 방지.
    let spareCap = Math.max(1, Math.floor(N * (a.v._idleFrac || 0) * TRADE_SPARE_UTIL));
    // ★위기 교역 동원(실험 K): 식량 적자 마을은 유휴노동 밖 노동도 소폭 동원(묶인 자산→식량 자기-차익거래).
    //   기회비용 게이트(하단 line ~579)가 순이익성 검증 유지 → 살 식량 없으면(지역 흉작) 실발주 0.
    if (a.v.surplusEMA && a.v.surplusEMA.food < 0) {
      spareCap = Math.max(spareCap, Math.ceil(N * CRISIS_TRADE_PC));
    }
    // ★★★[T223 2026-09-13 · 계측 전용] `spareCap` 고정 문 — **세계는 이 문을 모른다.**
    //   T215 가 자인한 구멍을 가르는 자다. 위 `:611` 이 `N`(인구)의 **곱**이라
    //   "leg 이 줄어 인구가 줄었다" 와 "인구가 줄어 `spareCap` 이 줄어 leg 이 줄었다" 가 같은 표를 낸다.
    //   호스트(계측기)가 **끔 팔의 그 마을·그 날 궤적**을 주입해 되먹임 고리를 끊는다 — 지어낸 수 0.
    //   미설치(undefined)면 위 두 줄 그대로다(3시드 800일 여덟 수 비트 동일 — 보고/T223 §0-ⓑ).
    //   반환이 유한한 수(≥1)가 아니면 무시한다 — 계측기 결함이 세계를 흔들지 않게.
    if (world.spareCapFn) {
      const _sc = world.spareCapFn(a.v, day, spareCap);
      if (typeof _sc === 'number' && Number.isFinite(_sc) && _sc >= 1) spareCap = Math.floor(_sc);
    }
    // ★top-20 최근접 목적지만(마을 정적이라 캐시, 마을수 변할 때만 재계산). 먼 마을은 운반·약탈로 손해라 무해.
    //   ★BFS화(2026-07): 거리 = villageDist(호스트가 _distMatrix 주입 시 지형 최단거리, 아니면 유클리드) 기준 정렬
    //   + 절대 상한 = 행렬 최대 유한거리(≈존 최원격 쌍=대각선 상당)의 절반 — 존 반대편·강 대우회 원정을 후보에서 제외(스케일 프리).
    //   Infinity(연결 불가 쌍 — 섬)는 어떤 유한 상한에도 걸려 항상 제외. 전원 탈락 마을은 최근접 '유한' 1곳만 유지(교역 고아 방지).
    //   행렬 없으면 상한 없음 — 기존 유클리드 top-20 그대로(회귀 무영향). 캐시 무효화는 마을수 변화 + setDistMatrix(_near20=null).
    if (!a.v._near20 || a.v._near20N !== world.villages.length) {
      const sorted = world.villages.filter(x => x !== a.v).sort((p, q) => v1.villageDist(a.v, p) - v1.villageDist(a.v, q));
      const cap = world._distMatrix ? (world._distMatrixMax != null ? world._distMatrixMax : Infinity) * 0.5 : Infinity;
      let near = cap === Infinity ? sorted : sorted.filter(x => v1.villageDist(a.v, x) <= cap);
      if (!near.length && sorted.length && isFinite(v1.villageDist(a.v, sorted[0]))) near = [sorted[0]];
      a.v._near20 = near.slice(0, 20);
      a.v._near20N = world.villages.length;
    }
    // ★★[T525] 후보 = **두 존을 합쳐 다시 가른 top-20**(같은 존이었다면 — 스텁은 20 안에서 제 존 마을과 **다툰다** · 얹지 않는다).
    //   스텁 거리 = 호스트가 잰 걸음(존 경계 너머) · 제 존 쪽은 `_near20` 이 이미 잰 그 거리. 끔이면 `_near20` 그 배열 그대로.
    let _nbList = a.v._near20;
    if (_xzData && _xzData.length) {
      const _m = [];
      for (const d of _xzData) { const dd = _xzDist(world, a.v, d.v); if (isFinite(dd)) _m.push([dd, d.v]); }
      if (_m.length) {
        for (const x of a.v._near20) _m.push([v1.villageDist(a.v, x), x]);
        _m.sort((p, q) => p[0] - q[0]);
        _nbList = _m.slice(0, 20).map((x) => x[1]);
      }
    }
    if (_t1136On(world)) {   // ★[T1136] 바구니 — 아래 첫째 화물 고리 대신(끔 = 이 갈래가 안 선다 = 종전 바이트)
      if (!_t1136Step) _t1136Step = { cache: new Map(), candB: new Map(), R: _t1136Resv(world, null) };
      _t1136Village(world, a, evToData, _nbList, spareCap, currentlyTrading, day, FORWARD_PRICE_MARGIN, _t1136Step);
      continue;
    }
    const alreadySent = new Set();   // 이 cycle 중복 (자원,목적지) 방지
    const _t1625Pb = (T1625_KNOWN_WORLD && _t1625Ready(world)) ? _t1625PbOf(world, a.v) : null;   // ★[T1625] 켬 = 받는 마을 값표 = a 가 아는 값표(끔 = null = 종전 `b.prices`)
    let caravansLaunched = 0;
    const _m94 = T1794_RETURN_VALUE && !T1794_NO_MEMO ? { m: new Map(), A: null, chg: [] } : null;   // ★[T1794] 이 마을 고리의 날 안 메모(갈 곳마다 받아 올 짐 훑기 · 떠나면 내보낸 재화만 다시 잼 · 끔 = 안 만듦)

    while (caravansLaunched + currentlyTrading < spareCap) {   // 여유노동까지만. 그 안에서 잉여·기회비용이 추가 제약.
      const lp = lowestProducer(a.v, a.prices, day);   // 현재 가장 값싼 생산자 NPC(이미 교역중인 사람 제외)
      if (!lp.npc) break;   // 보낼 생산자가 없으면 중단
      const CAPITAL = EXPORT_CAPITAL, WEAPONR = EXPORT_WEAPONR;   // ★[T1136] 아래 T530 무기 · 도구 다리가 읽는 두 표(값 무변)
      const candidates = _exportCandidatesV2(a, N);   // ★[T1136] 후보 고르기를 이름만 올렸다(위 함수 · 값 · 차례 무변)
      if (!candidates.length) break;

      // 최고 이익 (자원, 목적지) 검색 — 이미 출장한 조합 제외
      const _crisisA = !!(a.v.surplusEMA && a.v.surplusEMA.food < 0);   // ★식량 pull 게이트(K L488과 동일 신호)
      const _fsMemo = new Map();   // ★P2: 목적지 식량 잉여 여부(4류 중 1이라도 출발게이트 통과) 메모
      const _destHasFood = (bd) => { if (_fsMemo.has(bd)) return _fsMemo.get(bd); const _fk = _t1625Pb ? _t1625Desc(world, a.v, bd.v) : undefined; if (_fk === null) { _fsMemo.set(bd, false); return false; } const bn = _fk ? _t1625Pop(_fk) : bd.v.npcs.length; let ok = false; for (const fr in FOOD_CLASSES) { const bs = _fk ? _t1625V(_fk, 'storage', fr) : (bd.v.storage[fr] || 0); const bt = Math.max((SUBSISTENCE_PER_NPC[fr] || 0) * bn * _t1419Sub(bd.v, fr, 'depart'), bn * 0.3); if (bs > bt) { ok = true; break; } } _fsMemo.set(bd, ok); return ok; };   // ★[T1625] 켬 = 아는 곳간 · 사람
      let best = null, bestF = null, bestArms = null;   // ★[T530] 무기·갑옷·도구 중 이익 최대 다리(끔이면 안 채운다)
      let bestO = null;   // ★[T1347 ⓐ ①] 발주 품목을 파는 목적지 중 이익 최대 다리(끔이면 안 채운다)
      for (const cand of candidates) {
        for (const nb of _nbList) {   // ★모든 마을 → top-20 근처만 (★[T525] 켬이면 두 존을 합쳐 다시 가른 top-20)
          const b = evToData.get(nb);
          if (!b || a === b) continue;
          // ★★[2026-08-03e 배치 12 — 실클라 E2E 가 잡은 결함] **아무도 안 사는 터는 교역 상대가 아니다.**
          //   플레이어가 세운 마을은 인구 0 으로 태어난다. 그 마을이 목적지 후보에 남아 있으면
          //   캐러밴이 찾아가 **없는 물건을 사 온다** — 실측: 곳간 식량 환산이 **−69.3** 까지 내려갔고,
          //   그래서 아무리 식량을 부어도 회복 문턱을 영영 못 넘었다(사람이 안 왔다).
          //   ⇒ 인구 0 마을은 발주 대상에서 뺀다. 발주 **주체**는 이미 `npcs.length < 2` 로 막혀 있었는데
          //     **수주 쪽에만 그 조건이 없었다** — 대칭이 빠져 있던 것이다.
          //   ⚠NPC 세계 영향 0: 소멸 0 이라 인구 0 마을이 애초에 없다(3시드 800일 비트 동일로 실측).
          if (_destBlockedV2(a, b, day)) continue;   // ★[T1136] 인구 0 · 고립 · ★[원한 제재 훅] 세 줄을 이름만 올렸다(값 · 차례 무변 — 바구니가 같은 함수를 부른다)
          const key = `${cand.res}->${b.v.name}`;
          if (alreadySent.has(key)) continue;
          const dist = (_xzData && b.v._xz) ? _xzDist(world, a.v, b.v) : v1.villageDist(a.v, b.v);   // ★[T525] 스텁은 호스트가 잰 걸음
          const infoR = world.infoRange || 400;
          if (dist > infoR) continue;
          const pFrom = a.prices[cand.res];
          let pTo = (_t1625Pb ? _t1625Pb(b) : b.prices)[cand.res] * FORWARD_PRICE_MARGIN; // 위험 마진 · ★[T1625] 켬 = 아는 값
          if (_r84) pTo *= _t1384Disc(_r84, b.v, cand.res, day + travelDaysForDistance(dist));   // ★[T1384 ②] 먼저 닿을 길 위의 먹을 것을 센 받는 값(끔 = 무동작)
          const N_units = Math.min(cand.surplus, CARGO_PER_TRIP);
          const { transportCostPerUnit: _tc1136, expectedLossRatio } = _legRiskV2(world, a, b, dist);   // ★[T1136] 운반비 · 기대 손실(아래 함수 — 이름만 올렸다 · 값 · 차례 무변)
          const transportCostPerUnit = T1152_TC ? _t1152Tc(lp.mv, dist, cand.res) : _tc1136;   // ★[T1152 ②] 켬 = 상인 하루 몫 × 다리 날 × 낱개 kg ÷ 몸 짐(끔 = 종전 수 그대로)
          // ★출발 EV는 의도적으로 flat×수량 유지(정산은 적분 — 1b 참조). 2026-07-12 정합 시도 A/B로 기각:
          //   EV를 적분으로 정합하면 체계적 과소 발진(교역 s7 −37%·s101 −60%, s8 pop657→7 붕괴 실측).
          //   원인 — EV는 출발 leg만 계산하고 귀환 leg 차익(도착지 저가 매입)은 미계상인데, flat의 낙관
          //   편향이 그 미계상 가치의 대리물이었음. 편향만 제거하면 순이익 원정이 게이트에서 탈락.
          //   진짜 정합은 '귀환 leg 기대가치 모델링'과 세트(후속 설계 후보) — 그 전까지 기대는 근사, 정산은 진실.
          //   ★[T233] 세 줄을 `_legProfitPerUnit` 으로 **이름만 올렸다** — 곱·뺄셈 순서 그대로라 비트 동일.
          //     첫째와 둘째가 **같은 함수**를 부르게 하려면 식이 이름을 가져야 한다(사본 금지 · T200 문법).
          const _pTo31 = (T1831_OUT_IMPACT && T1794_RETURN_VALUE) ? pTo * _t1831OutF(b.v, cand.res, N_units * (1 - expectedLossRatio)) : pTo;   // ★[T1831] 켬 = 받는 곳간에 닿는 양을 더할 때의 적분 ÷ 그 자리 값(끔 = pTo 그대로)
          const profitPerUnit = _legProfitPerUnit(pFrom, T784_CARGO_AGE ? _pTo31 * _t784F(cand.res, travelDaysForDistance(dist), day, _elevKmOf(b.v)) : _pTo31, transportCostPerUnit, expectedLossRatio);   // ★[T784] 켬 = 도착 날 신선도 곱
          const _ret94 = T1794_RETURN_VALUE ? _t1794RetValue(world, a, b, N, cand.res, N_units, expectedLossRatio, transportCostPerUnit, lp.mv, dist, _crisisA, day, _m94) : 0;   // ★[T1794] 켬 = 받아 올 짐의 값 차(끔 = 0)
          const totalProfit = profitPerUnit * N_units + _ret94;   // ★[T1794] 원정 값 — 이익 문 · 갈 곳 고르기 · 기회비용 문이 같이 읽는다(끔 = 종전 값)
          if (T1794_RETURN_VALUE && world.onT1794) { try { world.onT1794(day, a, b, cand.res, profitPerUnit * N_units, _ret94, totalProfit, N, N_units, expectedLossRatio, transportCostPerUnit, lp.mv, dist, _crisisA); } catch (e) { /* 계측 */ } }   // ★[T1794] 읽기만 하는 훅(하네스 · 주입 없으면 안 탐)
          if (totalProfit <= 0) continue;
          if (!best || totalProfit > best.profit) {
            best = {
              profit: totalProfit, profitPerUnit,
              cand, b, dist, N_units, pFrom, pTo,
              transportCostPerUnit,
              expectedLossRatio,                 // ★[T233] 둘째 관문이 **같은 손실률**을 쓰게 옮긴다(속성 추가만 · 산술 무관)
              key,
            };
          }
          if (T530_TRADE_ARMS && (WEAPONR[cand.res] || (CAPITAL[cand.res] && cand.res !== 'clothes')) && (!bestArms || totalProfit > bestArms.profit)) {
            bestArms = { profit: totalProfit, profitPerUnit, cand, b, dist, N_units, pFrom, pTo, transportCostPerUnit, expectedLossRatio, key };
          }
          // ★식량 pull(P2): 식량 잉여 목적지 중 최고 이익 병행 추적(위기 마을 한정)
          if (_crisisA && _destHasFood(b) && (!bestF || totalProfit > bestF.profit)) {
            bestF = { profit: totalProfit, profitPerUnit, cand, b, dist, N_units, pFrom, pTo, transportCostPerUnit, expectedLossRatio, key };
          }
          // ★[T1347 ⓐ ①] 받아 올 짐 다리 — 굶지 않는 발주 마을: 발주 품목을 파는 목적지 중 이익 최대 다리 병행 추적(P2 문법 · 끔 = 무동작)
          if (T1347_FETCH && !_crisisA && (!bestO || totalProfit > bestO.profit) && _t1347Buys(a.v, b.v, cand.res, day)) {
            bestO = { profit: totalProfit, profitPerUnit, cand, b, dist, N_units, pFrom, pTo, transportCostPerUnit, expectedLossRatio, key };
          }
        }
      }
      if (!best) break;
      if (bestArms) best = bestArms;   // ★[T530] 잉여 무기·도구가 이익이 나면 그 다리가 첫째 화물(식량 끌기·기회비용 관문은 아래 그대로)
      // ★식량 pull(P2): 위기 마을은 이익 관용범위 내에서 '식량 잉여 목적지' 우선 — 175 전역가중(랭킹 곱)과 달리 크기 비왜곡, 게이트는 실이익.
      if (_crisisA && bestF && bestF !== best && bestF.profit >= best.profit * FOOD_PULL_TOL) best = bestF;
      // ★[T1347 ⓐ ①] 굶지 않는 발주 마을은 이익 관용범위(P2 와 같은 수) 안에서 발주 품목을 파는 다리(굶는 마을은 위 P2 — bestO 를 안 채운다 · 끔 = 무동작)
      if (T1347_FETCH && bestO && bestO !== best && bestO.profit >= best.profit * FOOD_PULL_TOL) { if (world.onT1347) { try { world.onT1347('leg', day, a.v, best, bestO); } catch (e) { /* 계측 */ } } best = bestO; }
      // ★남는 시간 판정: 원정 이익 > 유효원정일수 × 기회비용일 때만. 아니면 생산이 나으니 중단.
      //   ★유효일수 = 왕복일수 × (1 − 0.5×slack): 마을에 그날 여유(유휴 노동)가 많으면 기회비용↓ → 여유 있는 날 더 감(사용자 요청).
      //   slack은 공간층(lifeLoop)이 낮 유휴 비율로 채움. 빨리감기(텔레포트)엔 유휴 없어 slack=0 → 기존과 동일(회귀 무영향).
      const tripDays = travelDaysForDistance(best.dist) * 2;
      const slack = Math.max(0, Math.min(1, a.v._slack || 0));
      // 동시성은 spareCap(여유노동)이 제한. 여기선 이 원정 1건의 순이익성만 확인(잉여+차익 > 최저생산자 기회비용).
      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;
      alreadySent.add(best.key);
      caravansLaunched++;
      lp.npc._tradingUntil = day + tripDays;   // ★이 저가치·저숙련 NPC가 교역 나감 → 귀환(day+왕복)까지 생산 안 함

      // 출발 — a.v.storage[cand.res] 차감 즉시
      const { cand, b, dist, N_units, pFrom, pTo } = best;
      const _bPrices = _t1625Pb ? _t1625Pb(b) : b.prices, _bK = _t1625Pb ? _t1625Desc(world, a.v, b.v) : undefined;   // ★[T1625] 켬 = 둘째 화물 · 되사 올 짐도 아는 값표 · 아는 곳간 · 사람(끔 = 종전 그 표 · undefined)
      if (_LOTH) _LOTH.capBegin(a.v, cand.res);   // ★[T732] 뗀 레코드를 짐에(끄면 무동작)
      a.v.storage[cand.res] -= N_units; if (v1.T1545_JOB_SCALE) v1.t1637Note(a.v, 'S', cand.res, N_units);   // ★[T1637] 켬 = 팔려 나간 양(값은 닿을 때 · 끔 = 무동작)
      if (v1.T1650_WOOD_VALUE) v1.t1665Out(a.v, cand.res, N_units);   // ★[T1665 가] 켬 = 나간 나무(흐름의 나감 몫 · 끔 = 무동작)
      const _lotG = _LOTH ? _LOTH.capEnd(a.v, cand.res) : null;
      a.sent += N_units * pFrom;
      // ★가치 변동(자기제한): 수출로 재고↓ → 현지 가격↑ → 다음 원정 이익↓ → 차익거래가 균형까지만.
      //   ★★[T726] 켬 — 결정층과 같은 값(목표 함수 하나 · 웃돈 상한 · 원석 상한). 끔 = 종전 축약식(보유 수요 `N × max(0.5, util × 1.2)`).
      if (T726_ONE_TARGET) a.prices[cand.res] = _priceNowV2(a.v, cand.res);
      else { const r = cand.res, base = BASE_VALUE_V2[r] || 1, elast = ELASTICITY[r] || 1,
          subs = (SUBSISTENCE_PER_NPC[r] || 0) * N, buf = N * Math.max(0.5*_orePart(r), ((T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1)) * 1.2),
          tg = Math.max(_t1725Subs(a.v, r, subs), buf), st = Math.max(0.1, (T859_FOOD_HUNGER || v1.T1243_FARM_ON) ? _t859Stock(a.v, r) : (a.v.storage[r] || 0));   // ★[T859]
        a.prices[r] = base * Math.max(PRICE_ADJ_MIN, Math.min(PRICE_ADJ_MAX, Math.pow(tg / st, elast))); }
      if (!T726_ONE_TARGET && _t1152Own(a.v, cand.res)) a.prices[cand.res] = _priceNowV2(a.v, cand.res);   // ★[T1152 ①] 그 곡선이 선 품목은 출발 직후 값도 결정층 한 함수(종전 축약식은 목표 30날 · 탄력을 글자로 가진다 · 끔 = 무동작)

      // ★★★[T206 2026-09-12 · 이 파일의 접점 ①/② 중 ①] **남는 용량에 둘째 후보.**
      //   §0-ⓐ 실측(시드 1020 · 8,152 leg): 적재율 중앙 92%(바닥 마을 82.8%) · 만재는 46.6% 뿐이고
      //   **빈자리가 있는데 둘째 후보도 있던 leg 가 48.8%**(3,979건 · 더 실을 수 있던 양 124,134 단위).
      //   T173(귀환 화물 하나)·T200(출발 화물 하나 · 품목 간 대체 · 족보 161)이 만난 그 벽이 이 한 줄이다.
      //   ⚠**용량·후보 규칙 무변**: 용량은 `CARGO_PER_TRIP` 그대로, 순서는 위 `candidates` 정렬 그대로,
      //     **셋째 이상은 안 싣는다**. 값·차감·정산은 품목마다 있는 문법을 그대로 한 번 더 쓴다.
      //   ⚠주입이 없으면(`world.cargoTwo` 미설정) 이 블록은 통째로 건너뛴다 = **비트 동일**.
      let _res2 = null, _n2 = 0, _p2 = 0, _pp2 = 0, _gateBlocked = 0;
      let _bRes = null, _bN = 0, _bP = 0, _bPP = 0, _bTot = -Infinity;   // ★[T239] 수익이 최대였을 후보(계측 + 손잡이)
      if (cargoTwoOn(world)) {        // ★[T299 · 재민 09-19] 기본 **끔** — 켜는 것은 `L_CARGO_TWO=1` 하나(주입이 가장 세다)
        const _room = CARGO_PER_TRIP - N_units;
        if (_room >= 1) {
          //   ★[T239] 후보를 **끝까지 훑는다** — 훑기는 읽기뿐이라 세계를 안 바꾼다.
          //     `cargoTwoBest` 가 꺼져 있으면 **고르는 값은 종전 그대로**(선언 순서 첫 개)이므로 비트 동일이고,
          //     그러면서 "수익이 최대였을 후보"(`_bRes`)를 같이 들고 나와 계측기가 **갈림을 잴 수 있다**
          //     (T239 §ⓐ — 팔을 켜지 않고도 갈리는 leg 을 세려면 두 값이 같은 판에 있어야 한다).
          const _c2gate = cargoTwoGateOn(world);   // ★[T299] 한 leg 에 한 번만 읽는다(루프 안에서 읽지 않는다 · 값은 같다)
          let _picked = false;
          for (const c2 of candidates) {
            if (c2.res === cand.res) continue;
            const _q = Math.min(c2.surplus, _room, a.v.storage[c2.res] || 0);
            if (!(_q >= 1)) continue;
            //   ★★★[T233] **관문 문** — 첫째가 지나는 그 관문(`_legProfitPerUnit`)을 둘째도 지나게 한다.
            //     목적지·거리·운반비·손실률은 **첫째가 정한 그대로**(같은 수레다) — 새 수 0 · 사본 0.
            //     왜: T231 §ⓐ — 첫째는 `totalProfit<=0` 관문을 지나는데 둘째는 관문이 **아예 없어서**
            //     `TRADABLE` 선언 순서상 첫 품목을 적자로도 싣는다(단위의 62~74%가 단위당 적자).
            const _pu2 = _legProfitPerUnit(a.prices[c2.res] || 0, T784_CARGO_AGE ? ((_bPrices && _bPrices[c2.res]) || 0) * _t784F(c2.res, travelDaysForDistance(best.dist), day, _elevKmOf(best.b.v)) : ((_bPrices && _bPrices[c2.res]) || 0),   // ★[T784]
                                           best.transportCostPerUnit, best.expectedLossRatio);
            if (_c2gate && !(_pu2 * _q > 0)) { if (!_picked) _gateBlocked++; continue; }   // ★걸리면 **다음 후보**로 · ★[T299] 기본 끔
            if (!_picked) {                           // ★선언 순서상 첫 개 — T206~T233 이 싣던 그것
              _res2 = c2.res; _n2 = _q; _p2 = a.prices[c2.res] || 0; _pp2 = _pu2; _picked = true;
            }
            const _tot = _pu2 * _q;                   // ★[T239] 첫째와 같은 자 — `_legProfitPerUnit × 수량`
            if (_tot > _bTot) { _bTot = _tot; _bRes = c2.res; _bN = _q; _bP = a.prices[c2.res] || 0; _bPP = _pu2; }
            //   ⚠**여기서 멈추지 않는다.** 멈추면 `_bTot` 이 첫 개만 보게 되어 갈림이 늘 0 으로 나온다
            //     (첫 판이 그렇게 0 을 냈다). 훑기는 읽기뿐이라 고르는 값이 안 바뀌므로 비트는 그대로다 —
            //     `_res2`·`_n2`·`_p2`·`_pp2`·`_gateBlocked` 는 전부 `_picked` 로 잠겨 한 번만 쓰인다.
          }
          //   ★★★[T239] **수익 최대 문** — 첫째는 목적지 20곳 × `best.profit` 최대로 고르는데
          //     둘째는 선언 순서였다(T231 §ⓐ 의 마지막 비대칭). 같은 자로 고르게 한다 — 새 수 0.
          //     셋째는 여전히 0(고르는 건 하나뿐이다).
          if (world.cargoTwoBest && _bRes) { _res2 = _bRes; _n2 = _bN; _p2 = _bP; _pp2 = _bPP; }
        }
      } else if (T1344_MIX_LOAD) {   // ★[T1344] 섞어 싣기 — 둘째 화물 자리(T206 · 그 차감 · 정산 · 귀환 갈래 그대로)에 **남는 무게**로 하나(`_t1344MixPick` · 끔 = 이 갈래가 안 선다 = 종전 바이트)
        const _mx = _t1344MixPick(world, a, best, candidates, lp, day, FORWARD_PRICE_MARGIN);
        if (_mx) { _res2 = _mx.res; _n2 = _mx.q; _p2 = _mx.pFrom; _pp2 = _mx.pu; }
      }
      let _lotG2 = null;   // ★[T732]
      if (_res2 && _n2 >= 1) {
        if (_LOTH) _LOTH.capBegin(a.v, _res2);
        a.v.storage[_res2] -= _n2; if (v1.T1545_JOB_SCALE) v1.t1637Note(a.v, 'S', _res2, _n2);   // ★[T1637]                    // 출발 즉시 차감(첫 품목과 같은 자리·같은 문법)
        if (v1.T1650_WOOD_VALUE) v1.t1665Out(a.v, _res2, _n2);   // ★[T1665 가] 켬 = 나간 나무(흐름의 나감 몫 · 끔 = 무동작)
        if (_LOTH) _lotG2 = _LOTH.capEnd(a.v, _res2);
        a.sent += _n2 * _p2;
        if (T726_ONE_TARGET) a.prices[_res2] = _priceNowV2(a.v, _res2);   // ★[T726] 켬 — 첫 품목과 같은 값 문
        else { const r = _res2, base = BASE_VALUE_V2[r] || 1, elast = ELASTICITY[r] || 1,
            subs = (SUBSISTENCE_PER_NPC[r] || 0) * N, buf = N * Math.max(0.5*_orePart(r), ((T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1)) * 1.2),
            tg = Math.max(_t1725Subs(a.v, r, subs), buf), st = Math.max(0.1, (T859_FOOD_HUNGER || v1.T1243_FARM_ON) ? _t859Stock(a.v, r) : (a.v.storage[r] || 0));   // ★[T859]
          a.prices[r] = base * Math.max(PRICE_ADJ_MIN, Math.min(PRICE_ADJ_MAX, Math.pow(tg / st, elast))); }
        if (!T726_ONE_TARGET && _t1152Own(a.v, _res2)) a.prices[_res2] = _priceNowV2(a.v, _res2);   // ★[T1152 ①] 첫 품목과 같은 문(끔 = 무동작)
      }

      // 가져갈 자원 결정
      // ※[2026-08-01 기근 반출 게이트 — 시도했다가 **철회**] "기근 마을의 식량은 반출 화물로 못 사간다"를
      //   넣어봤다(농촌22 궤적: 이웃들이 모피 단가 1,170 을 싣고 와 굶는 마을의 마지막 보리를 실어 갔다).
      //   경제학적으로는 옳아 보였지만 3시드 × 800일 A/B 실측이 기각했다:
      //     게이트ON  소멸 11/10/12 · 인구 1051/242/525   (시드7 에선 세계 전체가 목 졸림)
      //     게이트OFF 소멸  6/14/15 · 인구 1023/556/510
      //   체계적 이득 없음 — 좀비 마을(2~7명 왕복)은 칼날 평형이라 어떤 개입이든 시드 분산에 묻힌다.
      //   진짜 원인은 교역이 아니라 **시딩**이다: 죽는 마을들은 돌·나무 바닥(0.25/0.45) 땅에 심겨
      //   태어날 때부터 식량환산이 기근선 아래다(371 < 22명×30). 처방은 상류(배치·초기 부존)에 있고
      //   그건 설계 판단이라 회부(회부_마을소멸_시딩.md). 여기는 원래대로 둔다.
      const bestReturnRes = _departRetResV2(a, b, N, cand.res, _crisisA, undefined, _t1625Pb ? { K: _bK, P: _bPrices } : undefined);   // ★[T1791] 아래 함수로 이름만 올렸다(값 · 차례 무변 — 원정 값 계측 팔이 같은 함수를 부른다)   // ★[T1625 · T2052 합침] 켬 = 파는 마을 쪽 문 · 값을 아는 곳간 · 사람 · 값표로(`_k` · 끔 = undefined = 종전 글자)

      // 호위 — 화물량 비례. merchant 본인은 caravan에 동행 가정 (시뮬은 마을 평균)
      //   ★도적 위험 학습(§도적): 호스트가 관측 피해로 채우는 v._banditRisk(EMA, huntRisk 동형 0~0.6) → 호위 요청 가중
      //   → 전사 수요·1인1무기 게이트로 무기 수요 연쇄. 미설치면 ×1(기존과 동일).
      const escort = _escortOfV2(world, a, b, N_units);   // ★[T1136] 호위 수(위 함수 — 이름만 올렸다 · 값 · 차례 무변)
      const travelDays = travelDaysForDistance(dist);

      world._caravanIdCounter = (world._caravanIdCounter || 0) + 1;
      world.caravans.push({
        id: world._caravanIdCounter,  // 재routing 추적용 (zone 시각화 매핑)
        trader: lp.npc,               // ★교역 나간 NPC — 도적에게 죽으면 마을서 제거
        from: a.v, to: b.v,
        giveRes: cand.res, giveAmt: N_units,
        giveRes2: _res2 || null, giveAmt2: _n2 || 0, pFrom2_at_depart: _p2 || 0,   // ★[T206] 둘째 화물(미주입이면 null/0)
        pFrom_at_depart: pFrom, pTo_at_depart: pTo,
        returnRes: bestReturnRes,
        distance: dist, escort,
        departDay: day,
        arriveDay: day + travelDays,
        returnArriveDay: day + travelDays * 2,
        state: 'outbound',
        travelDays,
        ...(T1152_MARKET ? { _t1152Mv: lp.mv } : {}),
        ...(T1625_KNOWN_WORLD ? _t1625Depart(world, a.v) : {}),   // ★[T1625] 켬 = 떠난 마을의 떠난 날 스냅 · 그날 알던 것(끔 = 칸 없음 = 종전 레코드)   // ★[T1152 ②] 재routing 운반비의 상인 하루 몫(끔 = 칸 없음 = 종전 레코드)
      });
      if (_LOTH) { const _c = world.caravans[world.caravans.length - 1]; if (_lotG) _LOTH.cargo(_c, 'give', _lotG); if (_lotG2) _LOTH.cargo(_c, 'give2', _lotG2); }   // ★[T732] 짐에 로트가 실려 간다(주입 없으면 이 줄 안 탐)
      // ★★[T533] 목적지가 이웃 존 스텁 — **경계 칸에 서는 날**을 적는다(몸이 넘는 날 = 기록이 넘는 날). 호스트가 `split` 을 안 주면 적지 않는다(T525 뼈대 = 도착일).
      if (_XZ && b.v._xz && typeof _XZ.split === 'function') {
        const _sp = _XZ.split(a.v, b.v);
        if (_sp) world.caravans[world.caravans.length - 1]._xzCross = _xzCrossOf(day, travelDays, _sp);
      }

      // ★★[T206 2026-09-12 · **계측 전용 문** — 주입이 없으면 한 글자도 안 바뀐다] 출발 leg 한 건의 자.
      //   같은 벽을 두 번 만났다(T173 귀환 화물 · T200 출발 화물): **캐러밴 하나 = 품목 하나**이고,
      //   잉여가 `CARGO_PER_TRIP` 에 못 미치면 수레가 **빈 채로** 간다. 그 빈 자리를 재려면
      //   `candidates` 를 밖에서 봐야 하는데, 문턱 규칙을 계측기에 다시 적으면 그게 사본이다(사본 0).
      //   ⇒ **읽기만 하는 훅 하나**(`onRequest`·`onEvent` 문법). 서버·CLI·랩은 안 준다 = 비트 동일.
      if (world.onTradeLeg) {
        try {
          //   ★[T231] **관측 항만 더했다** — 세계가 쓰는 값이 아니라, 이미 계산돼 있는 값을 내보낼 뿐이다.
          //     문이 닫히면 이 블록 전체를 안 탄다 = 비트 동일(T206 이 세운 자리 그대로).
          //     왜 필요한가: 첫째 화물은 `:736 if (totalProfit <= 0) continue;` 관문을 통과하지만
          //     **둘째 화물은 그 관문이 없다**(`:775` 후보를 `TRADABLE` 선언 순서로 첫 개를 집는다).
          //     그 차이를 밖에서 재려면 값·거리·운반비가 필요하고, 그걸 밖에서 다시 계산하면 정본 재구현이다.
          world.onTradeLeg({ day, vid: a.i, from: a.v.name, to: b.v.name,
            res: cand.res, units: N_units, cap: CARGO_PER_TRIP,
            cands: candidates.map((c) => ({ res: c.res, surplus: c.surplus })),
            ret: bestReturnRes || null, second: _res2 || null, secondUnits: _n2 || 0,
            dist: best.dist, tripDays,
            pFrom: best.pFrom, pTo: best.pTo, tcPerUnit: best.transportCostPerUnit,
            profitPerUnit: best.profitPerUnit, profit: best.profit,
            p2From: _p2 || 0, p2To: (b.prices && b.prices[_res2]) || 0,
            //   ★[T233 관측 항] 둘째의 단위당 기대이익(첫째와 **같은 함수**가 낸 수) · 관문에 걸려 건너뛴 후보 수 ·
            //     기회비용 관문의 두 입력(밖에서 다시 계산하면 정본 재구현이다).
            p2ProfitPerUnit: _pp2 || 0, gateBlocked: _gateBlocked,
            //   ★[T239 관측 항] 수익이 최대였을 후보 — 손잡이를 켜지 않고도 갈림을 센다.
            p2Best: _bRes, p2BestUnits: _bN, p2BestTotal: (_bTot === -Infinity ? 0 : _bTot),
            p2Total: (_pp2 || 0) * (_n2 || 0),
            lossRatio: best.expectedLossRatio, mv: lp.mv, slack });
        } catch (e) {}
      }
      if (a.v.tradeStats) {
        a.v.tradeStats.caravansSent++;
        a.v.tradeStats.cargoSent += N_units;
        const eb = a.v.tradeStats.exportBy || (a.v.tradeStats.exportBy = {});
        eb[cand.res] = (eb[cand.res] || 0) + N_units;   // ★자원별 수출량(감사용) — 광산마을이 뭘 팔아 식량 사는지 진단
        if (_res2 && _n2 > 0) eb[_res2] = (eb[_res2] || 0) + _n2;   // ★[T206] 둘째 화물도 같은 감사 열에
        if (_res2 && _n2 > 0) a.v.tradeStats.cargoSent += _n2;
      }
      if (_m94) { _t1794Touch(_m94, cand.res); _t1794Touch(_m94, _res2); }   // ★[T1794] 이 마을 곳간 · 값이 바뀐 재화(내보낸 짐 둘)
    } // while
  } // for (const a of data)
}

// ★도적에게 행상이 살해될 확률(약탈이 일어났을 때). 호위·무기·갑옷이 크게 경감.
const DEATH_ON_RAID = 0.4;
//   교역 나간 그 NPC를 마을에서 제거(사망). 들고 있던 화물도 전손.
function killTrader(c, v) {
  const t = c.trader;
  if (t && v.npcs) {
    const i = v.npcs.indexOf(t);
    if (i >= 0) { v.npcs.splice(i, 1); if (v.counts) v.counts[t.currentJob] = Math.max(0, (v.counts[t.currentJob] || 0) - 1); if (v1.T1206_NAT_DEATH) v._t1206Due = (v._t1206Due || 0) + 1; }   // ★[T1206 ③] 부장(다음 날 경계 · 같은 문)
  }
  if (v.tradeStats) v.tradeStats.tradersKilled = (v.tradeStats.tradersKilled || 0) + 1;
  c._done = true; c._abandoned = true;
}
// 약탈 시 사망 판정 — 호위(전사)·무기·갑옷 readiness가 줄임. 죽으면 true. (★구 추상 경로 — de-abstract 후 미사용, 정의만 보존)
function raidKills(c, escort, wReady, aReady, srand) {
  const reduce = Math.min(0.85, Math.sqrt(escort) * 0.18 + wReady * 0.12 + aReady * 0.12);
  return srand() < DEATH_ON_RAID * (1 - reduce);
}
// ★[de-abstract] 약탈 = per-entity 실전투(주사위 제거). 호위 전사 + 상인 vs 도적 갱 — hp100·atk=10+무기×0.2·Lanchester.
//   조우 여부는 호스트 banditGang(기하: 길목 실재 갱)이 정하고, 결과는 이 엔티티 대결이 정한다. 랜덤은 표적선정뿐(승패 아님).
function _escAtk(v) { return 10 + Math.round((((v && v._weapQ) || 0.42)) * 20); }   // 마을 무기품질 → 호위 근접 atk
// ★★[T1079 ⑤ · 문 4-b = PM ㄱ "약탈 전투가 무기를 읽는다"] `gangArmed` = 단이 손에 든 무기 수(호스트 `world.banditArmed` — 단의 무기 짐 · 한 사람 한 자루 · 없으면 null).
//   null(호스트가 안 주는 판 — 랩 · 서버 손잡이 끔) = 종전 글자(도적 atk 19 고정). 주면 도적 per-entity atk = 호위와 같은 식(`atk = 10 + 무기 × 0.2` = `_escAtk`):
//   든 사람(앞에서부터 무기 수만큼 — 정수 자루) = `_escAtk` · 맨손 = 무기 0 → 10(상인 맨손 그 수). 단 무기의 품질 기록이 없어 `_escAtk` 의 품질 0.42 를 탄다(회부). 새 수 0 · 주사위 차례 같음.
function _raidScrum(escN, escAtk, gangN, gangArmed) {
  const FLEE = 0.35, bA = 19, A = [], B = [];   // ★FLEE=이탈 문턱: 시작 인원 35% 밑으로 떨어진 측은 전멸 전 도주(궤주 효과 — battle-core 없이 per-entity). bA=도적 스킬3 atk
  const bArmed = gangArmed == null ? -1 : Math.floor(gangArmed), bAw = gangArmed == null ? bA : _escAtk(null);   // ★[T1079] null = 종전(아래 줄이 bA 그대로)
  for (let i = 0; i < Math.max(0, escN | 0); i++) A.push({ h: 100, w: true });   // 호위 전사
  A.push({ h: 100, w: false });   // 상인 1(마지막 원소)
  for (let i = 0; i < Math.max(1, gangN | 0); i++) B.push(100);   // 갱원
  const startA = A.length, startB = B.length;
  const live = (arr, hp) => { const o = []; for (let i = 0; i < arr.length; i++) if ((hp ? arr[i] : arr[i].h) > 0) o.push(i); return o; };
  let escBroke = false, banBroke = false;
  for (let r = 0; r < 400; r++) {
    const aL = live(A, 0), bL = live(B, 1);
    if (!aL.length) { escBroke = true; break; } if (!bL.length) { banBroke = true; break; }
    if (aL.length <= startA * FLEE) { escBroke = true; break; }   // 호위 붕괴 → 도주(전멸 전 이탈)
    if (bL.length <= startB * FLEE) { banBroke = true; break; }   // 도적 붕괴 → 도주
    const dA = A.map(() => 0), dB = B.map(() => 0);
    for (const i of aL) dB[bL[(v1.srand() * bL.length) | 0]] += (A[i].w ? escAtk : 10);
    for (const i of bL) dA[aL[(v1.srand() * aL.length) | 0]] += (bArmed < 0 ? bA : (i < bArmed ? bAw : 10));   // ★[T1079] 종전 = bA · 켬 = 든 사람 `_escAtk` · 맨손 10
    for (let i = 0; i < A.length; i++) if (A[i].h > 0) A[i].h -= dA[i];
    for (let i = 0; i < B.length; i++) if (B[i] > 0) B[i] -= dB[i];
  }
  const banditsKilled = startB - B.filter(h => h > 0).length;
  const escKilled = A.filter(u => u.w && u.h <= 0).length;   // 죽은 호위(도주 생존 제외)
  const traderDead = A[A.length - 1].h <= 0;   // 상인(마지막) 사망 여부
  return { repel: banBroke && !escBroke, banditsKilled, escKilled, traderDead, escStart: Math.max(0, escN | 0) };
}
// ★★[T1431 2026-11-22 · ★재민 11-22 판정 35] **몸 전투 문** — 호스트가 `world.raidFight(c, 단, 구간, 날)` 을 꽂으면(서버 도적 층 · 손잡이 `T1431_RAID_BATTLE` 켬) 위
//   `_raidScrum` 대신 그 답을 쓴다(battle-core 한 판 · 거리 · 전력 차 · 사기 — `sim/caravan-battle.js` `raidBattle`). 답의 꼴은 `_raidScrum` 그대로에 칸 하나:
//   `loss` = 진 쪽(달아난 쪽)이 버린 짐 몫(호스트 답 — 버리면 1 · 이기면 0) — 있으면 위 부분 손실 식(0.25 + 0.5 × …) 대신 그 몫(식이 정한 값 → 몸이 정한 값).
//   이긴 싸움에서 쓰러진 행상(`traderDead` + `repel`)은 그 사람만 죽는다(짐은 산 호위가 나른다 — 캐러밴은 간다). 종전 `_raidScrum` 은 이긴 판의 행상 죽음을 안 봤다(칸 없음 = 그대로).
//   끔(호스트가 안 꽂음 — 랩 · CLI · 서버 끔) = `world.raidFight` 없음 · `R.loss` 없음 → 이 문들이 안 닿는다(종전 바이트 · 같은 주사위 차례).
function _t1431Fell(c, v) {
  const t = c.trader;
  if (t && v && !v._xz && v.npcs) { const i = v.npcs.indexOf(t); if (i >= 0) { v.npcs.splice(i, 1); if (v.counts) v.counts[t.currentJob] = Math.max(0, (v.counts[t.currentJob] || 0) - 1); if (v1.T1206_NAT_DEATH) v._t1206Due = (v._t1206Due || 0) + 1; } }
  if (v && v.tradeStats) v.tradeStats.tradersKilled = (v.tradeStats.tradersKilled || 0) + 1;
  c.trader = null;
}
// 호위 전사 사상 → 마을 전사 실제 감소(엔티티 상호작용 반영)
function _killWarriors(v, n) {
  if (!v.npcs || n <= 0) return;
  for (let z = 0; z < n; z++) {
    let idx = -1; for (let i = 0; i < v.npcs.length; i++) if (v.npcs[i].currentJob === 'warrior') { idx = i; break; }
    if (idx < 0) break; v.npcs.splice(idx, 1); if (v.counts) v.counts.warrior = Math.max(0, (v.counts.warrior || 0) - 1);
    if (v1.T1206_NAT_DEATH) v._t1206Due = (v._t1206Due || 0) + 1;   // ★[T1206 ③] 호위 전사도 부장(다음 날 경계 · 같은 문)
  }
}
// =============================================================================
// 4. tickCaravans v2 — 도착 시 거래 + 양쪽 수수료. 귀환 시 받은 자원 입금.
// =============================================================================
// ★★[T525 2026-09-29] **도착 한 번 = 이 함수 하나** — 종전 `tickCaravansV2` 의 outbound 갈래를 이름만 올렸다(`continue` → `return` · 값·순서 무변).
//   왜: 이웃 존 캐러밴의 도착을 **같은 함수**로 치르려면 식이 이름을 가져야 한다(사본을 만들면 그 순간 두 존의 교역 규칙이 갈린다 · T233 문법).
//   이웃 존 몫(켬일 때만 닿는다): 목적지가 스텁이면 몸을 넘긴다(`_xzHandOff`) · 집이 스텁이면(이웃 존 캐러밴) 집 값표·사상은 스텁/델타로.
// ★★[T707 2026-10-12 · 재민 10-12 T693 판정] **장마당 — 캐러밴 ↔ 마을 물물교환은 상인이 떠날 때 한 번에**(손잡이 `T707_MARKET` · 기본 끔).
//   재민: "나중에 캐러밴이 와 있는 4시간 동안 플레이어는 마을뿐 아니라 캐러밴과도 거래할 수 있게 할 건데, 그때 가격은 캐러밴이
//   마을과 거래해버리기 **전** 가격이어야 합리적이다." ⇒ 도착(장부 도착일)엔 **값만 찍어 둔다**(받는 마을 · 보낸 마을 그림자가격 · 받는 마을 곳간) ·
//   매도/재routing/빈손 판단은 도착 때 그대로(그 판단이 곧 "장이 선다 · 안 선다") · 장이 서면 `c._mktD = 그날`(호스트가 장을 연다) ·
//   정산(매도 · 매수 · 세금 · 귀환 화물 · 교역 기록)은 **떠날 때** — 장 길이(4시간)는 하루 안이고 econ 은 하루 단위라
//   그 다음 정한 자리 = **다음 econ 틱 머리**(`settleMarketsV2` — `tickWorldV2Parts.head` 날 올린 바로 뒤 · 마을 틱 앞 · CLI · 실험실 · 서버가 같은 자리).
//   정산은 종전 글자(`_caravanTrade` — "평소" 몸통을 이름만 올렸다)를 그대로 부르되 판단 값은 찍어 둔 것(도착 때 값)이다 ·
//   교역 기록의 날 = 장부에 든 날(도착 + 1 · 장부 사건 FIRST_GOODS · 마지막 교역일이 그날 줄로 읽는다 — 장이 선 날은 `c._mktD`).
//   ⚠끔 = 종전 바이트(아래 갈래가 한 줄도 안 닿는다 · `_caravanTrade` 는 도착 자리에서 종전과 같은 차례로 불린다).
//   ⚠이웃 존이 낀 캐러밴(T525 · 기본 끔)은 종전대로 도착 때 정산(`_xzArriveLoop` 가 그 자리의 교역 기록을 읽는다).
//   ★[T1030] 손잡이 `T1030_XZ_MARKET` 켬이면 받는 존 쪽(`c._xzHome`)도 장 갈래 — 'return' 기록을 정산 뒤로 옮긴다(위 `T1030_XZ_MARKET` 주석).
//   플레이어 ↔ 캐러밴 거래와 그에 따른 재계산은 나중(이 정산이 그 갈고리 자리 · 찍어 둔 `c._t707` 이 그 기준값이다).
// ★[PM 10-13 · 재민 "켜자"] 켬 기본 — 서버·실험실(번들은 process 가 없어 켬) 같이 · 되돌림 `T707_MARKET=0`
const T707_MARKET = !(typeof process !== 'undefined' && process.env && process.env.T707_MARKET === '0');
function _t707On(world) { return T707_MARKET || !!(world && world.t707Market); }
function _t707Xz(c) { return !!(c && (c._xzHome || (c.from && c.from._xz) || (c.to && c.to._xz))) && !(T1030_XZ_MARKET && c._xzHome); }   // ★[T1030] 켬 = 받는 존의 이웃 존 캐러밴도 장 갈래(집 존 쪽 — 스텁이 목적지 — 은 그 전에 넘긴다)
// ★★[T1104] 가는 길 약탈 한 판 — 종전 `_caravanArrive` 머리 덩이를 이름만 올렸다(값 · 순서 무변 · 사본 0). 돌려주는 값 = 화물 손실 몫(0 · 부분 · 1).
//   부르는 자리 둘: 도착(종전 — 호스트가 만남 문을 안 꽂은 판 · 랩 · CLI) · 길 위 만남(`_raidMeet` — 호스트 `world.banditMeet` 가 그날 그 캐러밴을 만난 단을 줄 때).
//   `world.onBanditLoot` 여섯째 인자 = 싸운 단(종전 호스트는 다섯까지만 읽는다 · ★[T1104] 켬 호스트는 노획을 그 단의 몸이 나른다).
function _raidOut(world, c, day, gangO) {
    let outboundLoss = 0;
    if (gangO && gangO.n > 0) {
      const R = world.raidFight ? world.raidFight(c, gangO, 'outbound', day) : _raidScrum(c.escort, _escAtk(c.from), gangO.n, world.banditArmed ? world.banditArmed(gangO) : null);   // ★[T1079] 단 무기 짐(호스트가 줄 때만) · ★[T1431] 호스트 몸 전투 문(아래 주석)
      gangO.n = Math.max(0, gangO.n - R.banditsKilled);   // 도적 사상 반영(엔티티 대결 결과)
      if (R.escKilled > 0) _xzKillW(c, c.from, R.escKilled);   // 죽은 호위만 마을 전사 감소(도주 생존 제외)
      if (!R.repel) {   // 호위 붕괴
        if (c.from.tradeStats) c.from.tradeStats.caravansRaided++;
        if (R.traderDead) {   // 상인까지 사망 → 화물 전손·교역 종료
          outboundLoss = 1;
          if (c.basket) { for (const it of c.basket) { if (c.from.tradeStats) c.from.tradeStats.cargoLost += it.amt; if (world.onBanditLoot) world.onBanditLoot(c.from, c.to, it.res, it.amt, day, gangO); } }   // ★[T1136] 바구니 — 품목마다 같은 줄(끔 = 바구니 없음 = 아래 종전 두 줄)
          else {
          if (c.from.tradeStats) c.from.tradeStats.cargoLost += c.giveAmt;
          if (world.onBanditLoot) world.onBanditLoot(c.from, c.to, c.giveRes, c.giveAmt, day, gangO);
          }
          _xzKillT(c, c.from);
        } else {   // ★상인 도주 → 사상 비례 부분 약탈만, 남은 화물로 감축 배송(전손 아님)
          outboundLoss = R.loss != null ? R.loss : Math.min(0.85, 0.25 + 0.5 * Math.min(1, R.escKilled / Math.max(1, R.escStart + 1)));   // ★[T1431] 몸 전투 = 진 쪽(달아난 쪽)이 짐을 버린다(호스트가 준 몫)
          if (c.basket) { for (const it of c.basket) { const _l = it.amt * outboundLoss; if (c.from.tradeStats) c.from.tradeStats.cargoLost += _l; if (world.onBanditLoot && _l > 0) world.onBanditLoot(c.from, c.to, it.res, _l, day, gangO); } }   // ★[T1136] 바구니 — 품목마다 같은 비율
          else {
          const _loot = c.giveAmt * outboundLoss;
          if (c.from.tradeStats) c.from.tradeStats.cargoLost += _loot;
          if (world.onBanditLoot && _loot > 0) world.onBanditLoot(c.from, c.to, c.giveRes, _loot, day, gangO);
          }
        }
      } else { if (c.from.tradeStats) c.from.tradeStats.banditsRepelled = (c.from.tradeStats.banditsRepelled || 0) + 1; if (R.traderDead && R.loss != null) _t1431Fell(c, c.from); }   // 격퇴 · ★[T1431] 이긴 싸움에서 쓰러진 행상
    }
    return outboundLoss;
}
// ★★[T1104] 귀로 약탈 한 판 — 종전 `tickCaravansV2` inbound 머리 덩이를 이름만 올렸다(값 · 순서 무변 · 사본 0).
function _raidIn(world, c, day, gangI) {
      let inboundLoss = 0;
      if (gangI && gangI.n > 0) {
        const R = world.raidFight ? world.raidFight(c, gangI, 'inbound', day) : _raidScrum(c.escort, _escAtk(c.from), gangI.n, world.banditArmed ? world.banditArmed(gangI) : null);   // ★[T1079] 단 무기 짐(호스트가 줄 때만) · ★[T1431]
        gangI.n = Math.max(0, gangI.n - R.banditsKilled);
        if (R.escKilled > 0) _killWarriors(c.from, R.escKilled);   // 죽은 호위만 감소
        if (!R.repel) {   // 호위 붕괴
          if (c.from.tradeStats) c.from.tradeStats.caravansRaided++;
          if (R.traderDead) {   // 상인 사망 → 가져오던 자원 전손
            inboundLoss = 1;
            if (c.basket) { if (world.onBanditLoot) for (const it of (c._retBasket || [])) if (it.amt > 0) world.onBanditLoot(c.from, c.to, it.res, it.amt, day, gangI); }   // ★[T1136] 바구니 귀로 짐 — 품목마다 같은 줄
            else if (world.onBanditLoot && c._returningRes && c._returningAmt > 0) world.onBanditLoot(c.from, c.to, c._returningRes, c._returningAmt, day, gangI);
            killTrader(c, c.from);
          } else {   // ★상인 도주 → 부분 약탈, 나머지는 고향까지 회수(감축 입금 — 아래 received)
            inboundLoss = R.loss != null ? R.loss : Math.min(0.85, 0.25 + 0.5 * Math.min(1, R.escKilled / Math.max(1, R.escStart + 1)));   // ★[T1431]
            if (c.basket) { if (world.onBanditLoot) for (const it of (c._retBasket || [])) if (it.amt > 0) world.onBanditLoot(c.from, c.to, it.res, it.amt * inboundLoss, day, gangI); }   // ★[T1136]
            else if (world.onBanditLoot && c._returningRes && c._returningAmt > 0) world.onBanditLoot(c.from, c.to, c._returningRes, c._returningAmt * inboundLoss, day, gangI);
          }
        } else { if (c.from.tradeStats) c.from.tradeStats.banditsRepelled = (c.from.tradeStats.banditsRepelled || 0) + 1; if (R.traderDead && R.loss != null) _t1431Fell(c, c.from); }   // ★[T1431]
      }
      return inboundLoss;
}
// ★★[T1104 2026-11-03 · ★재민 11-02 "추상 아니지?"] **약탈은 길 위에서 몸이 만난 날 치른다** — 호스트 문 `world.banditMeet(c, day)`(서버 도적 층 · 손잡이 `T1104_BANDIT_WALK` 켬에서만 꽂힌다).
//   종전: 약탈은 도착(가는 길) · 집 도착(귀로) 그 경계에 길목 표(`banditGang` — 은거지에서 450셀 안 교역로)로 치렀다(몸이 길에 없어도).
//   켬: 캐러밴 동기 하루마다 호스트가 묻는다 — 이 캐러밴이 오늘 길목을 지나는데 단의 몸이 거기 서 있나(장부 걸음 · 호스트 몫). 주면 **그날 그 자리에서** 위 두 판 중 그 구간의 것을 치르고
//     손실 몫을 캐러밴에 적는다(`c._raidLoss` — 도착 · 집 도착이 그 몫만 읽고 지운다). 식(`_raidScrum` · 손실 몫 · 노획 · 사상)은 그대로 · 주사위 = 같은 흐름(`v1.srand` · 그 판의 차례).
//   끔(호스트가 안 꽂음 — 랩 · CLI · 서버 끔) = 이 함수가 안 불린다(아래 `tickCaravansV2` 한 줄이 `world.banditMeet` 없음으로 건너뛴다).
function _raidMeet(world, c, day) {
  const leg = c.state;
  if (leg !== 'outbound' && leg !== 'inbound') return;
  const g = world.banditMeet(c, day);
  if (!g) return;
  const loss = leg === 'outbound' ? _raidOut(world, c, day, g) : _raidIn(world, c, day, g);
  const L = c._raidLoss || (c._raidLoss = {});
  L[leg] = Math.max(L[leg] || 0, loss);
}
function _raidTaken(c, leg) { const L = c._raidLoss; if (!L) return 0; const v = L[leg] || 0; delete L[leg]; if (!L.outbound && !L.inbound) delete c._raidLoss; return v; }   // ★[T1104] 길 위에서 치른 몫 — 읽고 지운다(되돌아 다른 마을로 가는 다음 구간이 새로 셈하게)
function _caravanArrive(world, c, day) {
    if (!caravanBodyAllows(world, c, 'outbound')) return;
    // ★★[T525] 목적지가 이웃 존 스텁 — 도착은 그 존이 치른다(약탈도 그쪽 호스트가 정한다). 팔이 꺼졌거나 호스트가 빠졌으면 짐을 되돌린다.
    if (c.to && c.to._xz) { if (_xzOn(world)) _xzHandOff(world, c, day); else _xzBounce(world, c, day); return; }
    // ★[de-abstract] 약탈 (가는 길) = per-entity 실전투(주사위 제거): 길목에 실제 갱 있으면 호위+상인 vs 갱 라운드 스크럼
    //   ★[T1104] 호스트가 만남 문(`world.banditMeet`)을 꽂았으면 약탈은 길 위에서 이미 치렀다(`_raidMeet` — 몸이 만난 날) — 여기선 그 몫만 읽는다(끔 = 종전 글자 그대로 · 같은 차례)
    const gangO = world.banditMeet ? null : (world.banditGang ? world.banditGang(c.from, c.to) : null);
    let outboundLoss = world.banditMeet ? _raidTaken(c, 'outbound') : _raidOut(world, c, day, gangO);
    if (c._done) return;   // 행상 사망 → 이 캐러밴 종료
    if (c._t1625S) _t1625Arrive(world, c);   // ★[T1625] 켬 = 닿은 틱 — 도착 마을이 떠난 마을의 떠난 날 사정을 안다 · 캐러밴이 도착 마을 그날 사정을 싣는다(죽은 캐러밴은 위에서 끝 · 끔 = 칸 없음 = 무동작)
    const deliveredGive = c.giveAmt * (1 - outboundLoss);

    // 도착 마을 현재 가격으로 매도 검토
    const pricesTo = computeShadowPrices(c.to);
    const pricesFrom = c.from._xz ? c.from._xzPrices : computeShadowPrices(c.from);   // ★[T525] 이웃 존 캐러밴 — 집 값표는 핸드오프에 실려 온 것
    const pTo = _oreQuote(pricesTo,c.giveRes);
    { const A = world._tradeAudit || (world._tradeAudit = { n: 0, rs: [], bail: 0, reroute: 0 });   // ★교역 가격변동 감사(상비): 도착 실현가/출발 예상가
      A.n++; const r0 = c.pTo_at_depart > 0 ? pTo / c.pTo_at_depart : 1; if (A.rs.length < 8000) A.rs.push(+r0.toFixed(3)); }

    // ====== 도착 시 의사결정: 매도 vs 재routing vs 빈손 귀환 ======
    const expectedRevenue = deliveredGive * pTo * (1 - TAU);
    const sunkCost = c.giveAmt * c.pFrom_at_depart; // 출발 시 가치
    const rerouted = c._rerouted || 0;

    // 손해가 너무 크면 (수익 < 출발 가치의 50%) 재routing 또는 빈손 귀환.
    // 단 재routing 최대 2회 chain 제한 (무한 cascade 방지).
    if (expectedRevenue < sunkCost * ARRIVE_BAIL_FRAC && rerouted < 2) {   // ★[T1136] 문턱 수에 이름(0.5 그대로 · 바구니 도착이 같은 수를 읽는다)
      if (world._tradeAudit) world._tradeAudit.bail++;
      // 1) 다른 마을 검색 — c.to·c.from 제외, 거리 안에서 best
      let bestAlt = null;
      for (const b of world.villages) {
        if (b === c.to || b === c.from) continue;
        if (b.isolated && day < b.isolatedUntilDay) continue;
        // ★[T329] 포위 '상태' 로 거르던 자리 — 이제 위험은 연속이다(위 기대손실의 T). 여기선 안 거른다.
        if ((c.from && c.from._grudgeBlock && c.from._grudgeBlock[b.name]) || (b._grudgeBlock && c.from && b._grudgeBlock[c.from.name])) continue;   // ★[원한 제재 훅] 재routing 목적지도 원한쌍 회피(발주 마을 기준 대칭). 미설치=무해
        const distFromHere = v1.villageDist(c.to, b);
        const infoR = world.infoRange || 400;
        if (distFromHere > infoR) continue;
        const _kd = (T1625_KNOWN_WORLD && _t1625Ready(world)) ? _t1625CarDesc(world, c, b) : undefined;   // ★[T1625] 켬 = 그 캐러밴이 아는 값(떠난 마을이 떠난 날 알던 것 + 지금 선 마을이 아는 것 중 새 것) · 끔 = undefined = 종전 줄
        if (_kd === null) continue;   // ★[T1625] 켬 · 소식 없는 마을로는 안 돈다(끔 = 안 선다)
        const altPrices = _kd ? null : computeShadowPrices(b);
        const altPto = _kd ? (_t1625Price(_kd, c.giveRes) || 0) : (altPrices[c.giveRes] || 0);
        const altRev = deliveredGive * altPto * (1 - TAU);
        const extraTransport = T1152_TC ? _t1152Tc(c._t1152Mv || 0, distFromHere, c.giveRes) * deliveredGive : (TRANSPORT_COST_PER_1000 * distFromHere / 1000) * deliveredGive;   // ★[T1152 ②](끔 = 종전 식)
        const altNet = altRev - extraTransport;
        if (altNet > expectedRevenue * 1.3 && (!bestAlt || altNet > bestAlt.netRev)) {
          bestAlt = { v: b, netRev: altNet, dist: distFromHere };
        }
      }
      if (bestAlt) {
        if (world._tradeAudit) world._tradeAudit.reroute++;
        // ✈️ 재routing — 새 마을로 추가 출장
        const extraDays = travelDaysForDistance(bestAlt.dist);
        c.to = bestAlt.v;
        c.arriveDay = day + extraDays;
        c.distance = bestAlt.dist;
        // ★★[T17 ④ 2026-09-02 · 재민 확정] **시계를 같이 갱신한다.**
        //   여기서 `c.distance` 만 새 목적지로 갈아치우고 `c.travelDays` 를 두면 한 레코드의 세 값이
        //   **각각 다른 것**을 가리킨다: `travelDays`=원구간 일수 · `distance`=신구간 거리 ·
        //   `arriveDay−departDay`=누적 총경과일. `test-events ⑲` 가 그걸 잡고 **재routing 을 정의역에서
        //   빼는 것으로** 피해 왔다(`_rerouted` 필터). 그 필터의 존재가 이 결함의 증거였다.
        //   ⇒ `departDay` 를 **새 구간의 출발일**로 옮기고 셋을 다시 맞춘다. 그러면
        //     `arriveDay − departDay === travelDays === travelDaysForDistance(distance)` 가 회복된다.
        //   ⚠`departDay` 를 옮기는 쪽을 골랐다(`travelDays` 만 고치는 대신): `server/central.js:530`
        //     이 `arriveDay − departDay` 로 캐러밴 위치를 보간하는데, 누적 경과일을 분모로 쓰면
        //     재routing 한 캐러밴이 화면에서 뒤처져 보인다. 셋을 맞추면 그 보간도 같이 옳아진다.
        c.departDay = day;
        c.travelDays = extraDays;
        // 귀환 거리도 새로 계산
        c.returnArriveDay = c.arriveDay + travelDaysForDistance(_xzDist(world, bestAlt.v, c.from));   // ★[T525] 집이 이웃 존이면 호스트가 잰 걸음
        c._rerouted = rerouted + 1;
        c.giveAmt = deliveredGive; // 약탈 손실 반영해서 실제 남은 양
        if (c.giveRes2 && c.giveAmt2 > 0) c.giveAmt2 = c.giveAmt2 * (1 - outboundLoss);   // ★[T206] 둘째도 같이 간다
        world.tradeLog.push({
          day, from: c.from.name, to: c.to.name,
          sent: { res: c.giveRes, amt: +deliveredGive.toFixed(2), pAtFrom: +c.pFrom_at_depart.toFixed(2), pAtTo: +pTo.toFixed(2) },
          bought: null,
          distance: +c.distance.toFixed(0),
          escort: c.escort, raided: outboundLoss > 0,
          travelDays: extraDays,
          rerouted: true, note: `재routing → ${bestAlt.v.name}`,
        });
        return; // 재routing — 다음 caravan 처리
      }
      // 2) 대안 없음 → 빈손 귀환 (자원 보존)
      c._returningRes = c.giveRes;
      c._returningAmt = deliveredGive;
      if (_LOTH) _LOTH.bounce(c);   // ★[T732] 안 판 짐이 레코드째 돌아온다
      // ★[T206] 둘째 화물도 **집으로 돌아온다** — 안 적으면 그 양이 세계에서 사라진다(질량 누수).
      if (c.giveRes2 && c.giveAmt2 > 0) { c._returningRes2 = c.giveRes2; c._returningAmt2 = c.giveAmt2 * (1 - outboundLoss); }
      c._abandoned = true;
      c.state = 'inbound';
      if (c.from && c.from._xz) c.distance = _xzDist(world, c.to, c.from);   // ★[T525] 집이 이웃 존(스텁)이면 호스트가 잰 걸음
      else c.distance = v1.villageDist(c.to, c.from); // 귀환 거리
      c.returnArriveDay = day + travelDaysForDistance(c.distance);
      // ★[T17 ④] 빈손 귀환도 같은 규약 — `distance` 를 귀환 거리로 덮었으면 시계도 그 구간의 것이다.
      //   (안 맞추면 `tradeLog` 한 행에 **귀환 거리**와 **왕로 일수**가 나란히 찍힌다 — 실제로 그랬다.)
      // ★★[T214 2026-09-12 · 재민 확정] `departDay` 는 **가는 구간**의 값이다 — 여기서 옮기면 안 된다.
      //   재routing(위)은 **여전히 outbound** 라 `arriveDay`·`departDay`·`travelDays` 셋을 같이 옮기는
      //   게 맞다. 빈손 귀환은 `state` 가 **inbound** 로 바뀌고, 귀환 구간을 읽는 자리는 전부
      //   `arriveDay → returnArriveDay` 다(`central.js:669-674,690` · `villages.js:1984`) —
      //   inbound 에서 `departDay` 를 읽는 자리는 **한 곳도 없다**(전수 grep). 그런데 여기서
      //   `day` 를 써 넣으면 `arriveDay − departDay` 만 0 이 되어 T60 ③ 의 세 값 규약이 깨진다.
      //   실측(3시드 240일 · 버림 13건): 전 `arr−dep === travelDays` ✓ → 후 `arr−dep = 0` ✗ ·
      //   `returnArriveDay − arriveDay === travelDays` 는 전후 모두 ✓ · 거리는 대칭이라
      //   `travelDays` 는 값이 안 바뀐다(620.58→620.58 …). ⇒ 움직인 것은 이 한 줄뿐이었다.
      //   `test-events ⑲c` 가 잡은 것이 이것이다(T185 가 `363c38cb` 로 이분할한 그 빨강 —
      //   그 커밋은 **표본이 이 갈래를 처음 밟게** 했을 뿐, 결함은 빈손 귀환이 생긴 이래 있었다).
      c.travelDays = travelDaysForDistance(c.distance);
      world.tradeLog.push({
        day, from: c.from.name, to: c.to.name,
        sent: { res: c.giveRes, amt: +deliveredGive.toFixed(2), pAtFrom: +c.pFrom_at_depart.toFixed(2), pAtTo: +pTo.toFixed(2) },
        bought: null,
        distance: +c.distance.toFixed(0),
        escort: c.escort, raided: outboundLoss > 0,
        travelDays: c.travelDays,
        abandoned: true, note: '빈손 귀환',
      });
      if (_t707On(world) && !_t707Xz(c)) c._mktD = day;   // ★[T707] 빈손으로 돌아서도 그날 그 마당에 장은 선다(팔지 않은 짐 · 정산할 것 0)
      return;
    }

    // ====== 평소: 매도·매수·복귀 ======
    // ★★[T707] 켬 — 장이 선다: 값만 찍고(도착 때 값) 정산은 떠날 때(`settleMarketsV2` · 다음 econ 틱 머리). 귀환 화물은 정산이 정한다.
    if (_t707On(world) && !_t707Xz(c)) {
      c._t707 = { d: day, give: deliveredGive, loss: outboundLoss, pTo, pricesTo, pricesFrom, stockTo: Object.assign({}, c.to.storage) };
      c._mktD = day;
      c._returningRes = null;
      c._returningAmt = 0;
      c.state = 'inbound';
      return;
    }
    _caravanTrade(world, c, day, deliveredGive, outboundLoss, pricesTo, pricesFrom, pTo);
}
// ★★[T1449 2026-11-23] 사 모으는 문 — 묶음(T1398)이 무기 되실음 상한을 걷은 자리에 **상한을 되살리지 않고** 받는 마을의 같은 값 함수를 읽는다:
//   `T1449_ARMORY_BUY`(`'1'` 만 · 끔 기본 · 묶음 `T1398_BRONZE_BAND` 켬 위에서만) = 받는 마을의 근접검 한 자루 값(economy-sim `t1449SwordWorth(v, 'sword')` — 제 마을이 칼을 만드는 그 목표가 찰 때까지만 값)이
//   0 이면 무기를 안 싣는다. 실려 온 칼은 받는 장부에서 석검으로 섞인다(`_t1344Mix` — 오늘 부은 청동 몫만 청동) — 그래서 석검 한 자루의 값으로 잰다.
function _t1449NoBuy(av, r) { return r === 'weapon' && v1.T1449_ARMORY_BUY && v1.T1398_BRONZE_BAND && !!av && !(v1.t1449SwordWorth(av, 'sword').worth > 0); }
// ★★[T1136] 귀환 마을 글럿 — 종전 `_caravanTrade` 안 닫개(`_returnGlutted`)를 **이름만 올렸다**(값 무변 · 바구니가 받아 올 짐에 같은 함수를 부른다 · 사본 0).
function _returnGluttedV2(from, r) {
  const _fromN = from.npcs.length || 1;
  const subs = (SUBSISTENCE_PER_NPC[r] || 0) * _fromN;
  let target = Math.max(_t1725Subs(from, r, subs), _fromN * Math.max(0.5*_orePart(r), ((T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1)) * 1.2));
  // ★무기·갑옷은 자본재 — 목표=사용자(전사+사냥꾼)×1.3(활 포함). 일반칙(N×0.5)은 전사 적은 마을서 과대 → 무기 과잉비축 허용하던 원인.
  if (r === 'weapon') target = Math.max(2, ((from.counts && from.counts.warrior || 0) + (from.counts && from.counts.hunter || 0)) * 1.3);
  else if (r === 'armor') target = Math.max(1, (from.counts && from.counts.warrior || 0) * 1.3);
  if (_t1449NoBuy(from, r)) return true;   // ★[T1449] 켬 · 묶음 = 받는 마을 칼 값 0 → 안 싣는다(끔 = 안 선다 · 아래 줄 종전 글자 그대로)
  return !(v1.T1398_BRONZE_BAND && r === 'weapon') && (from.storage[r] || 0) >= target * WEAPON_RETURN_GLUT_MULT;
}
// ★★[T707] 매도·매수·복귀 — 종전 `_caravanArrive` 의 "평소" 몸통을 **글자 그대로** 이름만 올렸다.
//   끔 = 도착 자리에서 부른다(종전 바이트) · 켬 = 떠날 때 `settleMarketsV2` 가 찍어 둔 값(도착 때 그림자가격)으로 부른다.
// ★★[T1791 · T1794] 떠날 때 고르는 받아 올 짐 — 종전 캐러밴 고리 안 글자를 이름만 올렸다(값 · 차례 무변 · 손잡이 `T1794_RETURN_VALUE` 가 같은 함수를 부른다).
// ★★[T1794] 훑기는 한 번 — 갈 곳마다 값 비 첫째 · 둘째(같은 값이면 앞선 것 · `>` 그대로)를 낸다. 내는 짐을 뺀 첫째 = 종전 글자가 고르던 그것(값 · 차례 무변).
function _departRetSideAV2(a, N, r) {   // ★[T1794] 받는 마을(a) 쪽 문 · 값 — 종전 고리 몸통 글자(문에 걸리면 null)
    // ★A(수입쪽)가 이미 그 재화 글럿이면 수입 안 함 — 수요 없는 걸 계속 실어와 무한 누적(돌 덤핑)되는 것 방지.
    //   연속교역으로 거래가 잦아지면 최저가 이웃에서 잉여를 계속 끌어와 쌓이므로, 자기 목표재고 넘으면 후보 제외.
    const aSubs = (SUBSISTENCE_PER_NPC[r] || 0) * N;
    let aTarget = Math.max(aSubs * _t1419Sub(a.v, r, 'ref'), N * Math.max(0.5*_orePart(r), ((T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1)) * 1.2));
    // ★무기·갑옷 자본재 목표=사용자(전사+사냥꾼)×1.3 — 일반칙(N×0.5)은 전사 적은 마을서 과대 → 청동검 과잉 귀환 허용하던 원인.
    if (r === 'weapon') aTarget = Math.max(2, (((a.v.counts && a.v.counts.warrior) || 0) + ((a.v.counts && a.v.counts.hunter) || 0)) * 1.3);
    else if (r === 'armor') aTarget = Math.max(1, ((a.v.counts && a.v.counts.warrior) || 0) * 1.3);
    if (!(v1.T1398_BRONZE_BAND && r === 'weapon') && (a.v.storage[r] || 0) >= aTarget * WEAPON_RETURN_GLUT_MULT) return null;   // ★return-glut-cap: 무기는 사용자×1.3×배수 넘으면 안 실어옴(청동검 소량 수입). 그 외 극단 글럿 차단
    if (_t1449NoBuy(a.v, r)) return null;   // ★[T1449 사 모으는 문] 켬 · 묶음 = 받는 마을의 칼 값(`t1449SwordWorth`)이 0 이면 안 싣는다(상한 되살림 0 · 끔 = 안 선다)
    if(T1188_ORE_SPLIT&&OreGoods.isOre(r)&&!(a.prices[r]>0))return null;
    return _oreQuote(a.prices,r);
}
function _departRetSideBV2(b, r, _k) {   // ★[T1794] 파는 마을(b) 쪽 문 · 값 — 종전 고리 몸통 글자(문에 걸리면 null)   // ★[T1625 · T2052 합침] `_k` = { K: 아는 장부, P: 아는 값표 }(켬만 · 없으면 종전 글자 그 값)
    const _bK = _k && _k.K, _bP = _k ? _k.P : b.prices;
    const bStock = v1.seedReserveAvail(b.v, r) + (_bK ? _t1625V(_bK, 'storage', r) - ((b.v.storage && b.v.storage[r]) || 0) : 0);   // ★[T692] 되사 갈 수 있는 곳간 = 곳간 − 시딩 비축(끔 = 종전)   // ★[T1625] 켬 = 아는 곳간 − 비축 · 끔 = + 0
    const _bN = _bK ? _t1625Pop(_bK) : b.v.npcs.length;   // ★[T1625] 켬 = 아는 사람 수(끔 = 종전 글자 그 값)
    const bSubs = (SUBSISTENCE_PER_NPC[r] || 0) * _bN;
    const bTarget = Math.max(bSubs * _t1419Sub(b.v, r, 'depart'), _bN * 0.3 * _orePart(r));
    if (bStock <= bTarget * 1.0) return null;
    if(T1188_ORE_SPLIT&&OreGoods.isOre(r)&&!(_bP[r]>0))return null;
    return _oreQuote(_bP,r);
}
function _departRetRatioV2(a, b, N, r, _qa, _k) {   // ★[T1794] 한 재화의 값 비 = 두 쪽 문을 다 지나면 a 값 ÷ b 값(종전 글자의 문 · 식 그대로 · `_qa` = a 쪽 메모)
  const qa = _qa !== undefined ? _qa : _departRetSideAV2(a, N, r);
  if (qa === null) return null;
  const qb = _departRetSideBV2(b, r, _k);
  return qb === null ? null : qa / qb;
}
function _top2V2(arr, foodOnly) {   // ★[T1794] 값 비 첫째 · 둘째(TRADABLE 차례 · `>` 그대로 — 같은 값이면 앞선 것)
  let b1 = null, r1 = 0, b2 = null, r2 = 0;
  for (let i = 0; i < TRADABLE.length; i++) {
    const r = TRADABLE[i];
    if (foodOnly && !FOOD_CLASSES[r]) continue;
    const ratio = arr[i];
    if (ratio === null) continue;
    if (ratio > r1) { b2 = b1; r2 = r1; b1 = r; r1 = ratio; } else if (ratio > r2) { b2 = r; r2 = ratio; }
  }
  return [b1, b2];
}
function _departRetArrV2(a, b, N, _A, _k) { const o = new Array(TRADABLE.length); for (let i = 0; i < TRADABLE.length; i++) o[i] = _departRetRatioV2(a, b, N, TRADABLE[i], _A ? _A[i] : undefined, _k); return o; }
function _departRetAArrV2(a, N) { const o = new Array(TRADABLE.length); for (let i = 0; i < TRADABLE.length; i++) o[i] = _departRetSideAV2(a, N, TRADABLE[i]); return o; }
function _departRetScanV2(a, b, N, _crisisA, _arr, _k) {
  const arr = _arr || _departRetArrV2(a, b, N, undefined, _k);
  // ★식량 pull(P1): 위기 마을의 귀환재(=대금)는 식량류 1차 콘테스트, 게이트 못 넘으면 전체 폴백.
  return _crisisA ? [_top2V2(arr, true), _top2V2(arr, false)] : [_top2V2(arr, false)];
}
function _retPickV2(t, giveRes) { return t[0] === giveRes ? t[1] : t[0]; }   // ★[T1794] 내는 짐을 뺀 첫째
// ★★[T1791 · T1794] 떠날 때 고르는 받아 올 짐 — 종전 캐러밴 고리 안 글자(굶는 마을은 식량 넷 먼저 겨루고 못 고르면 전체) · `_scan` = 그 갈 곳의 훑기(메모 · 없으면 여기서 훑음).
function _departRetResV2(a, b, N, giveRes, _crisisA, _scan, _k) {
  for (const t of (_scan || _departRetScanV2(a, b, N, _crisisA, undefined, _k))) { const r = _retPickV2(t, giveRes); if (r) return r; }
  return null;
}
// ★★[T1794] 정산 때 다시 고르는 받아 올 짐의 훑기 — 종전 `_caravanTrade` 안 글자(첫째 · 둘째 · 내는 짐은 부르는 쪽이 뺌 · 값 무변).
function _settleFbRatioV2(from, to, pricesFrom, pricesTo, r) {   // ★[T1794] 한 재화의 문 · 값 비(문에 걸리면 null) — 종전 고리 몸통 글자
    if (_oreBanned(r)) return null;   // ★[2026-08-02f ①-3] 귀환화물로도 원석을 싣지 않는다(발주와 같은 잣대)
    if (_t1049Floor(r, to)) return null;   // ★[T1049] ⓑ
    const bStock = v1.seedReserveAvail(to, r);   // ★[T692] 비축 뺀 곳간(끔 = 종전)
    if (bStock <= 1) return null;
    if (_returnGluttedV2(from, r)) return null;   // ★return-glut-cap
    if(T1188_ORE_SPLIT&&OreGoods.isOre(r)&&(!(pricesFrom[r]>0)||!(pricesTo[r]>0)))return null;
    return _oreQuote(pricesFrom,r) / _oreQuote(pricesTo,r);
}
function _settleFbArrV2(from, to, pricesFrom, pricesTo) { const o = new Array(TRADABLE.length); for (let i = 0; i < TRADABLE.length; i++) o[i] = _settleFbRatioV2(from, to, pricesFrom, pricesTo, TRADABLE[i]); return o; }
function _settleFbScanV2(from, to, pricesFrom, pricesTo, _arr) { return _top2V2(_arr || _settleFbArrV2(from, to, pricesFrom, pricesTo), false); }
// ★★[T1791] 정산 때 정하는 받아 올 짐 — 종전 `_caravanTrade` 안 글자를 **이름만 올렸다**(값 · 차례 무변). `_quiet` = 계측 팔이 떠나기 전에 부를 때 T1347 훅을 안 부른다.
function _settleRetResV2(world, c, day, pricesFrom, pricesTo, _quiet, _fbGet) {
  const _returnGlutted = (r) => _returnGluttedV2(c.from, r);   // ★[T1136] 이름만 올렸다(위 함수 · 값 무변)
  let returnRes = c.returnRes;
  // ★식량 pull(P1b): 위기 발주촌은 도착 시 대금을 식량류로 전환 시도 — 출발 게이트(잉여 30일치)에 막혔어도 도착지 실재(>1)하면 산다.
  if (c.from.surplusEMA && c.from.surplusEMA.food < 0 && !(returnRes && FOOD_CLASSES[returnRes])) {
    let _bfR = null, _bfRatio = 0;
    for (const r in FOOD_CLASSES) {
      if (r === c.giveRes) continue;
      if (!((c.to.storage[r] || 0) > 1)) continue;
      if (_returnGlutted(r)) continue;
      if(T1188_ORE_SPLIT&&OreGoods.isOre(r)&&(!(pricesFrom[r]>0)||!(pricesTo[r]>0)))continue;
      const ratio = _oreQuote(pricesFrom,r) / _oreQuote(pricesTo,r);
      if (ratio > _bfRatio) { _bfRatio = ratio; _bfR = r; }
    }
    if (_bfR) returnRes = _bfR;
  }
  if (!returnRes || _t1049Floor(returnRes, c.to) || !(v1.seedReserveAvail(c.to, returnRes) > 1) || _returnGlutted(returnRes)) {   // ★[T1049] ⓑ 돌 바닥 마을 돌은 귀환 화물로도 안 판다   // ★[T692] 비축 뺀 곳간(끔 = 종전)
    // 다시 best 찾기 — 귀환 마을 글럿 재화는 제외(★[T1794] 훑기는 위 함수 · 내는 짐을 뺀 첫째 · 값 무변)
    returnRes = _retPickV2(_fbGet ? _fbGet() : _settleFbScanV2(c.from, c.to, pricesFrom, pricesTo), c.giveRes);
  }
  // ★★★[T173 2026-09-11 · 이 파일의 유일한 접점] **귀환 화물 우선순위를 밖에서 물어본다.**
  //   여기가 "대금으로 무엇을 실어 오는가"를 정하는 자리다 — 지금 규칙은 `ratio` 최대 하나뿐이고,
  //   예외는 **식량 pull**(위 P1b) 하나다. 식량은 굶으면 끌어오는데 **돌은 그런 자리가 없다.**
  //   T173 §0-ⓑ 실측: 석재 바닥 36마을이 800일 동안 받은 돌이 **0**(파는 마을은 13곳 · 판 것은 11,723).
  //
  //   ⚠**주입이 없으면 한 글자도 안 바뀐다.** 규칙은 이 파일이 안 갖는다 — `world.returnPullFn` 이 준다.
  //     지금 그것을 주는 것은 **랩**(`lab/전쟁실험실.html` `L_STONE_TRADE`)뿐이고, 서버·CLI·하네스는
  //     안 주므로 폴백이 곧 종전 = **비트 동일**(T135 `forageTakeFn` · T157 `happyWorkW` ·
  //     T161 `allocFn` · T163 `stoneBudgetFn` 선례).
  //   ⚠**문은 규칙을 느슨하게 하지 않는다** — 파는 쪽에 실물이 있고(>1) 받는 쪽이 글럿이 아닌
  //     경우에만 갈아 끼운다(위 두 게이트를 그대로 다시 건다 · 공짜 돌 0).
  {
    const _rpFn = (world && typeof world.returnPullFn === 'function') ? world.returnPullFn : null;
    if (_rpFn) {
      let _r = null;
      try { _r = _rpFn(c.from, c.to, returnRes); } catch (e) { _r = null; }
      if (_r && _r !== c.giveRes && !_t1049Floor(_r, c.to) && v1.seedReserveAvail(c.to, _r) > 1 && !_returnGlutted(_r)) returnRes = _r;   // ★[T1049] ⓑ   // ★[T692] 비축 뺀 곳간
    }
  }
  // ★★[T1347 ⓐ ②] 받아 올 짐 — 굶지 않는 발주 마을의 캐러밴은 그곳이 파는 발주 품목을 대금으로 사 온다(여럿이면 값 비 최대 — 종전 자 ·
  //   굶는 마을은 위 P1b 가 먼저 · 파는 쪽 · 사는 쪽 문은 위 셋 그대로 + 파는 마을 제 발주 · 모듈 머리 `T1347_FETCH` · 끔 = 이 블록 무동작)
  if (T1347_FETCH && !(c.from.surplusEMA && c.from.surplusEMA.food < 0)) {
    let _fR = null, _fRatio = 0;
    for (const r of _t1347Orders(c.from, day)) {
      if (r === c.giveRes || !_t1347Sells(c.to, r, day) || _returnGlutted(r)) continue;
      if(T1188_ORE_SPLIT&&OreGoods.isOre(r)&&(!(pricesFrom[r]>0)||!(pricesTo[r]>0)))continue;
      const ratio = _oreQuote(pricesFrom, r) / _oreQuote(pricesTo, r);
      if (ratio > _fRatio) { _fRatio = ratio; _fR = r; }
    }
    if (_fR) { if (!_quiet && world.onT1347) { try { world.onT1347('ret', day, c, returnRes, _fR); } catch (e) { /* 계측 */ } } returnRes = _fR; }
  }
  return returnRes;
}
// ★★[T1794 손잡이 · 끔 기본 · 켬 후보 — T1791 계측 팔을 옮김] 원정 값 = 나가는 짐 이익 + 그 판 값으로 되사 올 짐의 값 차(모든 마을 같은 식 · 굶는 마을 갈래 0 · 새 수 0).
//   받아 올 짐 = 떠날 때 고르는 함수 → 정산 때 고르는 함수(같은 두 함수) · 양 = 정산의 매도 · 매수 함수(`_impactSellV2` · `_impactBuyV2` — 읽기만) · 값 차 = 나가는 짐과 같은 `_legProfitPerUnit`.
//   `memo` = 날 안 메모(캐러밴 고리 한 바퀴 — 후보 × 갈 곳을 훑는 동안은 어느 곳간 · 값도 안 바뀐다) · 갈 곳마다 두 훑기를 한 번만. 바퀴가 끝나면(떠나거나 멈추면) 버린다.
const T1794_RETURN_VALUE = (typeof process !== 'undefined' && process.env && process.env.T1794_RETURN_VALUE === '1');
const T1794_NO_MEMO = (typeof process !== 'undefined' && process.env && process.env.T1794_NO_MEMO === '1');   // 하네스 · 대조 판만(메모 켬 = 메모 끔을 재는 자리)
// ★[T1794] 날 안 메모 — 한 마을의 캐러밴 고리 동안(갈 곳마다 두 훑기의 재화별 값 비). 떠나면 그 마을 곳간 · 값이 바뀐 재화(내보낸 짐 둘)만 다시 잰다 · 갈 곳 쪽은 그 고리 안에서 안 바뀐다.
function _t1794Touch(memo, res) { if (memo && res) { memo.chg.push(res); for (const e of memo.m.values()) e.chg.push(res); } }
function _t1794Entry(memo, a, b, N) {
  if (memo.chg.length) { for (const r of memo.chg) { const i = TRADABLE.indexOf(r); if (i < 0 || !memo.A) { memo.A = null; break; } memo.A[i] = _departRetSideAV2(a, N, r); } memo.chg.length = 0; }
  if (!memo.A) memo.A = _departRetAArrV2(a, N);
  let e = memo.m.get(b);
  if (!e) memo.m.set(b, e = { d: null, f: null, t: [null, null], ft: null, chg: [] });
  if (e.chg.length) {
    for (const r of e.chg) { const i = TRADABLE.indexOf(r); if (i < 0) { e.d = null; e.f = null; break; } if (e.d) e.d[i] = _departRetRatioV2(a, b, N, r, memo.A[i]); if (e.f) e.f[i] = _settleFbRatioV2(a.v, b.v, a.prices, b.prices, r); }
    e.chg.length = 0; e.t = [null, null]; e.ft = null;
  }
  return e;
}
function _t1794RetValue(world, a, b, N, giveRes, nUnits, loss, tc, mv, dist, crisis, day, memo) {
  const e = memo ? _t1794Entry(memo, a, b, N) : null, ci = crisis ? 1 : 0;
  const dScan = e ? (e.t[ci] || (e.t[ci] = _departRetScanV2(a, b, N, crisis, e.d || (e.d = _departRetArrV2(a, b, N, memo.A))))) : null;
  const r = _settleRetResV2(world, { from: a.v, to: b.v, giveRes, returnRes: _departRetResV2(a, b, N, giveRes, crisis, dScan) }, day, a.prices, b.prices, true,
    e ? () => (e.ft || (e.ft = _settleFbScanV2(a.v, b.v, a.prices, b.prices, e.f || (e.f = _settleFbArrV2(a.v, b.v, a.prices, b.prices))))) : null);
  if (!r) return 0;
  const budget = _impactSellV2(b.v, giveRes, nUnits * (1 - loss)) * (1 - TAU) / (1 + TAU);
  const buy = _impactBuyV2(b.v, r, budget, v1.seedReserveHeld(b.v, r));
  if (!(buy.qty > 0)) return 0;
  return _legProfitPerUnit(buy.cost / buy.qty, T1818_RET_HOME_IMPACT ? _t1818HomeP(a.v, r, buy.qty * (1 - loss)) : (a.prices[r] || 0), T1152_TC ? _t1152Tc(mv, dist, r) : tc, loss) * buy.qty;   // ★[T1818] 켬 = 집 값도 적분(끔 = 그날 집 값 그대로)
}
// ★★[T1818 계측 값 · 끔 기본 · `'1'` 만 켬 · `T1794_RETURN_VALUE` 켬일 때만 읽힌다] 받아 올 짐의 **집 쪽 값** — 그날 집 값 × 양 대신, 닿는 양을 집 곳간에 더할 때의 값 적분(정산이 쓰는 그 함수 `_impactSellV2` · 새 수 0)
//   ÷ 닿는 양 = 한 단위 평균 값. 세금 · 길 잃음 · 운반비는 `_legProfitPerUnit` 그대로(차례 무변). 나가는 다리 flat 은 안 만진다. 끔 = 이 함수를 안 부름 = 종전 바이트.
// ★★[T1831 계측 값 · 끔 기본 · S1 T1828 덧붙임 · PM 카드] `T1831_OUT_IMPACT`(`'1'` 만 켬 · `T1794_RETURN_VALUE` 켬일 때만 읽힘 · 끔 = 종전 바이트).
//   떠날 때 원정 값의 나가는 다리 판 값을 "그 자리 값 × 양" 대신 **받는 곳간에 닿을 양(손실 뺀 양)을 더할 때의 적분**으로 — 받는 값 `pTo`(위험 마진 · T1384 · T784 · 세 · 운반비 그대로)에
//   곱 f = (`_impactSellV2(받는 마을, 품목, q)` ÷ q) ÷ (그 자리 한계 값 = 같은 곡선 `_impactF` 의 기울기) 를 건다. 정산(도착)이 쓰는 그 함수 · 새 수 0 · 품목 예외 없음.
//   07-12 주석(떠날 때 EV 는 flat 유지)이 기다린 "돌아오는 다리 값"(T1794 · T1818)이 있을 때만 읽힌다. 산 값 쪽 · 실을 양 · 되돌아가는 문(0.5)은 안 만진다.
const T1831_OUT_IMPACT = (typeof process !== 'undefined' && process.env && process.env.T1831_OUT_IMPACT === '1');
function _t1831OutF(bv, r, q) {
  if (!(q > 0)) return 1;
  const P = _priceParamsV2(bv, r), S = _impactSegs(P), s = P.sEff;   // 그 자리 한계 값 = `_impactF` 의 기울기(같은 곡선 · 닫힌 꼴)
  const m = S.flat != null ? S.flat : s <= S.sLo ? S.pLo : s >= S.sHi ? S.pHi : S.k * Math.pow(s, -P.e);
  if (!(m > 0)) return 1;
  const f = ((_impactF(P, S, s + q) - _impactF(P, S, s)) / q) / m;   // = `_impactSellV2(bv, r, q)` ÷ q ÷ 한계 값
  return Number.isFinite(f) && f > 0 ? Math.min(1, f) : 1;
}
const T1818_RET_HOME_IMPACT = (typeof process !== 'undefined' && process.env && process.env.T1818_RET_HOME_IMPACT === '1');
function _t1818HomeP(home, r, q) { return q > 0 ? _impactSellV2(home, r, q) / q : 0; }
function _caravanTrade(world, c, day, deliveredGive, outboundLoss, pricesTo, pricesFrom, pTo) {
    // ★시장 충격 정산(2026-07-12): 매도 수익 = ∫p(s)ds(재고 증가 방향) — 대량 투하는 가격을 스스로
    //   누름(종전 flat deliveredGive×pTo는 호가 불변 가정 → 소시장 덤핑 과대수익). 재고 가산 '전' 계산.
    //   pTo는 결정·로그용 스냅샷으로 유지.
    const grossCredit = T784_CARGO_AGE ? _impactSellV2(c.to, c.giveRes, deliveredGive) * _t784Arrive(c, c.giveRes, day) : _impactSellV2(c.to, c.giveRes, deliveredGive);   // ★[T784] 켬 = 판 값 × 짐 신선도(수량은 그대로 곳간에)
    if (v1.T1545_JOB_SCALE) _t1637Sold(c, c.giveRes, deliveredGive, day);   // ★[T1637] 켬 = 판 마을 장부에 팔린 양 × 한 단위 더의 값(재고 가산 전 · 끔 = 무동작)
    // 도착 마을 chest에 들어옴 (거래 후)
    // ★★[2026-08-02b] 원석이면 **출발 마을의 조성**을 함께 싣는다 — 광석은 실어 와도 그 광석이다.
    //   폴드는 재고 가산 **전**에(기존 재고량이 가중치라 순서가 의미를 갖는다).
    if (c.giveRes === 'ore' && v1.foldOreMix) v1.foldOreMix(c.to, c.to.storage.ore || 0, deliveredGive, v1.oreMixOf(c.from));
    if (v1.T1532_CAST_SOLD) v1.t1532Moved(c.from, c.to, c.giveRes, deliveredGive);   // ★[T1532] 켬 — 무기면 판 마을 오늘 판 낱개 · 받는 마을 든 청동(끔 = 무동작)
    if (_LOTH) _LOTH.unload(c, 'give', c.to, c.giveRes, deliveredGive);   // ★[T732] 짐 레코드째(끄면 무동작)
    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;
    if (_LOTH) _LOTH.clearIn(c.to, c.giveRes);
    // ★★[T206 · 접점 ②] 둘째 화물 매도 — **첫 품목과 완전히 같은 문법을 한 번 더** 쓴다.
    //   (충격 정산 `_impactSellV2` · 원석 조성 폴드 · 재고 가산 · 세금 — 순서까지 같다.)
    //   미주입 세계에는 `giveRes2` 가 없으므로 이 블록도 통째로 건너뛴다 = 비트 동일.
    let _gross2 = 0, _delivered2 = 0;
    if (c.giveRes2 && c.giveAmt2 > 0) {
      _delivered2 = c.giveAmt2 * (1 - outboundLoss);
      _gross2 = _impactSellV2(c.to, c.giveRes2, _delivered2);
      if (v1.T1545_JOB_SCALE) _t1637Sold(c, c.giveRes2, _delivered2, day);   // ★[T1637]
      if (T784_CARGO_AGE) _gross2 *= _t784Arrive(c, c.giveRes2, day);   // ★[T784]
      if (c.giveRes2 === 'ore' && v1.foldOreMix) v1.foldOreMix(c.to, c.to.storage.ore || 0, _delivered2, v1.oreMixOf(c.from));
      if (v1.T1532_CAST_SOLD) v1.t1532Moved(c.from, c.to, c.giveRes2, _delivered2);   // ★[T1532] 둘째 화물도 같은 문
      if (_LOTH) _LOTH.unload(c, 'give2', c.to, c.giveRes2, _delivered2);   // ★[T732]
      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;
      if (_LOTH) _LOTH.clearIn(c.to, c.giveRes2);
    }
    const taxTo = (grossCredit + _gross2) * TAU;
    const netCreditAfterArrival = (grossCredit + _gross2) - taxTo;
    // 도착 마을 treasury (자원으로 누적 X — 회계가치만 합산해 numeric treasury)
    c.to.treasury._cash = (c.to.treasury._cash || 0) + taxTo;

    // 가져올 자원 결정 — 출발시 후보 또는 새로 best
    // ★return-glut-cap(청동 희소성 검증 항목): 귀환 마을(c.from)이 이미 그 재화 글럿이면 실어오지 않음 — 출발 leg(L474)엔 있으나
    //   재선택(returnRes 무효 시 best 재탐색)엔 없어 무기(청동검·활)가 무한 귀환·누적하던 누수(측정: 나 5전사에 무기 121 과잉비축). 출발 leg와 동일 규칙 적용.
    const returnRes = _settleRetResV2(world, c, day, pricesFrom, pricesTo, false);   // ★[T1791] 아래 함수로 이름만 올렸다(값 · 차례 무변)
    // ★pull 계측(#26 — 행동 무영향 카운터): 위기 발주촌 대금 구성(식량류 비율). 회귀 불변식이 pull 채널의 조용한 회귀를 감시.
    if (c.from.surplusEMA && c.from.surplusEMA.food < 0) {
      const _ps = world._pullStats || (world._pullStats = { crisisReturns: 0, crisisFoodReturns: 0 });
      _ps.crisisReturns++; if (returnRes && FOOD_CLASSES[returnRes]) _ps.crisisFoodReturns++;
    }

    if (returnRes) {
      // ★시장 충격 정산(2026-07-12, b00c9f4의 50% 하드캡을 창발 기제로 대체): 매수량 = 예산 역산(닫힌형)
      //   — credit이 재고를 파고들수록 상승분을 지불. 글럿 잉여(바닥 클램프 구간)는 여전히 헐값에 흐르되
      //   유보 스케일(target 근방 멱법칙 구간)부터 비용 급증(식량 e=1.2>1 → 재고 0 접근 시 발산, 천장
      //   클램프 구간만 유한·1000×) — 전량 소진이 '경제적으로' 불가. 하드캡·플로어 없음(빈곤맵 재분배 생존).
      //   매수세: 시장 실지불 C×(1+TAU)=netCredit → C=netCredit/(1+TAU), 세금=C×TAU
      //   (종전 taxToOnBuy는 재고 부족으로 못 산 미체결분까지 과세하던 결함 — 함께 수리).
      const _budget = netCreditAfterArrival / (1 + TAU);
      const _buy = _impactBuyV2(c.to, returnRes, _budget, v1.seedReserveHeld(c.to, returnRes));   // ★[T692] 비축은 안 판다(끔 = 0 → 종전)
      if (v1.T1545_JOB_SCALE && _buy.qty > 0) { v1.t1637Note(c.to, 'S', returnRes, _buy.qty); v1.t1637Note(c.to, 'M', returnRes, _buy.qty * _t1637BuyMc(c.to, returnRes, _buy.qty)); }   // ★[T1637] 켬 = 찾아온 상인에게 판 마을의 장부(곳간 빼기 전 · 끔 = 무동작)
      if (_LOTH) _LOTH.capBegin(c.to, returnRes);   // ★[T732] 되사 온 레코드를 짐에
      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;
      if (v1.T1650_WOOD_VALUE) v1.t1665Out(c.to, returnRes, _buy.qty);   // ★[T1665 가] 켬 = 나간 나무(흐름의 나감 몫 · 끔 = 무동작)
      if (v1.T1532_CAST_SOLD) v1.t1532Sold(c.to, returnRes, _buy.qty);   // ★[T1532] 되사 가는 짐 — 판 마을(도착지)은 값을 받은 이때 넘긴 것으로 센다
      if (_LOTH) _LOTH.cargo(c, 'ret', _LOTH.capEnd(c.to, returnRes));
      c.to.treasury._cash = (c.to.treasury._cash || 0) + _buy.cost * TAU;
      c._returningRes = returnRes;
      c._returningAmt = _buy.qty;
    } else {
      c._returningRes = null;
      c._returningAmt = 0;
    }

    c.state = 'inbound';

    world.tradeLog.push({
      day, from: c.from.name, to: c.to.name,
      sent: { res: c.giveRes, amt: +deliveredGive.toFixed(2), pAtFrom: +c.pFrom_at_depart.toFixed(2), pAtTo: +pTo.toFixed(2) },
      bought: c._returningRes ? { res: c._returningRes, amt: +c._returningAmt.toFixed(2) } : null,
      distance: +c.distance.toFixed(0),
      escort: c.escort,
      raided: outboundLoss > 0,
      travelDays: c.travelDays,
      ...((c.giveRes2 && _delivered2 > 0) ? { sent2: { res: c.giveRes2, amt: +_delivered2.toFixed(2) } } : {}),   // ★[T1344] 둘째 화물(T206 · 섞어 싣기)도 장부에 — 둘째 화물이 없으면(두 손잡이 끔) 칸이 없다 = 종전 줄
    });
}
// ★★[T1789 2026-12-07] 한 캐러밴의 바깥길 도착 — 서버 손잡이 `T1773_MARKET_LEAVE`(끔 기본)가 몸이 끝점에 닿은 틱에 부른다.
//   몸통 = 종전 `_caravanArrive` 그대로(값 찍기 · 길 약탈 · 빈손 · 재라우팅 갈래 · 날 = 오늘 econ 날 · 세 값 규약 칸에 소수 날 0).
//   이웃 존 · 경계 · 바구니 캐러밴은 안 받는다(종전 머리 길 그대로). 끔 판은 부르는 곳이 없다.
function t1789ArriveOne(world, c) {
  if (!world || !c || c._done || c.state !== 'outbound' || c.basket || c._xzHome || c._xzCross || (c.to && c.to._xz)) return false;
  //   ★[T1847] 끔 길이 이 도착을 치르는 날 머리(오늘 + 1)에 하던 길 위 만남 물음을 닿는 틱에 한 번(같은 날 인자 · 같은 `_raidMeet` — 단 `T.met` · 손실 몫 max 라 두 번 안 셈 · 도착 뒤엔 바깥길이 아니라 날 머리가 다시 안 묻는다)
  if (world.banditMeet) { _raidMeet(world, c, (world.day | 0) + 1); if (c._done) return true; }
  _caravanArrive(world, c, world.day);
  return true;
}
// ★★[T707] 떠날 때 정산 — 찍어 둔 장(`c._t707`)을 `world.caravans` 차례로 한 번에 정산한다(같은 마을 같은 날 둘째는 첫째 정산 뒤 곳간을 본다 = 종전 차례).
//   부르는 자리: `tickWorldV2Parts.head` — 날을 올린 바로 뒤 · 마을 틱 앞(교역 기록의 날 = 장부에 든 날).
//   두 번 불려도 한 번(정산한 장은 지운다). 끔이면 찍힌 장이 없어 0.
function settleMarketsV2(world, only) {
  if (!world || !world.caravans || !world.caravans.length) return 0;
  let n = 0;
  for (const c of world.caravans) {
    const P = c._t707;
    if (!P || (only && c !== only)) continue;
    if (!caravanBodyAllows(world,c,'market')) continue;
    c._t707 = null;
    _caravanTrade(world, c, world.day, P.give, P.loss, P.pricesTo, P.pricesFrom, P.pTo);   // 날 = 장부에 든 날(오늘 econ 날) — 장부 사건(`events.js` FIRST_GOODS)·마지막 교역일이 오늘 줄로 읽는다
    if (T1030_XZ_MARKET && c._xzHome) _t1030Settled(world, c);   // ★[T1030] 이웃 존 캐러밴 — 방금 선 교역 행을 'return' 이 실을 행으로(끔 = 이 줄 무동작)
    n++;
  }
  if (n) { const S = world._t707Stat || (world._t707Stat = { settled: 0, days: 0 }); S.settled += n; S.days++; }
  return n;
}
// ★[T1030] 정산 뒤 — `_xzArriveLoop` 가 도착 때 하던 행 줍기(`row.xzone` · `c._xzRow`)를 여기서(행은 `_caravanTrade` 가 막 넣은 끝 행 · 사본 0).
function _t1030Settled(world, c) {
  const row = world.tradeLog.length ? world.tradeLog[world.tradeLog.length - 1] : null;
  if (row) { row.xzone = c._xzHome.zone; c._xzRow = row; }
  const S = world._t1030Stat || (world._t1030Stat = { settled: 0 }); S.settled++;
}

// ★★[T1136] 집 곳간에 짐 넣기 — 종전 `tickCaravansV2` 귀환 갈래 몸통을 **이름만 올렸다**(값 · 차례 무변 · 바구니가 품목마다 같은 함수를 부른다 · 사본 0).
//   (원석 조성 폴드 · 짐 레코드 · 곳간 · 길드 3% · 식량 · 목재 수입 셈) — `slot` = 짐 레코드 칸(종전 귀환 화물 = 'ret').
function _homeDepositV2(c, res, received, slot, unsold) {   // unsold(바구니 · 안 판 짐) = 종전 빈손 귀환(`c._abandoned`)과 같은 뜻 — 세금 · 수입 셈 0(종전 부름은 이 인자가 없다 = 종전 그대로)
  // ★귀환 화물이 원석이면 **매입처(c.to)의 조성**을 싣고 온다(위와 같은 규약)
  if (res === 'ore' && v1.foldOreMix) v1.foldOreMix(c.from, c.from.storage.ore || 0, received, v1.oreMixOf(c.to));
  if (v1.T1532_CAST_SOLD && !(c._abandoned || unsold)) v1.t1532In(c.from, res, received, c.to);   // ★[T1532] 사 온 짐이 집에 닿았다 — 든 청동(매입처 몫 · 안 판 짐 · 빈손 귀환은 무동작)
  if (_LOTH) _LOTH.unload(c, slot, c.from, res, received);   // ★[T732] 짐 레코드째(약탈로 준 몫은 비율대로)
  c.from.storage[res] = (c.from.storage[res] || 0) + received;
  if (_LOTH) _LOTH.clearIn(c.from, res);
  // v2 r13 Fix 1: 무역 자본 적립 — 받은 자원의 3%가 길드 treasury로 (사용자 의도: 3% 기본 세금)
  //   페니키아·베네치아 동학. 무역 도시도 영토 확장 가능.
  if (!(c._abandoned || unsold) && c.from.treasury && received > 0) {
    const tradeTax = received * 0.03;
    c.from.storage[res] -= tradeTax;
    c.from.treasury[res] = (c.from.treasury[res] || 0) + tradeTax;
  }
  if (!(c._abandoned || unsold) && c.from.tradeStats &&
      ['food', 'cooked_food', 'fish', 'meat'].includes(res)) {
    c.from.tradeStats.foodImported += received;
  }
  if (!(c._abandoned || unsold) && c.from.tradeStats && res === 'wood') {
    c.from.tradeStats.woodImported = (c.from.tradeStats.woodImported || 0) + received;   // ★fuelK(리비히 연료)용 — 목재 수입도 부양력에 반영(교역이 숲빈약 마을 부양)
  }
}
// T1182: 실체 호스트가 있는 세계는 실제 몸 도착만 입금/경계 통과를 허락한다.
// 헤드리스 econ 자에는 호스트가 없으며 기존 사건 시계를 사용한다.
function caravanBodyAllows(world, c, leg) {
  return typeof world.caravanBodyReady !== 'function' || !!world.caravanBodyReady(c, leg);
}
function tickCaravansV2(world, day) {
  // ★★[T525] 이웃 존에서 온 기록 먼저(그 존 캐러밴의 도착 · 이 존 캐러밴의 귀환) — 팔 켬 + 호스트가 꽂았을 때만.
  if (_xzOn(world) && world.xzone.inbox && world.xzone.inbox.length) _xzInbox(world, day);
  if (!world.caravans || !world.caravans.length) return;
  for (const c of world.caravans) _caravanStepV2(world,c,day);
  world.caravans = world.caravans.filter(c => !c._done);
}
function caravanBodyDue(world,c,leg,clockDue) {
  return typeof world.caravanBodyReady === 'function' ? caravanBodyAllows(world,c,leg) : clockDue;
}
function _caravanStepV2(world,c,day) {
    if (c._done) return;
    if (world.banditMeet) { _raidMeet(world, c, day); if (c._done) return; }   // ★[T1104] 길 위 만남(호스트 문이 꽂힌 판만 · 끔 = 이 줄 무동작) — 행상이 길에서 죽었으면 그 캐러밴은 여기서 끝
    if (c.basket) return;   // ★[T1136] 바구니 캐러밴 — 도착 · 집 도착은 사건 처리기(`basketFlush`)가 몸이 닿은 시각대로 치른다(여기선 위 길 위 만남만 · 끔 = 바구니 없음 = 무동작)

    // ★★[T533] 경계 칸에 서는 날(스텁이 목적지) — 몸과 기록이 함께 넘어간다(`_xzCross` 가 없는 캐러밴은 이 갈래를 안 탄다 = 종전).
    if (c._xzCross && c.state === 'outbound' && c.to && c.to._xz && caravanBodyDue(world,c,'outbound',day>=c._xzCross.day)) {
      if (_xzOn(world)) _xzHandOff(world, c, day); else _xzBounce(world, c, day);
    }

    else if (c.state === 'outbound' && caravanBodyDue(world,c,'outbound',day>=c.arriveDay)) {
      if (c._xzHome) { if (!_t1030Hold(world, c) && !_t1321Hold(world, c)) _xzArriveLoop(world, c, day); }   // ★[T525·T533] 이웃 존 캐러밴의 도착(이 존 몫을 걸어 왔다 · 우회 뒤 도착도 여기) · ★[T1030] 켬 + 호스트 전이면 하루 미룸(끔 = 종전) · ★[T1321] 끈 판 안전망(끔 = 종전)
      else _caravanArrive(world, c, day);
    }

    // ★★[T533] 이웃 존 캐러밴의 귀환 구간 — 집은 스텁이라 이 존 곳간에 넣지 않는다: 제 몫을 걸어 경계 칸에 선 날 집 존으로 넘긴다.
    else if (c._xzHome && c.state === 'inbound') {
      if (c._xzBack && caravanBodyDue(world,c,'inbound',day>=c._xzBack.day) && !_t1030Hold(world, c) && !_t1321Hold(world, c)) _xzHandBack(world, c, day, c._xzRow || null, c._xzBack.remain);   // ★[T1030] 켬 + 호스트 전이면 하루 미룸(끔 = 종전) · ★[T1321] 끈 판 안전망(끔 = 종전)
    }

    else if (c.state === 'inbound' && !c._t707 && caravanBodyDue(world,c,'inbound',day>=c.returnArriveDay)) {   // ★[T707] 정산 전 장은 귀환을 안 닫는다(머리에서 정산되니 실제로는 안 닿는다 · 끔이면 `_t707` 없음 = 종전)
      // ★[de-abstract] 약탈 (귀환) = per-entity 실전투: 왕복 같은 길목 갱 vs 호위+상인 · ★[T1104] 만남 문이 꽂혔으면 길 위에서 치른 몫만(`_raidMeet` · 끔 = 종전 글자)
      const gangI = world.banditMeet ? null : (world.banditGang ? world.banditGang(c.from, c.to) : null);
      let inboundLoss = world.banditMeet ? _raidTaken(c, 'inbound') : _raidIn(world, c, day, gangI);
      if (c._done) return;   // 행상 사망 → 캐러밴 종료(자원 입금 X)
      if (c._t1625B) _t1625Home(world, c);   // ★[T1625] 켬 = 돌아온 틱 — 떠난 마을이 들른 마을의 그날 사정을 안다(끔 = 칸 없음 = 무동작)

      if (c._returningRes && c._returningAmt > 0) {
        _homeDepositV2(c, c._returningRes, c._returningAmt * (1 - inboundLoss), 'ret');   // ★[T1136] 이름만 올렸다(위 함수 · 값 · 차례 무변)
      }
      // ★[T206] 빈손 귀환으로 되돌아온 **둘째 화물** — 첫 품목과 같은 문법(세금은 안 붙는다: 안 판 짐이다).
      if (c._returningRes2 && c._returningAmt2 > 0) {
        const received2 = c._returningAmt2 * (1 - inboundLoss);
        if (c._returningRes2 === 'ore' && v1.foldOreMix) v1.foldOreMix(c.from, c.from.storage.ore || 0, received2, v1.oreMixOf(c.to));
        if (_LOTH) _LOTH.unload(c, 'ret2', c.from, c._returningRes2, received2);   // ★[T732]
        c.from.storage[c._returningRes2] = (c.from.storage[c._returningRes2] || 0) + received2;
        if (_LOTH) _LOTH.clearIn(c.from, c._returningRes2);
      }
      c._done = true;
    }

}
// ═══ ★★[T525] 존 경계 넘기 — 몸의 기록 둘('arrive' · 'return') · 전부 팔 켬 + 호스트가 `world.xzone` 을 꽂았을 때만 닿는다 ═══
//   기록은 호스트가 옮긴다(존 서버 = 안 문 핸드오프 · 자 = 워커 사이 전달). econ 은 `out` 에 쓰고 `inbox` 에서 읽을 뿐이다.
// 이 존 캐러밴이 경계 칸에 섰다(`_xzCross`) 또는 스텁에 닿았다(T525 뼈대 · `split` 없음) — 몸을 넘긴다.
//   짐은 **출발 때 그대로**(약탈은 도착 존이 도착 때 정한다 · 같은 존과 같은 시점). ★[T533] 남은 일수·돌아올 일수·경계 칸을 싣는다.
function _xzHandOff(world, c, day) {
  const X = world.xzone, xc = c._xzCross || null;
  const _m = {
    kind: 'arrive', id: c.id, fromZone: X.zone, toZone: c.to.zone, to: c.to.name,
    home: xzoneSnapshot(c.from, day, true),   // 집 값표 — 같은 존 도착이 그날 `computeShadowPrices(c.from)` 로 보는 그것(도착 존은 도착일 스텁이 있으면 그것을 쓴다)
    giveRes: c.giveRes, giveAmt: c.giveAmt, giveRes2: c.giveRes2 || null, giveAmt2: c.giveAmt2 || 0, pFrom2: c.pFrom2_at_depart || 0,
    pFrom: c.pFrom_at_depart, pTo: c.pTo_at_depart, returnRes: c.returnRes || null,
    distance: c.distance, travelDays: c.travelDays, escort: c.escort, rerouted: c._rerouted || 0,
    remain: Math.max(0, c.arriveDay - day), returnDays: c.travelDays,   // ★[T533] 남은 일수만(받는 존이 제 날에 더한다) · 돌아오는 길(거리 대칭)
    fHome: xc ? xc.f : null, ptPeer: xc ? xc.ptPeer : null,              // ★[T533] 길 중 집 존 몫 · 경계 칸(받는 존 로컬 px — 몸을 세울 자리)
    ptHome: xc ? xc.ptLocal : null,                                      // ★[T533] 같은 경계 칸의 집 존 로컬 px(되짚어 돌아올 때 몸이 설 자리)
  };
  //   ★[T748] 짐 레코드가 기록에 실려 간다(받는 존이 그 캐러밴에 다시 싣는다 · 이 존 짐 줄은 'return' 이 올 때까지 그대로 — 못 넘기면 경계 되돌림이 쓴다) · 끄면 칸이 안 선다
  if (_LOTH && _LOTH.xzOut) { const L = _LOTH.xzOut(c); if (L) _m.lots = L; }
  X.out.push(_m);
  c.state = 'xzone'; c._xzSentDay = day;   // 상인은 계속 묶여 있다(`_tradingUntil` 무변) · 'return' 이 올 때까지 이 존은 이 몸을 안 건드린다
}
// 스텁이 목적지인데 넘길 문이 없다(팔 끔 · 호스트 없음) — 짐을 집으로 되돌린다(빈손 귀환과 같은 뜻 · 질량 보존).
//   ★[T533] 경계까지 걸었으면 걸어 온 만큼 되걷는다(`_xzCross.leg`) · 아니면 여정 일수(T525 뼈대).
function _xzBounce(world, c, day) {
  if (_LOTH) _LOTH.bounce(c);   // ★[T732]
  c._returningRes = c.giveRes; c._returningAmt = c.giveAmt;
  if (c.giveRes2 && c.giveAmt2 > 0) { c._returningRes2 = c.giveRes2; c._returningAmt2 = c.giveAmt2; }
  c._abandoned = true; c.state = 'inbound';
  c.returnArriveDay = day + ((c._xzCross && c._xzCross.leg) || c.travelDays || 1);
}
// 이웃 존 캐러밴을 이 존에서 치렀다 — 몸을 집 존으로 돌려보낸다(되사 온 짐 · 도착 존의 델타 · 그 도착 행).
//   ★[T533] `remain` = 경계 칸에서 집까지 남은 일수(없으면 이 마을→집 전 구간 = T525 뼈대).
function _xzHandBack(world, c, day, row, remain) {
  const X = world.xzone;
  const d = c.to ? _xzDist(world, c.to, c.from) : Infinity;
  const dist = (typeof d === 'number' && isFinite(d)) ? d : (c.distance || 0);
  const rem = (remain != null) ? remain : travelDaysForDistance(dist);
  const _m = {
    kind: 'return', id: c._xzHome.id, fromZone: X.zone, toZone: c._xzHome.zone, lastTo: c.to ? c.to.name : null,
    returningRes: c._returningRes || null, returningAmt: c._returningAmt || 0,
    returningRes2: c._returningRes2 || null, returningAmt2: c._returningAmt2 || 0,
    abandoned: !!c._abandoned, traderDead: !!c._xzTraderDead, escKilled: c._xzEsc || 0, rerouted: c._rerouted || 0,
    tradeStats: Object.assign({}, (c.from && c.from.tradeStats) || {}),
    distance: dist, returnDays: rem, remain: rem,   // ★[T533] 남은 일수만(집 존이 제 날에 더한다)
    ptPeer: c._xzBack ? c._xzBack.ptPeer : null,   // ★[T533] 경계 칸(집 존 로컬 px — 몸을 세울 자리)
    row: row ? Object.assign({}, row) : null,
  };
  if (_LOTH && _LOTH.xzOut) { const L = _LOTH.xzOut(c); if (L) _m.lots = L; }   // ★[T748] 되사 온 짐 · 안 판 짐의 레코드(끄면 칸이 안 선다)
  X.out.push(_m);
  c._done = true; c._xzHandedBack = true;
}
// 이웃 존 캐러밴이 이 존 마을에 닿았다(도착일 · 우회 뒤 도착도) — 같은 도착 함수 → 팔고 산 뒤 돌아가는 길을 적는다.
function _xzArriveLoop(world, c, day) {
  _xzFreshHome(world, c, day);   // ★[T533] 집 값표 = 도착일 스텁(있으면) — 같은 존 도착이 그날 집 값을 보는 것과 같게
  const n0 = world.tradeLog.length;
  _caravanArrive(world, c, day);
  if (c.state === 'outbound' && !c._done) return;   // 우회 — 이 존 안에서 한 구간 더(몸은 이 존에 있다)
  const row = world.tradeLog.length > n0 ? world.tradeLog[world.tradeLog.length - 1] : null;
  if (row) { row.xzone = c._xzHome.zone; c._xzRow = row; }
  if (c._done) { _xzHandBack(world, c, day, row, 0); return; }   // 상인이 죽었다 — 짐 전손(같은 존 약탈과 같은 끝 · 걸을 몸이 없다)
  // ★[T533] 돌아가는 길 — 이 마을→집 걸음 일수 중 이 존 몫을 걸어 경계 칸에 선 날 넘긴다(호스트 `split` 이 없으면 지금 = T525 뼈대).
  //   합친 길이 없는 쌍(우회로 먼 마을에 닿았다 — 정본 A* 예산 밖)은 **넘어온 경계 칸으로 되짚는다**(몫 = 1 − 집 몫).
  const R = travelDaysForDistance(_xzDist(world, c.to, c.from));
  const X = world.xzone;
  let sp = (X && typeof X.split === 'function') ? X.split(c.to, c.from) : null;
  if (!sp && c._xzPt) sp = { fLocal: (c._xzFHome != null) ? 1 - c._xzFHome : null, ptLocal: c._xzPt, ptPeer: c._xzPtHome || null };
  const leg = sp ? _xzLeg(R, sp.fLocal) : 0;
  c._xzBack = { day: day + leg, leg, remain: R - leg, ptLocal: sp ? (sp.ptLocal || null) : null, ptPeer: sp ? (sp.ptPeer || null) : null };
  c.returnArriveDay = c._xzBack.day;   // 이 존 안의 귀환 = 경계 칸까지(몸의 귀환 구간이 이 날에 닿는다)
  if (leg === 0 && !(T1030_XZ_MARKET && c._mktD === day)) _xzHandBack(world, c, day, row, c._xzBack.remain);   // ★[T1030] 켬 — 장이 선 날은 안 적는다(귀환 갈래가 정산 뒤에 · 끔 = 종전)
}
// 이웃 존 캐러밴이 넘어왔다('arrive') — 집 마을은 스텁(값표·델타), 목적지는 이 존의 진짜 마을.
//   ★[T533] 남은 일수만큼 이 존 몫을 걷는다(state 'outbound' · 도착일에 `_xzArriveLoop`). 기록이 한 경계 늦게 닿았으니 하루를 뺀다.
//   id 는 집 존 이름을 붙인 글자(`xz:<존>:<id>`) — 이 존의 캐러밴 번호와 안 겹친다(몸 표의 열쇠 · 호스트가 같은 열쇠로 몸을 세운다).
function _xzArrive(world, r, day) {
  const to = world.villages.find((v) => v.name === r.to) || null;
  const from = xzoneStub(r.home, r.fromZone, { _xzDay: day });
  const rem = Math.max(0, (r.remain != null ? r.remain : 0) - 1);
  const ret = (r.returnDays != null ? r.returnDays : (r.travelDays || 0));
  const c = {
    id: 'xz:' + r.fromZone + ':' + r.id, trader: null, from, to,
    giveRes: r.giveRes, giveAmt: r.giveAmt, giveRes2: r.giveRes2 || null, giveAmt2: r.giveAmt2 || 0, pFrom2_at_depart: r.pFrom2 || 0,
    pFrom_at_depart: r.pFrom, pTo_at_depart: r.pTo, returnRes: r.returnRes || null,
    distance: r.distance, escort: r.escort, travelDays: r.travelDays,
    departDay: day, arriveDay: day + rem, returnArriveDay: day + rem + ret,
    state: 'outbound', _rerouted: r.rerouted || 0, _xzHome: { zone: r.fromZone, id: r.id },
    _xzPt: r.ptPeer || null, _xzPtHome: r.ptHome || null, _xzFHome: (r.fHome != null) ? r.fHome : null,   // 넘어온 경계 칸(이 존 · 집 존 px) · 길 중 집 몫
  };
  if (_LOTH && _LOTH.xzIn && r.lots) _LOTH.xzIn(c, r.lots);   // ★[T748] 넘어온 짐 레코드(끄면 무동작)
  if (!to || !to.npcs || to.npcs.length === 0) {   // 그 마을이 없다(사라졌다 · 인구 0) — 경계에서 짐을 되돌린다(걸어 온 만큼 되걷는다)
    if (_LOTH) _LOTH.bounce(c);   // ★[T748] 안 판 짐이 그대로 돌아간다(give → ret)
    c._returningRes = c.giveRes; c._returningAmt = c.giveAmt;
    if (c.giveRes2 && c.giveAmt2 > 0) { c._returningRes2 = c.giveRes2; c._returningAmt2 = c.giveAmt2; }
    c._abandoned = true; c.state = 'inbound';
    c._xzBack = { day, leg: 0, remain: (r.remain != null) ? Math.max(0, ret - r.remain) : ret, ptLocal: r.ptPeer || null, ptPeer: r.ptHome || null };
    _xzHandBack(world, c, day, null, c._xzBack.remain);
    return;
  }
  world.caravans.push(c);   // 이 존 몫을 걷는다 — 도착일(오늘이면 이 날 루프가 곧 치른다)
}
// 이 존 캐러밴이 돌아왔다('return') — 델타를 집에 들이고 inbound 로 이어 받는다(입금·귀환 약탈은 종전 갈래).
//   ★[T533] 남은 일수에서 한 경계 늦게 닿은 하루를 뺀다(같은 존 교역과 같은 여정 길이).
function _xzReturn(world, r, day) {
  let c = null;
  for (const x of (world.caravans || [])) if (x.id === r.id && x.state === 'xzone' && !x._done) { c = x; break; }
  if (!c) return;   // 이 존이 재부팅해 몸을 잊었다 — 호스트 몫(회부)
  if (r.escKilled > 0) _killWarriors(c.from, r.escKilled);
  if (c.from.tradeStats && r.tradeStats) for (const k in r.tradeStats) c.from.tradeStats[k] = (c.from.tradeStats[k] || 0) + (+r.tradeStats[k] || 0);
  if (r.row) world.tradeLog.push(Object.assign({}, r.row, { xzone: r.fromZone }));   // 집 장부도 그 도착을 본다(되사 온 물건의 '처음 들어옴')
  if (r.traderDead) { killTrader(c, c.from); return; }   // 도착 존에서 상인이 죽었다 — 짐 전손(같은 존 약탈과 같은 끝)
  if (_LOTH && _LOTH.xzIn && r.lots) _LOTH.xzIn(c, r.lots);   // ★[T748] 돌아온 짐 레코드(이웃 존이 되사 온 것 · 안 판 것 — 이 캐러밴의 짐 줄을 갈아 끼운다 · 끄면 무동작)
  c._returningRes = r.returningRes; c._returningAmt = r.returningAmt;
  if (r.returningRes2 && r.returningAmt2 > 0) { c._returningRes2 = r.returningRes2; c._returningAmt2 = r.returningAmt2; }
  if (r.abandoned) c._abandoned = true;
  const rem = Math.max(0, (r.remain != null ? r.remain : r.returnDays) - 1);
  c.distance = r.distance; c.travelDays = rem;
  c.state = 'inbound'; c.returnArriveDay = day + rem;
  c._xzBackPt = r.ptPeer || null;   // ★[T533] 몸이 넘어온 경계 칸(이 존 로컬 px) — 호스트가 몸을 세운 자리
}
function _xzInbox(world, day) {
  const recs = world.xzone.inbox.splice(0);
  for (const r of recs) {
    if (r.kind === 'arrive') _xzArrive(world, r, day);
    else if (r.kind === 'return') _xzReturn(world, r, day);
  }
}

// === 계절·날씨·풍흉 토지 multiplier ===
//   v.land를 매 tick 원본 × season × weather × yearShock 로 임시 설정 후 tickVillage 호출, 끝나면 복원.
function applyLandModifiers(v, season, world) {
  if (!v._origLand) v._origLand = { ...v.land };
  const orig = v._origLand;
  const sm = SEASON_MULT[season] || {};
  // 마을 단위 날씨 (있으면)
  const wMult = (v._weather && v._weather.untilDay >= world.day) ? v._weather.mult : null;
  // 마을 단위 풍년/흉년 (있으면)
  const yMult = (v._yearShock && v._yearShock.untilDay >= world.day) ? v._yearShock.mult : null;
  const mult = (k) => (sm[k] || 1) * (wMult ? (wMult[k] || 1) : 1) * (yMult ? (yMult[k] || 1) : 1);
  v.land = {
    ...orig,  // size, baseSize 등 비-multiplier 속성 보존 (이거 빠지면 jobCapacity NaN → 인구 즉사)
    fertility: orig.fertility * mult('fertility'),
    water: orig.water * mult('water'),
    game: orig.game * mult('game'),
    wood: orig.wood * mult('wood'),
    stone: orig.stone * mult('stone'),
    ore: orig.ore * mult('ore'),
  };
}
function restoreLand(v) {
  if (v._origLand) {
    // v2 r12: tickVillage 중 v.land.size·baseSize가 영토확장으로 변경됐을 수 있음.
    //   restore 시 변경된 size를 _origLand에 영구 반영.
    const currentSize = v.land.size;
    const currentBaseSize = v.land.baseSize;
    v._origLand.size = currentSize;
    v._origLand.baseSize = currentBaseSize;
    v.land = v._origLand;
  }
  v._origLand = null;
}

// === 자원 부패 (보유 비용) — v2 r8: stock 비례식 ===
//   비축이 target × 10 이하면 baseRate 그대로.
//   초과분은 비례 가속 (쥐·곰팡이·도둑 자연 효과).
//   결과: 1000일치 비축 마을은 1년에 거의 다 부패 → 자연 sink.
// ★부패성 식량은 과잉 시 빨리 상함(곡식 rot) — excess 임계를 낮게(target×2 ≈ 60일치). 내구재(도구·무기)는 ×10 유지.
const DECAY_EXCESS_MULT = { food: 2, meat: 2, fish: 2, cooked_food: 2, fruit: 2, vegetable: 2, mushroom: 2, hide: 4,   // ★hide xm은 4 유지(3 시도는 base 0.0015와 세트로 s505 붕괴 — 절충안은 base만 0.001)
  stone: 8, ore: 3, wood: 8, wheat: 4, rice: 4, barley: 4,
  // ★유령 박멸(§9): 유기 부산물 더미는 빨리 삭음(벌레·풍화·굳음 — hide 4 선례). 반유령 재고의 글럿 평형을 실사용 수준으로 하향.
  bone: 3, feather: 3, resin: 3, leather: 4, fur: 4, hemp: 4, ramie: 4, seaweed: 3, clay: 6, oak_log: 4, pine_log: 4 };   // ★모시(2026-07-13): 유기 섬유 더미 삭음(hemp 4 동형)
// ★옹기(유령 박멸·§9 손실 절약형): 진흙(광부 부산물)을 매일 소비(가구 장독 빚기·깨진 독 갈기 — 가내수공, 신규 직업 없음)
//   → 충족률 EMA(v._potteryR) → 부패성 식량 부패율 ×(1−0.3×충족) — 소비의 대가가 실물 손실 감소(밀폐 저장).
//   수요 하드코딩 아님(가격 항 없음): 공급 없으면 현행 부패 그대로(페널티 없음), 있으면 절약. 진흙 없는 마을엔 수입 유인 창발.
if(T1188_ORE_SPLIT)for(const k of OreGoods.ids)DECAY_EXCESS_MULT[k]=DECAY_EXCESS_MULT.ore;
const CLAY_DAILY_PC = 0.02;        // 1인당 일일 진흙(장독 유지 — 광산촌 부산물 흐름 스케일)
const POTTERY_DECAY_SAVE = 0.3;    // 완전 충족 시 부패 −30%(질그릇 밀폐 — 상한)
const POTTERY_FOODS = { food: 1, cooked_food: 1, fish: 1, meat: 1, fruit: 1, vegetable: 1, mushroom: 1, wheat: 1, rice: 1, barley: 1 };
// ★★[T1742 2026-12-07 · 지시 T1742 · S16 T1729 · T1740 표] 손잡이 `T1742_CROP_ROT`(끔 기본 · `'1'` 만 켬 · 끔 = 종전 바이트) — **밭 작물은 쌓인 양으로 더 빨리 안 썩는다.**
//   아래 과잉 가속(곳간 ÷ (목표 × xm) − 1 만큼 율 × (1 + 5 × 과잉))은 "쓰지도 않으면서 쌓인 것"을 깎는 장치다. 한 해 한 번 거두는 밭 작물은 다음 거둠까지
//     쌓아 두는 것이 쓰임이라(밭 세계 1020 판: 썩음 ÷ 거둠 콩 67 % · 보리 36 % · 밀 31 % — 콩은 한 사람 9날치부터 가속 · 보고 T1729 §3 · T1740 §1) 그 항을 걷는다.
//   켬 — 밭 작물 품목(작물 표 청동기 묶음의 곡식 · 콩 갈래 · 박 · 들깨)은 과잉 0(기본 율 × 옹기 몫만). `DECAY_V2` 에 칸이 없던 새 작물 여섯은
//     가까운 품목의 있는 기본 율을 그대로 받는다(피 · 율무 · 조 = 기장 · 팥 · 들깨 = 콩 · 박 = 채소 — 새 수 0). 작물이 아닌 품목(food · 물고기 · 고기 · 나무 …)은 그대로.
//   기본 율 값(0.001 ~ 0.0012/날 · 한 해 30 ~ 35 %)은 안 바꾼다(고증 조사는 따로).
const T1742_CROP_ROT = (typeof process !== 'undefined' && process.env && process.env.T1742_CROP_ROT === '1');
const T1742_CROPS = { soybean: null, sorghum: null, millet: null, barley: null, wheat: null, rice: null,
  barnyard_millet: 'millet', adlay: 'millet', foxtail_millet: 'millet', azuki: 'soybean', perilla: 'soybean', gourd: 'vegetable' };   // 품목 → 기본 율을 받을 품목(null = 제 칸)
if (T1742_CROP_ROT) for (const [k, p] of Object.entries(T1742_CROPS)) if (p && DECAY_V2[k] == null && DECAY_V2[p] != null) DECAY_V2[k] = DECAY_V2[p];
function tickDecay(v) {
  const _t52r = v1.T1452_LEDGER ? v1.totalFoodEquivalent(v) : 0;   // ★[T1452] 썩음 앞 곳간(그날 썩은 식량 = 차 · 끔 = 무동작)
  if(T1188_ORE_SPLIT)v1.migrateOre(v);
  const N = v.npcs.length || 1;
  // 옹기: 진흙 흐름 소비 → 충족률 EMA(~50일 관성 — 독은 한 번 빚으면 오래감)
  const _cNeed = N * CLAY_DAILY_PC;
  const _cTake = Math.min(v.storage.clay || 0, _cNeed);
  if (_cTake > 0) { v.storage.clay -= _cTake; v1._cons(v, 'clay', _cTake); }   // ★flow-EMA(옹기 진흙)
  v._potteryR = v._potteryR === undefined ? (_cNeed > 0 ? _cTake / _cNeed : 0) : 0.98 * v._potteryR + 0.02 * (_cNeed > 0 ? _cTake / _cNeed : 0);
  const _potMul = 1 - POTTERY_DECAY_SAVE * Math.min(1, v._potteryR);
  // ★[2026-08-03e 재민 확정 (마) 성립 조건] 창설 대기 마을(founder && 인구 0)은 **과잉재고
  //   가속(excess 항)을 면제**한다 — 그 가속은 살아 있는 경제의 글럿(쓰지도 않으면서 쌓인 것)을
  //   깎는 장치인데, 첫 주민을 기다리는 곳간은 글럿이 아니라 **바로 그 용도**다. 기본 부패율은
  //   그대로 적용된다(식량은 여전히 천천히 썩는다). 인구 1 이 서는 순간 일반 규칙으로 복귀.
  //   면제가 없으면 목표재고 ~1 인 빈 마을에서 rate 가 클램프(0.95)에 붙어 하루 95%씩 썩고,
  //   회복 창(day%50)까지 문턱 15 를 못 버틴다 — E2E 실측: 82.4 → 4.1(하루 만에).
  const _founding = !!(v.founder && v.npcs.length === 0);
  // ★★[T726] 켬 — 과잉부패의 목표도 결정층 함수 하나(`_targetV2` — 보유 수요 `N × util × 1.2` 없음 · 다양성 · 유효수요 상한 포함).
  //   끔 = 아래 종전 식(main 비트). 문맥(자본재 커버리지)은 이 마을 부패 앞에서 한 번.
  const _t726 = T726_ONE_TARGET ? _targetCtxV2(v) : null;
  for (const [r, baseRate] of Object.entries(DECAY_V2)) {
    const s = v.storage[r] || 0;
    if (s <= 0) continue;
    // ★[T803] 부패는 한 길 — 곳간 장부가 그 칸의 썩음을 맡으면(호스트 훅 `decaySkip` · 서버 `T789_DISCARD` 켬일 때만 선다) 일일 부패는 그 칸을 건너뛴다.
    //   훅이 없으면(랩 · CLI · 끈 서버 · `T789` 끔) 이 줄은 무동작(비트 동일).
    if (_LOTH !== null && _LOTH.decaySkip && _LOTH.decaySkip(v, r)) continue;
    let target;
    if (_t726) target = _targetV2(v, r, _t726).target;
    else {
    const subs = (SUBSISTENCE_PER_NPC[r] || 0) * N;
    const util = (T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1);
    const flowT = subsGuard(r, 'price') ? 0 : ((v._consEMA || {})[r] || 0) * 30;   // ★flow-EMA(동기 계약·subs 가드) — 롱테일 작업 재고는 과잉부패에서 보호
    const buffer = N * (util * 1.2);
    const derivT = v1.derivedInputTarget ? v1.derivedInputTarget(v, r) : 0;   // ★[2026-08-02f ①-2] 동기 계약
    const buildT = v1.buildInputTarget ? v1.buildInputTarget(v, r) : 0;   // ★[T1213] 동기 계약(결정층 `_targetV2` 와 같은 항)
    target = _fishTarget(v,r,Math.max(_t1725Subs(v, r, subs), buffer, flowT, derivT) + buildT);   // ★[T1493 · 족보 935] 부패 목표도 결정층 · 정산과 같은 한 함수(동기 계약 · 끔 = 30 그대로)
    }
    // excess: target × mult 초과분은 비례 가속(쥐·곰팡이·도둑). 부패성 식량은 mult 낮아 ~60일에서 cap.
    const xm = DECAY_EXCESS_MULT[r] || 10;
    if (r === 'wood' && v1.T1650_WOOD_VALUE) v._t1665Dec = [Math.max(1, target * xm), baseRate];   // ★[T1665 가] 켬 = 순값 S* 가 읽는 이 식의 문턱 · 기본 율(끔 = 무동작)
    const excess = (_founding || (T1742_CROP_ROT && Object.prototype.hasOwnProperty.call(T1742_CROPS, r))) ? 0 : Math.max(0, s / Math.max(1, target * xm) - 1);   // ★[T1742] 켬 = 밭 작물은 과잉 0(위 머리말)
    // ★★[2026-08-03e 곳간 음수 수리 — 재민 검증 세션 실측] rate 는 **1을 못 넘는다.**
    //   부패는 있는 것보다 많이 못 썩는다 — 그런데 이 줄이 무클램프라, 목표재고가 ~1인
    //   마을(인구 0 플레이어 마을)에 큰 재고를 넣으면 excess≈s−1 → rate>1 → s×(1−rate)<0.
    //   실측(probe): fruit 202.43 → −103.68 (rate 1.512 — E2E 의 "곳간 음수 −45~−69"의 원인).
    //   회부_인구0마을_곳간음수.md 의 "econ 결백" 판정은 면죄 하네스가 빈 마을에 **재고를 안
    //   넣어서** 생긴 오판이었다(s≤0 이면 이 루프를 건너뛴다). NPC 마을은 목표재고(subs×30 등)가
    //   커서 rate 가 1 근처에 못 간다 — 클램프는 그 세계에서 no-op 이고(회귀 비트 동일로 검증),
    //   과잉재고의 "최대 속도"는 하루 95% 손실로 남는다(쥐·곰팡이도 하루아침에 전부는 못 먹는다).
    const rate = Math.min(0.95, baseRate * (1 + excess * 5) * (POTTERY_FOODS[r] ? _potMul : 1));
    if (v1.T1545_JOB_SCALE) v1.t1637Note(v, 'D', r, s * rate);   // ★[T1637] 켬 = 썩은 양(끔 = 무동작)
    v.storage[r] = s * (1 - rate);
  }
  if (v1.T1452_LEDGER) v1.t1452Rot(v, _t52r - v1.totalFoodEquivalent(v), _t52r);   // ★[T1452] 그날 썩은 식량 · 그때 곳간(앞날 장부의 썩음 율 · 끔 = 무동작)
}

// === 날씨 단기 이벤트 (매 day 작은 확률) ===
//   가뭄/폭풍/풍요 등 7~14일 짜리.
const WEATHER_KINDS = [
  { name: '🌵가뭄', mult: { fertility: 0.65, water: 0.7 }, days: [7, 14] },
  { name: '⛈️폭풍', mult: { fertility: 0.85, water: 1.2, game: 0.75, wood: 0.7 }, days: [3, 7] },
  { name: '🌈풍요', mult: { fertility: 1.25, game: 1.2 }, days: [5, 10] },
  { name: '🌫️안개', mult: { game: 0.7, water: 1.1 }, days: [4, 8] },
];
if (v1.T1437_SEEN || v1.T1452_LEDGER) v1.t1437Drought(WEATHER_KINDS);   // ★[T1437] 켬('seen') = 새 마을 여유분 = 이 표의 가장 긴 가뭄 날(끔 = 이 줄 무동작) · ★[T1452] 'ahead' 도 같은 수
function tickWeather(world, day) {
  // v2 r7: 마을마다 독립 phase로 다양화 — 좌표를 seed offset으로 사용해 동조화 방지.
  for (let i = 0; i < world.villages.length; i++) _weatherRollOne(world.villages[i], day);
}
// ★[T761] 마을 하나의 날씨 굴림(종전 `tickWeather` 고리 몸통 그대로 — 끔 = 고리가 이 함수를 차례대로 부른다 · 같은 글자 · 같은 차례)
//   켬(`T761_LOCAL_CLOCKS` 의 `wx`)이면 머리에서 안 굴리고 마을 조각(`P.village` — T731 켬이면 그 마을 현지 자정)에서 굴린다.
const T761_WX = !!(((() => { try { return require('../server/zone-config'); } catch (e) { return null; } })() || {}).T761_CLOCKS || {}).wx;
function _weatherRollOne(v, day) {
  {
    if (v._weather && v._weather.untilDay >= day) return;
    // 마을마다 다른 phase로 trigger 결정 — index 기반 분산
    if (v1.useVillageStream) v1.useVillageStream(v);   // ★[T731] 켬 = 그 마을 흐름(끔 = 무동작)
    const triggerRoll = v1.srand();
    if (triggerRoll < 0.015) {
      // 종류·기간도 마을마다 독립 (다음 srand 호출 — 마을 index에 따라 누적적으로 다름)
      const wk = WEATHER_KINDS[Math.floor(v1.srand() * WEATHER_KINDS.length)];
      const dur = wk.days[0] + Math.floor(v1.srand() * (wk.days[1] - wk.days[0] + 1));
      v._weather = { name: wk.name, mult: wk.mult, untilDay: day + dur };
      if (v.npcs.length >= 20) {
        console.log(`  ${wk.name} Day ${day}: ${v.name} (${dur}일)`);
      }
    }
    if (v1.useVillageStream) v1.useVillageStream(null);
  }
}

// === 풍년/흉년 (계절 시작 시 random 마을) ===
function tickYearShock(world, day) {
  // 가을 시작 (day%365==180)에 풍년/흉년 결정
  if (CAL.ON ? !(seasonOf(day) === 'autumn' && seasonOf(day - 1) !== 'autumn') : (day % 365 !== 180)) return;   // ★[T570] 켬 = 가을 첫날(9월 1일)
  const _shockDays = CAL.ON ? CAL.seasonLen(day) : 90;   // ★[T570] 그 가을의 길이(켬 91 · 끔 = 옛 90 글자 그대로)
  for (const v of world.villages) _yearShockOne(v, day, _shockDays);
}
// ★[T792] 마을 하나의 풍흉 굴림(종전 `tickYearShock` 고리 몸통 그대로 — 끔 = 고리가 이 함수를 차례대로 부른다 · 같은 글자 · 같은 차례).
//   켬(`T761_LOCAL_CLOCKS` 의 `wx`)이면 날씨 굴림과 함께 **마을 조각**에서 굴린다 — 그 마을 흐름 안 차례가 끔과 같다(날씨 → 풍흉 → 마을 몸 ·
//   T761 보고 §3-2 의 가을 첫날 차례 바뀜 없앰 · 회부 ⓐ — 재민 10-13 캐논 "마을 정산은 현지 00:00" 의 같은 갈래).
function _yearShockDay(day) { return !(CAL.ON ? !(seasonOf(day) === 'autumn' && seasonOf(day - 1) !== 'autumn') : (day % 365 !== 180)); }
function _yearShockOne(v, day, _shockDays) {
  {
    if (v1.useVillageStream) v1.useVillageStream(v);   // ★[T731] 켬 = 그 마을 흐름
    const roll = v1.srand();
    if (v1.useVillageStream) v1.useVillageStream(null);
    if (roll < 0.15) {
      v._yearShock = { name: '🌾풍년', mult: { fertility: 1.3, game: 1.15 }, untilDay: day + _shockDays };
      console.log(`  🌾 Day ${day}: ${v.name} 풍년 (가을~겨울)`);
    } else if (roll < 0.27) {
      v._yearShock = { name: '☠️흉년', mult: { fertility: 0.7, game: 0.85 }, untilDay: day + _shockDays };
      console.log(`  ☠️ Day ${day}: ${v.name} 흉년 (가을~겨울)`);
    }
  }
}

// =============================================================================
// 5. world tick — v1 tickVillage 재사용, trade·caravan만 교체
// =============================================================================
// ★★[T513 2026-09-29] **하루 틱을 순서 그대로 나눈 조각** — econ 정본은 이 한 벌이다(사본 0).
//   `tickWorldV2` 는 이 조각을 차례로 부른다(아래) — 조각 사이에 아무 일도 없으면 종전과 **글자 그대로 같은 계산**이다.
//   서버(`server/villages.js _openDayJobs`)는 손잡이 `T513_DAY_SLICE` 를 켜면 이 조각을 **하루 마감 조각 목록**에 하나씩 얹어
//   여러 프레임에 흘린다(마을 51곳의 결산이 한 덩어리 140~600ms 로 이벤트 루프를 잡던 자리 — T486 · T513).
//   ⚠마을 간 결합(교역 · 캐러밴 · 회복)은 각각 **통째로 한 조각**이다(쪼개면 정합이 깨진다 — T1 규약).
//   ⚠`village(v)` 는 그 마을만 만진다(전역 쓰기 0 — 날씨·해 흉풍은 `head` 에서 이미 정해졌다).
function tickWorldV2Parts(world) {
  let season = null, useSeason = false;
  const P = {
    head() {
      world.day += 1;
      if (_t707On(world)) settleMarketsV2(world);   // ★[T707] 어제 선 장의 떠날 때 정산 — 날을 올린 **바로 뒤**(마을 틱 앞 · 교역 기록의 날 = 장부에 든 날 · 끔 = 이 줄 무동작)
      basketFlush(world, world.day, false);   // ★[T1136] 지난 하루 사이(날 경계 앞) 몸이 닿은 바구니 사건을 시각 차례로 — 바구니 캐러밴이 없으면 훑기만 한다(끔 = 무동작 · 서버 호스트는 몸 시계로 미리 치르고 남은 것만 여기)
      v1.processEvents(world, world.day);
      // DEBUG flags — 각 효과 on/off
      if (world._dbg?.weather !== false && !T761_WX) tickWeather(world, world.day);   // ★[T761] 켬(wx) = 마을 조각에서
      if (world._dbg?.yearShock !== false && !T761_WX) tickYearShock(world, world.day);   // ★[T792] 켬(wx) = 마을 조각에서(날씨 굴림 뒤)
      season = seasonOf(world.day);
      useSeason = world._dbg?.season !== false;
      // ★[PM land1049 · T1188] 세계 공급 캐시(`_worldStockOf`)를 **머리에서** 세운다 — 원석 광물별 켬이면 마을 조각 안에서 값표를 묻는 길이 생겨,
      //   그날 처음 묻는 마을이 캐시를 세우면 앞 마을들이 이미 돈 재고로 서서 마을 차례가 값을 바꿨다(test-local-clocks 차례 뒤집기 · 13일 평원 무기 · 구리 · 납).
      //   손잡이 `T1188_HEAD_CACHE`(원석 광물별 켬일 때만 · 켬 기본 · `=0` 끔 = 이 줄 무동작 = 종전 바이트 — 끈 판 증명용).
      if (T1625_KNOWN_WORLD && Array.isArray(world.villages)) _t1625Snap(world);   // ★[T1625] 켬 = 아는 것 장부에 오늘 스냅(곳간 · 생산 버퍼 · 사람 — 값은 아래 값을 매긴 뒤) · 끔 = 무동작
      if (T1188_HEAD_CACHE && TRADABLE.length && Array.isArray(world.villages) && world.villages[0]) { world._effDemCache = null; _worldStockOf(world.villages[0], TRADABLE[0]);
        //   순수취 캐시(`netExportValue` · 이웃 값표)도 같은 까닭 — 이웃 값표를 그날 처음 묻는 순간이 마을 차례를 따라 갈렸다 → 머리에서 모든 마을 값표를 세운다(켬만).
        const C = world._nevCache = { day: world.day || 0, px: new Map(), val: new Map() };
        for (const b of world.villages) if (b && b.npcs && b.npcs.length >= 2) C.px.set(b, computeShadowPrices(b)); }
      if (T1625_KNOWN_WORLD && Array.isArray(world.villages)) _t1625Prices(world, world._nevCache && world._nevCache.day === (world.day || 0) ? world._nevCache.px : null);   // ★[T1625] 켬 = 오늘 스냅에 값표(머리 캐시가 매긴 그 표 · 없으면 매긴다) · 끔 = 무동작
    },
    village(v) {
      if (T761_WX && world._dbg?.weather !== false) _weatherRollOne(v, world.day);   // ★[T761] 켬(wx) = 그 마을 조각에서 그 마을 날씨를 굴린다(씨 = T731 마을 흐름 · 끔 = 무동작)
      if (T761_WX && world._dbg?.yearShock !== false && _yearShockDay(world.day)) _yearShockOne(v, world.day, CAL.ON ? CAL.seasonLen(world.day) : 90);   // ★[T792] 켬(wx) = 풍흉도 그 마을 조각에서(날씨 뒤 · 끔 = 무동작)
      if (v1.useVillageStream) v1.useVillageStream(v);   // ★[T731] 켬 = 이 마을의 일은 이 마을 흐름으로(끝에서 세계 흐름으로 돌려준다 · 끔 = 무동작)
      try { _villageBody(v); } finally { if (v1.useVillageStream) v1.useVillageStream(null); }
    },
  };
  function _villageBody(v) {
      if (world._dbg?.climate !== false) {
        // ★기온(2026-07-12): 야간최저 기준 한랭 스트레스(0~1) — 의복 커버리지 페널티·연료 가중·마모 가중이 소비(v1).
        const _elev = _elevKmOf(v);   // 호스트(지형층) 고도 주입 훅 — 미설치=0(해수면) 무해 · ★[T840] 다리 고도와 한 함수
        v._tempDay = temperatureAt(world.day, null, _elev);
        v._tempNight = v._tempDay - CLIMATE.diurnalAmp;
        v._coldStress = coldStressOfNight(v._tempNight);   // ★[T1565] 식은 위 함수 하나(값 무변) — 존의 플레이어 불도 같은 함수를 부른다
        if (v1.T2177_WOOD_AHEAD) { let _s = 0; for (let _t = 1; _t <= v1.T2177_WOOD_AHEAD; _t++) _s += 1 + v1.FUEL_COLD_W_T2179 * coldStressAt(world.day + _t, _elev); v._t2177Ah = _s; }   // ★[T2179] 켬 = 다가오는 H 날 (1 + 한랭 가중 × 추위) 합(같은 기온 식 · 끔 = 무동작)
        if (v1.T1148_FUEL_JOB) v._t1148Ahead = _t1148Ahead(world.day, _elev);   // ★[T1148] 다가오는 겨울 끝까지 — 같은 기온 식으로 미리 센다(끔 = 무동작)
        if (v1.T1642_WOOD_SHARE) v._t1642Ahead = v1.T1148_FUEL_JOB ? v._t1148Ahead : _t1148Ahead(world.day, _elev);   // ★[T1642 ㉰] 몫 일 지평 = 다음 겨울 끝까지(같은 기온 식 · 끔 = 무동작)
      }
      if (useSeason) applyLandModifiers(v, season, world);
      v1.tickVillage(v, world.day);
      if (useSeason) restoreLand(v);
      if (v1.fishMsyDayClose) v1.fishMsyDayClose(v);   // ★[T923] 어장 MSY 상한 — 마을 하루 마감(원래 land · 서버 `refreshFishSustain` 첫 마감과 같은 때 · 켬 기본 · `T17_MSY=0` 무동작)
      v1.adjustGuildTax(v, world.day);
      tickSubsistence(v, world.day);
      if (v1.T1196_ARTISAN_ACT && v._t1196H) v1.t1196Unhide(v);   // ★[T1196] 비켜 둔 장인 재료를 곳간에 그대로(먹기 뒤 · 썩기 앞 — 작업표가 선 마을만 · 랩 · 끔 = 칸이 없다)
      if (world._dbg?.decay !== false) tickDecay(v);
  }
  Object.assign(P, {
    trade() { tickTradeV2(world, world.day); },
    tradeSteps() { return tickTradeV2Steps(world, world.day); },   // ★[T698] 같은 교역 · 마을 하나씩(서버 하루 마감)
    caravans() { tickCaravansV2(world, world.day); },
    tail() {
      // v2 r7: 이주·강제소개 OFF — 사용자 명시 의도 (안정된 마을 7개로 서버 오픈).
      //   대신 인구 회복 보장 (작은 마을 ghost town 방지).
      // v1.tickMigration(world, world.day);  ← OFF
      // tickForceEvacuation(world, world.day);  ← OFF
      tickRecovery(world, world.day);
      for (const v of world.villages) {
        if (v.history.length > 500) v.history.splice(0, v.history.length - 500);
      }
      if (world.tradeLog.length > 5000) world.tradeLog.splice(0, world.tradeLog.length - 5000);
      // ★★[T1050] 몸 없는 랩 마을의 집 — 서버 생활층이 econ 틱 **뒤** 하는 집 네 줄(침상 · 방아쇠 · 크루 하루 · 완공)을 같은 차례로(econ 정본 `labHouseWorldDay`).
      //   `labHouseAttach` 로 붙인 마을만 돈다(서버 마을 · 안 붙인 자 · 랩 HTML = 무동작 · 손잡이 `T1050_LAB_HOUSE=0` = 무동작 = 종전 바이트).
      if (v1.labHouseWorldDay) v1.labHouseWorldDay(world);
    },
  });
  return P;
}
function tickWorldV2(world) {
  const P = tickWorldV2Parts(world);
  P.head();
  for (const v of world.villages) P.village(v);
  P.trade();
  P.caravans();
  P.tail();
}

// =============================================================================
// 6. 분석 출력
// =============================================================================
function printSummary(world, days) {
  console.log(`\n${'='.repeat(80)}`);
  console.log(`📊 economy-sim-v2 결과 — ${days}일 후`);
  console.log(`${'='.repeat(80)}\n`);

  const villages = world.villages.slice().sort((a, b) => (b.npcs.length || 0) - (a.npcs.length || 0));

  // 1) 마을별 요약
  console.log('마을              인구  좌표        토지(F/W/S/O)   storage(food/wood/stone/ore/tool)  treasury_cash');
  console.log('-'.repeat(120));
  for (const v of villages) {
    const co = v.coord ? `(${v.coord.x.toFixed(0)},${v.coord.y.toFixed(0)})` : '(?,?)';
    const land = `${v.land.fertility.toFixed(1)}/${v.land.wood.toFixed(1)}/${v.land.stone.toFixed(1)}/${v.land.ore.toFixed(1)}`;
    const sto = `${(v.storage.food || 0).toFixed(0)}/${(v.storage.wood || 0).toFixed(0)}/${(v.storage.stone || 0).toFixed(0)}/${v1.oreTotal(v).toFixed(0)}/${(v.storage.tool || 0).toFixed(1)}`;
    const cash = (v.treasury._cash || 0).toFixed(1);
    console.log(`${v.name.padEnd(16)} ${String(v.npcs.length).padStart(4)}  ${co.padEnd(12)} ${land.padEnd(14)} ${sto.padEnd(34)} ${cash.padStart(10)}`);
  }

  // 2) 마을별 shadow price (몇 자원만)
  console.log('\n📈 shadow price (자원당 마을별)');
  const priceCols = ['food', 'wood', 'stone', 'ore', 'tool', 'weapon'];
  console.log('마을              ' + priceCols.map(p => p.padStart(10)).join(' '));
  for (const v of villages) {
    const p = computeShadowPrices(v);
    const row = priceCols.map(c => (p[c] || 0).toFixed(2).padStart(10)).join(' ');
    console.log(`${v.name.padEnd(16)} ${row}`);
  }

  // 3) 거래 통계
  console.log('\n🚚 거래 통계');
  let totalTrades = world.tradeLog.length;
  let raided = world.tradeLog.filter(t => t.raided).length;
  let resVolumes = {};
  for (const t of world.tradeLog) {
    resVolumes[t.sent.res] = (resVolumes[t.sent.res] || 0) + t.sent.amt;
  }
  console.log(`  총 거래: ${totalTrades}건 (약탈: ${raided}건 = ${(raided / Math.max(1, totalTrades) * 100).toFixed(1)}%)`);
  console.log(`  활성 캐러밴: ${(world.caravans || []).length}건`);
  console.log(`  자원별 운송량: ${Object.entries(resVolumes).map(([r, v]) => `${r}=${v.toFixed(0)}`).join(' · ')}`);

  // 4) 최근 거래 10건
  console.log('\n📜 최근 거래 10건');
  const recent = world.tradeLog.slice(-10).reverse();
  for (const t of recent) {
    const buy = t.bought ? `← ${t.bought.res} ${t.bought.amt}` : '← (빈손)';
    const r = t.raided ? ' ⚠️약탈' : '';
    console.log(`  Day ${t.day} · ${t.from} → ${t.to} · ${t.sent.res} ${t.sent.amt} (p:${t.sent.pAtFrom}→${t.sent.pAtTo}) ${buy} · 거리${t.distance} 호위${t.escort} ${t.travelDays}일${r}`);
  }

  // 5) 총합
  const totalPop = villages.reduce((s, v) => s + v.npcs.length, 0);
  const alive = villages.filter(v => v.npcs.length > 0).length;
  const totalCash = villages.reduce((s, v) => s + (v.treasury._cash || 0), 0);
  console.log(`\n💡 총합: 마을 ${alive}/${villages.length} 생존 · 인구 ${totalPop} · treasury cash 총 ${totalCash.toFixed(0)}`);
}

// =============================================================================
// 6b. 순수출가 — "이 한 단위를 수출하면 손에 얼마가 남는가"
// =============================================================================
// ★★[2026-08-02c 배합↔교역 한 단위 통합 — 재민 "네가 이해한 게 맞아. 비교가 필요해. 단, 정확해야 해"]
//   `설계_배합과교역_한단위_통합.md` (가)안의 `opp(r)` 우변이다. 주조 결정(_alloyMelt)과 교역 결정이
//   **같은 단위(재화 1단위의 기대 순가치)**를 보게 만드는 접점.
//
//   ⚠산술은 `tickTradeV2` 발주 EV 의 **같은 항·같은 상수**여야 한다(근사 금지 — 재민 확정):
//       발주 EV/단위 = pTo×MARGIN×(1−TAU)×(1−기대손실) − 운반비 − pFrom×(1+TAU)
//                      └────────────── 이 부분이 순수취(netExportValue) ──────────────┘
//     마지막 항 `−pFrom×(1+TAU)` 은 **바로 그 재화의 기회비용 자체**라 여기서 빼면 이중계상이다.
//     (수출로 얻는 것과 국내에서 쓰는 것을 비교하는 게 목적이므로, 비교 대상은 '총수취'다.)
//   ⚠기대손실도 발주 EV 와 동일: 경로 위험(RAID_BASE + 도적훅 + 거리) → ×0.5, 갱이 있으면 호위 충족도 재추정.
//   ⚠후보 목적지도 동일: `_near20`(가까운 20곳) ∩ infoRange. 그래야 "실제로 팔 수 있는 곳"만 센다.
//
//   해상도: **하루 1회 산정 캐시**. tickTradeV2 자신이 `a.prices` 를 사이클당 1회 산정하고
//   그 값으로 그날 모든 발주를 결정한다(line ~569 `_priceCacheDay`). 같은 해상도를 쓴다 —
//   더 자주 재는 건 교역층보다 정밀해지는 것이라 정합이 아니라 불일치가 된다.
const FORWARD_PRICE_MARGIN_NEV = 0.95;   // ★tickTradeV2 지역상수 FORWARD_PRICE_MARGIN 과 **같은 값**이어야 한다(test-valuechain ⑥ 이 두 리터럴의 일치를 감시)
//   ★[T1313 ⓑ] room(넷째 인자 · 참) = 빈자리 갈래 — 후보 이웃 가운데 그 품목을 더 녹일 빈자리(값표 목표 − 유효 재고 · `_targetV2` 그 칸 — T1293 `_t1293Fill` 과 같은 둘)가 있는 이웃만 센다.
//     광부 한 시간 값의 넘는 몫(`_t1313Over`)만 부른다 — 교역 발주 · 주조가 부르는 종전 갈래(room 없음)는 한 줄도 안 바뀐다. 캐시 열쇠도 갈래마다 따로.
function _t1313Room(b, res) { const T = _targetV2(b, res, _targetCtxV2(b)); return T ? T.target - T.sEff : 0; }
function netExportValue(world, from, res, room) {
  if (!world || !from || !res) return 0;
  const day = world.day || 0;
  const _t1217H = t1217Hour(from), ck = _t1217H != null ? 'h' + _t1217H : day;   // ★[T1217] 켬 = 캐시 열쇠가 그 시간(시세 해상도 = 어부 · 주문과 같다) · 끔 = 그날(종전 값 그대로)
  let C = world._nevCache;
  if (!C || C.day !== ck) C = world._nevCache = { day: ck, px: new Map(), val: new Map() };
  const vk = room ? from.name + ' ' + res + ' r' : from.name + ' ' + res;   // ★[T1313 ⓑ] 빈자리 갈래는 열쇠가 따로(종전 열쇠 글자 그대로)
  if (C.val.has(vk)) return C.val.get(vk);
  const px = (b) => { let t = C.px.get(b); if (!t) { t = (_t1217H != null && t1217PricesOf(b)) || computeShadowPrices(b); C.px.set(b, t); } return t; };
  let _mv = null; const _nevMv = () => (_mv != null ? _mv : (_mv = (C.mv || (C.mv = new Map())).get(from) != null ? C.mv.get(from) : (() => { const x = lowestProducer(from, px(from), day).mv; C.mv.set(from, isFinite(x) ? x : 0); return C.mv.get(from); })()));   // ★[T1152 ②] 그날 그 마을 상인 하루 몫(끔 = 안 부른다)
  const infoR = world.infoRange || 400;
  const near = (from._near20 && from._near20.length) ? from._near20 : (world.villages || []);
  let best = 0;
  const _kn = T1625_KNOWN_WORLD && _t1625Ready(world);   // ★[T1625] 켬 = 이웃의 사람 · 값을 아는 것으로(목록은 거리 순위 그대로 · 끔 = 거짓 = 종전 줄)
  for (const b of near) {
    const _kd = (_kn && b && b !== from) ? _t1625Desc(world, from, b) : undefined;
    if (!b || b === from || (_kd !== undefined ? !(_kd && _t1625Pop(_kd) >= 2) : (!b.npcs || b.npcs.length < 2))) continue;   // 인구 2 미만은 교역 발주·수주 대상이 아니다(tickTradeV2 동일 게이트) · ★[T1625] 켬 = 아는 사람 수 · 모르는 마을은 빠진다
    if (b.isolated && day < b.isolatedUntilDay) continue;
    // ★[T329] 포위 '상태' 로 거르던 자리 — 위험은 이제 연속(위 기대손실의 위협 T)이라 여기선 안 거른다.
    if ((from._grudgeBlock && from._grudgeBlock[b.name]) || (b._grudgeBlock && b._grudgeBlock[from.name])) continue;
    const dist = v1.villageDist(from, b);
    if (dist > infoR) continue;
    const pTo = ((_kd ? _t1625Price(_kd, res) : px(b)[res]) || 0) * FORWARD_PRICE_MARGIN_NEV;   // ★[T1625] 켬 = 아는 값(끔 = 종전)
    if (!(pTo > 0)) continue;
    if (room && !(_t1313Room(b, res) > 0)) continue;   // ★[T1313 ⓑ] 빈자리 갈래 — 다 찬 이웃은 안 산다(끔 · 종전 갈래 = 이 줄 무동작)
    if (_t1449NoBuy(b, res)) continue;   // ★[T1449 사 모으는 문] 켬 · 묶음 — 칼 값이 0 인 이웃은 안 산다(수출 주조가 읽는 순수출가도 받는 마을의 같은 값 함수 · 끔 = 무동작)
    const banditX0 = world.banditRouteRisk ? (world.banditRouteRisk(from, b) || 0) : 0;
    const raidProb = Math.min(RAID_MAX, RAID_BASE + banditX0 + (dist / 100) * (world.raidPer100 || RAID_PER_100));
    let expectedLossRatio = raidProb * 0.5;
    const _t1978B = expectedLossRatio;   // ★[T1978] 갱 줄 앞(켬만 읽음)
    if (world.banditGang) {
      const _g = world.banditGang(from, b);
      if (_g && _g.n > 0) {
        const _availW = (from.counts && from.counts.warrior) || 0;
        const _escEst = Math.min(_availW, Math.ceil(_g.n * 1.5));
        const _repelP = Math.max(0, Math.min(1, (_escEst - _g.n) / Math.max(1, _g.n * 0.5)));
        expectedLossRatio = Math.max(expectedLossRatio, (1 - _repelP) * 0.6);
      }
    }
    if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, from, b, _t1978B);   // ★[T1978] 켬 = 발주 EV 와 같은 짝 장부 읽기
    const net = pTo * (1 - TAU) * (1 - expectedLossRatio) - (T1152_TC ? _t1152Tc(_nevMv(), dist, res) : (TRANSPORT_COST_PER_1000 * dist / 1000) * haulMul());   // ★말 사역(⑥) — 발주 EV 와 같은 항·같은 배수 · ★[T1152 ②] 켬 = 같은 유도식(그날 가장 값싼 생산자)
    if (net > best) best = net;
  }
  C.val.set(vk, best);
  return best;
}

// =============================================================================
// 7. main
// =============================================================================
//   ★[T1532] 그 마을이 오늘 내놓은 무기 낱개(수출 후보 `_exportCandidatesV2` 의 무기 칸 — 곳간 − 유보 · 문턱 밑이면 0 · 읽기만 · 마을 칸 0) — v1 수출 주조의
//     겪은 날(`_t1532Held`)이 이 함수로 "무기를 내놓은 날"만 센다(세계 함수 `t1532OfferFn` · 켬만 단다 · `_t1333CanExport` 와 같은 부름).
function t1532Offered(v) {
  if (!v || !v.npcs || !v.npcs.length) return 0;
  for (const c of _exportCandidatesV2({ v }, Math.max(1, v.npcs.length))) if (c.res === 'weapon') return c.surplus;
  return 0;
}
//   ★[T1333 ⓐ] 그 마을이 오늘 내보낼 수 있는 재화(수출 후보 `_exportCandidatesV2` — 읽기만 · 마을-날마다 한 번 셈 · 마을 칸 0)
const _t1333Exp = new WeakMap();
function _t1333CanExport(v, res) {
  const w = v && v._world; if (!w || !v.npcs) return true;
  let C = _t1333Exp.get(v);
  if (!C || C.day !== w.day) { C = { day: w.day, has: {} }; for (const c of _exportCandidatesV2({ v }, Math.max(1, v.npcs.length))) C.has[c.res] = true; _t1333Exp.set(v, C); }
  return !!C.has[res];
}
// ★[T1420] 세계에 다는 함수 칸 둘(값표 · 순수출가) — `createWorldV2` 가 늘 부르던 두 줄 그대로를 한 문으로 뗐다(칸 · 차례 · 값 같음).
//   랩 평형 저장본(`scripts/lib-eq-lab.js`)이 되살린 세계에 같은 문으로 다시 단다(v8 은 함수를 못 싣는다 — 사본 0).
function _attachPriceFnV2(world) {
  world.priceFn = computeShadowPrices;
}
function _attachNetExportFnV2(world) {   // ★줄 글자 그대로(test-t1333-alloy-order 미끼 `oppall` 이 이 줄을 글자로 바꾼다 — 들여쓰기 · 꼴을 바꾸지 말 것)
  world.netExportFn = (v, res) => ((v1.T1333_ALLOY_ORDER && !_t1333CanExport(v, res)) ? 0 : netExportValue(world, v, res));
}
function attachWorldFnsV2(world, which) {
  if (!which || which === 'price') _attachPriceFnV2(world);
  if (!which || which === 'netExport') _attachNetExportFnV2(world);
  if (!which && v1.T1407_ORE_WORTH) world.oreWorthFn = t1407OreWorth;   // ★[land1089 · PM] 되살린 세계(T1420 — 인자 없이 부른다)에도 T1407 ㉡ 원석 값 함수를 다시 붙인다
  if (!which && v1.T1532_CAST_SOLD) world.t1532OfferFn = t1532Offered;   // ★[T1532] 되살린 세계에도 — 무기를 내놓은 날(켬만 · 끔 = 칸 없음) · 새 세계는 createWorldV2 의 그 줄 그대로 · 끔 = 칸 없음
  if (!which && v1.T1650_WOOD_VALUE) world.t1650PriceFn = t1650PriceFn;   // ★[T1650 ㉮] 되살린 세계에도 — 나무 값 곡선(켬만 · 끔 = 칸 없음)
  return world;
}
function createWorldV2(opts = {}) {
  // v1 createWorld 그대로 사용 (인프라 공유)
  const world = v1.createWorld(opts);
  // v2 핵심: picker에 shadow price 주입 → 가격이 직업 선택에 진짜 영향
  attachWorldFnsV2(world, 'price');
  world.priceBase = BASE_VALUE_V2;   // ★생산 포만(satiation) 판정용 — v1 tickVillage가 adj=가격/기준값으로 글럿 측정
  // ★★[2026-08-02c 배합↔교역 한 단위 통합] 순수출가 주입 — priceFn 선례와 같은 계약(v1→v2 역참조 금지, world 로 주입).
  //   v1 의 주조 결정(_alloyMelt)이 "이 주석을 이웃이 얼마에 사 주는가"를 볼 수 있게 한다.
  //   ★[T1333 ⓐ] 합금 발주 켬 — 그 마을 수출 후보 밖(비축 · 문턱 밑 — `_exportCandidatesV2` 그 규칙 · 받아 올 짐도 같은 규칙)인 재화는 순수출가가 기회비용이 아니다.
  //     발주가 이웃 값을 올리면 그 값이 쥔 마을의 주조 기회비용(v1 `_oppPrice`)을 올려 대장장이가 석공에 밀린다 — 문턱 밑 곳간은 실제로 나가지도 않는다
  //     (랩 날 30: 쥔 마을 셋 대장장이 주조비 0.05 ~ 0.38 → 1.9 ~ 2.8 · 석공 0.3 ~ 0.8). 끔 = 앞 항 거짓 = 종전 함수 그대로.
  attachWorldFnsV2(world, 'netExport');
  if (v1.T1407_ORE_WORTH) world.oreWorthFn = t1407OreWorth;   // ★[T1407 ㉡] 켬만 — 수식 세계 광부의 원석 값(쓸 곳 + 팔 곳 · 위 `t1407OreWorth`) · 끔 = 칸 없음(종전)
  if (v1.T1532_CAST_SOLD) world.t1532OfferFn = t1532Offered;   // ★[T1532] 켬만 — 수출 주조가 겪은 날로 세는 "무기를 내놓은 날"(위 `t1532Offered`) · 끔 = 칸 없음(종전)
  if (v1.T1650_WOOD_VALUE) world.t1650PriceFn = t1650PriceFn;   // ★[T1650 ㉮] 켬만 — 값 몫이 읽는 나무 값 곡선(위 `t1650PriceFn`) · 끔 = 칸 없음(종전)
  // 직업 전환 빈도 21일 — 변동 줄여 안정성 ↑. (30일로 늘리니 반응 느려 기근↑→crisis-mode↑ 역효과 확인, 21 유지)
  world.autoSwitchInterval = 21;
  return world;
}

// === 작은 마을 자연 회복 (이주 OFF의 보완책) ===
//   인구 < 5 + storage food 충분이면 매 50일 1명 출산.
//   v2 r10: 토지 적합 직업으로 출산 (이전 무조건 farmer = 척박 마을엔 자살)
// ★★[2026-08-03e 배치 12 ② — 재민 확정 (마)] **식량이 사람을 부른다.**
//   원문: *"플레이어가 농사지어서 식량 확보하면 그냥 늘어나는 거 아냐?"*
//   회부 문서(`회부_마을건립_초기인구.md`)가 낸 (가)~(라) 넷 — 인원 실어나르기·자연성장 신설·
//   플레이어가 첫 주민·그냥 8명 주기 — 은 **전부 새 기구를 만드는 안**이었다. 재민의 답은 다섯째다:
//   **이미 있는 기구를 인구 0 까지 넓힌다.**
//   ⇒ 새 함수 0 · 새 상수 0 · 새 개념 0. `식량 ≥ N×15` 문턱을 그대로 쓰되 N 의 하한만 1 로 둔다
//     (인구 0 이면 N×15 = 0 이라 **빈 곳간에도 사람이 생겨** 버린다 — 1인분이 문턱의 자연 하한이다).
//
//   ★캐논 충돌 없음 — 이 논거를 회부 종결부에 적었다:
//     이 회복 기구는 원래부터 **"사람이 어디선가 온다"는 추상**이다(이주 폐지 후의 보완책이라고
//     함수 헤더가 직접 말한다). NPC 마을 19곳이 800일 내내 그 추상으로 회복해 왔고 그게 소멸 0 의
//     토대다. 플레이어 마을만 다른 잣대를 들이대면 그게 오히려 새 규칙이다.
//     순간이동(`tickForceEvacuation`)도 이주(`tickMigration`)도 **여전히 OFF** — 둘 다 기존 마을의
//     인구를 실제로 빼 오는 기구라서 껐던 것이고, 이건 아무 마을의 인구도 줄이지 않는다.
//   ★문턱은 **함수 하나**다(사본 금지) — 화면(길드 재고 UI 의 '다음 주민' 표시)도 이 함수를 부른다.
//     숫자를 UI 에 다시 적으면 문턱이 바뀔 때 화면만 거짓말을 하게 된다.
function recoveryFoodThreshold(v) { return Math.max(1, (v.npcs && v.npcs.length) || 0) * 15; }
// ★★[2026-08-03e 배치 12 ② — 실클라 E2E 가 잡은 것] "곳간에 든 식량"은 **곡식만이 아니다.**
//   종전 게이트는 `v.storage.food`(곡식) 하나만 봤다. 그런데 이 엔진에서 "이 마을에 식량이 얼마나
//   있나"의 정본은 `totalFoodEquivalent`(곡식+생선+고기+요리+채집물 환산)이고, 부양력 K·생산 포만·
//   기근 판정이 전부 그걸 쓴다. 회복 게이트만 곡식을 보는 것은 **정본이 둘인 상태**였다.
//   실증: 실클라에서 플레이어가 농사·채집으로 얻는 것은 베리(→`fruit`)라 곡식이 한 톨도 안 생긴다.
//   그 상태로는 곳간을 가득 채워도 사람이 영영 안 온다 — 재민 확정 (마)가 화면에서 성립하지 않는다.
//   ⇒ **정본 함수 하나로 통일한다.** 새 규칙이 아니라 *같은 질문에 같은 자를 쓰는 것*이다.
//   ⚠NPC 경로 영향은 실측으로 확인했다(실지도 3시드 800일 — 아래 보고서 참조).
function recoveryFoodHave(v) { return v1.totalFoodEquivalent(v); }
function tickRecovery(world, day) {
  if (day % 50 !== 0 || day < 100) return;
  for (const v of world.villages) {
    if (v.npcs.length >= 5) continue;
    // ★NPC 시딩 마을의 인구 0 = **소멸**이다. 죽은 마을을 식량으로 되살리는 기구가 아니므로
    //   종전대로 잘라낸다 — `founder == null` 경로는 이 줄에서 한 비트도 안 바뀐다.
    if (v.npcs.length === 0 && !v.founder) continue;
    //   문턱은 **있는 것 그대로** N×15. N 하한 1 은 새 상수가 아니라 "1인분"이라는 같은 문턱의 자연 하한.
    //   N ≥ 1 이면 `Math.max(1, N) === N` — NPC 경로 산술이 완전히 동일하다.
    if (recoveryFoodHave(v) < recoveryFoodThreshold(v)) continue;
    // 토지 적합 식량 직업 — fertility/water/game 중 최고
    const opts = [
      ['farmer', v.land.fertility * 1.5],
      ['fisher', v.land.water * 1.2],
      ['hunter', v.land.game * 0.7],
    ].sort((a, b) => b[1] - a[1]);
    const bestJob = opts[0][0];
    const npc = v1.createNPC({ job: bestJob, inheritSkill: v1.apprenticeInherit ? v1.apprenticeInherit(v, bestJob) : null });   // ★S4 명장 견습
    v.npcs.push(npc);
    v.counts = v.counts || {};
    v.counts[bestJob] = (v.counts[bestJob] || 0) + 1;
    v._everPop = 1;   // ★첫 주민 도달 — 이후 인구가 0 이 되면 그때는 진짜 소멸이다(계측 전용)
    console.log(`  👶 Day ${day}: ${v.name} 인구 ${v.founder ? '유입' : '자연회복'} → ${v.npcs.length}명 (${bestJob})`);
  }
}

// === 추가: 외곽 마을 강제 소개 (ghost town 방지) ===
//   인구 ≤ 2 + 토지 평균 ≤ 0.7 (정말 척박)이면 마지막 1~2명도 강제 이주.
function tickForceEvacuation(world, day) {
  if (day % 30 !== 0 || day < 100) return;
  for (const v of world.villages) {
    if (v.npcs.length === 0) continue;
    // 식량 생산 토지 (fertility/water/game) 중 최고 1개로 판단 — 한 가지라도 우월하면 유지.
    const foodLand = Math.max(v.land.fertility, v.land.water, v.land.game);
    if (v.npcs.length > 4) continue;       // 인구 ≤4까지 강제소개 후보
    if (foodLand > 1.2) continue;          // 식량 토지 최고치가 1.2 넘으면 자력 가능
    // 추가: 거래로 살아남는지 — foodImported 충분하면 유지
    if (v.tradeStats && v.tradeStats.foodImported > v.npcs.length * 100) continue;
    // 가장 큰 마을로 모두 이주
    const targets = world.villages
      .filter(t => t !== v && t.npcs.length >= 5)
      .sort((a, b) => b.npcs.length - a.npcs.length);
    if (!targets.length) continue;
    const target = targets[0];
    const count = v.npcs.length;
    while (v.npcs.length > 0) {
      const npc = v.npcs.pop();
      target.npcs.push(npc);
    }
    // counts 재계산은 다음 tick에서 jobCounts가 알아서 함 — incremental cache invalidate
    if (v._countsCache) v._countsCache = null;
    if (target._countsCache) target._countsCache = null;
    console.log(`  ⚰️  Day ${day}: 강제소개 → ${v.name}(land ${foodLand.toFixed(2)}, ${count}명) → ${target.name}`);   // ★landMean 미정의 ReferenceError 지뢰 수정(현재 OFF 경로지만 로그 인자는 호출 전 평가됨)
  }
}

function main() {
  const days = parseInt(process.argv[2] || '500', 10);
  const villageCount = parseInt(process.argv[3] || '7', 10);
  const seed = parseInt(process.argv[4] || '4242', 10);

  console.log(`[economy-sim-v2 round 6] seed=${seed} villages=${villageCount} days=${days}`);
  console.log(`  요소: 거리비례 이동(3~7일) · 효용함수 · 계절 · 날씨 · 풍흉 · warrior 장비반응 · 자원부패`);
  console.log(`  tau=${TAU} · cargo ${CARGO_PER_TRIP} · autoSwitchInterval 21일`);

  const world = createWorldV2({
    seed, villageCount,
    namePool: villageCount === 7 ? ['단풍', '늑대골', '얼음호수', '검은숲', '강철광산', '연어강', '대평원'] : undefined,
    infoRange: 5000, raidPer100: 0.005, picker: 'rational',
  });
  // 좌표 — canadia 식 타원형 배치 (zone 11000×5000)
  if (villageCount === 7) {
    const cx = 5500, cy = 3100, rx = 4200, ry = 1100;
    for (let i = 0; i < world.villages.length; i++) {
      const v = world.villages[i];
      const angle = (i / world.villages.length) * Math.PI * 2;
      v.coord = { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
    }
  }

  const t0 = Date.now();
  for (let d = 0; d < days; d++) {
    tickWorldV2(world);
    if ((d + 1) % 100 === 0) {
      const totalPop = world.villages.reduce((s, v) => s + v.npcs.length, 0);
      const alive = world.villages.filter(v => v.npcs.length > 0).length;
      console.log(`  day ${d + 1}: 인구 ${totalPop} (${alive}/${world.villages.length} 생존) · 거래 ${world.tradeLog.length} · 활성 caravan ${world.caravans.length}`);
    }
  }
  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\n[시뮬 시간: ${elapsed}s]`);

  printSummary(world, days);

  // ★★[재민 확정 2026-08-01 "후자로 가자"] 회귀 하네스를 v1 CLI → **이쪽으로 옮긴다.**
  //   이유: v1 CLI 는 createWorld(=priceFn 없음)라 rational picker 의 한계가치 가중 w() 가
  //   전부 1.0 으로 죽는다. 가격에 따른 노동 이동이 rational 의 존재 이유인데 그게 꺼진 채
  //   도는 것 — 프로덕션(central.js·villages.js = 언제나 tickWorldV2)에 없는 조합이다.
  //   여기 main 은 createWorldV2 + tickWorldV2 라 **프로덕션과 같은 기계**다. 덤프만 없어서
  //   econ-regress 가 못 읽고 있었으므로 덤프를 붙인다.
  //   파일명은 v1(sim-*)과 **일부러 다르게** 한다 — 섞이면 옛 덤프를 읽는 거짓 통과가 또 난다.
  {
    const fs = require('fs');
    const path = require('path');
    const outDir = path.join(__dirname, 'out');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const outFile = path.join(outDir, `simv2-${seed}-${days}d.json`);
    fs.writeFileSync(outFile, JSON.stringify({
      config: { days, seed, villageCount, engine: 'v2', picker: 'rational', tick: 'tickWorldV2' },
      villages: world.villages.map(v => ({
        name: v.name, land: v.land, coord: v.coord,
        finalPop: v.npcs.length,
        finalStorage: v.storage,
        finalTreasury: v.treasury,
        expansions: v.expansions || 0,   // ★[2026-08-03a ⑰] 확장 셀 수 — v2 CLI 회귀 판정 열
        founder: v.founder || null,      // ★[2026-08-03d 배치 11] 출처 — null=NPC 시딩 · 문자열=플레이어 창설
        everPop: v._everPop ? 1 : 0,     // ★[2026-08-03e 배치 12 ②] 한 번이라도 인구 ≥1 — 소멸 판정의 전제(빈 터 ≠ 소멸)
        jobs: v1.jobCounts(v),
        // 계측용 내부 스칼라(제련량·주조등급·품질 EMA 등) — 회귀표 밖 진단에 쓴다
        _int: Object.fromEntries(Object.keys(v).filter(k => k[0] === '_' && typeof v[k] === 'number')
          .map(k => [k, +v[k].toFixed(4)])),
      })),
      tradeCount: world.tradeLog.length,
    }, null, 1));
    console.log(`\n📁 JSON dump: ${outFile}`);
  }
}

if (require.main === module) main();

// === Phase 5-5-econ-c: 마을 stat 5종 (specialty.contributes 기반) ===
//   마을이 보유한 자원을 보고 subsistence/happiness/health/prestige/defense 산출.
//   인구당 정규화 — per_npc 2.0까지 만족도 누적 (그 이상은 잉여).
//   stat 값 [0, ∞) — 마을 정책·인구 성장률·이주에 활용 가능.
function computeVillageStats(v) {
  const stats = { subsistence: 0, happiness: 0, health: 0, prestige: 0, defense: 0 };
  let SPECIALTY;
  try { SPECIALTY = require('../server/specialty').RESOURCES; } catch { return stats; }
  const pop = Math.max(1, v.pop || v.population || 1);
  const storage = v.storage || v.stock || {};
  for (const [id, qty] of Object.entries(storage)) {
    const r = SPECIALTY[id];
    if (!r || !r.contributes || qty <= 0) continue;
    const per_npc = qty / pop;
    const satisfaction = Math.min(1.0, per_npc / 2.0);  // 1인당 2단위까지 누적
    for (const [stat, w] of Object.entries(r.contributes)) {
      if (stats[stat] !== undefined) stats[stat] += w * satisfaction;
    }
  }
  return stats;
}


// ════════════════════════════════════════════════════════════════════════════════════════
// ★★[T416 2026-09-26] **subs 가드 — 술어 하나**(#63 · 두 기계가 같은 문을 지난다 · 값 무변)
//   같은 소비 흐름(`v._consEMA`)을 두 기계가 읽는다:
//     · **가격**(`computeShadowPrices` · `_priceParamsV2` · `tickDecay` — 동기 계약 셋) — `flowT = 가드 ? 0 : EMA×30`
//       가드 유래: 2026-07-12 flow-EMA 채택 세션(문서/아카이브/CHECKLIST.md:161 ②) — "SUBSISTENCE_PER_NPC 등재 재화는
//       subs×30 이 이미 손튜닝 흐름 target: flowT 중복 시 … 캘리브를 2~3배 덮어써 시장 유보 인플레(s505 576→17 붕괴·가드로 542 회복)".
//     · **게시판**(`server/events.js` 부족·과잉 래치 → 의뢰) — `ema > 0 && stock < ema × SHORT_DAYS`. 가드가 **없었다**.
//       그땐 식량이 EMA 에 아예 안 들어왔다(같은 날 ① "식단 폴드 금지") — 게시판(08-25)이 가드를 물을 일이 없었다.
//       `T263_FOOD_CONS=1` 이 식량을 EMA 에 넣으면 둘이 갈린다(T362 §3: 가격 5종 · 게시판 14종).
//   ⇒ 판정 자리는 이 술어 **하나**다. 두 기계는 이것을 부르고 규칙을 다시 적지 않는다(사본 0).
//   ⚠기본은 **현행 그대로**(가격 가드 · 게시판 무가드) = 넷째 판 비트 동일. 팔은 `T416_SUBS_GUARD`:
//     `a` = 둘 다 가드(생존 품목은 곳간이 댄다 — 게시판도 안 다룬다) · `b` = 둘 다 무가드(부족은 의뢰로 · 가격도 flowT).
//     ★어느 팔이 정본인가는 재민 #63 — 이 술어는 **켜지 않는다**.
function isSubsistenceFlow(r) { return !!SUBSISTENCE_PER_NPC[r]; }
const _T416_ARM = (typeof process !== 'undefined' && process.env && process.env.T416_SUBS_GUARD) ? String(process.env.T416_SUBS_GUARD).toLowerCase() : '';
// ★★[T659 2026-10-08] **통나무 흐름 닻** — 손잡이 `T659_WOOD_FLOW`(**기본 끔** · 미설정·`0` = 종전 비트 · 서버 env · 번들은 process 심 → 랩 끔).
//   통나무(`wood`)는 SUBSISTENCE_PER_NPC 등재(0.05/인/일 — 주거 본체 목재 · 위 표)라 위 가격 가드가 flowT 를 0 으로 읽는다
//   ⇒ 값의 닻 = `subs×30` = 1.5N. 그런데 실제 통나무 소비(`_consEMA.wood` — 집 · 땔감 · 장인 투입 … v1 `_cons` 자리들)는
//   그 열 배 안팎이다(T652 회부 ① · T659 계수). 가드의 전제("subs×30 이 이미 손튜닝 **흐름** target")가 통나무에선 서지 않아,
//   시딩 곳간을 "넘친다"로 읽고 값이 늦게 오른다(첫 30일 수출 39% · 0 날 6일 전에야 닻 위 — T652 §1).
//   켜면 **통나무에 한해 가격 쪽 가드를 연다** — 가격 셋(`computeShadowPrices` · `_priceParamsV2` · `tickDecay`)이 이 술어를 부르므로
//   동기 계약 그대로 한 자리 · target = max(subs×30, buffer, flowT, derivT) 공식 무변(새 수 0 — 이미 있는 흐름 EMA 를 읽을 뿐).
//   게시판(`who === 'board'`)은 무변. T416 팔(a/b)과 겹치면 통나무 가격 쪽만 이 줄이 이긴다(b 는 이미 무가드).
const T659_WOOD_FLOW = (() => { const x = (typeof process !== 'undefined' && process.env) ? process.env.T659_WOOD_FLOW : undefined; return x != null && x !== '' && x !== '0'; })();
function subsGuard(r, who) {
  if (T659_WOOD_FLOW && r === 'wood' && who === 'price') return false;   // ★[T659] 통나무만 — 가격이 실제 흐름(flowT)을 본다
  if (_T416_ARM === 'b') return false;
  if (_T416_ARM === 'a') return isSubsistenceFlow(r);
  return who === 'board' ? false : isSubsistenceFlow(r);   // 현행: 가격만 가드
}

if(v1.T1192_FISH_SPECIES)for(const [id,it]of Object.entries(v1.FishGoods.items())){
 const parent=it.kind==='dry'?'dried_fish':'pickled_veg',f=v1.preservedFactor(id)/v1.PRESERVE_FOOD_FACTOR;
 BASE_VALUE_V2[id]=v1.BASE_VALUE[id];UTILITY_WEIGHT[id]=0;SUBSISTENCE_PER_NPC[id]=0;DECAY_V2[id]=DECAY_V2[parent];
 ELASTICITY[id]=ELASTICITY[parent]||1;DECAY_EXCESS_MULT[id]=DECAY_EXCESS_MULT[parent]||3;
}
module.exports = { tickSubsistence, T2203_SUBSIST_NO_WOOD,   // ★[T2093] 하네스가 정본 자급 인출을 부른다(읽기 · 부르기만)
  _t1978Probe: { legRisk: (world, a, b, dist) => _legRiskV2(world, a, b, dist), loss: (world, av, bv, base) => _t1978Loss(world, av, bv, base) },   // ★[T1978] 하네스 문(운영 함수 그대로 · 사본 0)
  _t1188Probe:{budgetPart:_orePart,returnGlutted:_returnGluttedV2,exportCandidates:_exportCandidatesV2,quote:_oreQuote},
  createWorldV2, attachWorldFnsV2,
  coldStressAt, coldStressOfNight,   // ★[T1565] 그 자리 · 그날의 한랭 스트레스 — 존의 플레이어 불 땔감
  tickWorldV2, tickWorldV2Parts,   // ★[T513] 하루 틱 조각(서버 하루 마감이 여러 프레임에 흘린다 · 정본 한 벌)
  WEATHER_KINDS,   // ★[T1437] 날씨 정본 표(하네스가 가장 긴 가뭄 날을 옮겨 적지 않는다 · 값 무변)
  computeShadowPrices,
  T1995_TOOL_USE_FLOOR, T1995_MODE, t1995SellPx, t1995Floor: _t1995Floor, t1995Stat: () => Object.assign({}, _t1995Stat),   // ★[T1995] 연장 쓰는 값 바닥(끔 기본)
  t1217PricesOf, t1217Value, t1266OreValue, t1407OreWorth, t1217RestValue, t1217Hour, t1217PxStat: () => Object.assign({}, _t1217PxStat),   // ★[T1217] 시세 하루 안 갱신 · 어부 한 시간 값(서버 · 하네스가 같은 함수를 읽는다)
  shadowPricesOf,   // ★[T1161 · K13] 값표의 몇 칸만(전 표의 그 칸과 같은 값) — 거래소 견적 · 실행이 부른다
  t1532Offered,   // ★[T1532] 오늘 내놓은 무기(하네스)
  netExportValue, FORWARD_PRICE_MARGIN_NEV,   // ★배합↔교역 통합(2026-08-02c) — 하네스가 산술을 직접 재게 노출
  haulMul, HORSE_HAUL_MUL, TRANSPORT_COST_PER_1000,   // ★말 사역(2026-08-02e ⑥) — 시대 전/후 비트 동일 검증용
  computeVillageStats,
  ELASTICITY,
  TAU,
  SUBSISTENCE_PER_NPC,
  travelDaysForDistance,   // ★[T436] 캐러밴 시계 — 시딩 게이트의 교역 잠재가 **같은 시계**를 부른다(사본 0)
  NPC_SPEED, CARAVAN_DAY_SPEED, ECON_PER_CELL, caravanWalkPerDay,   // ★[T474] 캐러밴 시계의 수 · 몸 걸음 유도 — 하네스(⑱)·네 시계 표가 **이 값**을 읽는다(사본 0)
  T1625_KNOWN_WORLD, T1625_ARM, t1625ChainRadius, _t1625Merge, _t1625Carry, t1625Export, t1625Import, _t1625Desc, _t1625Sum, _t1625Price, _t1625Pop, _t1625V, _t1625Depart, _t1625Arrive, _t1625Home, _worldStockOf,   // ★[T1625] 아는 것 장부(끔 기본) — 하네스 · 표가 읽는다
  T489_RUMOR_SPLIT, T468_PORTER, cargoWalkMul, rumorDaySpeed,   // ★[T489 · T496 기본 켬] 소문 분리 — 소문 시계(rumor.js)·짐 배수 · 하네스(⑲)·표가 **이 값**을 읽는다(사본 0)
  T496_CARAVAN_REST,   // ★[T496] 쉬는 짐꾼(캐러밴 = 몸 × 하루 비 · 기본 끔) — 하네스(⑲)·표가 읽는다
  T2112_SUBSIST_NO_DUP,   // ★[T2112] 두 번 잡히던 살림 몫(끔 = null)
  isSubsistenceFlow, subsGuard,   // ★[T416] subs 가드 술어 하나 — 가격 셋·게시판 하나가 같은 문을 부른다
  T659_WOOD_FLOW,   // ★[T659] 통나무 흐름 닻 손잡이(기본 끔) — 하네스·자가 읽는다
  T707_MARKET, settleMarketsV2,
  t1789ArriveOne,   // ★[T1789] 몸이 바깥길 끝점에 닿은 틱의 econ 도착(서버 손잡이 `T1773_MARKET_LEAVE` 만 부른다 · 끔 = 부르는 곳 없음)   // ★[T707] 장마당 떠날 때 정산 — 손잡이(기본 끔) · 정산 문(서버 하루 마감이 econ 조각 첫 자리에서 부른다 · 하네스가 같은 문을 부른다)
  _t1156Specialty,
  _t1157Probe: { stock: _t1157Stock, view: _t1157View, fund: _t1157Fund, cands: _t1136Cands },
  T1157_SETTLE_VAULT, T1157_RELEASE_RESERVE,
  // 시장 충격 정산 헬퍼(1b) — 프로브·자가검증용 노출
  _priceParamsV2, _impactSegs, _impactF, _impactBuyV2, _impactSellV2,
  // ★[T726] 목표 한 함수(결정층 식 정본) — 하네스 · 관찰기가 같은 문을 부른다
  T1742_CROP_ROT, T1742_CROPS, T726_ONE_TARGET, _targetCtxV2, _targetV2, _priceFromV2, _oreCapV2, _priceOfV2, _priceNowV2, _settleParamsV2, tickDecay,
  // 기온 모델(2026-07-12) — 생활층(밤낮 시간 곡선)·프로브용 노출
  temperatureAt, CLIMATE, seasonOf, _t1148Ahead,   // ★[T1148] 다가오는 겨울 끝까지(하네스가 부른다)
    // ★[T570] seasonOf = 달력 정본 위임(events·test-calendar ④ 가 이걸 견준다)
  // ★[2026-08-03e 배치 12 ②] 인구 유입 문턱 — 하네스·길드 재고 UI 가 **같은 함수**를 부른다(사본 금지)
  tickRecovery, recoveryFoodThreshold, recoveryFoodHave,
  // ★[T299] 둘째 화물·관문의 문 — 하네스와 `lab-wiring-check [H]` 가 엔진 **기본이 끔인지** 실측한다(사본 0)
  cargoTwoOn, cargoTwoGateOn, _legProfitPerUnit,
  T1818_RET_HOME_IMPACT, _t1818HomeP, T1831_OUT_IMPACT, _t1831OutF,   // ★[T1818] 계측 값(끔 기본) — 하네스
  _t1794: { retValue: _t1794RetValue, departRet: _departRetResV2, departScan: _departRetScanV2, settleRet: _settleRetResV2, settleFbScan: _settleFbScanV2, pick: _retPickV2, touch: _t1794Touch, on: T1794_RETURN_VALUE },   // ★[T1794] 하네스
  killTrader,   // ★[T1461] 행상 피살과 같은 문(짐승에게 쓰러진 캐러반 상인 — 서버가 같은 함수를 부른다 · 사본 0)
  // ★★[T525] 존 경계 넘기 뼈대 — 호스트(존 서버·자)가 **같은 두 함수**로 스텁을 만든다(답하는 쪽 스냅 · 받는 쪽 스텁 · 사본 0)
  T525_CROSS_ZONE, xzoneSnapshot, xzoneStub,
  T1030_XZ_MARKET,   // ★[T1030] 교차 존 장(팔 켬일 때만 · 끔 기본) — 서버(재기동 메타가 이웃 존 캐러밴을 잇는다)가 같은 손잡이를 읽는다
  xzoneBounce: _xzBounce, xzoneLeg: _xzLeg,   // ★[T533] 서버 호스트가 부르는 둘 — 이웃 존이 안 받은 넘김을 경계에서 되돌림 · 제 존 몫 일수(몸이 되짚을 때) — 사본 0
  _xzProbe: { handOff: _xzHandOff, arrive: _xzArrive, arriveLoop: _xzArriveLoop, handBack: _xzHandBack, ret: _xzReturn },   // ★[T748] 존 경계 짐 레코드 — 하네스가 **이 함수들**을 그대로 부른다(사본 0 · 값 무변)
  setLotHook,   // ★[T732] 곳간 로트 장부 훅(서버 켬일 때만 꽂는다 · 랩·CLI 는 안 꽂는다 = 무동작)
  _t1079Probe: { raidScrum: _raidScrum, escAtk: _escAtk },   // ★[T1079 ⑤] 약탈 실전투 — 하네스 `test-bandit-camp` 가 이 함수를 그대로 부른다(사본 0)
  _t1104Probe: { meet: _raidMeet, taken: _raidTaken, raidOut: _raidOut, raidIn: _raidIn },   // ★[T1104] 길 위 만남 · 도착이 읽는 몫 · 두 판 — 하네스 `test-bandit-walk` 가 이 함수를 그대로 부른다(사본 0)
  T784_CARGO_AGE, _t784Probe: { F: _t784F, arrive: _t784Arrive },
  T1049_FLOOR_STONE,   // ★[T1049] 돌 바닥 마을은 제 돌을 안 판다(하네스 `test-floor-stone` 가 읽는다)
  T812_CARGO_TEMP, _t812Probe: { exp: _t812Exp },
  T1344_MIX_LOAD, _t1344MixPick,
  T1347_FETCH, T1347_MIX_DEST, _t1347Orders, _t1347Sells, _t1347Buys,   // ★[T1347] 받아 올 짐 · 섞어 싣기 목적지 발주(끔 기본) · 하네스가 정본 함수를 그대로 부른다(사본 0)   // ★[T1344] 섞어 싣기(끔 기본) · 하네스가 정본 함수를 그대로 부른다(사본 0)
  T1384_FOOD_KEEP, T1384_FOOD_ROUTE, _t1384Resv, _t1384Disc,   // ★[T1384] ① 굶는 마을이 지나가는 먹을 것을 붙든다 · ② 파는 쪽이 길 위의 먹을 것을 센다(끔 기본) · 하네스가 정본 함수를 그대로 부른다
  T1136_BASKET, T1136_ESCORT_CARRY, basketFlush, basketBounce,   // ★[T1136] 바구니 교역 손잡이(끔 기본) · 사건 처리기(서버 호스트가 몸 시계로 부른다 · 헤드리스는 날 머리) · 몸이 막혀 되돌아섬(서버 §5.5b)
  _lowestProducer: lowestProducer,   // ★[T1152] 계측기가 상인 하루 몫을 같은 함수로 잰다(사본 0)
  T1152_MARKET, _t1152Probe: { cal: _t1152Cal, lean: _t1152Lean, rho: _t1152Rho, half: _t1152Half, food: _t1152Food, own: _t1152Own, keepHalf: _t1152KeepHalf, params: _t1152CalParams, tc: _t1152Tc, tcD: _t1152TcD, rvCal: _t1152RvCal, foodPer: _t825FoodPer,
    seasonMult: SEASON_MULT, flags: { cal: T1152_CAL, tc: T1152_TC, pool: T1152_POOL, life: T1152_SRC_LIFE, legacy: T1152_CAL_LEGACY, def30: T1152_DEF30 } },   // ★[T1152] 하네스 · 계측기가 같은 함수를 부른다(사본 0)
  _t1136Probe: { on: _t1136On, plan: _t1136Plan, fill: _t1136Fill, F: _t1136F, days: _t1136Days, kg: _t1136Kg, capKg: _t1136CapKg, cands: _t1136Cands, resv: _t1136Resv, rv: _t1136Rv, exportCands: _exportCandidatesV2, ARRIVE_BAIL_FRAC },   // ★[T1136] 하네스가 이 함수들을 그대로 부른다(사본 0)
  T840_LEG_ELEV, elevKmOf: _elevKmOf,   // ★[T840] 다리 고도 — 장부(`granary-lots.unload`)가 같은 함수를 부른다(사본 0)   // ★[T812] 길 위 노출 — 하네스가 이 함수를 그대로 부른다(사본 0)   // ★[T784] 짐 늙음 — 하네스가 **이 두 함수**를 그대로 부른다(사본 0 · 값 무변)
};
