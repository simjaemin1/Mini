// === server/weights.js — 소지품 kg 정본 [재민 확정 2026-08-27] ==================
//
// 재민 원문: *"모든 아이템은 좀보이드처럼 무게를 가져야 해."*
//
// ★★**정본은 하나다 — 이 파일은 표를 두 벌로 만들지 않는다.**
//   specialty 재화(197종)의 kg 는 `server/specialty.js` 의 `weight` 필드가 정본이고,
//   여기서는 **그걸 읽기만** 한다(값을 옮겨 적지 않는다 — 옮겨 적는 순간 사본이고, 갈린다).
//   이 파일이 스스로 정하는 건 **specialty 에 없는 것들**뿐이다:
//     ⓐ 코어 재화 19종(food·fish·meat·hide·ore·stone·wood…) — econ 내부 재화라 specialty 에 없다.
//     ⓑ 플레이어 전용 아이템(기둥·서까래·이엉·씨앗…) — 어느 카탈로그에도 없다.
//   ⇒ "플레이어용 별도 무게 테이블 금지"(지시서)는 지켜진다: 겹치는 건 한 곳에만 있다.
//
// ★출처: `물품_무게_고증표_kg.md`(재민 작성). 앵커는 **주식 곡물 food = 0.70 kg/단위**
//   (청동기 성인 곡물 일일 배급 0.6~0.8kg · `DAILY_FOOD_CONSUMPTION=1.0/일`).
//   1 게임 단위 = 1인 1일분(식량) / 표준 교역 꾸러미(재료).
//
// ⚠**econ 은 이 파일을 부르지 않는다.** 무게는 **플레이어 층 전용**이다 —
//   NPC 캐러밴 무게 예산(`CARGO_PER_TRIP=100` flat 을 무게 예산으로 바꾸는 일)은 **이번이 아니다**
//   (랩 A/B 선행 · `회부_무게_다음층.md` M항). econ 교역 경로는 한 줄도 안 건드렸다.
//   ★[T1136] 그 M항의 판 — 바구니 교역(손잡이 `T1136_BASKET` · 끔 기본)을 켜면 econ 캐러밴이 낱개 무게(`kgOfOrDefault`)로 짐을 채운다(끔 = econ 은 이 파일을 안 부른다 · T517 · T1050 갈래는 종전 그대로).
'use strict';
const Specialty = require('./specialty');
const OreGoods = require('./ore-goods');
// ★[T1214 ③ µs 줄기] 손잡이 `T1214_STEP_FAST`(끔 기본 · `'1'` 켬 · `'verify'` = 매번 `require` 도 받아 같은 객체인가 견줌 · 답은 `require` 쪽 · 머리 주석 = villages.js `T1214`).
//   `kgOf` 가 부를 때마다 하던 `require('./fish-goods')`(NPC 짐 무게가 품목마다 부른다)를 한 번 받은 모듈 칸으로 — `require` 는 실린 모듈이면 같은 객체다.
//   다 실린 모듈(`bodyKg` 함수가 선 객체)만 칸에 둔다 — 맞물려 실리는 도중의 빈 객체는 안 둔다(그때는 종전처럼 매번 부른다). 끔 = 종전 글자.
//   ⚠파일 머리에 둔다 — 이 파일은 싣는 도중(유도 표 · 사냥 고기 표)에 `kgOf` 를 부른다(상수가 그보다 먼저 서야 한다).
const T1214_STEP_FAST = typeof process !== 'undefined' && !!process.env && process.env.T1214_STEP_FAST !== '0';
const T1214_VERIFY = T1214_STEP_FAST && process.env.T1214_STEP_FAST === 'verify';
const _t1214Stat = { vq: 0, bad: 0 };   // 계측 전용
let _t1214FG = null;
function _t1214Fg() {
  const m = _t1214FG;
  if (!m) { const b = require('./fish-goods'); if (b && typeof b.bodyKg === 'function') _t1214FG = b; return b; }
  if (T1214_VERIFY) { const b = require('./fish-goods'); _t1214Stat.vq++; if (b !== m) { if (++_t1214Stat.bad <= 5) console.error('[T1214] verify 어긋남 weights → fish-goods'); return b; } }
  return m;
}
// ★★[작물 층 2026-08-31] 작물 34종 + 씨앗의 kg — **`server/crops.js` 가 파생 정본**이다.
//   12종은 specialty 가 무게를 갖고 있고(그쪽이 정본), 없는 22종만 분류 앵커에서 유도한다.
//   여기서 표를 다시 적지 않는다 — 읽기만 한다(이 파일의 머리 규약 그대로).
let Crops = null;
try { Crops = require('./crops'); } catch (e) { Crops = null; }

// ── ⓐ 코어 재화 — 고증표 §1. specialty 에 **없는** econ 재화들 ────────────────
//   (있는 것은 여기 적지 않는다: leather·fur·bone·armor·clothes·hemp·mushroom·obsidian·
//    copper·tin·iron·salmon·shrimp·crab·oyster·seaweed·charcoal·meteorite 등은 specialty 가 정본)
const CORE_KG = {
  food: 0.70,          // ★앵커 — 주식 곡물. 일일 배급 0.6~0.8kg
  fish: 0.90,          // 손질 전 담수·잡어 1마리분
  meat: 1.00,          // 도체 정형 1일분
  cooked_food: 0.55,   // 익힌 한 끼(수분 감소)
  hide: 6.00,          // 생가죽 — 무겁고 부피 큼(가죽 글럿 교역을 국지로 만드는 값)
  herb: 0.08,          // 건조 약재 다발
  ore: 5.00,           // 생광석 암괴 — 최중량 벌크
  stone: 4.00,         // 가공용 석괴
  wood: 3.00,          // 장작·목재 단(段)
  twig: 0.40,          // 불쏘시개
  pebble: 0.60,        // 기초 잔돌
  tool: 1.20,          // 석·청동 손도구
  weapon: 1.50,        // 검·창
  ramie: 0.35,         // 저마 섬유
  fruit: 0.50,         // 생과(수분多)
  vegetable: 0.60,     // 생채소
  jade: 3.00,          // 옥(밀도 ~2.9)
  bronze_tool: 1.30,   // 금속 손도구
  iron_tool: 1.30,
};

// ── 플레이어 아이템 → 카탈로그 키 (이름이 다른 것만) ─────────────────────────
//   ★값을 옮겨 적지 않고 **가리킨다**. `berry` 의 kg 는 `fruit` 하나에만 적혀 있다.
const ITEM_ALIAS = {
  berry: 'fruit',
  berry_jam: 'cooked_food',
  meat_raw: 'meat',
  meat_cooked: 'cooked_food',
  fish_cooked: 'cooked_food',
  food_cooked: 'cooked_food',  // ★[곡물 품목화] 익힌 곡식
  iron_ore: 'iron',            // '철 정광' — 제련 전 정광이라 철괴와 같은 급으로 본다
  meteoric_iron: 'meteorite',  // 운철
  bronze: 'copper',            // 청동 잉곳 ≈ 구리 잉곳(주석 17%는 밀도차 미미)
  // 도구 인스턴스 타입 → 코어 표
  axe: 'tool', pickaxe: 'tool', saw: 'tool', hammer: 'tool',
  sword: 'weapon',
};

// ── ⓑ 플레이어 전용 아이템 — 고증표에 **없어서 내가 유도한 값** ───────────────
//   ★유도 근거를 한 줄씩 남긴다. 표의 앵커에서 뽑았지 지어내지 않았다.
//   ⚠재민 확인 대상으로 `회부_무게_다음층.md` 에 그대로 옮겨 적었다.
const DERIVED_KG = {
  // ★[빈손 시작 2026-08-28] 조잡한 석기 — **정품(tool 1.20 · weapon 1.50)보다 무겁다.**
  //   근거: 다듬지 않은 자갈 날을 짧은 나뭇가지에 동여맨 것이라 균형이 나쁘고 날 몫이 두껍다.
  //   (재료 합은 자갈 2×0.60 + 잔가지 0.40 + 풀 2×0.30 = 2.2kg 이지만, 깨 내고 다듬는 과정에서 절반쯤 떨어져 나간다.)
  crude_axe:    1.40,
  crude_pick:   1.50,  // 날 몫이 더 커 도끼보다 무겁다(자갈 3)
  crude_blade:  1.10,  // 자루가 짧다 — 셋 중 가장 가볍고 가장 빨리 닳는다
  fiber:        0.30,  // 풀 한 아름 — 표 hemp(삼 섬유 다발) 0.40 보다 성기고 가볍다
  thatch:       1.00,  // 이엉 한 단 = 풀 4단을 엮은 것(레시피 fiber×4=1.2kg) — 엮으며 다져 1.00
  pillar:       6.00,  // 굴립주 기둥 = 통나무 3(레시피) 을 깎아 낸 것. 표 pine_log 8.00 의 다듬은 몫
  rafter:       1.50,  // 서까래 = 통나무 1 → 2개(레시피). wood 3.00 ÷ 2
  // ※`plank`(판자)는 여기 없다 — **specialty 가 정본**이라 옮겨 적으면 그게 사본이다(하네스 ①ⓒ가 막는다)
  seed_berry:   0.02,  // 씨앗 한 줌 — 표 최경량군(사프란 0.01 · 누에 0.01) 급
  // ★★[T316 2026-09-19 · 어부 둘째 — `_carry` 흡수] **볏단** = 수확 한 칸 분의 곡물 단.
  //   여태 생활층은 이것을 `npc._carry`(품목 없는 **칸 수**)로 들고 다녔다 — 품목이 아니라
  //   플레이어 낙하·무게가 못 보는 칸이었다. 품목으로 옮기면서 무게가 필요해졌다.
  //   ★유도(지어낸 수 0): 한 칸의 수확이 곳간에 넣는 곡물은 `economy-sim.T100_K` 단위이고
  //     코어 표의 `food` 가 0.70kg/단위다 ⇒ **T100_K × 0.70 = 5.341659330985916 × 0.70 = 3.739161…**
  //   ⚠이 수를 손으로 고치면 `test-fish-act` 가 빨개진다 — 하네스가 그 곱을 **다시 계산해 대조한다**.
  grain_sheaf:  3.739161531690141,
  water_bottle: 1.00,  // 박 물병 + 물 — 표 milk 1.03 과 같은 물 한 되 무게
  // ★★[자염 배치 2026-09-01] 짠물(함수) — **물병과 같은 무게여야 한다.**
  //   갯벌에서 뜨면 `water_bottle` 이 `brine` 으로 바뀌고 가마에서 도로 물병이 된다.
  //   무게가 다르면 **채수만으로 몸무게가 변한다**(병 안의 물이 짠물로 바뀐 것뿐인데).
  //   ⚠`salt.CFG.BRINE_KG` 와 같은 값이다 — 하네스가 두 수의 일치를 검사한다.
  brine:        1.00,
  // ★★[T12 지게 2026-09-01] **지게** — 통나무 2(6.0) + 풀 2(0.6) = 재료 합 6.6kg 인데 **3.00** 이다.
  //   근거는 이 표가 이미 쓰고 있는 것과 같다: **깎아 내면 줄어든다.**
  //   `pillar`(통나무 3 = 9.0 → 6.00) · `crude_axe`(재료 합 2.2 → 1.40) 와 같은 몫(대략 절반).
  //   지게는 **가지 두 개를 다듬어 A 자로 세우고 세장을 지른 것**이라 통나무 두 개 중 반 이상이 떨어져 나간다.
  //   ⚠이 3kg 은 **적재에 그대로 들어간다**(`carry.totalKg` 가 `equipment` 를 센다) —
  //     지게가 올려 주는 상한이 +8 이면 순이득은 +5 다. **공짜가 아닌 게 이 물건의 판단이다.**
  carrier:      3.00,
  // 건축 아이템(인벤에 든 완제 부재) — 레시피 재료 무게를 그대로 물려받는다
  item_wall:    6.00,  // plank 2
  item_floor:   3.00,  // plank 1
  item_door:    6.00,  // plank 2
  item_fence:   3.00,  // plank 1
  item_stair:  12.00,  // plank 4
  item_chest:  12.00,  // plank 4
  item_campfire: 9.00, // wood 3
  item_workbench: 20.00, // ★[시설 제작창 2026-08-29] 통나무 4(12.0) + 석재 2(8.0) — 재료 합 그대로(짜 맞춘 널판 작업대)
  item_farmland: 0.02, // seed_berry 1
  item_drying_rack: 7.20, // ★[보존 배치 2026-08-31] 통나무 2(6.0) + 풀 4(1.2) — 재료 합 그대로(장대에 풀 끈)
  item_salt_kiln: 25.00,  // ★[자염 배치 2026-09-01] 석재 4(16.0) + 통나무 3(9.0) — 재료 합 그대로.
                          //   무겁다(가마다). 지고 해안까지 가는 것 자체가 이 배치의 첫 노동이다.
  // ★★[부패·보존 배치 2026-08-31 → **T17 ② 2026-09-02 이관**] 보존식 4종의 kg 은 여기 없다.
  //   그때는 *"표에 없어서 유도한 값"* 이라 이 표(플레이어 전용 유도값)가 정본이었다. T17 이
  //   보존식을 **econ 재화로 등재**하면서 `server/specialty.js` 가 그 자리를 가져갔고,
  //   위 `kgOf` 는 **specialty 를 먼저 본다** — 즉 여기 남겨 두면 그 순간부터 **읽히지 않는 사본**이다.
  //   (`test-weight ①` 이 그 사본을 잡는다: *"weights.js 안에 specialty 값을 옮겨 적은 줄이 없다"*.)
  //   ⇒ 값과 그 고증 근거는 `specialty.js` 의 네 줄로 **한 글자도 안 바뀌고** 옮겨 갔다:
  //     건어물 0.35 · 말린 과실 0.13 · 훈제육 0.62 · 절임 0.66.
};
// ★★[T54 갯벌 3차 2026-09-02] 민물 한 되와 갯벌 말린 것 둘 — **표의 주인이 채운다**(한 줄 주입).
//   왜 여기 숫자를 안 적나: 민물 한 되는 T3 이 세운 **한 되 1.00kg** 이고(병↔짠물↔민물이 서로 바뀐다),
//   마른 것 둘은 **원물 kg × 말리기 잔량비**라 둘 다 `tidal.js` 가 정본을 들고 있다.
//   여기 옮겨 적으면 잔량비를 고치는 날 이 줄만 뒤처진다(작물이 `kgOf` 에서 이미 쓰는 규약).
//   ⚠늦게 부른다 — `tidal` 은 `specialty` 를 무는데 이 파일도 그렇다(맞물림 금지 · `crops` 와 같은 자리).
{ let _T = null; try { _T = require('./tidal'); } catch (e) {} if (_T && _T.weightMap) Object.assign(DERIVED_KG, _T.weightMap()); }
// ★★[T694 2026-10-11 · 손잡이 `T694_GAME_MEAT=1` — 없음 = 끔 = 이 블록이 아무것도 안 한다(main 바이트)] **사냥 고기 — 표의 주인이 채운다**(위 갯벌 줄과 같은 문법).
//   ⓐ 별칭 — 곰고기 1개 = 사슴·들짐승고기 1개(`specialty.meat_game.weight` 1.0kg)를 **가리킨다**(옮겨 적지 않는다 · meat_raw → meat 꼴).
//   ⓑ 익힌 둘 = 날것 kg × USDA 조리 수율(1 lb 날것 → 340 g 굽기 · 277 g 삶기 — 출처·셈은 `game-meat.js` 머리).
//     ★여기 수를 안 적는다 — 이 파일의 `kgOf` 를 넘겨 그쪽이 곱한다(별칭이 먼저 서야 곰고기 kg 가 잡힌다 — 차례가 계약).
{ let _GM = null; try { _GM = require('./game-meat'); } catch (e) {}
  // ★[PM 10-11] 번들(econ 브라우저)은 모르는 require 에 `{}` 를 준다 — `on` 이 함수인지 먼저 본다
  if (_GM && typeof _GM.on === 'function' && _GM.on()) { Object.assign(ITEM_ALIAS, _GM.ALIAS); Object.assign(DERIVED_KG, _GM.weightMap(kgOf));
    if (typeof _GM.smokeWeightMap === 'function') Object.assign(DERIVED_KG, _GM.smokeWeightMap(kgOf)); } }   // ★[T2043] 훈제 사냥 고기 = 원물 kg × 훈제 잔량비(`game-meat.js` ⑤ · 끔 = 빈 표)

// ── 정본 접근자 ─────────────────────────────────────────────────────────────
//   순서: 별칭 → specialty(정본) → 코어 표 → 플레이어 전용 유도값.
// ★★[T1128 · 손잡이 `T1128_KCAL_TIDY` 켬 기본 · `=0` = 이 갈래가 안 선다(종전 바이트)] 어종별 건어물 · 생선 절임 · 표에 무게 없는 민물 어종 —
//   **표의 주인이 채운다**(`fish-preserve.js` — 원물 kg × 이 표의 말림 · 절임 비 · 민물 표 몸 크기 · 수를 여기 안 적는다 · 갯벌 · 사냥 고기 줄과 같은 문법).
//   ⚠늦게 부른다(맞물림 금지) · 둘째 인자 `noFp` = 그 파일이 원물 · 비를 물으러 다시 부를 때(되부름 금지).
let _FP = null;
function _fp() { if (_FP === null) { try { _FP = require('./fish-preserve'); } catch (e) { _FP = false; } } return _FP || null; }
let _FG = null;
function _fg() { if (_FG === null) { try { _FG = require('./fish-grill'); } catch (e) { _FG = false; } } return _FG || null; }   // ★[T2187] 늦게 부른다(맞물림 금지)
function kgOf(id, noFp) {
  if(OreGoods.isOre(id))return CORE_KG.ore;
  if (!id) return null;
  const FG=T1214_STEP_FAST?_t1214Fg():require('./fish-goods');if(FG.ON){const b=FG.bodyKg(id);if(b>0)return b;if(!noFp&&FG.isItem(id)){const k=_fp().kgOf(id,kgOf);if(k>0)return k;}}
  const key = ITEM_ALIAS[id] || id;
  const sp = Specialty.RESOURCES && Specialty.RESOURCES[key];
  if (sp && sp.weight > 0) return sp.weight;
  if (CORE_KG[key] > 0) return CORE_KG[key];
  if (DERIVED_KG[id] > 0) return DERIVED_KG[id];
  // ★[작물 층] specialty·코어·유도표에 없는 작물/씨앗 — crops 정본에게 묻는다(마지막 갈래).
  if (Crops) { if (Crops.isCrop(id)) return Crops.kgOf(id); if (Crops.isSeed(id)) return Crops.SEED_KG; }
  if (!noFp) { const FP = _fp(); if (FP && FP.ON && typeof FP.kgOf === 'function') { const k = FP.kgOf(id, kgOf); if (k > 0) return k; } }   // ★[T1128]
  { const G = _fg(); if (G && typeof G.isItem === 'function' && G.isItem(id)) { const k = G.kgOf(id, kgOf); if (k > 0) return k; } }   // ★[T2187] 구운 어종 = 한 마리 kg × 굽기 잔량비(`fish-grill.js` · 수를 여기 안 적는다)
  return null;
}
// 못 찾으면 0 이 아니라 **기본값**을 준다 — 0 이면 "무게 없는 물건"이 조용히 생긴다.
//   (하네스 ①이 "빠진 품목 0건"을 요구하는 이유가 이것이다. 기본값은 그물이지 답이 아니다.)
const DEFAULT_KG = 1.0;
function kgOfOrDefault(id) { const w = kgOf(id); return w == null ? DEFAULT_KG : w; }

// 전 품목 카탈로그 — 클라는 이걸 **페이로드로 받는다**(클라가 표를 갖지 않는다).
function catalog() {
  const out = {};
  for (const k of Object.keys(Specialty.RESOURCES || {})) out[k] = Specialty.RESOURCES[k].weight;
  for (const k of Object.keys(CORE_KG)) if (out[k] == null) out[k] = CORE_KG[k];
  for (const k of Object.keys(DERIVED_KG)) if (out[k] == null) out[k] = DERIVED_KG[k];
  for (const [item, key] of Object.entries(ITEM_ALIAS)) if (out[item] == null && out[key] != null) out[item] = out[key];
  if (Crops) for (const [k, w] of Object.entries(Crops.weightMap())) if (out[k] == null) out[k] = w;
  { const FP = _fp(); if (FP && FP.ON && typeof FP.items === 'function') for (const k of [...Object.keys(FP.items()), ...FP.species()]) if (out[k] == null) { const w = kgOf(k); if (w > 0) out[k] = w; } }   // ★[T1128]
  if(require('./fish-goods').ON)for(const id of require('./fish-goods').species())out[id]=kgOf(id); // 클라 payload도 같은 몸 kg
  return out;
}
// 알려진 아이디 전부(하네스 전수 스윕용)
function allIds() { return Object.keys(catalog()); }

module.exports = { CORE_KG, ITEM_ALIAS, DERIVED_KG, DEFAULT_KG, kgOf, kgOfOrDefault, catalog, allIds, t1214Stat: () => Object.assign({ on: T1214_STEP_FAST, verify: T1214_VERIFY }, _t1214Stat) };
