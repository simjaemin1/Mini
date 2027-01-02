// === server/events.js — 사건 장부(event ledger) ================================
//
// ★설계 근거: `설계_게임성_사건레이어_TODO.md` §3.1/§3.2/§3.3 [재민 확정 2026-08-25]
//   "tickVillage 하루 경계에서 유의미한 변화를 사건 레코드로 영속화 …
//    소비처 전부 이 장부 하나에서: 소문·게시판·의뢰·연대기·복귀 브리핑. 따로 만들지 말 것."
//
// ─────────────────────────────────────────────────────────────────────────────
// ★★이 파일의 제1 규약: **장부는 관측자다. econ 을 건드리지 않는다.**
//
//   · 재고·소비EMA·가격은 **econ 정본 필드·함수**를 그대로 읽는다. 장부용으로 다시 계산하지 않는다.
//     (배치 7 오진의 재발 방지 — 계측 스크립트가 정본 판독기 대신 JSON 을 직접 파싱해서
//      "지도에 철 0개"라는 **틀린 회부**를 냈다. 엔진엔 "사본 금지"를 지키고 계측기에서 어겼다.)
//   · 검출기 상태(가격 EMA·래치)는 **이 모듈 안에만** 산다. econ 마을 객체에 필드를 붙이지 않는다
//     — 붙이면 serializeEcon 이 DB 로 퍼 나르고, 언젠가 그게 econ 상태인 척한다.
//   · `world.events` 는 **이미 econ 이 쓰는 이름**(재해 이벤트 큐, economy-sim.js:3575 processEvents).
//     장부는 그 근처에도 안 간다.
//   ⇒ 검사: `scanDay()` 전후로 econ 상태가 비트 동일해야 한다(test-events ⑧).
//
// ★제2 규약: **뉴스는 평소에서 벗어난 것**이므로 사건은 **에지 트리거**다.
//   "오늘도 소금이 없다"는 뉴스가 아니다. 조건이 **거짓→참으로 바뀌는 그 날** 1건만 낸다.
//   경계에서 떠는 것(chatter)은 히스테리시스 밴드로 막는다(들어갈 때와 나올 때 문턱이 다르다).
//
// ★제3 규약: **문턱은 전부 env 손잡이 · 기본값이 채택값**(A/B 재현 규약, lab-wiring-check [A2] 정신).
//
// ★★제4 규약 [T7 2026-09-01]: **사건은 순간 전파되지 않는다.**
//   마을 V 에서 사건 e 가 보인다 ⇔ `today ≥ e.day + (출발 마을 → V 도달 일수)`.
//   도달 일수의 정본은 `server/rumor.js` 하나이고, 그 시계는 **econ 캐러밴 시계**다(시계 둘 금지).
//   촌장 브리핑·게시판·시작 화면 근황이 **전부 `visibleEvents` 하나를 통해서만** 사건을 본다 —
//   사본을 만들면 그날 "촌장은 아는데 게시판은 모르는" 마을이 생긴다.
//   ⚠도달 전 사건은 **없는 것과 같다**. "소문이 퍼지는 중" 같은 메타 표시를 만들지 마라(디에게틱).
//
// ★★채택 근거 — 실지도 51마을 3시드(1020·7·42) 800일 실측(`scripts/ev-density.js`).
//   재민 확정 목표는 "마을당 2~3일에 1건"이다. 세 후보를 **같은 틱 스트림 위에** 동시에 얹어 쟀다
//   (장부는 관측자라 여러 개를 한 세계에 달 수 있다 — 카오스 잡음 0 인 A/B):
//     A ±40% · H1.35 : 1.94 / 1.92 / 1.92 일  ← **목표 밖**(너무 잦다)
//     B ±55% · H1.60 : 2.08 / 2.08 / 2.07 일  ← 목표 하단
//     C ±70% · H1.60 : 2.21 / 2.22 / 2.22 일  ← 그때의 채택
//   되돌리기: `EV_PRICE_UP=0.40 EV_PRICE_DOWN=0.40 EV_HYST=1.35` 로 그 판이 정확히 재현된다.
//
// ★★★재정박 2 [재민 확정 2026-09-05 · T94] — **세계가 옮겨 갔으므로 문턱을 옮긴다.**
//   T63 은 "문턱은 범인이 아니다"로 끝났다(늘어난 것의 ⅔가 재고였고, 가격 문턱으로는 재고를 못 깎는다).
//   **T73(생곡을 식량으로 계상)이 그 판정을 뒤집었다.** 되돌림 스위치(`T73_RAWGRAIN=0`)로 두 세계를
//   나란히 재 보면(시드 1020 · 같은 계측기):
//     Δ(되돌림 → T73) = +1,166건 중 **가격 +814(70%)** · 재고 +382 · 일 −30
//     그 가격 +814 의 정체는 **쌀·밀 두 품목**이다 — 급등 rice +297·wheat +227 · 급락 rice +243·wheat +232
//     (품목 **종수는 안 늘었다**: 급등 40종→39종 · 급락 41종→42종. 같은 품목이 더 자주 뛴 것이다.)
//   ⇒ 이번엔 늘어난 축과 손잡이가 **같다**. T63 이 처방 A 를 물린 이유가 여기서는 성립하지 않는다.
//
//   실지도 51마을 3시드 800일 · 같은 틱 스트림 위 장부 여덟(카오스 잡음 0) · ㉯ 값 유형 밀도:
//     ±70(T63 채택) : 1.90 / 2.01 / 1.94 일  ← **셋 중 둘이 하한 밑**
//     ±80 · H1.60   : 1.98 / 2.11 / 2.04 일
//     ±85 · H1.60   : 2.03 / 2.16 / 2.09 일  ← 여유 0.03 — 얇다
//     ±90 · H1.60   : 2.09 / 2.22 / 2.16 일  ← **채택**(세 시드 전부 안 · 최소 여유 0.09)
//     ±95 · H1.60   : 2.17 / 2.30 / 2.24 일  ← 두 읽기 모두 안이지만 **급락 −29%**
//   비용(시드 1020 · ±70→±90): 급등 −7.5% · 급락 −20.4% · **재고 유형 0건 · 일 유형 0건 · 게시 의뢰 0건**
//   (`HYST` 를 1.60 에 고정했기 때문이다 — HYST 는 재고 래치 해제도 쓰는 **공유 손잡이**다 · test-events ㊷).
//   ⚠**`PRICE_DOWN` 의 남은 여행 거리는 0.10 뿐이다** — `dnOn = 1 − DOWN` 이라 DOWN ≥ 1.0 이면
//     급락이 **구조적으로 0** 이 된다(T63 이 잰 절벽). T86(식단 예산)이 밀도를 더 내리면
//     이 손잡이로는 못 넘는다 ⇒ 그때는 손잡이가 아니라 **읽기나 세계**를 봐야 한다(회부).
//   되돌리기: `EV_PRICE_UP=0.70 EV_PRICE_DOWN=0.70` → T63/T73 판을 **비트 동일** 재현.
//   ⚠`SHORT_DAYS`(부족 정의)는 밀도 튜닝에 **쓰지 않았다** — 그 값은 게시판 의뢰의 정의이기도 해서
//     밀도 맞추자고 흔들면 "부족"의 뜻이 바뀐다. 밀도는 가격 문턱과 히스테리시스로만 맞췄다.
//
// mag 의 정의 — 전 타입 공통 **관측값 ÷ 기준값**:
//   STOCK_SHORTAGE  mag = 재고 ÷ (소비EMA×SHORT_DAYS)     → <1, 작을수록 심각
//   STOCK_GLUT      mag = 재고 ÷ (소비EMA×GLUT_DAYS)      → >1, 클수록 심각
//   PRICE_SPIKE     mag = 오늘가 ÷ 30일 자기평균           → >1+UP
//   PRICE_DROP      mag = 오늘가 ÷ 30일 자기평균           → <1−DOWN
//   CARAVAN_LATE    mag = 지연일수 ÷ LATE_DAYS             → ≥1
//   SEASON_CHANGE   mag = 1 (이상이 아니라 달력)
//   ⇒ 심각도 정렬은 |ln(mag)| 하나로 전 타입을 견줄 수 있다(briefing 상위 N 선정).
//
// ★★제5 규약 [T50 2026-09-02]: **세계의 "일"에는 sev 눈금이 없다 — 축을 둘로 둔다.**
//   2차 유형(아래)은 값의 이탈이 아니라 **일어난 일**이다. econ 이 스스로 세운 상태를 읽을 뿐이고,
//   장부는 그 상태가 바뀌는 **에지**만 본다(각본 금지 — 사건을 내려고 세계에 심은 장치는 하나도 없다).
//     HARVEST_BOON    mag = econ `_yearShock` 의 비옥도 배수(풍년 1.30)
//     HARVEST_BLIGHT  mag = 같은 배수(흉년 0.70)
//     WEATHER         mag = econ `_weather` 배수 중 **1 에서 가장 멀리 벗어난 것**(가뭄 0.65 …)
//     POP_COLLAPSE    mag = 오늘 인구 ÷ 인구 자기평균(가격 이탈과 **같은 문법**)
//     CARAVAN_RAIDED  mag = 그날 털린 캐러밴 수 ÷ RAID_N (CARAVAN_LATE 와 같은 문법)
//     TRADER_KILLED   mag = 그날 돌아오지 못한 행상 수 ÷ RAID_N
//     BUILT           mag = 1 (이상이 아니라 완공)
//     FIRST_GOODS     mag = 1 (이상이 아니라 처음)
//     WINTER_KEPT     mag = 그해 겨울 목표 달성률 (≥1)          [T20]
//     RESCUED         mag = 남은 구조창 ÷ 구조창 (0~1)          [T119]
//                     ⇒ 늦게 살아났을수록 작고 |ln(mag)| 가 커진다 — 계절 연표에서 **구사일생이 먼저 선다**.
//                       마을 이송은 창이 다 지난 뒤라 바닥값(0.01)이고, 그래서 제일 무겁다.
//     WINTER_SHORT    mag = 같은 달성률 (<1)
//     DISSOLVED       mag = 남은 인구 ÷ 그 마을 인구 최고치(`_bdtPeak`)  [T572] — 도적 층이 econ 에 세우는 `_banditized` 의 에지
//     EMPTIED         mag = 1 (이상이 아니라 일 — 마지막 사람이 사라진 날)  [T572]
//     STARVED         mag = 1 (이상이 아니라 일 — 그 계절 그 마을에서 처음 굶어 죽은 몸)  [T590] — 몸 층이 넘긴 것만
//   ⚠**sev 로만 정렬하면 이 일곱은 영원히 안 보인다.** 흉년은 sev 0.36 이고 소금값 9배는 2.2 라,
//     한 자로 재면 촌장은 흉년 대신 소금값을 말한다. 그게 T18 회부 A-1 의 내용이고 이 배치가 온 이유다.
//   ⇒ 정렬·연표 자격은 **`heavier()` 하나**를 통한다: 일이 먼저 서고, 그 안에서 sev 로 견준다.
//     근거는 발명이 아니라 실측이다 — 실지도 51마을 800일 3시드에서 값 유형 18,434건 대 일 유형 623건.
//     **드문 것은 걸러낼 필요가 없고, 흔한 것은 걸러야 한다.** 그 비대칭이 두 축의 전부다.
'use strict';

const path = require('path');

// 한글 이름 — **표시 전용**이다(경제 로직 아님). specialty 정본에 있으면 그것을 쓰고,
// 없는 기초 재화만 여기서 채운다(specialty.js 는 특산물 표라 food/wood/stone 이 없다).
let _SPEC = null;
try { _SPEC = require(path.join(__dirname, 'specialty')).RESOURCES; } catch (e) { _SPEC = null; }
const KO_BASE = {
  food: '곡식', fish: '생선', meat: '고기', cooked_food: '익힌 음식', fruit: '열매',
  vegetable: '남새', mushroom: '버섯', wood: '나무', stone: '돌', twig: '삭정이',
  pebble: '자갈', tool: '연장', iron_tool: '쇠연장', bronze_tool: '청동 연장',
  ore: '광석', iron: '철', copper: '구리', tin: '주석', lead: '납', silver: '은', gold: '금',
  weapon: '무기', armor: '갑옷', hide: '가죽', bone: '뼈', clothes: '옷', herb: '약초',
  clay: '진흙', charcoal: '숯', hemp: '삼', ramie: '모시', salt: '소금', water: '물',
};
function koRes(r) {
  if (KO_BASE[r]) return KO_BASE[r];
  if (_SPEC && _SPEC[r] && _SPEC[r].ko) return _SPEC[r].ko;
  return r;
}

// ── 손잡이 ────────────────────────────────────────────────────────────────────
const _num = (envName, def) => {
  const x = parseFloat(process.env[envName] != null ? process.env[envName] : '');
  return isFinite(x) ? x : def;
};
const CFG = {
  SHORT_DAYS: _num('EV_SHORT_DAYS', 5),      // 재고 < 소비EMA×이 일수 → 부족
  GLUT_DAYS: _num('EV_GLUT_DAYS', 45),       // 재고 > 소비EMA×이 일수 → 과잉(소비EMA>0 일 때만)
  HYST: _num('EV_HYST', 1.60),               // 히스테리시스 폭 — 해제는 진입 문턱×이 배수 ★채택값
  PRICE_WIN: _num('EV_PRICE_WIN', 30),       // 자기평균 창(EMA α=1/WIN — _consEMA 와 같은 문법)
  PRICE_UP: _num('EV_PRICE_UP', 0.90),       // +90% 이탈 → 급등 ★채택값[T94] (T63 판은 0.70)
  PRICE_DOWN: _num('EV_PRICE_DOWN', 0.90),   // −90% 이탈 → 급락 ★채택값[T94] (T63 판은 0.70 · 1.0 이면 급락 0)
  PRICE_MIN: _num('EV_PRICE_MIN', 0.05),     // 이보다 싼 시세는 판정 제외(0 근방 비율 폭발 차단)
  LATE_DAYS: _num('EV_LATE_DAYS', 1),        // 교역 도착 지연 이 일수 이상 → 지연 사건
  KEEP_DAYS: _num('EV_KEEP_DAYS', 90),       // 마을당 링버퍼·DB 보존 일수
  MAX_DAY: _num('EV_MAX_DAY', 0),            // 마을당 하루 사건 상한(0=무제한). 잘린 수는 stats.capped 로 보고
  REQ_DAYS: _num('EV_REQ_DAYS', 1),          // 의뢰 수량 = 소비EMA × 이 일수
  REQ_PREMIUM: _num('EV_REQ_PREMIUM', 0.20), // 보상 프리미엄 +20%
  // ★★[재민 확정 2026-08-25 · B-1] **물리 상한**. 비율 캡으로 값을 깎지 않는다 —
  //   보상은 마을 **실재고**에서만 나오고, 한 의뢰가 그 품목 재고의 이 비율을 넘겨 지불할 수 없다.
  //   "마을은 없는 걸 못 준다"가 유일한 제한이고, 그 제한은 **보상이 아니라 의뢰 크기**로 흡수한다.
  REW_STOCK_FRAC: _num('EV_REW_STOCK_FRAC', 0.25),
  REQ_MAX_PC: _num('EV_REQ_MAX_PC', 0.25),   // (구명 — REW_STOCK_FRAC 로 대체. 호환용으로만 남긴다)
  REQ_COOLDOWN: _num('EV_REQ_COOLDOWN', 3),  // 다 채워진 의뢰를 다시 걸기까지 쉬는 일수
  // ★비율 상한(0=무제한, **기본 OFF 유지가 재민 확정**). 극단 시세는 극단 부족의 신호고,
  //   그 보상이 플레이어를 걷게 만드는 게 의뢰 생성기의 존재 이유다 — 보이지 않는 손으로 깎지 않는다.
  //   켜면 **게시된 보상이 등가보다 낮아진다**(그게 이 손잡이의 뜻이다). 기본값은 끔.
  REQ_REW_CAP: _num('EV_REQ_REW_CAP', 0),
  // ★[T2469 · 재민 판정 141 「농사꾼 열흘치까지」] 부탁 하나 삯의 위 끝(곡식으로 친 값) = 농사꾼 하루 벌이 × 날. 하루 2.61 은 잰 값이다(51마을 가운데 · 보고 T2166 21줄) — 코드에 정본이 없어 여기 한 번만 적는다.
  FARMER_DAY: _num('EV_FARMER_DAY', 2.61),
  PAY_CAP_DAYS: _num('EV_PAY_CAP_DAYS', 10),
  BRIEF_N: _num('EV_BRIEF_N', 3),            // 촌장이 한 번에 전하는 건수
  // ★★[T7 2026-09-01] 복귀 브리핑 — 자리 비운 동안 **이 마을에 도달한** 사건을 몇 줄까지 전하는가.
  //   ⚠클라(`public/client/30-n-net.js`)의 말풍선은 `lines.slice(0, 3)` 이다 — 3 을 넘겨 보내면
  //     말풍선엔 3줄만 뜬다(알림 한 줄은 lines[0]). 기본 3 은 그 상한과 맞춘 값이다.
  RETURN_N: _num('EV_RETURN_N', 3),
  // 부재가 이 일수 미만이면 평소 브리핑 그대로 — 잠깐 나갔다 온 사람에게 잔소리하지 않는다.
  RETURN_MIN_DAYS: _num('EV_RETURN_MIN_DAYS', 1),
  // ★★[T18 2026-09-01] **연대기에 남을 만큼 큰 사건인가** — |ln(mag)| 문턱.
  //   왜 문턱인가: 사건 등급 필드는 **없다**(§0-ⓓ 실측). 있는 건 `sev = |ln(관측÷기준)|` 하나뿐이고,
  //   그건 이미 전 타입을 견주라고 만든 축이다(파일 머리 mag 정의). 새 등급표를 발명하는 대신
  //   그 축에 선을 긋는다 — **차등의 근거는 세계의 실제 데이터**(재민 확정 08-26).
  //   채택값 근거는 `scripts/ev-density.js` ⓔ 스윕(실지도 51마을 800일).
  //   ★채택 2.2 = **평소의 9배(또는 1/9)로 벗어난 일**(e^2.2 ≈ 9.0). 실지도 51마을 800일에서
  //     마을·계절당 14.4건 — 아래 상한 5로 추리면 "그 계절 다섯 가지 일"이 된다.
  CHRON_SEV: _num('EV_CHRON_SEV', 2.2),
  // ★★**이웃 마을 소식은 더 높은 문턱을 넘어야 한다.** 안 그러면 연표가 51마을의 잡음으로 덮인다
  //   (마을 하나의 연표에 다른 50곳의 사건이 전부 후보로 들어온다 — 계절당 700건 넘는다).
  //   3.5 = **33배 벗어난 일**(e^3.5 ≈ 33). 그쯤 돼야 남의 마을 일이 여기까지 회자된다.
  CHRON_FOREIGN_SEV: _num('EV_CHRON_FOREIGN_SEV', 3.5),
  // 한 계절에 실을 **이웃 마을 소식** 최대 줄 수(우리 마을 몫과 따로 센다).
  CHRON_FOREIGN: _num('EV_CHRON_FOREIGN', 2),
  // ★★한 계절 칸에 실을 최대 줄 수. 문턱만으로는 밀도가 세계 상태에 따라 흔들려
  //   어떤 해는 두 줄, 어떤 해는 200줄이 된다 — 연표는 **읽히는 것**이 목적이라 상한이 필요하다.
  //   자르는 기준은 **심각도**(그 계절에 가장 유난했던 것)이고, 잘린 수는 **반드시 보고한다**
  //   (조용한 절단 금지 — `commit` 의 `stats.capped` 와 같은 규약).
  CHRON_PER_SEASON: _num('EV_CHRON_PER_SEASON', 5),
  // ★★[T50 2026-09-02] **인구 축** — 재고가 아니라 **사람**이 주는 것. `STOCK_SHORTAGE` 와 다른 축이다
  //   (저건 곳간이 비는 일이고 이건 마을이 비는 일이다). 문법은 가격 이탈과 똑같다 —
  //   자기평균(EMA) 대비 이탈 + 에지 + 히스테리시스(`HYST` 공유). 상수는 **하나도 베끼지 않았다**:
  //   `bandits.js` 의 해체 판정(순감 5일·식량 3일치·잔존 55%)은 **도적단 결성의 조건**이고
  //   이건 **촌장이 하는 말**이다. 두 값이 갈라져도 서로 무해해야 하므로 각자 자기 근거를 갖는다.
  //   ★채택 근거: `scripts/ev-sources.js` ⓖ 스윕(실지도 51마을 800일 3시드).
  POP_WIN: _num('EV_POP_WIN', 90),        // 인구 자기평균 창(한 계절 — 계절 이주·아사가 한 창에 담긴다)
  POP_DOWN: _num('EV_POP_DOWN', 0.30),    // 자기평균 대비 −30% → 붕괴 위기 ★채택값
  POP_MIN: _num('EV_POP_MIN', 5),         // 이 인원 미만은 판정 제외(3명 마을의 1명은 33% 다 — 뉴스가 아니라 산수)
  RAID_N: _num('EV_RAID_N', 1),           // 약탈 mag 기준(CARAVAN_LATE 의 LATE_DAYS 와 같은 자리)
  FIRST_MIN: _num('EV_FIRST_MIN', 1),     // 이만큼은 실제로 들어와야 "처음 들어왔다"고 한다
  // ★★A/B 단일 손잡이 — `EV_DEEDS_OFF=1` 이면 **T50 이전 동작이 정확히 재현된다**
  //   (일 유형이 하나도 안 나고, 검출기도 안 돌고, 정렬도 sev 하나로 돌아간다).
  //   T7 의 `RUMOR_OFF` 와 같은 자리다 — 배치의 기여를 재려면 되돌릴 줄 하나가 있어야 한다.
  DEEDS_OFF: _num('EV_DEEDS_OFF', 0),
  // ★★[T127 2026-09-05] 소문 왜곡 되돌림 — `T127_BLUR=0` 이면 뭉갬이 통째로 꺼진다(T127 이전 동작).
  //   T7 의 `RUMOR_OFF`·T50 의 `EV_DEEDS_OFF` 와 **같은 자리**다 — 배치의 기여를 재려면 되돌릴 줄이 있어야 한다.
  //   ⚠새 손잡이가 아니라 **스위치**다(눈금은 손잡이가 아니라 mag 자신의 자릿수에서 나온다 — 새 수 0).
  BLUR: _num('T127_BLUR', 1),
  // ★★[T133 2026-09-06] **장부는 하역 뒤의 값을 본다** — `T133_FRESH=0` 이면 T133 이전 동작
  //   (하루 캐시 = 하역 전 시세)이 정확히 재현된다. T127 의 `BLUR` 와 같은 자리다.
  //   ⚠새 손잡이가 아니라 **스위치**다(문턱도 계수도 아니다 — 무엇을 읽느냐만 바뀐다).
  PRICE_FRESH: _num('T133_FRESH', 1),
};
// ★연표에 실을 사건 유형 — 기본은 **계절 전환을 뺀 전부**다.
//   계절은 사건이 아니라 **연표의 축**이라(연·계절로 묶는 그 기준) 항목으로 또 적으면 겹친다.
const CHRON_TYPES = String(process.env.EV_CHRON_TYPES || 'STOCK_SHORTAGE,STOCK_GLUT,PRICE_SPIKE,PRICE_DROP,CARAVAN_LATE')
  .split(',').map((x) => x.trim()).filter(Boolean);

const TYPES = ['STOCK_SHORTAGE', 'STOCK_GLUT', 'PRICE_SPIKE', 'PRICE_DROP', 'CARAVAN_LATE', 'SEASON_CHANGE',
  // ★[T50 2026-09-02] 2차 — 세계의 "일". 원천이 §0 에서 실증된 것만 여기 있다(원천 없는 후보는 회부).
  'HARVEST_BOON', 'HARVEST_BLIGHT', 'WEATHER', 'POP_COLLAPSE', 'CARAVAN_RAIDED', 'TRADER_KILLED', 'BUILT', 'FIRST_GOODS',
  // ★[T20 2026-09-02] 겨울나기 공동 프로젝트의 **판정**. 공표는 사건이 아니라 `SEASON_CHANGE` 의 meta 다.
  //   ★[T779 2026-10-18] 프로젝트는 걷었다(새로 생기지 않는다) — 이미 연표에 쓰인 옛 판정을 읽으려고 유형 이름은 남긴다(연표는 영구).
  'WINTER_KEPT', 'WINTER_SHORT',
  // ★[T119 2026-09-05] **구조** — 쓰러진 사람이 살아난 그 순간. 원천 둘 다 실데이터다(§0-ⓐ):
  //   `zone.js` `resolveDowned`(마을 이송) · `tickDowned`(사람이 업어 일으킴). 각본 0.
  'RESCUED',
  // ★[T572 2026-10-03] **사람 줄어듦의 끝** — 라이브 50곳 중 11곳이 비었는데 연표에 한 줄도 없었다(언제·왜를 DB 가 모른다).
  //   둘 다 **이미 세계에 있는 일**의 에지를 읽는다(각본 0 · 새 수 0):
  //   `DISSOLVED` = 도적 층(`server/bandits.js` 해체 전환)이 econ 에 세우는 `_banditized` 가 선 날 — 남은 사람들이 마을을 버리고 도적단이 됐다.
  //   `EMPTIED`   = econ 인구(`npcs`)가 0 이 된 날 — 어제까지 사람이 있었고 오늘 없다(죽음이든 떠남이든 끝은 하나다).
  'DISSOLVED', 'EMPTIED',
  // ★[T590 2026-10-03] **굶어 죽음** — 몸 층(`villages.js` T590)이 기근 날(`villageFamine` = econ `_dpDebug.hunger < 0`) 그 자리에서 죽은 몸을 넘긴다.
  //   구조(`RESCUED`)와 같은 자리·같은 문법(호스트가 넘긴 것만 · 랩엔 몸이 없어 구조적으로 0 건 — 각본 0).
  //   ★에지 = **그 마을 그 계절의 첫 몸 하나**(계절 = 연표의 축 · 새 수 0). 몸마다 적으면 기근 한 철이 연표 다섯 칸을 덮어
  //     같은 철의 `EMPTIED`·`DISSOLVED` 가 잘린다(`CHRON_PER_SEASON` · 일 유형은 sev 로 견준다 — 보고/T590 §2).
  'STARVED',
  // ★[T1432 2026-11-22 · 재민 판정 36] **쓰러져 죽음** — 몸 층(`villages.js t1432Die` · 존 손잡이 `T1432_NPC_DEATH`)이 짐승 · 사람 손에 쓰러진 마을 몸을 넘긴다(끔 = 0 건).
  //   굶어 죽음(`STARVED`)과 같은 자리 · 같은 문법 · 같은 에지(그 마을 그 철 첫 몸) — `item` = 'wild'(짐승) · 'other'(그 밖).
  'SLAIN',
  // ★[T1535 2026-11-30 · ★재민 판정 97 가] **흔적** — 아무도 못 본 해코지의 자국을 그 마을 깬 몸이 본 날(존 `_t1535Sweep` → `villages.js t1535Saw` · 손잡이 `T1447_PERSON_GRUDGE` 안 · 끔 = 0 건).
  //   같은 날 같은 것(종류 · 이름)은 한 줄 · `item` = '종류|이름|쪽,쪽'(다섯 필드로 문장이 선다 — ㉝ 계약) · `mag` = 그날 본 자국 수(줄은 하나 · 여럿만 말한다).
  //   ★일 유형이다(아래 `DEED_TYPES`) — 마을 소식 칸은 들은 날 차례 · 같은 날이면 일이 값보다 먼저 선다(`heavier`). 값 유형이면 sev 0 이라
  //     시세가 흔들린 날 여덟 줄 밖으로 밀려 그 한 줄이 안 보인다(T1535 봇 판에서 실제로 밀렸다). 이웃 연표에는 안 선다(`DEED_FOREIGN` 밖 — 남의 마을 좀도둑은 회자되지 않는다).
  'TRACE',
  // ★[T2204 2026-12-13] **제 마을 싸움** — 호스트(`villages.js _t2204*`)가 넘긴 것만(구조 · 쓰러짐과 같은 자리 · 각본 0). `item` = 갈래(decl · come · winA · loseD · loseA · winD · pullA · pullD · tribA · tribP · tribR)
  //   meta = { o: 상대 마을 이름 · n: 나선 사람 · d: 죽은 사람 · c: 사로잡힘/끌려감 · f: 하루치 먹을거리 몫 } — 마을이 실제로 센 수만. 일 유형 · 이웃 연표 밖(`DEED_FOREIGN` 밖 — 먼 마을 싸움은 안 번진다).
  'WAR'];
// ★★[T50] **"일" 유형** — 값의 이탈이 아니라 일어난 일. 정렬에서 먼저 서고, 연표 sev 문턱을 면제받는다.
//   면제의 근거는 **드묾**이다(실측 3.3%). 이 목록에 흔한 유형을 넣으면 그 순간 연표가 그것으로 덮인다.
const DEED_TYPES = String(process.env.EV_DEED_TYPES
  || 'HARVEST_BOON,HARVEST_BLIGHT,WEATHER,POP_COLLAPSE,CARAVAN_RAIDED,TRADER_KILLED,BUILT,FIRST_GOODS,WINTER_KEPT,WINTER_SHORT,RESCUED,DISSOLVED,EMPTIED,STARVED,SLAIN,TRACE,WAR')   // ★[T1432] SLAIN — 일 유형(끔 = 0 건) · ★[T1535] TRACE — 일 유형(손잡이 끔 = 0 건 · 호스트가 넘길 때만)
  .split(',').map((x) => x.trim()).filter(Boolean);
// ★이웃 마을에서 **여기까지 회자되는** 일. 날씨(573건 — 국지적이고 일주일이면 끝난다)·완공(남의 집)·
//   첫 물건(남의 곳간)은 빠진다. 남는 것은 그 마을의 운과 사람과 길의 안부다.
//   ⚠[T20] 겨울나기 판정도 **빠진다** — 남의 마을이 올겨울 넉넉한지는 이 마을 연표에 적을 일이 아니다.
//   ⚠[T119] **구조(`RESCUED`)도 빠진다** — 이웃 마을에 회자되는 것은 *그 마을의* 운·사람·길이지
//     한 사람이 하루 살아난 일이 아니다(`POP_COLLAPSE` 가 여기 있는 것은 마을이 죽어 가서다).
//     이 목록은 짧아야 한다: 흔한 유형이 들어오는 순간 이웃 연표가 그것으로 덮인다.
const DEED_FOREIGN = String(process.env.EV_DEED_FOREIGN
  || 'HARVEST_BOON,HARVEST_BLIGHT,POP_COLLAPSE,CARAVAN_RAIDED,TRADER_KILLED,DISSOLVED,EMPTIED')
  .split(',').map((x) => x.trim()).filter(Boolean);

// ★게시판이 다루는 품목은 **플레이어가 실제로 낼 수 있는 것**뿐이다.
//   정본은 `villages.playerVillageDepositMap()`(플레이어 아이템 ↔ econ 재화 대응표) 하나다 —
//   여기서 그 표를 다시 적지 않고 **주입받는다**(사본 금지). 주입이 없으면 게시판은 조용히 비어 있다:
//   낼 수 없는 의뢰는 의뢰가 아니라 벽이다.
function buildDeliverable(depositMap) {
  const items = new Map();    // econ 재화 → [플레이어 아이템…] (cooked_food 처럼 여럿이 매핑된다)
  const toEcon = new Map();   // econ 재화 → 대표 플레이어 아이템(보상 지급용 역방향)
  const fromEcon = new Set(); // 플레이어가 낼 수 있는 econ 재화(의뢰 대상)
  for (const [item, res] of Object.entries(depositMap || {})) {
    fromEcon.add(res);
    if (!items.has(res)) items.set(res, []);
    items.get(res).push(item);
    if (!toEcon.has(res)) toEcon.set(res, item);   // 첫 항목이 대표
  }
  const D = { items, toEcon, fromEcon, sorted: _sortedForms(depositMap, items), hunt: _huntForms(items) };
  //   ★[T2386] 익힌 것의 몫은 처음 읽힐 때 세운다 — 존은 조리 표를 열량 정본에 걸기(`kcal.installCookRecipes`) **전에** 장부를 지어, 그때는 익힌 것의 열량이 0 이다. 한 번 서면 그 표로 굳는다.
  if (process.env.T2386_COOKED_PAY !== '0' && items.has('cooked_food')) {
    const H = D.hunt; let done = false;
    Object.defineProperty(D, 'hunt', { enumerable: true, get() { if (!done) { const c = _cookedForms(items); if (c) { H.set('cooked_food', c); done = true; } } return H; } });
  }
  return D;
}
// ★★[T2364 2026-12-24 · PM 카드 · 손잡이 `T2364_SORTED_ORE` 켬 기본 · `=0` = 빈 표 = 종전] **광석 부탁은 플레이어가 그 광맥에서 실제로 얻는 꼴도 받는다.**
//   플레이어가 캔 돌덩이는 가려내야 손에 들어오고(`zone.js trySortOre`) 그때 이름은 「금」 · 「은」 · 「철 정광」이다 — 부탁이 구하는 「금 광석」(`ore_gold`)은 캐서는 안 나왔다.
//   가려낸 1개 = 광석 1개: 돌덩이 하나(3.5 kg)를 가려낸 것이라 가려내기 수율이 1 이다. 제련(econ `SMELT_YIELD` 0.33)을 거친 금속이 아니다 — 0.33 으로 치면 캔 것 하나에 삯이 세 배가 된다.
//   ⚠**부탁 납품만** 읽는 표다. `items` · `toEcon` · `fromEcon` 에 안 넣는다 — 넣으면 거래소 · 기부 · 게시까지 넓어진다.
//   ⚠곳간이 제 이름으로 이미 받는 물건(소금 …)은 뺀다: 거래소에서 싸게 사서 광석 삯을 받는 고리가 된다. 철 정광만 예외 — 곳간은 그것을 광석보다 비싼 철(`iron`)로 받는다.
function _sortedForms(depositMap, items) {
  const out = new Map();
  if (process.env.T2364_SORTED_ORE === '0') return out;
  const OG = require('./ore-goods');
  for (const res of items.keys()) {
    const m = OG.mineralOf(res), it = m === 'iron' ? 'iron_ore' : m;   // `trySortOre` 가 손에 쥐여 주는 이름(철만 정광)
    if (it && (it === 'iron_ore' || !depositMap[it])) out.set(res, it);
  }
  return out;
}
// ★★[T2378 2026-12-25 · PM 카드 · 손잡이 `T2378_HUNT_PAY` 켬 기본 · `=0` = 빈 표 = 종전] **가죽 · 고기 부탁은 짐승을 잡아 얻는 꼴도 받는다.**
//   짐승이 내주는 것은 무두질 가죽 · 모피 · 사슴·들짐승고기(`animals.js` drops)인데 부탁은 가죽(`hide`) · 날고기(`meat_raw`)만 받아 사냥으로는 못 채웠다.
//   값 = 그 하나가 부탁 몇 개 몫인가. 가죽 붙이 1 = 1. 고기는 열량 몫(`kcal.js` 낱개 열량의 비) — 10 퍼센트 안이면 1, 아니면 그 비(사슴 1,200 ÷ 날고기 1,500 = 0.8).
//   ⚠**부탁 납품만** 읽는 표다(위 `sorted` 와 같은 까닭으로 `items` · `toEcon` · `fromEcon` 에 안 넣는다). 곳간에는 그 부탁의 칸(가죽 · 고기)으로 든다.
const HUNT_SAME = 0.10;   // 이 안이면 같은 열량으로 친다(PM)
function _huntForms(items) {
  const out = new Map();
  if (process.env.T2378_HUNT_PAY === '0') return out;
  if (items.has('hide')) out.set('hide', { leather: 1, fur: 1 });
  const K = items.has('meat') ? _kcal() : null, a = K ? K.kcalOf('meat_raw') : 0, b = K ? K.kcalOf('meat_game') : 0;
  if (a > 0 && b > 0) out.set('meat', { meat_game: Math.abs(b / a - 1) <= HUNT_SAME ? 1 : +(b / a).toFixed(4) });
  //   ★★[T2395 2026-12-25 · PM 카드 · 손잡이 `T2395_BEAR_PAY` 켬 기본 · `=0` = 종전] 곰고기도 같은 자로 받는다(1,610 ÷ 1,500 = 1.07 → 1). 곰을 잡으면 사슴·들짐승고기가 아니라 곰고기만 나와 못 냈다.
  //   가축 고기는 열량 줄(`kcal.js`)이 없어 안 받는다 — 줄이 서면 여기 이름만 더한다.
  const c = out.has('meat') && process.env.T2395_BEAR_PAY !== '0' ? K.kcalOf('meat_bear') : 0;
  if (c > 0) out.get('meat').meat_bear = Math.abs(c / a - 1) <= HUNT_SAME ? 1 : +(c / a).toFixed(4);
  //   ★★[T2401 2026-12-26 · PM 카드 · 손잡이 `T2401_BIRD_PAY` 켬 기본 · `=0` = 종전] 꿩 · 메추라기를 잡아 얻는 닭고기도 같은 자로 받는다(한 개 0.5 kg · 665 ÷ 1,500 = 0.4433).
  const d = out.has('meat') && process.env.T2401_BIRD_PAY !== '0' ? K.kcalOf('meat_chicken') : 0;
  if (d > 0) out.get('meat').meat_chicken = Math.abs(d / a - 1) <= HUNT_SAME ? 1 : +(d / a).toFixed(4);
  return out;
}
// ★★[T2386 2026-12-25 · PM 카드 · 손잡이 `T2386_COOKED_PAY` 켬 기본 · `=0` = 종전] **익힌 음식 부탁은 불에 구운 물고기(`fish-grill.js` 스물한 종)도 받는다.**
//   종전엔 낚아서 구운 것을 하나도 안 받았다. 몫 = 그 하나의 열량 ÷ 대표 품목(구운 생선) 열량 — 멸치 0.04 · 잉어 3.6 · 연어 9.8 이라 개수로 세면 안 맞는다.
//   넣기 표에 이미 있던 익힌 것(구운 사냥 고기 …)도 같은 자로 센다(한 부탁 안에 자가 둘이면 큰 고기가 작은 물고기와 같은 하나가 된다).
//   ⚠위 `hunt` 표와 같은 길 — 부탁 납품만 · 곳간에는 익힌 음식 칸으로 · 거래소 · 기부는 구운 물고기를 여전히 안 받는다.
const _kcalPart = (r) => (Math.abs(r - 1) > HUNT_SAME ? +r.toFixed(12) : 1);   // 열량 비 → 몫(위와 같은 10 퍼센트 · 자릿수를 짧게 자르면 1/6 짜리 여섯이 1 을 넘어 하나 더 센다)
const _grilled = () => { try { return require('./fish-grill').items(); } catch (e) { return {}; } };
const t2386Grilled = (it) => process.env.T2386_COOKED_PAY !== '0' && Object.prototype.hasOwnProperty.call(_grilled(), it);
function _cookedForms(items) {
  const base = items.get('cooked_food');
  if (!base) return null;
  const K = _kcal(), a = K ? K.kcalOf(base[0]) : 0, o = {};
  if (!(a > 0)) return null;   // 조리 표가 아직 안 걸림
  for (const it of base.concat(Object.keys(_grilled()))) { const b = K.kcalOf(it); if (b > 0) o[it] = _kcalPart(b / a); }
  return o;
}
// 부탁 `res` 에 낼 수 있는 플레이어 품목(넣기 표 + 가려낸 꼴 + 사냥 꼴) — 게시판 · 품목 안 고른 납품 · 정산이 같은 이 함수를 읽는다.
function requestItems(D, res) {
  const s = D.sorted && D.sorted.get(res), h = D.hunt && D.hunt.get(res), all = D.items.get(res) || [], base = h ? all.filter((it) => !h[it]) : all;   // 몫 표에도 든 품목(익힌 음식)은 한 번만
  return h ? base.concat(Object.keys(h)) : (s ? base.concat(s) : base);
}
// ★[T2378] 낼 물건 고르기 — 차례대로 `pieces` 개까지 · 부탁 몫 `room` 까지. `per(it)` = 낱개 하나의 몫(1 이 아니면 합을 올림 — 끝수는 내는 사람 편).
//   → { give:{품목:낱개}, n(낱개 합), acc(몫 합), credit(부탁에 세는 수) }. 몫이 다 1 이면 "남은 몫까지 앞에서부터" 그대로다.
//   `slack` = 앞 납품들의 올림에 이미 쳐 준 끝수(0 ~ 1 · 아래 `_slackOf`) — 이번 몫이 먼저 메운다.
function _pickGive(items, inventory, per, pieces, room, slack = 0) {
  const give = {}; let left = pieces, acc = 0, n = 0;
  for (const it of items) {
    if (left <= 0) break;
    const k = per(it), cap = room === Infinity ? Infinity : Math.max(0, Math.floor((room - 1 + slack - acc) / k + 1e-9) + 1);   // 올림한 합이 `room` 이 되는 가장 적은 낱개
    const q = Math.min(left, Math.floor(Number(inventory[it]) || 0), cap);
    if (q > 0) { give[it] = q; left -= q; n += q; acc += q * k; }
  }
  return { give, n, acc, credit: Math.max(0, Math.ceil(acc - slack - 1e-9)) };
}
// ★★[T2386 덧 · PM 12-25] **한 번에 내든 나눠 내든 부탁이 쳐 주는 합이 같다.** 납품마다 올리면 멸치(0.037 몫)를 하나씩 내 27배로 쳐 받는다.
//   그래서 올림을 납품이 아니라 **부탁**에 한 번 건다: 부탁 줄이 몫 합을 소수로 기억하고(`acc`) 채운 수 `filled` = 그 합의 올림. 끝수가 없으면 `acc` 칸도 없다(= `filled`).
const _slackOf = (r) => (r && r.acc != null ? Math.max(0, r.filled - r.acc) : 0);
// ★★[T2389 2026-12-25 · PM 카드 · 손잡이 `T2389_PAY_SUM` 켬 기본 · `=0` = 종전(납품마다 반올림)] **한 번에 내든 나눠 내든 부탁 하나가 주는 삯의 합이 같다.**
//   종전 셈은 납품마다 round(삯 × 낸 수 ÷ 개수)라, 열 개에 삯 5 인 부탁을 하나씩 내면 10 을 받고 여섯 개에 삯 1 이면 0 을 받았다.
//   이제 부탁 줄이 아직 안 준 끝수를 삯 단위(소수)로 기억하고(`due` · DB `rew_due`), 끝수까지 더해 가방 낱개가 차는 만큼만 준다(받는 쪽 내림 · 판정 131). 부탁이 닫히면 남은 끝수는 버린다.
const T2389_ON = () => process.env.T2389_PAY_SUM !== '0';
const T2389_EPS = 1e-4;   // 낱개 — 소수 셈 어긋남 여유. 여유로 먼저 준 몫은 끝수가 음수로 남아 다음에 갚으므로 쌓이지 않는다
const _t2389One = (rewIt) => { const K = _kcal(); return K && K.kcalOf(rewIt) > 0 ? K.kcalOf(rewIt) / K.DAY_KCAL : 1; };   // 가방 낱개 하나 = 삯 몇 단위
function _t2389Pay(rewIt, u) {   // 삯 u 단위 → { n: 줄 낱개, paid: 그 단위, due: 남는 끝수 }
  const one = _t2389One(rewIt);
  const n = Math.max(0, Math.floor(u / one + T2389_EPS)), due = u - n * one;
  return { n, paid: n * one, due: Math.abs(due) < 1e-9 ? 0 : due };
}
function _dueSet(req, due) { if (due && req.filled < req.qty) req.due = due; else delete req.due; }
//   지금 남은 개수를 다 채우면 받을 삯(끝수까지 · 삯 단위). 아무도 안 낸 부탁은 약속한 삯 그대로다.
function t2389Left(r) { return T2389_ON() && (r.filled > 0 || r.due) ? Math.min(r.cap != null ? r.cap : Infinity, Math.max(0, (+r.rewQty || 0) * ((r.qty - r.filled) / r.qty) + (r.due || 0))) : r.rewQty; }
function _accSet(req, acc) { const a = Math.min(acc, req.filled); if (req.filled - a > 1e-9) req.acc = a; else delete req.acc; }

// ★★[거래소 배치 2026-08-27] **물리 상한 부품 — 여기가 정본이다.**
//   B-1 이 세운 규칙: *마을은 없는 걸 못 준다.* 한 거래가 그 품목 재고의 `frac` 을 넘겨 가져갈 수 없다.
//   게시판 보상(`makeRequest`)과 거래소(`server/trade.js`)가 **같은 이 함수를 부른다** —
//   두 벌로 두면 한쪽만 고쳐지는 날이 오고, 그날 "게시판은 되는데 거래소는 안 되는" 마을이 생긴다.
//   ⚠**환산(가격 비율 × 배수)은 공유하지 않는다.** 게시판은 프리미엄을 얹고 최소 1을 보장하지만
//     (의뢰는 0 보상이면 의뢰가 아니다), 거래소에서 최소 1 보장은 **공짜 물건**이 된다. 뜻이 다르다.
function payableQty(stock, frac) {
  const s = Number(stock) || 0, f = Number(frac) || 0;
  if (!(s > 0) || !(f > 0)) return 0;
  return Math.floor(s * f);
}

// ── 계절 — econ 정본 함수를 그대로 부른다(사본 금지) ──────────────────────────
let _econV2 = null;
// ★★[T570 재민 10-02] 달력 정본 `server/calendar.js`(그레고리력 · 게임일 0 = 1년 3월 1일 · 윤년 · 계절 = 달) — econ `seasonOf` 도
//   같은 함수에 위임한다(이제 거울이 아니라 **같은 함수 하나**다). 되돌림 `T570_CALENDAR=0` 이면 아래 옛 줄 그대로.
const Cal = require('./calendar');
function seasonOf(day) {
  if (Cal.ON) return Cal.seasonOf(day);
  if (!_econV2) _econV2 = require(path.join(__dirname, '..', 'sim', 'economy-sim-v2'));
  // economy-sim-v2 는 seasonOf 를 export 하지 않는다 — 대신 SEASON 경계와 **같은 산수**를
  // 쓰는 대신, 공개된 temperatureAt 로 우회하지 않고 여기 한 줄로 둔다.
  // ⚠이 줄은 economy-sim-v2.js:210 `seasonOf` 와 동기 계약이다(둘 다 365일 4분기 · d<90/180/270).
  //   엔진이 계절 경계를 바꾸면 여기도 바꿔야 한다 — 그 사실을 test-events ③ 이 검사한다.
  const d = ((day % 365) + 365) % 365;
  return d < 90 ? 'spring' : d < 180 ? 'summer' : d < 270 ? 'autumn' : 'winter';
}
const KO_SEASON = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };

// ── ★★달력 — [재민 확정 2026-08-30] **원천은 econ 계절 정본 하나다.** ─────────
//   재민 지시: *"원천은 econ 계절 정본 하나 — 새 시계·새 매핑 상수 금지(사본 금지)."*
//   ⇒ 아래 셋은 **오직 `seasonOf` 만** 부른다. 365·90·180·270 같은 수를 여기 한 번도 안 적는다.
//     엔진이 계절 경계를 바꾸면 달력이 **저절로** 따라간다(고칠 곳이 없다).
//   ★비용: 경계 탐색은 계절 길이만큼(≈95회) 도는데, 결과를 캐시해 하루 1회만 돈다.
let _yearDays = 0;
function yearDaysOf() {
  if (_yearDays) return _yearDays;
  const first = seasonOf(0);
  let d = 1;
  // 첫 계절이 **다시 시작하는** 날 = 한 해의 길이. 상수를 안 쓰고 정본에서 읽어 낸다.
  while (d < 100000) { if (seasonOf(d) === first && seasonOf(d - 1) !== first) break; d++; }
  _yearDays = d;
  return _yearDays;
}
const _sStartCache = new Map();
function seasonStartOf(day) {
  const key = day | 0;
  if (Cal.ON) return Cal.seasonStart(key);        // ★[T570] 달력 정본(겨울 1·2월이면 전해 12월 1일 · 음수 날도 정확)
  if (_sStartCache.has(key)) return _sStartCache.get(key);
  const s = seasonOf(key);
  let d = key;
  while (d > 0 && seasonOf(d - 1) === s) d--;
  if (_sStartCache.size > 4096) _sStartCache.clear();
  _sStartCache.set(key, d);
  return d;
}
// 화면이 그릴 것 — "0년 여름 42일" 의 재료. **클라는 이걸 받아 쓰기만 한다**(매핑 사본 금지).
//   ★[T570] 켬: 연 = **달력 연도**(1년부터) · 월·일·윤년 · `dayOfYear`/`yearDays` = 그해 1월 1일 기점·그해 길이(365|366) ·
//     `yearStart`/`yearEnd` = 그해 1월 1일·12월 31일의 게임일(1년은 3월 1일 = 0 앞이라 음수) · `label` = "1년 3월 1일 (봄)".
//     끔: 옛 필드 그대로 + `yearStart`/`yearEnd`/`label`(옛 글자 "0년 여름 42일") — 부르는 쪽이 한 갈래로 읽게.
function calendarOf(day) {
  const d = Math.max(0, day | 0);
  if (Cal.ON) {
    const t = Cal.dateOf(d), season = Cal.seasonOfMonth(t.month), ys = Cal.dayOf(t.year, 1, 1);
    return {
      day: d, year: t.year, month: t.month, dom: t.dom, isLeap: t.isLeap,
      dayOfYear: t.doy, yearDays: t.yearLen, yearStart: ys, yearEnd: ys + t.yearLen - 1,
      season, seasonKo: KO_SEASON[season] || season,
      dayOfSeason: d - Cal.seasonStart(d) + 1, seasonDays: Cal.seasonLen(d),
      label: Cal.labelOf(d),
    };
  }
  const yd = yearDaysOf();
  const season = seasonOf(d);
  const start = seasonStartOf(d);
  let end = start;
  while (end < start + yd && seasonOf(end) === season) end++;
  const year = Math.floor(d / yd);
  return {
    day: d,
    year,
    dayOfYear: d % yd,
    yearDays: yd,
    yearStart: year * yd, yearEnd: year * yd + yd - 1,
    season, seasonKo: KO_SEASON[season] || season,
    dayOfSeason: d - start + 1,
    seasonDays: end - start,
    label: `${year}년 ${KO_SEASON[season] || season} ${d - start + 1}일`,
  };
}
// ★[T570] 그 날의 **연도**(켬 = 달력 연도 · 끔 = 옛 `day ÷ 한 해`). 해마다 한 번 도는 장부(열매·채집 예산·연표)가 이걸 열쇠로 쓴다
//   — `Math.floor(d / 365)` 로 나누면 윤일마다 하루씩 경계가 밀린다(해 길이로 나누던 자리를 여기 하나로).
function yearOf(day) {
  if (Cal.ON) return Cal.dateOf(day).year;
  return Math.floor((day | 0) / yearDaysOf());
}
// ★[T570] 봄 기점 해(3월 1일에 바뀐다 · 1년 = 게임일 0~364) — 겨울에 비우고 봄 뒤에 다시 차는 해마다의 장부(열매·채집 예산)의 열쇠.
//   끔: 옛 `day ÷ 한 해` 그대로(옛 해도 봄 첫날에 바뀌었다 — 뜻이 같다).
function springYearOf(day) {
  if (Cal.ON) return Cal.springYearOf(day);
  return Math.floor((day | 0) / yearDaysOf());
}
// 그해 첫날·끝날(게임일) — 연표가 "한 해" 칸을 짓는다. 켬 1년은 1월 1일이 기점(0) 앞이라 음수다(부르는 쪽이 0 에서 자른다).
function yearSpanOf(year) {
  const y = year | 0;
  if (Cal.ON) { const a = Cal.dayOf(y, 1, 1); return [a, a + Cal.yearLen(y) - 1]; }
  const yd = yearDaysOf();
  return [y * yd, y * yd + yd - 1];
}

// ── 가격 — econ 정본 함수/캐시를 그대로 읽는다 ────────────────────────────────
//   tickTradeV2 는 매일 교역 자격이 있는 마을의 `_priceCache` 를 **그날 시세로** 덮는다
//   (economy-sim-v2.js:602). 그 값이 오늘 것이면 그대로 쓰고(추가 비용 0),
//   아니면(고립·포위·인구<2) 정본 함수를 부른다. 어느 쪽이든 **장부가 가격을 계산하지 않는다.**
function pricesOf(econV2, v, day) {
  if (v._priceCache && v._priceCacheDay === day) return v._priceCache;
  return econV2.computeShadowPrices(v);
}
// ★[거래소 2026-08-27] **캐시를 무시하고 지금 재고로** 다시 매긴 시세.
//   왜 필요한가 ①: 거래소가 큰 거래를 **한 조각씩** 값을 매기려면(trade.js `planSliced`),
//   조각마다 재고가 달라진 뒤의 시세를 봐야 한다. 하루 캐시를 보면 그 움직임이 안 보인다.
//   왜 필요한가 ② [`e2e-trade ⑤` 실측]: 거래소의 **표시·견적**도 이걸 써야 한다.
//   하루 캐시로 표시하면 플레이어가 재고를 ±30% 움직여도 화면 값이 소수점까지 그대로라
//   (ⓐ 이 배치의 존재 이유가 화면에서 사라지고 ⓑ 표시된 비율과 실제 수령량이 갈린다).
//   ⚠여전히 **정본 함수 하나**를 부를 뿐이다 — 가격을 여기서 계산하지 않는다.
//   ⚠NPC 교역(`tickTradeV2`)은 종전대로 하루 캐시를 읽는다 — 이 접근자는 그 경로를 안 건드린다.
//   ★[T2486 ④ · 답 같음] 하루 장부 훑기 하나(양보 없는 한 덩이 — 호스트가 `t2486Hold(true)` … `t2486Hold(false)` 로 감싼다) 안에서는 같은 마을 · 같은 곳간이면 방금 매긴 표를 다시 쓴다.
//     훑는 동안 값이 읽는 것(사람 · 흐름 평균 · 이웃 소식)은 안 바뀌고 곳간만 의뢰 삯으로 움직일 수 있어, 곳간 칸 전부를 맞대어 하나라도 다르면 새로 매긴다.
let _t2486Px = null; const _t2486PxStat = { hit: 0, miss: 0 };
function t2486Hold(on) { _t2486Px = on ? new Map() : null; }
function _t2486Same(a, st) { let n = 0; for (const k in st) { if (st[k] !== a[k]) return false; n++; } return n === a.__n; }
function pricesFresh(econV2, v) {
  if (!_t2486Px) return econV2.computeShadowPrices(v);
  const h = _t2486Px.get(v), st = v.storage || {};
  if (h && _t2486Same(h.st, st)) { _t2486PxStat.hit++; return h.p; }
  const p = econV2.computeShadowPrices(v); _t2486PxStat.miss++;
  const c = Object.create(null); let n = 0; for (const k in st) { c[k] = st[k]; n++; }
  Object.defineProperty(c, '__n', { value: n });   // 열거 안 됨
  _t2486Px.set(v, { p, st: c }); return p;
}
// ★[T1161 · K13] 같은 시세의 **몇 칸만**(거래소 견적 · 실행은 낼 것 · 받을 것 두 칸만 읽는다) — 정본 `shadowPricesOf`(전 표의 그 칸과 같은 값).
//   정본에 그 함수가 없으면(옛 엔진 · 모의 econ) 전 표 — 값은 같다. 여기서도 가격을 계산하지 않는다.
//   손잡이 `T1161_TWO_PRICES=0` = 종전(전 표 · 같은 값 대조용).
const T1161_TWO_PRICES = !(typeof process !== 'undefined' && process.env && process.env.T1161_TWO_PRICES === '0');
// ★★[T1341 2026-11-16 · ★재민 11-16 "마을이 정말 필요한 물건은 구해오면 그냥 받아들임 수치가 오르는 것뿐이고 보상 없음"]
//   손잡이 `T1341_OWN_HOUSE`(끔 기본 · `=1` 켬 · 판정 재민). 켬이면 **마을 의뢰(부탁) 전부** 갚음이 0 이다 — 마을이 그냥 받는다.
//   ⓐ 납품(`deliverToVillage`) — 몫 확정 · 실물 이동(짐 → 곳간)은 그대로 · 갚음 확인(①b) · 갚음 지급(③)만 건너뛴다(곳간에서 나가는 것 0 · 짐에 들어오는 것 0).
//   ⓑ 게시판 한 줄(`boardLine`) — "…개를 구해다 주면 고맙겠습니다."(갚는 말 0).
//   ⚠의뢰를 **거는 문**(`makeRequest` — 갚을 잉여가 있어야 건다 · B-1)과 하루 재검증(`revalidate`)은 그대로다 — 그 값이 거래소의 "보상으로 잠긴 품목"(`trade.js` ·
//     `villages.js` 시세 조정)에 같은 줄로 걸려 있어 여기서 흔들면 교역이 바뀐다(카드 ③ "교역은 무접촉"). 사람 0 판이면 켬 · 끔이 같은 까닭이 이것이다.
//     걸린 약속 값(`rewItem` · `rewQty`)은 장부 안에만 남고 화면 · 납품 어디에도 안 나간다(`villages.js villageBoard` 가 켬이면 비운다) — 뜻을 옮길지는 회부.
const T1341_OWN_HOUSE = !!(typeof process !== 'undefined' && process.env && process.env.T1341_OWN_HOUSE === '1');
function pricesFreshOf(econV2, v, keys) {
  return (T1161_TWO_PRICES && typeof econV2.shadowPricesOf === 'function') ? econV2.shadowPricesOf(v, keys) : econV2.computeShadowPrices(v);
}
// ── ★★[T133 2026-09-06] **장부가 값을 묻는 시점** — 세션1 T130 이 잡은 계측 시점 결함 ────────
//   증상: 곡물 가격 사건(시드 1020 800일 · 급등 1,815 · 급락 2,110)의 **21.1%**(급등의 38.5%)가
//   "문 앞에 온 짐을 못 본 빈 곳간"의 값이었다. 표본 `d61 어촌5 wheat ×4.14` — 그날 재고는
//   0 → 75.1 로 찼는데(`carIn 77.5`) 장부가 읽은 값은 **0 이던 때의 시세**였다.
//
//   ★왜 그런가 — 틱 순서가 그렇다(§0-ⓐ 실측 · `sim/economy-sim-v2.js tickWorldV2`):
//     ① tickVillage·tickSubsistence·tickDecay   재고가 오늘치로 바뀐다
//     ② **tickTradeV2**                          `_priceCache` 가 여기서 뜬다(:603) — 하역 **전**
//     ③ **tickCaravansV2**                       하역(carIn)이 여기서 곳간에 들어온다
//     ④ ledger.scanDay                           장부 판정
//   ⇒ 장부는 ④에서 **오늘 재고**(하역 후)와 **어제 아침 시세**(하역 전)를 나란히 놓고 있었다.
//     같은 순간의 두 수가 아니면 그 비율은 세계가 아니라 **계측 시점**을 재는 것이다.
//
//   ★고침(재민 판정): 사건 판정은 `pricesFresh` — 지금 재고의 함수 — 를 읽는다. **사본 0**:
//     그 접근자는 이미 있었고(거래소가 2026-08-27 에 같은 결함으로 옮겨 갔다), 여기서도
//     **정본 함수 하나**를 부를 뿐이다. 캐시 갱신을 하역 뒤로 미루는 쪽은 불가능하다 —
//     `tickTradeV2` 는 캐러밴을 **띄우려고** 그 값을 쓰므로 그 앞에 있어야 하고,
//     그 경로는 무접촉 규약이다(위 `pricesFresh` 주석 마지막 줄).
//   ⚠**econ 은 한 줄도 안 바뀐다.** `computeShadowPrices` 는 `v` 에 아무것도 안 쓰는 순수 읽기라
//     (하는 일은 `return prices` 하나) 몇 번을 더 불러도 세계가 움직이지 않는다 —
//     그게 "장부는 관측자"의 이 카드판 증명이고, 3시드 여덟 수가 그걸 확인한다.
//   ⚠게시(`makeRequest`)의 시세는 **안 옮겼다.** 그건 사건이 아니라 **약속의 값**이고,
//     여덟 수의 '게시' 열이 거기 걸려 있다 — 같은 카드에서 두 가지를 흔들면 귀속이 안 된다. 회부.

// ── 장부 ──────────────────────────────────────────────────────────────────────
// ── ★★[T127 2026-09-05] 소문 왜곡 — 홉을 거칠수록 **수가 뭉개진다** ──────────────
//   재민 판정 ⓑ(`회부/회부_소문전파_다음층.md` A-1). 규칙 한 줄:
//     *"사실은 남고 크기만 흐려진다"* — 유형·품목·마을·날짜는 그대로, `mag` 만 거친 눈금에 선다.
//
// ★눈금은 어디서 오나 — **`mag` 자신의 자릿수**다(새 수 0 · 손잡이 0).
//   e = ⌊log10|mag|⌋ 이면 `step = 10^(e + h − 1)`. h=1 이면 **유효숫자 한 자리**, 한 홉 더 가면
//   눈금이 열 배 거칠어진다(카드의 "십 단위 · 백 단위"를 mag 의 자릿수로 옮긴 것).
//
// ★★**사실을 지우는 눈금은 쓰지 않는다** — 이게 이 함수의 절반이다:
//   `mag` 는 전 타입 공통으로 **관측 ÷ 기준**이라 `1` 이 "아무 일 없음"이다.
//   0.65 를 눈금 1 에 세우면 **흉년이 평년으로 들린다** — 그건 흐림이 아니라 거짓말이다.
//   ⇒ 뭉갠 값이 `1` 에 서거나 `1` 을 건너뛰거나 `0` 이 되면 **한 칸 고운 눈금으로 물러선다.**
//     물러설 곳이 없으면 그냥 정확하다("1 근처 값은 흐릴 것이 없다" — 이미 평년이다).
//   ⇒ 결과: **1 에서 멀리 벗어난 사건일수록 뭉개질 여지가 크다.** 이건 성질이지 결함이 아니다 —
//     이미 평년에 가까운 값은 흐려 봐야 "평년"밖에 안 되고, 그건 사실을 지우는 것이다.
//   ★실측(`scripts/ev-density.js` ⓗ-1 · 실지도 51마을 800일 23,974건): 1홉에서 값이 변하는 사건 **82.2%**
//     (Δsev 평균 0.077) · 2홉이 1홉과 또 달라지는 사건 **17.8%**(글럿 17.7 · 급락 34.0 · 급등 15.4%).
//     장부의 mag 은 1 근처에만 있지 않다(글럿 p50 5.76 · e 는 0~13 · 급락 p50 0.008) — 사다리가 실제로 선다.
//     반대로 부족·흉년(1 아래 한 자릿수)은 1홉에서 포화한다 — 위 규칙이 그렇게 만든 것이고, 옳다.
//
// ★결정론 — 주사위 0. 순수 함수다(같은 (mag, h) 면 언제나 같은 답).
//   ⚠부동소수 찌꺼기(0.7000000000000001)를 남기면 **같은 세계가 다른 문장을 낸다** ⇒ 6자리에서 끊는다
//     (장부가 저장하는 정밀도는 4자리다 — 그보다 곱게 끊을 일은 없다).
function blurMag(mag, hops) {
  const m = +mag;
  const h = hops | 0;
  if (!(h > 0) || !isFinite(m) || m <= 0 || m === 1) return m;
  const e = Math.floor(Math.log10(Math.abs(m)));
  // 거친 눈금부터 시도하고, 사실을 지우면 한 칸씩 물러선다. 바닥은 장부 정밀도(1e-4).
  for (let ex = e + h - 1; ex >= -4; ex--) {
    const step = Math.pow(10, ex);
    const v = +((Math.round(m / step) * step).toFixed(6));
    if (v > 0 && v !== 1 && ((m < 1) === (v < 1))) return v;
  }
  return m;
}

// ★★[T2441 2026-12-29 · PM 카드 · 손잡이 `T2441_ASK_WARM` 켬 기본 · `=0` = 종전] **새 마을 첫 달의 하루 쓰임 평균 바로잡기 — 모자람을 볼 때만.**
//   까닭(T2439): `_consEMA` 는 0 에서 떠서 하루에 1/30 씩 찬다. 둘째 마감엔 실제 쓰임의 1/30 이라 어떤 재고도 79일치 넘게 보여, 봄 새 세계 첫 한 시간에 부탁 선 마을이 0 이었다.
//   식 = 평균 ÷ (1 − (29/30)^접은 날) — 0 에서 뜬 몫만 걷어 낸다(그동안 쓴 날들의 무게 평균). 접은 날이 늘면 나눗수가 1 에 닿아 종전 값이 된다(날 100 에 3 % · 날 240 에 0.03 %).
//   접은 날 = 마을 나이 − 1(어제 쓴 것을 오늘 접는다 · economy-sim `tickVillage` 머리). 첫 마감(접은 날 0)은 평균이 비어 있으니 그날 쓴 양(`_consDay`)을 본다 — 다음 날 아침 접힐 바로 그 수다.
//   새 수 0 — 29/30 은 econ 폴드의 그 수. `_consEMA` · 값 · 교역은 0줄(여기서 읽기만).
// ★★[T2506 2027-01-02 · PM 카드 · ★끔 기본(재민 판정 앞)] 하고 있는 부탁이 자정에 거둬졌을 때 하루 더 받기 — `T2506_ASK_GRACE`: 없음 · 빈 값 · '0' = 끔(종전) · '1' = 거둬지기 앞 하루 안에 그 부탁을 들은 사람 · '2' = 그 부탁에 조금이라도 낸 사람.
//   거둔 부탁 하나의 **남은 몫**을 그대로 둔다(다음 자정까지) — 여럿이 들었어도 몫은 하나를 나눠 쓴다(마을이 내는 삯은 처음 약속을 안 넘는다). 그 품목 부탁이 새로 걸리면 새 부탁이 이긴다.
//   삯을 못 갚는 마을은 여전히 거절한다(`deliverToVillage` ①b). 메모리에만 둔다 — 저장 꼴 무변이라 서버가 다시 뜨면 사라진다(종전과 같음).
const T2506_GRACE = (() => { const x = String((typeof process !== 'undefined' && process.env && process.env.T2506_ASK_GRACE) || '0').trim(); return x === '1' ? 1 : x === '2' ? 2 : 0; })();
const T2441_ON = () => process.env.T2441_ASK_WARM !== '0';
// ★★[T2507 2027-01-02 · PM 카드 · 손잡이 `T2507_PRIME_KEEP` 켬 기본 · `=0` = 종전] **다시 떠도 걸려 있던 부탁의 모자람 표시를 잇는다.**
//   까닭(T2506 1-2절): 모자람은 5일치 밑에서 켜지고 8일치를 넘어야 꺼지는데 `prime()` 은 지금 재고가 5일치 밑일 때만 켰다 → 그 사이 재고의 부탁이 다시 뜬 첫 자정에 거둬졌다.
//   걸려 있는 부탁 = 마지막 마감에 표시가 켜져 있었다는 뜻이다(`syncRequests` ① 이 꺼진 것을 다 거둔다) → 되살릴 때 켜 두고, 끄는 것은 안 끈 세계와 똑같이 첫 마감이 정한다(8일치를 넘었으면 그때 거둔다). 새 수 0 · 저장 꼴 무변.
const T2507_ON = () => process.env.T2507_PRIME_KEEP !== '0';
function t2441Use(ema, v, r, day) {
  if (!T2441_ON()) return ema;
  const n = (day | 0) - (v.foundedDay | 0) - 1;
  if (n >= 1) return ema / (1 - Math.pow(29 / 30, n));
  return ema > 0 ? ema : (+((v._consDay || {})[r]) || 0);
}

function createLedger(opts) {
  const o = opts || {};
  const cfg = Object.assign({}, CFG, o.cfg || {});
  const vidOf = o.vidOf || ((v, i) => i);
  const econV2 = o.econV2 || require(path.join(__dirname, '..', 'sim', 'economy-sim-v2'));
  // ★★[T416 2026-09-26] **게시판도 가격과 같은 가드 문을 지난다**(`economy-sim-v2.subsGuard` — 술어 하나 · 사본 0).
  //   부족·과잉 래치(→ 의뢰)가 보는 흐름을 가드면 0 으로 읽는다 — 가격이 `flowT` 를 0 으로 읽는 것과 같은 뜻.
  //   기본(현행)은 게시판 무가드라 **EMA 그대로**다(넷째 판 비트 동일). 가격 표시·관련성(`relevant`)은 원래 EMA 를 본다.
  //   ⚠스텁 econV2(하네스)가 술어를 안 내주면 현행 그대로 읽는다.
  const _sg = (econV2 && typeof econV2.subsGuard === 'function') ? econV2.subsGuard : null;
  const _boardEma = (r, e) => ((_sg && _sg(r, 'board')) ? 0 : (+e[r] || 0));
  // ★[T2441] 모자람 래치가 보는 하루 쓰임 — 위 흐름을 아래 모듈의 `t2441Use` 로 바로잡은 값(끔 = 위 값 그대로). 남아돎 · 값 · 교역 · 부탁 개수는 종전 흐름 그대로다.
  const _askEma = (r, v, day, ema) => ((_sg && _sg(r, 'board')) ? ema : t2441Use(ema, v, r, day));
  const DEL = buildDeliverable(o.depositMap);
  //   ★★[T1368 · 검사 카드 T1354 Q19] 켬(`T1341_OWN_HOUSE`) — 새 사람이 맨손 · 조잡한 도구로 낼 수 있는 econ 품목(플레이어 품목 → econ 대응 정본 `DEL.items`).
  //     품목 목록은 존이 넘긴다(`o.newbieItems` — 자연물 전리품 정본 `lootOfResource` × 맨손 · 조잡한 도구 거리 + 줍기 차례). 없으면(랩 · 끔) 빈 집합 = 아래 갈래 무동작.
  const NEWBIE = new Set();
  if (T1341_OWN_HOUSE && o.newbieItems) { const nb = new Set(o.newbieItems); for (const [econ, items] of DEL.items) if ((items || []).some((it) => nb.has(it))) NEWBIE.add(econ); }
  const onEvent = o.onEvent || null;          // (ev) => void — 영속화 훅(서버가 DB 에 꽂는다)
  const onRequest = o.onRequest || null;      // (req, 'open'|'close') => void
  // ★[T2506] 부탁을 거둔 까닭 — 호스트는 안 준다(시험 훅만 읽는다 · 화면 · 저장 · 답 무변). why = 'filled' 다 채움 · 'stock' 재고 회복 · 'nouse' 쓰임이 끊김 · 'glut' 남아돎(날마다 쓰는 것) · 'nopay' 삯을 못 갚음 · 'nopay-part' 일부 받고 못 갚아 받은 만큼으로 닫음
  const onReqClose = o.onReqClose || null;    // (req, why, { v, s, day }) => void
  const closed = (req, why, v, s, day) => { if (T2506_GRACE) _graceKeep(s, req, why, day); if (onReqClose) { try { onReqClose(req, why, { v, s, day }); } catch (e) {} } };
  // ★★[T18] 연대기 영속화 훅 — **사건 링버퍼는 90일이면 잘린다**(`KEEP_DAYS`). 연표는 해를 넘겨 읽는
  //   것이므로 잘리는 표를 볼 수 없다. ⇒ **큰 사건만** 따로, 잘리지 않는 곳에 남긴다.
  //   ⚠남기는 건 **사건 하나당 한 행**이다(마을×사건이 아니라). 누가 언제 들었는지는
  //   도달표가 **결정론적으로** 되돌려 주므로 저장할 이유가 없다(파생값 미저장 — spoil.js 규약).
  const onChronicle = o.onChronicle || null;  // (ev) => void
  // ★★[T133 2026-09-06] 장부가 값을 묻는 **문 하나** — 사건 판정도 프라이밍도 여기를 통과한다.
  //   되돌림(`T133_FRESH=0`)이면 종전의 하루 캐시를 그대로 읽는다(비트 동일 재현).
  //   ⚠사본 금지: 가격을 여기서 계산하지 않는다 — 접근자 둘 중 하나를 고를 뿐이다.
  function priceView(v, day) {
    return cfg.PRICE_FRESH ? pricesFresh(econV2, v) : pricesOf(econV2, v, day);
  }

  // 마을별 상태. 전부 이 Map 안에만 산다(econ 객체 무오염).
  //   det: Map<item, {pEma,pN,short,glut,up,down}>
  //   ring: 최근 KEEP_DAYS 사건
  //   reqs: Map<item, request>
  // ★★[T7 2026-09-01] 소문 물리 전파 — 도달 시각표. 정본은 `server/rumor.js` 하나다.
  //   `geo` 가 주입되지 않으면 그래프가 없고, 그러면 **자기 마을 것만 보인다**(T7 이전 동작).
  //   랩(`econ-lab-real.js`·`ev-density.js`)엔 지형 거리행렬이 없으므로 자연히 그 쪽으로 떨어진다
  //   — 그래서 이 배치는 econ 기준선을 구조적으로 못 움직인다.
  const RUMOR = o.geo ? require(path.join(__dirname, 'rumor')).createGraph(o.geo) : null;
  // 장부가 아는 "오늘". prime/scanDay 가 세운다 — 조회 함수들이 날짜를 따로 받지 않아도
  // 같은 날을 보게 하는 유일한 자리다(시계 사본 금지).
  let _lastDay = 0;

  const byVid = new Map();
  const st = (vid) => {
    let s = byVid.get(vid);
    // chron: **잘리지 않는** 큰 사건 목록(연대기용 · day 오름차순). ring 과 겹쳐도 상관없다 —
    //   연표는 오직 이 배열만 읽는다(두 원천을 합치면 중복 제거가 새 규칙이 되고, 규칙은 갈라진다).
    if (!s) { s = { vid, det: new Map(), ring: [], reqs: new Map(), chron: [] }; byVid.set(vid, s); }
    return s;
  };
  const det = (s, r) => {
    let d = s.det.get(r);
    if (!d) { d = { pEma: null, pN: 0, short: false, glut: false, up: false, down: false }; s.det.set(r, d); }
    return d;
  };

  const stats = { days: 0, emitted: 0, capped: 0, byType: {}, scanMs: 0, reqOpened: 0, reqClosed: 0, reqFilled: 0,
    reqShrunk: 0, reqNoPay: 0, reqRevalidated: 0, reqRefused: 0,
    chronicled: 0, chronBuilt: 0, chronHit: 0, chronMs: 0 };
  for (const t of TYPES) stats.byType[t] = 0;

  let lastSeason = null;

  // 이 마을에서 이 품목이 **뉴스거리인가** — 소비하거나 갖고 있는 것만.
  //   (마을이 평생 본 적 없는 재화의 시세 요동은 그 마을 사람에게 뉴스가 아니다.)
  const relevant = (ema, stock) => (ema > 0 || stock > 0.5);

  // 후보 품목 = 소비EMA 키 ∪ 곳간 키. `_` 로 시작하는 내부 필드는 제외(`_cash` 등).
  //   ★매일 Set 을 새로 짓지 않는다 — 재화 목록은 거의 안 바뀌는데 51마을×800일이면 4만 번이다.
  //     키 개수가 바뀐 날에만 다시 짓는다(재화가 늘거나 곳간이 비어 키가 지워진 날).
  function itemsOf(s, v) {
    const e = v._consEMA || {}, sto = v.storage || {};
    let ne = 0; for (const _k in e) ne++;
    let ns = 0; for (const _k in sto) ns++;
    if (s.itemList && s.itemNE === ne && s.itemNS === ns) return s.itemList;
    const set = new Set();
    for (const r in e) if (r.charCodeAt(0) !== 95) set.add(r);
    for (const r in sto) if (r.charCodeAt(0) !== 95) set.add(r);
    s.itemNE = ne; s.itemNS = ns; s.itemList = [...set];
    return s.itemList;
  }

  // ── ★★[T50 2026-09-02] "일" 검출기 ─────────────────────────────────────────
  //   ★이 절의 제1 규약: **장부는 판정하지 않는다.** 아래 넷 중 셋은 econ 이 스스로 세운 상태
  //     (`_yearShock`·`_weather`·`tradeStats`)의 **에지**를 읽을 뿐이고, 장부가 문턱을 가진 것은
  //     인구 축 하나뿐이다. 그 하나도 새 문법이 아니라 **가격 이탈과 같은 문법**(자기평균 대비)이다.
  //   ★제2 규약: **econ 을 한 글자도 안 건드린다.** 전부 읽기고, 검출기 상태는 `s`(장부 안)에 산다.
  //   ★제3 규약: 랩(econ 단독)에서 **날 수 있는 것만** 여기서 난다. 도적 호스트가 없으면 약탈은
  //     구조적으로 0 이고(CARAVAN_LATE 와 같은 자리), 생활층이 없으면 완공도 0 이다.
  //     ⇒ 그래서 이 배치는 econ 기준선을 못 움직인다(관측은 개입이 아니다).
  const _wxKey = (w) => (w ? (w.name + '@' + (w.untilDay | 0)) : null);
  function deedPrime(s, v, day) {
    s.ysK = _wxKey(v._yearShock && v._yearShock.untilDay >= day ? v._yearShock : null);
    s.wxK = _wxKey(v._weather && v._weather.untilDay >= day ? v._weather : null);
    const ts = v.tradeStats || {};
    s.raidSeen = +ts.caravansRaided || 0;
    s.killSeen = +ts.tradersKilled || 0;
    const n = (v.npcs || []).length;
    s.popEma = n >= cfg.POP_MIN ? n : null;
    s.popLow = false;
    s.lastN = n;                       // ★[T572] 비었나의 기준 — 부팅 때 이미 빈 마을은 사건이 아니라 배경이다
    s.bdz = !!v._banditized;           // ★[T572] 해체의 기준 — 같은 이유
  }
  // 이 마을이 **가진 적 있는** 재화 — "처음 들어왔다"의 기준.
  //   ★영속을 새로 만들지 않는다: 현재 곳간 ∪ 연표에 남은 지난 `FIRST_GOODS`.
  //     일 유형은 전부 연표에 남으므로(`isChronicle`), 재기동해도 `loadChronicle` 이 그 이력을 되돌린다.
  //     ⇒ 파생 상태를 저장하지 않는다는 규약(도달일 미저장과 같은 자리)을 여기서도 지킨다.
  function goodsOf(s, v) {
    if (!s.goods) {
      s.goods = new Set();
      for (const r in (v.storage || {})) if (r.charCodeAt(0) !== 95 && (v.storage[r] || 0) > 0) s.goods.add(r);
    }
    // ⚠호스트는 `prime()` 뒤에 `loadChronicle()` 을 부른다(villages.js 부팅 순서) — 그래서 지난
    //   이력은 프라이밍 때 아직 없다. 첫 조회 때 **한 번** 접어 넣는다(그 뒤로는 공짜).
    if (!s.goodsChron) {
      s.goodsChron = true;
      for (const ev of s.chron) if (ev.type === 'FIRST_GOODS' && ev.item) s.goods.add(ev.item);
    }
    return s.goods;
  }
  function deeds(s, v, day, mine) {
    if (cfg.DEEDS_OFF) return;              // ★A/B — T50 이전 동작(검출기 자체를 안 돌린다)
    // ① 풍년·흉년 — econ 이 가을 첫날 마을마다 정하는 그 해의 운. mag 은 econ 이 **실제로 곱하는** 배수다.
    const ys = (v._yearShock && v._yearShock.untilDay >= day) ? v._yearShock : null;
    const ysK = _wxKey(ys);
    if (ysK && ysK !== s.ysK) {
      const m = +((ys.mult && ys.mult.fertility) || 1);
      mine.push({ day, vid: s.vid, type: m >= 1 ? 'HARVEST_BOON' : 'HARVEST_BLIGHT', item: ys.name,
        mag: +m.toFixed(4), meta: { until: ys.untilDay | 0 } });
    }
    s.ysK = ysK;
    // ② 날씨 — 가뭄·폭풍·풍요·안개. mag = 배수 중 **1 에서 가장 멀리 벗어난 것**(그 날씨의 실제 크기).
    //    ⚠`_weather.name` 은 econ 정본의 이름이다(랩 WEATHER_KINDS). 여기서 종류를 다시 정의하지 않는다.
    const wx = (v._weather && v._weather.untilDay >= day) ? v._weather : null;
    const wxK = _wxKey(wx);
    if (wxK && wxK !== s.wxK) {
      let m = 1, best = 0;
      for (const k in (wx.mult || {})) {
        const x = +wx.mult[k];
        if (!isFinite(x) || !(x > 0)) continue;
        const d = Math.abs(Math.log(x));
        if (d > best) { best = d; m = x; }
      }
      // ★★종류는 **`item` 에** 담는다(`meta` 가 아니라). `village_chronicle` 표는 meta 를 안 담기
      //   때문이다(T18 규약) — meta 에 두면 재기동 뒤 연표가 "날씨가 심상찮네"로 뭉개진다.
      //   ★이 함정을 test-events ㉘(결정론)이 실제로 잡았다. 규약: **연표 문장은 vid·day·type·item·mag
      //     만으로 만들어져야 한다.** `test-events ㉝` 이 전 유형에 대해 그걸 검사한다.
      mine.push({ day, vid: s.vid, type: 'WEATHER', item: wx.name, mag: +m.toFixed(4),
        meta: { until: wx.untilDay | 0 } });
    }
    s.wxK = wxK;
    // ③ 인구 붕괴 위기 — **사람이 줄고 있다.**
    const n = (v.npcs || []).length;
    if (n >= cfg.POP_MIN) {
      if (s.popEma == null) s.popEma = n;
      else {
        const ratio = n / s.popEma;
        const on = 1 - cfg.POP_DOWN, off = 1 - cfg.POP_DOWN / cfg.HYST;
        if (!s.popLow && ratio < on) {
          s.popLow = true;
          mine.push({ day, vid: s.vid, type: 'POP_COLLAPSE', item: null, mag: +ratio.toFixed(4),
            meta: { pop: n, was: Math.round(s.popEma) } });
        } else if (s.popLow && ratio > off) s.popLow = false;
        s.popEma = s.popEma * (1 - 1 / cfg.POP_WIN) + n * (1 / cfg.POP_WIN);
      }
    } else { s.popEma = null; s.popLow = false; }
    // ③-b ★[T572] **해체** — 도적 층이 econ 에 세운 표(`_banditized`)의 에지. 장부는 해체를 판정하지 않는다(문턱은 `bandits.js` 의 것).
    //   `s.bdz === false` 일 때만 — 프라이밍을 못 본 마을(뒤에 생긴 마을)은 첫날 기준만 심는다(잡음 금지).
    {
      const bz = !!v._banditized;
      if (bz && s.bdz === false) {
        mine.push({ day, vid: s.vid, type: 'DISSOLVED', item: null,
          mag: +(n / Math.max(1, +v._bdtPeak || n)).toFixed(4), meta: { pop: n, peak: +v._bdtPeak || n } });
      }
      s.bdz = bz;
    }
    s.lastN = n;                       // ★[T572] 비었나의 기준(아래 `emptied`)
    // ④ 캐러밴 약탈 — econ 이 도적 갱과의 실전투 끝에 올리는 누계의 **증분**.
    //    ★행상 사망은 **별도 유형**이다. 같은 유형 안에서 `meta.dead` 로 갈랐더니 연표가 재기동
    //      뒤에 그 갈래를 잃었다(meta 미영속) — 그리고 물건을 잃은 것과 사람이 죽은 것은
    //      애초에 같은 사건이 아니다. 유형이 다르면 문장도 도달도 연표도 저절로 갈린다.
    const ts = v.tradeStats || {};
    const raided = +ts.caravansRaided || 0, killed = +ts.tradersKilled || 0;
    if (s.raidSeen == null) { s.raidSeen = raided; s.killSeen = killed; }
    else {
      if (raided > s.raidSeen) {
        mine.push({ day, vid: s.vid, type: 'CARAVAN_RAIDED', item: null,
          mag: +((raided - s.raidSeen) / Math.max(1e-9, cfg.RAID_N)).toFixed(4), meta: { n: raided - s.raidSeen } });
        s.raidSeen = raided;
      }
      if (killed > s.killSeen) {
        mine.push({ day, vid: s.vid, type: 'TRADER_KILLED', item: null,
          mag: +((killed - s.killSeen) / Math.max(1e-9, cfg.RAID_N)).toFixed(4), meta: { n: killed - s.killSeen } });
        s.killSeen = killed;
      }
    }
    // ⑤ 지금 곳간에 있는 것은 전부 **가진 적 있음**이다 — 스스로 캐거나 거둔 것은 "처음 들어온 물건"이
    //    아니다. 이 적립이 없으면 자급하던 재화가 어쩌다 실려 온 날 "처음"이라고 적힌다.
    {
      const g = goodsOf(s, v), sto = v.storage || {};
      for (const r in sto) if (r.charCodeAt(0) !== 95 && (sto[r] || 0) > 0) g.add(r);
    }
  }

  // 마을 이름 → vid. 거래 기록이 이름으로 적히기 때문에 필요하다(사본이 아니라 색인이다).
  const _nameVid = new Map();
  function firstGoods(hit, res, amt, day, out) {
    if (!hit || !res || !(+amt >= cfg.FIRST_MIN)) return;
    const vid = hit.vid;
    const s = st(vid);
    const g = goodsOf(s, hit.v);
    if (g.has(res)) return;
    g.add(res);
    commit(s, [{ day, vid, type: 'FIRST_GOODS', item: res, mag: 1,
      meta: { amt: +(+amt).toFixed(2) } }], out);
  }

  // ★★[T572 2026-10-03] **마을이 빈 날** — 어제까지 사람이 있었고(`s.lastN > 0`) 오늘 econ 인구가 0 이다.
  //   라이브 사본(day 3341)에서 11곳이 비어 있었는데 연표·장부 어디에도 그날이 없었다 — 빈 마을은 위 루프가 건너뛰어
  //   `deeds` 가 아예 안 돌았기 때문이다(`POP_COLLAPSE` 도 `POP_MIN` 아래로 내려가면 래치를 푼다). 그 건너뛰기는 그대로 두고
  //   **에지 한 번**만 적는다. 상태를 새로 만들지 않는다(본 적 없는 마을 — `byVid` 에 없으면 사건도 없다).
  function emptied(vid, day, out) {
    const s = byVid.get(vid);
    if (!s) return;
    const was = s.lastN | 0;
    s.lastN = 0;
    if (cfg.DEEDS_OFF || !(was > 0)) return;
    commit(s, [{ day, vid, type: 'EMPTIED', item: null, mag: 1, meta: { was } }], out);
  }

  // ── 프라이밍: 지금 상태를 래치에 **소리 없이** 심는다 ───────────────────────
  //   왜: 서버 재기동 직후 첫 하루 경계에서 "이미 몇 달째 부족하던 품목" 전부가 한꺼번에
  //   터지면 그건 뉴스가 아니라 재기동 잡음이다. 시작 상태는 사건이 아니라 **배경**이다.
  function prime(world) {
    const day = world.day | 0;
    _lastDay = day;
    lastSeason = seasonOf(day);
    world.villages.forEach((v, i) => {
      const vid = vidOf(v, i);
      if (vid == null) return;
      const s = st(vid);
      const prices = priceView(v, day);      // ★[T133] 래치의 기준선도 관측과 **같은 자로** 잰다
      const e = v._consEMA || {}, sto = v.storage || {};
      for (const r of itemsOf(s, v)) {
        const d = det(s, r);
        const ema = _boardEma(r, e), stock = +sto[r] || 0;   // ★[T416] 래치가 보는 흐름 — 술어 하나(아래 scanDay 와 같은 문)
        const ask = _askEma(r, v, day, ema);
        d.short = ask > 0 && stock < ask * cfg.SHORT_DAYS;
        d.glut = ema > 0 && stock > ema * cfg.GLUT_DAYS && !(T2441_ON() && d.short);
        const p = +prices[r] || 0;
        if (p > 0) { d.pEma = p; d.pN = 1; }
      }
      // ★[T50] 일 검출기도 같은 이유로 심는다 — 재기동 직후 "지난 가을부터 흉년이던 마을"
      //   전부가 한꺼번에 터지면 그건 뉴스가 아니라 재기동 잡음이다(위 프라이밍 주석과 같은 규약).
      deedPrime(s, v, day);
    });
    return byVid.size;
  }

  // ── 하루 경계 스캔 ─────────────────────────────────────────────────────────
  //   extra.caravanDelays: [{ vid, days, from, to }] — 호스트(server/villages.js)가
  //   실체 캐러밴의 `body.delayedDays` 증분을 그대로 넘긴다. 랩(econ 단독)엔 실체가 없으니 빈 배열이다.
  // ★★[T698 2026-10-11] 몸통을 발생기 하나(`_scanSteps`)로 — 교역 도착 절 뒤 · 마을 하나 뒤에서 쉰다(같은 차례 · 같은 값).
  //   `scanDay(world, day, extra)` 는 종전 그대로 끝까지 돌고 사건 목록을 돌려준다(부르는 쪽 · 관찰기 훅 무변).
  //   넷째 인자 `{ steps: true }` 면 **돌리지 않고** 발생기를 돌려준다 — 서버 하루 마감이 마을 하나씩 조각으로 민다
  //   (`T698_BOUNDARY_SLICE` · villages.js). 끝까지 민 발생기의 `return` 값이 종전 `out` 과 같다.
  //   ⚠쉬는 사이 econ 상태가 바뀌면 값이 갈린다 — 그 짝(마감 중 몸 결정 얼림 · 대기 큐)은 부르는 쪽 몫이다.
  //   ★관찰기 훅(자 · 게이트)은 `scanDay` 를 감싸 **부른 뒤** 장부 통계를 읽는다 ⇒ 조각 판은 앞을 `scanSteps`(안 감싼 문)로 밀고,
  //     꼬리(`yield 'tail'` 뒤 — 지연 · 완공 · 겨울 · 구조 · 굶음 · 의뢰)를 `scanDay(world, day, extra, { drain: g })` 로 끝낸다 —
  //     감싼 문이 그날 한 번 · 장부가 다 선 뒤에 돌아온다(econ 은 장부가 안 만진다 — ⑧ — 앞뒤 어디서 읽어도 같다).
  function scanDay(world, day, extra, opt) {
    const g = (opt && opt.drain) || _scanSteps(world, day, extra);
    if (opt && opt.steps) return g;
    let r = g.next(); while (!r.done) r = g.next();
    return r.value;
  }
  function* _scanSteps(world, day, extra) {
    const t0 = process.hrtime.bigint();
    const out = [];
    _lastDay = day | 0;
    const season = seasonOf(day);
    const seasonTurned = (lastSeason != null && season !== lastSeason);
    lastSeason = season;
    // ★[T779 2026-10-18] 겨울나기(T20)를 걷었다 — 호스트가 넘기던 `extra.winter`(공표 · 판정)를 장부가 더는 싣지 않는다.
    //   이미 쓰인 옛 판정(`WINTER_KEPT` · `WINTER_SHORT`)은 그대로 읽는다(아래 `briefLine` — 연표는 영구) · 옛 가을 사건의 `meta.winter`(공표)는 안 읽는다.
    // ★[T50] 거래 기록은 마을을 **이름**으로 적는다(econ 정본 필드) — 이름↔마을 색인이 필요하다.
    //   마을 구성이 바뀔 때만 다시 짓는다(`itemsOf` 와 같은 절약 문법).
    if (_nameVid.size !== world.villages.length) {
      _nameVid.clear();
      world.villages.forEach((v, i) => { const id = vidOf(v, i); if (id != null && v.name != null) _nameVid.set(v.name, { vid: id, v }); });
    }
    // ★★**교역 도착은 마을 루프보다 먼저 본다.** 순서가 계약이다: 도착한 물건은 이미 곳간에 들어와
    //   있으므로(econ 틱이 먼저 돌았다), 곳간을 "가진 적 있음"으로 적립하기 **전에** 물어야
    //   "처음 들어왔다"가 성립한다. 뒤로 미루면 이 유형은 영원히 0 건이 된다.
    const TL = cfg.DEEDS_OFF ? null : world.tradeLog;
    if (TL && TL.length) {
      for (let i = TL.length - 1; i >= 0; i--) {
        const e = TL[i];
        if ((e.day | 0) !== (day | 0)) { if ((e.day | 0) < (day | 0)) break; else continue; }
        if (e.rerouted || e.abandoned) continue;   // 재routing·빈손 귀환은 **도착이 아니다**
        if (e.basket) {   // ★[T1136] 바구니 줄 — 판 품목마다 받는 마을 · 받아 온 품목마다 보낸 마을(끔 = 바구니 줄 없음 = 아래 종전 두 줄)
          for (const x of e.basket) firstGoods(_nameVid.get(e.to), x.res, x.amt, day, out);
          for (const x of (e.retBasket || [])) firstGoods(_nameVid.get(e.from), x.res, x.amt, day, out);
          continue;
        }
        if (e.sent) firstGoods(_nameVid.get(e.to), e.sent.res, e.sent.amt, day, out);
        if (e.bought) firstGoods(_nameVid.get(e.from), e.bought.res, e.bought.amt, day, out);   // 되사 온 물건도 도착이다
      }
    }

    yield 'arrivals';   // ★[T698] 쉼표 — 교역 도착 절 뒤

    const _vs = world.villages;
    for (let i = 0; i < _vs.length; i++) {   // ★[T698] 종전 `forEach` 그대로(같은 차례 · `return` → `continue`) — 마을 하나 뒤마다 쉼표
      const v = _vs[i];
      const vid = vidOf(v, i);
      if (vid == null) continue;
      if (!v.npcs || v.npcs.length === 0) { emptied(vid, day, out); yield 'v'; continue; }   // 사람이 없는 마을엔 소식이 없다 — ★[T572] 비던 그날 한 줄만
      const s = st(vid);
      const mine = [];
      const prices = priceView(v, day);      // ★★[T133] 하역 뒤의 값 — 위 주석
      const e = v._consEMA || {}, sto = v.storage || {};

      for (const r of itemsOf(s, v)) {
        const ema = +e[r] || 0, stock = +sto[r] || 0;
        const d = det(s, r);
        const emaL = _boardEma(r, e);   // ★[T416] 부족·과잉 래치가 보는 흐름 — 가드면 0(가격의 flowT 와 같은 문 · 기본은 현행 = ema)

        const ask = _askEma(r, v, day, emaL);   // ★[T2441] 모자람만 바로잡은 쓰임으로

        // ① 재고 부족 — 소비가 있는 품목만(소비 0 이면 문턱 0 → 애초에 성립 불가)
        if (ask > 0) {
          const thr = ask * cfg.SHORT_DAYS;
          if (!d.short && stock < thr) {
            d.short = true;
            mine.push({ day, vid, type: 'STOCK_SHORTAGE', item: r, mag: +(stock / thr).toFixed(4), meta: { stock: +stock.toFixed(2), thr: +thr.toFixed(2) } });
          } else if (d.short && stock > thr * cfg.HYST) d.short = false;

          // ② 재고 과잉 — ★소비EMA>0 인 품목만. 소비 없는 품목의 허위 글럿 금지(재민 명시).
          const thrG = emaL * cfg.GLUT_DAYS;
          if (T2441_ON() && d.short) d.glut = false;   // ★[T2441] 모자란 품목은 남아도는 품목이 아니다(두 자가 다른 첫 달에만 닿는다 — 자가 같으면 5일 · 45일이 안 겹친다)
          else if (emaL > 0 && !d.glut && stock > thrG) {
            d.glut = true;
            mine.push({ day, vid, type: 'STOCK_GLUT', item: r, mag: +(stock / thrG).toFixed(4), meta: { stock: +stock.toFixed(2), thr: +thrG.toFixed(2) } });
          } else if (d.glut && stock < thrG / cfg.HYST) d.glut = false;
        } else {
          // 소비가 끊긴 품목은 래치를 푼다(다시 소비가 살아나면 그때 새 사건이 난다)
          d.short = false; d.glut = false;
        }

        // ③④ 가격 이탈 — **어제까지의** 자기평균과 오늘 값을 견준다(오늘 값을 평균에 먼저 섞지 않는다).
        const p = +prices[r] || 0;
        if (p > cfg.PRICE_MIN) {
          const warm = d.pEma != null && d.pN >= cfg.PRICE_WIN;
          if (warm && relevant(ema, stock)) {
            const ratio = p / d.pEma;
            const upOn = 1 + cfg.PRICE_UP, upOff = 1 + cfg.PRICE_UP * 0.6;
            const dnOn = 1 - cfg.PRICE_DOWN, dnOff = 1 - cfg.PRICE_DOWN * 0.6;
            if (!d.up && ratio > upOn) {
              d.up = true;
              mine.push({ day, vid, type: 'PRICE_SPIKE', item: r, mag: +ratio.toFixed(4), meta: { p: +p.toFixed(3), avg: +d.pEma.toFixed(3) } });
            } else if (d.up && ratio < upOff) d.up = false;
            if (!d.down && ratio < dnOn) {
              d.down = true;
              mine.push({ day, vid, type: 'PRICE_DROP', item: r, mag: +ratio.toFixed(4), meta: { p: +p.toFixed(3), avg: +d.pEma.toFixed(3) } });
            } else if (d.down && ratio > dnOff) d.down = false;
          }
          // 폴드는 판정 뒤에(EMA α=1/WIN — _consEMA 와 같은 문법)
          d.pEma = (d.pEma == null) ? p : d.pEma * (1 - 1 / cfg.PRICE_WIN) + p * (1 / cfg.PRICE_WIN);
          d.pN++;
        }
      }

      // ⑤ 계절 전환 — 전환일에 마을당 1건(촌장 인사의 근거)
      //    ★[T779] 가을 첫날의 겨울 목표(`meta.winter` · T20)는 걷었다 — 계절 하나만 싣는다.
      if (seasonTurned) mine.push({ day, vid, type: 'SEASON_CHANGE', item: null, mag: 1, meta: { season } });

      // ⑥ ★[T50] 세계의 "일" — 풍흉·날씨·인구·약탈. econ 상태의 에지만 읽는다(위 절 참조).
      deeds(s, v, day, mine);

      commit(s, mine, out);
      yield 'v';   // ★[T698] 쉼표 — 마을 하나 뒤
    }
    yield 'tail';   // ★[T698] 쉼표 — 꼬리 앞(조각 판은 여기서 감싼 `scanDay` 문으로 넘긴다)

    // ⑥ 교역 도착 지연 — 실체 층(server/villages.js `body.delayedDays`)이 있을 때만.
    //    econ 단독(랩)엔 실체가 없어 0건이다. **없는 데이터를 억지로 만들지 않는다.**
    for (const cd of ((extra && extra.caravanDelays) || [])) {
      if (cd == null || cd.vid == null) continue;
      const days = +cd.days || 0;
      if (days < cfg.LATE_DAYS) continue;
      const s = st(cd.vid);
      commit(s, [{ day, vid: cd.vid, type: 'CARAVAN_LATE', item: null, mag: +(days / cfg.LATE_DAYS).toFixed(4),
        meta: { days, from: cd.from || null, to: cd.to || null } }], out);
    }

    // ⑨ ★[T50] **완공** — 실체 층(server/villages.js 생활층)이 넘겨 준 것만. 랩엔 집도 곳간도 없다.
    //    장부는 건축을 모른다 — 다 지은 그 순간을 호스트가 알려 줄 뿐이다(caravanDelays 와 같은 자리).
    for (const b of ((!cfg.DEEDS_OFF && extra && extra.builds) || [])) {
      if (b == null || b.vid == null) continue;
      commit(st(b.vid), [{ day, vid: b.vid | 0, type: 'BUILT', item: b.kind || 'house', mag: 1, meta: null }], out);
    }

    // ⑩ ★[T779] 겨울나기 판정(T20 · 호스트가 넘기던 `extra.winter.emit`)은 걷었다 — 새 `WINTER_*` 사건은 안 생긴다(옛 것은 읽는다).

    // ⑪ ★[T119] **구조** — 호스트가 넘긴 것만(완공·겨울 판정과 **같은 자리·같은 문법**).
    //    장부는 쓰러짐도 구조도 모른다 — 살아난 그 순간을 실체 층이 알려 줄 뿐이다.
    //    ⚠플레이어가 없는 랩에서는 **구조적으로 0 건**이다(쓰러질 사람이 없다) — 그게 각본 0 의 증거다.
    for (const r of ((!cfg.DEEDS_OFF && extra && extra.rescues) || [])) {
      if (r == null || r.vid == null) continue;
      commit(st(r.vid), [{ day, vid: r.vid | 0, type: 'RESCUED', item: r.by || 'village',
        mag: Math.max(0.01, Math.min(1, +r.mag || 0.01)), meta: null }], out);
    }

    // ⑫ ★[T590] **굶어 죽음** — 호스트가 넘긴 것만(구조와 **같은 자리·같은 문법**). 장부는 굶음도 죽음도 판정하지 않는다 —
    //    몸 층이 기근 날 그 자리에서 죽은 몸을 하나씩 넘길 뿐이다. ★에지는 여기서: 그 마을 그 계절의 **첫 몸만** 적는다
    //    (계절 칸 열쇠 = 그 계절 첫날 — `chronicle` 이 묶는 그 칸 · 검출기 상태는 이 모듈 안 `s.starvK`).
    for (const r of ((!cfg.DEEDS_OFF && extra && extra.starved) || [])) {
      if (r == null || r.vid == null) continue;
      const s = st(r.vid), c = calendarOf(day), k = day - (c.dayOfSeason - 1);
      if (s.starvK === k) continue;
      s.starvK = k;
      commit(s, [{ day, vid: r.vid | 0, type: 'STARVED', item: null, mag: 1, meta: null }], out);
    }

    // ⑬ ★[T1432] **쓰러져 죽음** — 굶어 죽음(⑫)과 같은 자리 · 같은 에지(그 마을 그 철 첫 몸 · 상태 `s.slainK`)
    for (const r of ((!cfg.DEEDS_OFF && extra && extra.slain) || [])) {
      if (r == null || r.vid == null) continue;
      const s = st(r.vid), c = calendarOf(day), k = day - (c.dayOfSeason - 1);
      if (s.slainK === k) continue;
      s.slainK = k;
      commit(s, [{ day, vid: r.vid | 0, type: 'SLAIN', item: r.by === 'wild' ? 'wild' : 'other', mag: 1, meta: (r.b || r.n) ? { n: r.n || null, b: r.b || null } : null }], out);   // ★[T1461] 켬 = 누가 · 무엇에게(끔 = 칸 없음 = null 그대로)
    }

    // ⑭ ★[T1535] **흔적** — 호스트가 넘긴 것만(구조 · 쓰러짐과 같은 자리). 장부는 해코지도 흔적도 판정하지 않는다 —
    //    그 마을 깬 몸이 그날 본 자국을 종류 · 이름마다 묶어 넘길 뿐이다(사람 0 · 누군지 모른다). 일 유형 — 연표엔 그 철 다른 일 다음 자리(흔적 하나 sev 0).
    for (const r of ((extra && extra.traces) || [])) {
      if (r == null || r.vid == null || !r.kind) continue;
      commit(st(r.vid), [{ day, vid: r.vid | 0, type: 'TRACE', item: traceItem(r), mag: Math.max(1, r.n | 0), meta: null }], out);
    }

    // ⑮ ★[T2204] **제 마을 싸움** — 호스트가 넘긴 것만(흔적과 같은 자리). 장부는 싸움을 판정하지 않는다 — 그 마을이 안 일을 줄로 세울 뿐.
    for (const r of ((extra && extra.wars) || [])) {
      if (r == null || r.vid == null || !r.k) continue;
      const m = { o: String(r.o || '') }; for (const q of ['n', 'd', 'c', 'f']) if (r[q] != null) m[q] = r[q] | 0;
      commit(st(r.vid), [{ day, vid: r.vid | 0, type: 'WAR', item: String(r.k), mag: 1, meta: m }], out);
    }

    // ⑦ 의뢰 — 부족 **래치**가 서 있으면 걸려 있고, 회복하면 거둔다(사건 에지가 아니라 상태)
    syncRequests(world, day);

    stats.days++;
    stats.scanMs += Number(process.hrtime.bigint() - t0) / 1e6;
    return out;
  }

  // 하루치 사건을 링버퍼·영속·통계에 밀어넣는다(상한이 있으면 |ln(mag)| 큰 것부터 남긴다).
  function commit(s, mine, out) {
    if (!mine.length) return;
    // ★★[T7] **도달표는 사건이 날 때 한 번 계산한다.** 출발 마을당 한 번이고(51마을이면 최대 51번),
    //   그 뒤로는 조회도 하루 경계도 그래프를 걷지 않는다. 여기 두는 이유는 "사건이 존재하는 순간
    //   그 사건이 언제 어디에 닿는지도 이미 정해져 있다"가 이 층의 계약이기 때문이다 —
    //   조회 때 계산하면 계약이 "조회할 때 정해진다"로 미끄러진다.
    if (RUMOR) RUMOR.rowOf(s.vid);
    let keep = mine;
    if (cfg.MAX_DAY > 0 && mine.length > cfg.MAX_DAY) {
      keep = mine.slice().sort((a, b) => sev(b) - sev(a)).slice(0, cfg.MAX_DAY);
      stats.capped += mine.length - keep.length;   // ★잘린 수를 반드시 보고한다(조용한 절단 금지)
    }
    for (const ev of keep) {
      s.ring.push(ev);
      out.push(ev);
      stats.emitted++;
      stats.byType[ev.type] = (stats.byType[ev.type] || 0) + 1;
      if (onEvent) { try { onEvent(ev); } catch (err) { /* 영속화 실패가 틱을 죽이지 않는다 */ } }
      // ★[T18] 큰 사건이면 연대기에도 — **링버퍼와 별개**라 90일 뒤에도 남는다.
      if (isChronicle(ev)) {
        s.chron.push(ev);
        stats.chronicled++;
        if (onChronicle) { try { onChronicle(ev); } catch (err) {} }
      }
    }
    // 링버퍼 — 최근 KEEP_DAYS 일. 오래된 것부터 버린다.
    const cut = keep[keep.length - 1].day - cfg.KEEP_DAYS;
    while (s.ring.length && s.ring[0].day < cut) s.ring.shift();
  }
  const sev = (ev) => Math.abs(Math.log(Math.max(1e-6, ev.mag || 1)));
  // ★★[T50 2026-09-02] **사건의 무게 — 축이 둘이다.**
  //   `sev` 는 "값이 평소에서 얼마나 벗어났나"를 잰다. 값 유형끼리는 그걸로 견줄 수 있다.
  //   그런데 **일 유형에는 그 눈금이 없다** — 흉년은 비옥도 0.7배(sev 0.36)고 소금값 급등은 9배(2.2)라,
  //   한 자로 재면 촌장은 흉년 대신 소금값을 말한다. 그게 T18 회부 A-1 이 적은 결함이다.
  //   ⇒ 축을 섞지 않는다: **일이 먼저 서고, 그 안에서 sev 로 견준다.** 브리핑·게시판·연표가
  //     전부 이 비교자 하나를 쓴다(정렬 사본을 만들면 그날 촌장과 연표가 다른 말을 한다).
  const isDeed = (ev) => !cfg.DEEDS_OFF && DEED_TYPES.indexOf(ev.type) >= 0;
  const heavier = (a, b) => ((isDeed(b) ? 1 : 0) - (isDeed(a) ? 1 : 0)) || (sev(b) - sev(a));
  // ★[T18/T50] 연표에 남길 만큼 큰 사건인가 — **일이면 문턱 없이**, 값이면 화이트리스트 ∩ 심각도 문턱.
  //   `SEASON_CHANGE` 는 기본 목록에 없다: 계절은 사건이 아니라 **연표의 축**이다.
  //   일 유형에 문턱을 안 두는 근거는 **실측된 드묾**이다(값 18,434건 대 일 623건 · 800일 51마을 3시드).
  //   ⚠이 목록(`EV_DEED_TYPES`)에 흔한 유형을 넣으면 그 순간 연표가 그것으로 덮인다.
  const isChronicle = (ev) => isDeed(ev) || (CHRON_TYPES.indexOf(ev.type) >= 0 && sev(ev) >= cfg.CHRON_SEV);

  // ── 게시판 의뢰 ────────────────────────────────────────────────────────────
  // ★사건은 **에지**지만 의뢰는 **상태**다 — 이 구분이 이 층의 핵심이다.
  //   소금이 떨어진 날 촌장이 한 번 말하는 것(사건)과, 소금 의뢰가 게시판에 **걸려 있는 것**(상태)은
  //   다른 것이다. 의뢰를 사건 에지에만 걸면 두 가지가 깨진다:
  //     ① 서버가 재기동하면 이미 몇 달째 부족하던 품목의 의뢰가 영영 안 걸린다(에지가 지났으므로).
  //     ② 한 번 채워졌는데 아직도 부족한 마을이 다시 걸지 못한다 — **1개 내고 끝**.
  //   ⇒ 의뢰는 **부족 래치가 서 있는 동안** 걸려 있고, 래치가 풀리면 거둔다.
  //   채워진 뒤의 재게시는 COOLDOWN 일 쉰다(같은 의뢰를 매일 갈아 먹는 되풀이 차단).
  // ── ★[T2506] 거둔 부탁을 하루 더(손잡이 머리 주석 · 끔 = 아무 일도 안 한다) ──
  const _heard = new WeakMap(), _gave = new WeakMap(); let _askDay = 0;   // 부탁 → Map(사람 → 들은 때의 마감 수) · 부탁 → Set(낸 사람) · 지나간 마감 수
  function _graceKeep(s, req, why, day) {
    if (why === 'filled' || !(req.qty - req.filled > 0)) return;
    const who = new Set();
    if (T2506_GRACE === 1) { for (const [p, k] of _heard.get(req) || []) if (k === _askDay) who.add(p); } else for (const p of _gave.get(req) || []) who.add(p);
    if (who.size) (s.grace || (s.grace = new Map())).set(req.item, { req: Object.assign({}, req, { grace: 1 }), who, day });
  }
  function hear(pid, vid, item) { const s = T2506_GRACE && pid != null ? byVid.get(vid) : null, r = s && s.reqs.get(item); if (!r) return; let m = _heard.get(r); if (!m) _heard.set(r, m = new Map()); m.set(String(pid), _askDay); }
  function gave(pid, req) { if (!T2506_GRACE || pid == null || !req) return; let m = _gave.get(req); if (!m) _gave.set(req, m = new Set()); m.add(String(pid)); }
  //   이 사람에게 아직 받아 주는 부탁을 걸린 것처럼 얹고 fn 을 부른 뒤 도로 뺀다(fn 은 그 자리에서 끝나야 한다 — 게시판 · 납품이 같은 몸통을 그대로 쓴다)
  function withGrace(pid, fn) {
    if (!T2506_GRACE || pid == null) return fn();
    const put = [], id = String(pid);
    for (const s of byVid.values()) if (s.grace) for (const [item, g] of s.grace) if (g.who.has(id) && g.req.filled < g.req.qty && !s.reqs.has(item)) { s.reqs.set(item, g.req); put.push([s, item, g.req]); }
    try { return fn(); } finally { for (const [s, item, q] of put) if (s.reqs.get(item) === q) s.reqs.delete(item); }
  }
  function syncRequests(world, day) {
    if (T2506_GRACE) for (const s of byVid.values()) if (s.grace) { for (const [item, g] of s.grace) if (g.day < day) s.grace.delete(item); if (!s.grace.size) delete s.grace; }
    world.villages.forEach((v, i) => {
      const vid = vidOf(v, i);
      if (vid == null) return;
      const s = byVid.get(vid);
      if (!s) return;
      // ① 철회 — 부족 래치가 풀렸거나(재고 회복) 다 채워졌으면
      for (const [item, req] of [...s.reqs]) {
        const d = s.det.get(item);
        const filled = req.filled >= req.qty;
        //   ★[T1368] 켬의 "날마다 쓰는 것" 의뢰(`fit: 'daily'` — 아래 ② 끝)는 부족 래치와 무관하다 — 다 채워지거나 그 품목이 남아돌 때(`glut`)만 거둔다(날마다 거두고 다시 거는 되풀이 0 · 끔엔 이 의뢰가 없다).
        if (req.fit === 'daily' && !filled && !(d && d.glut)) continue;
        if (!d || !d.short || filled) {
          closed(req, filled ? 'filled' : req.fit === 'daily' ? 'glut' : !d || !(_boardEma(item, v._consEMA || {}) > 0) ? 'nouse' : 'stock', v, s, day);   // ★[T2506]
          s.reqs.delete(item);
          stats.reqClosed++;
          if (d) d.reqClosedDay = filled ? day : -Infinity;   // 회복으로 거둔 건 쉬지 않는다(다시 떨어지면 바로 건다)
          if (onRequest) { try { onRequest(req, 'close'); } catch (e) {} }
        }
      }
      // ①b 약속 재검증 — 갚을 수 없게 된 의뢰는 조건을 바꾸지 않고 거두거나 받은 만큼으로 닫는다
      revalidate(s, v, day);
      // ② 게시 — 부족이 서 있고, 플레이어가 낼 수 있고, 쉬는 기간이 지난 품목
      // ★★[T142 2026-09-06] **약속의 값도 하역 뒤를 본다.** T133 이 사건 판정을 옮길 때 여기는
      //   일부러 두고 갔다(여덟 수의 '게시' 열이 걸려 있어 같은 카드에서 흔들면 귀속이 무너진다).
      //   이제 옮긴다 — 같은 결함, 다른 층이고, **같은 문**(`priceView`)을 지난다:
      //     하루 캐시는 `tickTradeV2` 가 하역 **전**에 뜬 값이다(T133 §0-ⓐ 틱 순서 표).
      //     그 값으로 "이만큼 주면 저만큼 갚겠다"를 적으면, 곳간이 이미 찬 뒤인데도 **비었을 때의
      //     귀함**으로 값을 매긴 약속이 게시판에 걸린다. 게시판은 사건보다 더 오래 걸려 있고
      //     플레이어가 실제로 물건을 낸다 — 사건보다 **더** 지금이어야 하는 값이다.
      //   ⚠새 접근자 0 · 새 손잡이 0: 되돌림은 T133 과 **한 손잡이**(`T133_FRESH=0`)로 둘 다 돌아간다.
      //   ⚠`tickTradeV2` 가 캐러밴을 띄울 때 쓰는 값은 그대로다(그건 "지금 시장"이 맞다 · 무접촉 규약).
      let prices = null;
      for (const [item, d] of s.det) {
        if (!d.short || s.reqs.has(item)) continue;
        if (!DEL.fromEcon.has(item)) continue;                 // 낼 수 없는 의뢰는 의뢰가 아니라 벽이다
        if (d.reqClosedDay != null && (day - d.reqClosedDay) < cfg.REQ_COOLDOWN) continue;
        if (!prices) prices = priceView(v, day);
        const req = makeRequest(s, v, item, prices, day);
        if (!req) continue;
        s.reqs.set(item, req); if (s.grace) s.grace.delete(item);   // ★[T2506] 새로 걸린 부탁이 이긴다
        stats.reqOpened++;
        if (onRequest) { try { onRequest(req, 'open'); } catch (e) {} }
      }
      //   ★★[T1368 · Q19] 켬 — 새 사람이 낼 수 있는 의뢰가 하나도 안 걸렸으면, 그 마을이 **날마다 실제로 쓰는**(소비EMA > 0) 새 사람 품목 하나를 건다.
      //     "정말 필요한 것" 안에서만 — 남아도는 품목(`glut` 래치)은 안 건다 · 쉬는 기간(REQ_COOLDOWN)도 그대로 · 양 = 소비EMA × REQ_DAYS(위 거는 문 그대로).
      //     고르는 차례 = 소비가 가장 큰 것(그 마을이 가장 많이 쓰는 것). 쓰는 것이 없으면 안 건다(지어내지 않는다 — 그때 판은 비고 안내는 "지금은 부탁할 것이 없다").
      if (NEWBIE.size && ![...s.reqs.keys()].some((k) => NEWBIE.has(k))) {
        let best = null, be = 0;
        for (const item of NEWBIE) {
          if (!DEL.fromEcon.has(item)) continue;
          const e = +((v._consEMA || {})[item]) || 0;
          if (!(e > be)) continue;
          const d = s.det.get(item);
          if (d && d.glut) continue;
          if (d && d.reqClosedDay != null && (day - d.reqClosedDay) < cfg.REQ_COOLDOWN) continue;
          best = item; be = e;
        }
        if (best) {
          if (!prices) prices = priceView(v, day);
          const req = makeRequest(s, v, best, prices, day);
          if (req) {
            req.fit = 'daily';   // 부족 래치가 아니라 날마다 쓰는 것(장부 · 하네스가 가른다)
            s.reqs.set(best, req); if (s.grace) s.grace.delete(best);
            stats.reqOpened++;
            stats.reqDaily = (stats.reqDaily | 0) + 1;
            if (onRequest) { try { onRequest(req, 'open'); } catch (e) {} }
          }
        }
      }
    });
    if (T2506_GRACE) _askDay++;
  }

  // ★★[재민 확정 2026-08-25 · B-1] **게시된 보상은 반드시 전액 지급 가능해야 한다.**
  //   종전 판은 `rewQty = min(등가, 재고×비율)` 이었다 — 그건 **조용히 덜 주는 것**이다.
  //   게시판에 걸린 값과 실제 값이 갈리면 그게 보이지 않는 손이다(일관성 원칙 위반).
  //   ⇒ 보상은 **깎지 않는다**. 못 갚으면 **구하는 양을 줄인다**. 그것도 안 되면 **안 건다**.
  //     ⓐ 지금 요청량을 전액 갚을 수 있는 잉여 품목이 있으면 그것으로
  //     ⓑ 아무도 전액을 못 갚으면 갚을 수 있는 선까지 **요청 qty 축소**
  //     ⓒ 최소 단위(1)도 못 갚으면 **미게시** — 못 갚을 의뢰는 의뢰가 아니라 거짓말이다
  function makeRequest(s, v, item, prices, day) {
    const ema = +((v._consEMA || {})[item]) || 0;
    const wantQty = Math.max(1, Math.round(ema * cfg.REQ_DAYS));
    const pWant = +prices[item] || 0;
    if (!(pWant > 0)) return null;
    //   ★★[T1353 · T1341 회부 2] 켬(`T1341_OWN_HOUSE`) — 갚음이 0 이니 갚을 잉여를 보지 않는다: **마을이 정말 필요한 것이면 건다**
    //     (부족이 서 있고 · 플레이어가 낼 수 있고 · 쉬는 기간이 지났다 — 위 게시 줄의 문 그대로 · 양 = 소비EMA × REQ_DAYS 그대로).
    //     약속 칸은 비운다(`rewItem` null · `rewQty` 0) — 그래서 거래소 "보상으로 잠긴 품목"(`trade.js lockedRewards` · 걸린 의뢰의 `rewItem`)이 켬에서 서지 않는다(교역 글자 무접촉).
    //     하루 재검증(`revalidate`)은 갚을 몫이 0 이라 거두지 않는다. 끔 = 아래 B-1 그대로(바이트 같음).
    if (T1341_OWN_HOUSE) return { vid: s.vid, item, qty: wantQty, filled: 0, rewItem: null, rewQty: 0, day, fit: 'need' };
    const sto = v.storage || {};

    // 후보 잉여 — 플레이어가 **받을 수 있고** 재고·시세가 있는 품목만.
    //   우선순위: ①글럿인 것(정말 남아도는 것부터) ②지불 가능량 많은 순.
    const cands = [];
    for (const r of Object.keys(sto)) {
      if (r === item || r.charCodeAt(0) === 95 || !DEL.toEcon.has(r)) continue;
      const stock = +sto[r] || 0, pRew = +prices[r] || 0;
      if (!(stock > 0) || !(pRew > 0)) continue;
      const d = s.det.get(r);
      cands.push({ r, stock, pRew, glut: !!(d && d.glut), payable: payableQty(stock, cfg.REW_STOCK_FRAC) });
    }
    if (!cands.length) { stats.reqNoPay++; return null; }
    cands.sort((a, b) => ((b.glut ? 1 : 0) - (a.glut ? 1 : 0)) || (b.payable - a.payable));

    // 시세 등가 + 프리미엄 — **이 값은 깎지 않는다**(REQ_REW_CAP 을 명시적으로 켠 경우 제외)
    const rewFor = (q, c) => {
      let rq = Math.max(1, Math.round(q * (pWant / c.pRew) * (1 + cfg.REQ_PREMIUM)));
      if (cfg.REQ_REW_CAP > 0) rq = Math.min(rq, cfg.REQ_REW_CAP);
      return rq;
    };

    // ★★[T2382 2026-12-25 · PM 카드 · 손잡이 `T2382_PAY_MIN1` 켬 기본 · `=0` = 종전] **삯이 가방에 0개로 드는 부탁은 세우지 않는다.**
    //   값(열량 짝 · 받는 쪽 내림)은 그대로다. 0개가 되는 삯은 건너뛰어 아래 ⓐ · ⓑ 가 다음 잉여를 고르고, 0개 아닌 삯이 하나도 없을 때만 개수를 올린다(ⓑ2).
    //   ★[T2469] 상한을 씌운 약속으로 묻는다 — 삯감을 고르는 차례 · 갚을 수 있나(`payable`)는 상한 앞의 삯 그대로다.
    const capped = (x, c) => t2469Cap(x, c.pRew, +prices.food || 0, DEL, cfg);
    const t82 = T2382_ON(), pays0 = (qty, c, rq) => t82 && !(t2382Items(capped({ item, qty, rewItem: c.r, rewQty: rq }, c), DEL) >= 1);
    // ⓐ 요청량 그대로 전액 지급 가능한 잉여
    for (const c of cands) {
      if (c.payable <= 0) continue;
      const rq = rewFor(wantQty, c);
      if (rq <= c.payable && !pays0(wantQty, c, rq)) return capped({ vid: s.vid, item, qty: wantQty, filled: 0, rewItem: c.r, rewQty: rq, day, fit: 'full' }, c);
    }
    // ⓑ 요청 축소 — 갚을 수 있는 만큼만 구한다. 가장 많이 구할 수 있는 후보를 고른다.
    let best = null;
    for (const c of cands) {
      if (c.payable <= 0) continue;
      const maxQty = Math.floor((c.payable * c.pRew) / (pWant * (1 + cfg.REQ_PREMIUM)));
      if (maxQty < 1) continue;
      const q = Math.min(wantQty, maxQty);
      const rq = rewFor(q, c);
      if (rq > c.payable) continue;
      if (pays0(q, c, rq)) continue;
      if (!best || q > best.qty) best = capped({ vid: s.vid, item, qty: q, filled: 0, rewItem: c.r, rewQty: rq, day, fit: 'shrunk' }, c);
    }
    if (best) { stats.reqShrunk++; return best; }
    // ⓑ2 ★[T2382] 어느 삯으로도 0개 — 삯 1개가 되는 가장 적은 개수로 올려 세운다(가장 덜 올리는 삯 · 같으면 위 차례).
    //   마을이 그 삯을 못 갚거나 올린 개수가 원래의 `T2382_MAX_UP` 배를 넘으면 안 건다. 열량 규칙 부탁은 장부 약속(`rewQty`)을 안 만진다 — 하루 재검증이 종전과 같다.
    if (t82) {
      let up = null;
      for (const c of cands) {
        const q0 = Math.min(wantQty, Math.floor((c.payable * c.pRew) / (pWant * (1 + cfg.REQ_PREMIUM))) || 0), rq0 = q0 >= 1 ? rewFor(q0, c) : 0;
        if (!(rq0 > 0) || rq0 > c.payable) continue;
        const g = t2382Min(item, c.r, DEL), q = g != null ? g : t2382Climb(q0, (n) => t2382Items(capped({ item, qty: n, rewItem: c.r, rewQty: rewFor(n, c) }, c), DEL));
        const x = { vid: s.vid, item, qty: q, filled: 0, rewItem: c.r, rewQty: g != null ? rq0 : rewFor(q, c), day, fit: 'raised' }, u = _t2382View(x, DEL);
        if (!(q <= q0 * T2382_MAX_UP) || (u != null ? u : x.rewQty) > c.payable) continue;
        if (pays0(q, c, x.rewQty)) continue;   // ★[T2469] 상한 안에서는 낱개 하나도 못 주는 삯감
        if (!up || q < up.qty) up = capped(x, c);
      }
      if (up) { stats.reqRaised = (stats.reqRaised | 0) + 1; return up; }
    }
    // ⓒ 못 갚으면 안 건다
    stats.reqNoPay++;
    return null;
  }

  // ★게시된 약속이 아직 유효한가 — 하루 경계마다 다시 본다.
  //   마을 재고는 계속 움직인다(NPC 가 먹고 캐러밴이 실어 간다). 어제 갚을 수 있던 것을
  //   오늘 못 갚을 수 있고, 그 상태로 두면 **플레이어가 낸 뒤에 거절당한다**.
  function revalidate(s, v, day) {
    const sto = v.storage || {};
    for (const [item, req] of [...s.reqs]) {
      const remainQty = req.qty - req.filled;
      if (remainQty <= 0) continue;
      const remainRew = Math.round(req.rewQty * (remainQty / req.qty) + (T2389_ON() && req.due || 0));   // ★[T2389] 쌓인 끝수까지
      if (Math.floor(+sto[req.rewItem] || 0) >= remainRew) continue;   // 아직 갚을 수 있다
      stats.reqRevalidated++;
      closed(req, req.filled > 0 ? 'nopay-part' : 'nopay', v, s, day);   // ★[T2506]
      if (req.filled > 0) {
        // 이미 일부를 받았다 — 조건을 바꾸지 않는다. 받은 만큼으로 닫는다("그만하면 됐네").
        req.qty = req.filled; delete req.due;   // ★[T2389] 닫힌 부탁의 끝수는 버린다
        //   ★[T1979 덧 · 늘 켬 · 세계 값 무변] 받은 만큼으로 닫은 양을 호스트 영속에도 알린다 — 안 알리면 그날 안에 서버가 죽었다 뜰 때 옛 양으로 다시 열린다(T1965 회부 1).
        //   새 갈래 'qty'(호스트가 'open' 처럼 그 의뢰 행을 덮어 쓴다 · 'open' 을 세는 읽기 훅은 안 센다).
        if (onRequest) { try { onRequest(req, 'qty'); } catch (e) {} }
        continue;
      }
      // 아무도 안 냈다 — 거둔다. 다음 게시 때 지금 재고로 다시 계산된다(ⓐⓑⓒ).
      s.reqs.delete(item);
      stats.reqClosed++;
      const d = s.det.get(item);
      if (d) d.reqClosedDay = -Infinity;   // 갚을 게 생기면 바로 다시 걸 수 있게(쉬는 기간 없음)
      if (onRequest) { try { onRequest(req, 'close'); } catch (e) {} }
    }
  }

  // 납품 — **원자적**. 남은 몫만 받고 초과분은 거절한다(동시 납품 경쟁 조건).
  //   실물 이동(플레이어 인벤 ↔ 마을 곳간)은 호스트가 정본 함수로 한다. 장부는 몫만 센다.
  //   `part` = 몫이 있는 부탁(가죽 · 고기 · 익힌 음식) — 끝수만 메우는 납품(0개)도 받고, 삯은 채운 수까지의 누계 차이라 나눠 내도 합이 약속한 삯이다.
  function claim(vid, item, want, part) {
    const s = byVid.get(vid);
    const req = s && s.reqs.get(item);
    if (!req) return { ok: false, err: '그런 부탁이 없습니다.' };
    const room = req.qty - req.filled;
    if (!(room > 0)) return { ok: false, err: '이미 다 채워진 부탁입니다.' };
    const n = Math.floor(Number(want) || 0);
    if (!(n > 0) && !part) return { ok: false, err: '낼 것이 없습니다.' };
    const take = Math.min(n, room);                   // ★초과분 거절 — 여기서 즉시 확정(await 없음 = 원자적)
    req.filled += take;
    const upTo = (f) => Math.round(req.rewQty * (f / req.qty)), rew = Math.max(0, part ? upTo(req.filled) - upTo(req.filled - take) : upTo(take));
    const done = req.filled >= req.qty;
    stats.reqFilled += take;
    return { ok: true, take, refused: n - take, rew, u: req.rewQty * (take / req.qty), rewItem: req.rewItem, done, req };   // ★[T2389] `u` = 반올림 안 한 삯
  }
  // 정산 실패 시 되돌리기(호스트가 실물 이동에 실패했을 때만)
  function unclaim(vid, item, take) {
    const s = byVid.get(vid); const req = s && s.reqs.get(item);
    if (req) { req.filled = Math.max(0, req.filled - (Number(take) || 0)); stats.reqFilled -= (Number(take) || 0); }
  }

  // ── ★★[T7 2026-09-01] 가시성 술어 — **여기가 유일한 문이다** ────────────────
  //   재민 확정: *"마을 V 에서 사건 e 가 보인다 ⇔ today ≥ e.reach[V]."*
  //   게시판·브리핑·시작 화면 근황(온보딩 v2)이 **전부 이 함수를 거쳐서만** 사건을 본다.
  //   사본을 만들면 그날 "촌장은 아는데 게시판은 모르는" 마을이 생긴다.
  //
  // ★도달표를 사건 레코드에 **넣지 않는다**(51칸짜리 객체 × 사건 수 = 순수 낭비).
  //   도달일은 `사건이 난 날 + 출발마을→그 마을 일수` 이고, 뒤엣것은 출발 마을당 한 번 계산해
  //   캐시한 표(server/rumor.js)에서 O(1) 로 나온다. DB 스키마도 그대로다(파생값은 저장하지 않는다 —
  //   신선도를 저장하지 않는 `spoil.js` 와 같은 규약).
  //
  // ★직접 목격 예외: 플레이어가 **그 마을에 서 있으면** 그 마을 사건의 지연은 0 이다
  //   (`delayBetween(v, v) === 0`). 즉 자기 눈으로 본 것은 즉시다 — 규칙을 따로 두지 않았고,
  //   술어 하나에서 저절로 나온다. "예전에 다른 마을에서 본 것"까지 기억하는 **플레이어별 목격
  //   기록은 회부**다(이번엔 현재 위치 마을 기준만).
  function delayTo(fromVid, toVid) {
    if (fromVid === toVid) return 0;
    if (!RUMOR) return Infinity;                      // 지형이 없는 랩 — 자기 마을 것만 보인다
    return RUMOR.delayBetween(fromVid, toVid);
  }
  // ★★[T127 2026-09-05] **홉 수** — 도달 일수와 같은 표에서 나온다(사본 0 · 새 순회 0).
  //   자기 마을은 0(내 눈으로 봤다) · 지형 없는 랩은 0(자기 것만 보이므로 뭉갤 것이 없다).
  function hopsTo(fromVid, toVid) {
    if (fromVid === toVid) return 0;
    if (!RUMOR || !RUMOR.hopsBetween) return 0;
    const h = RUMOR.hopsBetween(fromVid, toVid);
    return isFinite(h) ? h : 0;
  }
  // ★★**들은 대로의 사건** — 장부 원본은 건드리지 않는다(뭉갬은 **읽을 때**다).
  //   ⚠값이 그대로면 **사본을 만들지 않는다**(원본 그대로 돌려준다) — 뭉갬이 포화하는 값이 대부분이라
  //     여기서 무조건 복사하면 조회 한 번에 수천 개의 쓰레기 객체가 생긴다(㉒ 비용 검사가 그걸 잰다).
  //   ⚠다섯 필드 중 바뀌는 것은 `mag` 하나다 — 유형·품목·마을·날짜는 그대로다(㉝ 계약 유지).
  //   ⚠**한 마을이 들은 그 사건은 하나의 객체다** — 홉별로 사본을 기억해 둔다(WeakMap 이라 원본이
  //     링에서 밀려나면 같이 사라진다). 안 그러면 조회할 때마다 새 객체가 나와 `recent` 와
  //     `visibleEvents` 가 **같은 사건을 다른 것으로** 취급한다(㉒ 가 그걸 잰다).
  const _heardBy = new Map();               // hops → WeakMap<원본 ev, 들은 ev>
  function asHeard(ev, hops) {
    if (!cfg.BLUR || !(hops > 0)) return ev;
    const m = blurMag(ev.mag, hops);
    if (m === ev.mag) return ev;            // 뭉개도 같은 값이면 **사본을 만들지 않는다**
    let w = _heardBy.get(hops);
    if (!w) { w = new WeakMap(); _heardBy.set(hops, w); }
    const hit = w.get(ev);
    if (hit) return hit;
    const copy = { day: ev.day, vid: ev.vid, type: ev.type, item: ev.item, mag: m, meta: ev.meta };
    w.set(ev, copy);
    return copy;
  }
  // 사건 e 가 마을 vid 에 **닿는 날**. 못 닿으면 Infinity.
  function heardDayOf(ev, vid) {
    const d = delayTo(ev.vid, vid);
    return isFinite(d) ? (ev.day + d) : Infinity;
  }
  function visibleTo(vid, ev, today) {
    return (today == null ? _lastDay : today) >= heardDayOf(ev, vid);
  }
  // 마을 vid 가 오늘까지 들은 사건 — 최신(=들은 날) · 심각 순.
  //   opts.n        몇 건까지(기본 BRIEF_N)
  //   opts.today    기준일(기본 = 장부가 아는 오늘)
  //   opts.sinceDay 이 날 **뒤에** 도달한 것만(복귀 브리핑) — 없으면 전부
  //   반환: [{ ev, heard }] — `heard` 는 **이 마을이 들은 날**이지 사건이 난 날이 아니다.
  function visibleEvents(vid, opts) {
    const o = opts || {};
    const today = (o.today == null) ? _lastDay : (o.today | 0);
    const k = Math.max(1, (o.n | 0) || cfg.BRIEF_N);
    const since = (o.sinceDay == null) ? null : (o.sinceDay | 0);
    // ★행 하나만 데운다 — 거리행렬이 무향이라 "V 에서 남까지"가 곧 "남에서 V 까지"다.
    //   이게 없으면 조회 한 번에 마을 수만큼 그래프를 걷는다(test-events ㉒ 가 그걸 잰다).
    if (RUMOR) RUMOR.rowOf(vid);
    const out = [];
    const ownTrace = (x) => (x.ev.type === 'TRACE' && (x.ev.vid | 0) === (vid | 0) ? 1 : 0);   // ★[T1535] 아래 정렬의 마지막 칸
    for (const s of byVid.values()) {
      const dly = delayTo(s.vid, vid);
      if (!isFinite(dly)) continue;
      const hop = hopsTo(s.vid, vid);                 // ★[T127] 마을당 한 번 — 사건마다 묻지 않는다
      const ring = s.ring; let got = 0, kth = -Infinity;   // ★[T2485] `top` — 이 링에서 모은 수 · k 째의 들은 날
      for (let i = ring.length - 1; i >= 0; i--) {
        const ev = ring[i];
        // ★[T2204] 제 마을 싸움 줄은 **그 마을에만**("우리가 ○○에 싸움을 걸었네"가 소문으로 남의 마을 촌장 입에 오르지 않게 · 먼 싸움은 조용히) ·
        //   `noWar` = 싸움 줄을 아예 빼고 본다(T476 토벌 셈이 보던 64칸을 T2204 앞과 같게).
        if (ev.type === 'WAR' && (o.noWar || s.vid !== vid)) continue;
        const heard = ev.day + dly;
        if (heard > today) continue;                  // 아직 안 왔다 — 없는 것과 같다
        if (since != null && heard <= since) break;   // 링은 day 오름차순 → 더 볼 것이 없다
        if (o.top) { if (got >= k && heard < kth) break; if (++got === k) kth = heard; }   // ★[T2485] 앞의 k 건에 들 수 없는 것부터는 안 본다(`total` 은 모은 수가 된다 — `recent` 만 쓴다)
        // ★[T127] **들은 대로** 넘긴다 — 아래 정렬(`heavier` → sev)도, 촌장의 말도 이 값을 읽는다.
        out.push({ ev: asHeard(ev, hop), heard });
      }
    }
    // ★[T1535] 같은 날 들은 · 같은 무게면 **이 마을의 흔적 줄이 먼저** — 이웃 마을 일 소문("새 움집이 하나 섰네" 여덟)이 같은 날 들어와
    //   소식 여덟 줄을 채우면 그 마을이 그날 안 해코지 한 줄이 칸 밖으로 밀렸다(T1535 봇 판 열 마을 2/20). 흔적 사건이 없으면(끔) 이 칸은 늘 0 — 종전 차례 그대로.
    out.sort((a, b) => (b.heard - a.heard) || heavier(a.ev, b.ev) || (ownTrace(b) - ownTrace(a)));
    return { total: out.length, rows: out.slice(0, k) };
  }
  // ── ★★[T18 2026-09-01] 연대기 — 마을 연표 ──────────────────────────────────
  //   설계: 사건 장부는 **지금**을 보여 주지만 세계에는 역사가 쌓인다.
  //   연표는 **플레이어가 들은 순서**로 읽는다 — 사건이 난 날이 아니라 **이 마을에 도달한 날**로
  //   묶는다(T7 도달표). 그래야 "우리 마을이 겪은 일"이 되고, 먼 마을 소식은 늦게 적힌다.
  //
  // ★★캐시가 **지난 해에는 영원히 맞는** 이유(이게 이 층의 성능 전부다):
  //   새로 도달하는 사건의 도달일은 **언제나 오늘**이다(`heard = day + delay` 이고 오늘 도달했으니).
  //   ⇒ 새 사건은 **올해 칸에만** 들어간다. 지난 해 칸은 한 번 지으면 다시 바뀌지 않는다.
  //   그래서 캐시 무효는 ①올해(오늘이 바뀌면) ②도달표 세대(마을이 늘면) 둘뿐이다.
  //   ⚠이 논증이 참이려면 **도달 지연이 음수가 아니어야** 한다 — `travelDaysOf` 가 보장한다.
  const chronCache = new Map();   // `${vid}|${year}` → { rows, day, gen }
  const chronGen = () => (RUMOR ? RUMOR.stats.gen : 0);

  // 연표 한 해 — 계절별로 묶어 문장으로. 반환은 화면이 그대로 그릴 모양이다(클라 재계산 0).
  function chronicle(vid, opts) {
    const o = opts || {};
    const today = (o.today == null) ? _lastDay : (o.today | 0);
    const cal = calendarOf(today);
    const year = (o.year == null) ? cal.year : (o.year | 0);
    const key = vid + '|' + year;
    const hit = chronCache.get(key);
    // 지난 해는 날짜와 무관하게 유효하다(위 논증). 올해만 오늘이 바뀌면 다시 짓는다.
    if (hit && hit.gen === chronGen() && (year < cal.year || hit.day === today)) {
      stats.chronHit++;
      return { vid, year, yearDays: cal.yearDays, today, seasons: hit.rows, cached: true };
    }
    const t0 = process.hrtime.bigint();
    const yd = cal.yearDays;
    // ★[T570] 그해의 칸 = 달력의 그해(켬: 1월 1일~12월 31일 · 1년은 기점 0 에서 자른다 · 끔: 옛 `year × 한 해` 그대로)
    const _sp = yearSpanOf(year);
    const yStart = Math.max(0, _sp[0]), yEnd = _sp[1];
    // 계절 칸을 미리 만든다 — 빈 계절도 자리를 지킨다(연표에 구멍이 있으면 그것도 정보다).
    const buckets = new Map();
    const rows = [];
    for (let d = yStart; d <= Math.min(yEnd, today); ) {
      const c = calendarOf(d);
      // ★[T570] 칸 열쇠 = 그 계절의 **첫날**(켬이면 겨울이 해를 넘는다 — 1·2월 겨울과 12월 겨울이 같은 해에 둘이다) ·
      //   칸 길이 = 이 해 안에 든 몫(끔이면 언제나 계절 전부 — 옛 값 그대로)
      const b = { season: c.season, seasonKo: c.seasonKo, start: d, days: Math.min(c.seasonDays - (c.dayOfSeason - 1), yEnd - d + 1), items: [] };
      buckets.set(c.season + '@' + (d - (c.dayOfSeason - 1)), b); rows.push(b);
      d += c.seasonDays - (c.dayOfSeason - 1);
    }
    if (rows.length) {
      if (RUMOR) RUMOR.rowOf(vid);            // 행 하나만 데운다(조회 중 그래프 걷기 0회)
      for (const src of byVid.values()) {
        const dly = delayTo(src.vid, vid);
        if (!isFinite(dly)) continue;
        const hop = hopsTo(src.vid, vid);     // ★[T127] 마을당 한 번
        const arr = src.chron;
        for (let i = 0; i < arr.length; i++) {
          const ev = asHeard(arr[i], hop);    // ★[T127] 연표는 **들은 대로** 적는다
          const heard = ev.day + dly;
          if (heard < yStart) continue;
          if (heard > yEnd) break;            // chron 은 day 오름차순 ⇒ 이후는 전부 범위 밖
          if (heard > today) break;           // 아직 안 들었다 — 없는 것과 같다
          const c = calendarOf(heard);
          const b = buckets.get(c.season + '@' + (heard - (c.dayOfSeason - 1)));
          if (!b) continue;
          const foreign = (ev.vid !== vid);
          const sv = sev(ev);
          // ★이웃 소식은 더 큰 일이어야 여기까지 온다. **일 유형은 sev 가 아니라 목록으로 가른다** —
          //   날씨(573건 · 국지적 · 일주일)와 완공·첫 물건은 남의 마을 것까지 회자되지 않는다.
          if (foreign && (isDeed(ev) ? DEED_FOREIGN.indexOf(ev.type) < 0 : sv < cfg.CHRON_FOREIGN_SEV)) continue;
          b.items.push({ line: briefLine(ev), type: ev.type, item: ev.item, day: ev.day, heard,
            from: foreign ? ev.vid : null, sev: +sv.toFixed(3), deed: isDeed(ev) });
        }
      }
      for (const b of rows) {
        // ★★**우리 마을 일과 이웃 소식은 따로 센다.** 한 그릇에 담아 심각도로만 자르면
        //   연표가 "이 세계에서 가장 극단적이었던 값 여섯 개"가 된다 — 그건 마을의 역사가 아니다.
        //   마을 연표는 **여기서 일어난 일**이 본문이고, 이웃 소식은 몇 줄의 여백이다.
        const mine = [], abroad = [];
        for (const it of b.items) (it.from == null ? mine : abroad).push(it);
        b.mine = mine.length; b.abroad = abroad.length;
        b.total = b.items.length;
        // ★[T50] 자르는 기준이 sev 하나였다 — 그래서 연표가 "값이 크게 움직인 해"로만 읽혔다.
        //   이제 **일이 먼저 자리를 잡고**, 남은 칸을 값이 심각도 순으로 채운다(같은 비교자 `heavier`).
        const byWeight = (x, y) => ((y.deed ? 1 : 0) - (x.deed ? 1 : 0)) || (y.sev - x.sev) || (x.heard - y.heard);
        mine.sort(byWeight); abroad.sort(byWeight);
        const keepMine = cfg.CHRON_PER_SEASON > 0 ? mine.slice(0, cfg.CHRON_PER_SEASON) : mine;
        const keepAbroad = cfg.CHRON_FOREIGN > 0 ? abroad.slice(0, cfg.CHRON_FOREIGN) : abroad;
        b.items = keepMine.concat(keepAbroad);
        // ★★"그 밖에 n건"은 **우리 마을 몫만** 센다. 이웃 후보는 51마을이 한꺼번에 쏟아져
        //   계절당 수백 건이 되는데(실측 98.7% 가 잘린다), 그걸 "그 밖에 490건"이라고 적으면
        //   연표가 거짓말을 한다 — 마을은 그 490건을 **기록한 적이 없다.** 스쳐 들었을 뿐이다.
        //   ⇒ 화면이 쓰는 수(`more`)는 우리 마을 것, 계측용 수(`abroadMore`)는 따로 낸다.
        b.more = mine.length - keepMine.length;
        b.abroadMore = abroad.length - keepAbroad.length;
        // ★남긴 것을 **다시 시간순으로** 놓는다(연표를 읽는 순서는 심각도가 아니라 시간이다).
        b.items.sort((x, y) => (x.heard - y.heard) || (y.sev - x.sev));
      }
    }
    chronCache.set(key, { rows, day: today, gen: chronGen() });
    stats.chronBuilt++;
    stats.chronMs += Number(process.hrtime.bigint() - t0) / 1e6;
    return { vid, year, yearDays: yd, today, seasons: rows, cached: false };
  }
  // 이 마을 연표에 해가 몇 개 있는가 — 화면의 연도 목록(접힘/펼침)이 쓴다.
  function chronicleYears(vid, opts) {
    const o = opts || {};
    const today = (o.today == null) ? _lastDay : (o.today | 0);
    const cur = calendarOf(today).year;
    let first = cur;
    if (RUMOR) RUMOR.rowOf(vid);
    for (const src of byVid.values()) {
      const dly = delayTo(src.vid, vid);
      if (!isFinite(dly) || !src.chron.length) continue;
      const h = src.chron[0].day + dly;
      if (h > today) continue;
      const y = calendarOf(h).year;
      if (y < first) first = y;
    }
    const out = [];
    for (let y = cur; y >= first; y--) out.push(y);
    return out;
  }
  // ★영속 복구 — 잘린 사건까지 되살린다(연표는 90일 너머를 읽는다).
  //   ⚠`day` 오름차순으로 넣어야 위 조회의 조기 종료가 성립한다.
  function loadChronicle(rows) {
    let n = 0;
    for (const r of (rows || []).slice().sort((a, b) => a.day - b.day)) {
      const s = st(r.vid);
      s.chron.push({ day: r.day | 0, vid: r.vid, type: r.type, item: r.item == null ? null : r.item, mag: +r.mag || 1, meta: null });
      n++;
    }
    chronCache.clear();
    return n;
  }
  function chronOf(vid) { const s = byVid.get(vid); return s ? s.chron.slice() : []; }

  // ── 읽기 ───────────────────────────────────────────────────────────────────
  // ★T7 이후 `recent` 는 **가시성 술어의 얇은 껍데기**다(사본 금지). 날짜를 안 받는 이유는
  //   장부가 오늘을 알기 때문이다(`_lastDay`) — 호출부마다 시계를 들고 다니면 그게 사본이다.
  // ★★[T2485 2026-12-31 · 손잡이 `T2485_NEWS_TOP` 켬 기본 · 되돌림 `=0`] **앞의 n 건만 볼 때 장부 전부를 줄 세우지 않는다.**
  //   시작 화면(`/startinfo`)은 마을 51곳마다 `recent(vid, 1)` 을 부르는데, 종전은 부를 때마다 온 마을 링(90일치)을 다 모아 줄 세웠다 — 손님 하나가
  //   시작 화면을 열 때마다 존이 100 ~ 380 ms 멎었다(켠 겨울 · 보고 T2485). 링은 day 오름차순이라 뒤에서부터 보면 들은 날이 내려가기만 한다 ⇒ 한 마을 링에서
  //   이미 n 건을 모았고 다음 것이 그 n 째보다 **더 옛날에** 들은 것이면, 그 뒤로는 앞 n 건에 들 수 없다(먼저 서는 것이 n 건 있다).
  //   남긴 줄의 모은 차례 · 비교자는 `visibleEvents` 와 같다 ⇒ 답이 글자까지 같다(`test-t2485-join`).
  function recent(vid, n) {
    if (typeof process !== 'undefined' && process.env && process.env.T2485_NEWS_TOP === '0') return visibleEvents(vid, { n }).rows.map((r) => r.ev);
    return visibleEvents(vid, { n, top: 1 }).rows.map((r) => r.ev);
  }
  // ★★복귀 브리핑 — "자리 비운 사이 이 마을에 **도달한**" 사건만.
  //   부재가 RETURN_MIN_DAYS 미만이면 `returned:false` 로 답하고 호출부는 평소 브리핑을 쓴다.
  function returnBrief(vid, sinceDay, opts) {
    const o = opts || {};
    const today = (o.today == null) ? _lastDay : (o.today | 0);
    if (sinceDay == null || !isFinite(sinceDay)) return { returned: false, absent: 0 };
    const absent = today - (sinceDay | 0);
    if (!(absent >= cfg.RETURN_MIN_DAYS)) return { returned: false, absent };
    const k = Math.max(1, (o.n | 0) || cfg.RETURN_N);
    const v = visibleEvents(vid, { n: k, today, sinceDay: sinceDay | 0 });
    return { returned: true, absent, total: v.total, rows: v.rows,
             lines: v.rows.map((r) => briefLine(r.ev)).filter(Boolean),
             more: Math.max(0, v.total - v.rows.length) };
  }
  function board(vid) {
    const s = byVid.get(vid);
    if (!s) return [];
    //   ★[T2276] 켬 — 사냥 고기 부탁의 삯은 플레이어가 받는 값(열량만큼의 곡식)으로 보인다(장부 안 약속 `rewQty` 는 그대로 — 거두기 · 다시 걸기 = 마을 쪽 셈 무접촉 · 끔 = 종전 줄)
    if (T2276_REQ()) return [...s.reqs.values()].map((r) => { const w = t2276RewView(r, DEL); return w != null ? { ...r, remain: r.qty - r.filled, rewQty: w, rewQty0: r.rewQty } : { ...r, remain: r.qty - r.filled }; });
    return [...s.reqs.values()].map((r) => ({ ...r, remain: r.qty - r.filled }));
  }
  function ringOf(vid) { const s = byVid.get(vid); return s ? s.ring.slice() : []; }
  function detOf(vid, item) { const s = byVid.get(vid); return s ? (s.det.get(item) || null) : null; }
  // ★영속 복구 — DB 에서 읽어 온 과거 사건을 링버퍼에 되돌린다(래치는 prime 이 따로 심는다)
  function loadRing(vid, evs) {
    const s = st(vid);
    s.ring = (evs || []).slice().sort((a, b) => a.day - b.day);
    return s.ring.length;
  }
  // ★의뢰 복구 — 저장된 납품 진척(filled)을 되돌린다.
  //   이게 없으면 재기동이 곧 의뢰 초기화가 되어 **낸 사람만 손해**다(물건은 이미 곳간에 갔다).
  //   ⚠ prime() **뒤에** 불러야 한다: prime 이 심은 모자람 표시를 여기서 잇는다(T2507). 재고가 8일치를 넘은 의뢰는 다음 경계에 철회된다.
  function loadRequest(vid, req) {
    if (!req || !req.item) return false;
    const s = st(vid);
    const q = +req.qty || 0, a = Math.max(0, Math.min(q, +req.filled || 0)), f = Math.ceil(a - 1e-9);   // 저장 칸은 몫 합(소수) 그대로다
    if (!(q > 0) || f >= q) return false;
    //   ★[T2389] 끝수 칸이 없던 때 일부 찬 부탁(`due` 없음) — 남은 몫을 다 채우면 종전처럼 round(남은 삯)을 받게 모자란 끝수를 채워 둔다(올리기 앞의 약속이 줄지 않게). 열량대로 치는 부탁은 낸 열량만큼이라 0.
    let due = +req.due || 0;
    if (T2389_ON() && req.due == null && f > 0 && t2276RewView(req, DEL) == null) { const rest = (+req.rewQty || 0) * ((q - f) / q); due = Math.max(0, Math.round(rest) - rest); }
    s.reqs.set(req.item, { vid, item: req.item, qty: q, filled: f, rewItem: req.rewItem, rewQty: +req.rewQty || 0, day: req.day | 0, ...(f - a > 1e-9 ? { acc: a } : {}), ...(T2389_ON() && due ? { due } : {}), ...(req.cap != null ? { cap: +req.cap } : {}) });
    //   ★[T2507] 걸려 있던 부탁의 모자람 표시를 잇는다 — `prime()` 이 이미 본 품목만(곳간 · 쓰임에 없는 것은 마감이 안 훑어 표시가 영영 안 꺼진다)
    const d = T2507_ON() ? s.det.get(req.item) : null;
    if (d && !d.short) { d.short = true; if (T2441_ON()) d.glut = false; }
    return true;
  }

  return {
    cfg, stats, TYPES,
    newbieHas: (item) => NEWBIE.has(item),   // ★[T1368] 켬 — 새 사람이 낼 수 있는 econ 품목인가(끔 · 랩 = 늘 거짓)
    prime, scanDay, scanSteps: (world, day, extra) => _scanSteps(world, day, extra), recent, board, claim, unclaim, hear, gave, withGrace, ringOf, detOf, loadRing, loadRequest,
    // ★[T7] 소문 물리 전파 — 가시성 술어와 그 부속. 사본 금지: 사건을 보는 문은 이것뿐이다.
    visibleEvents, visibleTo, heardDayOf, delayTo, returnBrief,
    // ★[T127] 소문 왜곡 — 홉 수와 뭉갬. 하네스가 **장부가 실제로 쓰는 것**을 그대로 부른다(사본 금지).
    hopsTo, asHeard,
    // ★[T18] 연대기 — 같은 도달표 위에 선다(사본 0).
    chronicle, chronicleYears, loadChronicle, chronOf, isChronicle,
    // ★[T50] 사건의 무게 — 하네스·계측기가 **같은 판정**을 쓰라고 내준다(사본 금지).
    isDeed, heavier, sevOf: sev,
    get chronTypes() { return CHRON_TYPES.slice(); },
    get deedTypes() { return DEED_TYPES.slice(); },
    get deedForeign() { return DEED_FOREIGN.slice(); },
    get today() { return _lastDay; },
    rumorInvalidate: () => { if (RUMOR) RUMOR.invalidate(); },
    get rumorStats() { return RUMOR ? RUMOR.stats : null; },
    get hasRumor() { return !!RUMOR; },
    get vids() { return [...byVid.keys()]; },
    deliverable: DEL,
  };
}

// ── 전달 층 — 사건 → 촌장의 말 ────────────────────────────────────────────────
// ★대시보드 톤 금지(설계 §3.2). 수치를 읊지 않는다 — 사람이 하는 말이다.
// 조사 — 받침 유무로 고른다. 한글 음절 블록 (가~힣) 의 코드로 종성을 뽑는다:
//   (code − 0xAC00) % 28 === 0 이면 받침 없음. 한글이 아닌 이름(폴백 id)은 받침 없음으로 친다.
function josa(word, withBatchim, withoutBatchim) {
  const ch = String(word || '').slice(-1);
  const c = ch.charCodeAt(0);
  const hangul = c >= 0xac00 && c <= 0xd7a3;
  const has = hangul && ((c - 0xac00) % 28 !== 0);
  return has ? withBatchim : withoutBatchim;
}
// ── ★[T1535 2026-11-30 · ★재민 판정 97 가] 흔적 줄 — "누군가 해 뜨는 쪽에서 우리 나무를 베어 갔네" ─────────────
//   `item` = '종류|이름|쪽,쪽'(종류 = 자연물 종류 · 'crop' · 'bld' — 이름은 작물 · 건물의 우리말 · 쪽 = 방위말 정본 `public/dir-word.js` 그대로) ·
//   `mag` = 그날 본 자국 수 — 수는 안 읊는다(하나 · 여럿만 · §3.2). 누군지는 모른다 — 사람 이름 칸이 없다.
function traceItem(r) { return `${r.kind}|${String(r.nm || '').replace(/[|,]/g, '')}|${(r.dirs || []).map((d) => String(d).replace(/[|,]/g, '')).join(',')}`; }
function traceParts(ev) {
  const a = String((ev && ev.item) || '').split('|');
  return { k: a[0] || '', nm: a[1] || '', dirs: a[2] ? a[2].split(',').filter(Boolean) : [], many: (+(ev && ev.mag) || 1) >= 2 };
}
//   무엇을 · 어찌했나(본용언) · 보조(갔 / 놓았) — 하나 · 여럿
const TRACE_SAY = {
  tree: (t) => [t.many ? '우리 나무를 몇 그루' : '우리 나무를', '베어', 'go'],
  rock: (t) => [t.many ? '우리 바위를 몇 군데' : '우리 바위를', '깨', 'go'],
  ore: (t) => [t.many ? '우리 광맥을 몇 군데' : '우리 광맥을', '캐', 'go'],          // 자잘 광맥(청크 자원 — `chunk.js` 운철 머리말의 그 말)
  meteorite: (t) => [t.many ? '우리 운석을 몇 덩이' : '우리 운석을', '캐', 'go'],   // 운석(커서 이름표 `itemlabel.js` 그 말)
  berry_bush: (t) => [t.many ? '우리 덤불 몇 곳의 열매를' : '우리 덤불 열매를', '따', 'go'],
  herb: (t) => [t.many ? '우리 약초를 몇 포기' : '우리 약초를', '캐', 'go'],
  mushroom_patch: (t) => [t.many ? '우리 버섯밭 몇 곳의 버섯을' : '우리 버섯을', '따', 'go'],
  greens_patch: (t) => [t.many ? '우리 나물밭 몇 곳의 나물을' : '우리 나물을', '뜯어', 'go'],
  beehive: (t) => [t.many ? '우리 벌집을 몇 개' : '우리 벌집을', '떼어', 'go'],
  wild_vine: (t) => [t.many ? '우리 머루 덩굴 몇 곳의 머루를' : '우리 머루를', '따', 'go'],
  crop: (t) => { const n = t.nm || '곡식'; return [t.many ? `우리 밭 몇 칸의 ${n}${josa(n, '을', '를')}` : `우리 밭의 ${n}${josa(n, '을', '를')}`, '거둬', 'go']; },
  bld: (t) => { const n = t.nm || '건물'; return [t.many ? `우리 ${n}${josa(n, '을', '를')} 몇 군데` : `우리 ${n}${josa(n, '을', '를')}`, '망가뜨려', 'put']; },
};
function traceLine(ev, polite) {
  const t = traceParts(ev), f = TRACE_SAY[t.k];
  const ds = t.dirs, where = ds.length ? `${ds.length === 1 ? ds[0] : ds.slice(0, -1).join(', ') + josa(ds[ds.length - 2], '과', '와') + ' ' + ds[ds.length - 1]}에서 ` : '';
  if (!f) return `누군가 ${where}우리 마을 것을 가져${polite ? '갔습니다.' : '갔네.'}`;   // 모르는 종류 — 그래도 한 줄(빈 줄이 나가지 않는다)
  const [obj, verb, aux] = f(t);
  const tail = aux === 'put' ? (polite ? '놓았습니다.' : '놓았네.') : (polite ? '갔습니다.' : '갔네.');
  return `누군가 ${where}${obj} ${verb} ${tail}`;
}
const LINES = {
  STOCK_SHORTAGE: (ev) => { const n = koRes(ev.item); return `요즘 ${n}${josa(n, '이', '가')} 달리는군.`; },
  STOCK_GLUT: (ev) => { const n = koRes(ev.item); return `${n}${josa(n, '은', '는')} 곳간에 쌓여 썩을 지경일세.`; },
  PRICE_SPIKE: (ev) => `${koRes(ev.item)} 값이 부쩍 올랐네.`,
  PRICE_DROP: (ev) => `${koRes(ev.item)} 값이 영 시원찮네.`,
  CARAVAN_LATE: (ev) => `행상이 여태 안 오는군. 고갯길에 무슨 일이 있나.`,
  SEASON_CHANGE: (ev) => {
    const s = ev.meta && ev.meta.season;
    // ★[T779 2026-10-18] 가을의 **올겨울 목표 공표**(T20 — `meta.winter` 를 읽어 "올겨울 … 모아 두려 하네")는 걷었다.
    //   새 사건엔 그 칸이 없고, 이미 쓰인 옛 가을 사건(`village_events` 90일 창)에 남은 칸도 안 읽는다 —
    //   없어진 프로젝트를 다시 공표하지 않는다. 옛 가을 사건은 아래 가을 한 줄로 읽힌다(판정 `WINTER_*` 줄은 그대로 — 연표는 영구).
    return s === 'spring' ? '봄일세. 밭에 나갈 때일세.'
      : s === 'summer' ? '여름이군. 물가를 조심하게.'
        : s === 'autumn' ? '가을일세. 거둘 것이 많네.'
          : '겨울이 왔네. 땔감은 넉넉한가.';
  },
  // ── ★[T50 2026-09-02] 세계의 "일" ──────────────────────────────────────────
  //   ⚠수치를 읊지 않는다(§3.2 대시보드 톤 금지). "비옥도 0.7배"가 아니라 "소출이 시원찮다"다.
  HARVEST_BOON: () => '올해는 땅이 넉넉하이. 거둘 것이 많네.',
  HARVEST_BLIGHT: () => '올해는 소출이 영 시원찮네. 겨울이 걱정일세.',
  // 종류는 **econ 이 붙인 이름**(`_weather.name`)에서 온다 — 여기서 날씨를 다시 정의하지 않는다.
  //   ⚠econ 이 새 날씨를 더하면 아래 폴백이 받는다(빈 문장이 나가지 않는다). 계약 검사는 test-events ㉜.
  WEATHER: (ev) => {
    const k = String(ev.item || '');
    if (k.indexOf('가뭄') >= 0) return '비가 통 안 오는군. 밭이 마르네.';
    if (k.indexOf('폭풍') >= 0) return '바람이 사납네. 지붕을 단단히 매게.';
    if (k.indexOf('풍요') >= 0) return '요즘은 들에 나가면 손이 바쁘이.';
    if (k.indexOf('안개') >= 0) return '안개가 짙네. 사냥 나가긴 어렵겠군.';
    return '날씨가 심상찮네.';
  },
  POP_COLLAPSE: () => '사람이 자꾸 줄어드네. 이러다 마을이 비겠네.',
  CARAVAN_RAIDED: () => '행상이 길에서 털렸다는군. 한동안 길이 사납겠네.',
  TRADER_KILLED: () => '고갯길에서 행상이 변을 당했네. 끝내 돌아오지 못했다네.',
  BUILT: (ev) => ((ev.item === 'granary') ? '곳간을 한 채 더 올렸네.' : '새 움집이 하나 섰네.'),
  FIRST_GOODS: (ev) => { const n = koRes(ev.item); return `${n}${josa(n, '이', '가')} 이 마을에 처음 들어왔네.`; },
  // ── ★[T20 2026-09-02] 겨울나기 판정 ─────────────────────────────────────────
  //   ⚠`vid·day·type·item·mag` 만으로 만든다(㉝ 계약) — 기여자 이름·수량은 `meta` 라 여기 못 쓴다.
  WINTER_KEPT: (ev) => { const n = koRes(ev.item); return `올겨울은 넉넉하이. ${n} 곳간이 든든하네 — 자네들 덕일세.`; },
  WINTER_SHORT: (ev) => { const n = koRes(ev.item); return `올겨울 ${n}${josa(n, '은', '는')} 좀 궁하겠네. 그래도 손을 보탠 이가 있었네.`; },
  // ── ★[T119 2026-09-05] 구조 ────────────────────────────────────────────────
  //   ⚠㉝ 계약 — `vid·day·type·item·mag` 다섯 필드로만 만든다. 그래서 **이름은 `item` 한 칸**이다:
  //     `'village'` 면 마을이 옮긴 것이고, 그 밖이면 그 글자가 **일으킨 사람의 이름**이다.
  //     쓰러진 사람의 이름은 안 싣는다 — 칸이 하나뿐이고, 연표에 남을 이름은 **한 이를 살린 이**다.
  // ── ★[T572 2026-10-03] 사람 줄어듦의 끝 ─────────────────────────────────────
  //   ⚠㉝ 계약 — 다섯 필드로만. 남은 수·최고치는 `meta` 라 못 쓴다(그래서 수를 안 읊는다 — §3.2 톤과도 같다).
  DISSOLVED: () => '굶주림 끝에 남은 이들이 마을을 버리고 도적이 되었다네.',
  EMPTIED: () => '마을에 사람이 하나도 안 남았다네. 빈 움집만 서 있네.',
  // ── ★[T590 2026-10-03] 굶어 죽음 — 다섯 필드로만(㉝) · 누가 몇이 아니라 일이 났다는 것(그 철 첫 몸)
  STARVED: () => '끝내 굶어 죽은 이가 나왔다네.',
  SLAIN: (ev) => (ev.item === 'wild' && ev.meta && ev.meta.b ? `${ev.meta.n || '마을 사람'}${josa(ev.meta.n || '마을 사람', '이', '가')} ${ev.meta.b}에게 당했네.` : (ev.item === 'wild' ? '짐승에게 물려 죽은 이가 나왔다네.' : '쓰러져 끝내 일어나지 못한 이가 나왔다네.')),   // ★[T1432] · ★[T1461] 켬 = "○○가 범에게 당했네"
  RESCUED: (ev) => {
    const who = String(ev.item || '');
    if (!who || who === 'village') return '쓰러진 이를 마을 사람들이 쉼터로 옮겼다네.';
    return `${who}${josa(who, '이', '가')} 쓰러진 이를 일으켰다는군.`;
  },
  TRACE: (ev) => traceLine(ev, false),
  WAR: (ev) => warLine(ev, false),   // ★[T2204] 제 마을 싸움 — 촌장 하게체   // ★[T1535] 흔적 — 촌장 하게체("…베어 갔네")
};
// ★[T2204] 제 마을 싸움 한 줄 — 마을이 센 수만(승산 · 내부 수 없음). polite = 하십시오체(마을 소식) · 아니면 하게체(촌장 말)
// ★[T2204] 마을 이름 + 와/과 — 이름이 숫자로 끝난다(농촌19 · 광산6) · 숫자는 읽는 소리로(영 일 이 삼 사 오 육 칠 팔 구)
function warWa(word) { const w = String(word || ''); const ch = w.slice(-1); if (/[0-9]/.test(ch)) return w + ('0136 78'.indexOf(ch) >= 0 && ch !== ' ' ? '과' : '와'); return w + josa(w, '과', '와'); }
// ★[T2204] 마을 이름 + 로/으로 — ㄹ 받침 · 받침 없음 = 로 · 그 밖 받침 = 으로(숫자는 읽는 소리 — 1 일 · 7 칠 · 8 팔 = ㄹ)
function warRo(word) { const w = String(word || ''); const ch = w.slice(-1); if (/[0-9]/.test(ch)) return w + ('036'.indexOf(ch) >= 0 ? '으로' : '로'); const c = ch.charCodeAt(0); if (!(c >= 0xac00 && c <= 0xd7a3)) return w + '로'; const b = (c - 0xac00) % 28; return w + ((b === 0 || b === 8) ? '로' : '으로'); }
function warLine(ev, polite) {
  const m = ev.meta || {}, o = m.o || '이웃 마을', k = String(ev.item || ''), P = !!polite;
  const dead = (m.d > 0) ? (P ? ` 우리 쪽 ${m.d}명이 죽었습니다.` : ` 우리 쪽 ${m.d}명이 죽었네.`) : '';
  switch (k) {
    case 'decl': return P ? `우리 마을이 ${o}에 싸움을 걸었습니다. 마을 사람 ${m.n | 0}명이 나섰습니다.` : `우리가 ${o}에 싸움을 걸었네. ${m.n | 0}명이 나섰지.`;
    case 'come': return P ? `${o} 사람 ${m.n | 0}명이 마을 앞까지 쳐들어왔습니다.` : `${o} 사람 ${m.n | 0}명이 마을 앞까지 쳐들어왔네.`;
    case 'winA': return (P ? `${warWa(o)} 싸워 이겼습니다.` : `${warWa(o)} 싸워 이겼네.`) + dead + ((m.f > 0) ? (P ? ` 먹을거리 ${m.f}몫을 실어 왔습니다.` : ` 먹을거리 ${m.f}몫을 실어 왔지.`) : '');
    case 'loseD': return (P ? `${o} 사람들에게 졌습니다.` : `${o} 사람들에게 졌네.`) + dead + ((m.c > 0) ? (P ? ` ${m.c}명이 끌려갔습니다.` : ` ${m.c}명이 끌려갔어.`) : '') + ((m.f > 0) ? (P ? ` 곳간 먹을거리 ${m.f}몫을 빼앗겼습니다.` : ` 곳간 먹을거리 ${m.f}몫을 빼앗겼네.`) : '');
    case 'loseA': return (P ? `${o}에 쳐들어갔다가 졌습니다.` : `${o}에 쳐들어갔다가 졌네.`) + dead;
    case 'winD': return (P ? `${o} 사람들을 막아 냈습니다.` : `${o} 사람들을 막아 냈네.`) + dead;
    case 'pullA': return P ? `${o} 앞까지 갔다가 싸우지 않고 물러났습니다.` : `${o} 앞까지 갔다가 싸우지 않고 물러났네.`;
    case 'pullD': return P ? `${o} 사람들이 싸우지 않고 물러갔습니다.` : `${o} 사람들이 싸우지 않고 물러갔네.`;
    case 'tribA': return P ? `${o}에 조공을 바치게 되었습니다.` : `${o}에 조공을 바치게 되었네.`;
    case 'tribP': return P ? `${o}에 조공을 보냈습니다.` : `${o}에 조공을 보냈네.`;
    case 'tribR': return P ? `${o}에서 조공이 왔습니다.` : `${o}에서 조공이 왔네.`;
    default: return P ? `${warWa(o)} 싸움이 있었습니다.` : `${warWa(o)} 싸움이 있었네.`;   // 모르는 갈래(옛 줄 · 앞으로 더할 갈래) — 빈 줄 대신 한 줄(test-village-view 끝맺음)
  }
}
function briefLine(ev) {
  const f = LINES[ev.type];
  return f ? f(ev) : '';
}
// ★[T1103 2026-11-03 · PM 카드 ③] 마을 화면 "마을 소식" · "끝낸 일" 한 줄 — 같은 사건을 **하십시오체**로(촌장 말 `LINES` 는 하게체 그대로).
//   T1069 회부 3("소식 칸이 촌장 말 함수를 쓰면 시안과 말투가 다르다") — 화면 칸은 이 표를 읽는다(`server/village-view.js`). 게시판 · 브리핑 · 연대기는 `briefLine` 그대로(동작 무변).
//   ⚠`LINES` 와 같은 계약 — 다섯 필드(+ 철 바뀜의 `meta.season` · `LINES` 와 같은 칸)로만 · 수치를 읊지 않는다. 종류는 `LINES` 와 같은 집합이다(`test-village-view` ⑦ 이 맞춰 본다).
const NEWS_LINES = {
  STOCK_SHORTAGE: (ev) => { const n = koRes(ev.item); return `${n}${josa(n, '이', '가')} 모자랍니다.`; },
  STOCK_GLUT: (ev) => { const n = koRes(ev.item); return `${n}${josa(n, '은', '는')} 곳간에 남아돕니다.`; },
  PRICE_SPIKE: (ev) => `${koRes(ev.item)} 값이 올랐습니다.`,
  PRICE_DROP: (ev) => `${koRes(ev.item)} 값이 내렸습니다.`,
  CARAVAN_LATE: () => '행상이 아직 오지 않았습니다.',
  SEASON_CHANGE: (ev) => {
    const s = ev.meta && ev.meta.season;
    return s === 'spring' ? '봄이 왔습니다.' : s === 'summer' ? '여름이 왔습니다.' : s === 'autumn' ? '가을이 왔습니다.' : '겨울이 왔습니다.';
  },
  HARVEST_BOON: () => '올해는 거둘 것이 많습니다.',
  HARVEST_BLIGHT: () => '올해는 소출이 적습니다.',
  WEATHER: (ev) => {
    const k = String(ev.item || '');
    if (k.indexOf('가뭄') >= 0) return '비가 오지 않아 밭이 마릅니다.';
    if (k.indexOf('폭풍') >= 0) return '바람이 거셉니다.';
    if (k.indexOf('풍요') >= 0) return '들에 거둘 것이 많습니다.';
    if (k.indexOf('안개') >= 0) return '안개가 짙어 사냥이 어렵습니다.';
    return '날씨가 심상치 않습니다.';
  },
  POP_COLLAPSE: () => '사람이 자꾸 줄고 있습니다.',
  CARAVAN_RAIDED: () => '행상이 길에서 털렸습니다.',
  TRADER_KILLED: () => '고갯길에서 행상이 목숨을 잃었습니다.',
  BUILT: (ev) => ((ev.item === 'granary') ? '곳간 한 채가 올라갔습니다.' : '움집 한 채가 올라갔습니다.'),
  FIRST_GOODS: (ev) => { const n = koRes(ev.item); return `${n}${josa(n, '이', '가')} 이 마을에 처음 들어왔습니다.`; },
  WINTER_KEPT: (ev) => { const n = koRes(ev.item); return `올겨울 ${n}${josa(n, '은', '는')} 넉넉했습니다.`; },
  WINTER_SHORT: (ev) => { const n = koRes(ev.item); return `올겨울 ${n}${josa(n, '은', '는')} 넉넉하지 않았습니다.`; },
  DISSOLVED: () => '굶주림 끝에 남은 사람들이 마을을 버리고 도적이 되었습니다.',
  EMPTIED: () => '마을에 사람이 하나도 남지 않았습니다.',
  STARVED: () => '굶어 죽은 사람이 나왔습니다.',
  SLAIN: (ev) => (ev.item === 'wild' && ev.meta && ev.meta.b ? `${ev.meta.n || '마을 사람'}${josa(ev.meta.n || '마을 사람', '이', '가')} ${ev.meta.b}에게 당했습니다.` : (ev.item === 'wild' ? '짐승에게 물려 죽은 사람이 나왔습니다.' : '쓰러져 끝내 일어나지 못한 사람이 나왔습니다.')),   // ★[T1432] · ★[T1461]
  RESCUED: (ev) => {
    const who = String(ev.item || '');
    if (!who || who === 'village') return '쓰러진 사람을 마을 사람들이 쉼터로 옮겼습니다.';
    return `${who}${josa(who, '이', '가')} 쓰러진 사람을 일으켰습니다.`;
  },
  TRACE: (ev) => traceLine(ev, true),
  WAR: (ev) => warLine(ev, true),   // ★[T2204] 제 마을 싸움 — 하십시오체   // ★[T1535] 흔적 — 하십시오체(플레이어 마을 촌장 · 구성원 알림도 이 줄)
};
function newsLine(ev) {
  const f = ev && NEWS_LINES[ev.type];
  return f ? f(ev) : '';
}
// 게시판 한 줄 — "무엇을 얼마 가져오면 무엇으로 갚는다"
function boardLine(req) {
  const remain = (req.remain != null ? req.remain : (req.qty - req.filled));
  if (T1341_OWN_HOUSE) return `${koRes(req.item)} ${remain}개를 구해다 주면 고맙겠습니다.`;   // ★[T1341] 켬 — 갚는 말 0(머리 손잡이 주석)
  return `${koRes(req.item)} ${remain}개를 가져오면 ${koRes(req.rewItem)} ${req.rewQty}개로 갚습니다.${req.grace ? ' 마을은 이제 거뒀지만 오늘 자정까지는 받아 줍니다.' : ''}`;   // ★[T2506] `grace` 는 켬에서만 선다
}

// ── 납품 정산 ─────────────────────────────────────────────────────────────────
// ★한 구현만 둔다. 서버(zone.js→villages.js)도 하네스도 **이 함수**를 부른다 —
//   두 군데 적으면 그게 사본이고, 이 프로젝트는 그걸로 여러 번 데였다.
//   실물 이동은 스스로 하지 않고 **정본 함수를 주입받아** 부른다:
//     deposit = villages.playerVillageDeposit(vil, inventory, want)  ← 플레이어 아이템→econ 재화 대응·곳간 가산의 정본
//   순서가 계약이다: ①몫 확정(원자적) → ②실물 이동 → ③실패면 몫 되돌림 → ④보상 지급.
// ★[T59] 열량 정본 — 늦게 부른다(맞물림 금지).
let _Kc = null;
function _kcal() { if (_Kc === null) { try { _Kc = require('./kcal'); } catch (e) { _Kc = false; } } return _Kc || null; }
// ★★[T2276 2026-12-18 · 재민 판정 125 "먹는 만큼만" · 손잡이 `T2276_MEAT_KCAL_PRICE`(trade.js 와 같은 손잡이 하나 · 켬 기본) · `=0` = 아래 둘 무동작]
//   게시판 부탁 삯도 거래소와 같은 규칙 — **넘긴 사냥 고기의 열량 ÷ 곡식 1 단위(하루치 2,450 kcal)**. 장부 안 약속(`rewQty` · 거두기 `revalidate` · 다시 걸기)은 그대로 둔다
//   (마을 쪽 셈 — 플레이어 없는 세계의 게시 수 · 정본 무접촉). 플레이어가 보는 삯(`board`) · 잡아 두는 양(`trade.reservedRewards`) · 실제로 받는 삯(아래 납품 ③)만 이 값이다.
//   보이는 삯: 부탁 칸 품목이 다 사냥 고기(`meat_game` 칸)이고 삯이 열량 있는 물건일 때만 = 구하는 낱개 × 대표 품목 한 개의 열량 단위.
//   받는 삯: 실제로 낸 낱개 중 사냥 고기 몫은 그 열량 단위(× 칸 단위 배수 — 호스트 `a.t2276.per`) · 나머지 몫은 종전 비례(훈제 · 익힌 칸은 다른 것과 섞인다).
const T2276_REQ = () => { try { return require('./trade').T2276_ON === true; } catch (e) { return false; } };
function _t2276GI() { try { return require('./trade').t2276GameItems(); } catch (e) { return new Set(); } }
// ★★[T2416 2026-12-27 · PM 카드 · 손잡이 `T2416_PAY_UNIT` · ★켬 기본(T2420 · PM 12-27) · `=0` = 종전] **열량 없는 삯(돌 · 나무 · 가죽 …)도 곳간에 든 단위만큼만 준다.**
//   까닭: 부탁 삯 = 개수 × (부탁 값 ÷ 삯 값) × 1.2 의 "값"은 곳간 **한 단위**의 값(생선 1 단위 = 2,450 kcal)인데 "개수"는 가방 **낱개**다. 피라미 한 마리는 0.0071 단위라 가을 어촌1 이
//   단위 하나 값(돌 640개)을 피라미 한 마리에 냈다. 삯이 먹을 것이면 위 T2276 이 이미 열량으로 고친다 — 열량 없는 삯만 남은 같은 어긋남. 값 · 삯 품목 차례 · 약속(`rewQty`)은 0줄.
const T2416_ON = () => process.env.T2416_PAY_UNIT !== '0';
//   ★[T2469] 상한이 붙은 부탁(`req.cap`)은 아직 줄 수 있는 삯을 넘게 보이지 않는다. 일부 찬 줄은 이 값 × 남은 몫이 남은 삯이라 그 비로 되돌려 견준다.
function t2276RewView(req, D) { const w = _t2276Rew(req, D); return w != null && req.cap != null ? +Math.min(w, req.cap * (req.filled > 0 && req.qty > req.filled ? req.qty / (req.qty - req.filled) : 1)).toFixed(6) : w; }
function _t2276Rew(req, D) {
  if (!req || !D) return null;
  const GI = _t2276GI(); const its = D.items.get(req.item) || [];
  if (!GI.size || !its.length || !its.every((it) => GI.has(it))) return null;
  const K = _kcal(); const rewIt = D.toEcon.get(req.rewItem);
  if (!K || !rewIt) return null;
  const u1 = K.econUnitsOf(its[0], 1), kc = K.kcalOf(rewIt) > 0;
  if (!kc) return T2416_ON() && u1 > 0 && +req.rewQty > 0 ? +(+req.rewQty * u1).toFixed(6) : null;   // ★[T2416]
  return u1 > 0 ? +((+req.qty || 0) * u1).toFixed(6) : null;
}
// ★★[T2382] 삯이 가방 낱개 몇 개인가 · 1개가 되는 가장 적은 부탁 개수.
const T2382_ON = () => process.env.T2382_PAY_MIN1 !== '0';
const T2382_MAX_UP = 10;   // 배 — 올린 개수가 원래의 이 배를 넘으면 안 세운다(PM 12-25 · 약초 1 → 103개 같은 부탁은 없다)
const _t2382Got = (rewIt, u) => { const K = _kcal(); return Math.floor(((K && K.kcalOf(rewIt) > 0) ? K.itemsOf(rewIt, u).items : u) + 1e-6); };
const _t2382View = (req, D) => (T2276_REQ() ? t2276RewView(req, D) : null);
//   삯을 그 열량으로 치는 품목인가 — 규칙 품목(`GI`) · ★[T2386] 넣기 표 밖의 구운 물고기는 그 부탁의 대표 품목을 따른다(게시판이 보인 삯과 받는 삯이 같은 자).
//     ★[T2401] 닭고기도 넣기 표 밖이라 같은 꼴 — 안 넣으면 새 고기만 열량이 아니라 약속한 삯대로 받는다(사슴 · 곰과 다른 자). 문 앞 장부(`zone.js _t732DoorBegin`)도 이 이름을 봐서 나이 · 품목이 곳간까지 따라간다.
const t2401Bird = (it) => process.env.T2401_BIRD_PAY !== '0' && it === 'meat_chicken';
const _kcalPaid = (D, res, it, GI) => GI.has(it) || ((t2401Bird(it) || t2386Grilled(it)) && GI.has((D.items.get(res) || [])[0]));
//   열량 규칙(판정 131)이 걸리는 짝이면 (개수) → { u: 보이는 삯, n: 그 낱개 } · 아니면 null. 사냥 꼴이 있으면 그 꼴로만 채웠을 때도 본다(낱개는 적은 쪽).
function _t2382Pay(item, rewItem, D) {
  const u1 = _t2382View({ item, rewItem, qty: 1 }, D); if (u1 == null) return null;
  const K = _kcal(), rewIt = D.toEcon.get(rewItem), h = D.hunt && D.hunt.get(item), GI = h ? _t2276GI() : null, F = h ? Object.keys(h).filter((it) => _kcalPaid(D, item, it, GI)) : [];
  return (q) => { const u = q * u1; let n = _t2382Got(rewIt, u);
    for (const it of F) n = Math.min(n, _t2382Got(rewIt, K.econUnitsOf(it, Math.floor((q - 1) / h[it] + 1e-9) + 1)));   // 올림한 합이 부탁 개수가 되는 가장 적은 낱개(`_pickGive`)
    return { u, n }; };
}
function t2382Items(req, D) {   // 게시판에 보이는 삯이 가방 낱개 몇 개인가(정산 ③ 과 같은 환산)
  const rewIt = D.toEcon.get(req.rewItem); if (!rewIt) return 0;
  if (req.cap != null && !(_t2382Got(rewIt, req.cap) >= 1)) return 0;   // ★[T2469]
  const f = _t2382Pay(req.item, req.rewItem, D);
  const w = f || !T2416_ON() ? null : _t2382View(req, D);   // ★[T2416]
  return f ? (req.cap != null ? Math.min(f(req.qty).n, _t2382Got(rewIt, req.cap)) : f(req.qty).n) : _t2382Got(rewIt, w != null ? w : +req.rewQty || 0);
}
// ★★[T2469 2026-12-30 · 재민 판정 141 「농사꾼 열흘치까지」 · 손잡이 `T2469_PAY_CAP` 켬 기본 · `=0` = 종전] **부탁 하나가 주는 삯의 위 끝 = 곡식으로 친 값 열흘치(26) · 가볍게 걷는 짐 한도(25 kg) 가운데 작은 쪽.**
//   까닭: 나무 10개에 곡식 1,524개(1,067 kg)를 주는 마을이 있었다. 튀는 삯만 자르고 삯감 차례 · 개수 · 마을 값은 안 만진다. 서 있던 부탁(칸 없는 줄)은 약속대로다.
//   곡식으로 친 값: 먹을 것 = 열량(판정 131) · 그 밖 = 그 마을 오늘 값의 비. 짐 한도는 `carry.js CFG.CAP_KG`(지게 앞 맨몸), 무게는 `weights.js` 가 정본이다.
//   개수대로 갚는 부탁은 약속(`rewQty`)을 바로 줄인다. 낸 낱개의 열량 · 단위대로 갚는 부탁(물고기 · 사냥 고기)은 큰 것을 내면 보인 삯보다 더 받으므로, 아직 줄 수 있는 양을 `cap` 으로 들고 다니며 준 만큼 줄인다(DB `rew_cap`).
const T2469_ON = () => process.env.T2469_PAY_CAP !== '0';
function t2469Max(rewItem, pRew, pFood, D, C) {   // 삯 품목 단위로 얼마까지(가방 낱개에 맞춰 내림)
  const it = D.toEcon.get(rewItem), K = _kcal(); if (!it) return Infinity;
  let kg = 0, W = 0; try { kg = +require('./carry').CFG.CAP_KG; W = +require('./weights').kgOfOrDefault(it); } catch (e) {}
  const one = _t2389One(it), val = C.FARMER_DAY * C.PAY_CAP_DAYS, eat = !!(K && K.kcalOf(it) > 0);
  const nV = eat ? val / one : (pRew > 0 && pFood > 0 ? val * pFood / pRew : Infinity), nW = kg > 0 && W > 0 ? kg / W : Infinity;
  const n = Math.min(nV, nW); return Number.isFinite(n) ? Math.floor(n + 1e-6) * one : Infinity;
}
function t2469Cap(x, pRew, pFood, D, C) {
  if (!T2469_ON()) return x;
  const m = t2469Max(x.rewItem, pRew, pFood, D, C);
  if (!Number.isFinite(m)) return x;
  if (_t2382View(x, D) != null) x.cap = +m.toFixed(6); else if (x.rewQty > m) x.rewQty = +m.toFixed(6);
  return x;
}
function t2382Climb(q0, itemsAt) {   // itemsAt(q) ≥ 1 인 가장 작은 q ≥ q0(개수에 줄지 않는 함수) — 두 배씩 올라가 반씩 좁힌다
  let hi = Math.max(1, q0), lo = hi - 1;
  while (!(itemsAt(hi) >= 1)) { lo = hi; hi *= 2; if (hi > 1e6) return Infinity; }
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (itemsAt(m) >= 1) hi = m; else lo = m; }
  return hi;
}
function t2382Min(item, rewItem, D) {   // 열량 규칙이 걸리는 짝만 — 아니면 null
  const f = _t2382Pay(item, rewItem, D);
  return f ? t2382Climb(1, (q) => f(q).n) : null;
}
//   올려 세운 부탁(아직 아무도 안 냄)은 나눠 내면 삯이 0개가 된다 — 고기 셋을 하나씩 내면 0 · 0 · 0. 그래서 삯 1개가 안 되는 몫은 받지 않고 모아 오게 한다. 걸린 줄 하나로 가린다(저장 칸 0).
const _t2382Up = (req, D) => T2382_ON() && req.qty > 1 && t2382Min(req.item, req.rewItem, D) === req.qty;
//   ★[T2389 · PM 12-25] 끝수를 부탁이 기억하면(켬 기본) 나눠 내도 삯이 쌓이니 막지 않는다 — 이 문은 되돌림 `T2389_PAY_SUM=0` 에서만 선다.
const t2382Whole = (req, D) => !T2389_ON() && !(req.filled > 0) && _t2382Up(req, D);
function t2382Short(req, D, inventory, o = {}) {   // 이 가방으로는 부탁을 다 못 채우고 삯도 0개인가
  if (!t2382Whole(req, D)) return false;
  const h = D.hunt && D.hunt.get(req.item), U = typeof o.unitsOf === 'function' ? o.unitsOf : _kcal().econUnitsOf, P = typeof o.per === 'function' ? o.per : () => 1;
  const p = _pickGive(o.items || requestItems(D, req.item), inventory, (it) => (h && h[it]) || 1, o.want != null ? o.want : Infinity, req.qty);
  if (!(p.n > 0) || p.credit >= req.qty) return false;
  let u = 0; for (const it of Object.keys(p.give)) u += (Number(U(it, p.give[it])) || 0) * (Number(P(it)) || 1);
  return _t2382Got(D.toEcon.get(req.rewItem), u) < 1;
}
function deliverToVillage(a) {
  const { ledger, vil, vid, inventory, item, deposit } = a;
  const v = vil && vil.econ;
  if (!v) return { ok: false, err: '마을을 찾지 못했습니다.' };
  const D = ledger.deliverable;
  const _hunt = (D.hunt && D.hunt.get(item)) || null, per = (it) => (_hunt && _hunt[it]) || 1;   // ★[T2378] 사냥 꼴의 몫
  //   ★[T2378] 상한 사냥 고기는 안 받는다 — 가장 오래된 것이 0 단위면 그 품목을 뺀다(거래소 · 게시판의 상한 것 거절과 같은 판정).
  const _bad = (it) => !!(_hunt && _hunt[it] && Math.floor(Number(inventory[it]) || 0) > 0 && typeof a.unitsOf === 'function' && !(Number(a.unitsOf(it, 1)) > 0));
  //   ★★[T2402 2026-12-26 · PM 카드] 그 밖의 부탁도 낼 **품목마다** 묻는다 — `a.spoiled(품목)` = 거래소 · 기부 문의 그 판정(`zone.js _spoiledGuardItems` · 까닭 글 또는 null). 종전엔 문이 재화 이름(`meat` · `fruit` · `fish`)을 물어
  //     다 상한 날고기 · 베리 · 낚은 물고기가 삯을 다 받고, 0 단위라 개수대로 새것이 되어 곳간에 들었다. 상한 품목만 빼고 성한 다른 품목은 받는다.
  const allItems = requestItems(D, item), whyBad = {};
  if (typeof a.spoiled === 'function') for (const it of allItems) if (Math.floor(Number(inventory[it]) || 0) > 0) { const w = a.spoiled(it); if (w) whyBad[it] = w; }
  const badItems = Object.keys(whyBad), badWhy = badItems.length ? whyBad[badItems[0]] : null;
  const playerItems = allItems.filter((it) => !whyBad[it] && !_bad(it));   // ★[T2364] 광석 부탁은 가려낸 꼴도
  if (!playerItems.length) return { ok: false, err: badWhy || '곳간이 받는 물건이 아니다' };

  // 이 의뢰에 낼 수 있는 내 물건을 센다(여러 아이템이 한 재화로 갈 수 있다 — 익힌 음식 등)
  //   ★★[T2404 2026-12-26 · PM 카드] 앞 묶음은 성한데 뒤 묶음이 상한 짐은 **성한 것까지만** 센다 — `a.sound(품목)` = 오래된 것부터 상한 묶음 앞까지 몇 개인가(`zone.js _soundHead` · 없으면 가방 그대로).
  //     종전엔 성한 다섯 · 상한 다섯에 열 개 삯을 다 주고 곳간에는 다섯 몫만 들었다. 나가는 차례가 오래된 것부터라 성한 것만 정확히 나가고 상한 것은 가방에 남는다 — 한 번에 내든 나눠 내든 같은 자리에서 멈춘다.
  let have = 0, own = 0;
  const bag = typeof a.sound === 'function' ? Object.assign({}, inventory) : inventory, cut = [];
  for (const it of playerItems) {
    const q = Math.floor(Number(inventory[it]) || 0);
    if (bag !== inventory && q > 0) { const s = a.sound(it); if (s < q) { bag[it] = s; cut.push(it); } }
    own += q; have += Math.floor(Number(bag[it]) || 0);
  }
  const ask = (a.want != null) ? Math.floor(Number(a.want) || 0) : own, want = ask <= own ? Math.min(ask, have) : ask;
  if (badWhy && (!(want > 0) || want > have)) return { ok: false, err: badWhy };   // ★[T2402] 까닭은 상한 것 — 화면 이름과 개수로
  if (!(want > 0)) return { ok: false, err: playerItems.length < allItems.length || cut.length ? `가방에 상한 ${item === 'cooked_food' ? '음식이' : '고기가'} 있습니다. 마을은 상한 것을 받지 않습니다. 먼저 버리십시오.` : '낼 물건이 없습니다.' };
  if (want > have) return { ok: false, err: '그만큼 갖고 있지 않습니다.' };

  //   ★[T2382] 올려 세운 부탁 — 삯이 안 나오는 몫은 받지 않는다(가방 그대로)
  const row0 = typeof ledger.board === 'function' ? ledger.board(vid).find((r) => r.item === item) : null, row = T2382_ON() && !T1341_OWN_HOUSE ? row0 : null, up = !!row && _t2382Up(row, D);
  if (up && t2382Short(row, D, bag, { items: playerItems, want, unitsOf: a.unitsOf, per: a.t2276 && a.t2276.per }))
    return { ok: false, err: `${koRes(item)} ${row.qty}개를 모아 한 번에 내야 삯이 나옵니다. 더 모아 오십시오.` };

  // ① 몫 확정 — 여기서 초과분이 거절된다(동시 납품 경쟁의 유일한 관문)
  const sum = !!_hunt && process.env.T2386_COOKED_PAY !== '0', slack = sum ? _slackOf(row0) : 0;   // ★[T2386 덧] 몫 합은 부탁에 쌓인다(되돌림이면 종전처럼 납품마다 올림)
  const offer = _pickGive(playerItems, bag, per, want, Infinity, slack);
  let c = ledger.claim(vid, item, offer.credit, sum);
  if (!c.ok) return c;
  const pick = c.take < offer.credit ? _pickGive(playerItems, bag, per, want, c.take, slack) : offer;   // 남은 몫을 넘으면 그 몫만큼만
  //   ★[T2276] 켬 + 호스트가 넘기면 — 삯을 낸 낱개의 열량으로(아래 ② 고르기와 같은 차례로 미리 골라 잰다 · 끔 = 이 덩이 무동작)
  const t89 = T2389_ON() && c.u != null && !T1341_OWN_HOUSE;   // ★[T2389]
  if (t89) c = Object.assign({}, c, { rew: c.u });
  if (a.t2276 && T2276_REQ() && (c.rew > 0 || up || t89) && !T1341_OWN_HOUSE) {   // ★[T2382] 올려 세운 부탁에 큰 물고기 하나 — 장부 몫 반올림이 0 이어도 열량만큼 준다
    const K = _kcal(), GI = _t2276GI(), rewIt = D.toEcon.get(c.rewItem);
    const kc = !!(K && rewIt && K.kcalOf(rewIt) > 0), rate = kc ? 1 : c.req.rewQty / c.req.qty;   // ★[T2416] 열량 없는 삯 — 약속은 한 단위 값
    if (K && GI.size && rewIt && (kc || T2416_ON())) {
      let gU = 0, nG = 0;
      for (const it of Object.keys(pick.give)) { const q = pick.give[it];
        if (_kcalPaid(D, item, it, GI)) { const u = (typeof a.unitsOf === 'function') ? (Number(a.unitsOf(it, q)) || 0) : K.econUnitsOf(it, q); const pr = (typeof a.t2276.per === 'function') ? (Number(a.t2276.per(it)) || 1) : 1; gU += u * pr; nG += q * per(it); } }
      if (nG > 0) c = Object.assign({}, c, { rew: +(gU * rate + c.rew * ((pick.acc - nG) / pick.acc)).toFixed(6), rew0: c.rew });
    }
  }

  // ①b ★**갚을 수 있는지 먼저 본다.** 물건을 받아 놓고 못 갚으면 그게 사기다.
  //   (게시 시점엔 갚을 수 있었어도 그 사이 마을 재고가 줄 수 있다 — 하루 경계 재검증과 이 줄이 짝이다.)
  //   ★[T1341] 켬 — 갚음이 없으니 갚을 수 있나도 안 본다(머리 손잡이 주석 · 끔 = 이 줄 그대로).
  const _rewRes = c.rewItem, _rewItem0 = D.toEcon.get(_rewRes);
  //   ★[T2389] 끝수까지 더해 이번에 줄 낱개를 정한다 — 갚을 수 있나도 그 양으로 본다. 낱개가 안 차면 줄 것이 없으니 그냥 받는다.
  //   ★[T2469] 상한이 붙은 부탁은 끝수까지 더해도 아직 줄 수 있는 양을 안 넘는다(나눠 내도 합이 같다).
  const cap = c.req && c.req.cap != null ? Math.max(0, c.req.cap) : Infinity;
  if (c.rew > cap) c = Object.assign({}, c, { rew: cap });
  const pay = t89 && _rewItem0 ? _t2389Pay(_rewItem0, Math.min(cap, c.rew + ((c.req && c.req.due) || 0))) : null;
  if (pay) c.rew = pay.paid;
  if (c.rew > 0 && !T1341_OWN_HOUSE) {
    const have = Math.floor(+((v.storage || {})[_rewRes] || 0));
    if (!_rewItem0 || have < c.rew) {
      ledger.unclaim(vid, item, c.take);
      ledger.stats.reqRefused++;
      return { ok: false, err: '마을이 지금 갚을 것이 없습니다. 촌장이 면목없어 합니다.' };
    }
  }
  // ② 실물 이동 — 정본 함수. 위에서 고른 것(`pick`)을 낸다.
  const give = pick.give;
  // ★[무게 배치 2026-08-27] 개체 무게 환산을 **게시판 납품에도** 그대로 태운다 —
  //   같은 물고기가 거래소에선 2.2단위, 게시판에선 1단위면 그게 보이지 않는 손이다.
  //   ★[T2364] 가려낸 꼴은 그 광석으로 곳간에 든다(마을 광부가 넣는 것과 같은 칸 · 새 물건 이름 0).
  const _srt = D.sorted && D.sorted.get(item);
  //   ★[T2378] 사냥 꼴도 같은 길 — 그 부탁의 칸(가죽 · 고기)으로 든다.
  let asRes = null;
  for (const it of Object.keys(give)) if (it === _srt || (_hunt && _hunt[it])) (asRes || (asRes = {}))[it] = item;
  const dep = asRes ? deposit(vil, inventory, give, a.unitsOf, asRes) : deposit(vil, inventory, give, a.unitsOf);
  if (!dep || !dep.ok) { ledger.unclaim(vid, item, c.take); return { ok: false, err: (dep && dep.err) || '곳간이 받지 않았습니다.' }; }
  if (sum && c.req) _accSet(c.req, c.req.filled - c.take - slack + pick.acc);   // 받은 뒤에만 쌓는다
  if (pay && c.req) _dueSet(c.req, pay.due);
  if (!c.done && ask > pick.n) for (const it of cut) if ((give[it] || 0) === bag[it]) badItems.push(it);   // ★[T2404] 상한 것이라 남긴 품목 — 글이 말한다

  // ③ 보상 — 마을 잉여를 실제로 덜어 준다(물물. `_cash` 는 쓰지 않는다 — 재민 세금 캐논).
  //   ★**전액 아니면 0**. 위 ①b 가 이미 보장하므로 여기서 깎이는 일은 없다.
  //   ★[T1341] 켬 — 갚음 0: 곳간에서 덜지 않고 짐에 안 넣는다(마을이 그냥 받는다). 돌려주는 칸도 비운다(받은 것 없음).
  if (T1341_OWN_HOUSE) {
    return { ok: true, take: c.take, refused: want - pick.n, taken: dep.taken, moved: dep.moved, ...(asRes ? { asRes } : {}), ...(badItems.length ? { spoiled: badItems } : {}),
      rew: 0, rewRes: null, rewItem: null, done: c.done, req: c.req, noRepay: true };
  }
  const rewRes = _rewRes, rewPlayerItem = _rewItem0;
  let rewPaid = 0, rewN = 0;   // ★[T2185] rewN = 가방에 실제로 든 낱개 수(알림 글이 읽는다 · 값 무변)
  if (rewPlayerItem && c.rew > 0) {
    // ★★★[T59 2026-09-03] **보상도 납품과 같은 짝으로 푼다.**
    //   종전엔 납품만 `unitsOf`(무게)로 환산하고 보상은 **1단위 = 1개**였다 — 다리가 한쪽만 있었다.
    //   식량 1단위는 **NPC 하루치**(2,450 kcal)다 ⇒ 낱개 수는 `Kcal.itemsOf` 가 정한다.
    //   ⚠남는 몫은 **곳간에 둔다**(버리지 않는다 — 인출과 같은 규약).
    const _K = _kcal();
    const conv = (_K && _K.kcalOf(rewPlayerItem) > 0) ? _K.itemsOf(rewPlayerItem, c.rew) : { items: c.rew, leftUnits: 0 };
    const give = pay ? pay.n : Math.floor(conv.items);
    rewPaid = +(c.rew - (pay ? 0 : conv.leftUnits || 0)).toFixed(4);
    if (give > 0) {
      v.storage[rewRes] = +(((v.storage[rewRes] || 0) - rewPaid)).toFixed(3);
      inventory[rewPlayerItem] = (inventory[rewPlayerItem] || 0) + give; rewN = give;
    } else { rewPaid = 0; }
  }
  if (cap < Infinity) c.req.cap = +Math.max(0, cap - rewPaid).toFixed(6);
  return { ok: true, take: c.take, refused: want - pick.n, taken: dep.taken, moved: dep.moved, ...(asRes ? { asRes } : {}), ...(badItems.length ? { spoiled: badItems } : {}),
    rew: rewPaid, rewN, rewRes, rewItem: rewPlayerItem, done: c.done, req: c.req, ...(pay && c.req && c.req.due > 0 ? { dueN: c.req.due / _t2389One(rewPlayerItem) } : {}) };   // ★[T2389] `dueN` = 쌓인 끝수(낱개)
}

module.exports = { createLedger, CFG, TYPES, DEED_TYPES, DEED_FOREIGN, warWa, warRo, warLine, briefLine, boardLine, newsLine, traceItem, traceParts,   // ★[T1535] 흔적 줄의 칸
  LINE_TYPES: Object.keys(LINES), NEWS_LINE_TYPES: Object.keys(NEWS_LINES), koRes, josa, seasonOf, KO_SEASON,
  blurMag,   // ★[T127] 뭉갬 정본 — 하네스·계측기가 **이 함수**를 부른다(사본 금지)
  yearDaysOf, seasonStartOf, calendarOf, yearOf, yearSpanOf, springYearOf,
  buildDeliverable, requestItems, t2386Grilled, t2401Bird, t2386Slack: _slackOf, deliverToVillage, pricesOf, pricesFresh, t2486Hold, _t2486PxStat, pricesFreshOf, T1161_TWO_PRICES, payableQty,
  T2469_ON, t2469Max, T2389_ON, t2389Left, T2382_ON, t2382Items, t2382Min, t2382Whole, t2382Short,
  T2506_GRACE,
  t2441Use,   // ★[T2441] 바로잡은 하루 쓰임(읽기만 · 하네스 · 마을 창이 같은 함수를 부른다)
  T1341_OWN_HOUSE };   // ★[T1341] 의뢰 갚음 0 손잡이(끔 기본) — 온보딩 · 게시판 · 존이 같은 값을 읽는다(사본 0)
