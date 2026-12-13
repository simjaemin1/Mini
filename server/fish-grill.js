'use strict';
// === server/fish-grill.js — 낚은 물고기를 불에 굽는다(어종별 구운 생선) [T2187 · PM 결정 2026-12-13 · 손잡이 없음] ==============
//
// ★왜: 구운 생선 레시피 `fish_cooked`(`zone.js COOK_RECIPES` · cost `fish: 1`)는 이름 없는 잡어 `fish` 만 받는다.
//   낚시가 실제로 주는 것은 종 이름 품목(붕어 · 잉어 · 송어 …)이라 낚은 물고기는 불에 구울 길이 없었다(T2185 덧 · 날로 먹기도 ✗).
//   PM 결정(T2187): "낚은 물고기는 불(모닥불 · 화덕)에서 구워 먹을 수 있다 — 종마다 무게가 다르면 구운 양 · 허기는 그 무게만큼."
//
// ★왜 종마다 구운 품목 하나인가(`fish_cooked` 하나로 안 모으나):
//   `fish_cooked` 한 개의 열량은 레시피 재료 `fish` 한 개(0.9 kg × 495 = 445.5 kcal) × 1.12 로 고정이다(`kcal._cookedKcal`).
//   멸치 0.015 kg(16.7 kcal)도 연어 3.5 kg(4,375 kcal)도 같은 한 개를 내면 멸치는 27배로 불고 연어는 1/10 로 준다.
//   개수를 열량 비로 맞추면 가방에 "구운 생선 0.037개"가 뜬다(T2185: 화면의 수 = 가방 낱개).
//   ⇒ 어종별 건어물 · 절임(`fish-preserve.js` · 재민 11-03 문 9-a ㄱ "어종마다 가공품을 나눈다")과 같은 문법으로 종마다 구운 품목 하나.
//
// ── 유도(손으로 새 수 0) ──────────────────────────────────────────────────────────────────────────────
//   · 열량 = 그 종 한 마리 × 1.12 — 조리식 유도 그대로(`kcal._cookedKcal` 이 아래 레시피 `cost` 에서 읽는다 · 여기 수를 안 적는다).
//   · 무게 = 그 종 한 마리 kg × (구운 생선 0.55 ÷ 생선 0.90) — 이 세계가 이미 쓰는 굽기 잔량비(`weights` 두 줄).
//   · 보관일 = 조리식 곡선(`spoil.D.COOKED` — 구운 생선 줄 그대로) · 로트(상한다).
//   · 먹기 효과(갈증) = 구운 생선 줄 그대로(`zone.FOOD_EFFECTS.fish_cooked`) · 포만은 zone 이 열량에서 유도.
//   · 이름 = "구운 ○○"(종 이름은 `fish-preserve.koOf` 정본) · 그림 = 구운 생선 그림을 빌린다(`icons.lock.json` `_가공같은그림` · 새 PNG 0).
//   · 레시피 = 시설 `cook`(모닥불 · 화덕 — 구운 생선과 같은 시설) · 품목을 낸다(`item: true` — `game-meat.js` ③ 굽기와 같은 길).
//   ⚠바치기 · 거래소 · 상자는 안 연다(PM — 값 규칙 답 뒤) · NPC · econ 은 이 표를 안 읽는다(플레이어 시설 대기열만).
// ⚠맞물림 금지 — fish-preserve · weights · spoil 은 **부를 때** 부른다(weights · spoil · lots 가 이 파일을 부른다).

let _FP = null;
const FP = () => { if (_FP === null) { try { _FP = require('./fish-preserve'); } catch (e) { _FP = false; } } return _FP || null; };
let _Fi = null;
const Fi = () => { if (_Fi === null) { try { _Fi = require('./fishing'); } catch (e) { _Fi = false; } } return _Fi || null; };

// 낚시 어종(이름 없는 잡어 `fish` 는 뺀다 — 그 줄은 종전 레시피 `fish_cooked` 가 맡는다 · 갯벌 굴 · 해조도 뺀다 — 제 레시피가 따로)
function species() {
  const f = Fi(); const L = (f && Array.isArray(f.FISH_ITEMS)) ? f.FISH_ITEMS : [];
  return L.filter((s) => s !== 'fish');
}
function grilledId(s) { return 'grilled_' + s; }
let _items = null;
function items() {
  if (_items) return _items;
  const o = {}; const fp = FP();
  for (const s of species()) { const ko = (fp && fp.koOf) ? fp.koOf(s) : s; o[grilledId(s)] = { ko: '구운 ' + ko, from: s }; }
  _items = o; return o;
}
function isItem(id) { return Object.prototype.hasOwnProperty.call(items(), String(id || '')); }
function fromOf(id) { const it = items()[id]; return it ? it.from : null; }
// 무게 — weights 가 제 `kgOf` 를 넘긴다(되부름 금지)
function kgOf(id, kgOfW) {
  const it = items()[id]; if (!it || !kgOfW) return 0;
  const raw = +kgOfW(it.from) || 0, a = +kgOfW('fish_cooked') || 0, b = +kgOfW('fish') || 0;
  return (raw > 0 && a > 0 && b > 0) ? raw * a / b : 0;
}
function shelfMap(D) { const o = {}; for (const id of Object.keys(items())) o[id] = D.COOKED; return o; }
function lotItems() { return Object.keys(items()); }
function foodMap(FE) { const o = {}; if (!FE || !FE.fish_cooked) return o; for (const id of Object.keys(items())) o[id] = Object.assign({}, FE.fish_cooked); return o; }
function labelMap() { const o = {}; for (const [id, it] of Object.entries(items())) o[id] = it.ko; return o; }
// 레시피 — 한 마리 → 구운 것 한 개 · `forItem` = 그 물고기가 가방에 있을 때만 요리 목록에 보인다(종 스무 줄이 목록을 덮지 않게 · 화면만)
function cookMap() {
  const o = {};
  for (const [id, it] of Object.entries(items())) o[id] = { cost: { [it.from]: 1 }, produces: { [id]: 1 }, label: it.ko, item: true, forItem: it.from };
  return o;
}
// 그림 — 구운 생선 그림을 빌린다(`icons.lock.json` `_가공같은그림` 이 이 표와 같아야 한다 · 하네스가 견준다)
function iconMap() { const o = {}; for (const id of Object.keys(items())) o[id] = 'fish_cooked'; return o; }
// ★zone.js 접점은 이 한 줄뿐(`FishGrill.install({...})` — 고기 표 install 바로 아래) · 이미 있는 줄은 안 덮는다.
function install(tables) {
  const t = tables || {};
  if (t.FOOD_EFFECTS)      for (const [k, v] of Object.entries(foodMap(t.FOOD_EFFECTS))) if (!t.FOOD_EFFECTS[k]) t.FOOD_EFFECTS[k] = v;
  if (t.ITEM_LABEL_SERVER) for (const [k, v] of Object.entries(labelMap()))              if (!t.ITEM_LABEL_SERVER[k]) t.ITEM_LABEL_SERVER[k] = v;
  if (t.COOK_RECIPES)      for (const [k, v] of Object.entries(cookMap()))               if (!t.COOK_RECIPES[k]) t.COOK_RECIPES[k] = v;
  return true;
}

module.exports = { species, grilledId, items, isItem, fromOf, kgOf, shelfMap, lotItems, foodMap, labelMap, cookMap, iconMap, install };
