// === server/itemlabel.js — 이름표 정본이 사는 곳 (T61) ==========================
//
// ★왜 이 파일이 생겼나
//   T55 가 `welcome.itemLabels` 로 **품목** 이름표를 클라에 실어 보냈다. 그런데 두 자리가 남았다:
//     ⓐ 클라 사본(`43-i-icon.js ITEM_LABEL` 55키)에만 있는 이름 **20개** — 광물 12 · 건축물 8.
//        서버 표에 없어서, 사본을 지우면 그 스무 개가 영문 키로 떨어진다.
//     ⓑ econ **자원 종류** 이름(`60-t-market.js ITEM_KR` 9키) — 장마당 시세표의 열 이름.
//   ⇒ 둘을 여기서 닫는다. **정본 하나**: 클라에는 표가 남지 않는다(폴백도 없다).
//
// ★★제1 규약: **여기서 이름을 옮겨 적지 않는다.**
//   광물 이름은 `specialty.js RESOURCES[k].ko` 가 정본이고, 건축물 이름은 zone 의
//   `BUILDING_RECIPES[k].label` 이 정본이다. 이 파일은 그 둘을 **부른다**.
//   손으로 적는 것은 아래 `NO_CANON` 하나뿐이고, 그건 **다른 정본이 없는 것**이다(있으면 거기로 옮겨라).
//
// ★★제2 규약: 이미 있는 이름을 **덮지 않는다.** `base`(zone 의 `ITEM_LABEL_SERVER`)가 먼저다 —
//   같은 키가 econ 자원에도 있을 수 있고(예: `salt`·`charcoal`·`plank`), 플레이어 품목 쪽 뜻이 정본이다.
'use strict';
const Specialty = require('./specialty');

// ★econ 자원 종류 — v2 시세표의 **열 이름**이다(품목이 아니라 종류).
//   `specialty.RESOURCES` 는 품목(구리·주석…)을 알지 이 굵은 종류는 모르고, 다른 곳에도 정본이 없다.
//   ⇒ **여기가 그 자리다.** 클라가 이 표를 들면 그게 사본이다(T55 가 품목에서 겪은 그것).
//   이모지를 이름에 붙여 둔 것은 종전 클라 사본의 형식 그대로다(화면이 바뀌면 안 된다).
const CATEGORY_KO = {
  food: '🍞 식량', wood: '🪵 나무', stone: '🪨 돌', ore: '⛏️ 광석', metal: '⚙️ 금속',
  forage: '🌿 채집물', cooked: '🍲 요리', fish: '🐟 생선', meat: '🥩 고기',
};

// ★★[T90 2026-09-04 재민 확정 · T82 회부 ①] **자연물 종류 → 동사 이름표.**
//   T82 가 이 표를 클라(`46-h-verbs.js`)에 두고 **사본 후보로 자인**했다. 여기가 그 자리다 —
//   품목 이름표와 같은 통로(`welcome`)로 실린다. 클라 표는 이 카드에서 지웠다.
//   ⚠키는 **자연물 종류 전수**다: 정본은 `server/chunk.js RESOURCE_HP_TABLE` 의 키 집합이고
//     `test-itemlabel` 이 둘을 맞대 본다(새 종류가 생기면 여기가 빨개진다 — 조용히 '채집'으로
//     접히지 않는다). `zone.js` 의 `RESOURCE_HP` 는 그 표의 **낡은 사본**이라 `meteorite` 가 없다(회부).
//   ⚠이건 **동사**지 전리품 이름이 아니다. 전리품 이름은 `itemLabels` 가 이미 안다(나무·돌·약초).
const RESOURCE_VERBS = {
  tree: '벌목', rock: '채굴', ore: '채굴', meteorite: '채굴',
  herb: '채집', berry_bush: '채집', water_pool: '물 마시기',
  // ★[T122] 묘목도 벨 수 있다 — 다만 목재가 적다(`lootOfResource`). 동사는 나무와 **같은 말**이다.
  //   ⚠**그루터기는 여기 없다.** 캘 수 없어서 `RESOURCE_HP_TABLE` 에도 없다(hp 0 으로 난다) —
  //     동사가 없는 게 아니라 **자연물 종류가 아니다**(`test-itemlabel ⑭` 의 키 집합이 그대로 맞는다).
  sapling: '벌목',
  // ★[T372] 군락 종 넷 — **새 동사 0**. 넷 다 덤불·풀과 같은 손짓이라 위 '채집' 그 말이다.
  //   ⚠키를 여기 손으로 적는 것이 이 표의 뜻이다(위 머리말) — 자동으로 '채집'에 접히면
  //     새 종류가 조용히 지나간다. `test-itemlabel ⑭` 가 `RESOURCE_HP_TABLE` 전수와 맞대 본다.
  //   ★[T2210 PM 결정] 버섯밭 · 나물밭 · 벌통은 무엇을 따는지 이름으로(종전 '채집' 한 단어라 손님이 무엇이 있는지 몰랐다) · 머루는 세계에 없어 종전 그대로.
  mushroom_patch: '버섯 따기', greens_patch: '나물 뜯기', beehive: '꿀 따기', wild_vine: '채집',
};

// ★★[T135 2026-09-06] **두 번째 동사** — 열매나무는 베는 것과 **따는 것**이 다른 일이다.
//   ⚠`RESOURCE_VERBS` 는 종류 하나에 동사 하나라 여기 넣을 수 없다(그 표의 키 집합은
//     `RESOURCE_HP_TABLE` 전수와 맞대 놓았다 — `test-itemlabel ⑭`). 그래서 **곁표**를 둔다.
//   ⚠`hp` 무접촉이 이 표의 뜻이다: 따도 나무는 안 죽는다. 재고만 준다(`server/trees.js fruitTake`).
//     그래서 `RESOURCE_HP_TABLE` 에 새 종류를 만들지 않았다 — 같은 나무의 다른 손짓일 뿐이다.
//   키는 **반드시 위 표의 부분집합**이어야 한다(하네스가 본다).
const RESOURCE_VERBS_ALT = { tree: '열매 따기' };

// ★★[T126 2026-09-05 재민 확정 · T82·T90 회부 "NPC 우클릭 동사"] **사람에게 쓰는 동사 이름표.**
//   T90 의 `RESOURCE_VERBS` 와 **같은 문법**이다: 정본은 여기, 통로는 `welcome`, 클라는 표만 읽고
//   **폴백을 두지 않는다**(서버가 모르는 키면 키가 그대로 뜬다 — 조용히 접히는 것보다 낫다).
//   ⚠새 동사가 아니다. 둘 다 **이미 있는 문**이다:
//     talk  → 종전 근접 브리핑이 쓰던 `village_brief` 그대로(새 메시지 0 · 새 문장 0 —
//             무엇을 말할지는 `events.briefLine` 하나가 정한다. 사건이 없으면 그 함수가
//             "별일 없네…" 를 낸다. 클라는 한 글자도 안 짓는다).
//     trade → 종전 거래소 탭을 여는 그 길(`openSide('trade')`) — 새 패널 0.
const NPC_VERBS = { talk: '말 걸기', trade: '거래' };

// ★다른 정본이 없는 이름 — 여기 말고 갈 데가 있으면 거기로 옮겨라.
const NO_CANON = {
  jade: '옥',
  ore_chunk: '원석(kg·미확인)',   // 선광 전 미확인 덩이. `specialty` 는 무게만 알고 이름은 모른다.
  // ★[T507] 자연물 **종류**의 이름(커서 이름표 한 낱말) — 동사 표(`RESOURCE_VERBS`)는 동사지 이름이 아니고,
  //   다른 정본이 없다(`chunk.js RESOURCE_HP_TABLE` 는 키만 안다). 나무는 종이 있으면 종 이름(`tree_species.json`)이 먼저다.
  //   `herb`·`ore` 는 품목 이름표에 이미 있다(덮지 않는다 — 제2 규약).
  tree: '나무', rock: '바위', berry_bush: '덤불', water_pool: '물웅덩이', meteorite: '운석',
  vegetable: '나물',   // ★[T2261 덧] 나물밭 품목 — 이름표 정본에 없어 「지금 할 일」에 `vegetable` 키가 그대로 떴다(봄 손님 판 · 다른 정본이 생기면 그쪽이 먼저)
};

// 괄호 안 영문 꼬리를 뗀다 — `BUILDING_RECIPES.label` 은 '벽 (Wall)' 꼴이고 화면엔 '벽' 이 맞다.
function koOfLabel(s) { return String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim(); }

// ★품목 이름표 정본 = zone 의 표 + 자원 정본 + 건축 레시피 라벨 + 정본 없는 것 몇.
//   순서가 규약이다: base 의 유효한 이름은 보존하고, 영문 키 폴백은 정본 라벨로 채운다.
function itemLabels(base, buildingRecipes, itemRecipes) {
  const out = Object.assign({}, base || {});
  const R = Specialty.RESOURCES || {};
  for (const k of Object.keys(R)) { const ko = R[k] && R[k].ko; if (ko && !out[k]) out[k] = ko; }
  for (const k of Object.keys(buildingRecipes || {})) {
    const ko = koOfLabel(buildingRecipes[k] && buildingRecipes[k].label);
    if (ko && (!out[k] || out[k] === k)) out[k] = ko;
  }
  for (const k of Object.keys(itemRecipes || {})) {
    const ko = koOfLabel(itemRecipes[k] && itemRecipes[k].label);
    if (ko && (!out[k] || out[k] === k)) out[k] = ko;
  }
  for (const k of Object.keys(NO_CANON)) if (!out[k]) out[k] = NO_CANON[k];
  return out;
}

module.exports = { CATEGORY_KO, RESOURCE_VERBS, RESOURCE_VERBS_ALT, NPC_VERBS, NO_CANON, itemLabels, koOfLabel };
