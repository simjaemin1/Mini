// =============================================================================
// server/bandits.js — §11 도적 캐논 본체 이식 1파: 경제·수명주기 층
//   "도적은 스폰되지 않는다, 몰락한 사람들이다" (설계_실축화_1셀1m.md §11 인계 명세)
//
// 무엇(랩 전쟁실험실.html 5799~5955 도적 블록의 서버 어댑터 — 계수 verbatim·보정 금지):
//   · 원천① 마을 소멸(해체): 순감≥5일 && 식량<3일치 && 잔존≤min(20,피크×0.55), 정착 보호 365일
//     — 랩과 동일하게 *이 모듈의 일일 스캔이 해체를 판정*한다(villages.js에 별도 '소멸 이벤트'는
//     존재하지 않음 — econ 인구가 미끄러져 내려가는 것이 소멸의 실체. 전쟁 초토화도 같은 검출로 흡수).
//     잔존 40%(3~8명)가 econ 인구에서 이탈(splice — 부활·유령 금지)해 도적단 결성, 은거지=교역 길목.
//   · 원천② 절망 이탈: 행복<0.32 && 식량<인구×10일치 '새는 양동이' ≥15 → 30일마다 1명이 정보범위 내
//     *기존* 단 합류(단이 새로 생기진 않음 — 하한 없음).
//   · 원천③ 상시 소굴: 부팅 스캔(오지 스코어 = 마을 최소거리 + 교역로 거리×0.7 + 숲, 이격 250)으로
//     2~3곳 — 30~60일마다 4~6명 재결성(결정론 RNG: villageSeed 해시 — 시점·규모가 시드만의 함수).
//     토벌 격멸 = 소굴 영구 철거(재결성 없음) / 기근 자연 해산 = 소굴 존속(카운트다운 재개).
//   · 유지비 0.5/명/일·스톡0 10일→1명씩 아사·3명 미만 해산·약탈 장물 환산(식량류 50%/잡화 25%).
//   · econ 계약 훅(sim/economy-sim-v2.js에 이미 도달 — 여기서 배선만): world.banditRouteRisk(길목 쌍
//     raidProb·기대손실 +0.15) + world.onBanditLoot(장물 충전 + 피해 마을 _banditRisk EMA 학습
//     → v2 호위 요청 가중 ×(1+2×risk) → war-core 목책 증축까지 기존 사슬이 이어짐).
//   · 토벌: risk≥0.3 && 전사+사냥꾼≥3(≤6) && 400셀 내 → 원정(쿨 40일), 추상 판정(랩 동형 계수).
//
// 1파 범위 밖(2파 인계 — 실체 층): 소굴 주변 배회 NPC·캐러밴 요격 연출·고립 NPC 습격(랩
//   updateBandits 6674~ — 경제 효과는 econ 주사위가 전부라 연출 생략해도 수치 등가), 토벌 전사 실파견.
//   실체는 최소: 소굴·야영 마커 1종(clientCamps → welcome banditCamps + bandit_camps 방송).
//   wildlife 실체와 도적 조우 규칙은 캐논대로 미정의(무접점 유지).
//
// 가드레일(계약):
//   · ENABLE_BANDITS=0 → init/onGameTick 즉시 return: 완전 no-op(ENABLE_VILLAGES 관례).
//   · ENABLE_VILLAGES=0 이면 banditHost()가 영원히 null → 자동 휴면(도적은 마을 없이 정의 불가).
//   · econ 파일 무수정 — 훅은 world 객체 함수 설치뿐(serializeEcon 비대상 — 재부팅 시 재설치).
//   · 마을별 추적 카운터(_bdt*·_banditized)는 vil.econ(plain number)에 부착 — villages.js
//     serializeEcon이 자동 영속(랩은 랩 래퍼에 두지만 서버 래퍼는 비영속이라 econ이 올바른 자리).
//   · 소굴·단 상태는 zone-local-db bandit_state(존당 1행 JSON — 규모 미니: 소굴≤3·단 소수).
//
// 좌표: 전부 '셀'(1셀=1m 캐논·×32px=월드). 랩 좌표계와 단위 동일 — 계수 그대로 유효.
// 교역로 접근: villages.getRoute(캐러밴 코스그리드 A*·px 정점, 4셀 간격) 재사용 + 유한쌍 판정은
//   econ 주입 거리행렬(world._distMatrix) — 도달불능쌍(강·산 단절)은 경로도 교역도 없으니 스킵(정직).
// 교역로 '거리'는 코스해상도(4셀) L1 거리장(2패스 변환 — 랩 맨해튼 근사 동형)으로 O(1) 조회.
//
// 테스트 훅(운영 기본값 전부 무설정):
//   BANDIT_MINDAY  — 정착 보호기 오버라이드(기본 365). 스모크 전용.
//   BANDIT_FIXTURE=dissolve — 첫 데일리에 최빈곤 마을 해체 조건 강제(곳간 소거 — /tmp DB 전용).
// =============================================================================
'use strict';

const ENABLED = process.env.ENABLE_BANDITS !== '0'; // 기본 켜짐. '0'만 완전 no-op.

const SZ = 32;  // 셀 크기(px) — villages.js와 동일
const FG = 4;   // 교역로 거리장 해상도(셀) — villages DIST_STEP과 동일(경로 정점 간격 정합)

// ── 캐논 §11 계수(전쟁실험실.html 5809~5823 verbatim — 랩 동형, 소굴 위치가 곧 밸런스라 보정 금지) ──
const BDT_CONV = 0.4, BDT_GMIN = 3, BDT_GMAX = 8;              // 소멸 전환: 잔존 40%(3~8명)
const BDT_CRI_HAP = 0.32, BDT_CRI_FOOD = 10;                   // 위기일: 행복<0.32 && 식량<인구×10일치
const BDT_DIS_FALL = 5, BDT_DIS_FOOD = 3;                      // 해체: 순감 5일+ && 식량<3일치 && 잔존≤min(20,피크×0.55)
const BDT_MIN_DAY = parseInt(process.env.BANDIT_MINDAY || '', 10) || 365; // 정착 보호기(BANDIT_MINDAY는 테스트 전용) — ★[T984] 막는 것은 **마을 쪽 두 문**(해체 → 도적화 · 절망 이탈)뿐이다. 소굴 재결성(부팅 뒤 30~60일 · `BDT_DEN_CD0~1`)과 그 단의 길목 습격 · 행상 피살은 안 막는다(첫해에도 난다 — T951 · T984)
const BDT_EXO_D = 15, BDT_EXO_GAP = 30;                        // 절망 이탈: 양동이 15+ → 30일마다 1명
const BDT_UPKEEP = 0.5, BDT_STARVE = 10, BDT_CAP = 60;         // 일 소비 0.5/명·스톡0 10일→아사·비축 상한 60/명
const BDT_RT_R = 30, BDT_RT_X = 0.15, BDT_RAID_R = 450;                          // 교역로 30셀=길목(배치 점수) · ★BDT_RAID_R=450 약탈 사정거리(소굴서 원정 — 위험인지 발주가 흡수). 토벌 BDT_SUP_R=400 초과 → 원거리 소굴은 호위로 관리
const BDT_CAMP_BUF = 40, BDT_FENCE_F = 0.5, BDT_FENCE_G = 0.25;// 은거지 완충(영토반경+40) · 장물 환산(식량류 50%/잡화 25%)
const BDT_RISK_UP = 0.15, BDT_RISK_DK = 0.985;                 // _banditRisk: 피해 +0.15, 일 ×0.985(~46일 기억)
const BDT_SUP_TH = 0.3, BDT_SUP_N = 3, BDT_SUP_CD = 40, BDT_SUP_R = 400; // 토벌: 위험≥0.3·전사+사냥꾼≥3·400셀·쿨 40일
const BDT_DEN_SEP = 250, BDT_DEN_DV = 200;                     // 소굴 이격 250 · 마을 최소거리 하한(오지 전제)
const BDT_DEN_CD0 = 30, BDT_DEN_CD1 = 60, BDT_DEN_SZ0 = 4, BDT_DEN_SZ1 = 6, BDT_DEN_FOOD = 30; // 재결성 30~60일·4~6명·비축 30/명
// (BDT_BR_R 다리 가중·BDT_AMB_* 고립 습격은 1파 비대상 — 본체 다리 없음·실체 층은 2파)

const FIXTURE = process.env.BANDIT_FIXTURE || '';
// ★★[T577 2026-10-03] **고칠 자리 후보 둘 — 손잡이(기본 끔 · 끄면 종전 글자 그대로)** — 판정 0 · 재민이 고른다(보고/T577 §3).
//   빈 11곳(서울 사본)은 11/11 이 해체 표를 달았고, 셋 이상 마지막 날이 보호기(365) 끝난 그 달에 몰렸다(T572).
//   ⓐ `T577_CAND_WALK=1` — 해체 때 단이 되지 않은 **남은 사람이 가장 가까운 산 마을로 옮긴다**(지금은 그 자리에 남아 굶어 죽는다).
//      ⚠econ 몫만이다: 사람(npc 항목)을 그 마을 econ 으로 넘긴다 — 몸이 걸어가는 길은 없다(보고 §3-ⓐ 가 그 줄 수를 센다).
//      ★[T1022 정정] 위 괄호(“그 자리에 남아 굶어 죽는다”)와 ⚠ 줄은 그때 글자다. 끔(기본)에서 남은 사람은 그 자리에 남지만 다 굶어 죽지는 않는다 — 800날 판 자 24판(보호막 켬 · 끔 × 띠) 남은 231명 중
//        그 자리 굶음 123 · 판 끝까지 제 마을 77 · 행상 피살 18 · 절망 이탈 13 · 다른 마을 0(마을은 출생으로 다시 찬다 — 보고/T1022). 켬의 몸 걸음은 T765 가 세웠다(아래 T765 줄).
//   ⓓ `T577_RAMP` — 보호기 끝을 **마을마다 다른 날**로 편다: 365 + 시드 해시 × 365(둘째 해 안에 고르게).
//      새 수 0 — 퍼짐 폭은 보호기 그 자체(`BDT_MIN_DAY`)이고 해시는 이 파일의 결정론 RNG(`denRng`)다.
//      ★★[T577 추신 2026-10-03 · ★PM 결정 족보 537 · 재민 거부권] **정식 손잡이 · 기본 켬** — 끄는 것은 명시 `T577_RAMP=0`(= 종전 바이트).
//        이유(보고/T577 §2-3 · §3-ⓓ): econ 기아 보호막(`SHIELD_DAYS` 365)과 도적 보호기가 **같은 날** 걷혀 첫해 겨울 끝 굶는 마을이
//        한 주에 해체됐다(3시드 해체 51 중 39 가 day 375~394). 끔 판 빈 13 → 켬 판 1(시드 1020 · 800일).
const T577_WALK = process.env.T577_CAND_WALK === '1';
const T1075_HAPPY_EQ = process.env.T1075_HAPPY_EQ === '1';
// ★★[T1391 2026-11-19 · 세션8 · ★재민 11-19 "이주가 아니라 도적이 되게 하는 건 어때..? 행복이 낮으면 무조건 도적이 되게 하면 어떨지 보고 싶은데"]
//   **불행한 사람이 도적이 되면** — 손잡이 `T1391_UNHAPPY_BANDIT`(끔 기본 · 값 둘 · 보는 판 — 켤지는 재민):
//     `all`    — 불행 이탈 문(`_t1075Leave`)이 고른 사람(econ 이 고른 가장 젊은 자유민)이 이웃 마을이 아니라 **도적이 된다**(받는 곳 고르기 안 함).
//     `nohome` — 받는 곳 고르기(`t1147Pick`)가 받을 마을을 못 찾은 사람만 도적(종전 = 그 사람은 제 마을에 남는다).
//     그 밖 · 없음 = 종전 글자(아래 갈래 줄이 하나도 안 닿는다 · 저장 줄 · 셈 칸도 안 선다 = 바이트 같음).
//   도적이 되는 길(`_t1391Bandit` · 새 수 0 · 몸은 걷는다 — 순간이동 0):
//     ⓐ 정보 반경(`_infoR` — 절망 이탈이 단을 아는 그 반경) 안 가장 가까운 단이 선 단이면 절망 이탈 그 길(명부에서 빼 단 n +1 · 사람 기록 · 몸은 `desert` 까닭 줄로
//        은거지까지 걷는다 — 닿으면 단의 몸 `_t1078Gather`) · 모이는 단이면 해체가 단을 세우는 그 문(`t1039Depart` — 몸이 은거지로 걷는다)으로 한 사람 더.
//     ⓑ 없으면 새 단 — 은거지 = 해체 단 자리 고르기(`campSpot` — 교역 길목 · 숲 · 영토 완충 밖)를 그 사람의 마을 둘레에서 · 몸은 은거지로 걷는다(T1039 walk) ·
//        길 위 단(`S.ROAD` · 표지 `t1391` · 사람마다 떠난 날 · 길 `mem`)으로 기다리다 **셋째가 은거지에 닿는 날** 선다(`_t1039Arrive` — 닿음 식은 T765 그 식 · 사람마다).
//        기다리는 동안 단 유지비 · 굶주림 줄을 그대로 진다(`BDT_UPKEEP` · `BDT_STARVE` · 결성 비축 한 사람 6 = `formGang` 그 수 · `_t1391Wait`) — 다 굶으면 그 자리가 빈다.
//   행복 문턱 · 이탈 압력 식 · 습격 식 · 단 유지비 · 보호기(`BDT_MIN_DAY`)는 그대로 — 불행 이탈은 보호기를 안 탄다(종전) · 이 갈래도 안 탄다(보고 표가 보호기 안 · 밖을 가른다).
//   ★[T1391 덧붙임 · ★재민 11-19 "도적은 근처 부유한 마을 근처로 가서 근거지를 세우도록 하면 어때?"] 팔 `T1391_DEN_RICH`(끔 기본 · `'1'` 만 켬 · 위 손잡이와 따로):
//     새로 서는 단(해체 `formGang` · 위 ⓑ)의 은거지 자리 고르기 중심을 **정보 반경 안에서 가장 털 것이 많은 마을**로(`_t1391Camp`) — 털 것 = 장물 환산 식(`BDT_FENCE_F`
//     식량류 · `BDT_FENCE_G` 잡화 — `onBanditLoot` 그 식)으로 본 그 마을 곳간 + 그 마을이 끝인 캐러밴 짐(실은 짐 · 귀환 짐 — 길목 몫). 자리 규칙(영토 완충 밖 · 통행 ·
//     숲 · 길목 · 다른 단 30칸)은 그대로 · 단원은 옛 터(제 마을)에서 그 자리까지 몸으로 걷는다(T1039 walk). 정보 반경 밖 마을은 모른다 · 그 둘레에 자리가 없으면 종전 자리.
const T1391_UB = (() => { const v = typeof process !== 'undefined' && !!process.env ? process.env.T1391_UNHAPPY_BANDIT : ''; return v === 'all' || v === 'nohome' ? v : ''; })();
const T1391_DEN_RICH = typeof process !== 'undefined' && !!process.env && process.env.T1391_DEN_RICH === '1';
const T1134_HAPPY_TARGET = process.env.T1134_HAPPY_TARGET !== '0';   // ★[T1147] 켬 기본   // ★[T1134] 켬 = 불행 이탈(h < 0.25)은 **더 행복한** 이웃만 받는다(받을 곳이 덜 행복하면 아무도 안 떠난다 · 소멸 0)   // ★[T1075 ④ · T1109] 켬 = 불행 이탈이 몸으로 걷는다(econ `world.t1075Emigrate` 문을 이 층이 단다 · 걷기 문 `walkToVillage` 하나 · 끔 = 문 없음 · 종전 바이트)
// ★★[T1039 2026-11-02 · T1022 회부 1 · 캐논 F7 "같은 몸" · ★재민 11-01 판정 "걸어간 몸이 단"(`walk` 정본 · `spawn` 대조 판)] **도적 전환 — 한 사람 몸 하나**.
//   손잡이 `T1039_BANDIT_BODY` — 값 `walk` | `spawn` · 없음(그 밖) = 종전 글자(아래 갈래 줄이 하나도 안 닿는다).
//   종전: 해체 그날 단이 서고(`GANGS` · 습격 길목 `pairSync`) · 그날 끝 `syncBodies` 가 은거지 곁에 단 몸 min(3, n) 을 **새로** 세운다 · 그 사람들의 마을 몸은
//     까닭 줄(T590 `bandit`)로 하루 2명씩 은거지까지 걸어 닿으면 거둬진다 ⇒ 몸 상한 ∞ 판에선 한 사람이 몸 둘(T1022 28/28 · `villages.js` T1039 머리글).
//   `walk` — 단은 **은거지에 닿아야** 선다. 해체 그 순간 단이 된 사람은 econ 에서 빠지고(종전 그대로) 단은 **길 위 장부**(`S.ROAD` — T765 `S.WALK` 그 꼴)에 든다:
//     몸은 그 자리에서 같이 떠난다(호스트 `t1039Depart`) · 닿는 날 = 장부 길 ÷ 하루 걸음(T681 ③) · 그날 단이 `GANGS` 에 들고(결성 비축 · 습격 길목은 그때부터)
//     걷던 몸이 단의 몸이 된다(호스트 `t1039Join` — 은거지 곁 새 몸 0). 가는 동안 단은 `GANGS` 밖이다 — 습격 0 · 토벌 표적 0 · 절망 이탈 합류 0 · 유지비 0(길 위 장부 · T765 정본 그 꼴 — 회부).
//     부팅 실체화(다시 뜸 · 몸은 비영속)는 종전 그대로 은거지에 세운다.
//   `spawn` — 단 · 단 몸은 종전 그대로 그날 선다 · 단 몸이 서는 그 틱에 단이 된 사람 몫의 마을 몸을 거둔다(호스트 `t1039Leave` — 떠남 표 · 순간이동 0 · 걷는 몸 0).
const T1039_BODY = (() => { const v = typeof process !== 'undefined' && !!process.env ? process.env.T1039_BANDIT_BODY : undefined; return v == null || v === '' ? 'walk' : (v === '0' ? '' : v); })();   // ★[PM land1038 · ★재민 11-01 "걸어간 몸이 단"] 켬 기본 = walk · 종전 = `=0` · 대조 `=spawn`
// ★★[T1078 2026-11-02 · ★재민 11-02 "도적과 은신처가 모두 맵 내에 실제로 보이는 거 맞지..? 추상 아니지?"] **도적 단원 전원이 몸** — 손잡이 `T1078_BANDIT_ALL`(T1184 켬 기본 · 명시적 `=0` 되돌림 · 끔 = 아래 갈래 줄이 하나도 안 닿는다 = 종전 글자).
//   종전: `syncBodies` 는 단마다 min(3, n)(`BDT_BODY_PER_GANG`) 몸만 은거지 곁에 세웠다(“연출 전용 · econ 무접촉”) — 나머지 사람은 숫자였다 · 몸이 맞아 죽으면 존이 30초 뒤 마을 광장에 되살렸다(순간이동).
//   켬: ★T1039 `walk` 갈래를 **함께 켠다**(켬이면 `T1039_BANDIT_BODY` 값과 무관하게 walk — `spawn` 은 은거지 곁 새 몸이라 “새 몸 0” 과 맞지 않는다 · 회부).
//     ① 단원 수 = 몸 수 — 상한 3 을 걷는다(`_t1078Cap` = n). 몸은 **걸어 들어오고**(해체 단 = T1039 walk 걸어온 몸 · 절망 이탈 = 그 마을 몸이 은거지까지 걸어 닿는 날 단의 몸 —
//        `noteBodyExit(…'desert'…, gid)` · 호스트 `t1078Walkers`/`t1039Join`) **걸어 나간다**(해산 = 남은 몸이 가장 가까운 산 마을로 걷는다 — T590 `move` 걸음 · 호스트 `t1078Out`).
//        새 몸은 둘만 선다 — 소굴 재결성(원천③ — 황야에서 사람이 나는 그 줄 · 그 사람 수만큼 소굴에) · 부팅 실체화(몸 비영속 — 종전 그대로 은거지에 n).
//     ② 몸이 죽으면 단 n −1(존 `damagePlayer` NPC 갈래 → `t1078Died` — 사람 · 짐승 · 화살) · 토벌 사살 · 굶어 죽음은 그 수만큼 은거지 몸이 그 자리에서 쓰러진다(`_t1078Trim`).
//        쓰러진 몸 = T590 ⓐ 그 문(`_bxDie` — 짐 절반 낙하 `deathDrop` · 누운 몸 · `corpseMs` 뒤 거둠). 단 기록(`g.n`)과 몸이 한 정본(몸 + 그 단으로 걷는 몸 ≤ n).
//     ③ 은거지 곁 일과 — 밤은 은거지에서 잠(`취침`) · 아침 창(농부 출근 창 `SCH_FARMW_R` 그 수)엔 단 비축이 그날 끼니를 댔으면 은거지에서 `식사` · 낮은 종전 배회(일터 = 은거지 둘레).
//        끼니 양은 종전 유지비 줄(`BDT_UPKEEP` × n) 그대로 — 몸은 그 사실을 보일 뿐이다(econ 사본 0 · 호스트 `t1078Life` · 존 `decideNpcBehavior` 문).
//   새 수 0 · 주사위 새 흐름 0 · econ(sim/) 무접촉.
// [T1184] 켬 기본 · 세 팔 모두 명시적 =0 으로 되돌린다.
const T1078_ALL = !(typeof process !== 'undefined' && process.env && process.env.T1078_BANDIT_ALL === '0');
const T1039_WALK = T1039_BODY === 'walk' || T1078_ALL, T1039_SPAWN = T1039_BODY === 'spawn' && !T1078_ALL;
// ★★[T1079 2026-11-02 · ★재민 11-02 판정대기 문 4 = ⓑ "은거지에 더미로 남는다" · 문 4-b = PM ㄱ "약탈 전투가 무기를 읽는다"] **은거지 = 실제 시설 · 짐 더미** — 손잡이 `T1079_BANDIT_CAMP`(T1184 켬 기본 · 명시적 `=0` 되돌림 · 끔 = 아래 갈래 줄이 하나도 안 닿는다 = 종전 글자).
//   ★T1078 켬 위에서만 선다(`T1078_BANDIT_ALL=1` 이 없으면 이 손잡이는 무동작 — 몸 없는 단에 시설만 서지 않게 · 회부).
//   ① 시설: 단이 은거지에 서는 그 순간(`_t1039Arrive` · 소굴 재결성 · 종전 결성 줄) 야영 터를 세운다 — 모닥불(존 건물 `campfire` · 은거지 칸 가운데 = 몸의 집 · 잠자리)과
//      짐 더미(존 건물 `chest` · 은거지 칸 모서리 — 그릇)다. 존 건물 행 문(`liveBuildRow` — 움집 · 곳간 완공과 같은 문)이라 클라에 보이고 DB 에 남는다(호스트 `t1079Pitch`).
//      그 자리에 옛 더미(흩어진 단이 두고 간 것)가 있으면 새 단이 그 더미를 잇는다(같은 행 · 안의 짐째 — 주워 간다).
//   ② 정본 하나: 단 기록의 숫자 칸 둘(`g.food` 식량 비축 · `g.arms` 무기 짐)을 걷는다 — 두 이름은 더미 칸(`pile.data.food` · `weapon` · `armor` …)을 읽고 쓰는 문이다(사본 0).
//      유지비 · 장물 · 토벌 어댑터(T476) · 로트 장부(T748 갱 줄)는 종전 글자 그대로 그 문을 지난다. 저장 줄(`bandit_state`)엔 그 두 칸을 안 싣는다(더미 행이 정본).
//   ③ 해산: 더미와 불은 그 자리에 남는다(주인 = 누구나 · 로트 장부째) · 싸워서 무너진 단(T476 소굴 전투)은 이긴 쪽이 종전 노획 길(T466 노획 → 운반 → 귀가 저장)로 가져간 뒤의 짐이 남는다.
//      남은 사람 제 무기(한 사람 한 자루 · 몸 있는 사람)는 몸 짐에 싣는다.
//   ④ 사라지던 남은 1 ~ 2명: 정보범위(절망 이탈 그 반경) 안 다른 단에 합류(몸은 그 은거지로 걷는다 — T1078 이탈 몸 문) · 없으면 가장 가까운 산 마을로 걸어가 주민(T765 길 위 장부 ·
//      `t765Join` — 출생 자리를 그 몸이 받는다 · 새 몸 0). 주민 될 사람 기록(econ 항목)은 단이 된 날 econ 에서 빠진 그 항목이다(해체 · 이탈 — `g.npc1079` · 사본 0).
//   ⑤ econ `_raidScrum` 도적 atk: 호스트 `world.banditArmed`(켬만 설치) = 손에 든 무기 수(`armsHeld`) → 든 사람 atk = 토벌 · 호위 식 `_escAtk` 그대로 · 맨손 = 그 식의 무기 0.
//   새 수 0 · 주사위 새 흐름 0.
const T1079_CAMP = T1078_ALL && !(typeof process !== 'undefined' && process.env && process.env.T1079_BANDIT_CAMP === '0');
// ★★[T1104 2026-11-03 · ★재민 11-02 "추상 아니지?"] **약탈 · 토벌을 맵 위 사건으로** — 손잡이 `T1104_BANDIT_WALK`(T1184 켬 기본 · 명시적 `=0` 되돌림 · 끔 = 아래 갈래 줄이 하나도 안 닿는다 = 종전 글자).
//   ★T1078 · T1079 켬 위에서만 선다(`T1078_BANDIT_ALL=1 T1079_BANDIT_CAMP=1` 이 없으면 무동작 — 몸 · 더미가 없는 단에 걸음만 서지 않게).
//   ① 약탈: 단은 은거지에 있다가 길목 표(`S.pairs` — 그 쌍의 첫 단 = econ 이 고르던 그 단)에 든 캐러밴이 길을 떠나면 그 길에서 은거지에 가장 가까운 정점(길목)으로
//      **단 몸이 다 걸어 나간다**(T590 걸음 · T681 ③ 걸음 장부 — 하루 걸음 = 존 걸음 × 하루 길이). 캐러밴 장부(T661 식 — 길이 × 지난 날 ÷ 구간 날)가 길목을 지나는 그날
//      단이 거기 서 있으면 econ 이 **그날 그 자리에서** 종전 식(`_raidScrum` · 손실 몫 · 노획)으로 치른다(econ 문 `world.banditMeet` → `_raidMeet`).
//      못 닿을 캐러밴(닿는 날 > 지나는 날)은 안 쫓는다 · 놓치면(장부가 먼저 지났다) 돌아온다. 사상 = 그 자리에서 쓰러진다(T1078 몸 맞춤 — 몸은 길목에 서 있다).
//      노획 = 싸운 단의 산 몸 짐(장물 환산 그대로 · 무기 짐 실물 그대로)에 → 은거지로 걸어 돌아와 더미에 내린다(종전 상한 `n × BDT_CAP` 그대로 · 넘친 것은 몸 짐에 남는다).
//   ② 토벌: 종전 결단(위험 · 전사+사냥꾼 · 400셀) 그대로 — 그 마을 전사 · 사냥꾼 몸이 은거지까지 **걸어서 간다**(종전 "도보 강행군 ~240셀/일" 날짜 셈을 걷어 냄 · 닿는 날 = 걸음 장부).
//      닿은 날 단이 은거지에 있으면 종전 식(Lanchester)으로 은거지에서 싸운다(단이 길목에 나가 있으면 돌아올 때까지 은거지에서 기다린다) · 원정 전사는 그 자리에 쓰러진다.
//      이겨서 단이 무너지면 산 원정 몸이 짐 더미를 싣는다(T466 노획 문 `_warLootLoad` — 몸마다 `CAP_KG`) · 집으로 걸어 와 곳간에 내린다(T423 내려놓기 문 `lootGive`) · 못 실은 것은 더미에 남는다.
//   새 수 0 · 주사위 새 흐름 0(econ 약탈은 그 판의 `v1.srand` 차례 · 토벌은 종전 `_rb` 그대로).
const T1104_WALK = T1079_CAMP && !(typeof process !== 'undefined' && process.env && process.env.T1104_BANDIT_WALK === '0');
const T577_RAMP = process.env.T577_RAMP !== '0';   // ★[T577 추신] 기본 켬
const T1187_NAME_FREE = process.env.T1187_NAME_FREE === '1';   // ★[T1187] 아래 `_bdtOpenDay` 주석
// ★★[T1404 2026-11-20 · 세션8 · ★재민 11-20 판정 16 "도적은 굶어죽지는 않되, 저렇게 너무 바글바글해지지도 않아야 하는데..?" · 11-19 "근처 부유한 마을 근처로 가서 근거지를 세우도록"]
//   **도적은 길목에서 산다** — 손잡이 넷(다 끔 기본 · 하나씩 켠다 · 끔 = 아래 갈래 줄이 하나도 안 닿는다 = 종전 글자 · 새 수 0):
//   ㉠ `T1404_DEN_ROUTE=1`   소굴(부팅 배치)과 새 단(해체 · ㉢ 갈라진 단)의 자리 — 털 것이 많은 마을부터 그 둘레의 **숨을 자리**(숲 · 바위 곁 — 영토 완충 밖) 중 길목 가까운 곳
//                            (`campSpot` 그 점수 · 숨을 자리만 고른다 · 없으면 종전 자리). 소굴 개수 · 이격(`BDT_DEN_SEP`)은 그대로 · 털 것 = T1391 덧붙임 팔 그 식(`_t1391Loot`).
//   ㉡ `T1404_GANG_FORAGE`   단원도 사람이다 — 날마다 은거지 땅에서 사냥 · 채집(마을 econ 의 그 식: 직업 자리 `jobCapacity` · 한 사람 산출 `JOBS` base × 땅 × 숙련 ·
//                            채집 임연부 MSY(`forageSustain`) · 채집물 식량 환산(`FORAGE_FOOD_FACTOR`) · 사냥은 도구 등급). 땅 = 마을이 읽는 그 읽개(호스트 `t1404Land` — 영토 없는 자리 = 바닥 30).
//                            값 `1` = 도구는 단이 쥔 것만(더미의 도구 짐 · 없으면 맨손 등급) · `tool` = 마을 사람처럼 석기를 쥔다(econ 석기 등급 그 수 — 판정 재료 팔).
//   ㉢ `T1404_GANG_SIZE=1`   바글바글하지 않게 — 비축 0 이 `BDT_STARVE` 날이면(종전 = 한 사람 굶어 죽음) 그 땅이 먹이는 수(㉡ 식 · ㉡ 끔이면 0)를 넘는 사람이 떠난다:
//                            넘친 사람이 셋 이상이고 이 땅이 단 하나를 먹이면 갈라져 다른 길목으로(㉠ 자리 · 몸은 걷는다 · 셋째 닿는 날이 아니라 장부가 닿는 날 선다 — T1039 walk 그 문) ·
//                            아니면 가장 가까운 산 마을로(해산 몸의 그 문 `_t1079Home` — 받는 마을 문 그대로). 숫자 상한 0.
//   ㉣ `T1404_RAID_LURK=1`   판에서도 턴다 — 단은 길목에 나가 서서 기다린다(캐러밴을 골라 쫓지 않는다 — 하루 길 캐러밴은 도적 하루가 처음 보는 날 벌써 길목을 지났다 · 진단 표).
//                            그날 장부가 그 길목을 지나는 캐러밴을 만난다(T1104 만남 식 · 싸움 · 호위 셈은 econ 그대로). 길목 = 길목 표(`S.pairs`)의 쌍 중 지나간 캐러밴이 가장 많았던 곳
//                            (단이 본 것 · 기억 감쇠 = `BDT_RISK_DK` 그 수 · 처음엔 가장 가까운 길목). 몸 판 · 판 자 같은 답: 몸 있는 단원은 다 그 길목 칸에 서야 하고(T1184)
//                            몸 없는 단원(가시 몸 상한 밖 — 판 자)은 장부로 선다. 토벌대가 오면(`g._sup`) 은거지로 돌아간다.
// ★★[T2027 2026-12-09 · S9 · 재민 판정 16 · 77 · 82 · 93 · 35 · 78 / 113 · PM 족보 1378 · 1428] **도적 켬 묶음 = 켬 기본** — 손잡이 여덟(이 파일) + battle-core 둘(`T1462_MORALE` · `T1549_FIGHT_LEN`).
//   [T2027] 미설정 = 묶음 값(`계측/T1992_2026-12-09/도적묶음-env.txt` 글자 그대로) · 손잡이마다 `=0` = 종전(끔) · 그 밖 값은 종전 읽기 그대로(`1` · `tool` · `feed` · `2` …).
//   되돌림(묶음 통째): `T1404_DEN_ROUTE=0 T1404_GANG_FORAGE=0 T1404_GANG_SIZE=0 T1404_RAID_LURK=0 T1460_DEN_LAND=0 T1469_DEN_MOVE=0 T1431_RAID_BATTLE=0 T1462_MORALE=0 T1549_FIGHT_LEN=0 T1978_PAIR_RISK=0`.
const _t2027Env = (k, on) => (!!process.env && process.env[k] !== undefined) ? process.env[k] : on;   // 미설정 = 묶음 값 · 설정 = 그 글자(종전 읽기)
const T1404_DEN_ROUTE = _t2027Env('T1404_DEN_ROUTE', '1') === '1';   // ★[T2027] 켬 기본 · `=0` 끔
const T1404_GANG_FORAGE = (_t2027Env('T1404_GANG_FORAGE', '1') === '1' || _t2027Env('T1404_GANG_FORAGE', '1') === 'tool') ? _t2027Env('T1404_GANG_FORAGE', '1') : '';   // ★[T2027] 켬 기본 `1` · `=0` 끔
const T1404_GANG_SIZE = _t2027Env('T1404_GANG_SIZE', '1') === '1';   // ★[T2027] 켬 기본 · `=0` 끔
const T1404_RAID_LURK = T1104_WALK && _t2027Env('T1404_RAID_LURK', '1') === '1';   // ★[T2027] 켬 기본 · `=0` 끔
// ★★[T1978 2026-12-09 · S9 · T1975 · PM 판정 112 "들은 것만 안다"] 손잡이 `T1978_PAIR_RISK`(끔 기본 · 미설정 · `0` = 아래 줄이 하나도 안 닿는다 = 종전 글자 · 새 수 0).
//   종전: 마을이 길의 도적 위험을 "소굴 450칸 원(`BDT_RAID_R`) 안을 지나는 길이면 다 단 있음"(`S.pairs`)으로 읽는다 → 호위 0 이면 소굴 곁 모든 짝이 0.6(T1975: 광산1 둘레 스무 짝 · 실제 털린 짝은 하나).
//   켬: 짝 장부 `S.t1978` — 'A|B'(두 끝이 하나를 같이 읽는다 = 캐러밴이 닿을 때 두 마을이 아는 것을 합침) → 위험 기억 r. 식은 마을 위험 기억 `_banditRisk` 의 그 줄을 짝으로 옮긴 꼴:
//     털림(`onBanditLoot` · 그 짝 어느 끝 캐러밴이든) r = min(0.6, r + `BDT_RISK_UP`) · 날마다 r ×`BDT_RISK_DK`(< 0.005 면 0) — 새 수 0.
//   econ 은 `world.banditPairRisk(a, b)` 로 읽는다(`_legRiskV2` · 앞 값 고리 — 갱 있음 0.6 대신 r · 원 가점 `banditRouteRisk` 0). 팔 =1 안 털린 짝 r 0 · =2 max(r, 떠나는 마을 `_banditRisk`).
//   안 만짐: 호위 청하는 줄(단 × 1.5 · `_escortOfV2`) · 약탈 정산 · 단이 서는 자리 · 토벌. 장부는 저장 밖(다시 뜬 세계는 0 에서 — 회부).
const T1978_PAIR_RISK = (_t2027Env('T1978_PAIR_RISK', '1') === '1' || _t2027Env('T1978_PAIR_RISK', '1') === '2') ? +_t2027Env('T1978_PAIR_RISK', '1') : 0;   // ★[T2027] 켬 기본 `1` · `=0` 끔
// ★★[T1851 2026-12-07 · S4 · T1849 표] 손잡이 `T1851_BANDIT_AFTER=1`(끔 기본 · 끔 = 아래 줄이 하나도 안 닿는다 = 종전 글자 · 새 수 0).
//   현지 자정 창 하루 조각(villages `_t731Jobs`)에서 도적 하루(T986 자리)는 `econ:head` 바로 뒤 · `econ:trade`(떠남) · `econ:caravan`(길 위 만남) 앞이다.
//   1날 구간 캐러밴은 그 차례에서 늘 "지나는 날"에야 보이고(고르기 `passed`), 나간 단은 그날 만남 물음보다 먼저 `gone` 으로 접힌다(T1849 · 약탈 0).
//   켬 = 도적 하루 가운데 T1104 걸음 몫(`_t1104Day` — 나간 단 끝 · 돌아옴 · 고르기)만 그날 `econ:caravan` 조각 **뒤**(villages 가 부르는 `t1851After('run')`)로 미룬다.
//   조각 없는 종전 마감(econ 하루 다 끝난 뒤 도적 하루)과 같은 차례다. 위기 추적 · 이탈 · 재결성 · 유지비 · 토벌 · 길목 표는 제자리(T986 자리 — 마을 결산 앞).
//   미룸은 villages 가 그 조각 길에서 `t1851After('defer')` 를 도적 하루 바로 앞에 부를 때만 선다 — 다른 길(조각 없는 마감 · T986 끔)은 종전 그대로 하루 안에서 돈다.
const T1851_BANDIT_AFTER = T1104_WALK && !!process.env && process.env.T1851_BANDIT_AFTER === '1';
// ★★[T1431 2026-11-22 · 세션6 · ★재민 11-22 판정 35 "도적과 npc의 싸움도 전투실험실처럼 물리적인 전투가 일어나야 해 … 캐러밴이 도적과 일정 거리 안에 들어오면 전투 모드..
//    전력 차이+낮은 행복(사기)면 바로 짐 버리고 도주.. 그렇지 않으면 싸움.."] **도적과 캐러밴은 몸으로 싸운다** — 손잡이 `T1431_RAID_BATTLE=1`(끔 기본 · 끔 = 아래 갈래가 안 닿는다 = 종전 글자).
//   켬: econ 약탈 판(`_raidOut` · `_raidIn`)이 `_raidScrum`(식이 정한 per-entity 스크럼 — 털리면 행상 하나가 그 자리에서 쓰러짐) 대신 호스트 문 `world.raidFight` 를 부른다 —
//     `sim/caravan-battle.js` `raidBattle`: 만나는 순간 두 편 세기(란체스터 제곱 · battle-core 병종 atk · hp × 무기 품질)와 사기(battle-core 사기 목표 × 집 마을 행복)를 보고
//     밀리고 **그리고** 사기가 궤주 문턱 밑이면 짐을 버리고 달아난다(사람은 산다 · 짐은 도적이 몸으로 나른다 — `onBanditLoot`) · 아니면 battle-core 한 판(병종 · 개별 사기 · 궤주 —
//     전투실험실 그 코어)으로 싸운다(진 쪽이 궤주 · 쓰러진 몸만 죽는다). 씨 = (날 · 캐러밴 · 단) 해시(주사위 0).
//   거리: 길목에 선 단은 그 길목 칸에서 `ENGAGE_R`(50칸 — 전쟁 층 `WAR_ENGAGE_R`) 안을 지나는 캐러밴을 만난다(T1404 ㉣ 만남 식의 "같은 칸"이 "거리 안"으로 — 반대 방향 길의 길목이 단 곁이면 그 캐러밴도).
//   몸: 판 자(몸 상한 1)와 몸 세계가 같은 한 판(battle-core 를 머리 없이 · 표준 배치 간격 = 그 거리) — 죽은 몸은 종전 문(도적 = T1078 · 호위 · 행상 = econ 사람 줄)으로 걷힌다.
const T1431_RAID_BATTLE = _t2027Env('T1431_RAID_BATTLE', '1') === '1';   // ★[T2027] 켬 기본 · `=0` 끔
// ★★[T1551 2026-12-01 · 손잡이 `T1551_PAIR_SLICE`(켬 기본 · '0' 이면 끔) · 끔 = 아래 `_t1551*` 줄 무동작 · `pairSync` · `_t1104Choke` 종전 글자 그대로]
//   **길목 표는 있는 길만 읽는다 — 없는 쌍은 틱에 나눠 파는 줄로.** (T1543 · T1541 회부 2 · 재민 10-05 "하루에 몰아서 처리하는 일이 있으면 안 된다")
//   T1543(S14): 단 줄이 바뀌는 날 `pairSync` 가 마을 쌍 1,226쌍의 길을 `host.getRoute`(동기 · 예산 없는 A*)로 한꺼번에 달라 했다 — 울타리 낀 세계에서 마감 114.7 ~ 148.6초.
//   켬: ① `pairSync` 는 `host.peekRoute`(캐시만)로 읽는다 · 없는 쌍은 `host.wantRoutes`(데우기 줄 — 틱 몫 · 새 수 0 · villages.js T1551 머리)에 넣고 길이 설 때까지
//         **어제 값**(어제 그 쌍에 있던 단 가운데 아직 있는 단 · 없으면 그날은 건너뜀)으로 친다. 답이 하루 이틀 늦게 맞는 것을 받아들인다.
//         단 줄이 같은 날에도 기다리는 쌍(`S.pairPend` — 메모리뿐 · `pairs` 처럼)은 날마다 다시 본다(길이 섰으면 지금 단으로 셈 · 아직이면 줄에 다시 — 줄이 다시 세워져 빠졌을 수 있다).
//       ② `_t1104Choke`(단 걸음의 길목 정점)도 같은 문 — 길이 아직이면 줄에 넣고 오늘은 길목 없음(메모 안 함 · 다음에 다시 본다).
//          종전엔 `pairSync` 가 판 길을 이 문이 캐시로 읽었다 — 켬에선 그 길이 없을 수 있으니 여기서 파지 않게.
//   `host.wantRoutes([])` 가 false(데우기 줄이 안 도는 판 — `VILLAGE_ROUTE_WARM=0`)면 종전 문 그대로.
const T1551_PAIR_SLICE = typeof process !== 'undefined' && !!process.env && process.env.T1551_PAIR_SLICE !== '0';   // ★켬 기본(2026-12-01 · 게이트 서고 올림) — '0' 이면 끔(종전 글자 그대로)
const _t1551B = { full: 0, recheck: 0, pendN: 0, yday: 0, skip: 0, ready: 0, chokeWait: 0 };
function _t1551On() { const h = S.host; return T1551_PAIR_SLICE && !!h && !!h.peekRoute && !!h.wantRoutes && h.wantRoutes([]); }
let _cbM = null;
function _cb() { return _cbM || (_cbM = require('../sim/caravan-battle')); }
// ★★[T1459 2026-11-23 · 세션6 · T1431 회부 3 · 6 · ★재민 판정 35 "전투실험실처럼 물리적인 전투" · 약탈 비전 "물리적 노획 → 운반 → 귀가 저장"]
//   **버린 짐은 땅에 놓인다** — 손잡이 `T1459_LOOT_GROUND=1`(T1431 켬 · T1104 걷기 켬 안에서만 · 끔 기본 = 아래 갈래가 안 닿는다 = T1431 글자).
//   종전(T1431 · T1104): 진 캐러밴이 버린 짐은 econ `onBanditLoot` 에서 곧장 장물 환산(`BDT_FENCE_*`) 몫이 되어 싸운 단의 길목 몸 짐에 똑같이 나눠 실렸다
//     (몸이 안 움직였다 · 무게 상한 0 — 회부 6 · 짐이 땅을 안 거쳤다 — 회부 3).
//   켬: ① 버린 짐(품목 그대로 · 양 그대로 — 새 물건 0)은 캐러밴이 만난 자리(길목 · 이 방향 길의 그 정점 — 만남 식이 본 자리)에 **더미**로 놓인다(`S.t1459.piles`).
//       ② 싸운 단의 산 몸이 그 더미까지 **걷는다**(T1104 걸음 문 `t1104Walk` · 장부 길날 — 닿는 날 = 걸음 장부) · 닿으면 몸마다 **있는 상한**(`carry.js CAP_KG` 25kg ·
//          `weights.js` 무게)만큼 싣는다(T466 노획 싣기 문 `t1104Load` = `_warLootLoad` 그 함수 · 새 수 0) · 다 못 지면 남은 몫은 **존 땅 꾸러미**(zone `_spawnGroundItems` —
//          플레이어가 버린 짐 · 죽음 낙하와 같은 정본 낙하 문)가 되어 그 자리에 남는다 — **누구나 줍는다**(zone `tryPickupItem` 그대로 · 주인 없는 물건 규칙 그대로).
//       ③ 단은 실은 짐을 은거지까지 걸어 나른다(T1104 돌아옴 그대로) · 은거지에 닿으면 장물아비 환산(`BDT_FENCE_*` — 종전 `onBanditLoot` 그 식 · 무기 짐은 실물 그대로)으로 더미에 내린다.
//       몸 없는 단(가시 몸 상한 밖 — 판 자)은 걸을 몸이 없다 → 종전 장부 줄(그 단 몫 `T.carry`)로 · 셈에 따로 적는다(`ledger`).
//   셈 `S.stats.t1459` — 더미 수 · 놓인 kg · 도적이 실은 kg · 땅 꾸러미 kg(남은 것) · 땅에서 사라진 까닭(남이 주움 · 10분 청소) · 몸 없는 단 · 걷다 못 닿음.
const T1459_LOOT_GROUND = T1431_RAID_BATTLE && T1104_WALK && !!process.env && process.env.T1459_LOOT_GROUND === '1';
//   ★[T1459] **존 위 싸움** — 손잡이 `T1459_LIVE=1`(T1431 · T1104 걷기 켬 안에서만 · 끔 기본): 보는 사람(플레이어 · 관측자 반경 800px = 전쟁 화살 그 반경)이
//     만난 자리(캐러밴 자리 · 단 자리) 곁에 있으면 판을 존 지형 위에 놓는다(`caravan-battle.zoneWorld` — 표준 배치를 만난 자리로 옮겨 돌림 · 막힘 · 시야 · 엄폐 = 전쟁 층 술어).
//     보는 사람이 없으면 종전 머리 없는 판(빈 들판). 병종 표 · 사기 식 · 판 결과 식 · 씨가 같고 지형 몫만 다르다(빈 땅이면 같은 판 — 하네스).
const T1459_LIVE = T1431_RAID_BATTLE && T1104_WALK && !!process.env && process.env.T1459_LIVE === '1';
const T1459_POS = T1459_LOOT_GROUND || T1459_LIVE;
// ★★[T1544 2026-12-01 · T1540 회부 1 · ★재민 10-14 "서버는 멈춰도 지난 채로 이어 간다" · 캐논 "몸은 사라지지 않는다"] **도적 몸도 저장에 담는다** — 손잡이 `T1544_BANDIT_SAVE`(★[T1552 12-02] 켬 기본 · `'0'` 만 끔).
//   종전: 몸 pid 는 비영속 — 부팅 때 단 줄에서 은거지 곁에 다시 세웠다(`syncBodies(true)` · 자리 · 짐 · 하던 일 · 걷던 길이 바뀐다 · 쓰러진 몸 · 걸어 나가던 몸은 사라진다).
//   켬: 저장 줄 곁 칸 `t1544` = { bodies: 몸 줄(마을 몸 줄과 같은 꼴 — `villages.js` `_t1544Pack`) · map: 단 → 몸 pid 차례 } · 날 저장과 종료 경계 저장(`t1544Save`) 둘 다.
//     부팅: 마을 몸 pid 차례에 끼워 그 pid 로 낳고(`_t1382PreSpawn`) · 아니면 복원이 같은 문으로 · 단 → 몸 줄을 그대로 잇는다 · 부팅 실체화는 그 몸만(새 몸 0) ·
//     길에 나가 있던 장부를 접지 않는다(`_t1104Boot` 걷기 — 몸이 그 길 그 자리에 있다). 옛 저장(칸 없음) = 종전 길.
const T1544_BANDIT_SAVE = !!process.env && process.env.T1544_BANDIT_SAVE !== '0';   // ★[T1552] 켬 기본(`'0'` 만 끔)   // 만난 자리를 적는다(더미 · 존 판)
function _t1459() { return S.t1459 || (S.t1459 = { piles: new Map(), seq: 0, gi: new Map() }); }   // ★[T1572] 더미(`piles` · `seq`)는 T1544 켬에서 몸 줄 칸 `t1544.piles` 로 싣는다(`_t1544Dump` · `_t1544Load`) · 땅 꾸러미 살핌 `gi` 는 비영속(셈만 — 세계에 안 닿는다)
function _t1459St() { return S.stats.t1459 || (S.stats.t1459 = { piles: 0, kg: 0, pickKg: 0, leftKg: 0, leftItems: 0, dust: 0, goneOther: 0, goneOtherKg: 0, goneClean: 0, goneCleanKg: 0, ledger: 0, walk: 0, late: 0, fenceFood: 0, fenceArms: 0 }); }
function _t1459Kg(res, q) { const W = _wts(); return q * (W && W.kgOfOrDefault ? W.kgOfOrDefault(res) : 1); }
let _wtsM = null; function _wts() { if (_wtsM === null) { try { _wtsM = require('./weights'); } catch (e) { _wtsM = false; } } return _wtsM || null; }
//   ㉡ 의 econ 수(`sim/economy-sim.js` 그 글자 — 모듈이 내보내지 않는 수라 여기 적는다 · 하네스가 econ 글자와 같은지 본다): `tickVillage` 도구 등급(맨손 0.25 · 석기 `_toolQ` 없을 때 1.4 · 청동 1.4 · 철 1.8) · 숙련 배수(1 + 숙련 × 0.05)
const T1404_ECON = { bare: 0.25, stone: 1.4, bronze: 1.4, iron: 1.8, skill: 0.05 };
// ★★[T1460 2026-11-23 · S15 · ★재민 11-22 판정 77 "좋긴 한데" = 나 · T1404 회부 3 · 7] **도적은 숨은 땅에서도 먹는다** — 손잡이 `T1460_DEN_LAND`(끔 기본 · `'1'` 만 켬 · 끔 = 아래 갈래가 하나도 안 닿는다 = 종전 글자).
//   ㉡ · ㉢ 위에서만 뜻이 있다(도적 묶음 넷 켬). 새 수 0 · 새 식 0 · 새 규칙 0:
//   ① 은거지 땅 = 둘레 실물 — 마을 땅 읽개 그대로(호스트 `t1460Land`)로 은거지 둘레(`LAND_SCAN_R`)를 읽되 **남의 칸은 빈 땅**: 산 마을 생활권(마을 둘레 같은 반경) 안 ·
//      다른 은거지가 더 가까운 칸(같으면 단 번호 작은 쪽). 마을이 이미 제 땅으로 읽은 숲 · 짐승을 은거지가 또 세지 않는다(두 번 세지 않는다).
//   ② 먹는 것은 그날 은거지 둘레에 있던 사람만 — 길목에 나간 단(`t1104.st` ≠ 'camp') · 은거지 밖을 걷는 몸은 그날 사냥 · 채집 몫이 없다(T1404 회부 7 의 추상을 걷는다).
//      몸 없는 단원(판 자 · 몸 상한 밖)은 장부로 하되 "몸 없음"으로 센다. 짐승 몸 층(T1331 · T1393)에서 도적 몸이 실제로 사냥하는 길은 이 카드에 없다(회부).
//   ③ 직업 · 크기 규칙은 그대로 — 사냥 · 채집 자리 · 산출은 ㉡ 식 · 떠남은 ㉢ 문(비축 0 열흘 · 그 땅이 먹이는 수를 넘는 사람) 그대로.
const T1460_DEN_LAND = _t2027Env('T1460_DEN_LAND', '1') === '1';   // ★[T2027] 켬 기본 · `=0` 끔
// ★★[T1469 2026-11-23 · S15 · ★재민 11-23 판정 82 "나" · T1404 회부 6] **도적 소굴은 털 것이 없어지면 옮긴다** — 손잡이 `T1469_DEN_MOVE`(끔 기본 · 끔 = 아래 갈래가 하나도 안 닿는다 = 종전 글자).
//   값 `1` = 털 것 차례 · `feed` = 털 것 차례에서 그 둘레가 단을 다 먹이는 자리 먼저(T1460 둘레 실물 · 없으면 털 것 차례 — 두 팔을 재서 표).
//   ① 때 = 있는 문 그대로(비축 0 이 `BDT_STARVE` 날) — 문이 서면 흩어지기(㉢) · 굶기 전에 먼저 옮길 자리를 찾는다. 이미 한 번 옮긴 단 · 옮길 자리가 없으면 종전 줄(㉢ 또는 굶음).
//   ② 자리 = ㉢ 갈라짐이 고르는 그 함수(`_t1404Where` — 정보 반경 안 털 것 많은 마을부터 그 둘레 숨을 자리 · 지금 자리와 다른 소굴 · 단에서 `BDT_DEN_SEP` 밖).
//   ③ 몸으로 간다 — 단원 몸이 다 걷는다(T1104 걸음 문 · 길 찾기 그대로) · 단은 길 위 장부(`S.ROAD`)에 있다가 닿는 날 선다(몸 없는 판 = 걸음 날 수만큼 뒤).
//   ④ 옛 은거지에는 짐 더미가 남는다 — 몸마다 제 무기(한 사람 한 자루 — `_t1079Hand`)만 지고 나머지는 그 자리 더미(누구나 줍는다 — 흩어진 단의 더미 그 꼴).
//   ⑤ 단은 그 단이다 — 번호 · 토벌 표적(`_sup`) · 소굴 번호가 따라간다(소굴 자리도 옮긴다). 옛 자리로 오는 토벌대는 빈 은거지를 만난다(그대로 둔다).
const T1469_DEN_MOVE = (_t2027Env('T1469_DEN_MOVE', '1') === '1' || _t2027Env('T1469_DEN_MOVE', '1') === 'feed') ? _t2027Env('T1469_DEN_MOVE', '1') : '';   // ★[T2027] 켬 기본 `1` · `=0` 끔
// ★★[T1533 2026-11-30 · S15 · T1496 회부 2 · 3 · 4 · 5 · ★재민 판정 93 "그래 나"] **도적이 빼앗은 도구는 쓴다 · 떠돌이는 석기를 쥐고 온다 · 길목 ↔ 사냥은 한 저울** —
//   손잡이 `T1533_LOOT_TOOLS`(끔 기본 · `'1'` 만 켬 · 도적 묶음 넷 + `T1460_DEN_LAND` 켬 위에서만 선다 · 끔 = 아래 갈래가 하나도 안 닿는다 = 종전 글자). 새 수 0:
//   ① 빼앗은 도구(`tool` · `bronze_tool` · `iron_tool`)는 품목 그대로 단의 짐 — 만난 자리 더미(T1459 `_t1459Add` 그 줄) → 몸이 걸어와 진다(`_t1459Go` · `_t1459PickDay`) →
//      몸마다 있는 상한(`carry.js CAP_KG`)까지(`t1104Load` = `_warLootLoad` 그 함수) · 못 진 것은 그 자리 존 땅 꾸러미(`t1459Ground` — 누구나 줍는다) · 은거지에 닿으면 도구는 더미에 ·
//      먹을 것 · 그 밖의 것(무기 · 갑옷 포함 — `T521_GANG_ARMS` 끔)은 장물아비 환산(`_t1459Fence` 그 식).
//   ② 무엇을 먼저 지나 = 한 kg 의 값 차례(`_t1533Lots`) — 값 단위 = 단의 먹을 것. 먹을 것 · 잡화 = 장물 몫(`BDT_FENCE_*`) × 지금 먹을 것 한계값 λ(로그 효용 — 1/비축 · 가득 찬 더미 = 1 ·
//      하루 몫을 더해 0 에서도 유한 · 굶을수록 연속으로 오른다) · 도구 = max(쓸 값, 장물 값) — 쓸 값 = 그 단 땅에서 사냥꾼 자리가 비어 있는 몫까지 econ 식(`_t1404Plan`)의
//      한계 먹을 것 × 석기 수명(1 ÷ econ `DAILY_TOOL_WEAR_PER_OTHER`) · 그 밖의 도구는 장물 값(기회비용).
//   ③ 닳음 = econ 마을 도구 그 규칙 — 그날 사냥꾼(도구 쓰는 일꾼) 수 × `DAILY_TOOL_WEAR_PER_OTHER` 를 석기에서 · 청동 · 철은 안 닳는다(econ 그대로) · 0 이면 맨손 등급(`_t1404ToolF`).
//   ④ 떠돌이 석기(판정 93) — 소굴에서 단이 서는 그날(원천 ③ "황야") 세계 산 마을들의 `석기 ÷ 도구 쓰는 일꾼` 가운데 값(한 사람 한 자루 — econ `min(일꾼, 석기)` 그 꼴)만큼 사람마다 석기를 쥐고 온다(청동 · 철 0).
//   ⑤ 사냥 층(T1496 회부 2 ㉰) — 단의 사냥꾼은 곁 마을 사냥터를 같이 깎는다: 장부 세계 = 은거지에서 가장 가까운 장부 칸(호스트 `t1533Hunt` → `huntTakeAt` 그 문) · 몸 세계(`T1331_BEAST_BODY`) =
//      마을 사냥꾼 하루 규칙(`beast-body.hunt` 그 문)으로 곁 무리터의 몸. 단 땅의 짐승 = 그 마을 사냥터의 남은 몫(마을 14일 부존 식이 낸 `land.game ÷ 처음` · 몸 세계 `gameRatio`)만큼(끝없는 숲 0).
//   ⑥ 길목 ↔ 사냥(T1496 회부 3) — 단원 하루의 쓸 양: 은거지에 남아 사냥 · 채집할 사람 수 q 를 한계편익 = 한계비용으로 — 편익 = econ 식의 q 번째 사람 몫(`_t1404Plan` 차 · 사람 사이 선형) ·
//      비용 = 길목에 선 사람 한 명의 기대 몫(지난 털이의 값 × 그 단이 본 통행 흐름(기억 × (1 − `BDT_RISK_DK`)) ÷ 길목에 선 사람 수). 몸은 쪼갤 수 없으니 q 를 날마다 쌓아(`acc`) 몸 하나치가 차면 한 사람이 남는다(나간다).
//      털어 본 적 없는 단 = 종전(다 길목).
// ★[T1556 2026-12-03 · S15 · T1533 회부 1 · 2] 손잡이 값을 셋으로 가른다 — `tools`(빼앗은 도구 ①②③) · `scale`(길목 ↔ 사냥 저울 · 사냥 층 ⑤⑥) · `drifter`(떠돌이 석기 ④) · 쉼표로 여럿 · `1` = 셋 다(= 종전 `1` 그 글자) · 그 밖의 값 · 없음 = 끔.
const T1533_GATE = T1404_RAID_LURK && T1404_DEN_ROUTE && !!T1404_GANG_FORAGE && T1404_GANG_SIZE && T1460_DEN_LAND && !!process.env;
const T1533_PARTS = (() => { const v = T1533_GATE ? String(process.env.T1533_LOOT_TOOLS || '') : ''; if (v === '1') return new Set(['tools', 'scale', 'drifter']); return new Set(v.split(',').map((s) => s.trim()).filter((s) => s === 'tools' || s === 'scale' || s === 'drifter')); })();
const T1533_LOOT_TOOLS = T1533_PARTS.size > 0;   // 한 갈래라도 켜면 켬(칸 · 증인) — 갈래마다 아래 셋이 따로 가른다
const T1533_P_TOOLS = T1533_PARTS.has('tools'), T1533_P_SCALE = T1533_PARTS.has('scale'), T1533_P_DRIFT = T1533_PARTS.has('drifter');
const T1533_TOOLS = new Set(['tool', 'bronze_tool', 'iron_tool']);
function _t577Hash(name) { let h = 0; const s = String(name || ''); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h >>> 0; }
function _bdtOpenDay(vil) {   // 이 마을의 보호기가 끝나는 날(끔이면 모두 BDT_MIN_DAY — 종전) · ★[T984] 이 날부터 그 마을이 해체 · 절망 이탈 문을 탄다(소굴 습격은 이 날과 무관)
  if (!T577_RAMP) return BDT_MIN_DAY;
  const key = T1187_NAME_FREE ? (vil ? ((vil.ccx | 0) + ',' + (vil.ccy | 0)) : '') : (vil && vil.name);   // ★[T1187] 켬 = 마을 자리(가운데 칸)로 흩는다 — 이름 무관
  return BDT_MIN_DAY + Math.floor(denRng(_t577Hash(key) % 100003, 577) * BDT_MIN_DAY);
}
// ★[T1187 2026-11-06 · 손잡이 `T1187_NAME_FREE`(econ 과 같은 손잡이 · 기본 끔)] 보호기 끝 날을 마을마다 흩는 열쇠 — 종전 = 마을 이름 해시(이름을 바꾸면 그 마을의 해체 · 이탈 문 여는 날이 바뀐다).
//   켬 = 마을 가운데 칸(ccx · ccy — 땅의 자리 · 같은 해시 · 같은 흩는 폭). 자리가 바뀌면(T1178 재배치) 그 자리로 다시 흩는다.
// ★★[T765 2026-10-15 · 세션1 · 추상 가2 F8 · 캐논 "몸 XOR 일괄 · 소멸 · 생성 금지"] **후보는 몸으로 걸어가 붙는다** — 손잡이 `T577_CAND_WALK=1` 안에서만.
//   종전 켬(T577 ⓐ + T590): 해체 그 순간 남은 사람의 econ 항목을 받는 마을 econ 에 **한꺼번에** 넣었다(일괄). 몸은 따로 하루 2명씩
//   (`POP_SYNC_PER_DAY`) 그 마을까지 걸었고, 닿으면 **거둬졌다**(소멸) — 받는 마을은 econ 수를 따라 집 앞에 **새 몸**을 세웠다(생성).
//   한 사람이 받는 마을 econ 에도(먹고 · 일하고) 길 위 몸에도 있었다.
//   이제: 남은 사람은 econ 에서 빠져 **길 위 장부**(`S.WALK` — 캐러밴 inbound 그 자리 · 보고/T577 §3-ⓐ 가 그린 그 꼴)에 든다.
//   몸은 그 자리에서 같이 떠난다(호스트 `t765Depart` — 명부 뒤에서 · 줄 선 까닭 몫은 남긴다 · 몸이 모자라면 장부만).
//   닿는 날 = 몸 걸음 장부 그대로(T681 ③: 하루 걸음 = 존 걸음 × 하루 길이 · 길 = 두 마을 교역로) — 그날 받는 econ 에 붙고(종전 두 줄 그대로),
//   걷던 몸은 그 마을 주민이 된다(호스트 `t765Join` — 출생 자리 `spawnOneNpc` 를 그 몸이 받는다 · 새 몸 0 · 거둠 0).
//   새 수 0 · 영속 = 도적 저장 줄(`walk` — 켬에서 장부가 있을 때만 칸이 선다) · 손잡이를 끈 채 다시 뜨면 남은 장부는 다음 하루에 그 마을에 붙는다(종전 켬 꼴).
function _t765Arrive(day) {   // 길 위 장부 — 닿은 사람을 받는 마을 econ 에 붙이고 몸을 주민으로(차례 = 떠난 차례)
  if (!S.WALK.length) return 0;
  let n = 0;
  const _life = _t1080On();   // ★[T1080 · T1108] 켬 — 길 위 하루(제 짐 먹기 · 늙기 · 받는 마을이 걷는 사이 해체 · 빔이면 다시 고르기)가 걷는 사람 모두(해체 남은 사람 · T1079 해산 몸)에 같다
  for (let i = 0; i < S.WALK.length; i++) {
    const w = S.WALK[i];
    if (_life && (T577_WALK || w.t1079 || w.t1075) && w.lastDay != null && w.lastDay < day) {   // 길 위 칸이 선 장부만(떠날 때 켬이었던 줄 — `_walkLife`)
      if (_walkRoadDay(w, day)) { S.WALK.splice(i--, 1); continue; }   // 짐이 떨어져 굶어 죽었다 — 어느 마을에도 안 붙는다(몸은 그 자리에 눕는다)
    }
    if ((T577_WALK || w.t1079 || w.t1075) && !(w.ppd > 0 && (day - w.d0) * w.ppd >= w.len - 0.5)) continue;   // 아직 길 위(걸음 장부 · `_t681Day` 의 그 닿음 식) · ★[T1079] 해산 몸의 주민 걷기도 이 식(끔 = `w.t1079` 없음)
    const to = S.host.villages.find((v) => v.dbId === w.to);
    if (!to || !to.econ) continue;
    if (w.t1075 && !w.t1342Home && S.host.t1342Full && S.host.t1342Full(to)) {   // ★[T1342] 문 앞 — 받는 마을이 오늘 제 K 를 넘었다 → 떠난 마을로 걸어 돌아간다(호스트 `t1342Full` · 끔 = 언제나 false)
      const rr = S.host.t1342Home(w, day);
      if (rr) { w.t1342Home = 1; w.from = w.to; w.to = rr.to; w.d0 = day; w.len = rr.len; S.stats.t1342Back = (S.stats.t1342Back || 0) + 1; continue; }   // 집이 해체 · 빔이면 종전대로 든다
    }
    if (w.lastDay != null && S.host.t1080Arrive) S.host.t1080Arrive(w, to);   // ★[T1080] 남은 제 짐은 받는 마을 곳간에
    if (w.t1079) { _t1079Arrive(w, to, day); S.WALK.splice(i--, 1); continue; }   // ★[T1079 ④] 해산한 도적이 마을에 닿았다(아래 종전 두 줄 · 붙기 문을 같이 쓴다)
    const npc = w.npc;
    if (w.lastDay == null && npc && Number.isFinite(npc.age) && day > w.d0) npc.age += (day - w.d0) / 365;   // ★[T1080] 길 위 칸이 선 줄은 날마다 늙었다(`_walkRoadDay` — 두 번 늙기 0)   // ★[T1049 ④] 길 위에서도 늙는다 — econ 하루 늙기(`economy-sim.js` `n.age += 1 / 365`)를 걸은 날 수만큼(장부 안은 econ 밖이라 종전엔 그 날들이 빠졌다 · 새 수 0)
    if (w.t1342Seen && S.host.t1342Tell) S.host.t1342Tell(w, to);   // ★[T1342] 문 앞에서 돌아온 사람 — 본 것을 집 마을에 전한다(끔 = 칸 없음 · 안 불림)
    if (w.t1641) _t1641Join(w);   // ★[T1641 ③] 길 위 허기 그대로 받는 마을 사람이 된다
    if (w.t1641) { const E = _t1641E(); if (E && typeof E.t1652Arrived === 'function') E.t1652Arrived(npc, to.econ, day); }   // ★[T1652] 닿은 날 · 들은 몫 대 닿은 날 몫(계측 칸)
    _econJoin(to, npc);
    if (to.econ._banditized) S.stats.t765IntoDis = (S.stats.t765IntoDis || 0) + 1;   // 걷는 사이 받는 마을도 해체됐다(그래도 그 마을에 붙는다 · 표에만)
    const joined = S.host.t765Join ? S.host.t765Join(w.pid, to, w.npc) : false;
    S.stats.t765Arrive = (S.stats.t765Arrive || 0) + 1;
    if (joined) S.stats.t765Joined = (S.stats.t765Joined || 0) + 1;
    const g = S.t765Rows && S.t765Rows.find((r) => r.d0 === (w.dep != null ? w.dep : w.d0) && r.fromId === w.from && r.toId === (w.to0 != null ? w.to0 : w.to));
    if (g) { g.arrived = (g.arrived || 0) + 1; g.joined = (g.joined || 0) + (joined ? 1 : 0); g.day1 = day; if (w.to0 != null && w.to0 !== w.to) g.rerouted = (g.rerouted || 0) + 1; }
    S.WALK.splice(i--, 1); n++;
  }
  if (n) log(day, `후보 ${n}명이 걸어서 닿았다 — 받는 마을 econ 에 붙음(길 위 남은 ${S.WALK.length}명) [T765]`);
  return n;
}
function _infoR(host) { return (host.world.infoRange || 400) / 2.5; }   // 절망 이탈이 단을 아는 반경(셀 · 종전 글자 그대로 한 자리로 — ★[T1079] 해산 남은 사람 합류가 같이 쓴다)
function _econJoin(to, npc) {   // 받는 마을 econ 에 사람 하나가 붙는다(종전 `_t765Arrive` 두 줄 그대로 · ★[T1079] 해산 몸의 주민 되기가 같이 쓴다)
  to.econ.npcs.push(npc);
  if (to.econ.counts && npc && npc.currentJob) to.econ.counts[npc.currentJob] = (to.econ.counts[npc.currentJob] || 0) + 1;
}
function _nearLive(vil, cx, cy) {   // 가장 가까운 산 마을(해체 표 없는 곳) — T577 ⓐ 받는 마을 그 셈 · ★[T1078] 해산 몸이 걸어갈 마을도 이 셈(사본 0)
  let best = null, bd = 1e18;
  for (const v of S.host.villages) {
    if (v === vil || !v.econ || !v.econ.npcs.length || v.econ._banditized) continue;
    const d = Math.hypot(v.ccx - cx, v.ccy - cy);
    if (d < bd) { bd = d; best = v; }
  }
  return { best, bd };
}
// ★★[T1080 · T1108] **걷기 문 하나** — 길 위 장부(`S.WALK`)에 드는 사람은 모두 이 셋을 지난다(사본 0):
//   ⓐ `_walkLife(day, to, pack, why)` — 떠나는 그 순간 길 위 칸(떠난 날 · 처음 받는 곳 · 제 짐 · 허기 · HP · 마지막 하루 · 까닭) · 끔 = {} (종전 줄 그대로)
//   ⓑ `_walkRoadDay(w, day)` — 길 위 하루(`_t765Arrive` 머리): 가던 마을이 해체 · 빔이면 지금 자리에서 다시 고르고(호스트 `t1080Reroute`) ·
//      늙고 제 짐에서 먹고 굶주림 사다리(호스트 `t1080RoadDay`) · 굶어 죽으면 true
//   ⓒ 닿으면 남은 짐 → 받는 곳간(호스트 `t1080Arrive` — `_t765Arrive`)
//   쓰는 자리: 해체 남은 사람(`walkToVillage` ← `_t577Walk`) · T1079 해산 몸(`_t1079Home`) · T1075 불행 이탈(`walkToVillage` ← `_t1075Leave` · 표지 `t1075` · ★[T1109]).
//   켬 = `T1080_ROAD_LIFE`(호스트 · 켬 기본) — 바깥 손잡이(`T577_CAND_WALK` · `T1079_BANDIT_CAMP`)가 꺼져 있으면 장부가 안 차니 한 번도 안 불린다.
function _t1080On() { return !!(S.host && S.host.t1080On && S.host.t1080On() && S.host.t1080Pick && S.host.t1080RoadDay); }
function _walkLife(day, to, pack, why) { return _t1080On() ? { dep: day, to0: to, pack: pack || {}, h: 100, hp: 100, lastDay: day, why } : {}; }
// ★[T1641 ③] 길 위 몸 = 굶던 그 몸 — 빚 → 길 위 허기 · HP(econ `t1641RoadStart` — T1197 거울의 역) · 닿으면 그 허기 그대로 빚으로(`_t765Arrive`)
function _t1641E() { try { return require('../sim/economy-sim'); } catch (e) { return null; } }
function _t1641Road(npc, life) { const E = _t1641E(); if (!life || !E || typeof E.t1641RoadStart !== 'function') return { t1641: 1 }; const r = E.t1641RoadStart(npc); return { t1641: 1, h: r.h, hp: r.hp, roadHp: r.hp }; }
function _t1641Join(w) { const E = _t1641E(); if (!w.npc || !E || typeof E.t1641Arrive !== 'function') return; E.t1641Arrive(w.npc, w._st && w._st.h != null ? w._st.h : w.h, w.roadHp != null ? w.roadHp : w.hp); }
function _walkRoadDay(w, day) {
  w.lastDay = day;
  const to0 = S.host.villages.find((v) => v.dbId === w.to);
  if (!to0 || !to0.econ || !(to0.econ.npcs.length > 0) || to0.econ._banditized) {   // 가던 마을이 해체 · 빔 — 지금 자리에서 길 거리로 다음 마을
    const rr = S.host.t1080Reroute(w, day);
    if (rr) { w.to = rr.to; w.d0 = day; w.len = rr.len; w.rr = (w.rr || 0) + 1; S.stats.t1080Reroute = (S.stats.t1080Reroute || 0) + 1; }
  }
  const ctxV = S.host.villages.find((v) => v.dbId === w.to) || S.host.villages.find((v) => v.dbId === w.from);
  if (S.host.t1080RoadDay(w, day, ctxV)) {
    S.stats.t1080Dead = (S.stats.t1080Dead || 0) + 1;
    if (w.t1079) { const st = _t1079St(); st.roadDead = (st.roadDead || 0) + 1; if (w.pid != null) _t1079Carry().delete(w.pid); }
    const g = !w.t1079 && S.t765Rows && S.t765Rows.find((r) => r.d0 === w.dep && r.fromId === w.from && r.toId === w.to0);
    if (g) { g.dead = (g.dead || 0) + 1; g.deadDay = day; }
    log(day, `길 위 ${w.t1079 ? '해산한 도적' : '후보'} 1명이 굶어 죽었다(떠난 지 ${day - (w.dep != null ? w.dep : w.d0)}날 · ${w.pid != null ? '몸이 그 자리에 누움' : '몸 없음'}) [T1080]`);
    return true;
  }
  S.stats.t1080RoadDays = (S.stats.t1080RoadDays || 0) + 1;
  return false;
}
function _t577Walk(vil, day) {   // ⓐ 남은 사람 → 가장 가까운 산 마을(해체 표 없는 곳 우선) · econ 항목 이동
  const e = vil.econ; if (!e || !e.npcs.length) return 0;
  return walkToVillage(vil, e.npcs.slice(), day, 'dissolve');
}
// ★★[T1075 ④ · ★[T1109] 걷기 문 하나 위로] 불행 이탈 한 사람 — econ 이 고른 사람(가장 젊은 자유민)이 **몸으로** 이웃 마을까지 걷는다.
//   문은 해체 남은 사람과 같은 `walkToVillage`(받는 마을 고르기 · 명부에서 빼기 · 제 짐 · 몸 걷기 · 길 위 하루 · 저장 줄 하나) · 까닭 'unhappy' · 장부 표지 `t1075`.
//   몸 문(`t765Depart`)이 없거나 받을 마을이 없으면 0 — econ 은 그 사람을 그대로 둔다(순간이동 0 · 소멸 0).
function _t1075Leave(econV, npc, day, destE) {   // econ 이 그날(`day`)을 준다 · ★[T1641] destE = econ 이 MB = MC 로 고른 받는 마을(econ) — 있으면 행복 · 4일 · 곳간 문을 안 탄다
  if (!S.host || !S.host.t765Depart) return false;
  const vil = S.host.villages.find((x) => x.econ === econV); if (!vil) return false;
  if (destE && S.host.t1641On && S.host.t1641On()) {   // ★[T1641] 켬 — 길은 econ 이 행렬 · 교역로가 있는 곳만 골랐다(호스트 `t1641Lag`) · 걷기 문 하나 그대로
    const to = S.host.villages.find((x) => x.econ === destE); if (!to || !to.econ || to.econ._banditized) return false;
    vil._t1641Walk = 1;
    try { return walkToVillage(vil, [npc], day != null ? day | 0 : (S.host.world ? S.host.world.day | 0 : 0), 'unhappy', null, to) > 0; } finally { vil._t1641Walk = 0; }
  }
  if (T1391_UB === 'all') return _t1391Bandit(vil, npc, day != null ? day | 0 : (S.host.world ? S.host.world.day | 0 : 0), 'all');   // ★[T1391] `all` = 받는 곳을 안 고르고 도적(끔 = 이 줄 무동작)
  const _hOf = (x) => (x && x.econ && x.econ.lastStats && typeof x.econ.lastStats.happiness === 'number') ? x.econ.lastStats.happiness : null;
  const _heard = !!(S.host.t1312On && S.host.t1312On());   // ★[T1312] 켬 = 받는 곳 고르기가 들은 행복(T7 도달 일수 앞)으로 이미 걸렀다 — 받는 마을 **오늘** 행복을 다시 읽지 않는다(소식 텔레포트 0)
  const accept = (T1134_HAPPY_TARGET && !_heard) ? (to) => { const a = _hOf(vil), b = _hOf(to); return a != null && b != null && b > a; } : null;   // ★[T1134] 더 행복한 마을만
  //   ★[T1147] 받는 곳 = 둘레 여럿(교역로 4일 안) 중 더 행복하고 받을 자리가 있는 곳(호스트 `t1147Pick` · 없으면 아무도 안 떠난다)
  const dest = (T1134_HAPPY_TARGET && S.host.t1147Pick) ? S.host.t1147Pick(vil) : undefined;
  if (dest === null) return T1391_UB === 'nohome' ? _t1391Bandit(vil, npc, day != null ? day | 0 : (S.host.world ? S.host.world.day | 0 : 0), 'nohome') : false;   // ★[T1391] `nohome` = 받는 곳이 없는 사람만 도적(끔 = 종전 false — 제 마을에 남는다)
  //   ★[T1324] 받는 곳이 이웃 존 마을(호스트 고르기가 들은 줄로 골랐다 — 손잡이 `T1324_XZ_MIGRATE` 켬에서만 나온다)이면 경계 칸까지 걷는 이웃 존 이주 문(호스트 `t1324Depart`)
  if (dest && dest._t1324) return !!(S.host.t1324Depart && S.host.t1324Depart(vil, npc, dest, day != null ? day | 0 : (S.host.world ? S.host.world.day | 0 : 0)));
  return walkToVillage(vil, [npc], day != null ? day | 0 : (S.host.world ? S.host.world.day | 0 : 0), 'unhappy', accept, dest) > 0;
}
// ★[T1391] 불행한 사람 → 도적(머리글 `T1391_UB` 줄) — 반환 true = 명부에서 빠졌다(단 · 모이는 단의 사람) · false = 그 사람은 제 마을에 남는다(아무것도 안 바꾼다)
function _t1391St() { return S.stats.t1391 || (S.stats.t1391 = { all: 0, nohome: 0, join: 0, joinWait: 0, found: 0, formed: 0, waitStarve: 0, waitGone: 0, noCamp: 0, noWalk: 0, rich: 0, richHome: 0, richFall: 0 }); }   // 켬에서만 칸이 선다
function _t1391Log(o) { if (!S.t1391Log) S.t1391Log = []; S.t1391Log.push(o); S.t1391LogN = (S.t1391LogN || 0) + 1; if (S.t1391Log.length > 4000) S.t1391Log.splice(0, S.t1391Log.length - 4000); }   // 관찰기 줄(비영속 · 셈은 `stats.t1391` · 쌓인 줄 수 `t1391LogN` — 앞이 잘려도 관찰기가 새 줄만 읽는다)
function _t1391Take(e, at) {   // 명부에서 그 사람을 뺀다(절망 이탈 · `walkToVillage` 그 두 줄)
  const npc = e.npcs.splice(at, 1)[0];
  if (e.counts && npc && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
  return npc;
}
function _t1391Bandit(vil, npc, day, arm) {
  const e = vil && vil.econ, host = S.host;
  if (!e || !npc) return false;
  if (e.npcs.indexOf(npc) < 0) return false;
  const st = _t1391St(), infoR = _infoR(host), age = Number.isFinite(npc.age) ? +npc.age.toFixed(2) : null;
  let bg = null, bd = 1e18, br = null;   // 정보 반경 안 가장 가까운 단 — 선 단(`GANGS`) · 모이는 단(`ROAD` 표지 t1391)
  for (const g of S.GANGS) { const d = Math.hypot(g.camp.cx - vil.ccx, g.camp.cy - vil.ccy); if (d < bd) { bd = d; bg = g; br = null; } }
  for (const r of S.ROAD) if (r.t1391) { const d = Math.hypot(r.g.camp.cx - vil.ccx, r.g.camp.cy - vil.ccy); if (d < bd) { bd = d; bg = r.g; br = r; } }
  if (bg && bd <= infoR && !br) {   // ⓐ 선 단 — 절망 이탈 그 길(`daily` ② 줄 그대로 · 고른 사람만 다르다)
    if (host.t1302Prepare) host.t1302Prepare(vil);   // 그날 난 사람이면 그 몸부터(`walkToVillage` 그 줄)
    _t1391Take(e, e.npcs.indexOf(npc));
    bg.n++;
    if (T1079_CAMP) (bg.npc1079 || (bg.npc1079 = [])).push(npc);
    if (host.noteBodyExit) { if (T1078_ALL) host.noteBodyExit(vil, 'desert', 1, bg.camp, null, bg.id); else host.noteBodyExit(vil, 'desert', 1, bg.camp); }
    st[arm]++; st.join++;
    _t1391Log({ day, v: vil.name, arm, k: 'join', gid: bg.id, n: bg.n, d: Math.round(bd), age });
    log(day, `${vil.name} 불행 1명 → 도적단#${bg.id}(${bg.n}명 · ${Math.round(bd)}셀)에 든다 [T1391 ${arm}]`);
    return true;
  }
  if (!(T1039_WALK && host.t1039Depart)) { st.noWalk++; return false; }   // 걸어 서는 단 문이 없는 판(종전 해체 문 `spawn`) — 남는다
  if (bg && bd <= infoR && br) {   // ⓐ 모이는 단 — 한 사람 더(해체가 단을 세우는 그 문 · 몸은 은거지로 걷는다)
    const g = br.g;
    if (host.t1302Prepare) host.t1302Prepare(vil);
    _t1391Take(e, e.npcs.indexOf(npc));
    g.n++; g.food = (+g.food || 0) + 6;   // 결성 비축 한 사람 몫(`formGang` 의 `size * 6`)
    if (T1079_CAMP) (g.npc1079 || (g.npc1079 = [])).push(npc);
    const L = host.t1039Depart(vil, g.camp, 1);
    if (T1078_ALL) for (const pid of L.pids) { const p = host.players.get(pid); if (p) p._bdtGid = g.id; }
    br.pids = (br.pids || []).concat(L.pids);
    (br.mem || (br.mem = [])).push({ d0: day, len: L.len });   // 이 사람이 떠난 날 · 길 — 셋째가 닿는 날 단이 선다(`_t1039Arrive`)
    st[arm]++; st.joinWait++;
    _t1391Log({ day, v: vil.name, arm, k: 'joinWait', gid: g.id, n: g.n, d: Math.round(bd), age });
    log(day, `${vil.name} 불행 1명 → 모이는 도적단#${g.id}(${g.n}명 · ${g.home})으로 걷는다 [T1391 ${arm}]`);
    return true;
  }
  const C = _t1391Camp(vil, day);   // ⓑ 새 단 — 해체 단 자리 고르기(제 마을 둘레 · `T1391_DEN_RICH` 켬 = 정보 반경 안 가장 털 것 많은 마을 둘레)
  if (!C.camp) { st.noCamp++; log(day, `${vil.name} 불행 1명 — 은거지 후보 없음(남는다) [T1391 ${arm}]`); return false; }
  if (host.t1302Prepare) host.t1302Prepare(vil);
  _t1391Take(e, e.npcs.indexOf(npc));
  const g = { id: S.seq++, camp: C.camp, n: 1, food: 6, zero: 0, born: day, home: vil.name, why: `불행(T1391 ${arm})`, lootN: 0, lastLoot: day, den: null, _sup: null, _supKill: 0, walk: 1 };
  if (T1079_CAMP) g.npc1079 = [npc];
  const L = host.t1039Depart(vil, C.camp, 1);
  if (T1078_ALL) for (const pid of L.pids) { const p = host.players.get(pid); if (p) p._bdtGid = g.id; }
  S.ROAD.push({ g, vid: vil.dbId, d0: day, len: L.len, ppd: L.ppd, pids: L.pids, t1391: 1, mem: [{ d0: day, len: L.len }] });
  st[arm]++; st.found++;
  _t1391Log({ day, v: vil.name, arm, k: 'found', gid: g.id, n: 1, camp: [C.camp.cx, C.camp.cy], rich: C.rich || null, loot: C.loot != null ? +C.loot.toFixed(1) : null, age });
  log(day, `${vil.name} 불행 1명 → 새 도적단#${g.id} 은거지(${C.camp.cx},${C.camp.cy})${C.rich ? ` — ${C.rich} 곁(털 것 ${C.loot.toFixed(0)})` : ''}로 걷는다 · 셋이 모이면 선다 [T1391 ${arm}]`);
  return true;
}
function _t1391Wait(day) {   // 모이는 단(서기 전)의 하루 — 단 유지비 · 굶주림 줄 그대로(`daily` 유지비 줄의 수 · 그 차례 · 선 단처럼 n 전부)
  const st = _t1391St();
  for (let i = 0; i < S.ROAD.length; i++) {
    const r = S.ROAD[i]; if (!r.t1391) continue;
    const g = r.g;
    g.food = Math.max(0, (+g.food || 0) - g.n * BDT_UPKEEP);
    if (g.food <= 0) g.zero = (g.zero || 0) + 1; else g.zero = 0;
    if (g.zero >= BDT_STARVE) {
      g.n--; g.zero = Math.max(0, g.zero - 5); st.waitStarve++;
      if (g.npc1079 && g.npc1079.length > Math.max(0, g.n)) g.npc1079.length = Math.max(0, g.n);
      const pid = r.pids && r.pids.length ? r.pids.pop() : null;
      if (pid != null) { if (T1078_ALL) _t1078Die(g, pid, 'starve'); else despawnBody(pid); }
      _t1391Log({ day, v: g.home, k: 'waitStarve', gid: g.id, n: g.n });
      log(day, `모이는 도적단#${g.id} 굶주림 이탈 1명(${g.n}명 남음 · ${g.home}) [T1391]`);
    }
    if (g.n <= 0) { S.ROAD.splice(i--, 1); st.waitGone++; _t1391Log({ day, v: g.home, k: 'waitGone', gid: g.id }); }
  }
}
function _t1391Here(r, day) {   // 모이는 단에서 은거지에 닿은 사람 수(든 차례 앞 n 명 · 사람마다 T765 닿음 식 — 준 사람은 맨 뒤부터)
  let k = 0; const m = (r.mem || []).slice(0, Math.max(0, r.g.n));
  for (const q of m) if (r.ppd > 0 && (day - q.d0) * r.ppd >= q.len - 0.5) k++;
  return k;
}
function _t1391Form(r) {   // 증인 — 셋째가 닿는 날(지금 사람으로 · 셋 전이면 null)
  const m = (r.mem || []).slice(0, Math.max(0, r.g.n)); if (m.length < BDT_GMIN || !(r.ppd > 0)) return null;
  const a = m.map((q) => q.d0 + Math.max(0, Math.ceil((q.len - 0.5) / r.ppd))).sort((x, y) => x - y);
  return a[BDT_GMIN - 1];
}
// ★[T1391 덧붙임] 새 단 은거지 — 끔 = 종전 자리(제 마을 둘레 `campSpot`) · 켬 = 정보 반경 안 가장 털 것이 많은 마을 둘레(없으면 종전 자리)
function _t1391Val(res, amt) { return amt > 0 ? amt * ((res === 'food' || res === 'fish' || res === 'meat' || res === 'cooked_food' || res === 'vegetable') ? BDT_FENCE_F : BDT_FENCE_G) : 0; }   // 장물 환산(`onBanditLoot` 그 식)
function _t1391Loot(world, v) {   // 털 것 = 곳간 + 그 마을이 끝인 캐러밴 짐(실은 짐 · 귀환 짐)
  const e = v.econ; let a = 0;
  for (const r of Object.keys(e.storage || {})) a += _t1391Val(r, +e.storage[r] || 0);
  for (const c of (world && world.caravans) || []) {
    if (c._done || (c.from !== e && c.to !== e)) continue;
    if (c.basket) { for (const it of c.basket) a += _t1391Val(it.res, +it.amt || 0); } else if (c.giveRes) a += _t1391Val(c.giveRes, +c.giveAmt || 0);
    if (c.state === 'inbound' && c._returningRes) a += _t1391Val(c._returningRes, +c._returningAmt || 0);
  }
  return a;
}
function _t1391Camp(vil, day) {
  if (!T1391_DEN_RICH) return { camp: campSpot(vil.ccx, vil.ccy) };
  const st = _t1391St(), R = _infoR(S.host);
  let best = null, bv = -1;
  for (const v of S.host.villages) {
    if (!v.econ || !v.econ.npcs.length || v.econ._banditized) continue;
    if (Math.hypot(v.ccx - vil.ccx, v.ccy - vil.ccy) > R) continue;   // 정보 반경 밖 마을은 모른다
    const a = _t1391Loot(S.host.world, v);
    if (a > bv) { bv = a; best = v; }
  }
  const camp = best ? campSpot(best.ccx, best.ccy) : null;
  if (camp) { st.rich++; if (best === vil) st.richHome++; return { camp, rich: best.name, loot: bv }; }
  st.richFall++;
  return { camp: campSpot(vil.ccx, vil.ccy) };
}
//   people = 그 마을 econ 명부에 지금 있는 사람 객체들(받는 마을을 고른 뒤에만 명부에서 뺀다 — 갈 곳이 없으면 아무것도 안 바꾸고 0).
//   켬 = 받는 마을은 길 거리(거리행렬 · 호스트 `t1080Pick`) 최근접 · 제 짐(호스트 `t1080Pack`)을 지고 떠난다 · 끔 = T765 그대로(곧은 거리 `_nearLive`).
function walkToVillage(vil, people, day, why, accept, dest) {   // dest = 호스트가 이미 고른 받는 마을(★[T1147] · 없으면 아래 종전 고르기)   // accept(받는 마을) → bool — 있으면 고른 마을이 그 술어를 지나야 떠난다(★[T1134] · 없으면 종전)
  const e = vil && vil.econ; if (!e || !people || !people.length) return 0;
  const unhappy = why === 'unhappy';   // ★[T1075] 불행 이탈 — 몸 문이 있을 때만(아래 몸 없는 옮김 갈래로 안 간다)
  if (unhappy && !S.host.t765Depart) return 0;
  const life = _t1080On();
  let best = null, bd = 1e18;
  if (dest) { best = dest; bd = Math.hypot(best.ccx - vil.ccx, best.ccy - vil.ccy); }
  else if (life) { const P = S.host.t1080Pick([{ vil, off: 0 }], new Set([vil])); if (P) { best = P.vil; bd = Math.hypot(best.ccx - vil.ccx, best.ccy - vil.ccy); } }
  else ({ best, bd } = _nearLive(vil, vil.ccx, vil.ccy));
  if (!best) return 0;
  if (typeof accept === 'function' && !accept(best)) return 0;   // ★[T1134] 받을 곳이 받지 않으면 아무것도 안 바꾼다
  if (S.host.t1302Prepare) S.host.t1302Prepare(vil);   // newborns may emigrate in their birth tick; establish their own bodies first
  const set = new Set(people), moved = [];
  for (let i = e.npcs.length - 1; i >= 0; i--) if (set.has(e.npcs[i])) moved.unshift(e.npcs.splice(i, 1)[0]);
  if (!moved.length) return 0;
  if (S.host.t765Depart) {   // ★[T765] 길 위 장부 — econ 은 닿는 날 붙는다(`_t765Arrive`) · 몸은 지금 같이 떠난다
    for (const npc of moved) if (e.counts && npc && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
    const L = S.host.t765Depart(vil, best, moved.length, moved);
    const t41 = !!(unhappy && vil._t1641Walk);   // ★[T1641] 켬 떠남 — 제 짐은 제 몫(곳간 ÷ 마을 사람 수) · 길 위 몸은 굶던 그 몸
    const PK = life && S.host.t1080Pack ? S.host.t1080Pack(vil, moved.length, t41 ? e.npcs.length + moved.length : undefined) : null;   // ★[T1080] 제 짐(그 곳간 먹을 것을 고르게 · 25kg 까지)
    for (let i = 0; i < moved.length; i++) S.WALK.push(Object.assign({ npc: moved[i], from: vil.dbId, to: best.dbId, d0: day, len: L.len, ppd: L.ppd, pid: L.pids[i] != null ? L.pids[i] : null },
      unhappy ? { t1075: 1 } : {}, _walkLife(day, best.dbId, PK ? PK.bags[i] : null, why), t41 ? _t1641Road(moved[i], life) : {}));
    if (unhappy) {   // ★[T1075] 해체 셈(`t577Walk` · `t765Rows`)과 따로 센다
      S.stats.t1075Leave = (S.stats.t1075Leave || 0) + moved.length;
      if (t41) {   // ★[T1652 바] 켬 떠남도 길 장부에 한 줄(같은 날 · 같은 길이면 그 줄에 더한다) — 닿음 · 길에서 죽음 · 받은 마을을 가린다(끔 = 이 갈래 0)
        const R = S.t765Rows || (S.t765Rows = []), g0 = R.find((r) => r.t1641 && r.d0 === day && r.fromId === vil.dbId && r.toId === best.dbId);
        if (g0) { g0.n += moved.length; g0.bodied += L.pids.length; }
        else R.push({ d0: day, from: vil.name, fromId: vil.dbId, to: best.name, toId: best.dbId, n: moved.length, bodied: L.pids.length, t1641: 1, why,
          cells: Math.round(bd), routeCells: Math.round(L.len / SZ), eta: L.ppd > 0 ? day + Math.ceil(Math.max(0, L.len - 0.5) / L.ppd) : null });
      }
      log(day, `${vil.name} 불행 이탈 ${moved.length}명 → ${best.name}(${Math.round(bd)}셀) [T1075] — 몸 ${L.pids.length} · 길 ${Math.round(L.len / SZ)}셀 · 길 위 장부`);
      return moved.length;
    }
    S.stats.t577Walk = (S.stats.t577Walk || 0) + moved.length;
    (S.t765Rows || (S.t765Rows = [])).push({ d0: day, from: vil.name, fromId: vil.dbId, to: best.name, toId: best.dbId, n: moved.length, bodied: L.pids.length,
      cells: Math.round(bd), routeCells: Math.round(L.len / SZ), eta: L.ppd > 0 ? day + Math.ceil(Math.max(0, L.len - 0.5) / L.ppd) : null,
      ...(life ? { why, packFE: PK ? +PK.fe.toFixed(3) : 0, packKg: PK ? +PK.kg.toFixed(2) : 0 } : {}) });
    log(day, `${vil.name} 해체 뒤 남은 ${moved.length}명 → ${best.name}(${Math.round(bd)}셀) [T577 ⓐ] — 몸 ${L.pids.length} · 길 ${Math.round(L.len / SZ)}셀 · 길 위 장부(닿는 날 econ 에 붙음 · T765)`);
    return moved.length;
  }
  for (const npc of moved) {
    if (e.counts && npc && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
    best.econ.npcs.push(npc);
    if (best.econ.counts && npc && npc.currentJob) best.econ.counts[npc.currentJob] = (best.econ.counts[npc.currentJob] || 0) + 1;
  }
  S.stats.t577Walk = (S.stats.t577Walk || 0) + moved.length;
  if (S.host.noteBodyExit) S.host.noteBodyExit(vil, 'move', moved.length, null, best);   // ★[T590] 몸은 그 마을까지 걷는다(도착 몸은 그 마을 출생이 세운다 — 회부)
  log(day, `${vil.name} 해체 뒤 남은 ${moved.length}명 → ${best.name}(${Math.round(bd)}셀) [T577 ⓐ]`);
  return moved.length;
}
// ★★[T766 2026-10-15 · 재민 "도적을 줄여야 하나?"] **해체 문 손잡이 — `T766_DISSOLVE_INCOMING=1`(기본 끔 = 종전 글자 그대로)**.
//   해체 조건 "식량 < 인구 × 3일치"(`BDT_DIS_FOOD`)의 식량은 곳간만 본다 — **그 마을로 오는 식량**은 안 본다(T727 회부 2).
//   켬: 곳간 식량에 오는 식량을 더해 문턱을 다시 본다(문턱 그대로 · 새 수 0). 오는 식량 = T727 관찰기가 이미 센 두 칸, 식량류(곳간 잣대 넷)만:
//     ⓐ 귀환 중 화물 — `state==='inbound'` · 집(`from`)이 이 마을 · `_returningRes` 가 식량류 → `_returningAmt`
//     ⓑ 장마당 대기 짐 — `_t707` 이 찍힌(정산 전) 캐러밴 · 도착(`to`)이 이 마을 · `giveRes` 가 식량류 → `_t707.give`(정산 때 이 마을 곳간에 든다)
//   끔이면 `_t766Held` 는 한 번도 안 불린다(조건 맨 끝 단락 평가) · 셈(`stats.t766Held`)도 안 선다 = main 바이트.
const T766_INCOMING = typeof process !== 'undefined' && !!process.env && process.env.T766_DISSOLVE_INCOMING === '1';
// ★★[T1143 2026-11-04 · ★재민 11-04 "해체 없도록 하자" · 족보 740] **NPC 마을은 해체 없음** — 손잡이 `T1143_NO_DISSOLVE`(켬 기본 · `=0` 만 끔 = 종전 바이트).
//   켬: 해체 문(아래 `daily` ① — 순감 5 · 곳간 3일치 미만 · 잔존 ≤ 13)을 **NPC 마을(`econ.founder` 없음 — 정본 `village-kin.js` `_isPlayer` 의 거울)** 은 안 탄다.
//     사람 마을(길드 · 창설자)은 종전 그대로 탄다(이 카드 밖). 근거: T1141 반사실 판 — 해체 문을 닫으면 해체된 9마을이 다 800날까지 산다(1 ~ 24명 골짜기 뒤).
//   절망 이탈 문(② · 같은 `daily`)은 손대지 않는다 — 그 문은 `n > BDT_GMIN`(3) 일 때만 1명씩 떠나 마을을 0 으로 못 만든다(문턱 글자가 이미 "마지막 사람들은 안 떠난다").
const T1143_NO_DISSOLVE = !(typeof process !== 'undefined' && !!process.env && process.env.T1143_NO_DISSOLVE === '0');
const T766_FOOD = { food: 1, fish: 1, meat: 1, cooked_food: 1 };   // 곳간 잣대(`daily` 의 fe)와 같은 넷
function incomingFood(world, e) {   // 이 econ 마을로 오는 식량(위 두 칸 · 읽기만)
  let a = 0;
  for (const c of (world && world.caravans) || []) {
    if (c._t707 && c.to === e && T766_FOOD[c.giveRes]) a += c._t707.give || 0;
    if (c.state === 'inbound' && c.from === e && c._returningRes && T766_FOOD[c._returningRes]) a += c._returningAmt || 0;
  }
  return a;
}
function _t766Held(world, vil, fe, n, day) {   // 켬 전용 — 오는 식량을 더하면 문턱을 넘나(넘으면 오늘 해체 안 함)
  const inc = incomingFood(world, vil.econ);
  if (!(fe + inc >= n * BDT_DIS_FOOD)) return false;
  S.stats.t766Held = (S.stats.t766Held || 0) + 1;
  log(day, `${vil.name} 해체 보류 — 곳간 ${fe.toFixed(1)} + 오는 식량 ${inc.toFixed(1)} ≥ ${n}명×${BDT_DIS_FOOD}일 [T766]`);
  return true;
}
// ★[T521] 단이 실물로 드는 품목 — econ 재화 이름 그대로(무기·갑옷·도구 셋 · 새 이름 0)
const ARMS_RES = new Set(['weapon', 'armor', 'tool', 'iron_tool', 'bronze_tool']);
function _t521On() { return typeof process !== 'undefined' && !!process.env && process.env.T521_GANG_ARMS === '1'; }
function armsHeld(g) { const w = (g && g.arms && g.arms.weapon) || 0; return Math.min(Math.max(0, g ? g.n | 0 : 0), w); }   // 손 = 한 사람 한 무기 // 테스트 전용(헤더 주석) — 운영 무설정
// ★★[T748 2026-10-14 · 손잡이 `T732_MOMENT_LOT` · ★[T778] 켬 기본(`=0` 끔) 안 — 끄면 이 파일은 곳간 장부를 싣지도 않는다(바이트 같음)] **갱 비축에도 로트가 있다.**
//   장물아비 환산 몫은 그 순간 얻은 것(장물아비가 내준 식량) · 결성 비축은 그 순간(씨앗) · 유지비는 오래된 것부터 — 줄은 `granary-lots` 의 갱 줄(몸 밖 · 갱 객체 칸 0).
//   토벌(T476)의 소굴 어댑터가 이 줄을 곳간처럼 뗀다(노획 레코드째 · 소굴 토벌 노획이 레코드 없는 줌이던 길 · T732 §2 끝 표).
const _T748_ON = (typeof process !== 'undefined' && !!process.env && process.env.T732_MOMENT_LOT !== '0');   // ★[T778] 켬 기본 · 되돌림 `=0`
let _glM = null;
function _gl(checkpoint) { if (checkpoint) { if (!_T748_ON) return null; let M; try { M = { G: require("./granary-lots"), L: require("./lots") }; } catch (e) { return null; } return M.L.momentOn() ? M.G : null; } if (!_T748_ON) return null; if (_glM === null) { try { _glM = { G: require('./granary-lots'), L: require('./lots') }; } catch (e) { _glM = false; } } return (_glM && _glM.L.momentOn()) ? _glM.G : null; }
// 부팅 — 복원한 갱의 줄을 꽂는다(저장 칸을 떼어 갱 줄로) · 줄이 없는 갱은 지금 비축을 씨앗 하나로(나이 모름 — 끔에서 켬으로)
function lotsBoot(G) { if (!G) return 0; let n = 0; for (const g of S.GANGS) { if (g._t748Lots) { G.gangLoad(g, g._t748Lots); delete g._t748Lots; n++; } else if (!G.gangOf(g) && (g.food || 0) > 0) G.gangIn(g, g.food, true); } return n; }

const S = {
  ready: false,
  zoneId: null,
  host: null,        // villages.banditHost(): { zoneId, villages, world, ta, getRoute, broadcast, seed, cellsW, cellsH }
  db: null,          // zone-local-db (require 캐시 = zone.js와 동일 인스턴스)
  denSeed: 1,
  seq: 1, denSeq: 1,
  DENS: [],          // {id,cx,cy,sc,dv,dr,gen,next,cleared}
  GANGS: [],         // {id,camp:{cx,cy},n,food,zero,born,home,why,lootN,lastLoot,den(소굴id|null),_sup:{vilDbId,eta,force,wep}|null,_supKill}
  ROAD: [],          // ★[T1039 walk] 은거지로 가는 단(켬만 찬다) — {g(단 — 아직 `GANGS` 밖), vid(떠난 마을 dbId), d0(떠난 날), len(장부 길 px), ppd(하루 걸음 px), pids(같이 걷는 몸)}
  WALK: [],          // ★[T765] 길 위 장부(켬만 찬다) — {npc(econ 항목 그대로), from·to(마을 dbId), d0(떠난 날), len(길 px), ppd(하루 걸음 px), pid(같이 걷는 몸|null)}
  pairs: new Map(),  // 'A|B'(econ name 정렬) → [gang,...] — econ 훅 O(1) 조회 테이블
  pairSig: '',
  _routes: null,     // { sig, pts:[{x,y}셀] } — 유한쌍 교역로 표본(마을 구성 변경 시만 재수집) · ★T453: 거리장을 만든 뒤 pts 는 null(서명만)
  routeField: null, routeFieldSig: '', // 코스해상도 L1 거리장
  lastDay: -1,
  campSig: '',
  _fixtured: false,
  stats: { gangs: 0, members: 0, peak: 0, conv: 0, exo: 0, loot: 0, lootAmt: 0, sup: 0, supDead: 0, starve: 0, disband: 0, dens: 0, denOcc: 0, denForm: 0, denClear: 0, log: [] },
};
// ★[T1978 · T1987 덧] 짝 장부 `S.t1978` 'A|B' → { r: 위험 기억 · n: 털림 누계 · d: 마지막 털린 날 } — **켬만 칸이 선다**(끔 = S 에 칸 없음 = 원자 세계 그래프 · T1544 저장 줄 종전 바이트).
//   [T1978 저장] 원자 그래프(T1517)는 S 칸 그대로 실린다(`_t1544Dump(true)` state) · 하루 저장 줄은 T1544 칸(`save` 의 `_t1544.t1978`). 되살림은 둘 다(`t1544Finish` · `_t1544Load`).
//   [T1978 소유 칸] 소유 칸 검사(`_warOwnerKeys`)에서는 뺀다 — 켬 전에 찍은 체크포인트(칸 없음)도 켬으로 뜬다(빈 장부로).
if (T1978_PAIR_RISK) S.t1978 = new Map();

function log(day, m) {
  if (S.stats.log.length < 500) S.stats.log.push('D' + day + ' ' + m);
  console.log(`[${S.zoneId}] 🏴 [도적] D${day} ${m}`);
}
// onBanditLoot은 villages econ 틱의 console 침묵 창(tickWorldV2 중 console.log 스왑) 안에서 불린다 —
// 링 버퍼엔 남지만 콘솔이 삼킴. 대기열에 쌓아 daily(침묵 창 밖) 진입 시 방출.
function queueLog(day, m) {
  if (S.stats.log.length < 500) S.stats.log.push('D' + day + ' ' + m);
  (S._pendingLogs || (S._pendingLogs = [])).push(`[${S.zoneId}] 🏴 [도적] D${day} ${m}`);
}

// ── 원천③ 결정론 RNG(랩 bdtDenRng 동형 — villageSeed+소굴id+세대 해시, Math.random 불사용) ──
function denRng(a, b) {
  let h = (S.denSeed ^ Math.imul(a + 1, 2654435761) ^ Math.imul(b + 101, 40503)) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// ★★[T350 2026-09-22 · 주사위 0] 이 파일은 **이미** 결정론 rng(`denRng`) 를 쥐고 있었다(원천③).
//   그런데 여덟 자리가 그걸 안 쓰고 `Math.random` 을 굴리고 있었다 — 누가 도적이 되나(주민 뽑기) ·
//   교전 피해 배분 · 실체 도적의 배회 자리. 전부 **세계를 움직인다**. 같은 흐름으로 모은다.
//   흐름은 모듈에 하나(할당 0) · 씨는 `S.denSeed`(이 파일의 그 씨)와 날·시도에서 난다 — 새 수 0.
const _SEED = require('./seed-rand');
const TB = require('./tick-budget');   // ★[T687] 한 틱 공용 예산(끔 = 제 예산 그대로)
const _diceB = _SEED.makeStream();
const _rb = _diceB.next;
let _bTick = 0;
// ★★[T742] 주사위 흐름의 차례 `_bTick` 은 메모리 전용이었다 — 다시 뜨면 0 부터 다시 세어 같은 날 · 같은 자리의 씨가 달라진다(누가 도적이 되나 · 피해 배분 · 실체 자리).
//   손잡이 `T742_ZONE_KEEP` 켬이면 마을 모듈의 T728 메타 행 이름표 칸으로 싣고 되돌린다(`villages.t742Bind` · 끔 = 무동작).
//   되돌린 값은 부팅이 몸을 다시 세운 **뒤**에 한 번 더 넣는다(`_bindRest`) — 몸 다시 세우기(`syncBodies` · 몸 층)가 차례를 먹어도 그 뒤 흐름은 멈추기 전과 같다.
let _bTickKeep = null;
try { const _V = require('./villages'); if (_V.t742Bind) _V.t742Bind('bandits.bTick', () => (_bTickKeep != null ? _bTickKeep : _bTick), (v) => { _bTick = (+v) >>> 0; _bTickKeep = _bTick; }); } catch (e) {}
function _bSeed(a, b) { _bTick = (_bTick + 1) >>> 0; _diceB.seed(_SEED.seedOf((S.denSeed >>> 0) || 1, a | 0, b | 0, _bTick, 0)); }

// =============================================================================
// 교역로 표본·거리장 — 랩 bdtRoutePts(getTradePath 캐시 재사용) 서버판.
//   유한쌍(거리행렬 finite)만 getRoute — 도달불능쌍은 A* 낭비·의미 둘 다 없음(교역 자체가 없음).
//   거리 조회는 4셀 그리드 2패스 L1 변환(맨해튼 — 랩의 맨해튼 근사와 동형) → O(1).
// =============================================================================
function _routeSig(host) { return host.villages.map(v => v.name).join(','); }
function routePts() {
  const host = S.host;
  const sig = _routeSig(host);
  if (S._routes && S._routes.sig === sig) return S._routes;
  const mat = host.world._distMatrix;
  const pts = [];
  for (let i = 0; i < host.villages.length; i++) {
    for (let j = i + 1; j < host.villages.length; j++) {
      if (mat && mat[i] && !isFinite(mat[i][j])) continue; // 도달불능쌍(강·산 단절) — 교역로 없음
      const p = host.getRoute(host.villages[i], host.villages[j]);
      if (!p) continue;
      for (let k = 0; k < p.length; k++) pts.push({ x: p[k].x / SZ, y: p[k].y / SZ }); // px→셀(정점 간격 4셀)
    }
  }
  S._routes = { sig, pts };
  S.routeField = null; // 거리장 재계산 트리거
  return S._routes;
}
function ensureRouteField() {
  let rp = routePts();
  if (S.routeField && S.routeFieldSig === rp.sig) return S.routeField;
  if (!rp.pts) { S._routes = null; rp = routePts(); }   // ★[T453 ③] 놓은 표본은 다시 모은다(아래 — 지금 길로는 안 닿는다 · 안전판)
  const F = _fieldBegin(rp);
  _fieldStep(F, Infinity);   // 한 번에 끝까지(종전과 같은 계산 · 같은 순서)
  return _fieldEnd(F);
}
// ★★[T655 2026-10-05] 거리장을 **재개형**으로 — 세 마디(표본 칸 찍기 · 전방 패스 · 후방 패스)를 줄 단위로 놓았다 이어 간다.
//   `deadline` 까지 하고 나온다(`Infinity` = 한 번에 · 종전 `ensureRouteField` 가 이 꼴). 같은 순서 · 같은 식 ⇒ 같은 배열(사본 0).
//   새 세계 첫 부팅 조각(T640 · 켬 기본)이 표본 뒤에 이걸 틱마다 민다 — "하루(한 번)에 몰아서 하는 일이 있으면 안 된다"(재민 10-05).
function _fieldBegin(rp) {
  const gw = Math.max(1, Math.ceil(S.host.cellsW / FG)), gh = Math.max(1, Math.ceil(S.host.cellsH / FG));
  return { rp, gw, gh, f: new Uint16Array(gw * gh).fill(0x7fff), ph: 0, k: 0 };
}
function _fieldStep(F, deadline) {
  const f = F.f, gw = F.gw, gh = F.gh, pts = F.rp.pts;
  if (F.ph === 0) {   // 표본 칸 = 0
    while (F.k < pts.length) {
      const p = pts[F.k++];
      const gx = Math.min(gw - 1, Math.max(0, Math.round(p.x / FG)));
      const gy = Math.min(gh - 1, Math.max(0, Math.round(p.y / FG)));
      f[gy * gw + gx] = 0;
      if ((F.k & 4095) === 0 && Date.now() >= deadline) return false;
    }
    F.ph = 1; F.k = 0;
  }
  if (F.ph === 1) {   // 전방 패스 — 줄 하나씩
    while (F.k < gh) {
      const y = F.k++;
      for (let x = 0; x < gw; x++) {
        const i = y * gw + x; let v = f[i];
        if (x > 0 && f[i - 1] + 1 < v) v = f[i - 1] + 1;
        if (y > 0 && f[i - gw] + 1 < v) v = f[i - gw] + 1;
        f[i] = v;
      }
      if (Date.now() >= deadline) return false;
    }
    F.ph = 2; F.k = gh - 1;
  }
  if (F.ph === 2) {   // 후방 패스 — 줄 하나씩
    while (F.k >= 0) {
      const y = F.k--;
      for (let x = gw - 1; x >= 0; x--) {
        const i = y * gw + x; let v = f[i];
        if (x < gw - 1 && f[i + 1] + 1 < v) v = f[i + 1] + 1;
        if (y < gh - 1 && f[i + gw] + 1 < v) v = f[i + gw] + 1;
        f[i] = v;
      }
      if (Date.now() >= deadline) return false;
    }
    F.ph = 3;
  }
  return true;
}
function _fieldEnd(F) {
  const rp = F.rp;
  S.routeField = { f: F.f, gw: F.gw, gh: F.gh, empty: rp.pts.length === 0 };
  S.routeFieldSig = rp.sig;
  // ★[T453 ③ 2026-09-27] 표본(`pts` — 교역로 정점마다 {x,y} · 한반도 114만 개 · 힙 41.8MB)은 **이 거리장을 한 번 만들 때만** 읽힌다.
  //   다음 부름은 위 두 줄(서명 같음 → 거리장 그대로)에서 끝나고, 서명이 바뀌면 `routePts` 가 통째로 다시 모은다 ⇒ 붙들 까닭이 없다.
  //   서명만 남기고 놓는다(거리장·소굴 비트 동일 · 새 수 0 · 손잡이 0).
  rp.pts = null;
  return S.routeField;
}
function routeDistCells(cx, cy) { // 최근접 교역로 표본까지 L1 거리(셀) — 표본 없으면 1e9(랩 '경로 없음' 취급)
  const R = ensureRouteField();
  if (R.empty) return 1e9;
  const gx = Math.min(R.gw - 1, Math.max(0, Math.round(cx / FG)));
  const gy = Math.min(R.gh - 1, Math.max(0, Math.round(cy / FG)));
  const d = R.f[gy * R.gw + gx];
  return d >= 0x7000 ? 1e9 : d * FG;
}

// =============================================================================
// 은거지·소굴 배치 — 랩 bdtCampSpot/bdtDenScan 서버판(스코어·스텝 verbatim).
// =============================================================================
function territoryGuards() { // 전 마을 완충: 영토 반경(econ land.size×25 — war-core territoryOf 정합) + 40
  return S.host.villages.map(v => ({
    cx: v.ccx, cy: v.ccy,
    r: Math.sqrt(((v.econ && v.econ.land && v.econ.land.size ? v.econ.land.size * 25 : 2800)) / Math.PI) + BDT_CAMP_BUF,
  }));
}
function campSpot(ocx, ocy, hide, sep) { // 은거지 탐색: 옛 터 기준 나선 — 완충 밖·통행가능, 스코어=길목(30셀 내↑)+숲+고향 근접 · ★[T1404 ㉠ ㉢] `hide` = 숨을 자리만 · `sep` = 다른 단에서 이만큼 밖(끔 부름엔 둘 다 없다 = 종전 글자)
  const host = S.host, ta = host.ta;
  const guards = territoryGuards();
  let best = null, bs = -1e9;
  for (let r = 26; r <= 230; r += 10) for (let a = 0; a < 360; a += 15) {
    const x = Math.round(ocx + Math.cos(a * Math.PI / 180) * r);
    const y = Math.round(ocy + Math.sin(a * Math.PI / 180) * r);
    if (x < 6 || y < 6 || x >= host.cellsW - 6 || y >= host.cellsH - 6) continue;
    if (ta.isBlocked(x, y)) continue;
    if (hide && !_t1404Hide(x, y)) continue;
    let ok = true;
    for (const g of guards) if (Math.hypot(x - g.cx, y - g.cy) < g.r) { ok = false; break; }
    if (ok) for (const b of S.GANGS) if (Math.hypot(x - b.camp.cx, y - b.camp.cy) < (sep || 30)) { ok = false; break; }
    if (ok && S.ROAD.length) for (const q of S.ROAD) if (Math.hypot(x - q.g.camp.cx, y - q.g.camp.cy) < (sep || 30)) { ok = false; break; }   // ★[T1039 walk] 가는 단의 은거지도 그 단의 자리다(종전 = 장부가 빈 판 · 이 줄 무동작)
    if (!ok) continue;
    const rd = routeDistCells(x, y);
    let sc = (rd <= BDT_RT_R ? (BDT_RT_R - rd) * 1.4 : -Math.min(60, (rd - BDT_RT_R) * 0.15)); // 길목 가점/감점
    if (ta.forestMult(x, y) > 1.2) sc += 14;  // 숲 엄폐(villages extractLandParams와 동일 숲 판정)
    sc -= r * 0.06;                            // 옛 터 언저리 선호
    if (sc > bs) { bs = sc; best = { cx: x, cy: y }; }
  }
  return best;
}
function denScan(day) { // ★원천③ 배치(부팅 1회): 오지 스코어 = min거리(마을, 캡500) + min거리(교역로, 캡400)×0.7 + 숲60
  const D = _denBegin(day);
  if (!D) return;
  _denStep(D, Infinity);   // 한 번에 끝까지(종전과 같은 계산 · 같은 순서)
  _denEnd(D);
}
// ★★[T655 2026-10-05] 소굴 격자 훑기를 **재개형**으로 — 줄(y) 하나씩 놓았다 이어 간다(같은 pass · 같은 y · 같은 x 순서 ⇒ 같은 후보 줄 · 같은 정렬 ⇒ 같은 소굴).
//   `deadline` 까지 하고 나온다(`Infinity` = 한 번에 · 종전 `denScan` 이 이 꼴).
function _denBegin(day) {
  const host = S.host;
  S.DENS = []; S.denSeq = 1;
  if (!host.villages.length) return null;
  const N = Math.max(host.cellsW, host.cellsH);
  return { day, t0: Date.now(), DEN_N: N >= 1200 ? 3 : 2, cand: [], pass: 0, y: 40 };   // 랩 규칙 그대로(N=1600→3) — 한반도 ~4063셀 → 3곳
}
function _denStep(D, deadline) {
  const host = S.host, ta = host.ta;
  if (T1404_DEN_ROUTE && !D.t1404) { _t1404Dens(D); D.t1404 = 1; D.pass = 3; return true; }   // ★[T1404 ㉠] 털 것 많은 마을 둘레 숨을 자리(후보 줄 · 차례 · 이격 · 개수는 아래 `_denEnd` 그대로)
  while (D.pass < 3) {
    if (D.y === 40 && D.cand.length) break;   // 종전 `for (pass…; pass < 3 && !cand.length; …)` — 판을 열 때만 묻는다
    const DV = [BDT_DEN_DV, 140, 90][D.pass]; // 오지 하한 폴백(소형 맵 대비 — 본체는 pass0에서 끝남)
    if (D.y < host.cellsH - 40) {
      const y = D.y;
      for (let x = 40; x < host.cellsW - 40; x += 16) {
        let dv = 1e9;
        for (const v of host.villages) { const d = Math.hypot(x - v.ccx, y - v.ccy); if (d < dv) dv = d; }
        if (dv < DV) continue;                 // 오지 하한(먼저 — 값싼 필터)
        if (ta.isBlocked(x, y)) continue;
        let dr = routeDistCells(x, y);
        if (dr > 1e8) dr = 600;                // 교역로 자체가 없음 → 상수 취급(랩 동일)
        const sc = Math.min(dv, 500) + Math.min(dr, 400) * 0.7 + (ta.forestMult(x, y) > 1.2 ? 60 : 0);
        D.cand.push({ x, y, sc, dv, dr });
      }
      D.y += 16;
      if (Date.now() >= deadline) return false;
      continue;
    }
    D.pass++; D.y = 40;
  }
  return true;
}
function _denEnd(D) {
  const host = S.host, day = D.day, cand = D.cand;
  cand.sort((a, b) => b.sc - a.sc);
  for (const c of cand) {
    if (S.DENS.length >= D.DEN_N) break;
    let ok = true;
    for (const d of S.DENS) if (Math.hypot(c.x - d.cx, c.y - d.cy) < BDT_DEN_SEP) { ok = false; break; }
    if (ok) S.DENS.push({ id: S.denSeq++, cx: c.x, cy: c.y, sc: Math.round(c.sc), dv: Math.round(c.dv), dr: Math.round(c.dr), gen: 0, next: 0, cleared: 0 });
  }
  S.stats.dens = S.DENS.length;
  for (const d of S.DENS) log(day, `소굴#${d.id} 배치(${d.cx},${d.cy}) 오지점수 ${d.sc} — 마을거리 ${d.dv}·교역로거리 ${d.dr}${S.host.ta.forestMult(d.cx, d.cy) > 1.2 ? '·숲' : ''}`);
  console.log(`[${S.zoneId}] 🏴 [도적] 소굴 ${S.DENS.length}곳 배치 ${Date.now() - D.t0}ms (후보 ${cand.length}·그리드 ${host.cellsW}×${host.cellsH}셀)`);
}

// =============================================================================
// econ 훅 테이블·설치 — 랩 bdtPairSync/bdtInstallHooks 서버판.
//   훅은 world 함수 설치뿐(econ 파일 무수정·serializeEcon 비대상 — 재부팅 시 재설치).
// =============================================================================
function pairSync() { // 은거지↔마을쌍 경로 인접(30셀) 매핑 — 단 결성/해산·마을 구성 변경 때만 재계산
  if (T1551_PAIR_SLICE && _t1551On()) return _t1551PairSync();   // ★[T1551] 켬 · 있는 길만(아래 `_t1551PairSync`) — 끔 = 아래 종전 글자
  const host = S.host;
  const sig = S.GANGS.map(b => b.id).join('|') + '#' + host.villages.map(v => v.name).join(',');
  if (sig === S.pairSig) return;
  S.pairSig = sig; S.pairs = new Map();
  if (!S.GANGS.length) return;
  const mat = host.world._distMatrix;
  for (let i = 0; i < host.villages.length; i++) {
    for (let j = i + 1; j < host.villages.length; j++) {
      const A = host.villages[i], B = host.villages[j];
      if (!A.econ || !B.econ) continue;
      if (mat && mat[i] && !isFinite(mat[i][j])) continue;
      const p = host.getRoute(A, B); // 캐시 히트(routePts가 이미 계산) — px 정점
      if (!p) continue;
      const gs = [];
      for (const b of S.GANGS) {
        let hit = false;
        for (let k = 0; k < p.length; k++) {
          const dx = p[k].x / SZ - b.camp.cx, dy = p[k].y / SZ - b.camp.cy;
          if (dx * dx + dy * dy <= BDT_RAID_R * BDT_RAID_R) { hit = true; break; }   // ★약탈 사정거리(소굴서 원정)
        }
        if (hit) gs.push(b);
      }
      if (gs.length) {
        const k = A.econ.name < B.econ.name ? A.econ.name + '|' + B.econ.name : B.econ.name + '|' + A.econ.name;
        S.pairs.set(k, gs);
      }
    }
  }
}
function _t1551Gangs(p) {   // ★[T1551] 그 길(px 정점) 곁 약탈 사정거리에 은거지가 든 단 — 종전 `pairSync` 안쪽 고리 그대로
  const gs = [];
  for (const b of S.GANGS) {
    let hit = false;
    for (let k = 0; k < p.length; k++) {
      const dx = p[k].x / SZ - b.camp.cx, dy = p[k].y / SZ - b.camp.cy;
      if (dx * dx + dy * dy <= BDT_RAID_R * BDT_RAID_R) { hit = true; break; }
    }
    if (hit) gs.push(b);
  }
  return gs;
}
function _t1551PairSync() {   // ★[T1551] 켬 · 길을 새로 파 달라고 하지 않는다(위 T1551 머리 ①)
  const host = S.host;
  const sig = S.GANGS.map(b => b.id).join('|') + '#' + host.villages.map(v => v.name).join(',');
  const pend = S.pairPend || (S.pairPend = new Map());
  if (sig === S.pairSig && !pend.size) return;
  if (sig !== S.pairSig) {   // 단 줄 · 마을 구성이 바뀌었다 — 다 다시 센다(같은 차례 · 있는 길만)
    _t1551B.full++;
    const prev = S.pairs || new Map();
    S.pairSig = sig; S.pairs = new Map(); pend.clear();
    if (!S.GANGS.length) return;
    const live = new Set(S.GANGS), mat = host.world._distMatrix;
    for (let i = 0; i < host.villages.length; i++) {
      for (let j = i + 1; j < host.villages.length; j++) {
        const A = host.villages[i], B = host.villages[j];
        if (!A.econ || !B.econ) continue;
        if (mat && mat[i] && !isFinite(mat[i][j])) continue;
        const k = A.econ.name < B.econ.name ? A.econ.name + '|' + B.econ.name : B.econ.name + '|' + A.econ.name;
        const p = host.peekRoute(A, B);
        if (p === undefined) {   // 길이 아직 — 줄에 넣고 어제 값(어제 그 쌍에 있던 단 가운데 아직 있는 단 · 없으면 그날은 건너뜀)
          pend.set(k, [A, B]); _t1551B.pendN++;
          const y = prev.get(k), gs = y ? y.filter((g) => live.has(g)) : [];
          if (gs.length) { S.pairs.set(k, gs); _t1551B.yday++; } else _t1551B.skip++;
          continue;
        }
        if (!p) continue;
        const gs = _t1551Gangs(p);
        if (gs.length) S.pairs.set(k, gs);
      }
    }
  } else {   // 단 줄이 같다 — 기다리는 쌍만 다시 본다(길이 섰으면 지금 단으로)
    _t1551B.recheck++;
    for (const [k, AB] of [...pend]) {
      const p = host.peekRoute(AB[0], AB[1]);
      if (p === undefined) continue;
      pend.delete(k); _t1551B.ready++;
      const gs = p ? _t1551Gangs(p) : [];
      if (gs.length) S.pairs.set(k, gs); else S.pairs.delete(k);
    }
  }
  const _d = host.world ? (host.world.day | 0) : -1;
  if (pend.size) { host.wantRoutes([...pend.values()]); if (_t1551B.full !== S._t1551Lg) { S._t1551Lg = _t1551B.full; if (process.env.T1440_ROAD_RULE === '0' || process.env.T1440_ROAD_RULE === '1' || process.env.T1440_LOG === '1') console.log(`[${S.zoneId}] 🏴 [T1551] day ${_d} 길목 표 — 길 없는 쌍 ${pend.size}쌍 데우기 줄에(어제 값 ${_t1551B.yday} · 건너뜀 ${_t1551B.skip} 누계)`); } }
  else if (S._t1551Lg !== -1 && S._t1551Lg !== undefined) { S._t1551Lg = -1; if (process.env.T1440_ROAD_RULE === '0' || process.env.T1440_ROAD_RULE === '1' || process.env.T1440_LOG === '1') console.log(`[${S.zoneId}] 🏴 [T1551] day ${_d} 길목 표 — 기다리던 쌍 다 섬(누계 ${_t1551B.ready})`); }
}
function _t1978Hit(k, day) {   // ★[T1978] 짝 위험 기억 — 마을 `_banditRisk` 피해 줄(+BDT_RISK_UP · 위 0.6)을 짝으로
  if (!S.t1978) return;   // ★[T1987 덧] 끔 = 칸 없음(하네스 문이 끔에서 불러도 무동작)
  const e = S.t1978.get(k) || { r: 0, n: 0, d: -1 };
  e.r = Math.min(0.6, e.r + BDT_RISK_UP); e.n++; e.d = day; S.t1978.set(k, e);
}
function _t1978Decay() {   // ★[T1978] 짝 위험 기억 삭음 — 마을 `_banditRisk` 삭음 줄(×BDT_RISK_DK · 0.005 밑 0) 그대로
  if (!S.t1978) return;
  for (const e of S.t1978.values()) if (e.r) e.r = e.r < 0.005 ? 0 : e.r * BDT_RISK_DK;
}
function installHooks() { // econ 계약 훅(★v2 주사위는 이미 서버 도달 — 여기서 배선만. 도적 0이면 risk 0 = 완전 무해)
  const world = S.host.world;
  world.banditRouteRisk = (va, vb) => {
    if (T1978_PAIR_RISK) return 0;   // ★[T1978] 켬 = 소굴 원 가점 안 읽음(짝 장부가 갈음 · 아래 `banditPairRisk`)
    if (!S.GANGS.length) return 0;
    const k = va.name < vb.name ? va.name + '|' + vb.name : vb.name + '|' + va.name;
    return S.pairs.has(k) ? BDT_RT_X : 0;
  };
  world.banditGang = (va, vb) => {   // ★[de-abstract] 길목 실재 갱 반환 → econ v2가 per-entity 약탈 전투에 사용(주사위 대체·랩 동형)
    if (!S.GANGS.length) return null;
    const k = va.name < vb.name ? va.name + '|' + vb.name : vb.name + '|' + va.name;
    const gs = S.pairs.get(k);
    return gs && gs.length ? gs[0] : null;
  };
  if (T1079_CAMP) world.banditArmed = (g) => armsHeld(g);   // ★[T1079 ⑤] econ `_raidScrum` 이 단의 무기 짐을 읽는 문(손에 든 수 · 끔 = 설치 0 → econ 종전 atk 19)
  if (T1104_WALK) world.banditMeet = (c, day) => _t1104Meet(c, day);
  if (T1431_RAID_BATTLE) world.raidFight = (c, g, leg, day) => _t1431Fight(c, g, leg, day);   // ★[T1431] econ 약탈 판이 몸 전투로(끔 = 설치 0 → econ `_raidScrum` 그대로)   // ★[T1104 ①] econ 캐러밴 하루마다 — 오늘 길목에서 그 캐러밴을 만난 단(끔 = 설치 0 → econ 종전 도착 판)
  if (T1978_PAIR_RISK) world.banditPairRisk = (va, vb) => {   // ★[T1978] 켬만 설치(끔 · 랩 = 없음 → econ 종전 줄)
    const e = S.t1978.get(va.name < vb.name ? va.name + '|' + vb.name : vb.name + '|' + va.name), r = e ? e.r : 0;
    return T1978_PAIR_RISK === 2 ? Math.max(r, va._banditRisk || 0) : r;
  };
  world.onBanditLoot = (victim, other, res, amt, day, gang) => {   // ★[T1104] 여섯째 = 싸운 단(econ 이 준다 · 켬에서만 읽는다)
    if (!(amt > 0)) return;
    const k = victim.name < other.name ? victim.name + '|' + other.name : other.name + '|' + victim.name;
    const _walk = T1104_WALK && !!gang;   // ★[T1104] 켬 = 노획은 싸운 단의 몸이 나른다(길목 표의 단 몫 나눔 대신 그 단 하나)
    const gs = _walk ? [gang] : S.pairs.get(k);
    if (!gs || !gs.length) return;
    if (T1978_PAIR_RISK) _t1978Hit(k, day);   // ★[T1978] 짝 장부 — 그 짝 어느 끝 캐러밴이든 털리면(아래 마을 기억 줄과 같은 차례 · 같은 문 `amt > 0` · 단 있음)
    // ★★[T521 2026-09-29 · 캐논 "실물이 정본"] 팔 `T521_GANG_ARMS`(끔) — 턴 무기·갑옷·도구는 **장물아비에게 안 넘긴다**:
    //   실물 그대로 단의 짐(`g.arms` · 소굴 저장)에 든다. 손에 드는 것은 한 사람 한 무기(= min(인원, 무기) — 전쟁 계획·전투가 같은 규칙으로 읽는다).
    //   식량·잡화는 종전 그대로 환산(`BDT_FENCE_*`). 끔이면 이 줄은 한 번도 안 돈다(비트 동일).
    if (_t521On() && ARMS_RES.has(res)) {
      for (const g of gs) { if (_walk) { if (!(T1459_LOOT_GROUND && _t1459Add(g, res, amt / gs.length, day, victim, other))) _t1104Carry(g, res, amt / gs.length); } else { const a = g.arms || (g.arms = {}); a[res] = +((a[res] || 0) + amt / gs.length).toFixed(6); } g.lootN++; g.lastLoot = day; }   // ★[T1104] 켬 = 몸 짐에(은거지에 닿아 더미로)
      victim._banditRisk = Math.min(0.6, (victim._banditRisk || 0) + BDT_RISK_UP);
      other._banditRisk = Math.min(0.6, (other._banditRisk || 0) + BDT_RISK_UP * 0.5);
      S.stats.loot++; S.stats.lootAmt += amt; S.stats.armsLoot = (S.stats.armsLoot || 0) + amt;
      queueLog(day, `약탈 ${victim.name}→${other.name} ${res} ${amt.toFixed(1)} → 단#${gs.map(g => g.id).join('·')} 실물(무기 짐 — 장물아비 안 거침)`);
      return;
    }
    const foody = res === 'food' || res === 'fish' || res === 'meat' || res === 'cooked_food' || res === 'vegetable';
    const gain = amt * (foody ? BDT_FENCE_F : BDT_FENCE_G); // 장물아비 수수료 환산
    if (_walk && T1533_P_TOOLS) { for (const g of gs) { if (!((T1459_LOOT_GROUND || T1533_P_TOOLS) && _t1459Add(g, res, amt / gs.length, day, victim, other))) _t1104Carry(g, T1533_TOOLS.has(res) ? res : 'food', T1533_TOOLS.has(res) ? amt / gs.length : gain / gs.length); g.lootN++; g.lastLoot = day; if (T1533_TOOLS.has(res)) _t1533Looted(res, amt / gs.length); } }   // ★[T1533] 켬 = 품목 그대로 만난 자리 더미에(T1459 그 줄) · 몸 없는 단 = 도구는 품목 그대로 장부 짐(T521 그 줄 · 끔 = 아래 종전 줄)
    else if (_walk) { for (const g of gs) { if (!(T1459_LOOT_GROUND && _t1459Add(g, res, amt / gs.length, day, victim, other))) _t1104Carry(g, 'food', gain / gs.length); g.lootN++; g.lastLoot = day; } }   // ★[T1459] 켬 = 품목 그대로 만난 자리 더미에(장물 환산은 은거지에서)   // ★[T1104] 켬 = 장물 환산 몫을 몸 짐에(은거지 더미에 내릴 때 종전 상한 · 갱 줄)
    else {
    const _G = _gl(), _f0 = _G ? gs.map((g) => g.food) : null;   // ★[T748] 장물아비가 내준 순간 — 늘어난 몫만 갱 줄에(끄면 null)
    for (const g of gs) { g.food = Math.min(g.n * BDT_CAP, g.food + gain / gs.length); g.lootN++; g.lastLoot = day; }
    if (_G) gs.forEach((g, i) => { if (g.food > _f0[i]) _G.gangIn(g, g.food - _f0[i]); });
    }
    victim._banditRisk = Math.min(0.6, (victim._banditRisk || 0) + BDT_RISK_UP);      // 화주 학습 → 호위·전사·무기 수요 연쇄
    other._banditRisk = Math.min(0.6, (other._banditRisk || 0) + BDT_RISK_UP * 0.5);  // 맞은편 절반 학습(소문·목격)
    S.stats.loot++; S.stats.lootAmt += amt;
    queueLog(day, `약탈 ${victim.name}→${other.name} ${res} ${amt.toFixed(1)} → 단#${gs.map(g => g.id).join('·')} 장물 +${gain.toFixed(1)}`);
  };
}

// =============================================================================
// 결성·일일 순환 — 랩 bdtFormGang/banditDaily 서버판(로직 verbatim).
// =============================================================================
function _t1039Arrive(day) {   // ★[T1039 walk] 길 위 단 — 닿은 단을 세우고 걷던 몸을 단의 몸으로(차례 = 떠난 차례)
  let n = 0;
  for (let i = 0; i < S.ROAD.length; i++) {
    const r = S.ROAD[i];
    if (r.t1391) { if (r.g.n < BDT_GMIN || _t1391Here(r, day) < BDT_GMIN) continue; }   // ★[T1391] 모이는 단 — 셋이 은거지에 닿은 날 선다(끔 = 표지 없음 · 아래 종전 줄)
    else if (!(r.ppd > 0 && (day - r.d0) * r.ppd >= r.len - 0.5)) continue;   // 아직 길 위(T765 `_t765Arrive` 의 그 닿음 식)
    const g = r.g;
    if (r.t1391) { _t1391St().formed++; _t1391Log({ day, v: g.home, k: 'formed', gid: g.id, n: g.n, camp: [g.camp.cx, g.camp.cy] }); }   // ★[T1391] 셋이 모여 섰다(관찰기 줄)
    S.GANGS.push(g);
    if (!(T1469_DEN_MOVE && _t1469Arrive(g, day))) _gangSeedLot(g);   // ★[T1469] 옮긴 단이 닿음 — 결성 씨앗 없음(그 단의 비축 · 로트 그대로 · 끔 = 아래 종전 줄)   // ★[T748] 결성 비축 — 단이 선 그 순간(끄면 null) · ★[T1078] `formGang` 과 한 줄(사본 0 — test-moment-lot ⑨⑥ 의 “결성 · 재결성 두 자리”)
    if (T1079_CAMP) _t1079Pitch(g, day);   // ★[T1079] 은거지에 닿아 선 그 순간 — 야영 터(불 · 짐 더미)
    if (S.GANGS.length > S.stats.peak) S.stats.peak = S.GANGS.length;
    const want = _t1078Cap(g), got = [];   // ★[T1078] 켬 = n(상한 걷기) · 끔 = min(3, n) 그대로
    for (const pid of r.pids || []) {
      const p = S.host.t1039Join ? S.host.t1039Join(pid, got.length < want) : null;
      if (p) got.push(p);
    }
    if (r.t1404) for (const p of got) p._t1104W = undefined;   // ★[T1404 ㉢] 갈라진 단 — 길목 걸음 문으로 걸어온 몸은 은거지 일과로(걸음 표지를 벗는다 · 끔 = 표지 없는 줄)
    if (got.length) _t1039Adopt(g, got);
    S.stats.t1039Arrive = (S.stats.t1039Arrive || 0) + 1;
    log(day, `도적단#${g.id} ${g.n}명 은거지(${g.camp.cx},${g.camp.cy})에 닿아 결성 — ${g.home}에서 ${day - r.d0}날 · 걸어온 몸 ${got.length}(단 몸 상한 ${want}) [T1039 walk]`);
    S.ROAD.splice(i--, 1); n++;
  }
  return n;
}
function _t1039Adopt(g, bodies) {   // 걸어온 몸이 단의 몸 — `syncBodies` 새 몸 줄(자리 씨 · 홈 · 일터 · 직업 표 · 몸 주사위 신원)을 **그 몸이 받는다**(T765 `_t765Join` 의 그 꼴 · 사본 0)
  const sp = S.host.spawnNpc, q = bodies.slice();
  S.host.spawnNpc = (o) => { const p = q.shift(); if (!p) return null; p.tribeId = o.villageId || null; p.tribeName = o.villageName || null; if (T1078_ALL) p.npcJob = o.npcJob || null;   // ★[T1078] 존 `spawnNpc` 의 직업 칸도(마을 농부 몸이 은거지에서 밭을 갈지 않게 — 끔 = 종전 글자)
    p.npcHomeX = o.npcHomeX != null ? o.npcHomeX : null; p.npcHomeY = o.npcHomeY != null ? o.npcHomeY : null; p.npcWorkX = o.npcWorkX != null ? o.npcWorkX : null; p.npcWorkY = o.npcWorkY != null ? o.npcWorkY : null; return p; };   // 존 `spawnNpc` 가 opts 로 세우는 칸만(그 몸은 선 자리 그대로)
  try { syncBodies(false, { gid: g.id, n: bodies.length }); } finally { S.host.spawnNpc = sp; }
}
function _gangSeedLot(g) { const _G = _gl(); if (_G) _G.gangIn(g, g.food, true); }   // 결성 비축 씨앗 — 해체 단이 서는 두 자리(종전 · T1039 walk 닿음)가 같이 쓴다
function formGang(vil, size, day, why) { // econ 인구에서 *살아있는* size명 이탈(사망 아님 — 부활·유령 금지)
  const e = vil.econ;
  if (!e || e.npcs.length < size || size < BDT_GMIN) return null;
  const _C = T1391_DEN_RICH ? _t1391Camp(vil, day) : null;   // ★[T1391 덧붙임] 켬 = 정보 반경 안 가장 털 것 많은 마을 둘레(끔 = 이 줄 null · 아래 종전 자리)
  const camp = _C ? _C.camp : T1404_DEN_ROUTE ? _t1404Camp(vil) : campSpot(vil.ccx, vil.ccy);   // ★[T1404 ㉠] 켬 = 정보 반경 안 털 것 많은 마을 둘레 숨을 자리(끔 = 종전 자리)
  if (_C && camp) _t1391Log({ day, v: vil.name, k: 'dissolveCamp', camp: [camp.cx, camp.cy], rich: _C.rich || null, loot: _C.loot != null ? +_C.loot.toFixed(1) : null });
  if (!camp) { log(day, `${vil.name} 잔존자 이탈 — 은거지 후보 없음(그냥 흩어짐)`); return null; }
  _bSeed(vil.ccx, vil.ccy);   // ★[T350] 누가 도적이 되나 — 은거지 셀이 씨의 앞자리
  const _took = T1079_CAMP ? [] : null;   // ★[T1079] 단이 된 사람의 econ 항목(버리지 않고 단이 쥔다 — 주민 되기 · 끔 = null)
  for (let i = 0; i < size; i++) { // counts 증분 캐시 동기(killTrader 패턴)
    const k = (_rb() * e.npcs.length) | 0;
    const npc = e.npcs.splice(k, 1)[0];
    if (e.counts && npc && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
    if (_took && npc) _took.push(npc);
  }
  const g = { id: S.seq++, camp, n: size, food: size * 6, zero: 0, born: day, home: vil.name, why, lootN: 0, lastLoot: day, den: null, _sup: null, _supKill: 0 };
  if (_took) g.npc1079 = _took;
  if (T1039_WALK && S.host.t1039Depart) {   // ★[T1039 walk] 단은 은거지에 닿아야 선다 — 길 위 장부 · 몸은 지금 같이 떠난다(종전 까닭 줄 `bandit` 대신)
    g.walk = 1;
    const L = S.host.t1039Depart(vil, camp, size);
    if (T1078_ALL) for (const pid of L.pids) { const p = S.host.players.get(pid); if (p) p._bdtGid = g.id; }   // ★[T1078] 걷는 몸도 그 단 사람이다(길에서 죽으면 단 n −1 · `t1078Died`)
    S.ROAD.push({ g, vid: vil.dbId, d0: day, len: L.len, ppd: L.ppd, pids: L.pids });
    S.stats.conv += size;
    S.stats.t1039Depart = (S.stats.t1039Depart || 0) + 1;
    const eta = L.ppd > 0 ? day + Math.ceil(Math.max(0, L.len - 0.5) / L.ppd) : null;
    log(day, `${vil.name} ${why} → 도적단#${g.id} ${size}명 은거지(${camp.cx},${camp.cy})로 떠남 — 몸 ${L.pids.length} · 길 ${Math.round(L.len / SZ)}셀 · 닿는 날 ${eta != null ? 'D' + eta : '없음'} [T1039 walk]`);
    return g;
  }
  S.GANGS.push(g);
  _gangSeedLot(g);   // ★[T748] 결성 비축 — 그 순간(씨앗 · 끄면 null)
  if (T1079_CAMP) _t1079Pitch(g, day);   // ★[T1079] 단이 선 그 순간 — 야영 터(불 · 짐 더미)
  if (T1039_SPAWN && BODIES_ON && S.host.t1039Leave) g._t1039Leave = { vil, n: size };   // ★[T1039 spawn] 마을 몸은 단 몸이 서는 그 틱에 거둔다(`syncBodies` · 비영속)
  else if (S.host.noteBodyExit) S.host.noteBodyExit(vil, 'bandit', size, camp);   // ★[T590] 몸은 은거지까지 걷는다(몸 층 · econ 무접촉)
  S.stats.conv += size;
  if (S.GANGS.length > S.stats.peak) S.stats.peak = S.GANGS.length;
  log(day, `${vil.name} ${why} → 도적단#${g.id} ${size}명 결성(은거지 ${camp.cx},${camp.cy})`);
  return g;
}
function applyFixture(day) { // BANDIT_FIXTURE=dissolve — 최빈곤(소형) 마을 해체 조건 강제(테스트 전용·/tmp DB)
  if (S._fixtured) return;
  S._fixtured = true;
  const foodOf = (e) => { const St = e.storage || {}; return (St.food || 0) + (St.fish || 0) + (St.meat || 0) + (St.cooked_food || 0); };
  let t = null;
  for (const vil of S.host.villages) {
    const e = vil.econ;
    if (!e || e.npcs.length < BDT_GMIN || e.npcs.length > 20) continue;
    if (!t || foodOf(e) < foodOf(t.econ)) t = vil;
  }
  if (!t) { log(day, '[FIXTURE] 대상 마을 없음(3~20명 마을 없음)'); return; }
  const e = t.econ;
  e._bdtPeak = Math.max(e._bdtPeak || 0, e.npcs.length * 3); // 피크 부풀림(잔존≤피크×0.55 통과)
  e._bdtFall = BDT_DIS_FALL;
  for (const r of ['food', 'fish', 'meat', 'cooked_food']) if (e.storage && e.storage[r]) e.storage[r] = 0;
  log(day, `[FIXTURE] ${t.name} 해체 조건 강제(곳간 소거·순감 ${BDT_DIS_FALL}일·피크 ${e._bdtPeak}) — BANDIT_MINDAY=${BDT_MIN_DAY}`);
}
function daily(day) { // 하루 1회(villages econ 틱 직후): 위기 추적→전환/이탈, 소굴 재결성, 유지비, 토벌, 훅 테이블 동기
  const host = S.host;
  if (S._pendingLogs && S._pendingLogs.length) { for (const m of S._pendingLogs) console.log(m); S._pendingLogs.length = 0; } // 침묵 창에서 쌓인 약탈 로그 방출
  if (FIXTURE === 'dissolve') applyFixture(day);
  if (S.WALK.length) _t765Arrive(day);   // ★[T765] 길 위 후보 — 닿은 사람부터 붙는다(장부가 빈 판 = 끔은 이 줄이 아무것도 안 한다)
  if (S.ROAD.length) _t1039Arrive(day);   // ★[T1039 walk] 은거지에 닿은 단부터 선다(장부가 빈 판 = 종전은 이 줄이 아무것도 안 한다)
  if (T1391_UB && S.ROAD.length) _t1391Wait(day);   // ★[T1391] 모이는 단(셋 전) — 유지비 · 굶주림(끔 = 이 줄 무동작)
  if (T1078_ALL) { for (const g of S.GANGS) _t1078Trim(g, 'other'); _t1078Gather(day); }   // ★[T1078] 도적 하루 밖에서 준 사람(econ 약탈 실전투 `_raidScrum` 의 도적 사상 — `gangO.n −= banditsKilled`)만큼 은거지 몸이 쓰러지고(해산 판정 앞 — 죽은 사람 몸이 걸어 나가지 않게) · 그 단으로 걷던 몸(절망 이탈)이 닿았으면 단의 몸(끔 = 이 줄 무동작)
  if (T1079_CAMP) for (const g of S.GANGS) _t1079Recs(g);   // ★[T1079] 준 사람만큼 사람 기록도(맨 뒤부터)
  for (const vil of host.villages) { // ── 위기 추적 + ①소멸 전환 + ②절망 이탈 (추적 카운터는 econ에 — serializeEcon 자동 영속) ──
    const e = vil.econ;
    if (!e) continue;
    const n = e.npcs.length;
    if (!n) continue;
    e._bdtPeak = Math.max(e._bdtPeak || 0, n);
    const St = e.storage || {}, fe = (St.food || 0) + (St.fish || 0) + (St.meat || 0) + (St.cooked_food || 0);
    const hap = e.lastStats ? e.lastStats.happiness : 0.5;
    const _open = _bdtOpenDay(vil);   // ★[T577 ⓓ] 끔이면 BDT_MIN_DAY 그대로
    e._bdtCri = (day >= _open && hap < BDT_CRI_HAP && fe < n * BDT_CRI_FOOD) ? (e._bdtCri || 0) + 1 : (e._bdtCri || 0) * 0.95; // 새는 양동이
    if (e._bdtLastN != null) {
      if (n < e._bdtLastN) e._bdtFall = (e._bdtFall || 0) + 1;
      else if (n > e._bdtLastN) e._bdtFall = Math.max(0, (e._bdtFall || 0) - 2); // 회복 시 두 배 차감
    }
    e._bdtLastN = n;
    if (day >= _open && !e._banditized && !(T1143_NO_DISSOLVE && !e.founder) && (e._bdtFall || 0) >= BDT_DIS_FALL && fe < n * BDT_DIS_FOOD
        && n >= BDT_GMIN && n <= Math.max(4, Math.min(20, (e._bdtPeak || n) * 0.55)) // 죽어가는 미끄럼+곳간 바닥+잔존 소수 = 해체
        && !(T766_INCOMING && _t766Held(host.world, vil, fe, n, day))) {   // ★[T766] 켬만 — 오는 식량이 문턱을 채우면 보류(끔 = 이 칸 무평가)
      const size = Math.min(n, Math.max(BDT_GMIN, Math.min(BDT_GMAX, Math.round(n * BDT_CONV))));
      if (formGang(vil, size, day, `해체(순감 ${e._bdtFall || 0}일·잔존 ${n}명·피크 ${e._bdtPeak || n})`)) {
        e._banditized = 1;
        if (T577_WALK) _t577Walk(vil, day);   // ★[T577 ⓐ] 끔이면 종전 그대로(남은 사람은 그 자리에)
      }
    } else if (S.GANGS.length && e._bdtCri >= BDT_EXO_D && day - (e._bdtExoAt || -999) >= BDT_EXO_GAP && n > BDT_GMIN) {
      const infoR = _infoR(host); // 이탈은 *기존 단 합류*만 — 정보범위 밖이면 안 떠남 · ★[T1079] 식은 `_infoR` 한 자리(해산 남은 사람 합류가 같이 쓴다)
      let bg = null, bd = 1e18;
      for (const g of S.GANGS) { const d = Math.hypot(g.camp.cx - vil.ccx, g.camp.cy - vil.ccy); if (d < bd) { bd = d; bg = g; } }
      if (bg && bd <= infoR) {
        const k = (_rb() * e.npcs.length) | 0;
        const npc = e.npcs.splice(k, 1)[0];
        if (e.counts && npc && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
        bg.n++; e._bdtExoAt = day; S.stats.exo++;
        if (T1079_CAMP && npc) (bg.npc1079 || (bg.npc1079 = [])).push(npc);   // ★[T1079] 이탈한 사람의 econ 항목도 단이 쥔다(주민 되기)
        if (host.noteBodyExit) { if (T1078_ALL) host.noteBodyExit(vil, 'desert', 1, bg.camp, null, bg.id); else host.noteBodyExit(vil, 'desert', 1, bg.camp); }   // ★[T590] 떠나는 몸은 그 단의 은거지까지 걷는다 · ★[T1078] 켬 = 단 번호를 달아 닿는 날 그 단의 몸(`_t1078Gather`)
        log(day, `${vil.name} 절망 이탈 1명 → 도적단#${bg.id}(${bg.n}명)`);
      }
    }
    if (e._banditRisk) e._banditRisk = e._banditRisk < 0.005 ? 0 : e._banditRisk * BDT_RISK_DK; // 위험 기억 감쇠
  }
  if (T1978_PAIR_RISK) _t1978Decay();   // ★[T1978] 짝 장부 삭음(마을 기억과 같은 날 · 같은 차례)
  for (const dn of S.DENS) { // ── ③원천 소굴 재결성: 비면 카운트다운(30~60일·시드 해시) → 4~6명 ──
    if (dn.cleared) continue;
    if (S.GANGS.some(g => g.den === dn.id)) { dn.next = 0; continue; }
    if (!dn.next) { dn.next = day + BDT_DEN_CD0 + Math.floor(denRng(dn.id, dn.gen) * (BDT_DEN_CD1 - BDT_DEN_CD0 + 1)); log(day, `소굴#${dn.id} 재결성 카운트다운 — D${dn.next} 예정(${dn.gen + 1}대)`); continue; }
    if (day < dn.next) continue;
    const sz = BDT_DEN_SZ0 + Math.floor(denRng(dn.id, dn.gen * 7 + 3) * (BDT_DEN_SZ1 - BDT_DEN_SZ0 + 1));
    const g = { id: S.seq++, camp: { cx: dn.cx, cy: dn.cy }, n: sz, food: sz * BDT_DEN_FOOD, zero: 0, born: day, home: '황야', why: `주둔지 ${dn.gen + 1}대`, lootN: 0, lastLoot: day, den: dn.id, _sup: null, _supKill: 0 };
    S.GANGS.push(g); dn.gen++; dn.next = 0;
    if (T1533_P_DRIFT) _t1533Wander(g, sz, day);   // ★[T1533 ④] 떠돌이는 석기를 쥐고 온다(세계 가운데 값 · 끔 = 이 줄 무동작)
    if (T1078_ALL) g._t1078Born = sz;   // ★[T1078] 황야에서 난 사람 — 그 수만큼 그날 끝 `syncBodies` 가 소굴에 몸을 세운다(비영속 · 원천③ 그 줄)
    { const _G = _gl(); if (_G) _G.gangIn(g, g.food, true); }   // ★[T748] 재결성 비축 — 그 순간(씨앗 · 끄면 null)
    if (T1079_CAMP) _t1079Pitch(g, day);   // ★[T1079] 소굴 야영 터 — 그 자리에 흩어진 단의 옛 더미가 있으면 잇는다(안의 짐째)
    S.stats.denForm++;
    if (S.GANGS.length > S.stats.peak) S.stats.peak = S.GANGS.length;
    log(day, `소굴#${dn.id} 도적단#${g.id} ${sz}명 재결성(${dn.gen}대 — 비축 ${sz * BDT_DEN_FOOD})`);
  }
  if (T1404_GANG_FORAGE) _t1404Forage(day);   // ★[T1404 ㉡] 단의 하루 사냥 · 채집(유지비 앞 · 끔 = 이 줄 무동작)
  for (let i = S.GANGS.length - 1; i >= 0; i--) { // ── 유지비·자기조절 + 토벌 교전 판정 ──
    const g = S.GANGS[i];
    const _f0 = g.food;
    g.food = Math.max(0, g.food - g.n * BDT_UPKEEP);
    { const _G = _gl(); if (_G && _f0 > g.food) _G.gangOut(g, _f0 - g.food); }   // ★[T748] 유지비 — 오래된 것부터(끄면 null)
    if (g.food <= 0) g.zero++; else g.zero = 0;
    if (T1078_ALL) _t1078Fed(g, _f0 > 0);   // ★[T1078] 오늘 끼니를 단 비축이 댔나 — 몸의 아침 `식사`(일과 · 보이는 것만)
    if (T1469_DEN_MOVE && g.zero >= BDT_STARVE && _t1469Move(g, day)) continue;   // ★[T1469] 문이 서면 먼저 옮긴다 — 옮겼으면 이 단은 길 위(오늘 몫 끝 · 끔 = 이 줄 무동작)
    if (T1404_GANG_SIZE && g.zero >= BDT_STARVE) _t1404Leave(g, day);   // ★[T1404 ㉢] 그 땅이 먹이는 수를 넘는 사람이 떠난다(굶어 죽지 않는다 · 끔 = 아래 종전 줄)
    else if (g.zero >= BDT_STARVE) { g.n--; g.zero = Math.max(0, g.zero - 5); S.stats.starve++; log(day, `도적단#${g.id} 굶주림 이탈 1명(${g.n}명 잔류)`); if (T1078_ALL) _t1078Trim(g, 'starve'); }   // ★[T1078] 머리글 “스톡0 10일→1명씩 아사” — 은거지 몸 하나가 그 자리에서 쓰러진다
    const _F = T1104_WALK ? _t1104SupAt(g, day) : ((g._sup && day >= g._sup.eta) ? g._sup : null);   // ★[T1104 ②] 켬 = 원정 몸이 은거지에 걸어 닿았고 단이 은거지에 있다(끔 = 종전 날짜 셈 그대로)
    if (_F) { // 토벌 교전(추상 판정 — 랩 동형 계수): 무장 원정대 우세, 도적 드물게 반격 전사
      const F = _F;
      const fvil = host.villages.find(v => v.dbId === F.vilDbId) || null;
      // ★[de-abstract] 토벌 = per-entity 실전투(추상 주사위 제거): 원정대 vs 갱 — hp100·atk=10+무기×0.2·Lanchester (랩 banditDaily 동형)
      const _eA = 10 + Math.round((((fvil && fvil.econ && fvil.econ._weapQ) || 0.42)) * 20), _bA = 19; // 원정 무장 atk / 도적 스킬3 atk≈19
      const _A = [], _B = [];
      for (let z = 0; z < Math.max(1, F.force); z++) _A.push(100);
      for (let z = 0; z < Math.max(1, g.n | 0); z++) _B.push(100);
      for (let rr = 0; rr < 400; rr++) {
        const _aL = [], _bL = [];
        for (let z = 0; z < _A.length; z++) if (_A[z] > 0) _aL.push(z);
        for (let z = 0; z < _B.length; z++) if (_B[z] > 0) _bL.push(z);
        if (!_aL.length || !_bL.length) break;
        const _dA = _A.map(() => 0), _dB = _B.map(() => 0);
        for (const z of _aL) _dB[_bL[(_rb() * _bL.length) | 0]] += _eA;
        for (const z of _bL) _dA[_aL[(_rb() * _aL.length) | 0]] += _bA;
        for (let z = 0; z < _A.length; z++) if (_A[z] > 0) _A[z] -= _dA[z];
        for (let z = 0; z < _B.length; z++) if (_B[z] > 0) _B[z] -= _dB[z];
      }
      const kills = (g.n | 0) - _B.filter(h => h > 0).length, _ed = Math.max(1, F.force) - _A.filter(h => h > 0).length; // 도적 사살·원정 전사(실전투 결과)
      g.n = Math.max(0, g.n - kills);
      if (T1078_ALL && kills > 0) _t1078Trim(g, 'sup');   // ★[T1078] 사살 = 은거지 몸이 그 자리에서 쓰러진다(짐 낙하 · 누운 몸)
      g._supKill = g.n < BDT_GMIN ? 1 : 0; // 이 교전이 3명 미만으로 깎았는가(소굴 철거 인과)
      S.stats.sup++;
      let vd = '';
      if (fvil) {
        const ev = fvil.econ;
        let _gone = 0;   // ★[T590] 실제로 빠진 수(마을 3명 하한에 걸리면 _ed 보다 적다)
        for (let z = 0; z < _ed && ev && ev.npcs.length > 3; z++) { // 원정 전사 = 실제 사상만큼 마을 NPC 사망
          const k = (_rb() * ev.npcs.length) | 0;
          const npc = ev.npcs.splice(k, 1)[0];
          if (ev.counts && npc && npc.currentJob) ev.counts[npc.currentJob] = Math.max(0, (ev.counts[npc.currentJob] || 0) - 1);
          S.stats.supDead++; _gone++;
          if (process.env.T1206_NAT_DEATH !== '0') ev._t1206Due = (ev._t1206Due || 0) + 1;   // ★[T1206 ③] 원정 전사도 부장(econ 같은 문 · 다음 날 경계)
        }
        if (T1104_WALK) _t1104SupDead(F, fvil, _gone, g, _A);   // ★[T1104 ②] 원정 몸이 은거지에서 쓰러진다(실전투에서 죽은 그 차례 · 몸이 모자란 몫만 종전 까닭 줄)
        else if (_gone && host.noteBodyExit) host.noteBodyExit(fvil, 'expedition', _gone, g.camp);   // ★[T590] 원정은 추상(몸이 안 나갔다) — 집에 선 몸이 그 소굴 쪽으로 걸어 나간다(그 밖 · 회부)
        if (_ed > 0) vd = ` · 원정 ${_ed}명 전사`;
      }
      if (fvil && fvil.econ) fvil.econ._banditRisk = Math.max(0, (fvil.econ._banditRisk || 0) * 0.4); // 토벌 후 안도
      log(day, `토벌⚔: ${fvil ? fvil.name : '(소멸 마을)'} 원정대(${F.force}명) vs 도적단#${g.id} → ${kills}명 사살${vd}(${Math.max(0, g.n)}명 잔존)`);
      if (T1104_WALK) _t1104SupWon(F, fvil, g, _A, day);   // ★[T1104 ②] 단이 무너졌으면(아래 해산 줄 앞 — 더미가 아직 이 단의 것) 산 원정 몸이 더미를 싣고 · 집으로 걷는다
      g._sup = null;
    }
    if (g.n < BDT_GMIN) { // 3명 미만 해산 + ★원천③ 해산 원인 분기: 토벌 격멸=영구 철거 / 자연 해산=존속
      S.GANGS.splice(i, 1);
      S.stats.disband++;
      log(day, `도적단#${g.id} 해산(${Math.max(0, g.n)}명 잔존 — 흩어짐)`);
      if (T1079_CAMP) _t1079Break(g, day);   // ★[T1079] 더미 · 불은 그 자리에 · 남은 사람은 다른 단으로 · 없으면 마을로 걸어가 주민
      if (g.den != null) {
        const dn = S.DENS.find(d => d.id === g.den);
        if (dn && !dn.cleared) {
          if (g._supKill) { dn.cleared = day || 1; S.stats.denClear++; log(day, `소굴#${dn.id} 철거 — 토벌대 격멸(영구 정리·재결성 없음)`); }
          else { dn.next = 0; log(day, `소굴#${dn.id} 존속 — 주둔 단 자연 해산(재결성 카운트다운 재개)`); }
        }
      }
    }
  }
  for (const vil of host.villages) { // ── 토벌 파견 결정(피해 학습 임계 — 전사·사냥꾼 수 기반 추상, 실파견은 2파) ──
    const e = vil.econ;
    if (!e || !S.GANGS.length) continue;
    if ((e._banditRisk || 0) < BDT_SUP_TH || day < (e._bdtSupCd || 0)) continue;
    const c = e.counts || {}, force = Math.round((c.warrior || 0) + (c.hunter || 0));
    if (force < BDT_SUP_N) continue;
    let bg = null, bd = 1e18;
    for (const g of S.GANGS) { if (g._sup) continue; const d = Math.hypot(g.camp.cx - vil.ccx, g.camp.cy - vil.ccy); if (d < bd) { bd = d; bg = g; } }
    if (!bg || bd > BDT_SUP_R) continue;
    if (force < bg.n) { e._bdtSupCd = day + 10; continue; }   // ★[튜닝] per-entity 실전투: 열세면 자살행군 회피 — 전력 보강 대기(10일 후 재검)
    const fN = Math.min(force, Math.max(BDT_SUP_N, Math.ceil(bg.n * 1.5))), wep = Math.min(1, ((e.storage && e.storage.weapon) || 0) / Math.max(1, fN));   // ★[튜닝] 갱 1.5배 파견(per-entity 격퇴 확보)
    if (T1104_WALK) bg._sup = _t1104SupGo(vil, bg, fN, wep, day);   // ★[T1104 ②] 켬 = 원정 몸이 은거지까지 걷는다(닿는 날 = 걸음 장부 · 아래 날짜 셈 대신)
    else bg._sup = { vilDbId: vil.dbId, eta: day + Math.max(1, Math.ceil(bd / 240)), force: fN, wep }; // 도보 강행군 ~240셀/일
    if (T1104_WALK && !bg._sup) continue; // [T1184] 몸을 파견하지 못했으면 장부 원정도 없다.
    e._bdtSupCd = day + BDT_SUP_CD;
    const sent = T1104_WALK ? _t1104SupOf(bg).force : fN;
    log(day, `${vil.name} 토벌대 ${sent}명 파견 → 도적단#${bg.id}(거리 ${bd | 0}셀)${T1104_WALK ? _t1104SupTxt(bg) : ''}`);
  }
  pairSync();
  if (T1104_WALK) { _t1104SupDay(day); if (T1851_BANDIT_AFTER && S._t1851Defer) { S._t1851Defer = false; S._t1851Due = day; } else _t1104Day(day); }   // ★[T1851] 켬 + 조각 길 = 걸음 몫은 `econ:caravan` 뒤(`t1851After`)   // ★[T1104] 원정 몸(돌아옴 · 단이 사라진 원정) · 단의 걸음(길목으로 나감 · 돌아옴 · 더미에 내림) — 길목 표가 오늘 것이 된 뒤
  S.stats.gangs = S.GANGS.length;
  S.stats.members = S.GANGS.reduce((a, g) => a + g.n, 0);
  S.stats.dens = S.DENS.filter(d => !d.cleared).length;
  S.stats.denOcc = S.DENS.filter(d => !d.cleared && S.GANGS.some(g => g.den === d.id)).length;
}

// =============================================================================
// 영속(zone-local-db bandit_state 1행 JSON) + 클라 마커(1종).
// =============================================================================
function _gSave(g) { const o = _gSave0(g); if (T1104_WALK && g.t1104) o.t1104 = g.t1104; if (T1469_DEN_MOVE && g.t1469) o.t1469 = g.t1469; if (T1533_LOOT_TOOLS && g.t1533) o.t1533 = g.t1533; return T1079_CAMP ? _t1079Save(g, o) : o; }   // ★[T1104] 단의 걸음 장부(켬만 칸이 선다)   // ★[T1079] 켬 = 더미가 정본(두 칸을 안 싣는다) · 사람 기록 · 끔 = 종전 글자
function _gSave0(g) { return { id: g.id, camp: g.camp, n: g.n, food: g.food, zero: g.zero, born: g.born, home: g.home, why: g.why, lootN: g.lootN, lastLoot: g.lastLoot, den: g.den != null ? g.den : null, _sup: g._sup || null, _supKill: g._supKill || 0 , arms: g.arms || undefined, walk: g.walk || undefined }; }   // ★[T1039] `walk` 칸은 켬에서 걸어 선 단만(종전 = undefined · JSON 에 안 선다)
function _walkRow(w) {   // 길 위 장부 한 줄의 영속 칸 — 저장 · 복원이 같은 꼴(★[T1079] 표지 · ★[T1080] 길 위 칸 — 둘 다 없으면 종전 줄 그대로)
  const o = { npc: w.npc, from: w.from, to: w.to, d0: w.d0, len: w.len, ppd: w.ppd };
  if (w.t1079) o.t1079 = 1;
  if (w.t1075) o.t1075 = 1;   // ★[T1075 · T1109] 불행 이탈 표지(끔 = 칸 없음)
  if (w.t1342Home) o.t1342Home = 1;
  if (w.t1342Seen) o.t1342Seen = w.t1342Seen;   // ★[T1342] 문 앞에서 본 것(집에 닿으면 전한다 · 끔 = 칸 없음)   // ★[T1342] 문 앞에서 집으로 가는 길(한 길에 한 번 — 다시 떠도 집 문 앞에서 또 안 돌린다 · 끔 = 칸 없음)
  if (w.lastDay != null) Object.assign(o, { dep: w.dep, to0: w.to0, pack: w.pack || {}, h: w.h, hp: w.roadHp != null ? w.roadHp : w.hp, lastDay: w.lastDay, why: w.why, rr: w.rr || 0 });   // ★[T1203] 영속 칸 이름은 `hp` 그대로 — 장부 칸은 `roadHp`(저장 = 장부 줄 · 복원 = 저장 줄이 들어온다)
  return o;
}
function save(day) {
  if (process.env.T1517_WAR_SNAP !== '0' && S.ready) return; // T1561: t1544 is packed once in the atomic world graph.
  try {
    const gangs = S.GANGS.map(_gSave);
    { const _G = _gl(); if (_G) for (let i = 0; i < gangs.length; i++) { const L = _G.gangDump(S.GANGS[i]); if (L) gangs[i]._t748Lots = L; } }   // ★[T748] 갱 비축 줄(켬만 칸이 선다)
    const _road = S.ROAD.length ? { road: S.ROAD.map((r) => Object.assign({ g: _gSave(r.g), vid: r.vid, d0: r.d0, len: r.len, ppd: r.ppd }, r.t1391 ? { t1391: 1, mem: r.mem } : {})) } : {};   // ★[T1391] 모이는 단 표지 · 사람마다 떠난 날 · 길(켬 줄에만)   // ★[T1039 walk] 길 위 단(켬에서 찰 때만 칸이 선다 · 몸 pid 는 비영속)
    const _walk = S.WALK.length ? { walk: S.WALK.map(_walkRow) } : {};   // ★[T1108] 저장 줄 하나(해체 · T1079 해산 같은 꼴 · 길 위 칸은 켬 줄에만)   // ★[T1079] 해산 몸의 주민 걷기 표식(켬만 · 끔 = undefined = JSON 에 안 선다)   // ★[T765] 길 위 장부(켬에서 찰 때만 칸이 선다 · 몸 pid 는 비영속)
    const _sups = (T1104_WALK && S.SUPS && S.SUPS.length) ? { sups: S.SUPS.map(_t1104SupSave) } : {};   // ★[T1104] 걷는 원정(켬에서 찰 때만 칸이 선다 · 몸 pid 는 비영속)
    const _t1544 = T1544_BANDIT_SAVE ? _t1544Dump() : null;   // ★[T1544] 도적 몸 줄(켬만 칸이 선다 · 끔 = 종전 바이트)
    if (_t1544 && T1978_PAIR_RISK && S.t1978 && S.t1978.size) _t1544.t1978 = [...S.t1978].map(([k, e]) => [k, e.r, e.n, e.d]);   // ★[T1978 · T1987 덧] 짝 장부를 T1544 칸에(켬 · 찬 때만 칸이 선다 = 끔 · 빈 장부는 종전 바이트)
    S.db.upsertBanditState(S.zoneId, JSON.stringify({ seq: S.seq, denSeq: S.denSeq, dens: S.DENS, gangs, stats: { ...S.stats, log: undefined }, ..._walk, ..._road, ..._sups, ...(_t1544 ? { t1544: _t1544 } : {}) }), day);
    if (T1079_CAMP) _t1079Flush();   // ★[T1079] 더미 행(존 건물 data) — 바뀐 것만 DB · 클라에
  } catch (e) {
    console.error(`[${S.zoneId}] 🏴 [도적] 저장 실패(다음 날 재시도):`, e.message);
  }
}
function restore(row) {
  const d = JSON.parse(row.data);
  S.seq = d.seq || 1; S.denSeq = d.denSeq || 1;
  S.DENS = Array.isArray(d.dens) ? d.dens : [];
  S.GANGS = (Array.isArray(d.gangs) ? d.gangs : []).map(g => ({ ...g, _sup: g._sup || null, _supKill: g._supKill || 0 }));
  if (d.stats) Object.assign(S.stats, d.stats, { log: S.stats.log });
  if (T1079_CAMP) for (const g of S.GANGS) if (g.t1079) _t1079Relink(g);   // ★[T1079] 더미 행을 다시 잇는다(그 자리 · 그 단 표식 — 존 건물 행 문)
  if (Array.isArray(d.road)) S.ROAD = d.road.map((r) => Object.assign({ g: { ...r.g, _sup: r.g._sup || null, _supKill: r.g._supKill || 0 }, vid: r.vid, d0: r.d0, len: r.len, ppd: r.ppd, pids: [] }, r.t1391 ? { t1391: 1, mem: Array.isArray(r.mem) ? r.mem : [] } : {}));   // ★[T1391] 모이는 단 표지 · 사람마다 떠난 날 · 길   // ★[T1039 walk] 다시 뜨면 몸 없이 장부만(닿는 날 단이 선다 · 걸어온 몸 0)
  if (T1104_WALK) S.SUPS = Array.isArray(d.sups) ? d.sups.map((F) => Object.assign({}, F, { pids: [], bag: {} })) : [];   // ★[T1104] 다시 뜨면 몸은 마을에 다시 선다. 몸 결속 없는 원정은 T1184 하루 절에서 취소한다
  if (Array.isArray(d.walk)) S.WALK = d.walk.map((w) => { const r = Object.assign(_walkRow(w), { pid: null }); if (r.hp !== undefined) { r.roadHp = r.hp; delete r.hp; } return r; });   // ★[T1203] 저장 칸 `hp` → 장부 칸 `roadHp`   // ★[T1108] 복원 줄 하나 — 다시 뜨면 몸 없이 장부만(몸은 비영속) · `t1079` 표지 · 길 위 칸 그대로
  if (T1544_BANDIT_SAVE && d.t1544) _t1544Load(d.t1544);   // ★[T1544] 저장된 몸을 그 pid · 그 칸으로(이미 마을 몸 차례에 섰으면 그 몸) · 단 → 몸 줄
  console.log(`[${S.zoneId}] 🏴 [도적] 복원: 소굴 ${S.DENS.length}곳(생존 ${S.DENS.filter(x => !x.cleared).length}) · 도적단 ${S.GANGS.length}(총원 ${S.GANGS.reduce((a, g) => a + g.n, 0)}) · 저장 day ${row.day}`);
}
function clientCamps() { // 마커 1종: 활동 단(n>0) + 빈 소굴(n=0, 재결성 대기 — 클라가 흐리게). 철거 소굴 제외.
  if (!S.ready) return null;
  const out = [];
  for (const g of S.GANGS) out.push({ x: Math.round(g.camp.cx * SZ + SZ / 2), y: Math.round(g.camp.cy * SZ + SZ / 2), n: g.n });
  for (const dn of S.DENS) {
    if (dn.cleared) continue;
    if (S.GANGS.some(g => g.den === dn.id)) continue;
    out.push({ x: dn.cx * SZ + SZ / 2, y: dn.cy * SZ + SZ / 2, n: 0 });
  }
  return out;
}
function broadcastCampsIfChanged() {
  const camps = clientCamps() || [];
  const sig = camps.map(c => c.x + ',' + c.y + ',' + c.n).join(';');
  if (sig === S.campSig) return;
  S.campSig = sig;
  try { S.host.broadcast({ type: 'bandit_camps', camps }); } catch (_) { }
}

// =============================================================================
// ★[2파 도적 실체 최소] 소굴·은거지 배회 NPC — 단(gang)당 min(3, n)명을 은거지 주변에 실체화.
//   경제 효과 0(연출 전용 — 약탈·위험은 econ 주사위가 전부, 이중계상 금지 계약). 이동은 기존 npcStep
//   배회 AI(홈=은거지·워크=은거지 둘레)에 위임 — dormant 패턴(캐러밴·마을 NPC와 동일 수명주기).
//   비영속: pid는 저장 안 함(부팅 시 단 상태에서 재실체화). BANDIT_BODIES=0 → 완전 생략(무해).
//   보류(계획서 판단): 캐러밴 요격 연출·고립 NPC 습격·토벌 실파견 — 수치 등가(econ 소유)라 후속 웨이브.
// =============================================================================
const BODIES_ON = process.env.BANDIT_BODIES !== '0';
const BDT_BODY_PER_GANG = 3;   // 단당 실체 상한(랩 '소굴 마커 주변 2~3명' — 규모 미니 유지)
function despawnBody(pid) {
  const { players, npcs, broadcast } = S.host;
  if (players && players.has(pid)) { players.delete(pid); npcs.delete(pid); try { broadcast({ type: 'player_left', pid }); } catch (_) { } }
}
// ★[T1039] `boot` = 부팅 실체화(걸어 선 단도 종전처럼 세운다) · `adopt` = { gid, n } — 그 단 하나만 · 새 몸 줄을 걸어온 몸 n 이 받는다(`_t1039Adopt` 가 존 문을 잠깐 바꿔 끼운다)
function syncBodies(boot, adopt) {
  if (!BODIES_ON || !S.host || !S.host.spawnNpc || !S.host.players) return;
  const players = S.host.players;
  if (!S.bodies) S.bodies = new Map(); // gangId → [pid,...]
  const liveG = new Map(S.GANGS.map(g => [g.id, g]));
  if (!adopt) for (const [gid, pids] of [...S.bodies]) { // 단 소멸·축소 회수 + stale 청소
    const g = liveG.get(gid);
    for (let i = pids.length - 1; i >= 0; i--) { if (!players.has(pids[i])) pids.splice(i, 1); }
    if (T1078_ALL) { _t1078Settle(g, gid, pids); continue; }   // ★[T1078] 단이 흩어졌으면 몸이 걸어 나가고 · 몸이 사람보다 많으면 그 수만큼 쓰러진다(지움 0)
    const want = g ? Math.min(BDT_BODY_PER_GANG, g.n) : 0;
    while (pids.length > want) despawnBody(pids.pop());
    if (!g && !pids.length) S.bodies.delete(gid);
  }
  for (const g of S.GANGS) { // 신규·증원
    if (adopt && g.id !== adopt.gid) continue;   // ★[T1039 walk] 걸어온 몸 받기 — 그 단 하나만
    const pids = S.bodies.get(g.id) || [];
    const want = adopt ? Math.min(_t1078Cap(g), pids.length + adopt.n) : T1078_ALL ? _t1078Want(g, pids, boot) : (T1039_WALK && g.walk && !boot) ? pids.length : (boot && S._t1544R) ? pids.length : Math.min(BDT_BODY_PER_GANG, g.n);   // ★[T1544] 되살린 몸만   // ★[T1039 walk] 걸어 선 단은 새 몸 0(걸어온 몸이 단의 몸 · 부팅 실체화만 종전) · ★[T1078] 켬 = 새 몸은 부팅 · 소굴 재결성만(`_t1078Want`)
    const cx = g.camp.cx * SZ + SZ / 2, cy = g.camp.cy * SZ + SZ / 2;
    while (pids.length < want) {
      _bSeed(g.camp.cx, g.camp.cy);   // ★[T350] 실체 도적이 서는 자리 — 은거지 셀이 씨
      const a = _rb() * Math.PI * 2, r = 40 + _rb() * 80; // 홈=은거지 곁(±셀 몇), 워크=둘레 도넛(~2~15셀) — 배회 반경
      const wa = _rb() * Math.PI * 2, wr = 80 + _rb() * 400;
      let p = null;
      try {
        p = S.host.spawnNpc({
          x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r,
          name: '도적', villageId: 'bandit_den', villageName: '도적 은거지',
          npcHomeX: cx, npcHomeY: cy, npcWorkX: cx + Math.cos(wa) * wr, npcWorkY: cy + Math.sin(wa) * wr,
          skipHouse: true,
        });
      } catch (_) { break; }
      if (!p) break;
      p.simJob = 'bandit';   // 클라 이모지·구분(마을 simJob 경로 재사용 — npcPids 밖이라 마을 로직 무접촉)
      if (S.host.bodySh) p._sh = S.host.bodySh(`bandit_${g.id}_${p.pid}`);   // ★[T841] 몸 주사위 신원 = 판 씨 + (단 · 몸 번호) — T822 켬에서만(끔 = 호스트가 null · 이 줄 0)
      pids.push(p.pid);
      if (T1078_ALL) { p._bdtGid = g.id; p._t1078Fed = g.food > 0 ? 1 : 0; }   // ★[T1078] 이 몸은 이 단 사람(죽으면 n −1 · 일과 문)
    }
    if (pids.length) S.bodies.set(g.id, pids);
    if (g._t1039Leave) {   // ★[T1039 spawn] 단 몸이 선 그 틱 — 단이 된 사람 몫의 마을 몸을 거둔다(떠남 표 · 순간이동 0) · 몸을 못 세웠으면 종전 까닭 줄(걸어 나감)
      const L = g._t1039Leave; g._t1039Leave = null;
      if (pids.length) S.host.t1039Leave(L.vil, L.n, g.camp);
      else if (S.host.noteBodyExit) S.host.noteBodyExit(L.vil, 'bandit', L.n, g.camp);
    }
  }
  let tot = 0; for (const pids of S.bodies.values()) tot += pids.length;
  if (tot !== S._bodyN) { S._bodyN = tot; console.log(`[${S.zoneId}] 🏴 [도적] 배회 실체 ${tot}명(단 ${S.GANGS.length}곳 — 연출 전용·econ 무접촉)`); }
}

// ═══ ★★[T1078] 단원 = 몸 — 몸 쪽 문(손잡이 `T1078_BANDIT_ALL` 켬에서만 불린다 · 머리글 T1078 줄) ═══
//   한 정본: 단 기록 `g.n` 이 사람 수다. 몸은 그 사람의 몸이고 · 몸 + 그 단으로 걷는 몸 ≤ n 을 지킨다(몸 없는 사람 = 마을 가시 몸 상한 밖에서 온 사람 — 회부).
function _t1078Cap(g) { return T1078_ALL ? g.n : Math.min(BDT_BODY_PER_GANG, g.n); }   // 단 몸 상한 — 켬 = n(3 걷기) · 끔 = 종전 min(3, n)
function _t1078Want(g, pids, boot) {   // 이 단에 오늘 설 몸 — 부팅 실체화 = n(몸 비영속 · 종전 그대로 은거지에) · 그 밖 = 지금 몸 + 황야에서 난 사람(소굴 재결성)
  if (boot) return S._t1544R ? pids.length : g.n;   // ★[T1544] 몸을 저장에서 되살렸다 — 그 몸만(새 몸 0)
  const b = g._t1078Born || 0; g._t1078Born = 0;
  return Math.min(g.n, pids.length + b);
}
function _t1078St() { return S.stats.t1078 || (S.stats.t1078 = { dead: {}, out: 0, join: 0 }); }   // 켬에서만 칸이 선다(끔 = 저장 줄 바이트 같음)
function _t1078Walkers(gid) { return S.host.t1078Walkers ? S.host.t1078Walkers().filter((w) => w.gid === gid) : []; }
function _t1078Die(g, pid, why) {   // 몸이 그 자리에서 쓰러진다 — T590 ⓐ 문(짐 절반 낙하 · 누운 몸 · `corpseMs` 뒤 거둠)
  const p = S.host.players.get(pid); if (!p) return false;
  p._bdtGid = undefined;
  if (S.host.t1078Die) S.host.t1078Die(p, why); else despawnBody(pid);
  const st = _t1078St(); st.dead[why] = (st.dead[why] || 0) + 1;
  return true;
}
function _t1078Trim(g, why) {   // 사람이 줄었다(토벌 사살 · 굶어 죽음 · 그 밖) — 몸 + 걷는 몸 > n 이면 그 수만큼 쓰러진다(은거지 몸부터 · 맨 뒤 = 가장 늦게 든 몸)
  const pids = (S.bodies && S.bodies.get(g.id)) || [];
  for (let i = pids.length - 1; i >= 0; i--) if (!S.host.players.has(pids[i])) pids.splice(i, 1);
  const walk = _t1078Walkers(g.id);
  let over = pids.length + walk.length - Math.max(0, g.n), k = 0;
  while (over > 0 && pids.length) { if (_t1078Die(g, pids.pop(), why)) k++; over--; }
  while (over > 0 && walk.length) { if (_t1078Die(g, walk.pop().pid, why)) k++; over--; }
  return k;
}
function _t1078Out(pid) {   // 흩어진 단의 몸 — 가장 가까운 산 마을로 걸어 나간다(T577 ⓐ 받는 마을 그 셈 · T590 `move` 걸음 — 닿으면 거둠 · 주민 되기는 T1079 ④ · T1080)
  if (T1079_CAMP) return _t1079Home(pid, null, null);   // ★[T1079 ④] 켬 = 그 마을까지 길 위 장부로 걸어 닿는 날 내린다(몸 짐 무기 → 그 마을 곳간 · 사람 기록이 있으면 주민)
  const p = S.host.players.get(pid); if (!p) return false;
  p._bdtGid = undefined;
  let to = _nearLive(null, p.x / SZ, p.y / SZ).best;
  if (!to) { let bd = 1e18; for (const v of S.host.villages) { const d = Math.hypot(v.ccx - p.x / SZ, v.ccy - p.y / SZ); if (d < bd) { bd = d; to = v; } } }   // 산 마을이 없다 — 아무 마을이나 가장 가까운 곳
  if (!to || !S.host.t1078Out) { despawnBody(pid); return false; }
  S.host.t1078Out(p, to);
  _t1078St().out++;
  return true;
}
function _t1078Settle(g, gid, pids) {   // `syncBodies` 회수 줄의 켬 갈래 — 단이 없으면 몸이 걸어 나가고 · 있으면 넘친 몸이 쓰러진다
  if (!g) { while (pids.length) _t1078Out(pids.pop()); S.bodies.delete(gid); return; }
  if (pids.length + _t1078Walkers(gid).length > g.n) _t1078Trim(g, 'other');
}
function _t1078Gather(day) {   // 도적 하루 — 그 단으로 걷던 몸(절망 이탈)이 닿았으면 단의 몸(T1039 받기 문 그대로) · 단이 흩어졌으면 그 몸도 마을로
  if (!S.host.t1078Walkers) return 0;
  let n = 0;
  for (const w of S.host.t1078Walkers()) {
    const g = S.GANGS.find((x) => x.id === w.gid);
    if (!g) { if (!S.ROAD.some((r) => r.g.id === w.gid)) _t1078Out(w.pid); continue; }
    if (!w.arrived) continue;
    const pids = (S.bodies && S.bodies.get(g.id)) || [];
    if (pids.length >= g.n) { _t1078Out(w.pid); continue; }   // 자리가 없다(지킴 — `_t1078Trim` 이 걷는 몸을 세므로 서지 않는 줄)
    const p = S.host.t1039Join(w.pid, true); if (!p) continue;
    _t1039Adopt(g, [p]); n++;
    if (T1079_CAMP) _t1079Unload(p, g);   // ★[T1079] 합류한 몸 짐의 무기 → 이 단 더미
  }
  if (n) { _t1078St().join += n; log(day, `걸어온 몸 ${n}이 단에 들었다(절망 이탈 — 은거지에 닿음) [T1078]`); }
  return n;
}
function _t1078Fed(g, fed) { const pids = S.bodies && S.bodies.get(g.id); if (pids) for (const pid of pids) { const p = S.host.players.get(pid); if (p) p._t1078Fed = fed ? 1 : 0; } }
// 존 `damagePlayer` NPC 갈래가 부른다(사람 · 짐승 · 화살 — 출처 앞 낱말) — 켬 · 이 단 몸이면 단 n −1 · 그 자리에 쓰러진다(되살림 0 · 순간이동 0)
function t1078Died(p, source) {
  if (!T1078_ALL || !S.host || !p || p._bdtGid == null) return false;
  const gid = p._bdtGid, rd = S.ROAD.find((r) => r.g.id === gid) || null;
  const g = S.GANGS.find((x) => x.id === gid) || (rd ? rd.g : null);
  const pids = S.bodies && S.bodies.get(gid); if (pids) { const i = pids.indexOf(p.pid); if (i >= 0) pids.splice(i, 1); }
  if (rd && rd.pids) { const i = rd.pids.indexOf(p.pid); if (i >= 0) rd.pids.splice(i, 1); }
  const why = String(source || 'unknown').split(':')[0] || 'unknown';
  if (g) g.n = Math.max(0, g.n - 1);
  _t1078Die(g, p.pid, why);
  log(S.host.world ? S.host.world.day : 0, `도적단#${gid} 1명 쓰러짐(${why}) — ${g ? g.n : 0}명 남음 [T1078]`);
  return true;
}

// ═══ ★★[T1079] 은거지 = 시설 · 짐 더미 — 도적 쪽 문(손잡이 `T1079_BANDIT_CAMP` 켬에서만 불린다 · 머리글 T1079 줄) ═══
//   더미 P = { fire, pile(존 건물 — chest), gid } · 더미 칸 = `pile.data` 의 `food` · 무기 짐 이름(`ARMS_RES`) · `_bandit`(쥔 단) · `_left`(흩어진 날) · `_t748Lots`(흩어진 뒤의 로트 줄).
function _t1079St() { return S.stats.t1079 || (S.stats.t1079 = { pitch: 0, adopt: 0, left: 0, join: 0, joinN: 0, out: 0, home: 0, homeBody: 0, noRec: 0, hand: 0, vilArms: 0, unload: 0, relink: 0, lost: 0 }); }   // 켬에서만 칸이 선다
function _t1079Map() { return S.t1079P || (S.t1079P = new Map()); }
function _t1079Carry() { return S.t1079C || (S.t1079C = new Set()); }
function _t1079Recs(g) { const a = g.npc1079, n = Math.max(0, g.n | 0); if (a && a.length > n) a.length = n; return a || []; }   // 준 사람만큼 기록도(맨 뒤부터 — 누가 줄었나는 몸과 같이 모른다)
function _armsView(P) {   // 단 기록 `g.arms` 자리 — 더미 칸의 무기 짐 이름만 비추는 문(값은 더미에만 있다)
  const D = () => P.pile.data, is = (k) => typeof k === 'string' && ARMS_RES.has(k);
  return new Proxy({}, {
    get: (t, k) => (is(k) ? D()[k] : undefined),
    set: (t, k, v) => { if (is(k)) D()[k] = v; return true; },
    has: (t, k) => is(k) && D()[k] != null,
    ownKeys: () => Object.keys(D()).filter(is),
    getOwnPropertyDescriptor: (t, k) => (is(k) && D()[k] != null ? { value: D()[k], enumerable: true, configurable: true, writable: true } : undefined),
  });
}
function _t1079Bind(g, P) {   // 단 기록의 숫자 칸 둘을 걷고 더미 칸을 읽고 쓰는 문으로(사본 0)
  P.gid = g.id;
  const view = _armsView(P);
  Object.defineProperty(g, '_t1079', { value: P, writable: true, configurable: true, enumerable: false });
  Object.defineProperty(g, 'food', { get: () => +P.pile.data.food || 0, set: (v) => { P.pile.data.food = v; }, enumerable: true, configurable: true });
  Object.defineProperty(g, 'arms', { get: () => view, set: (v) => { for (const k of Object.keys(v || {})) if (ARMS_RES.has(k)) P.pile.data[k] = v[k]; }, enumerable: true, configurable: true });
}
function _t1079Unbind(g) {   // 흩어진 단 — 더미는 그 자리에 남고 단 기록엔 아무것도 없다
  Object.defineProperty(g, 'food', { value: 0, writable: true, enumerable: true, configurable: true });
  Object.defineProperty(g, 'arms', { value: undefined, writable: true, enumerable: true, configurable: true });
  g._t1079 = null;
}
function _t1079Pitch(g, day) {   // 단이 선 그 순간 — 야영 터(불 · 짐 더미) · 그 자리 옛 더미는 잇는다 · 단의 비축 · 무기 짐을 더미로 옮긴다
  if (g._t1079 || !S.host || !S.host.t1079Pitch) return false;
  const P = S.host.t1079Pitch(g.camp); if (!P || !P.pile) return false;
  const d = P.pile.data, st = _t1079St(), food = +g.food || 0, arms = g.arms || null;
  const old = Array.isArray(d._t748Lots) ? d._t748Lots : null; delete d._t748Lots;
  const had = { food: +d.food || 0, arms: Object.keys(d).filter((k) => ARMS_RES.has(k)).reduce((a, k) => a + (+d[k] || 0), 0) };
  d.food = had.food + food;
  if (arms) for (const k of Object.keys(arms)) if (ARMS_RES.has(k)) d[k] = (+d[k] || 0) + (+arms[k] || 0);
  d._bandit = g.id; delete d._left;
  P.pile.ownerId = 'bandit_den';
  delete g.food; delete g.arms;
  _t1079Bind(g, P);
  { const _G = _gl(); if (_G && old && old.length) _G.gangLoad(g, old.concat(_G.gangDump(g) || [])); }   // ★[T748] 옛 더미의 로트 줄이 앞(오래된 것)
  _t1079Map().set(P.pile.id, P);
  st.pitch++;
  if (P.adopted) { st.adopt++; log(day, `도적단#${g.id} 은거지(${g.camp.cx},${g.camp.cy})의 옛 짐 더미를 잇는다 — 식량 ${had.food.toFixed(1)} · 무기 짐 ${had.arms.toFixed(2)} [T1079]`); }
  return true;
}
function _t1079Relink(g) {   // 다시 뜸 — 그 자리 그 단의 더미 행을 잇는다(없으면 비축 0)
  delete g.t1079;
  const P = S.host && S.host.t1079Find ? S.host.t1079Find(g.camp, g.id) : null;
  if (!P || !P.pile) { g.food = 0; return false; }
  _t1079Bind(g, P); _t1079Map().set(P.pile.id, P); _t1079St().relink++;
  return true;
}
function _t1079Save(g, o) {   // 저장 줄 — 더미가 정본이면 두 칸을 안 싣는다 · 사람 기록(econ 항목 그대로 — 옮김)은 싣는다
  if (g._t1079) { delete o.food; delete o.arms; o.t1079 = 1; }
  if (g.npc1079 && g.npc1079.length) o.npc1079 = g.npc1079;
  return o;
}
function _t1079Flush() { if (!S.t1079P || !S.host || !S.host.t1079Flush) return; for (const P of S.t1079P.values()) S.host.t1079Flush(P); }
function _t1079Hand(g, p) {   // 남은 사람 제 무기 — 한 사람 한 자루(더미 → 몸 짐)
  const a = g.arms; if (!p || !a || !((+a.weapon || 0) >= 1)) return 0;
  a.weapon = +a.weapon - 1;
  p.inventory = p.inventory || {}; p.inventory.weapon = (+p.inventory.weapon || 0) + 1;
  _t1079Carry().add(p.pid); _t1079St().hand++;
  return 1;
}
function _t1079Unload(p, g) {   // 합류한 몸 짐의 무기 → 그 단 더미
  if (!p || !p.inventory) return 0;
  let k = 0; const a = g.arms || (g.arms = {});
  for (const r of Object.keys(p.inventory)) if (ARMS_RES.has(r) && (+p.inventory[r] || 0) > 0) { a[r] = (+a[r] || 0) + +p.inventory[r]; k += +p.inventory[r]; p.inventory[r] = 0; }
  _t1079Carry().delete(p.pid); if (k) _t1079St().unload += k;
  return k;
}
function _t1079Break(g, day) {   // 해산 — 더미 · 불은 그 자리에 · 남은 사람은 가까운 다른 단으로(정보범위) · 없으면 가장 가까운 산 마을로 걸어가 주민
  const H = S.host, st = _t1079St();
  _t1078Trim(g, 'other');
  const s = Math.max(0, g.n | 0), recs = _t1079Recs(g).slice();
  const pids = ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => H.players.has(pid));
  if (S.bodies) S.bodies.delete(g.id);
  const infoR = _infoR(H);   // 절망 이탈 합류 그 반경(한 자리)
  let bg = null, bd = 1e18;
  if (s > 0) for (const o of S.GANGS) { const d = Math.hypot(o.camp.cx - g.camp.cx, o.camp.cy - g.camp.cy); if (d < bd) { bd = d; bg = o; } }
  if (bg && bd > infoR) bg = null;
  if (bg) {
    bg.n += s;
    if (recs.length) (bg.npc1079 || (bg.npc1079 = [])).push(...recs);
    for (const pid of pids) { const p = H.players.get(pid); if (!_t1104Away(p)) _t1079Hand(g, p); if (!(H.t1079Walk && H.t1079Walk(p, bg.camp, bg.id))) despawnBody(pid); }   // ★[T1104] 길목에 나간 몸은 은거지 더미에서 제 무기를 못 집는다(끔 = 늘 은거지)
    st.join++; st.joinN += s;
    log(day, `도적단#${g.id} 남은 ${s}명 → 도적단#${bg.id}(${Math.round(bd)}셀)에 합류 — 몸 ${pids.length}이 그 은거지로 걷는다 [T1079]`);
  } else if (s > 0) {
    let r = 0;
    for (const pid of pids) { const p = H.players.get(pid); if (!_t1104Away(p)) _t1079Hand(g, p); _t1079Home(pid, r < recs.length ? recs[r++] : null, g.camp); }   // ★[T1104] 같은 줄
    for (; r < recs.length; r++) _t1079Home(null, recs[r], g.camp);   // 몸 없는 사람(기록만 — 마을 가시 몸 상한 밖에서 온 사람)
    log(day, `도적단#${g.id} 남은 ${s}명 → 가장 가까운 산 마을로 걸어간다(몸 ${pids.length} · 사람 기록 ${recs.length}) [T1079]`);
  }
  const P = g._t1079;
  if (P && T1104_WALK) _t1104Drop(g, P, day);   // ★[T1104] 몸 없는 사람이 쥐던 노획(장부)은 더미에(몸 짐은 그 몸과 같이 간다)
  if (P) {
    const d = P.pile.data;
    { const _G = _gl(); if (_G) { const L = _G.gangDump(g); if (L) d._t748Lots = L; } }   // 로트 줄이 더미에 남는다(그 자리를 잇는 단이 다시 싣는다)
    delete d._bandit; d._left = day; P.pile.ownerId = 'public'; P.gid = null;
    st.left++;
    _t1079Unbind(g);
    log(day, `도적단#${g.id} 짐 더미가 은거지(${g.camp.cx},${g.camp.cy})에 남았다 — 식량 ${(+d.food || 0).toFixed(1)} · 무기 짐 ${Object.keys(d).filter((k) => ARMS_RES.has(k)).map((k) => k + ' ' + (+d[k]).toFixed(2)).join(' · ') || '없음'} [T1079]`);
  }
}
function _t1079Home(pid, npc, cell) {   // 가장 가까운 산 마을로 — 몸은 걷고(T590 `move` · 닿아도 안 거둔다) 길 위 장부(T765 `S.WALK` · 닿는 날 = 걸음 장부)가 닿는 날 내린다
  const H = S.host, p = pid != null ? H.players.get(pid) : null;
  const cx = p ? p.x / SZ : cell ? cell.cx : null, cy = p ? p.y / SZ : cell ? cell.cy : null;
  if (cx == null || (!p && !npc)) return false;
  let to = _nearLive(null, cx, cy).best;
  if (!to) { let bd = 1e18; for (const v of H.villages) { if (!v.econ) continue; const d = Math.hypot(v.ccx - cx, v.ccy - cy); if (d < bd) { bd = d; to = v; } } }
  if (!to) { if (p) { despawnBody(pid); _t1079St().lost++; } return false; }
  let L = null;
  if (p) { p._bdtGid = undefined; L = H.t1079Home ? H.t1079Home(p, to) : null; if (!L) { despawnBody(pid); _t1079St().lost++; return false; } }
  else L = H.t1079Len ? H.t1079Len({ cx, cy }, to) : { len: 0, ppd: 0 };
  S.WALK.push(Object.assign({ npc: npc || null, from: null, to: to.dbId, d0: H.world.day, len: L.len, ppd: L.ppd, pid: p ? pid : null, t1079: 1 },
    _walkLife(H.world.day, to.dbId, null, 't1079')));   // ★[T1108] 걷기 문 하나 — 길 위 하루가 해체 남은 사람과 같다(제 짐 = 빈 짐 · 더미는 그 자리에 남는다 — T1079 문 4 ⓑ)
  _t1079St().out++;
  return true;
}
function _t1079Arrive(w, to, day) {   // 닿았다 — 몸 짐 무기는 그 마을 곳간 · 사람 기록이 있으면 주민(종전 두 줄 + 붙기 문 `t765Join`) · 없으면 몸은 거둔다(회부)
  const H = S.host, st = _t1079St(), p = w.pid != null ? H.players.get(w.pid) : null;
  let k = 0;
  if (p && p.inventory) for (const r of Object.keys(p.inventory)) if (ARMS_RES.has(r) && (+p.inventory[r] || 0) > 0) { const St = to.econ.storage || (to.econ.storage = {}); St[r] = (St[r] || 0) + +p.inventory[r]; k += +p.inventory[r]; p.inventory[r] = 0; }
  if (w.pid != null) _t1079Carry().delete(w.pid);
  st.vilArms += k;
  if (w.npc) { _econJoin(to, w.npc); st.home++; if (H.t765Join && H.t765Join(w.pid, to, w.npc)) st.homeBody++; }
  else { st.noRec++; if (p && H.t1079Gone) H.t1079Gone(w.pid); }
  log(day, `해산한 도적 1명이 ${to.name}에 닿았다 — ${w.npc ? '주민' : '사람 기록 없음(몸 거둠)'}${k ? ` · 무기 짐 ${k} → 곳간` : ''} [T1079]`);
}
// 증인(관찰기 `t1079-observe` · 하네스 `test-bandit-camp`) — 읽기만
function t1079() {
  let W = null; try { W = require('./weights'); } catch (e) { W = null; }
  const kg = (d) => Object.keys(d).filter((k) => k === 'food' || ARMS_RES.has(k)).reduce((a, k) => a + (+d[k] || 0) * (W ? W.kgOfOrDefault(k) : 0), 0);
  const piles = S.t1079P ? [...S.t1079P.values()].map((P) => { const d = P.pile.data || {}; const arms = {}; for (const k of Object.keys(d)) if (ARMS_RES.has(k)) arms[k] = +d[k] || 0;
    return { id: P.pile.id, fire: P.fire ? P.fire.id : null, x: P.pile.x, y: P.pile.y, owner: P.pile.ownerId, gid: d._bandit != null ? d._bandit : null, left: d._left != null ? d._left : null, food: +d.food || 0, arms, kg: +kg(d).toFixed(3), lots: Array.isArray(d._t748Lots) ? d._t748Lots.length : 0 }; }) : [];
  const carry = S.t1079C && S.host ? [...S.t1079C].map((pid) => { const p = S.host.players.get(pid); return { pid, alive: !!p, weapon: p && p.inventory ? +p.inventory.weapon || 0 : 0 }; }) : [];
  return { on: T1079_CAMP, stat: S.stats.t1079 ? JSON.parse(JSON.stringify(S.stats.t1079)) : null, piles, carry, walk: S.WALK.filter((w) => w.t1079).map((w) => ({ pid: w.pid, rec: !!w.npc, to: w.to, d0: w.d0, len: w.len, ppd: w.ppd })) };
}
// ═══ ★★[T1104] 약탈 · 토벌 = 맵 위 사건 — 도적 쪽 문(손잡이 `T1104_BANDIT_WALK` 켬에서만 불린다 · 머리글 T1104 줄) ═══
//   단의 걸음 장부 `g.t1104` = { st: 'camp' | 'out'(길목으로 · 길목에 섬) | 'back'(은거지로), d0 · len · ppd(걸음 장부 — T765 · T1039 의 그 닿음 식),
//     tc(노리는 캐러밴) · leg(그 구간) · x · y(길목 px) · s(그 길에서 길목까지 px) · clen(그 길 px) · ds(캐러밴 장부가 길목을 지나는 날) · met(만난 날) · carry(몸 없는 사람이 쥔 노획) }.
//   걷는 원정 `S.SUPS[]` = { id, gid, vilDbId, force, wep, st: 'go' | 'home', d0 · len · ppd, pids(원정 몸) · bag(몸마다 실은 것) · camp }.
function _t1104St() { return S.stats.t1104 || (S.stats.t1104 = { out: 0, met: 0, miss: 0, back: 0, home: 0, food: 0, arms: 0, keep: 0, ledger: 0, drop: 0, boot: 0, far: 0,
  supGo: 0, supBodies: 0, supWait: 0, supFight: 0, supFell: 0, supWon: 0, supLoad: 0, supHome: 0, supStore: 0, supEmpty: 0 }); }   // 켬에서만 칸이 선다
function _t1184Here(p, cx, cy) { return !!p && Math.floor(p.x / SZ) === cx && Math.floor(p.y / SZ) === cy; }
function _t1104At(L, day) { return !!L && L.ppd > 0 && (day - L.d0) * L.ppd >= L.len - 0.5; }   // 걸음 장부 닿음(T765 `_t765Arrive` · T1039 `_t1039Arrive` 그 식)
function _t1104Eta(L) { return L && L.ppd > 0 ? L.d0 + Math.ceil(Math.max(0, L.len - 0.5) / L.ppd) : null; }
function _t1104Away(p) { return T1104_WALK && !!p && p._t1104W != null; }   // 이 몸은 지금 은거지 밖을 걷는다(길목 · 돌아옴)
function _t1104Bodies(g) { const pids = (S.bodies && S.bodies.get(g.id)) || []; const out = []; for (const pid of pids) { const p = S.host.players.get(pid); if (p && !p.isDown && p.hp > 0) out.push(p); } return out; }
function _t1104Key(a, b) { return a.name < b.name ? a.name + '|' + b.name : b.name + '|' + a.name; }   // 길목 표 열쇠(종전 `banditGang` 의 그 열쇠)
function _t1104Leg(c, byE) {   // 캐러밴의 지금 구간 — 마을 둘(그 방향) · 장부 날(T661 `_t661Anchor` 의 D0 · D1 — 가는 길 출발일 → 도착일 · 귀로 도착일 → 집 도착일)
  if (!c || (c.state !== 'outbound' && c.state !== 'inbound')) return null;
  const A = byE.get(c.from), B = byE.get(c.to); if (!A || !B) return null;
  const out = c.state === 'outbound';
  return { from: out ? A : B, to: out ? B : A, D0: out ? c.departDay : c.arriveDay, D1: out ? c.arriveDay : c.returnArriveDay, leg: c.state };
}
function _t1104Lc(clen, D0, D1, d) { return clen * Math.min(1, Math.max(0, (d - D0) / Math.max(1, D1 - D0))); }   // 캐러밴 장부 진척(T661 `_t661Target` 식)
function _t1104Pass(C, lg) { for (let d = lg.D0 + 1; d <= Math.max(lg.D0 + 1, lg.D1); d++) if (_t1104Lc(C.clen, lg.D0, lg.D1, d) >= C.s) return d; return null; }   // 장부가 길목을 지나는 날
function _t1104Choke(g, from, to) {   // 그 길(from → to · 교역로 정점 px)에서 은거지에 가장 가까운 정점 = 길목(단마다 · 방향마다 한 번)
  const M = g._t1104C || (Object.defineProperty(g, '_t1104C', { value: new Map(), writable: true, configurable: true, enumerable: false }), g._t1104C);
  const key = from.dbId + '>' + to.dbId;
  if (M.has(key)) return M.get(key);
  let pts = null;
  if (T1551_PAIR_SLICE && _t1551On()) {   // ★[T1551 ②] 켬 · 캐시만 — 길이 아직이면 줄에 넣고 오늘은 길목 없음(메모 안 함 · 다음에 다시 본다)
    try { pts = S.host.peekRoute(from, to); } catch (e) { pts = null; }
    if (pts === undefined) { S.host.wantRoutes([[from, to]]); _t1551B.chokeWait++; return null; }
  } else { try { pts = S.host.getRoute(from, to); } catch (e) { pts = null; } }   // 끔 = 종전 글자
  let C = null;
  if (pts && pts.length > 1) {
    const cx = g.camp.cx * SZ + SZ / 2, cy = g.camp.cy * SZ + SZ / 2;
    let cum = 0, bi = 0, bd = Infinity, bs = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) cum += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const dd = Math.hypot(pts[i].x - cx, pts[i].y - cy);
      if (dd < bd) { bd = dd; bi = i; bs = cum; }
    }
    C = { x: pts[bi].x, y: pts[bi].y, s: bs, clen: cum, lb: bd, walk: null };
  }
  M.set(key, C);
  return C;
}
function _t1104Walk(g, C) {   // 은거지 → 길목 장부 길(코스 A* · 못 찾으면 직선 — `_t1079Len` 그 셈) · 길목마다 한 번
  if (C.walk == null) { const L = S.host.t1079Len ? S.host.t1079Len({ cx: g.camp.cx, cy: g.camp.cy }, { ccx: Math.floor(C.x / SZ), ccy: Math.floor(C.y / SZ) }) : null; C.walk = L ? L.len : C.lb; }
  return C.walk;
}
function _t1104Pick(g, day, byE, taken) {   // 은거지의 단 — 길목 표에서 이 단이 첫 단인 쌍의 캐러밴 중 길목에 먼저 닿을 수 있는 첫 캐러밴(`world.caravans` 차례)
  const H = S.host, ppd = H.t1104Ppd ? H.t1104Ppd() : 0;
  if (!(ppd > 0) || !(g.n > 0)) return null;
  for (const c of (H.world.caravans || [])) {
    if (c._done || taken.has(c.id)) continue;
    const gs = c.from && c.to ? S.pairs.get(_t1104Key(c.from, c.to)) : null;
    if (!gs || gs[0] !== g) continue;
    const lg = _t1104Leg(c, byE); if (!lg) continue;
    const C = _t1104Choke(g, lg.from, lg.to); if (!C) continue;
    if (_t1104Lc(C.clen, lg.D0, lg.D1, day) >= C.s) continue;   // 벌써 지났다
    const ds = _t1104Pass(C, lg); if (ds == null || ds <= day) continue;
    if (day + Math.ceil(Math.max(0, C.lb - 0.5) / ppd) > ds) { _t1104St().far++; continue; }   // 곧은 거리로도 못 닿는다(A* 를 안 판다)
    const W = _t1104Walk(g, C);
    if (day + Math.ceil(Math.max(0, W - 0.5) / ppd) > ds) { _t1104St().far++; continue; }
    return { c, lg, C, ds, W, ppd };
  }
  return null;
}
function _t1104Day(day) {   // 도적 하루(길목 표가 오늘 것이 된 뒤) — 나간 단: 만났거나 놓쳤으면 돌아온다 · 돌아오는 단: 닿으면 더미에 내린다 · 은거지의 단: 노릴 캐러밴이 있으면 나간다
  const H = S.host, W = H.world;
  const byE = new Map(); for (const v of H.villages) if (v.econ) byE.set(v.econ, v);
  const cars = new Map(); for (const c of (W.caravans || [])) cars.set(c.id, c);
  S.t1104T = new Map();
  if (T1459_LOOT_GROUND || T1533_P_TOOLS) _t1459Watch();   // ★[T1533] 켬 = 같은 땅 꾸러미 셈   // ★[T1459] 땅 꾸러미 — 어제 사이에 사라진 것(남이 주움 · 10분 청소)
  for (const g of S.GANGS) { const T = g.t1104; if (T && T.st === 'out') S.t1104T.set(T.tc, g); }
  if (T1404_RAID_LURK) { S.t1404ByE = byE; _t1404Traffic(day, byE); }   // ★[T1404 ㉣] 단이 본 길목 통행(기억) — 오늘 장부가 길목을 지난 캐러밴
  if (T1533_P_SCALE) _t1533Split(day);   // ★[T1533] 길목 ↔ 사냥 — 오늘 남을 사람 수(한계편익 = 한계비용 · 쌓아서 몸 하나치)
  for (const g of S.GANGS) {
    let T = g.t1104 || (g.t1104 = { st: 'camp', carry: null });
    if (T.st === 'out') {
      const c = cars.get(T.tc), lg = c && !c._done ? _t1104Leg(c, byE) : null;
      const gone = !lg || lg.leg !== T.leg || _t1104Lc(T.clen, lg.D0, lg.D1, day) >= T.s;   // 캐러밴이 끝났다 · 구간이 바뀌었다 · 장부가 길목을 지났다
      if (T.met != null || gone) { S.t1104T.delete(T.tc); if (!(T.met != null && (T1459_LOOT_GROUND || T1533_P_TOOLS) && _t1459Go(g, day))) _t1104Back(g, day, T.met != null ? 'met' : 'miss'); }
      continue;
    }
    if ((T1459_LOOT_GROUND || T1533_P_TOOLS) && T.st === 'pick') { _t1459PickDay(g, day); continue; }   // ★[T1459] 더미로 걷는 단
    if (T.st === 'back') { if (!_t1104At(T, day) || !_t1104Bodies(g).every(p => _t1184Here(p, g.camp.cx, g.camp.cy))) continue; _t1104Home(g, day); T = g.t1104; }
    if (T1404_RAID_LURK && T.st === 'lurk') { _t1404LurkDay(g, day); continue; }   // ★[T1404 ㉣] 길목에 선 단(끔 = 이 갈래가 안 선다)
    if (T.st === 'camp') { if (T1404_RAID_LURK) { if (!g._sup) _t1404Go(g, day); } else { const pk = _t1104Pick(g, day, byE, S.t1104T); if (pk) _t1104Out(g, pk, day); } }   // ★[T1404 ㉣] 켬 = 캐러밴을 골라 쫓지 않고 길목에 나가 선다
  }
}
function _t1104Out(g, pk, day) {   // 단 몸이 다 길목으로 걷는다 — 장부 길 = 은거지 → 길목 길과 몸마다 걸음 길 중 긴 것(T1039 `_t1039Depart` 그 셈)
  const H = S.host, T0 = g.t1104 || {};
  let len = pk.W, nb = 0;
  for (const p of _t1104Bodies(g)) { const r = H.t1104Walk ? H.t1104Walk(p, pk.C.x, pk.C.y, 't1104', g.id, null) : null; if (r) { nb++; if (r.len > len) len = r.len; } }
  g.t1104 = { st: 'out', tc: pk.c.id, leg: pk.lg.leg, x: pk.C.x, y: pk.C.y, s: pk.C.s, clen: pk.C.clen, ds: pk.ds, d0: day, len, ppd: pk.ppd, met: null, carry: T0.carry || null };
  S.t1104T.set(pk.c.id, g);
  _t1104St().out++;
  log(day, `도적단#${g.id} ${g.n}명(몸 ${nb})이 길목(${Math.floor(pk.C.x / SZ)},${Math.floor(pk.C.y / SZ)})으로 — 캐러밴#${pk.c.id} ${pk.lg.from.name}→${pk.lg.to.name} 지나는 날 D${pk.ds} · 닿는 날 D${_t1104Eta(g.t1104)} [T1104]`);
}
function _t1104Back(g, day, why) {   // 길목 → 은거지(몸은 지금 자리에서 · 장부 길 = 길목 → 은거지 길과 몸마다 걸음 길 중 긴 것)
  const H = S.host, T = g.t1104, cx = g.camp.cx * SZ + SZ / 2, cy = g.camp.cy * SZ + SZ / 2;
  const L0 = H.t1079Len ? H.t1079Len({ cx: Math.floor(T.x / SZ), cy: Math.floor(T.y / SZ) }, { ccx: g.camp.cx, ccy: g.camp.cy }) : null;
  let len = L0 ? L0.len : Math.hypot(T.x - cx, T.y - cy);
  for (const p of _t1104Bodies(g)) { if (T1533_P_SCALE && _t1533Stay(g, p)) continue; const r = H.t1104Walk ? H.t1104Walk(p, cx, cy, 't1104', g.id, null) : null; if (r && r.len > len) len = r.len; }   // ★[T1533] 은거지에 남은 몸은 그 자리
  g.t1104 = { st: 'back', d0: day, len, ppd: T.ppd, why, x: T.x, y: T.y, carry: T.carry || null };
  const st = _t1104St(); st.back++; if (why === 'miss') st.miss++;
  log(day, `도적단#${g.id} 길목에서 은거지로 돌아간다(${why === 'met' ? '싸운 뒤' : '놓쳤다'} · 닿는 날 D${_t1104Eta(g.t1104)}) [T1104]`);
}
function _t1104Put(g, res, q) {   // 은거지 더미에 내린다 — 식량은 종전 상한(`n × BDT_CAP` — 장물 줄의 그 식) · 무기 짐은 실물 그대로 · 반환 = 내린 양
  if (!(q > 0)) return 0;
  if (res === 'food') { const room = Math.max(0, g.n * BDT_CAP - g.food), k = Math.min(q, room); if (k > 0) { g.food = g.food + k; const _G = _gl(); if (_G) _G.gangIn(g, k); } return k; }
  if (ARMS_RES.has(res)) { const a = g.arms || (g.arms = {}); a[res] = (+a[res] || 0) + q; return q; }
  return 0;
}
function _t1104Home(g, day) {   // 은거지에 닿았다 — 몸은 은거지 일과로(T1039 받기 문) · 몸 짐 노획 · 몸 없는 사람 노획을 더미에
  const H = S.host, T = g.t1104, st = _t1104St(), _G = _gl();
  let food = 0, arms = 0;
  for (const p of _t1104Bodies(g)) {
    if (p._t1104W != null && H.t1104Join) H.t1104Join(p);
    if (T1459_LOOT_GROUND || T1533_P_TOOLS) _t1459Fence(p);   // ★[T1533] 켬 = 같은 문(도구만 실물)   // ★[T1459] 더미에서 실어 온 품목 — 은거지에서 장물 환산(종전 `onBanditLoot` 그 식)
    const inv = p.inventory; if (!inv) continue;
    if ((+inv.food || 0) > 0) { const k = _t1104Put(g, 'food', +inv.food); if (k > 0) { inv.food = +inv.food - k; food += k; if (_G) _G.bagOut(p, 'food', k); } }
    arms += _t1079Unload(p, g);   // T1079 몸 짐 무기 → 더미(그 문)
  }
  if (T.carry) for (const r of Object.keys(T.carry)) { const k = _t1104Put(g, r, T.carry[r]); T.carry[r] -= k; if (r === 'food') food += k; else arms += k; if (!(T.carry[r] > 0)) delete T.carry[r]; }
  let keep = 0; for (const p of _t1104Bodies(g)) keep += (p.inventory && +p.inventory.food) || 0;
  g.t1104 = { st: 'camp', carry: T.carry && Object.keys(T.carry).length ? T.carry : null };
  st.home++; st.food += food; st.arms += arms; if (keep > 0) st.keep++;
  if (food > 0 || arms > 0) log(day, `도적단#${g.id} 은거지에 닿아 노획을 더미에 — 식량 ${food.toFixed(1)} · 무기 짐 ${arms.toFixed(2)}${keep > 0 ? ` · 더미가 차 몸 짐에 남은 식량 ${keep.toFixed(1)}` : ''} [T1104]`);
}
function _t1104Party(g) {   // 길목에 나간 몸(만남 때 몸 명부 뒤로 모았다 — T1078 맞춤이 뒤에서부터 쓰러뜨리니 사상은 길목의 몸) · 그중 산 몸 = 앞에서 (명부 − 사상)
  const all = _t1104Bodies(g), party = all.filter((p) => p._t1104W === g.id);
  const dead = Math.max(0, all.length - Math.max(0, g.n | 0));
  return party.slice(0, Math.max(0, party.length - dead));
}
function _t1104Carry(g, res, q) {   // 노획 — 싸운 단의 길목 산 몸 짐에 똑같이 나눠 싣는다 · 길목에 몸이 없으면(몸 없는 사람만) 장부
  if (!(q > 0)) return;
  const bodies = _t1104Party(g);
  if (!bodies.length) { const T = g.t1104 || (g.t1104 = { st: 'camp', carry: null }); const C = T.carry || (T.carry = {}); C[res] = (C[res] || 0) + q; _t1104St().ledger++; return; }
  const each = q / bodies.length, _G = res === 'food' ? _gl() : null;
  for (const p of bodies) { const inv = p.inventory || (p.inventory = {}); inv[res] = (+inv[res] || 0) + each; if (_G) _G.bagNote(p, 'food', each); }
}
function _t1104Drop(g, P, day) {   // 해산 — 몸 없는 사람이 쥐던 노획(장부)은 더미에(그 사람들은 장부로 흩어진다 · 몸 짐은 그 몸과 같이)
  const T = g.t1104; if (!T || !T.carry) return;
  let n = 0;
  for (const r of Object.keys(T.carry)) { const q = +T.carry[r] || 0; if (!(q > 0)) continue; if (r === 'food') { g.food = g.food + q; const _G = _gl(); if (_G) _G.gangIn(g, q); } else if (ARMS_RES.has(r)) { const a = g.arms || (g.arms = {}); a[r] = (+a[r] || 0) + q; } n += q; }
  T.carry = null; _t1104St().drop++;
  if (n > 0) log(day, `도적단#${g.id} 해산 — 몸 없는 사람이 쥐던 노획 ${n.toFixed(2)} 은 더미에 [T1104]`);
}
function _t1104Boot(day) {   // 다시 뜸 — 몸은 은거지에 다시 섰다(비영속 · T1078 부팅 실체화) ⇒ 길에 있던 장부는 은거지로 접는다 · 몸 없는 노획 장부는 더미에(종전 상한)
  for (const g of S.GANGS) {
    const T = g.t1104; if (!T) continue;
    if (T.carry) for (const r of Object.keys(T.carry)) { const k = _t1104Put(g, r, T.carry[r]); T.carry[r] -= k; if (!(T.carry[r] > 0)) delete T.carry[r]; }
    if (T.st !== 'camp') { _t1104St().boot++; }
    g.t1104 = { st: 'camp', carry: T.carry && Object.keys(T.carry).length ? T.carry : null };
  }
  S.t1104T = new Map();
}
// econ 캐러밴 하루마다(econ 문 `world.banditMeet` → `_raidMeet`) — 이 캐러밴이 오늘 길목을 지나고 노리던 단이 그 길목에 서 있으면 그 단(그날 그 자리에서 종전 식으로 치른다)
function _t1104Meet(c, day) {
  if (T1404_RAID_LURK) return _t1404Meet(c, day);   // ★[T1404 ㉣] 길목에 서서 기다린 단(끔 = 아래 종전 줄)
  const g = S.t1104T ? S.t1104T.get(c.id) : null; if (!g) return null;
  const T = g.t1104;
  if (!T || T.st !== 'out' || T.met != null || T.tc !== c.id || T.leg !== c.state || !(g.n > 0) || S.GANGS.indexOf(g) < 0) return null;
  if (!_t1104At(T, day)) return null;   // 아직 길목에 못 닿았다
  // [T1184] 길날만 지난 단과 몸이 없는 단은 싸우지 않는다.
  const party = _t1104Bodies(g).filter(p => p._t1104W === g.id);
  if (party.length !== g.n || !party.every(p => _t1184Here(p, Math.floor(T.x / SZ), Math.floor(T.y / SZ)))) return null;
  const out = c.state === 'outbound', D0 = out ? c.departDay : c.arriveDay, D1 = out ? c.arriveDay : c.returnArriveDay;
  const L1 = _t1104Lc(T.clen, D0, D1, day), L0 = _t1104Lc(T.clen, D0, D1, day - 1);
  if (!(day > D0 && L1 >= T.s && (day - 1 <= D0 || L0 < T.s))) return null;   // 오늘 길목을 지나지 않는다
  T.met = day; _t1104St().met++; if (T1459_POS || T1533_P_TOOLS) T.metAt = { x: T.x, y: T.y, cid: c.id };   // ★[T1459] 만난 자리(길목)
  { const pids = S.bodies && S.bodies.get(g.id); if (pids) { const away = pids.filter((pid) => { const p = S.host.players.get(pid); return p && p._t1104W === g.id; }); const home = pids.filter((pid) => away.indexOf(pid) < 0); pids.length = 0; pids.push(...home, ...away); } }   // 길목의 몸을 명부 뒤로(사상 = 그 자리의 몸 · 은거지에 새로 든 몸이 대신 쓰러지지 않게)
  queueLog(day, `도적단#${g.id} ${g.n}명이 길목(${Math.floor(T.x / SZ)},${Math.floor(T.y / SZ)})에서 캐러밴#${c.id}(${c.from.name}→${c.to.name} ${c.state === 'outbound' ? '가는 길' : '귀로'})을 만났다 [T1104]`);
  return g;
}
// ── ② 걷는 원정 ──
function _t1104SupOf(g) { return g && g._sup && g._sup.t1104 != null ? (S.SUPS || []).find((F) => F.id === g._sup.t1104) || null : null; }
function _t1104SupTxt(g) { const F = _t1104SupOf(g); return F ? ` — 걸어서(몸 ${F.pids.length} · 길 ${Math.round(F.len / SZ)}셀 · 닿는 날 D${_t1104Eta(F)}) [T1104]` : ''; }
function _t1104SupGo(vil, bg, fN, wep, day) {   // 결단이 요청한 병력 중 실제 뽑혀 걸어 나간 전사·사냥꾼 몸만 전투 병력이다
  const H = S.host, st = _t1104St(), id = bg.id + ':' + day + ':' + vil.dbId;
  const cx = bg.camp.cx * SZ + SZ / 2, cy = bg.camp.cy * SZ + SZ / 2;
  const L0 = H.t1079Len ? H.t1079Len({ cx: vil.ccx, cy: vil.ccy }, { ccx: bg.camp.cx, ccy: bg.camp.cy }) : null;
  let len = L0 ? L0.len : Math.hypot(cx - (vil.ccx * SZ + SZ / 2), cy - (vil.ccy * SZ + SZ / 2));
  const candidates = H.t1104Draft ? H.t1104Draft(vil, fN) : [];
  if (candidates.length < BDT_SUP_N || candidates.length < bg.n) return null;
  const pids = [];
  for (const p of candidates) { if (pids.includes(p.pid)) continue; const r = H.t1104Walk(p, cx, cy, 't1104s', id, vil); if (r) { pids.push(p.pid); if (r.len > len) len = r.len; } }
  if (pids.length < BDT_SUP_N || pids.length < bg.n) { for (const pid of pids) if (H.t1104Release) H.t1104Release(H.players.get(pid)); return null; }
  const F = { id, gid: bg.id, vilDbId: vil.dbId, force: pids.length, wep, st: 'go', d0: day, len, ppd: H.t1104Ppd ? H.t1104Ppd() : 0, pids, bag: {}, camp: { cx: bg.camp.cx, cy: bg.camp.cy } };
  (S.SUPS || (S.SUPS = [])).push(F);
  st.supGo++; st.supBodies += pids.length;
  return { t1104: id };
}
function _t1104SupAt(g, day) {   // 원정이 은거지에 닿았고 단이 은거지에 있으면 그 원정(단이 길목에 나가 있으면 돌아올 때까지 은거지에서 기다린다)
  const F = _t1104SupOf(g);
  if (!F) { if (g._sup && g._sup.t1104 != null) g._sup = null; return null; }
  F.pids = F.pids.filter(pid => { const p = S.host.players.get(pid); return p && p.hp > 0; });
  F.force = F.pids.length;
  if (!F.force) { g._sup = null; return null; }
  if (F.st !== 'go' || !_t1104At(F, day)) return null;
  if (!F.pids.every(pid => { const p = S.host.players.get(pid); return !p.isDown && _t1184Here(p, g.camp.cx, g.camp.cy); })) return null;
  if (g.t1104 && g.t1104.st !== 'camp') { if (F.wait == null) { F.wait = day; _t1104St().supWait++; log(day, `토벌대가 도적단#${g.id} 은거지에 닿았다 — 단이 길목에 나가 있어 기다린다 [T1104]`); } return null; }
  _t1104St().supFight++;
  return F;
}
function _t1104SupDead(F, fvil, gone, g, A) {   // 원정 전사 — 실전투에서 쓰러진 차례(앞 = 몸)대로 몸이 은거지에서 쓰러진다 · 마을 명부에서 빠진다 · 몸 없는 몫만 종전 까닭 줄
  const H = S.host; let k = 0;
  const alive = F.pids.filter((pid) => H.players.has(pid));
  for (let z = 0; z < alive.length && k < gone; z++) {
    if (!(A[z] <= 0)) continue;
    const p = H.players.get(alive[z]); if (!p) continue;
    if (H.t1104Fall && H.t1104Fall(fvil, p)) { k++; F.pids.splice(F.pids.indexOf(p.pid), 1); }
  }
  _t1104St().supFell += k;
  if (gone - k > 0 && H.noteBodyExit) H.noteBodyExit(fvil, 'expedition', gone - k, g.camp);   // 몸 없는 사람(마을 가시 몸 상한 밖) 몫 — 종전 그대로(집에 선 몸이 그 소굴 쪽으로)
}
function _t1104SupWon(F, fvil, g, A, day) {   // 싸운 뒤 — 단이 무너졌으면(3명 미만 = 아래 해산 줄) 산 원정 몸이 더미를 싣는다(T466 `_warLootLoad` · 몸마다 `CAP_KG`) · 집으로 걷는다
  const H = S.host, st = _t1104St();
  const bodies = F.pids.map((pid) => H.players.get(pid)).filter((p) => p && p.hp > 0 && !p.isDown);
  if (g.n < BDT_GMIN && fvil && bodies.length && H.t1104Load && g._t1079) {
    const src = { food: Math.max(0, +g.food || 0) };
    const a = g.arms; if (a) for (const k of Object.keys(a)) if ((+a[k] || 0) > 0) src[k] = +a[k];
    const before = bodies.map((p) => Object.assign({}, p.inventory || {}));
    H.t1104Load(bodies, src);
    let food = 0;
    bodies.forEach((p, i) => { const got = {}; for (const k of Object.keys(p.inventory || {})) { const dq = (+p.inventory[k] || 0) - (+before[i][k] || 0); if (dq > 0) got[k] = dq; } if (Object.keys(got).length) F.bag[p.pid] = got; });
    for (const k of Object.keys(src)) {
      if (k === 'food') { const took = Math.max(0, (+g.food || 0) - src.food); food = took; g.food = src.food; const _G = _gl(); if (_G && took > 0) _G.gangOut(g, took); }
      else if (a) a[k] = src[k];
    }
    st.supWon++; if (Object.keys(F.bag).length) st.supLoad++;
    log(day, `${fvil.name} 토벌대가 도적단#${g.id} 은거지 짐 더미를 싣는다 — 몸 ${bodies.length} · 식량 ${food.toFixed(1)}${Object.keys(F.bag).length ? '' : '(못 실음)'} · 더미에 남은 식량 ${(+g.food || 0).toFixed(1)} [T1104]`);
  }
  _t1104SupHome(F, fvil, day);
}
function _t1104SupHome(F, fvil, day) {   // 원정 몸이 집(회관)으로 걷는다 — 장부 길 = 은거지 → 회관 길과 몸마다 걸음 길 중 긴 것
  const H = S.host;
  F.st = 'home'; F.d0 = day; F.wait = null;
  if (!fvil) { F.pids = []; return; }
  const L0 = H.t1079Len ? H.t1079Len({ cx: F.camp.cx, cy: F.camp.cy }, fvil) : null;
  let len = L0 ? L0.len : 0;
  const hx = fvil.ccx * SZ + SZ / 2, hy = fvil.ccy * SZ + SZ / 2;
  F.pids = F.pids.filter((pid) => { const p = H.players.get(pid); if (!p || !(p.hp > 0) || p.isDown) return false; const r = H.t1104Walk(p, hx, hy, 't1104s', F.id, fvil); if (r && r.len > len) len = r.len; return !!r; });
  F.len = len;
}
function _t1104SupDay(day) {   // 원정 하루 — 단이 사라진 은거지에 닿은 원정은 빈손으로 돌아온다 · 집에 닿은 원정은 실은 것을 곳간에 내리고 마을 일과로
  if (!S.SUPS || !S.SUPS.length) return;
  const H = S.host, st = _t1104St();
  for (let i = 0; i < S.SUPS.length; i++) {
    const F = S.SUPS[i];
    const fvil = H.villages.find((v) => v.dbId === F.vilDbId) || null;
    F.pids = F.pids.filter(pid => { const p = H.players.get(pid); return p && p.hp > 0; });
    if (!F.pids.length) { const g = S.GANGS.find(g => g.id === F.gid); if (g && g._sup && g._sup.t1104 === F.id) g._sup = null; S.SUPS.splice(i--, 1); continue; } // [T1184] 재부팅 등으로 몸 없는 원정은 취소한다.
    if (F.st === 'go') {
      if (!_t1104At(F, day)) continue;
      if (S.GANGS.some((g) => g.id === F.gid)) continue;   // 단이 있다 — 교전은 유지비 줄(`_t1104SupAt`)
      st.supEmpty++; log(day, `${fvil ? fvil.name : '(소멸 마을)'} 토벌대가 도적단#${F.gid} 은거지에 닿았다 — 단이 없다 · 빈손으로 돌아간다 [T1104]`);
      _t1104SupHome(F, fvil, day);
      continue;
    }
    if (F.st === 'home' && _t1104At(F, day) && (!fvil || F.pids.every(pid => _t1184Here(H.players.get(pid), fvil.ccx, fvil.ccy)))) {
      let n = 0;
      for (const pid of F.pids) { const p = H.players.get(pid); if (!p) continue; if (fvil && H.t1104Store) n += H.t1104Store(fvil, p, F.bag[pid] || null); if (H.t1104Release) H.t1104Release(p); }
      st.supHome++; if (n > 0) st.supStore++;
      if (n > 0) log(day, `${fvil ? fvil.name : '(소멸 마을)'} 토벌대가 집에 닿아 노획을 곳간에 — ${n.toFixed(1)} [T1104]`);
      S.SUPS.splice(i--, 1);
    }
  }
}
function _t1104SupSave(F) { return { id: F.id, gid: F.gid, vilDbId: F.vilDbId, force: F.force, wep: F.wep, st: F.st, d0: F.d0, len: F.len, ppd: F.ppd, camp: F.camp, wait: F.wait != null ? F.wait : undefined }; }
// 증인(관찰기 `t1104-observe` · 하네스 `test-bandit-walk`) — 읽기만
function t1104() {
  return { on: T1104_WALK, stat: S.stats.t1104 ? JSON.parse(JSON.stringify(S.stats.t1104)) : null,
    gangs: S.GANGS.map((g) => ({ id: g.id, n: g.n, t: g.t1104 ? JSON.parse(JSON.stringify(g.t1104)) : null })),
    sups: (S.SUPS || []).map((F) => ({ id: F.id, gid: F.gid, st: F.st, force: F.force, d0: F.d0, len: F.len, ppd: F.ppd, eta: _t1104Eta(F), pids: F.pids.slice(), bag: JSON.parse(JSON.stringify(F.bag)), wait: F.wait != null ? F.wait : null })) };
}

// ═══ ★★[T1404] 도적은 길목에서 산다 — 손잡이 넷의 갈래 줄(머리글 T1404 줄 · 끔이면 아무도 안 부른다) ═══
let _t1404E = null;
function _e1404() { return _t1404E || (_t1404E = require('../sim/economy-sim.js')); }   // econ 그 표(`JOBS` · `jobCapacity` · `foragerYieldsFor` · `FORAGE_FOOD_FACTOR`) — 켬에서만 읽는다
function _t1404St() { return S.stats.t1404 || (S.stats.t1404 = { dens: 0, camps: 0, hideMiss: 0, fgDays: 0, fgFood: 0, fgHunt: 0, fgForage: 0, leave: 0, home: 0, homeBody: 0, homeRec: 0, homeNone: 0, split: 0, splitN: 0, splitMiss: 0,
  lurk: 0, lurkMove: 0, lurkSup: 0, met: 0, metBodiless: 0, noChoke: 0 }); }   // 켬에서만 칸이 선다
function _t1404Hide(x, y) {   // ㉠ 숨을 자리 = 숲(`campSpot` · `extractLandParamsApprox` 의 숲 판정 그 수) · 바위 곁(맞닿은 칸 넷 중 하나가 바위 — 산자락)
  const ta = S.host.ta;
  if (ta.forestMult(x, y) > 1.2) return true;
  return !!(ta.isRock && (ta.isRock(x + 1, y) || ta.isRock(x - 1, y) || ta.isRock(x, y + 1) || ta.isRock(x, y - 1)));
}
function _t1404Spot(ocx, ocy) { const c = campSpot(ocx, ocy, true); if (c) return c; _t1404St().hideMiss++; return campSpot(ocx, ocy); }   // 숨을 자리가 없으면 종전 자리
function _t1404Rich(cx, cy, skip) {   // 정보 반경 안 산 마을 — 털 것 많은 차례(`_t1391Loot` · 정보 반경 밖은 모른다)
  const H = S.host, R = _infoR(H), out = [];
  for (const v of H.villages) {
    if (!v.econ || !v.econ.npcs.length || v.econ._banditized) continue;
    if (Math.hypot(v.ccx - cx, v.ccy - cy) > R) continue;
    if (skip && skip(v)) continue;
    out.push({ v, a: _t1391Loot(H.world, v) });
  }
  return out.sort((x, y) => y.a - x.a || x.v.dbId - y.v.dbId);
}
function _t1404Camp(vil) {   // ㉠ 해체 단 자리 — 정보 반경 안 털 것 많은 마을 둘레 숨을 자리(없으면 제 마을 둘레 · 그것도 없으면 종전 자리)
  const L = _t1404Rich(vil.ccx, vil.ccy, null);
  _t1404St().camps++;
  for (const { v } of L) { const c = campSpot(v.ccx, v.ccy, true); if (c) return c; }
  return _t1404Spot(vil.ccx, vil.ccy);
}
function _t1404Dens(D) {   // ㉠ 소굴 후보 줄 — 마을마다 그 둘레 숨을 자리 · 점수 = 그 마을 털 것(`_denEnd` 가 점수 차례 · 소굴 이격 · 개수를 그대로 친다)
  const H = S.host;
  for (const v of H.villages) {
    if (!v.econ) continue;
    const c = _t1404Spot(v.ccx, v.ccy); if (!c) continue;
    let dv = Infinity; for (const u of H.villages) { const d = Math.hypot(c.cx - u.ccx, c.cy - u.ccy); if (d < dv) dv = d; }
    const dr = routeDistCells(c.cx, c.cy);   // 길목까지(셀 · 로그 칸 — 길이 없으면 `routeDistCells` 그 값)
    D.cand.push({ x: c.cx, y: c.cy, sc: _t1391Loot(H.world, v), dv, dr });
    _t1404St().dens++;
  }
}
// ── ㉡ 사냥 · 채집 ──
function _t1404Land(g) {   // 은거지 땅(마을 땅 읽개 그대로 · 은거지마다 한 번 — 비영속)
  if (T1460_DEN_LAND) return _t1460Land(g);   // ★[T1460] 켬 = 남의 칸을 뺀 둘레 실물(끔 = 이 줄 무동작)
  const k = g.camp.cx + ',' + g.camp.cy;
  if (g._t1404L && g._t1404L.k === k) return g._t1404L.land;
  let land = null; try { land = S.host && S.host.t1404Land ? S.host.t1404Land(g.camp.cx, g.camp.cy) : null; } catch (e) { land = null; }
  Object.defineProperty(g, '_t1404L', { value: { k, land }, writable: true, configurable: true, enumerable: false });
  return land;
}
// ── ★[T1460] 둘레 실물 · 그날 있던 사람 ──
function _t1460St() { return S.stats.t1460 || (S.stats.t1460 = { reads: 0, here: 0, away: 0, noBody: 0, food: 0, days: 0 }); }
function _t1460Claim(g) {   // 이 은거지 몫인 칸 — 산 마을 생활권(마을 땅 읽개 둘레) 밖 · 다른 은거지보다 이 은거지에 가깝다(같으면 단 번호 작은 쪽)
  const H = S.host, R = (H && H.t1460ScanR) || 0, cx = g.camp.cx, cy = g.camp.cy, L = R + R, vs = [], cs = [];
  for (const v of (H && H.villages) || []) { if (!v.econ || !v.econ.npcs || !v.econ.npcs.length) continue; if (Math.abs(v.ccx - cx) <= L && Math.abs(v.ccy - cy) <= L) vs.push([v.ccx, v.ccy]); }
  for (const o of S.GANGS) { if (o === g || !o.camp || !((o.n | 0) > 0)) continue; if (Math.abs(o.camp.cx - cx) <= L && Math.abs(o.camp.cy - cy) <= L) cs.push([o.camp.cx, o.camp.cy, o.id]); }
  const R2 = R * R;
  const mine = (x, y) => {
    for (const q of vs) { const dx = x - q[0], dy = y - q[1]; if (dx * dx + dy * dy <= R2) return false; }
    const d0 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
    for (const q of cs) { const dx = x - q[0], dy = y - q[1], d = dx * dx + dy * dy; if (d < d0 || (d === d0 && q[q.length - 1] < g.id)) return false; }
    return true;
  };
  return { key: cx + ',' + cy + '|' + vs.join(';') + '|' + cs.join(';'), mine };
}
function _t1460Read(g, C) { let land = null; try { land = S.host && S.host.t1460Land ? S.host.t1460Land(g.camp.cx, g.camp.cy, C.mine) : null; } catch (e) { land = null; } return land; }
function _t1460Land(g) {   // 은거지 땅 — 둘레 실물(남의 칸 = 빈 땅) · 마을 · 이웃 은거지가 바뀌면 다시 읽는다(비영속)
  const C = _t1460Claim(g);
  if (g._t1404L && g._t1404L.k === C.key) return T1533_P_SCALE ? _t1533Land(g, g._t1404L.land) : g._t1404L.land;   // ★[T1533] 켬 = 짐승은 곁 마을 사냥터의 남은 몫만큼(끔 = 종전 그대로)
  const land = _t1460Read(g, C); _t1460St().reads++;
  Object.defineProperty(g, '_t1404L', { value: { k: C.key, land }, writable: true, configurable: true, enumerable: false });
  return T1533_P_SCALE ? _t1533Land(g, land) : land;
}
function _t1460Here(g) {   // 오늘 은거지 둘레에 있는 단원 — 길목에 나간 단 · 은거지 밖을 걷는 몸은 뺀다 · 몸 없는 단원(장부)은 단이 은거지에 있으면 있다
  const n = g.n | 0; if (n <= 0) return { m: 0, away: 0, noBody: 0 };
  if (T1533_P_SCALE && g.t1104 && g.t1104.st && g.t1104.st !== 'camp') { const m = _t1533Home(g); return { m, away: n - m, noBody: 0 }; }   // ★[T1533] 켬 = 은거지에 남은 몸은 있다(끔 = 아래 종전 줄)
  if (g.t1104 && g.t1104.st && g.t1104.st !== 'camp') return { m: 0, away: n, noBody: 0 };
  const H = S.host, pids = ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => H && H.players.has(pid));
  let out = 0, body = 0; for (const pid of pids) { if (_t1104Away(H.players.get(pid))) out++; else body++; }
  const m = Math.max(0, n - out);
  return { m, away: n - m, noBody: Math.max(0, m - body) };
}
function _t1404Skill(g, field) {   // 단원 사람 기록의 숙련 평균(기록 없는 사람 = 0)
  const R = g.npc1079 || [], n = Math.max(1, g.n | 0); let s = 0;
  for (const r of R.slice(0, n)) s += (r && r.skills && +r.skills[field]) || 0;
  return s / n;
}
function _t1404ToolF(g, deps) {   // econ `toolBoostShared` 그 식 — 사냥꾼마다 가진 최선의 도구(철 · 청동 · 석기 · 맨손) · `tool` 팔 = 다 석기
  if (!(deps > 0)) return 1;
  const C = T1404_ECON;
  if (T1404_GANG_FORAGE === 'tool') return C.stone;
  const a = g.arms || {}, ni = Math.min(deps, +a.iron_tool || 0), nb = Math.min(deps - ni, +a.bronze_tool || 0), ns = Math.min(deps - ni - nb, +a.tool || 0), nn = deps - ni - nb - ns;
  return (ni * C.iron + nb * C.bronze + ns * C.stone + nn * C.bare) / deps;
}
function _t1404Plan(g, m, land) {   // m 명이 그 땅에서 하루 먹을 것 — 직업 자리 · 한 사람 산출 · 채집 MSY · 식량 환산(econ 그 식) · 더 많이 먹이는 일부터 자리를 채운다
  const E = _e1404(), J = E.JOBS, gv = { land, counts: {}, npcs: [], storage: {} };
  const cap = E.jobCapacity(gv), H = Math.max(0, cap.hunter | 0), F = Math.max(0, cap.forager | 0);
  const hTry = Math.min(m, H);
  const hy = J.hunter.base * J.hunter.landBoost(gv) * (1 + _t1404Skill(g, J.hunter.field) * T1404_ECON.skill) * _t1404ToolF(g, hTry);
  const Y = E.foragerYieldsFor(gv), FF = E.FORAGE_FOOD_FACTOR; let sy = 0, sf = 0;
  for (const k of Object.keys(Y)) { const y = Math.max(0, +Y[k] || 0); sy += y; sf += y * (FF[k] || 0); }
  const fRaw = J.forager.base * J.forager.landBoost(gv), share = sy > 0 ? sf / sy : 0, fsk = 1 + _t1404Skill(g, J.forager.field) * T1404_ECON.skill;
  const fyAt = (f) => { const sc = (land.forageSustain != null && f * fRaw > 0) ? Math.min(1, land.forageSustain / (f * fRaw)) : 1; return fRaw * fsk * sc * share; };
  let h, f;
  if (hy >= fyAt(Math.min(m, F))) { h = hTry; f = Math.min(m - h, F); } else { f = Math.min(m, F); h = Math.min(m - f, H); }
  const hy2 = h === hTry ? hy : J.hunter.base * J.hunter.landBoost(gv) * (1 + _t1404Skill(g, J.hunter.field) * T1404_ECON.skill) * _t1404ToolF(g, h);
  const fy = f > 0 ? fyAt(f) : 0;
  return { food: h * hy2 + f * fy, h, f, hy: hy2, fy, H, F };
}
function _t1404Cap(g, land) {   // 그 땅이 먹이는 사람 수 — 먹을 것 ≥ 사람 × 단 몫(`BDT_UPKEEP`)인 가장 큰 수(㉡ 끔 = 0)
  if (!T1404_GANG_FORAGE || !land) return 0;
  for (let m = Math.max(0, g.n | 0); m >= 1; m--) if (_t1404Plan(g, m, land).food >= m * BDT_UPKEEP) return m;
  return 0;
}
function _t1404Forage(day) {   // ㉡ 단의 하루 — 사냥 · 채집한 것을 더미에(약탈 장물과 같은 상한 `n × BDT_CAP` · 로트 줄)
  const st = _t1404St(), _G = _gl();
  for (const g of S.GANGS) {
    const n = g.n | 0; if (n <= 0) continue;
    const land = _t1404Land(g); if (!land) continue;
    if (T1460_DEN_LAND) { _t1460Forage(g, n, land, st, _G); continue; }   // ★[T1460] 켬 = 그날 은거지에 있던 사람만(끔 = 이 줄 무동작)
    const P = _t1404Plan(g, n, land);
    const room = Math.max(0, n * BDT_CAP - (+g.food || 0)), k = Math.min(P.food, room);
    if (k > 0) { g.food = (+g.food || 0) + k; if (_G) _G.gangIn(g, k); }
    st.fgDays++; st.fgFood += k; st.fgHunt += P.h * P.hy; st.fgForage += P.f * P.fy;
  }
}
function _t1460Forage(g, n, land, st, _G) {   // ★[T1460] ㉡ 그 하루 — 사람 수만 그날 은거지 둘레에 있던 사람(더미 상한 = 단 전부 · ㉡ 그대로)
  const s6 = _t1460St(), h = _t1460Here(g);
  s6.days++; s6.here += h.m; s6.away += h.away; s6.noBody += h.noBody;
  if (h.m <= 0) return;
  const P = _t1404Plan(g, h.m, land);
  const room = Math.max(0, n * BDT_CAP - (+g.food || 0)), k = Math.min(P.food, room);
  if (k > 0) { g.food = (+g.food || 0) + k; if (_G) _G.gangIn(g, k); }
  st.fgDays++; st.fgFood += k; st.fgHunt += P.h * P.hy; st.fgForage += P.f * P.fy; s6.food += k;
  if (T1533_LOOT_TOOLS) _t1533Work(g, P, h.m);   // ★[T1533] 그날 사냥꾼 — 석기 닳음 · 곁 마을 사냥터를 같이 깎는다(끔 = 이 줄 무동작)
}
// ── ㉢ 떠남 · 갈라짐 ──
function _t1404Leave(g, day) {   // 비축 0 이 `BDT_STARVE` 날 — 그 땅이 먹이는 수를 넘는 사람이 떠난다(갈라져 다른 길목으로 · 아니면 가장 가까운 산 마을로)
  const st = _t1404St(), land = _t1404Land(g), cap = _t1404Cap(g, land), ex = Math.max(0, (g.n | 0) - cap);
  g.zero = 0;
  if (!(ex > 0)) return 0;
  st.leave++;
  if (ex >= BDT_GMIN && cap >= BDT_GMIN && _t1404Split(g, ex, day)) return ex;
  const H = S.host, pids = ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => H.players.has(pid));
  const camp = pids.filter((pid) => !_t1104Away(H.players.get(pid))), away = pids.filter((pid) => _t1104Away(H.players.get(pid)));
  const order = camp.concat(away);   // 은거지 몸부터(맨 뒤 = 가장 늦게 든 몸 — `_t1078Trim` 그 차례)
  const recs = _t1079Recs(g);
  let body = 0, rec = 0, none = 0;
  for (let i = 0; i < ex; i++) {
    const pid = order.length ? order.pop() : null, npc = recs.length ? recs.pop() : null;   // 몸 · 사람 기록 맨 뒤부터(몸과 기록은 짝이 없다 — `_t1079Break` 그 차례)
    if (pid != null) { const p = H.players.get(pid); if (p && !_t1104Away(p)) _t1079Hand(g, p); const L = S.bodies.get(g.id); if (L) { const j = L.indexOf(pid); if (j >= 0) L.splice(j, 1); } }
    if (pid != null || npc) { _t1079Home(pid, npc, g.camp); if (pid != null) body++; if (npc) rec++; }
    else none++;
  }
  g.n = Math.max(0, (g.n | 0) - ex);
  st.home += ex; st.homeBody += body; st.homeRec += rec; st.homeNone += none;
  log(day, `도적단#${g.id} 먹을 것이 떨어져 ${ex}명이 마을로 떠난다(이 땅이 먹이는 수 ${cap} · 몸 ${body} · 사람 기록 ${rec}) — ${g.n}명 남음 [T1404 ㉢]`);
  return ex;
}
function _t1404Where(g, each, denSkip) {   // ㉢ 갈라짐(· T1469 옮김) 자리 — 정보 반경 안 털 것 많은 마을부터(이미 단이 사는 마을 둘레는 뺀다 — 소굴 이격 그 수) 그 둘레 숨을 자리 · `each` 가 있으면 자리마다 묻는다(참 = 고름)
  const sep = BDT_DEN_SEP;   // 소굴 이격(마을 둘레를 뺄 때 · 자리를 고를 때 같은 수)
  const L = _t1404Rich(g.camp.cx, g.camp.cy, (v) => S.GANGS.some((o) => Math.hypot(o.camp.cx - v.ccx, o.camp.cy - v.ccy) < sep) || S.ROAD.some((r) => Math.hypot(r.g.camp.cx - v.ccx, r.g.camp.cy - v.ccy) < sep)
    || (denSkip && S.DENS.some((D) => !D.cleared && D.id !== g.den && Math.hypot(D.cx - v.ccx, D.cy - v.ccy) < sep)));   // ★[T1927 · T1913 회부 1] T1469 옮김만: 단이 흩어진 빈 소굴 둘레도 뺀다(옮긴 소굴 둘이 한 자리에 서지 않게 · 제 소굴은 옮겨 가니 뺌 · ㉢ 갈라짐 · 끔 = 종전 줄)
  let camp = null; for (const { v } of L) { camp = campSpot(v.ccx, v.ccy, true, sep); if (camp && (!each || each(camp, v))) break; camp = null; }
  return camp;
}
function _t1404Split(g, k, day) {   // 갈라짐 — k 명이 다른 길목으로(㉠ 자리 · 이미 단이 사는 마을 둘레는 뺀다 — 소굴 이격 그 수) · 몸은 걷는다 · 장부가 닿는 날 단이 선다
  const st = _t1404St(), H = S.host;
  const camp = _t1404Where(g);   // 다른 길목 — 있는 단에서 소굴 이격 밖
  if (!camp) { st.splitMiss++; return false; }
  const n0 = g.n | 0, share = n0 > 0 ? (+g.food || 0) * k / n0 : 0;
  const g2 = { id: S.seq++, camp, n: k, food: share, zero: 0, born: day, home: g.home, why: `갈라짐(도적단#${g.id})`, lootN: 0, lastLoot: day, den: null, _sup: null, _supKill: 0, walk: 1 };
  if (share > 0) { g.food = Math.max(0, (+g.food || 0) - share); const _G = _gl(); if (_G) _G.gangOut(g, share); }
  const recs = _t1079Recs(g); if (recs.length > n0 - k) g2.npc1079 = recs.splice(Math.max(0, n0 - k));
  const pids = ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => H.players.has(pid) && !_t1104Away(H.players.get(pid)));
  const go = pids.slice(Math.max(0, pids.length - k));
  const B = S.bodies.get(g.id); if (B) for (const pid of go) { const j = B.indexOf(pid); if (j >= 0) B.splice(j, 1); }
  g.n = n0 - k;
  const x = camp.cx * SZ + SZ / 2, y = camp.cy * SZ + SZ / 2;
  const L0 = H.t1079Len ? H.t1079Len({ cx: g.camp.cx, cy: g.camp.cy }, { ccx: camp.cx, ccy: camp.cy }) : null;
  let len = L0 ? L0.len : Math.hypot(x - (g.camp.cx * SZ + SZ / 2), y - (g.camp.cy * SZ + SZ / 2)); const ppd = H.t1104Ppd ? H.t1104Ppd() : (L0 ? L0.ppd : 0);
  const walk = [];
  for (const pid of go) { const p = H.players.get(pid); const r = H.t1104Walk ? H.t1104Walk(p, x, y, 't1104', g2.id, null) : null; if (r) { p._bdtGid = g2.id; walk.push(pid); if (r.len > len) len = r.len; } else despawnBody(pid); }
  S.ROAD.push({ g: g2, vid: null, d0: day, len, ppd, pids: walk, t1404: 1 });
  st.split++; st.splitN += k;
  log(day, `도적단#${g.id} 이 땅이 먹이는 수를 넘어 ${k}명이 갈라져 다른 길목(${camp.cx},${camp.cy})으로 — 도적단#${g2.id} · 몸 ${walk.length} · 닿는 날 ${ppd > 0 ? 'D' + (day + Math.ceil(Math.max(0, len - 0.5) / ppd)) : '없음'} [T1404 ㉢]`);
  return true;
}
// ── ★[T1469] 소굴 옮김 ──
function _t1469St() { return S.stats.t1469 || (S.stats.t1469 = { door: 0, moved: 0, again: 0, none: 0, arrive: 0, walkDays: 0, dist: 0, feedPick: 0, lootPick: 0, pile: 0, pileFood: 0, bodies: 0, noBody: 0, denMoved: 0 }); }
function _t1469Feeds(g, camp) {   // 그 자리 둘레(T1460 실물 · 남의 칸 뺌)가 이 단을 다 먹이나 — `feed` 팔만
  const f = { id: g.id, camp, n: g.n, npc1079: g.npc1079, arms: g.arms };
  const L0 = _t1460Read(f, _t1460Claim(f)), L = T1533_P_SCALE ? _t1533Land(f, L0) : L0;   // ★[T1533] 그 자리도 같은 땅 셈(끔 = 종전 그대로)
  return !!L && _t1404Cap(f, L) >= (g.n | 0);
}
function _t1469Move(g, day) {   // 비축 0 이 `BDT_STARVE` 날 — 옮길 자리가 있으면 단이 걸어간다(참) · 이미 옮긴 단 · 자리 없음 = 거짓(종전 줄)
  const st = _t1469St(), H = S.host; st.door++;
  if (g.t1469 && g.t1469.moved) { st.again++; return false; }
  let camp = null;
  if (T1469_DEN_MOVE === 'feed') { camp = _t1404Where(g, (c) => _t1469Feeds(g, c), true); if (camp) st.feedPick++; }
  if (!camp) { camp = _t1404Where(g, null, true); if (camp) st.lootPick++; }
  if (!camp) { st.none++; return false; }
  const from = { cx: g.camp.cx, cy: g.camp.cy };
  const pids = ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => H.players.has(pid));
  const P = g._t1079;
  if (P) {   // ④ 몸마다 제 무기만 지고 나머지 짐은 옛 은거지 더미에(흩어진 단의 더미 그 꼴 — 누구나 줍는다)
    for (const pid of pids) { const p = H.players.get(pid); if (!_t1104Away(p)) _t1079Hand(g, p); }
    if (T1104_WALK) _t1104Drop(g, P, day);
    const d = P.pile.data;
    { const _G = _gl(); if (_G) { const Lt = _G.gangDump(g); if (Lt) d._t748Lots = Lt; } }
    delete d._bandit; d._left = day; P.pile.ownerId = 'public'; P.gid = null; d._t1469 = g.id;   // 흩어진 단 더미 그 꼴 · 옮겨 간 단 번호(계측)
    st.pile++; st.pileFood += +d.food || 0;
    _t1079Unbind(g);
  }
  if (S.bodies) S.bodies.delete(g.id);
  const i = S.GANGS.indexOf(g); if (i >= 0) S.GANGS.splice(i, 1);
  g.camp = camp; g.zero = 0;
  if (g.t1104) g.t1104 = { st: 'camp', carry: g.t1104.carry && Object.keys(g.t1104.carry).length ? g.t1104.carry : null };
  if (g.den != null) for (const D of S.DENS) if (D.id === g.den) { D.cx = camp.cx; D.cy = camp.cy; st.denMoved++; }   // ⑤ 소굴도 그 단과 같이 옮긴다(소굴 번호 그대로)
  const x = camp.cx * SZ + SZ / 2, y = camp.cy * SZ + SZ / 2;
  const L0 = H.t1079Len ? H.t1079Len({ cx: from.cx, cy: from.cy }, { ccx: camp.cx, ccy: camp.cy }) : null;
  let len = L0 ? L0.len : Math.hypot(x - (from.cx * SZ + SZ / 2), y - (from.cy * SZ + SZ / 2)); const ppd = H.t1104Ppd ? H.t1104Ppd() : (L0 ? L0.ppd : 0);
  const walk = [];
  for (const pid of pids) { const p = H.players.get(pid); const r = H.t1104Walk ? H.t1104Walk(p, x, y, 't1104', g.id, null) : null; if (r) { p._bdtGid = g.id; walk.push(pid); if (r.len > len) len = r.len; } else despawnBody(pid); }
  const days = ppd > 0 ? Math.ceil(Math.max(0, len - 0.5) / ppd) : null;
  g.t1469 = { moved: 1, walk: 1, from: [from.cx, from.cy], to: [camp.cx, camp.cy], d0: day, n: g.n | 0, eta: days != null ? day + days : null, at: null };
  S.ROAD.push({ g, vid: null, d0: day, len, ppd, pids: walk, t1404: 1 });
  st.moved++; st.bodies += walk.length; st.noBody += Math.max(0, (g.n | 0) - walk.length); st.dist += Math.round(Math.hypot(camp.cx - from.cx, camp.cy - from.cy));
  log(day, `도적단#${g.id} 털 것이 없어 소굴을 옮긴다 (${from.cx},${from.cy}) → (${camp.cx},${camp.cy}) · ${g.n}명 · 몸 ${walk.length} · 닿는 날 ${days != null ? 'D' + (day + days) : '없음'} [T1469]`);
  return true;
}
function _t1469Arrive(g, day) {   // 옮긴 단이 새 은거지에 닿았다(참 = 결성 씨앗 없음)
  if (!(g.t1469 && g.t1469.walk)) return false;
  const st = _t1469St(); g.t1469.walk = 0; g.t1469.at = day; st.arrive++; st.walkDays += day - g.t1469.d0;
  return true;
}
// ── ㉣ 길목에 서서 기다린다 ──
function _t1404Keys(g) {   // 이 단이 아는 길목 쌍(길목 표에 이 단이 든 쌍)
  const out = []; if (!S.pairs) return out;
  for (const [k, gs] of S.pairs) if (gs.indexOf(g) >= 0) out.push(k);
  return out;
}
function _t1404Ends(k) { const H = S.host, i = k.indexOf('|'), a = k.slice(0, i), b = k.slice(i + 1); let A = null, B = null; for (const v of H.villages) { if (!v.econ) continue; if (v.econ.name === a) A = v; else if (v.econ.name === b) B = v; } return A && B ? [A, B] : null; }
function _t1404Traffic(day, byE) {   // 단이 본 길목 통행 — 오늘 장부가 그 단의 길목을 지난 캐러밴 수(기억 감쇠 `BDT_RISK_DK` 그 수 · 비영속)
  for (const g of S.GANGS) { const M = g._t1404M; if (M) for (const [k, v] of M) M.set(k, v * BDT_RISK_DK); }
  for (const c of (S.host.world.caravans || [])) {
    if (c._done || !c.from || !c.to) continue;
    const k = _t1104Key(c.from, c.to), gs = S.pairs.get(k); if (!gs) continue;
    const lg = _t1104Leg(c, byE); if (!lg) continue;
    for (const g of gs) {
      const C = _t1104Choke(g, lg.from, lg.to); if (!C) continue;
      const L1 = _t1104Lc(C.clen, lg.D0, lg.D1, day), L0 = _t1104Lc(C.clen, lg.D0, lg.D1, day - 1);
      if (!(day > lg.D0 && L1 >= C.s && (day - 1 <= lg.D0 || L0 < C.s))) continue;
      const M = g._t1404M || (Object.defineProperty(g, '_t1404M', { value: new Map(), writable: true, configurable: true, enumerable: false }), g._t1404M);
      M.set(k, (M.get(k) || 0) + 1);
    }
  }
}
function _t1404Best(g) {   // 설 길목 — 지나간 캐러밴이 가장 많았던 쌍(같으면 은거지에서 가까운 길목 · 기억이 없으면 가장 가까운 길목)
  let best = null;
  for (const k of _t1404Keys(g)) {
    const E2 = _t1404Ends(k); if (!E2) continue;
    const C = _t1104Choke(g, E2[0], E2[1]); if (!C) continue;
    const m = (g._t1404M && g._t1404M.get(k)) || 0;
    if (!best || m > best.m || (m === best.m && C.lb < best.C.lb)) best = { k, C, m };
  }
  return best;
}
function _t1404Walk(g, C, day, carry) {   // 단 몸이 다 그 길목으로 걷는다(T1104 `_t1104Out` 그 셈 — 장부 길 = 은거지 → 길목 길과 몸마다 걸음 길 중 긴 것)
  const H = S.host, ppd = H.t1104Ppd ? H.t1104Ppd() : 0;
  let len = _t1104Walk(g, C), nb = 0;
  for (const p of _t1104Bodies(g)) { if (T1533_P_SCALE && _t1533Stay(g, p)) continue; const r = H.t1104Walk ? H.t1104Walk(p, C.x, C.y, 't1104', g.id, null) : null; if (r) { nb++; if (r.len > len) len = r.len; } }   // ★[T1533] 은거지에 남는 몸은 안 걷는다
  return { len, ppd, nb, carry };
}
function _t1404Go(g, day) {   // 은거지의 단 — 길목에 나가 선다
  if (T1533_P_SCALE && !_t1533Assign(g)) return false;   // ★[T1533] 남을 몸을 고른다 · 다 남으면 안 나간다(끔 = 이 줄 무동작)
  const b = _t1404Best(g); if (!b) { _t1404St().noChoke++; return false; }
  const T0 = g.t1104 || {}, w = _t1404Walk(g, b.C, day);
  g.t1104 = { st: 'lurk', key: b.k, x: b.C.x, y: b.C.y, d0: day, len: w.len, ppd: w.ppd, met: null, carry: T0.carry || null };
  _t1404St().lurk++;
  log(day, `도적단#${g.id} ${g.n}명(몸 ${w.nb})이 길목(${Math.floor(b.C.x / SZ)},${Math.floor(b.C.y / SZ)})에 나가 선다 — ${b.k.replace('|', '↔')} · 본 통행 ${b.m.toFixed(1)} · 닿는 날 D${_t1104Eta(g.t1104)} [T1404 ㉣]`);
  return true;
}
function _t1404LurkDay(g, day) {   // 길목에 선 단의 하루 — 만났으면 은거지로(노획을 내린다) · 토벌대가 오면 은거지로 · 더 붐비는 길목이 있으면 옮긴다 · 은거지에 새로 든 몸도 길목으로
  const T = g.t1104, st = _t1404St(), H = S.host;
  if (T.met != null) { if (!((T1459_LOOT_GROUND || T1533_P_TOOLS) && _t1459Go(g, day))) _t1104Back(g, day, 'met'); return; }   // ★[T1459] 더미가 있으면 그리로 걷는다
  if (g._sup) { st.lurkSup++; _t1104Back(g, day, 'sup'); return; }
  if (T1533_P_SCALE && !_t1533Assign(g)) { _t1533St().recall++; _t1104Back(g, day, 'miss'); return; }   // ★[T1533] 다 남을 차례 — 길목의 몸이 돌아온다 · 남을 몸이 넘치면 길목으로(아래 줄)
  const b = _t1404Best(g), cur = (g._t1404M && g._t1404M.get(T.key)) || 0;
  if (b && b.k !== T.key && !(cur > 0) && b.m > 0) {   // 아무도 안 지나간 길목에서만 옮긴다(지나간 길목에 섰으면 만날 때까지 — 만난 뒤 은거지에서 다시 고른다)
    const w = _t1404Walk(g, b.C, day);
    g.t1104 = { st: 'lurk', key: b.k, x: b.C.x, y: b.C.y, d0: day, len: w.len, ppd: w.ppd, met: null, carry: T.carry || null };
    st.lurkMove++;
    log(day, `도적단#${g.id} 더 붐비는 길목(${Math.floor(b.C.x / SZ)},${Math.floor(b.C.y / SZ)})으로 옮긴다 — ${b.k.replace('|', '↔')} · 본 통행 ${b.m.toFixed(1)} [T1404 ㉣]`);
    return;
  }
  for (const p of _t1104Bodies(g)) if (p._t1104W !== g.id && H.t1104Walk && !(T1533_P_SCALE && _t1533Stay(g, p))) H.t1104Walk(p, T.x, T.y, 't1104', g.id, null);   // ★[T1533] 남는 몸 빼고   // 은거지에 새로 든 몸 — 길목으로(만남 식이 칸 도착을 본다)
}
function _t1404Meet(c, day) {   // econ 캐러밴 하루마다 — 오늘 장부가 그 캐러밴 길의 길목을 지나는데 그 길목에 선 단(몸 있는 단원은 다 그 칸 · 몸 없는 단원은 장부)
  if (!c || !c.from || !c.to) return null;
  const k = _t1104Key(c.from, c.to), gs = S.pairs && S.pairs.get(k); if (!gs) return null;
  let byE = S.t1404ByE; if (!byE) { byE = new Map(); for (const v of S.host.villages) if (v.econ) byE.set(v.econ, v); S.t1404ByE = byE; }
  const lg = _t1104Leg(c, byE); if (!lg) return null;
  let best = null, bs = Infinity, bestC = null;
  for (const g of gs) {
    const T = g.t1104;
    if (!T || T.st !== 'lurk' || T.key !== k || T.met != null || !(g.n > 0) || S.GANGS.indexOf(g) < 0) continue;
    if (!_t1104At(T, day)) continue;   // 장부가 아직 길목에 못 닿았다
    const C = _t1104Choke(g, lg.from, lg.to); if (!C) continue;
    const cx = Math.floor(T.x / SZ), cy = Math.floor(T.y / SZ);
    if (T1431_RAID_BATTLE) { if (!_cb().inRange(Math.floor(C.x / SZ) - cx, Math.floor(C.y / SZ) - cy)) continue; }   // ★[T1431] 거리 안(단이 선 칸에서 이 방향 길의 길목까지)
    else if (Math.floor(C.x / SZ) !== cx || Math.floor(C.y / SZ) !== cy) continue;   // 이 방향 길의 길목이 단이 선 칸이 아니다
    const L1 = _t1104Lc(C.clen, lg.D0, lg.D1, day), L0 = _t1104Lc(C.clen, lg.D0, lg.D1, day - 1);
    if (!(day > lg.D0 && L1 >= C.s && (day - 1 <= lg.D0 || L0 < C.s))) continue;   // 오늘 길목을 안 지난다(T1104 `_t1104Meet` 그 식)
    const all = T1533_P_SCALE ? _t1104Bodies(g).filter((p) => !_t1533Stay(g, p)) : _t1104Bodies(g), party = all.filter((p) => p._t1104W === g.id);   // ★[T1533] 켬 = 은거지에 남은 몸은 빼고 다(끔 = 몸 다)
    if (T1533_P_SCALE && !party.length && _t1104Bodies(g).length) continue;   // ★[T1533] 몸이 다 은거지에 남았다 — 길목에 선 사람 0
    if (party.length !== all.length || !party.every((p) => _t1184Here(p, cx, cy))) continue;   // [T1184] 몸 있는 단원은 다 그 칸에 서야 싸운다 — 몸 없는 단원은 장부로 선다
    if (C.s < bs) { bs = C.s; best = g; bestC = C; }
  }
  if (!best) return null;
  const T = best.t1104; T.met = day; if (T1459_POS || T1533_P_TOOLS) T.metAt = { x: bestC.x, y: bestC.y, cid: c.id };   // ★[T1459] 만난 자리 = 이 방향 길의 길목(버린 짐이 놓일 곳)
  const st = _t1404St(); st.met++; if (_t1104Bodies(best).length < (best.n | 0)) st.metBodiless++;
  _t1104St().met++;
  { const pids = S.bodies && S.bodies.get(best.id); if (pids) { const away = pids.filter((pid) => { const p = S.host.players.get(pid); return p && p._t1104W === best.id; }); const home = pids.filter((pid) => away.indexOf(pid) < 0); pids.length = 0; pids.push(...home, ...away); } }   // 길목의 몸을 명부 뒤로(`_t1104Meet` 그 줄)
  queueLog(day, `도적단#${best.id} ${best.n}명이 길목(${Math.floor(T.x / SZ)},${Math.floor(T.y / SZ)})에서 캐러밴#${c.id}(${c.from.name}→${c.to.name} ${c.state === 'outbound' ? '가는 길' : '귀로'})을 만났다 — 서서 기다렸다 [T1404 ㉣]`);
  return best;
}
// ★[T1431] 몸 전투 한 판 — econ 문 `world.raidFight`(위 머리 주석). 답 = econ `_raidScrum` 꼴 + `loss`(버린 짐 몫) · `fled`.
function _t1431St() { return S.stats.t1431 || (S.stats.t1431 = { n: 0, fled: 0, fight: 0, repel: 0, lost: 0, draw: 0, traderDead: 0, traderDeadWon: 0, escDead: 0, banditDead: 0, esc0: 0, secs: 0, ms: 0, happySum: 0, outmatched: 0, low: 0 }); }   // 켬에서만 칸이 선다
function _t1431Fight(c, g, leg, day) {
  const st = _t1431St(), v = c.from, t0 = process.hrtime();   // CPU 재기(벽시계 — 가상 시계 판도 진짜 시간 · 판 값엔 안 든다)
  const happy = v && v.lastStats && typeof v.lastStats.happiness === 'number' ? v.lastStats.happiness : 1;
  const armed = S.host.world && S.host.world.banditArmed ? S.host.world.banditArmed(g) : null;
  const world = T1459_LIVE ? _t1459World(g, c) : null;   // ★[T1459] 보는 사람이 곁에 있으면 존 지형 판(없으면 null = 종전 빈 들판)
  const r = _cb().raidBattle({ esc: c.escort | 0, gangN: g.n | 0, armed, qA: (v && v._weapQ) || 0.42, qB: 0.42, happy, seed: _cb().seedOf(day, c.id | 0, g.id | 0), world });
  if (world) { const s9 = _t1459St(); s9.live = (s9.live || 0) + 1; if (r.fled) s9.liveFled = (s9.liveFled || 0) + 1; else if (!r.repel) s9.liveLost = (s9.liveLost || 0) + 1; }
  st.n++; st.happySum += r.d.happy; if (r.d.outmatched) st.outmatched++; if (r.d.low) st.low++; if (!((c.escort | 0) > 0)) st.esc0++;
  if (r.fled) st.fled++; else { st.fight++; if (r.repel) { if (r.draw) st.draw++; else st.repel++; } else st.lost++; st.secs += r.secs || 0; }
  if (r.traderDead) { st.traderDead++; if (r.repel) st.traderDeadWon++; }
  st.escDead += r.escKilled | 0; st.banditDead += r.banditsKilled | 0; { const d = process.hrtime(t0); st.ms += d[0] * 1e3 + d[1] / 1e6; }
  queueLog(day, `캐러밴#${c.id}(${c.from.name}→${c.to.name} ${leg === 'outbound' ? '가는 길' : '귀로'} · 호위 ${c.escort | 0} · 행복 ${r.d.happy.toFixed(2)}) ↔ 도적단#${g.id} ${g.n}명 — ` +
    (r.fled ? `밀리고(세기 ${Math.round(r.d.sA)} < ${Math.round(r.d.sB)}) 사기 ${r.d.mrl.toFixed(2)} < 궤주 문턱 — 짐을 버리고 달아났다` :
      `싸웠다 ${r.secs}초 — ${r.repel ? (r.draw ? '비겼다(도적이 못 가져갔다)' : '도적을 물리쳤다') : '졌다(짐을 버리고 궤주)'} · 쓰러짐 호위 ${r.escKilled} · 행상 ${r.traderDead ? 1 : 0} · 도적 ${r.banditsKilled}`) + ' [T1431]');
  return r;
}
function t1431() { return { on: T1431_RAID_BATTLE, st: S.stats.t1431 ? Object.assign({}, S.stats.t1431) : null, R: T1431_RAID_BATTLE ? _cb().ENGAGE_R : null }; }   // 증인(읽기만)
function t1404() {   // 증인(읽기만) — 손잡이 · 셈 · 단마다 땅 · 먹이는 수 · 길목
  return { knobs: { route: T1404_DEN_ROUTE, forage: T1404_GANG_FORAGE || '', size: T1404_GANG_SIZE, lurk: T1404_RAID_LURK }, st: S.stats.t1404 ? Object.assign({}, S.stats.t1404) : null,
    gangs: S.GANGS.map((g) => { const L = g._t1404L ? g._t1404L.land : null, P = L && T1404_GANG_FORAGE ? _t1404Plan(g, g.n | 0, L) : null;
      return { id: g.id, n: g.n, food: +(+g.food || 0).toFixed(3), camp: [g.camp.cx, g.camp.cy], den: g.den != null ? g.den : null, st: g.t1104 ? g.t1104.st : null, key: g.t1104 && g.t1104.key || null,
        land: L ? { game: L.game, wood: L.wood, fertility: L.fertility, stone: L.stone, size: L.size, forageSustain: L.forageSustain != null ? L.forageSustain : null } : null,
        plan: P ? { food: +P.food.toFixed(4), h: P.h, f: P.f, hy: +P.hy.toFixed(4), fy: +P.fy.toFixed(4), H: P.H, F: P.F } : null, cap: L && T1404_GANG_FORAGE ? _t1404Cap(g, L) : null,
        tools: g.arms ? { tool: +g.arms.tool || 0, bronze: +g.arms.bronze_tool || 0, iron: +g.arms.iron_tool || 0 } : null, seen: g._t1404M ? [...g._t1404M].map(([k, v]) => [k, +v.toFixed(3)]) : [] }; }) };
}

// ── ★[T1459] 버린 짐은 땅에 — 더미(만난 자리) · 걷기 · 싣기(상한) · 남은 것은 땅 꾸러미 · 은거지에서 환산 ──
function _t1459Add(g, res, q, day, victim, other) {   // econ `onBanditLoot` 자리 — 싸운 단의 오늘 더미에 품목 그대로(반환 false = 몸 없는 단 → 종전 장부 줄)
  if (!(q > 0) || !g) return false;
  const T = g.t1104, at = T && T.metAt; const st = _t1459St();
  if (!at || !_t1104Party(g).length) { st.ledger++; return false; }
  const Z = _t1459(); let P = T.pileId != null ? Z.piles.get(T.pileId) : null;
  if (!P || P.day !== day || P.cid !== at.cid) {   // 만남 하나 = 더미 하나
    P = { id: ++Z.seq, gid: g.id, cid: at.cid, x: at.x, y: at.y, day, items: {}, kg: 0, pick: 0, st: 'wait', from: victim && victim.name, to: other && other.name };
    Z.piles.set(P.id, P); T.pileId = P.id; st.piles++;
  }
  P.items[res] = (P.items[res] || 0) + q; const kg = _t1459Kg(res, q); P.kg += kg; st.kg += kg;
  return true;
}
function _t1459Go(g, day) {   // 만난 뒤 — 더미가 있으면 산 몸이 다 그 자리로 걷는다(T1104 걸음 문 · 장부 길날)
  const T = g.t1104, Z = _t1459(), P = T && T.pileId != null ? Z.piles.get(T.pileId) : null;
  if (!P || P.st !== 'wait') return false;
  const H = S.host, ppd = H.t1104Ppd ? H.t1104Ppd() : 0, bodies = _t1104Party(g);
  if (!bodies.length || !H.t1104Walk) return false;
  let len = Math.hypot(P.x - T.x, P.y - T.y);
  for (const p of bodies) { const r = H.t1104Walk(p, P.x, P.y, 't1104', g.id, null); if (r && r.len > len) len = r.len; }
  P.st = 'walk'; _t1459St().walk++;
  g.t1104 = { st: 'pick', pile: P.id, d0: day, len, ppd, x: P.x, y: P.y, met: T.met, key: T.key, carry: T.carry || null };
  log(day, `도적단#${g.id}(몸 ${bodies.length})이 버린 짐 더미(${Math.floor(P.x / SZ)},${Math.floor(P.y / SZ)} · ${P.kg.toFixed(1)}kg)로 걷는다 — 닿는 날 D${_t1104Eta(g.t1104)} [T1459]`);
  return true;
}
function _t1459PickDay(g, day) {   // 더미로 걷는 단의 하루 — 닿았으면(장부 길날 + 몸이 그 칸) 싣고 은거지로 · 길날 둘이 지나도 못 닿은 몸은 두고 닿은 몸만 싣는다
  const T = g.t1104, P = _t1459().piles.get(T.pile);
  if (!P) { _t1104Back(g, day, 'met'); return; }
  if (!_t1104At(T, day)) return;
  const cx = Math.floor(P.x / SZ), cy = Math.floor(P.y / SZ), party = _t1104Party(g), here = party.filter((p) => _t1184Here(p, cx, cy));
  const late = day >= (_t1104Eta(T) || day) + 2;
  if (here.length < party.length && !late) return;
  if (late && here.length < party.length) _t1459St().late++;
  _t1459Load(g, P, here, day);
  _t1104Back(g, day, 'met');
}
function _t1459Load(g, P, bodies, day) {   // 몸마다 남은 kg 만큼(T466 `_warLootLoad` 그 함수 — `CAP_KG` · 무게) · 실은 몫은 몸에 표(은거지 환산) · 남은 몫은 존 땅 꾸러미
  const H = S.host, st = _t1459St(), src = Object.assign({}, P.items);
  const before = bodies.map((p) => Object.assign({}, p.inventory || {}));
  if (T1533_P_TOOLS && bodies.length && H.t1104Load) _t1533Load(g, bodies, src);   // ★[T1533] 켬 = 한 kg 의 값 차례로 같은 문 먼저(몸이 찬다 · 아래 줄은 남은 틈만 — 끔 = 무동작)
  if (bodies.length && H.t1104Load) H.t1104Load(bodies, src);
  bodies.forEach((p, i) => { const inv = p.inventory || {}; for (const r of Object.keys(P.items)) { const d = (+inv[r] || 0) - (+before[i][r] || 0); if (d > 1e-9) { const B = p._t1459Bag || (p._t1459Bag = {}); B[r] = (B[r] || 0) + d; } } });
  let pickKg = 0, leftKg = 0, items = 0;
  for (const r of Object.keys(P.items)) {
    const left = Math.max(0, src[r] || 0), took = P.items[r] - left;
    pickKg += _t1459Kg(r, took);
    if (left > 1e-9) {
      const n = Math.floor(left + 1e-9), dust = left - n;
      if (n >= 1 && H.t1459Ground) { const gis = H.t1459Ground(P.x, P.y, r, n, _t1459Kg(r, n)) || []; for (const gi of gis) { _t1459().gi.set(gi.id, { kg: +gi.kg || 0, at: H.t1459Now ? H.t1459Now() : Date.now(), pile: P.id, r, n: gis.length ? n / gis.length : n }); items++; } leftKg += _t1459Kg(r, n); }
      else if (n >= 1) leftKg += _t1459Kg(r, n);
      if (dust > 1e-9) st.dust += _t1459Kg(r, dust);
    }
  }
  P.pick = pickKg; P.left = leftKg; P.st = 'done'; st.pickKg += pickKg; st.leftKg += leftKg; st.leftItems += items;
  if (T1533_P_TOOLS) _t1533Picked(g, P, src, day);   // ★[T1533] 진 도구 · 둔 도구 · 이 털이의 값(길목 저울)
  log(day, `도적단#${g.id} 몸 ${bodies.length}이 더미에서 ${pickKg.toFixed(1)}kg 을 졌다(몸마다 상한 ${(_t1459Cap() || 0)}kg)${leftKg > 0 ? ` · 못 진 ${leftKg.toFixed(1)}kg 은 땅 꾸러미 ${items}개로 남는다(누구나 줍는다)` : ''} [T1459]`);
  _t1459().piles.delete(P.id);
}
function _t1459World(g, c) {   // 만난 자리 둘(캐러밴 · 단 — 칸) · 보는 사람이 둘 중 하나 곁에 있나(관측자 반경 800px) · 있으면 존 지형 어댑터
  const H = S.host, T = g && g.t1104, at = T && T.metAt; if (!at || !H.t1459Viewer || !H.t1459Cell) return null;
  if (!(H.t1459Viewer(at.x, at.y) || H.t1459Viewer(T.x, T.y))) return null;
  return _cb().zoneWorld(at.x / SZ, at.y / SZ, T.x / SZ, T.y / SZ, H.t1459Cell);
}
function _t1459Cap() { try { return require('./carry').CFG.CAP_KG; } catch (e) { return null; } }
function _t1459Fence(p) {   // 은거지 — 더미에서 실어 온 품목만 장물 환산(식량류 · 잡화 — 종전 `onBanditLoot` 의 `gain` 식) · 무기 짐은 실물(아래 `_t1079Unload` 가 내린다)
  const B = p && p._t1459Bag; if (!B) return;
  const inv = p.inventory || (p.inventory = {}), st = _t1459St(), _G = _gl();
  for (const r of Object.keys(B)) {
    const q = Math.min(+B[r] || 0, +inv[r] || 0); if (!(q > 0)) continue;
    if (ARMS_RES.has(r) && (!T1533_P_TOOLS || T1459_LOOT_GROUND || _t521On() || T1533_TOOLS.has(r))) { st.fenceArms += q; continue; }   // ★[T1533] 켬(T1459 · T521 끔) = 도구만 실물 · 무기 · 갑옷은 장물(끔 = 종전 술어)
    const foody = r === 'food' || r === 'fish' || r === 'meat' || r === 'cooked_food' || r === 'vegetable', gain = q * (foody ? BDT_FENCE_F : BDT_FENCE_G);
    inv[r] = +inv[r] - q; if (!(inv[r] > 1e-9)) delete inv[r]; if (_G) _G.bagOut(p, r, q);
    inv.food = (+inv.food || 0) + gain; if (_G) _G.bagNote(p, 'food', gain); st.fenceFood += gain;
  }
  p._t1459Bag = undefined;
}
function _t1459Watch() {   // 땅 꾸러미 — 존에서 사라졌으면 까닭(10분 청소 시각을 넘겼으면 청소 · 아니면 남이 주웠다)
  const H = S.host, Z = _t1459(); if (!H.t1459GroundHas || !Z.gi.size) return;
  const now = H.t1459Now ? H.t1459Now() : Date.now(), life = H.t1459GroundLife || Infinity, st = _t1459St();
  for (const [gid, r] of Z.gi) { if (H.t1459GroundHas(gid)) continue; Z.gi.delete(gid); if (now - r.at >= life) { st.goneClean++; st.goneCleanKg += r.kg; } else { st.goneOther++; st.goneOtherKg += r.kg; if (T1533_P_TOOLS && T1533_TOOLS.has(r.r)) _t1533St().pickOther += +r.n || 0; } }   // ★[T1533] 남이 주운 도구(셈만)
}
// ── ★[T1533] 빼앗은 도구 · 떠돌이 석기 · 사냥 층 · 길목 ↔ 사냥(머리글 T1533 줄 · 끔이면 아무도 안 부른다) ──
function _t1533St() { return S.stats.t1533 || (S.stats.t1533 = { lootTool: 0, lootToolKg: 0, carryTool: 0, leftTool: 0, dustTool: 0, pickOther: 0, raids: 0, raidV: 0, wanderN: 0, wanderTool: 0, wanderWorld: 0, wanderMed: 0,
  wear: 0, toolDays: 0, gangDays: 0, hunterDays: 0, huntTook: 0, huntKill: 0, huntNoBand: 0, qSum: 0, qDays: 0, kUp: 0, kDown: 0, recall: 0, by: {} }); }   // 켬에서만 칸이 선다
function _t1533Looted(res, q) { const st = _t1533St(); st.lootTool += q; st.lootToolKg += _t1459Kg(res, q); }
function _t1533Wear() { return _e1404().DAILY_TOOL_WEAR_PER_OTHER; }   // econ 마을 도구 닳음(사냥꾼 = 농부 밖 도구 쓰는 일꾼) — 내보낸 그 수(사본 0)
function _t1533Lam(g) { const n = Math.max(1, g.n | 0); return n * BDT_CAP / (Math.max(0, +g.food || 0) + n * BDT_UPKEEP); }   // 지금 먹을 것 한계값(로그 효용 1/비축 · 가득 찬 더미 ≈ 1)
function _t1533Land(g, land) {   // 단 땅 — 짐승은 곁 마을 사냥터의 남은 몫만큼(마을 부존 식이 낸 비 · 몸 세계 `gameRatio`) · 사냥터 밖이면 그대로
  if (!land || !S.host || !S.host.t1533Ratio) return land;
  const R = S.host.t1533Ratio(g.camp.cx, g.camp.cy);
  if (!R || !(R.r >= 0)) return land;
  return Object.assign({}, land, { game: (+land.game || 0) * R.r });
}
function _t1533Use(g, r, land) {   // 도구 r 한 개의 쓸 값(먹을 것 · 석기 수명 동안) · 쓸 자리 수(사냥꾼 자리 − 쥔 도구)
  if (!land) return { n: 0, v: 0 };
  const n = Math.max(0, g.n | 0), a = g.arms || {};
  const held = (+a.tool || 0) + (+a.bronze_tool || 0) + (+a.iron_tool || 0);
  const sh = (k) => ({ id: g.id, n: g.n, npc1079: g.npc1079, arms: Object.assign({ tool: +a.tool || 0, bronze_tool: +a.bronze_tool || 0, iron_tool: +a.iron_tool || 0 }, { [r]: (+a[r] || 0) + k }) });   // 그림자 단(더미를 안 건드린다)
  const P0 = _t1404Plan(sh(0), n, land), slots = Math.max(0, Math.min(n, P0.H) - held);
  if (!(slots > 0)) return { n: 0, v: 0 };
  return { n: slots, v: Math.max(0, _t1404Plan(sh(1), n, land).food - P0.food) / _t1533Wear() };
}
function _t1533Lots(g, items) {   // 더미 품목 → [{r, q, v(한 kg 의 값)}] 큰 차례 · 같은 값이면 이름 차례(결정론)
  const lam = _t1533Lam(g), land = _t1404Land(g), out = [];
  for (const r of Object.keys(items).sort()) {
    const q = +items[r] || 0; if (!(q > 1e-9)) continue;
    const kg = _t1459Kg(r, 1), fence = _t1391Val(r, 1) * lam, per = (v) => (kg > 0 ? v / kg : Infinity);
    if (T1533_TOOLS.has(r)) { const u = _t1533Use(g, r, land), k = Math.min(q, u.n); if (k > 0 && u.v > fence) { out.push({ r, q: k, v: per(u.v) }); if (q - k > 1e-9) out.push({ r, q: q - k, v: per(fence) }); continue; } }
    out.push({ r, q, v: per(fence) });
  }
  return out.sort((x, y) => y.v - x.v || (x.r < y.r ? -1 : x.r > y.r ? 1 : 0));
}
function _t1533Load(g, bodies, src) {   // 한 kg 의 값 차례로 같은 싣기 문(`t1104Load` = `_warLootLoad` — 몸마다 `CAP_KG`) · src 는 남은 몫으로 깎인다
  for (const L of _t1533Lots(g, src)) {
    const one = { [L.r]: L.q }; S.host.t1104Load(bodies, one);
    src[L.r] = Math.max(0, (+src[L.r] || 0) - (L.q - Math.max(0, +one[L.r] || 0)));
  }
}
function _t1533Picked(g, P, src, day) {   // 더미에서 진 것 — 도구 셈 · 이 털이의 값(장물 몫 · 길목 저울의 "지난 털이")
  const st = _t1533St(); let V = 0;
  for (const r of Object.keys(P.items)) {
    const left = Math.max(0, +src[r] || 0), took = Math.max(0, P.items[r] - left);
    V += _t1391Val(r, took);
    if (T1533_TOOLS.has(r)) { const n = Math.floor(left + 1e-9); st.carryTool += took; st.leftTool += n; st.dustTool += left - n; }
  }
  const T = g.t1533 || (g.t1533 = { k: 0, acc: 0, V: null });
  T.V = V; st.raids++; st.raidV += V;
}
function _t1533Per() {   // 세계 산 마을들의 `석기 ÷ 도구 쓰는 일꾼` 가운데 값 · 한 사람 몫 = econ `min(일꾼, 석기)` 꼴(한 사람 한 자루) · 세계 석기
  const xs = []; let world = 0;
  for (const v of (S.host && S.host.villages) || []) {
    const e = v.econ; if (!e || !e.npcs || !e.npcs.length || e._banditized) continue;
    const t = Math.max(0, +(e.storage && e.storage.tool) || 0), d = +e._toolDeps || 0; world += t;
    if (d > 0) xs.push(t / d);
  }
  xs.sort((a, b) => a - b); const L = xs.length;
  const med = L ? xs[L >> 1] : 0;   // 가운데(짝수면 위쪽 가운데)
  return { med, per: Math.min(1, med), world };
}
function _t1533Wander(g, sz, day) {   // ④ 황야에서 선 단 — 떠돌이는 사람마다 석기(세계 가운데 값 · 청동 · 철 0)
  const W = _t1533Per(), q = sz * W.per, st = _t1533St();
  st.wanderN++; st.wanderTool += q; st.wanderWorld += W.world; st.wanderMed += W.med;
  if (!(q > 0)) return;
  const a = g.arms || (g.arms = {}); a.tool = (+a.tool || 0) + q;
  log(day, `도적단#${g.id}(황야 ${sz}명 — 떠돌이) 석기 ${q.toFixed(2)} 를 쥐고 왔다(세계 마을 가운데 ${W.med.toFixed(3)}/일꾼 · 세계 석기 ${W.world.toFixed(1)}) [T1533]`);
}
function _t1533Work(g, P, m) {   // 그날 은거지에 있던 사람 m 의 사냥꾼 P.h — 석기 닳음(econ 마을 그 규칙) · 곁 마을 사냥터를 같이 깎는다(장부 · 몸)
  const st = _t1533St(), a = g.arms, H = S.host, h = P.h | 0;
  st.hunterDays += h;
  if (a && h > 0 && (+a.tool || 0) > 0) { const t0 = +a.tool, t1 = Math.max(0, t0 - h * _t1533Wear()); a.tool = t1; st.wear += t0 - t1; }
  if (!(h > 0) || !H.t1533Hunt || !T1533_P_SCALE) return;   // ★[T1556] 곁 마을 사냥터를 같이 깎는 것 = scale 갈래(닳음은 석기를 쥔 단이면 어느 갈래든)
  const home = _t1104Bodies(g).filter((p) => !_t1104Away(p)), A = g._t1533A || (Object.defineProperty(g, '_t1533A', { value: [], writable: true, configurable: true, enumerable: false }), g._t1533A);
  const acc = []; for (let i = 0; i < h; i++) acc.push(home[i] || A[i] || (A[i] = {}));   // 몸 세계 하루 몫 쌓개(몸 · 몸 없는 사냥꾼은 단 칸)
  const R = H.t1533Hunt(g.camp.cx, g.camp.cy, acc);
  if (!R) { st.huntNoBand++; return; }
  st.huntTook += R.took || 0; st.huntKill += R.kills || 0; st.by[R.vid] = (st.by[R.vid] || 0) + (R.took || 0) + (R.kills || 0);
}
function _t1533Stay(g, p) { return !!p && p._t1533Stay === g.id && !_t1104Away(p); }   // 은거지에 남는 몸
function _t1533Home(g) { let m = 0; for (const p of _t1104Bodies(g)) if (!_t1104Away(p)) m++; return m; }   // 단이 나가 있는 날 은거지에 있는 몸
function _t1533Assign(g) {   // 은거지에 남을 몸 k(몸 명부 앞에서부터 · 길목에 선 몸은 그대로) — 거짓 = 길목에 설 사람이 없다
  const T = g.t1533 || (g.t1533 = { k: 0, acc: 0, V: null }), k = Math.max(0, T.k | 0);
  if ((g.n | 0) - k <= 0) return false;
  let i = 0;
  for (const p of _t1104Bodies(g)) { if (_t1104Away(p)) { if (p._t1104W === g.id) p._t1533Stay = undefined; continue; } if (i < k) { p._t1533Stay = g.id; i++; } else p._t1533Stay = undefined; }
  return true;
}
function _t1533Seen(g) { const T = g.t1104, M = g._t1404M; if (!M) return 0; if (T && T.st === 'lurk' && T.key) return M.get(T.key) || 0; const b = _t1404Best(g); return b ? b.m : 0; }   // 그 단이 본 통행 기억(`_t1404Traffic`)
function _t1533Q(g, n, T) {   // 오늘 은거지에 남아 사냥 · 채집할 사람 수(연속) — MB(q) = 길목 한 사람 기대 몫(v ÷ (n − q))
  if (T.V == null) return 0;   // 털어 본 적 없는 단 = 종전(다 길목)
  const land = _t1404Land(g); if (!land) return 0;
  const d = [0]; let prev = 0;
  for (let j = 1; j <= n; j++) { const f = _t1404Plan(g, j, land).food; d.push(f - prev); prev = f; }
  const MB = (q) => { if (q >= n - 1) return d[n]; const j = Math.floor(q) + 1, t = q + 1 - j; return d[j] + (d[j + 1] - d[j]) * t; };   // j 번째 사람 몫(q = j − 1 자리)을 사람 사이 선형으로
  const v = Math.max(0, +T.V || 0) * _t1533Seen(g) * (1 - BDT_RISK_DK);   // 길목 하루 기대(단 전체) = 지난 털이의 값 × 본 통행 흐름(기억 × (1 − 감쇠))
  const f = (q) => MB(q) - (v > 0 ? v / Math.max(1e-9, n - q) : 0);
  if (!(f(0) > 0)) return 0;
  if (!(v > 0) && f(n) > 0) return n;
  let lo = 0, hi = n; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
  return lo;
}
function _t1533Split(day) {   // ⑥ 단마다 오늘 남을 사람 수 q — 쌓아서(acc) 몸 하나치가 차면 한 사람 더 남는다 · 모자라면 한 사람 더 나간다
  const st = _t1533St();
  for (const g of S.GANGS) {
    const n = g.n | 0; if (n <= 0) continue;
    const T = g.t1533 || (g.t1533 = { k: 0, acc: 0, V: null }), a = g.arms;
    st.gangDays++; if (a && ((+a.tool || 0) + (+a.bronze_tool || 0) + (+a.iron_tool || 0)) > 1e-9) st.toolDays++;
    if ((T.k | 0) > n) T.k = n;
    const q = _t1533Q(g, n, T);
    T.q = q; T.acc = (+T.acc || 0) + q - (T.k | 0);
    while (T.acc >= 1 && T.k < n) { T.k++; T.acc -= 1; st.kUp++; }
    while (T.acc <= -1 && T.k > 0) { T.k--; T.acc += 1; st.kDown++; }
    st.qSum += q; st.qDays++;
  }
}
function t1533() { return { on: T1533_LOOT_TOOLS, st: S.stats.t1533 ? JSON.parse(JSON.stringify(S.stats.t1533)) : null, gangs: S.GANGS.map((g) => ({ id: g.id, n: g.n | 0, k: g.t1533 ? g.t1533.k | 0 : 0, q: g.t1533 ? +g.t1533.q || 0 : 0, V: g.t1533 ? g.t1533.V : null, tool: g.arms ? +g.arms.tool || 0 : 0, bronze: g.arms ? +g.arms.bronze_tool || 0 : 0, iron: g.arms ? +g.arms.iron_tool || 0 : 0, st: g.t1104 ? g.t1104.st : null })) }; }   // 증인(읽기만)
function t1459() { return { on: T1459_LOOT_GROUND, st: S.stats.t1459 ? Object.assign({}, S.stats.t1459) : null, piles: S.t1459 ? S.t1459.piles.size : 0, ground: S.t1459 ? S.t1459.gi.size : 0 }; }   // 증인(읽기만)

// =============================================================================
// init / onGameTick — zone.js 배선 2줄(부팅 init + gameLoop 훅, villages 옆).
// =============================================================================
// T1531: exact data checkpoint. Legacy boot and body reconstitution remain unchanged
// unless a stamped T1517 checkpoint supplied this owner state.
let _warSnapPending = null;
const _warOwnerKeys = Object.keys(S).filter(k => k !== 'host' && k !== 'db' && k !== 'bodies');
if (T1978_PAIR_RISK) _warOwnerKeys.splice(_warOwnerKeys.indexOf('t1978'), 1);   // ★[T1978 · T1987 덧] 짝 장부는 켬만 선다 — 없는 체크포인트도 받는다(아래 `t1544Finish`)
function t1544Checkpoint(checkpoint) { return _warSnapPending ? _warSnapPending.snapshot : (S.ready ? _t1544Dump(true, checkpoint) : null); }
function t1544NeedsCheckpoint() {
  if (_warSnapPending) return true;
  // Empty dens still own their countdown and last completed day. Legacy save
  // is suppressed for a ready exact owner, so retain this phase in its graph.
  if (S.ready && S.DENS.length) return true;
  if (S.ready && (S.GANGS.length || S.ROAD.length || S.WALK.length || S.SUPS && S.SUPS.length || S.t1079P && S.t1079P.size || S.t1079C && S.t1079C.size || S.t1459 && (S.t1459.piles.size || S.t1459.gi.size))) return true;
  if (S.host && S.host.players) for (const p of S.host.players.values()) if (p.isNpc && p.simJob === 'bandit') return true;
  return false;
}
function t1544Stage(snapshot, external) {
  const uint = v => Number.isInteger(v) && v >= 0 && v <= 0xffffffff;
  if (!snapshot || !snapshot.state || !snapshot.state.ready || _warOwnerKeys.some(k => !Object.prototype.hasOwnProperty.call(snapshot.state, k)) || !['DENS','GANGS','ROAD','WALK'].every(k => Array.isArray(snapshot.state[k])) || !(snapshot.map instanceof Map) || !(snapshot.state.pairs instanceof Map) || !snapshot.state.stats || !Array.isArray(snapshot.links) || !Array.isArray(snapshot.lots) || !uint(snapshot.dice) || !uint(snapshot.tick) || !(snapshot.keep === null || uint(snapshot.keep))) require('./war-snapshot').fail('invalid bandit owner state');
  _warSnapPending = { snapshot, external };
}
function t1544Finish() {
  if (!_warSnapPending) return false;
  const { snapshot: R, external } = _warSnapPending;
  const host = require('./villages').banditHost();
  if (!host || !host.warBuilding) require('./war-snapshot').fail('missing canonical bandit host');
  const replacements = new Map();
  const camps = new Set(R.state.t1079P instanceof Map ? R.state.t1079P.values() : []);
  for (const [, P] of R.links) camps.add(P);
  // A disbanded gang leaves its camp in the owner registry. Rebind those piles
  // too: their objects still participate in flushing, looting and reuse.
  for (const P of camps) for (const k of ['pile', 'fire']) if (P[k]) {
    const saved = P[k], current = host.warBuilding && host.warBuilding(saved);
    if (!current || current.id !== saved.id) require('./war-snapshot').fail('missing canonical bandit camp');
    for (const key of Object.keys(current)) if (!(key in saved)) delete current[key];
    Object.assign(current, saved); replacements.set(saved, current);
  }
  // Rewrite only checkpoint-owned nodes; village/world/body external references
  // are already canonical and must never be recursively edited here.
  const seen = new Set();
  const relink = o => {
    if (!o || typeof o !== 'object') return o;
    if (replacements.has(o)) return replacements.get(o);
    if (external.has(o) || seen.has(o) || o instanceof ArrayBuffer || ArrayBuffer.isView(o)) return o;
    seen.add(o);
    if (o instanceof Map) { const a = [...o]; o.clear(); for (const [k,v] of a) o.set(relink(k), relink(v)); }
    else if (o instanceof Set) { const a = [...o]; o.clear(); for (const v of a) o.add(relink(v)); }
    else for (const k of Object.keys(o)) o[k] = relink(o[k]);
    return o;
  };
  relink(R);
  for (const k of Object.keys(S)) if (k !== 'host' && k !== 'db' && k !== 'bodies') delete S[k];
  Object.assign(S, R.state); S.bodies = R.map; S.host = host; S.db = require('./zone-local-db');
  if (T1978_PAIR_RISK) { if (!(S.t1978 instanceof Map)) S.t1978 = new Map(); } else delete S.t1978;   // ★[T1987 덧] 켬 = 실린 장부(없으면 빈 장부) · 끔 = 칸 없음
  _bTick = R.tick; _bTickKeep = R.keep; _diceB.state = R.dice;
  for (const [g, P] of R.links) _t1079Bind(g, P);
  if (Array.isArray(R.t2077)) for (const [g, M] of R.t2077) if (g && M instanceof Map) Object.defineProperty(g, '_t1404M', { value: M, writable: true, configurable: true, enumerable: false });   // ★[T2077 · 2026-12-12] 단이 본 길목 통행 기억(`_t1404M` · T1404 ㉣ · 숨은 칸이라 원자 저장 그래프가 못 봤다 — 다시 뜨면 비어 단이 다른 길목을 골랐다 · 서버 기준선 1020 날 100 에서 끊어 이은 판이 날 101 부터 갈림 · 보고 T2077). 싣기 · 되살림만(안 끊은 판 값 무변)
  const G = _gl(); if (G) for (const [g, lots] of R.lots) G.restoreGangSnapshot(g, lots);
  installHooks();
  if ((T1075_HAPPY_EQ || T1134_HAPPY_TARGET) && host.world) host.world.t1075Emigrate = _t1075Leave;
  if (host.world && host.t1641On && host.t1641On()) { host.world.t1075Emigrate = _t1075Leave; host.world.t1641Lag = host.t1641Lag; }   // ★[T1641] 켬 = 떠남 몸 문 · 받는 곳 소식 늦음(끔 = 안 단다)
  _warSnapPending = null;
  return true;
}
// ── ★[T1544] 도적 몸 저장 · 되살림(손잡이 `T1544_BANDIT_SAVE` — 머리글) ──
function _t1544Dump(exact = false, checkpoint) {   // 저장 줄 칸 — 몸 줄(pid 차례) · 단 → 몸 pid 줄
  const H = S.host; if (!H || !H.t1544Pack || !H.players) return null;
  const vp = H.t1544VilPids ? H.t1544VilPids() : new Set(), bodies = [];
  for (const p of H.players.values()) if (p && p.isNpc && p.simJob === 'bandit' && !vp.has(p.pid)) bodies.push(H.t1544Pack(p, exact));
  if (exact) {
    if (S._boot) require('./war-snapshot').fail('unfinished bandit boot');
    const G = _gl(checkpoint), gangs = [...S.GANGS, ...S.ROAD.map(r => r.g)];
    return { bodies, map: S.bodies, state: Object.fromEntries(Object.entries(S).filter(([k]) => k !== 'host' && k !== 'db' && k !== 'bodies')), tick: _bTick, keep: _bTickKeep, dice: _diceB.state, links: gangs.filter(g=>g._t1079).map(g=>[g,g._t1079]), t2077: gangs.filter(g=>g._t1404M).map(g=>[g,g._t1404M]), lots: G ? gangs.map(g=>[g,G.snapshotGang(g)]) : [] };
  }
  const map = S.bodies ? [...S.bodies].map(([gid, pids]) => [gid, pids.slice()]) : [];
  const Z = S.t1459, piles = Z && Z.piles.size ? [...Z.piles.values()].map((P) => JSON.parse(JSON.stringify(P))) : null;   // ★[T1572] 길 위 더미(만난 자리 · 단이 걸어가 실을 짐) — 있을 때만 칸이 선다(없음 = T1552 바이트)
  return piles ? { bodies, map, piles, pileSeq: Z.seq } : { bodies, map };
}
function _t1544Load(T) {
  const H = S.host; if (!H || !H.t1544Spawn || !T || !Array.isArray(T.bodies)) return;
  let n = 0; for (const r of T.bodies) if (H.t1544Spawn(r)) n++;
  S.bodies = new Map((Array.isArray(T.map) ? T.map : []).map(([gid, pids]) => [gid, (pids || []).filter((pid) => H.players.has(pid))]));
  if (T1978_PAIR_RISK && Array.isArray(T.t1978)) S.t1978 = new Map(T.t1978.map(([k, r, n, d]) => [k, { r, n, d }]));   // ★[T1987 덧] 짝 장부 그 값으로(끔 = 안 읽음)
  if (Array.isArray(T.piles)) { const Z = _t1459(); for (const P of T.piles) if (P && P.id != null) Z.piles.set(P.id, P); if (Number.isFinite(T.pileSeq) && T.pileSeq > Z.seq) Z.seq = T.pileSeq; }   // ★[T1572] 더미도 그 자리에(걷던 단 `st:'pick'` 이 닿을 곳 — 종전엔 비어 빈 몸으로 돌아갔다)
  S._t1544R = true;
  const st = S.stats.t1544 || (S.stats.t1544 = { loads: 0, bodies: 0 }); st.loads++; st.bodies = n;
  console.log(`[${S.zoneId}] 🏴 [T1544] 도적 몸 되살림 — 몸 ${n}/${T.bodies.length} · 단 ${S.bodies.size}`);
}
function t1544Rows(zoneId) {   // 부팅 앞(마을 몸 pid 차례) — 저장 줄의 몸 줄만(도적 층이 아직 안 섰어도 DB 를 바로 읽는다)
  if (!T1544_BANDIT_SAVE) return [];
  let row = null; try { row = require('./zone-local-db').getBanditState(zoneId); } catch (_) { return []; }
  if (!row || !row.data) return [];
  try { const d = JSON.parse(row.data); return d && d.t1544 && Array.isArray(d.t1544.bodies) ? d.t1544.bodies : []; } catch (_) { return []; }
}
function t1544Save() { if (T1544_BANDIT_SAVE && S.ready && S.host && S.host.world) save(S.host.world.day); }   // 종료 경계 저장(마을 종료 저장과 같은 자리 — `villages.t728Shutdown`)
function bindHost() {
  if (_warSnapPending) return true; // T1531: canonical zone bindings are ready at file-evaluation end.

  const Villages = require('./villages'); // require 캐시 — 순환 없음(villages는 bandits를 모름)
  const host = Villages.banditHost && Villages.banditHost();
  if (!host || !host.ta) return false;
  S.host = host;
  S.zoneId = host.zoneId;
  S.db = require('./zone-local-db');
  S.denSeed = (host.seed >>> 0) || 1;
  let row = null;
  try { row = S.db.getBanditState(host.zoneId); } catch (_) { }
  if (row && row.data) {
    try { restore(row); } catch (e) { console.error(`[${S.zoneId}] 🏴 [도적] 복원 실패 — 신규 스캔:`, e.message); S.DENS = []; S.GANGS = []; }
  }
  if (!S.DENS.length && !S.GANGS.length) {
    //   ★★[T640] 손잡이 켬 + 표본을 아직 안 모았다 ⇒ 전 쌍 A* 를 부팅에서 하지 않고 **listen 뒤 틱마다 조각으로** 판다(`_bootSliceStep`).
    //     표본이 끝나면 그 자리에서 아래 줄들(소굴 배치 · 훅 · 저장 · 실체)을 부팅 날 그대로 잇는다. 끔이면 종전 그대로(이 갈래 무동작).
    if (T640_BOOT_SLICE && host.routeSampleStep && host.routeBootFreeze && !(S._routes && S._routes.sig === _routeSig(host))) return _bootSliceBegin(host);
    const _t699 = host.routeCacheLoad ? host.routeCacheLoad() : null;   // ★[T699] 손잡이 켬 · 같은 지문 파일이 있으면 교역로를 물려받는다(끔 = null · 무동작)
    denScan(host.world.day); // 신규 존(or 복원 실패) — lifeInit 1회 동형
    if (_t699 === false && host.routeCacheSave) host.routeCacheSave();   // ★[T699] 파일이 없었다 — 방금 판 길을 적는다
  }
  return _bindRest(host, host.world.day);
}
function _bindRest(host, day0) {
  installHooks();
  if (host.world && host.t1641On && host.t1641On()) { host.world.t1075Emigrate = _t1075Leave; host.world.t1641Lag = host.t1641Lag; }   // ★[T1641] 켬 = 떠남 몸 문 · 받는 곳 소식 늦음(끔 = 안 단다)
  if ((T1075_HAPPY_EQ || T1134_HAPPY_TARGET) && host.world) host.world.t1075Emigrate = _t1075Leave;   // ★[T1134] 목표 행복 판도 같은 몸 문   // ★[T1075 ④] 불행 이탈 몸 문(끔 = 안 단다 · 걷기 문 `walkToVillage` 하나)
  pairSync();
  S.lastDay = day0; // 다음 econ 경계부터 데일리(재부팅 당일 이중 실행 방지) · ★[T640] 조각 판이면 부팅 날(그 사이 넘긴 경계는 다음 틱이 잇는다)
  S.ready = true;
  lotsBoot(_gl());   // ★[T748] 복원한 갱 줄(켬 · 시계가 꽂힌 뒤 — 아니면 villages 의 장부 붙이기가 다시 부른다 · 끄면 null)
  if (T1079_CAMP) for (const g of S.GANGS) if (!g._t1079) _t1079Pitch(g, day0);   // ★[T1079] 더미 없이 선 단(손잡이를 켠 채 처음 뜸 · 더미 행을 못 찾음) — 그 은거지에 야영 터를 세운다
  save(day0);
  const _t1544R = !!S._t1544R;   // ★[T1544] 몸을 저장에서 되살렸나(부팅 실체화 · 걸음 장부 접기가 읽는다)
  syncBodies(true); S._t1544R = false;
  // ★[2파] 부팅 실체화(복원 단 포함 — pid 비영속이라 여기서 재스폰) · ★[T1039] `true` = 부팅(걸어 선 단도 종전처럼 세운다)
  if (T1104_WALK) { if (_t1544R) S.t1104T = new Map(); else _t1104Boot(day0); }   // ★[T1544] 몸이 그 길 그 자리에 되살았다 — 장부를 접지 않는다   // ★[T1104] 몸은 은거지에 다시 섰다(비영속) — 길에 나가 있던 장부는 은거지로 접는다(몸 없는 노획 장부는 더미에)
  if (_bTickKeep != null) { _bTick = _bTickKeep; _bTickKeep = null; }   // ★[T742] 몸을 다시 세운 뒤 — 주사위 차례를 멈추기 전 값으로(위 `_bTick` 주석 · 끔이면 늘 null)
  console.log(`[${S.zoneId}] 🏴 도적 시뮬 준비(§11 1파: 경제·수명주기): 소굴 ${S.DENS.filter(d => !d.cleared).length}곳 · 도적단 ${S.GANGS.length} · econ 훅(banditRouteRisk/onBanditLoot) 설치 · day ${day0}${FIXTURE ? ` [FIXTURE=${FIXTURE}]` : ''}${BDT_MIN_DAY !== 365 ? ` [MINDAY=${BDT_MIN_DAY}]` : ''}`);
  return true;
}
// ═══ ★★[T640 2026-10-04 · T605 §4-1] 새 세계 첫 부팅 — 교역로 표본을 **조각으로**(손잡이 `T640_BOOT_SLICE` · ★[T655] 기본 켬 · `=0` = 종전) ═══
//   종전: `bindHost` → `denScan` → `routePts` 가 유한 쌍 전부를 **부팅 안에서** 동기 A*(한반도 1,225쌍 · 72초 · 그동안 listen 못 함).
//   켬: 부팅은 표본 없이 끝난다(소굴 0 · 단 0 · 훅 없음 = 도적 층이 아직 안 선 존). listen 뒤 게임 틱마다 슬라이서 예산(`sliceMs` —
//     마을 하루 조각과 같은 그 예산)만큼 같은 순서(i<j · 유한 쌍)로 판다 — 문은 재개형(`routeSampleStep` → `getRouteResumable` · T85 비트 동일).
//   ★얼린 길: 판이 도는 동안 교역로 A* 는 부팅 순간 코스 지도(`roads.frozenView`)를 본다 — 그 사이 사람이 와서 칸이 등급을 받아도
//     종전(부팅 순간 한 번에 판 길)과 같은 바이트다. 끝나면 얼림을 풀고 `denScan` · 훅 · 저장 · 실체를 **부팅 날 그대로** 잇는다.
//   ⚠그 사이 도적은 없다 — 새 세계는 원래 단 0 · 소굴이 아직 안 섰으니(표본이 끝나야 `denScan`) 재결성도 없고 econ 쪽 위험(`banditRouteRisk`)도 종전과 같이 0 이다.
//     ★[T984 정정] 종전 글자 "결성은 `BDT_MIN_DAY` 뒤(기본 365일)"는 틀렸다 — `BDT_MIN_DAY` 는 마을의 해체 · 절망 이탈 문만 닫는다. 소굴 단은 소굴이 선 뒤
//       `BDT_DEN_CD0~1`(30~60일) 카운트다운으로 서고 첫해부터 길목을 턴다(T951 · T984 실측). 빠른 시계 자는 이 조각을 `=0` 으로 끄므로 소굴은 부팅 날 선다.
//   ★★[T655 2026-10-05 · PM 결정(위임)] **켬이 기본**이다 — 손잡이 없음 = 켬 · `T640_BOOT_SLICE=0` = 종전(부팅 안에서 한 번에).
//     빠른 시계 자(`t577-server-run` · 하루 250ms)는 자 안에서 `=0` 을 박는다(표본이 도는 동안 수백 날이 지나 도적 데일리를 건너뛴다 — T640 회부 ①).
const T986_BANDIT_DAY = typeof process !== 'undefined' && !!process.env && process.env.T986_BANDIT_DAY !== '0';   // ★[T986] `dayTick` 머리 주석 · ★[T990 10-28] 켬 기본(PM — 판 자 벽시계 = 가상 시계 · T969 와 같이) · 되돌림 `=0`
const T640_BOOT_SLICE = typeof process !== 'undefined' && !!process.env && process.env.T640_BOOT_SLICE !== '0';
function _bootSliceBegin(host) {
  host.routeBootFreeze(true);
  S._boot = { day0: host.world.day, sig: _routeSig(host), i: 0, j: 1, pts: [], pairs: 0, slices: 0, busy: 0, workMs: 0, t0: Date.now() };
  console.log(`[${S.zoneId}] 🏴 [도적] 부팅 표본을 조각으로 판다(T640) — 마을 ${host.villages.length}곳 · 얼린 길(부팅 순간 코스 지도) · 조각 예산 ${host.sliceMs}ms`);
  return false;
}
function _bootSliceStep() {
  const B = S._boot, host = S.host, V = host.villages, mat = host.world._distMatrix;
  if (B.sig !== _routeSig(host)) { B.i = 0; B.j = 1; B.pts = []; B.pairs = 0; B.sig = _routeSig(host); }   // 마을 구성이 바뀌면 처음부터(종전 서명과 같은 뜻)
  const t0 = Date.now(), budget = host.sliceMs > 0 ? TB.slice(host.sliceMs) : 0;   // ★[T687] 켬 = 이 틱 남은 몫(≥1 — 0 은 무제한이라)
  B.slices++;
  while (B.i < V.length) {
    if (B.j >= V.length) { B.i++; B.j = B.i + 1; continue; }
    const i = B.i, j = B.j;
    if (!(mat && mat[i] && !isFinite(mat[i][j]))) {   // 도달불능쌍은 종전대로 건너뛴다
      const r = host.routeSampleStep(V[i], V[j], budget > 0 ? Math.max(1, budget - (Date.now() - t0)) : 0);
      if (r.busy) { B.busy++; break; }                 // 캐러밴이 다른 쌍을 파는 중 — 그쪽이 끝나면 이어 간다
      if (!r.done) break;                              // 이 쌍을 파는 중 — 다음 틱에 이어 간다
      if (r.pts) for (let k = 0; k < r.pts.length; k++) B.pts.push({ x: r.pts[k].x / SZ, y: r.pts[k].y / SZ });
      B.pairs++;
    }
    B.j++;
    if (budget > 0 && Date.now() - t0 >= budget) break;
  }
  B.workMs += Date.now() - t0;
  if (B.i < V.length) return;
  // 표본 끝 — 종전 `routePts` 가 만드는 그 꼴로 두고 얼림을 푼다. 거리장 · 소굴 훑기는 ★[T655] 다음 틱부터 같은 예산으로 이어 간다(`_bootTailStep`).
  S._routes = { sig: B.sig, pts: B.pts };
  S.routeField = null;
  host.routeBootFreeze(false);
  B.sampleWall = Date.now() - B.t0;
  B.phase = 'field'; B.F = _fieldBegin(S._routes); B.tailSlices = 0; B.tailMs = 0; B.tailMax = 0;
}
// ★★[T655 2026-10-05 · T640 회부 ②] 표본 뒤의 일 — 거리장 → 소굴 격자 훑기 → 배치 · 훅 · 저장 · 실체를 **틱마다 같은 예산으로** 이어 간다.
//   종전(T640)은 이 셋을 한 틱에 했다(한반도 160~188ms). 같은 함수(`_fieldStep` · `_denStep` — 동기 판도 이것)를 놓았다 이어 가니 같은 바이트.
function _bootTailStep() {
  const B = S._boot, host = S.host;
  const t0 = Date.now(), budget = host.sliceMs > 0 ? TB.slice(host.sliceMs) : 0, deadline = budget > 0 ? t0 + budget : Infinity;
  B.tailSlices++;
  let done = false;
  if (B.phase === 'field' && _fieldStep(B.F, deadline)) { _fieldEnd(B.F); B.F = null; B.phase = 'scan'; B.D = _denBegin(B.day0); }
  if (B.phase === 'scan' && Date.now() < deadline) {
    if (!B.D || _denStep(B.D, deadline)) { if (B.D) _denEnd(B.D); B.D = null; B.phase = 'bind'; }
  }
  if (B.phase === 'bind' && Date.now() < deadline) done = true;
  const d = Date.now() - t0; B.tailMs += d; if (d > B.tailMax) B.tailMax = d;
  if (!done) return;
  S._boot = null;
  const wall = Date.now() - B.t0, dayMs = host.dayMs || 0;
  console.log(`[${S.zoneId}] 🏴 [도적] 부팅 표본 끝(T640) — 쌍 ${B.pairs} · 조각 ${B.slices}(양보 ${B.busy}) · 일 ${B.workMs}ms · 표본 벽시계 ${(B.sampleWall / 1000).toFixed(1)}s`
    + ` · 꼬리(거리장·소굴) 조각 ${B.tailSlices} · 일 ${B.tailMs}ms · 조각 최대 ${B.tailMax}ms · 벽시계 ${(wall / 1000).toFixed(1)}s${dayMs ? ` = 게임 ${(wall / dayMs * 1440).toFixed(0)}분` : ''} · day ${B.day0} → ${host.world.day}`);
  S.bootSlice = { pairs: B.pairs, slices: B.slices, busy: B.busy, workMs: B.workMs, sampleWallMs: B.sampleWall, tailSlices: B.tailSlices, tailMs: B.tailMs, tailMax: B.tailMax,
    wallMs: wall, gameMin: dayMs ? +(wall / dayMs * 1440).toFixed(1) : null, day0: B.day0, day1: host.world.day };
  _bindRest(host, B.day0);
}
function init() {
  if (!ENABLED) { console.log(`[${process.env.ZONE_ID || 'zone'}] 🏴 bandits: ENABLE_BANDITS=0 — 비활성(no-op)`); return; }
  try { bindHost(); } catch (e) { console.error(`[bandits] init 실패 (존 부팅은 계속):`, e.message, e.stack); }
}
function onGameTick() {
  if (!ENABLED) return;
  if (S._boot && TB.out(S.host && S.host.sliceMs, 'bandit')) return;   // ★[T687] 이 틱 몫이 없다 — 다음 틱
  if (S._boot) { try { if (S._boot.phase) _bootTailStep(); else _bootSliceStep(); } catch (e) { console.error(`[${S.zoneId}] 🏴 [도적] 부팅 표본 조각 실패(다음 틱 재시도):`, e.message); } return; }   // ★[T640]
  if (!S.ready) { // villages가 늦게 준비되는 경우 — 가벼운 재시도(10초에 1회 수준, 평시 O(1))
    S._bindTried = (S._bindTried || 0) + 1;
    if (S._bindTried === 1 || S._bindTried % 300 === 0) { try { bindHost(); } catch (_) { } }
    if (!S.ready) return;
  }
  if (T986_BANDIT_DAY) return;   // ★[T986] 켬 — 하루는 하루 마감의 정한 자리(`dayTick` · villages 날을 올린 econ 머리 바로 뒤)에서 돈다(아래)
  _dayRun(S.host.world.day);
}
// ★★[T986 2026-10-28 · T969 회부 2] 손잡이 `T986_BANDIT_DAY`(끔 기본 · `'1'` 켬 · 끔 = 종전 글자 — 위 줄이 안 닿고 하루 몸통은 같은 함수).
//   ★[T990 2026-10-28] 켬 기본으로 뒤집음(PM · T986 회부 1 — T974 의 T969 켬 기본과 같은 판) · 되돌림 `T986_BANDIT_DAY=0`(= 종전 글자 · zone deps `dayBandits` 줄도 같은 글자).
//   벽시계 판자에서 도적 하루는 존 틱(`onGameTick` — `world.day` 가 바뀐 첫 틱)이 불렀다. 그런데 하루 마감은 현지 자정 창(T731)이라
//   머리(날 +1) 뒤 마을마다 제 조각을 돌고, 조각은 틱 몫(`TICK_SLICE_MS` · T687)으로 끊긴다 ⇒ 도적 하루가 **마을 결산 몇 곳 뒤에** 끼어드는지가
//   벽시계(밀림 · 부하)에 달렸다. 가상 시계는 몫이 안 닳아 늘 같은 자리 — 그래서 두 시계 판의 절망 이탈 · 해체 · 약탈이 다른 날에 났다
//   (800날 판 자 · 시드 7 임업6 이탈 벽 D516 ↔ 가 D518 · 시드 1020 어촌9 D527 ↔ D523 · 보고 T986 §2).
//   ⇒ 켜면 같은 몸통(`_dayRun`)을 **econ 날 자리**에서 부른다 — villages 하루 마감의 조각 하나(`deps.dayBandits`):
//     현지 자정 창이면 날을 올린 econ 머리(`econ:head`) **바로 뒤 · 마을 조각 앞** · 종전 마감이면 econ 1일 틱 조각 바로 뒤.
//     이 줄 머리 주석("villages econ 틱이 world.day를 민 직후")의 그 자리를 조각 차례로 박은 것이다(가상 시계 종전 판은 머리 틱에 든 마을 몇 곳 뒤였다).
//     그날(`world.day`)에 한 번 · 새 수 0.
function t1851After(mode) {   // ★[T1851] villages 조각 길만 부른다 — 'defer' = 오늘 도적 하루의 걸음 몫을 미룬다 · 'run' = `econ:caravan` 뒤에 그 몫을 돈다(오늘 것이 있으면 한 번)
  if (!T1851_BANDIT_AFTER || !ENABLED) return;
  if (mode === 'defer') { S._t1851Defer = true; return; }
  if (mode === 'run') { S._t1851Defer = false; if (S._t1851Due != null) { const d = S._t1851Due; S._t1851Due = null; _t1104Day(d); } }
}
function dayTick() {
  if (!ENABLED || !T986_BANDIT_DAY || S._boot || !S.ready) return;   // 부팅 표본 · 결합 전이면 그날은 건너뛴다(틱 쪽이 결합을 잇는다)
  _dayRun(S.host.world.day);
}
function _dayRun(day) {
  if (day === S.lastDay) return; // 게임일 경계에서만(villages econ 틱이 world.day를 민 직후)
  S.lastDay = day;
  try {
    const t0 = Date.now();
    daily(day);
    save(day);
    broadcastCampsIfChanged();
    syncBodies();   // ★[2파] 소굴 배회 NPC 재동기(단 결성·해산·증감 반영 — 비영속·연출 전용)
    if (S.GANGS.length || S.stats.denClear) {
      const _arm = _t521On() ? ` · 무장 ${S.GANGS.reduce((a, g) => a + armsHeld(g), 0).toFixed(1)}/${S.stats.members}(무기 짐 ${S.GANGS.reduce((a, g) => a + ((g.arms && g.arms.weapon) || 0), 0).toFixed(1)} · 실물 약탈 ${(S.stats.armsLoot || 0).toFixed(1)})` : '';   // ★[T521] 무장률 곡선
      console.log(`[${S.zoneId}] 🏴 도적 day ${day}: 단 ${S.stats.gangs}(총원 ${S.stats.members}) · 소굴 ${S.stats.denOcc}/${S.stats.dens} 점유 · 약탈 누계 ${S.stats.loot} · 길목쌍 ${S.pairs.size}${_arm} · ${Date.now() - t0}ms`);
    }
  } catch (e) {
    console.error(`[${S.zoneId}] 🏴 도적 데일리 실패(다음 경계 재시도):`, e.message);
  }
}

module.exports = { t1978: () => ({ on: T1978_PAIR_RISK, pairs: [...(S.t1978 || [])].map(([k, e]) => [k, +e.r.toFixed(4), e.n, e.d]) }), _t1978Probe: { hit: (k, day) => _t1978Hit(k, day), decay: () => _t1978Decay(), map: () => S.t1978 || new Map(), pairs: () => S.pairs }, t1851After, T1851_BANDIT_AFTER, _t1551Probe: { pairSync: () => pairSync(), choke: (g, a, b) => _t1104Choke(g, a, b), pend: () => S.pairPend, sig: () => S.pairSig }, T1551_PAIR_SLICE, t1551Pairs: () => ({ pairs: S.pairs ? [...S.pairs].map(([k, gs]) => [k, gs.map((g) => g.id)]) : [], pend: S.pairPend ? [...S.pairPend.keys()] : [] }), t1551Stat: () => Object.assign({ on: T1551_PAIR_SLICE, pendNow: S.pairPend ? S.pairPend.size : 0 }, _t1551B), t1544Checkpoint, t1544NeedsCheckpoint, t1544Stage, t1544Finish, t1544Ready: () => S.ready && !_warSnapPending, t1544Rows, t1544Save, T1544_BANDIT_SAVE, t1187OpenDay: (vil) => _bdtOpenDay(vil), init, onGameTick, dayTick, t986: () => ({ on: T986_BANDIT_DAY, lastDay: S.lastDay }), clientCamps, stats: () => S.stats, incomingFood, t766On: () => T766_INCOMING, t1143On: () => T1143_NO_DISSOLVE, armsHeld, ARMS_RES, lotsBoot, gangs: () => S.GANGS,
  t765: () => ({ on: T577_WALK, road: S.WALK.length, rows: (S.t765Rows || []).map((r) => Object.assign({}, r)) }),   // ★[T765] 길 위 장부 증인(관측 자 `t765-obs` · 하네스)
  walkToVillage,   // ★[T1080 · T1108] 걷기 문 하나(해체 남은 사람 · T1079 해산 몸 · T1075 불행 이탈)
  t1080: () => ({ on: _t1080On(), road: S.WALK.length, dead: S.stats.t1080Dead || 0, reroute: S.stats.t1080Reroute || 0, roadDays: S.stats.t1080RoadDays || 0,
    host: S.host && S.host.t1080Stat ? S.host.t1080Stat() : null }),   // ★[T1080] 셈(관측 자)
  // ★[T1039] 도적 전환 몸 증인(관찰기 `t1039-observe` · 하네스 `test-bandit-body`) — 갈래 · 길 위 단 · 단마다 몸
  t1039: () => ({ arm: T1039_WALK ? 'walk' : T1039_SPAWN ? 'spawn' : 'old', road: S.ROAD.map((r) => ({ id: r.g.id, n: r.g.n, home: r.g.home, camp: r.g.camp, d0: r.d0, len: r.len, ppd: r.ppd, pids: (r.pids || []).slice(),
    eta: r.ppd > 0 ? r.d0 + Math.ceil(Math.max(0, r.len - 0.5) / r.ppd) : null })), bodies: S.bodies ? [...S.bodies].map(([id, pids]) => [id, pids.slice()]) : [] }),
  // ★[T1078] 단원 = 몸 — 존 죽음 문 · 증인 · 하네스 문(운영 함수 그대로 · 사본 0)
  t1078Died, t1078On: () => T1078_ALL,
  t1079, t1079On: () => T1079_CAMP,   // ★[T1079] 은거지 시설 · 짐 더미 증인(읽기만)
  t1104, t1104On: () => T1104_WALK,   // ★[T1104] 약탈 · 토벌 걸음 증인(읽기만)
  t1431,   // ★[T1431] 도적과 캐러밴은 몸으로 싸운다 — 증인(읽기만)
  t1459,   // ★[T1459] 버린 짐은 땅에 — 증인(읽기만)
  t1404,   // ★[T1404] 도적은 길목에서 산다 — 증인(관찰기 `t1404hook` · 하네스 `test-t1404-bandit-live` — 읽기만)
  _t1404Probe: { hide: (x, y) => _t1404Hide(x, y), spot: (x, y) => _t1404Spot(x, y), camp: (vil) => _t1404Camp(vil), dens: (D) => _t1404Dens(D), plan: (g, m, land) => _t1404Plan(g, m, land), cap: (g, land) => _t1404Cap(g, land),
    land: (g) => _t1404Land(g), forage: (day) => _t1404Forage(day), leave: (g, day) => _t1404Leave(g, day), split: (g, k, day) => _t1404Split(g, k, day), traffic: (day, byE) => _t1404Traffic(day, byE), best: (g) => _t1404Best(g),
    go: (g, day) => _t1404Go(g, day), lurkDay: (g, day) => _t1404LurkDay(g, day), meet: (c, day) => _t1104Meet(c, day), t1104Day: (day) => _t1104Day(day), denBegin: (day) => _denBegin(day), denStep: (D) => _denStep(D, Infinity), denEnd: (D) => _denEnd(D),
    ECON: T1404_ECON, get ON() { return { route: T1404_DEN_ROUTE, forage: T1404_GANG_FORAGE, size: T1404_GANG_SIZE, lurk: T1404_RAID_LURK }; } },   // 하네스 문(운영 함수 그대로 · 사본 0)
  _t1079Probe: { install: () => installHooks() },
  _t1544Probe: { reboot: (row) => { for (const k of ['pairs', 't1079P', 't1104T', 't1404ByE', 't1459', 'bodies']) S[k] = k === 'pairs' || k === 'bodies' ? new Map() : null; S.pairSig = ''; if (S.pairPend) S.pairPend = null; S._bodyN = 0; restore(row); return _bindRest(S.host, S.host.world.day); }, ON: T1544_BANDIT_SAVE },   // ★[T1544] 하네스 문 — 다시 뜸(새 프로세스처럼 비영속 칸을 비우고 운영 `restore` → `_bindRest` 그대로 · 존 프로세스 없이)
  _t1459Probe: { watch: () => _t1459Watch(), state: () => _t1459(), on: { ground: T1459_LOOT_GROUND, live: T1459_LIVE } },   // ★[T1459] 하네스 문 — 땅 꾸러미 살핌(운영 `_t1459Watch` 그대로) · 더미 상태(읽기)   // ★[T1079] 하네스 문 — econ 훅 설치(운영 `installHooks` 그대로 · 부팅 없이)
  t1078: () => ({ on: T1078_ALL, stat: S.stats.t1078 ? JSON.parse(JSON.stringify(S.stats.t1078)) : null,
    gangs: S.GANGS.map((g) => ({ id: g.id, n: g.n, food: g.food, bodies: ((S.bodies && S.bodies.get(g.id)) || []).filter((pid) => S.host && S.host.players.has(pid)).length, walkers: S.host && S.host.t1078Walkers ? S.host.t1078Walkers().filter((w) => w.gid === g.id).length : 0 })) }),
  t1533,   // ★[T1533] 빼앗은 도구 · 떠돌이 석기 · 길목 ↔ 사냥 — 증인(읽기만)
  _t1533Probe: { lots: (g, items) => _t1533Lots(g, items), load: (g, bodies, src) => _t1533Load(g, bodies, src), use: (g, r, land) => _t1533Use(g, r, land), lam: (g) => _t1533Lam(g), land: (g, L) => _t1533Land(g, L), per: () => _t1533Per(),
    wander: (g, sz, day) => _t1533Wander(g, sz, day), work: (g, P, m) => _t1533Work(g, P, m), q: (g, n, T) => _t1533Q(g, n, T), split: (day) => _t1533Split(day), assign: (g) => _t1533Assign(g), picked: (g, P, src, day) => _t1533Picked(g, P, src, day),
    loadPile: (g, P, bodies, day) => _t1459Load(g, P, bodies, day), here: (g) => _t1460Here(g), forage: (g, n, land, st, G) => _t1460Forage(g, n, land, st, G),
    wear: () => _t1533Wear(), st: () => _t1533St(), get ON() { return T1533_LOOT_TOOLS; }, get PARTS() { return [...T1533_PARTS].sort(); } },   // ★[T1556] 갈래 증인   // ★[T1533] 하네스 · 관찰기 문(운영 함수 그대로 · 사본 0)
  _t1469Probe: { move: (g, day) => _t1469Move(g, day), where: (g, each) => _t1404Where(g, each), feeds: (g, c) => _t1469Feeds(g, c), stat: () => (S.stats.t1469 ? Object.assign({}, S.stats.t1469) : null), get ON() { return T1469_DEN_MOVE; } },   // ★[T1469] 하네스 · 관찰기 문(운영 함수 그대로)
  _t1460Probe: { claim: (g) => _t1460Claim(g), read: (g) => _t1460Read(g, _t1460Claim(g)), land: (g) => _t1460Land(g), here: (g) => _t1460Here(g), forage: (g, n, land) => _t1460Forage(g, n, land, _t1404St(), _gl()),
    stat: () => (S.stats.t1460 ? Object.assign({}, S.stats.t1460) : null), get ON() { return T1460_DEN_LAND; } },   // ★[T1460] 하네스 · 관찰기 문(운영 함수 그대로 · 사본 0 · `read` = 켬 · 끔 무관 실물 땅 — 캐시 안 씀)
  _t1078Probe: { dens: () => S.DENS, gather: (day) => _t1078Gather(day), trim: (g, why) => _t1078Trim(g, why), stats: () => S.stats },   // 하네스 문(운영 함수 그대로)
  // ★[T1391] 불행한 사람 → 도적 증인(관찰기 `t1391-hook` · 하네스 `test-t1391-unhappy-bandit` — 읽기만) · 하네스 문(운영 함수 그대로 · 사본 0)
  t1391: () => ({ ub: T1391_UB, rich: T1391_DEN_RICH, st: S.stats.t1391 ? Object.assign({}, S.stats.t1391) : null,
    wait: S.ROAD.filter((r) => r.t1391).map((r) => ({ gid: r.g.id, n: r.g.n, home: r.g.home, camp: r.g.camp, d0: r.d0, food: r.g.food, pids: (r.pids || []).slice(), ppd: r.ppd, mem: (r.mem || []).map((q) => ({ d0: q.d0, len: q.len })), form: _t1391Form(r) })), log: S.t1391Log || [], logN: S.t1391LogN || 0 }),
  _t1391Probe: { bandit: (vil, npc, day, arm) => _t1391Bandit(vil, npc, day, arm), wait: (day) => _t1391Wait(day), camp: (vil, day) => _t1391Camp(vil, day), loot: (world, v) => _t1391Loot(world, v),
    leave: (econV, npc, day) => _t1075Leave(econV, npc, day), arrive: (day) => _t1039Arrive(day), form: (vil, size, day, why) => formGang(vil, size, day, why), get UB() { return T1391_UB; }, get RICH() { return T1391_DEN_RICH; } },
  _t1039Probe: { daily: (day) => daily(day), syncBodies: (boot) => syncBodies(boot), arrive: (day) => _t1039Arrive(day), road: () => S.ROAD, gangs: () => S.GANGS, pairs: () => S.pairs,
    reset: () => { S.GANGS = []; S.ROAD = []; S.DENS = []; S.bodies = new Map(); S.pairs = new Map(); if (T1978_PAIR_RISK) S.t1978 = new Map(); S.pairSig = ''; if (S.pairPend) S.pairPend = null; S._fixtured = false; S._routes = null; S.routeField = null; S.routeFieldSig = ''; S.seq = 1; } },   // 하네스 문 — 운영 함수 그대로(사본 0)
  // ★[T765] 하네스 문 — 운영 함수 그대로(사본 0): 호스트 · 저장소를 꽂고 해체 걷기 · 닿기 · 저장 · 복원을 부른다
  _t765Probe: { setHost: (h, db) => { const k = { host: S.host, db: S.db }; S.host = h; if (db !== undefined) S.db = db; return k; }, walk: (vil, day) => _t577Walk(vil, day), arrive: (day) => _t765Arrive(day), home: (pid, npc, cell) => _t1079Home(pid, npc, cell), leave: (econV, npc, day) => _t1075Leave(econV, npc, day),   // ★[T1109] 불행 이탈 한 사람 — 걷기 문 그대로(하네스 `test-cand-walk` ⑨)
    t1079St: () => _t1079St(),   // ★[T1108] 해산 몸 걷기 문 그대로(하네스 `test-t1080-road-life` ⑧)
   
    ledger: () => S.WALK, reset: () => { S.WALK = []; S.t765Rows = []; }, save: (day) => save(day), restore: (row) => restore(row), get ON() { return T577_WALK; },
    syncBodies: () => syncBodies(), bodies: () => S.bodies },   // ★[T841] 도적 몸 실체화 문 그대로(하네스 `test-body-seed-other` — 운영 함수 · 사본 0)
  bootSlice: () => (S._boot ? { running: true, pairs: S._boot.pairs, slices: S._boot.slices, i: S._boot.i } : (S.bootSlice || null)) };   // ★[T521] 손 규칙 하나(villages 소굴 어댑터가 같은 함수를 읽는다)
