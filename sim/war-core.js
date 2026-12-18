// ═══════════════════════════════════════════════════════════════════════════
// war-core.js — 전쟁실험실.html 의 NPC 마을 전쟁 "경제 층"만 순수 추출(P1).
//   ★[P1 범위] 경제 층만: 명분(casus·J)·원한 EMA·트라우마·개인편성(conscript)·동원(warMobilize)·
//     headless 전투 판정(battle-core createBattle)·결과 되먹임(약탈·조공·warKill·노획·품질 가중평균)·
//     ★[T295] 동원의 대가(징발 결속)·군량 적재/환급 · ★[T329] 봉쇄 훅 제거(마을은 위협 T 로 겪는다) · 원한 교역제재(_grudgeBlock).
//   ★[P1 제외] 전투 실체·개별 병사·행군·맵 좌표·broadcast·렌더·포로 이송 — 전부 P2~P4(호스트).
//   ★[2파 재동기 2026-07-12] 공성 결단·siege 상태머신은 이제 이 모듈이 소유(§15 작전층 — 랩 블록B 7890~8140의
//     일 단위 어댑터): march→camp→{assault|siege|withdraw}, 자동 개전 폐지(eta=도착·결단), 공성팩, 방어 3택+sortie,
//     무혈 항복(절박 완화·공납 음수 하한 — 랩 최신), 무저항 함락(walkover — 유령 유닛 0). ★[T329] 옛 _siegeBlock 설치가
//     'march 창'(P1 단순화)에서 'siege 상태'로 이동. ★[T329] 봉인 손잡이(WAR_OPS)는 제거. 실체 개전은
//     opts.onEngage(w,day,why) 훅으로 호스트(villages.js P3)에 위임 — true 반환(phase='battle') 시 되먹임은 실체 경로.
//   ★ battle-core.js 무수정 재사용(createBattle 인스턴스 경로 = 결정론 rng 주입). economy-sim 무수정
//     (무기 숙련 _ws*는 econ.npcs 에 lazy 부착 — 엔진이 안 건드리는 키, serializeEcon 자동 포섭).
//   ★ 결정론: Math.random 미사용. 호출측이 주입한 rng(makeRng)만 사용. VILS/ECON_WORLD 전역 대신
//     createWar({villages, world, ...}) 클로저 주입. 전쟁 상태는 전부 econ(plain object)에 두어
//     serializeEcon 이 자동 영속(Map 금지 — JSON.stringify(Map)={} 로 소실).
//   Node(module.exports) / 브라우저(window.WarCore) dual export (battle-core 패턴).
// ═══════════════════════════════════════════════════════════════════════════
;(function (root) {
'use strict';
// ★[T1203 2026-11-07 · T862 ② 캐논 × T1094] 원정 짐 무기 거울(`_warArmsOut`)을 지우는 문 — 마을 econ 객체에 날 `delete` 를 하면 V8 사전 모드로 내려간다.
//   T1094(11-03)가 무기 반출을 켬 기본으로 바꾼 뒤 전쟁마다 이 `delete` 가 돌아 `test-econ-fast` ③ 켬 판에 사전 모드 마을이 생겼다. villages `_t862Drop` 과 같은 손잡이 ·
//   같은 뜻(켬 = `undefined` — 읽는 자리가 `> 0` · `!= null` 이라 지운 칸과 같은 답 · 저장 `JSON.stringify` 도 안 싣는다 · 끔 `T862_ECON_FAST=0` = 종전 `delete`).
const _T862_FAST = !(typeof process !== 'undefined' && process.env && process.env.T862_ECON_FAST === '0');
function _t862DropArms(e) { if (_T862_FAST) e._warArmsOut = undefined; else delete e._warArmsOut; }

// ── battle-core 의존(headless 판정) ──
var BattleCore = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./battle-core.js')
  : root.BattleCore;
// ── 평형 회귀 한 곳(T1076 원정 사기 · T1075 마을 행복이 같이 쓴다 — 사본 0) ──
var Equilibrium = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./equilibrium.js')
  : root.Equilibrium;
// ★[T1100] 원정 사기 식은 sim/army-morale.js 한 곳(전투실험실도 같은 파일을 인라인해 부른다 · 사본 0)
var ArmyMorale = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./army-morale.js')
  : root.ArmyMorale;
// ★★[T1076 2026-11-02 · ★재민 11-02 문 2-b] **원정 사기 = 평형 회귀** — 손잡이 `T1076_ARMY_MORALE`.
//   ★★[T1168 2026-11-05 · 카드 감 K2] **켬 기본** — `!== '0'` · 되돌림 `T1076_ARMY_MORALE=0`(= 아래 칸이 안 선다 · T1168 전 바이트).
//   원정 하나에 사기 칸 `w._mrl`(0~1 · 선포 때 1). 하루마다(호스트가 몸이 제 짐에서 먹는 자리 `_warRationEat` 에서 부른다):
//     평형 = min(짐 비율 r, 1 − 빚 깊이 ÷ 14) — r = 먹고 남은 짐 ÷ 오늘 몫(0~1 · 호스트의 그 칸 그대로) · 빚 = 몸마다 못 먹은 몫(하루치 단위)의 평균.
//     사기는 그 평형 쪽으로 반감기 14날로 다가간다(`Equilibrium.step`). 14 = ★재민 11-02 굶주림 시계(T1074 "14일") — 빚이 그 날을 다 채우면 평형 0.
//   사건 계단: 원정 몸이 죽으면(교전 정산의 공격 사상 · 굶어 죽음) 그 몫(죽은 수 ÷ 원정 병력)에 battle-core 제 사상 계수 `M_KABS`(교전 사기 식의 그 항)를 곱해 뺀다.
//   사기의 손: ① 주둔 결단 — 사기가 battle-core 궤주 문턱 `M_BREAK` 밑이면 철수(원정이 무너진다) ② 교전 — 호스트가 편 칸 `armyMrl` 에 실어
//     battle-core 사기 목표에 곱한다(낮은 사기 = 낮은 목표 = 먼저 흔들린다 · 칸이 없으면 무변 — 랩 · 헤드리스는 종전 그대로).
//   새 수 0 — 14(재민) · M_KABS · M_BREAK(battle-core) 뿐. 빚의 갚기 · 죽음 규칙(T1074)은 그 카드 몫이다(여기선 쌓기만 — 회부).
function _t1076On() { return typeof process !== 'undefined' && !!process.env && process.env.T1076_ARMY_MORALE !== '0'; }
const T1076_DEBT_DAYS = ArmyMorale.DEBT_DAYS;   // ★재민 11-02(T1074 카드 "14일") — 빚 깊이의 자 · 사기 반감기(★[T1100] 정본 = sim/army-morale.js)

// ═══════════ 결정론 RNG (lab _muRng/_warCapRng 와 동형 xorshift32) ═══════════
function makeRng(seed) { let s = (seed >>> 0) || 1; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hash2(a, b) { let h = (Math.imul((a >>> 0), 374761393) + Math.imul((b >>> 0), 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h ^ (h >>> 16)) >>> 0; }

// ═══════════ 달력(lab L_YEAR/lMonth 복사 — 농번기 억제 게이트용) ═══════════
const L_YEAR = 365, L_MOSTART = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
// ★★[T570 재민 10-02] 켬 = 달력 정본(`server/calendar.js` — 게임일 0 = 1년 3월 1일)의 **진짜 달**(0 기점: 0 = 1월).
//   옛 줄은 랩 달력 사본이라 게임일 0 을 **1월 1일**로 읽었다 ⇒ 농번기 억제(5~9월)가 게임 달력보다 두 달 늦게 걸렸다(3월 = 옛 lMonth 0).
//   끔(`T570_CALENDAR=0`)은 옛 줄 글자 그대로.
const _CalW = (typeof require === 'function') ? (() => { try { return require('../server/calendar'); } catch (e) { return null; } })() : null;
function lMonth(d) { if (_CalW && _CalW.ON) return _CalW.dateOf(d).month - 1; const y = ((d % L_YEAR) + L_YEAR) % L_YEAR; for (let m = 11; m >= 0; m--) if (y >= L_MOSTART[m]) return m; return 0; }

// ═══════════ WAR_* 상수 (전쟁실험실.html 5961~6034 verbatim) ═══════════
// WAR_MINDAY 는 테스트 전용 오버라이드(BANDIT_MINDAY 관례 — 운영 무설정=365 그대로)
const WAR_MIN_DAY = (typeof process !== 'undefined' && process.env && parseInt(process.env.WAR_MINDAY || '', 10)) || 365;
const WAR_GRUDGE_UP = 0.30, WAR_GRUDGE_CAS = 0.05, WAR_GRUDGE_DK = 0.995, WAR_FEUD_TH = 0.28;
const WAR_FAT_CAS = 0.06, WAR_FAT_DK = 0.992, WAR_FAT_GATE = 0.55, WAR_CD = 60;
const WAR_CAS_W = 0.12, WAR_UTIL_TH = 1.5, WAR_TRAUMA_UP = 0.5, WAR_TRAUMA_DK = 0.99;
const WAR_AUX_MULT = 0.25;
const WAR_MARCH = 1440;                 // 셀/맵일(창방패 기준 — lab: L_WALK 2 × L_MINDAY 1440 × MARCH_SUSTAIN 0.5)
const WAR_FOOD_CRISIS = 18, WAR_FOOD_RICH = 45, WAR_RANGE = 520, WAR_LEVY = 0.35, WAR_RAID_MIN = 2, WAR_RATION = 1.0;
const WAR_CAS_BASE = 0.18, WAR_LOOT = 0.3, WAR_LOOT_PREST = 0.5, WAR_TRIB_YRS = 3, WAR_TRIB_RATE = 0.08, WAR_TRIB_INT = 90, WAR_PAL_WOOD = 40, WAR_PAL_MAX = 0.35;
// 전쟁 정의 J
const WAR_J_CASUS = { feud: 1.0, territory: 0.7, trade: 0.6, prestige: 0.4 };
const WAR_J_LOOT0 = 0.12, WAR_J_LOOT1 = 0.28;
const WAR_J_PREST0 = 0.3, WAR_J_PREST1 = 0.7;
const WAR_J_BURN = 3.5;   // ★[감사 2026-07-14] 방화 = 랩 관찰층 전용(walkover builtFloors--) — 서버는 집이 econ 비결합이라 미배선(엔티티 부채 §6.1). export만 존재·서버 미참조(死상수 — 삭제 대신 랩 계약 보존).
const WAR_J_FAT = 0.3;
const WAR_REP_TH = 0.5, WAR_REP_K = 0.35;
const WAR_GRUDGE_BLOCK_TH = 0.45;
// 무기 드랍·궤주 투기
const WAR_SALV_DEAD = 0.7, WAR_SALV_DESERT = 0.5;
const WAR_DESERT_P0 = 0.25, WAR_DESERT_PM = 0.5;
// 편성 → battle-core spec
const _warWEAP_Q_STONE = 0.5, _warSWORD_FRAC_INIT = 0.5;
const _warBRONZE_TIN_MIN_ABS = 13, _warBRONZE_TIN_MIN_PC = 0.95;
const WAR_BRONZE_WEAPQ_TH = 0.30, WAR_BRONZE_WEAPQ_CAP = 0.55;
const LEVY_SPEAR_FRAC = 0.55, LEVY_PIKE_FRAC = 0.15;
const WAR_MAX_ARMY = 60, WAR_ENGAGE_MAX = 44, WAR_DEF_ENGAGE_RATIO = 1.6, WAR_DEF_ENGAGE_MIN = 1.15;
const WAR_BATTLE_DT = 0.05, WAR_BATTLE_MAXTICK = 4000;
// NPC 동원 알고리즘
const WAR_CASUS_MOB = { feud: 1.1, prestige: 1.1, trade: 1.3, territory: 1.3, existential: 1.6 };
const WAR_HOME_KEEP_FRAC = 0.25, WAR_HOME_KEEP_WAR = 0.5, WAR_SUPPLY_DIST_K = 0.06, WAR_MOB_ODDS_MIN = 0.42;
// ═══════════ ★[3파 포로 §18] 상수 (전쟁실험실.html 6213~6218 verbatim) — "포로는 잡히는 게 아니라 끌려간다" ═══════════
//   결판(전투·전장 장악) 시 패자 사상 판정자의 35%는 사망 대신 기절→포로. 상한 = round(J×후보)(불의전은 포로 권리도 작음)
//   && 승자 병력×0.5(호송 능력). 초과분 방면(귀향). 항복 협상·무저항 함락 = 사상 0 → 후보 0(자연 무포로).
//   엔티티 연속: npc '객체'를 패자 econ.npcs에서 splice→승자 econ.npcs로 push(createNPC 금지 — age·skills 보존).
//   노동은 econ v1 훅(captive ×0.6·전사/사냥꾼 금지 — 기도달·미설치=무해)이 즉시 반응. WAR_CAPTIVES=0 게이트.
const WAR_CAP_FRAC = 0.35;       // 패자 사상 판정자 중 기절(포로 후보) 비율
const WAR_CAP_ESCORT = 0.5;      // 호송 상한 = 승자 생존 병력 × 이 값
const WAR_CAP_ASSIM = 1080;      // 동화(3년) — since+1080일 경과 시 captive 해제(정식 주민)
const WAR_CAP_ESC0 = 0.002, WAR_CAP_ESC1 = 0.004, WAR_CAP_ESC_D = 500;   // 일일 탈출 p = 0.002+0.004×max(0,1−고향거리/500)
const WAR_CAP_RANSOM_INT = 30, WAR_CAP_RANSOM_P = 0.15, WAR_CAP_RANSOM_FOOD = 40, WAR_CAP_RANSOM_FD = 60, WAR_CAP_RANSOM_GR = 0.4; // 몸값: 30일 주기 p0.15·식량 40/명·고향 여유>60일치·원한<0.4
const WAR_CAP_ON = !(typeof process !== 'undefined' && process.env && process.env.WAR_CAPTIVES === '0');
// 개전 EU 기대 포로 가치(명당) — ★[3파] 0→8 활성(랩 최신): 사람=재화(청동기 고증 — 인구가 최대 자원). 과도 시 하향.
const WAR_CAP_EU = WAR_CAP_ON ? 8 : 0;
// ═══════════ ★[2파 작전층 · §15] 상수 (전쟁실험실.html 7907~7919 verbatim — WAR_SIEGE_R 제외: 추상층은 eta=링 도착) ═══════════
//   "전투는 수단, 전쟁은 선택의 연속" — march→camp→{assault|siege|withdraw} 상태기계. ★자동 개전 폐지:
//   eta 도달=도착·결단이지 개전이 아니다. LiveBattle/헤드리스 전투는 오직 ①공격 assault 결단 ②방어 sortie 결단에서만.
//   랩은 프레임 틱(블록B tickWarGroups) 소유 — 서버 추상층은 daily(일 단위) 어댑터(결정론 rng 시드 랩 동형).
const WAR_SIEGE_PACK = 12;         // 동원 시 공성 군량 적재(일분) — 행군분(marchDays×2)과 별도. camp/siege 1일=병력×WAR_RATION 소모
const WAR_PACK_CRIT = 3;           // 군량 잔량 임계(일) — 미만이면 도박 돌격 or 철수 강제
const _T1074_FD = !(typeof process !== 'undefined' && process.env && process.env.T1074_FOOD_DEBT === '0');   // ★[T1074 · ★T1127] 식량 빚 손잡이(econ 과 같은 글자 · 켬 기본 · `=0` 끔)
const WAR_ASSAULT_ODDS = 0.58;     // 결단: 이 승산 이상이면 즉시 돌격(포위 소모전보다 낫다)
const WAR_GAMBLE_ODDS = 0.38;      // 군량 임계 시 도박 돌격 하한(미만=철수)
const WAR_HOLD_GAMBLE = 0.45;      // 소모전 열세(팩≤곳간추정)일 때 돌격 전환 하한(미만=철수)
const WAR_SORTIE_ODDS = 0.60;      // 방어 출격(sortie) 승산 문턱
const WAR_DEF_RESPOND_ODDS = 0.52; // 방어 응전 소집 문턱(전력비 유리)
const WAR_SURR_FOODD = 5;          // 무혈 항복: 방어 곳간 일수 임계
const WAR_SURR_ODDS = 0.25;        // 무혈 항복: 응전 승산 절망 문턱(곳간<2일이면 ×2.2 절박 완화 — 랩 최신 수리)
const WAR_DEF_HYST = 2;            // 방어 태세(응전↔버티기) 전환 최소 간격(일)
// ★★[T329 2026-09-19 · PM] **`WAR_OPS=0` 손잡이는 없앴다.** 작전층이 정본이 된 지 오래고(2파부터),
//   그 폴백(도착 즉시 headless 결판)은 T284 가 걷어낸 "판" 그 자체였다 — 켜는 자리가 남아 있으면
//   실체 전쟁과 다른 세계가 하나 더 존재한다. 되돌림이 필요하면 커밋을 되돌리는 게 맞다.

const _clamp01 = v => v < 0 ? 0 : (v > 1 ? 1 : v);

// ═══════════ 청동 자격(economy _bronzeCapable 판정 재현) ═══════════
// ★[T1385 ㉯ 2026-11-19] 손잡이 `T1385_BRONZE_NOCAP` · `T1385_BRONZE_NOCAP_TINGATE`('1' — economy-sim `T1385` 머리) — 청동 상비 자격을 걷으면 이 사본도 같이 걷는다:
//   편성의 청동 근접검 = 근접검 곳간 × 경제 장부의 청동 몫(`_t1344Q` — 그 손잡이가 켜면 economy-sim 이 날마다 섞는다) · 자격 · 무기 질 ramp 를 안 본다(끔 = 종전 두 줄 그대로).
const _T1385_TIN = !!(typeof process !== 'undefined' && process.env && (process.env.T1385_BRONZE_NOCAP === '1' || process.env.T1385_BRONZE_NOCAP_TINGATE === '1'));
function _t1385Q(e) { return _clamp01(e && e._t1344Q || 0); }
// ★[T1449] 청동을 건네는 사람 수(= 전사) — 편성의 `champLeft` 와 경제 값 문(`economy-sim t1449ChampSlots`)이 같은 술어를 읽는다(하네스 T1449 가 맞댄다).
function warChampSlots(e) { const c = (e && e.counts) || {}; return Math.round(c.warrior || 0); }
const _T1449_WORTH = (typeof process !== 'undefined' && process.env && process.env.T1449_ARMORY_WORTH === '1');
// ★[T2149 · PM · 끔 기본 — 재민 판정 ④-넷 앞 계측] "막는 마을에서 누가 나서나" 두 갈래. 둘 다 미설정 = 종전 비트(같은 식 · 같은 값).
//   가 `T2149_DECL_READS_ALL=1` — 치는 쪽(선포 식 `_warNpcMobPlan` · 작전 승산 `_opDefEff`)이 실제 방어 소집이 부르는 머릿수(`_warDefForce` · 포로 뺀 명부)를 읽는다.
//   나 `T2149_DEF_AS_READ=1`  — 막는 쪽 방어 소집(`conscript(…, {defense:true})`)이 선포 식이 읽는 응전 수(전사 + 사냥꾼 + 남은 사람 넷 중 하나)만 부른다.
const _T2149_READS_ALL = (typeof process !== 'undefined' && !!process.env && process.env.T2149_DECL_READS_ALL !== '0');   // ★[T2288 · 재민 판정 126] 켬 기본(미설정 = 켬 · `=0` = 종전)
const _T2149_DEF_AS_READ = (typeof process !== 'undefined' && !!process.env && process.env.T2149_DEF_AS_READ === '1');
const _T2239_ENGAGE_FREE = (typeof process !== 'undefined' && !!process.env && process.env.T2239_ENGAGE_FREE !== '0');   // ★[T2239] 켬 = 원정 계획 cap 에서 교전 상한 44(WAR_ENGAGE_MAX · 전쟁실험실 수)를 뺌 — 집 지킴 · 식량 · 보급 거리 문은 그대로 · 랩 전투 짜임(toBattleSpec)은 안 만짐 · ★[T2288 · 재민 판정 126] 켬 기본(미설정 = 켬 · `=0` = 종전)
function _warDefReadEng(e) { const duc = e.counts || {}, NU = e.npcs.length, dWar = Math.round(duc.warrior || 0), dHun = Math.round(duc.hunter || 0); return Math.min(Math.max(1, NU - 1), dWar + dHun + Math.round((NU - dWar) * 0.25)); }   // 선포 식이 읽는 방어 응전(종전 `_warNpcMobPlan` · `_opDefEff` 의 그 줄)
function _warDefForce(e) { return _T2149_DEF_AS_READ ? _warDefReadEng(e) : Math.max(1, e.npcs.length - 1); }   // 방어 소집 머릿수(끔 = 종전 `conscript` defense 줄 N − 1)
function _warDefSeen(e) { if (!_T2149_READS_ALL) return _warDefReadEng(e); let p = 0; for (const n of e.npcs) if (!n.captive) p++; return Math.max(1, Math.min(_warDefForce(e), p)); }   // 치는 쪽이 읽는 응전(가 켬 = 실제 소집이 뽑는 수 · 끔 = 종전 식)
function _warBronzeCapable(v) { if (((v.land && v.land.tin) || 0) > 0) return true; const N = v.npcs ? v.npcs.length : 1; return ((v.storage && v.storage.tin) || 0) >= Math.max(_warBRONZE_TIN_MIN_ABS, N * _warBRONZE_TIN_MIN_PC); }

// ═══════════════════════════════════════════════════════════════════════════
// 개인 무기 숙련 (economy npc 에 lazy 부착 — RNG 미사용·순수 초기화·serializeEcon 자동 포섭)
//   활은 기존 사냥 숙련(skills.archery) 공유(추가 필드 없음).
// ═══════════════════════════════════════════════════════════════════════════
const WAR_WSKILL_MAX = 10;
const WAR_WS_INIT = {
  warrior: { sword: 4.2, spear: 4.2, sling: 0.5 }, hunter: { sword: 0.4, spear: 0.6, sling: 1.2 },
  fisher: { sword: 0.3, spear: 2.4, sling: 0.5 }, farmer: { sword: 1.0, spear: 1.4, sling: 0.4 },
  lumberjack: { sword: 1.8, spear: 0.6, sling: 0.4 }, forager: { sword: 0.3, spear: 0.4, sling: 2.6 },
  miner: { sword: 0.4, spear: 1.8, sling: 0.6 }, mason: { sword: 0.5, spear: 1.8, sling: 0.5 }, smith: { sword: 2.2, spear: 0.8, sling: 0.3 },
  weaponsmith: { sword: 2.6, spear: 1.0, sling: 0.3 }, armorsmith: { sword: 1.6, spear: 0.8, sling: 0.3 },
  cook: { sword: 0.2, spear: 0.3, sling: 0.3 }, merchant: { sword: 0.4, spear: 0.4, sling: 0.5 }
};
const WAR_WS_INIT_DEF = { sword: 0.3, spear: 0.4, sling: 0.4 };
const WAR_WS_TRAIN = { warrior: { sword: 0.014, spear: 0.014, sling: 0.002 } };
const WAR_WS_VET_GAIN = 0.9;

function _warEnsureWSkills(npc) {
  if (!npc || npc._wsInit) return;
  const base = WAR_WS_INIT[npc.currentJob] || WAR_WS_INIT_DEF;
  if (npc._wsSword == null) npc._wsSword = base.sword;
  if (npc._wsSpear == null) npc._wsSpear = base.spear;
  if (npc._wsSling == null) npc._wsSling = base.sling;
  npc._wsInit = 1;
}
function warNPCWSkill(npc, wtype) {
  if (!npc) return 0; _warEnsureWSkills(npc);
  if (wtype === 'bow') return npc.skills ? (npc.skills.archery || 0) : 0;
  if (wtype === 'sword') return npc._wsSword || 0;
  if (wtype === 'spear') return npc._wsSpear || 0;
  if (wtype === 'sling') return npc._wsSling || 0;
  return 0;
}
function warJobWeaponType(job) {
  switch (job) {
    case 'warrior': return 'sword';
    case 'hunter': return 'bow';
    case 'fisher': return 'spear';
    case 'farmer': return 'spear';
    case 'lumberjack': return 'axe';
    case 'forager': return 'sling';
    case 'miner': return 'spear';
    case 'mason': return 'spear';
    case 'smith': return 'sword';
    case 'weaponsmith': return 'sword';
    case 'armorsmith': return 'sword';
    default: return 'militia';
  }
}
function warTickWeaponSkills(e) {
  if (!e || !e.npcs) return;
  for (const npc of e.npcs) {
    _warEnsureWSkills(npc);
    const tr = WAR_WS_TRAIN[npc.currentJob]; if (!tr) continue;
    if (tr.sword) npc._wsSword = Math.min(WAR_WSKILL_MAX, (npc._wsSword || 0) + tr.sword);
    if (tr.spear) npc._wsSpear = Math.min(WAR_WSKILL_MAX, (npc._wsSpear || 0) + tr.spear);
    if (tr.sling) npc._wsSling = Math.min(WAR_WSKILL_MAX, (npc._wsSling || 0) + tr.sling);
  }
}
function warVeteranGrowth(e, roster) {
  if (!e || !roster) return; const arr = Array.isArray(roster) ? roster : [roster];
  for (const it of arr) {
    const npc = it.npc || it; const wt = it.wtype || it._veteranWType; if (!npc || !wt) continue; _warEnsureWSkills(npc);
    if (wt === 'bow') { if (npc.skills) npc.skills.archery = Math.min(WAR_WSKILL_MAX, (npc.skills.archery || 0) + WAR_WS_VET_GAIN); }
    else if (wt === 'spear') npc._wsSpear = Math.min(WAR_WSKILL_MAX, (npc._wsSpear || 0) + WAR_WS_VET_GAIN);
    else if (wt === 'sling') npc._wsSling = Math.min(WAR_WSKILL_MAX, (npc._wsSling || 0) + WAR_WS_VET_GAIN);
    else npc._wsSword = Math.min(WAR_WSKILL_MAX, (npc._wsSword || 0) + WAR_WS_VET_GAIN);
  }
}
function warSlingerCapByStone(e) { const stone = (e && e.storage && e.storage.stone) || 0; const per = (BattleCore.STONES_PER || 15); return Math.floor(stone / per); }

// ═══════════════════════════════════════════════════════════════════════════
// 개인 기반 편성 — 각 주민(직업 도구→무기)+개인 숙련+마을 재고 → 병종 확정(pure·econ 입력).
// ═══════════════════════════════════════════════════════════════════════════
function _warConscriptIndividual(v, mode, opts) {
  opts = opts || {};
  const e = v.econ || v; if (!e || !e.npcs || !e.npcs.length) return null;
  const N = e.npcs.length, c = e.counts || {}, warrior = warChampSlots(e), hunter = Math.round(c.hunter || 0);   // ★[T1449] 전사 = 청동을 건네는 사람 — 식은 `warChampSlots` 하나(값 문이 같은 술어를 읽는다 · 값 무변)
  const defense = !!opts.defense;
  let force;
  if (defense) { force = _warDefForce(e); }   // ★[T2149] 끔 = Math.max(1, N − 1) 그대로
  else if (opts.forceCount != null) { force = Math.max(0, Math.round(opts.forceCount)); force = Math.min(force, N - 2); if (force < WAR_RAID_MIN) return null; }
  else if (opts.mobFrac != null) { force = Math.round((N - 1) * _clamp01(opts.mobFrac)); force = Math.min(force, N - 2); if (force < WAR_RAID_MIN) return null; }
  else { force = (mode === 'raid') ? warrior + hunter : warrior + Math.round((N - warrior) * WAR_LEVY); force = Math.min(force, N - 2); if (force < WAR_RAID_MIN) return null; }
  if (force < 1) return null;
  const pool = e.npcs.filter(n => !n.captive);
  if (!pool.length) return null;
  const prio = n => { const j = n.currentJob; return (j === 'warrior' ? 1000 : 0) + (j === 'hunter' ? 800 : 0) + (j === 'fisher' ? 90 : 0) + (j === 'miner' ? 85 : 0) + (j === 'lumberjack' ? 80 : 0) + (j === 'forager' ? 70 : 0) + (j === 'farmer' ? 40 : 0) + (j === 'smith' || j === 'weaponsmith' || j === 'armorsmith' ? 120 : 0) + 30; };
  const idxOf = new Map(); for (let i = 0; i < pool.length; i++) idxOf.set(pool[i], i);
  pool.sort((a, b) => prio(b) - prio(a) || idxOf.get(a) - idxOf.get(b));
  const draft = pool.slice(0, Math.min(force, pool.length));
  if (!draft.length) return null;
  const soldiers = [];
  for (let i = 0; i < draft.length; i++) {
    const npc = draft[i]; let want = warJobWeaponType(npc.currentJob);
    if (npc.currentJob === 'farmer' && (idxOf.get(npc) % 4 === 0)) want = 'sword';
    soldiers.push({ npc, want, wskill: warNPCWSkill(npc, want) });
  }
  const weapon = e.storage.weapon || 0;
  const swordFrac = (e._swordFrac != null ? e._swordFrac : _warSWORD_FRAC_INIT);
  const weapQavg = (e._weapQ != null ? e._weapQ : _warWEAP_Q_STONE);
  let swordStock = Math.floor(weapon * swordFrac), bowStock = Math.floor(weapon * (1 - swordFrac));
  let bronzeStock = 0;
  if (_T1385_TIN) bronzeStock = Math.min(swordStock, Math.round(swordStock * _t1385Q(e)));   // ★[T1385 ㉯] 켬 = 장부의 청동 몫(위 머리)
  else if (_warBronzeCapable(e) && weapQavg > WAR_BRONZE_WEAPQ_TH) {
    const bf = _clamp01((weapQavg - WAR_BRONZE_WEAPQ_TH) / (WAR_BRONZE_WEAPQ_CAP - WAR_BRONZE_WEAPQ_TH));
    bronzeStock = Math.min(swordStock, Math.round(swordStock * bf));
  }
  let stoneSwordStock = Math.max(0, swordStock - bronzeStock);
  let stoneAmmoCap = warSlingerCapByStone(e);
  const comp = { champion: 0, dagger: 0, spear: 0, pike: 0, archer: 0, slinger: 0, greataxe: 0, militia: 0 };
  const swordSeekers = soldiers.filter(s => s.want === 'sword').sort((a, b) => b.wskill - a.wskill || idxOf.get(a.npc) - idxOf.get(b.npc));
  const bowSeekers = soldiers.filter(s => s.want === 'bow').sort((a, b) => b.wskill - a.wskill || idxOf.get(a.npc) - idxOf.get(b.npc));
  const _assignWType = (s, t) => { s._veteranWType = t; s.npc._veteranWType = t; };
  let champLeft = warrior;
  for (const s of swordSeekers) {
    if (bronzeStock > 0 && champLeft > 0) { comp.champion++; bronzeStock--; champLeft--; _assignWType(s, 'sword'); }
    else if (stoneSwordStock > 0) { comp.dagger++; stoneSwordStock--; _assignWType(s, 'sword'); }
    else if (_T1449_WORTH && bronzeStock > 0) { comp.dagger++; bronzeStock--; _assignWType(s, 'sword'); }   // ★[T1449 · PM 결정] 켬 = 전사 수를 넘는 청동검은 칼을 찾는 다른 병사가 석검과 같은 급(단검)으로 쥔다(있는 칼은 누군가 쥔다 · 끔 = 이 줄이 안 선다)
    else if (stoneAmmoCap > 0) { comp.slinger++; stoneAmmoCap--; _assignWType(s, 'sling'); }
    else { comp.militia++; _assignWType(s, 'militia'); }
  }
  for (const s of bowSeekers) {
    if (bowStock > 0) { comp.archer++; bowStock--; _assignWType(s, 'bow'); }
    else if (stoneAmmoCap > 0) { comp.slinger++; stoneAmmoCap--; _assignWType(s, 'sling'); }
    else { comp.militia++; _assignWType(s, 'militia'); }
  }
  const spearSeekers = soldiers.filter(s => s.want === 'spear');
  { const ns = spearSeekers.length; const pike = Math.round(ns * LEVY_PIKE_FRAC); const spear = ns - pike; comp.spear += spear; comp.pike += pike; for (let i = 0; i < spearSeekers.length; i++) _assignWType(spearSeekers[i], 'spear'); }
  const axeSeekers = soldiers.filter(s => s.want === 'axe'); comp.greataxe += axeSeekers.length;
  for (const s of axeSeekers) _assignWType(s, 'sword');
  const slingSeekers = soldiers.filter(s => s.want === 'sling');
  for (const s of slingSeekers) { if (stoneAmmoCap > 0) { comp.slinger++; stoneAmmoCap--; _assignWType(s, 'sling'); } else { comp.militia++; _assignWType(s, 'militia'); } }
  const milSeekers = soldiers.filter(s => s.want === 'militia'); comp.militia += milSeekers.length;
  for (const s of milSeekers) _assignWType(s, 'militia');
  const total = comp.champion + comp.dagger + comp.spear + comp.pike + comp.archer + comp.slinger + comp.greataxe + comp.militia;
  if (total < 1) return null;
  if (!defense && total < WAR_RAID_MIN) return null;
  let wsum = 0, wn = 0;
  for (const s of soldiers) { wsum += Math.min(WAR_WSKILL_MAX, s.wskill); wn++; }
  const skillMean = wn ? (wsum / wn) : 0;
  const wq = Math.max(0.15, Math.min(0.95, 0.30 + 0.05 * skillMean));
  const arrows = comp.archer * (BattleCore.ARROWS_PER || 20);
  const stones = comp.slinger * (BattleCore.STONES_PER || 15);
  const armedCap = Math.floor(weapon);
  const veteranRoster = soldiers.map(s => ({ npc: s.npc, wtype: s._veteranWType || s.want }));
  return { composition: comp, force: total, warriors: warrior, hunters: hunter, archer: comp.archer, melee: comp.champion + comp.dagger + comp.spear + comp.pike + comp.greataxe + comp.militia, champion: comp.champion, arrows, stones, armed: armedCap, weapQ: wq, skillMean: +skillMean.toFixed(2), mode, veteranRoster, _individual: 1 };
}
function _warConscriptAggregate(v, mode, opts) {
  opts = opts || {};
  const e = v.econ || v; if (!e || !e.npcs) return null;
  const defense = !!opts.defense;
  const N = e.npcs.length, c = e.counts || {}, warrior = warChampSlots(e), hunter = Math.round(c.hunter || 0);   // ★[T1449] 전사 = 청동을 건네는 사람 — 식은 `warChampSlots` 하나(값 문이 같은 술어를 읽는다 · 값 무변)
  let force = defense ? _warDefForce(e) : ((mode === 'raid') ? warrior + hunter : warrior + Math.round((N - warrior) * WAR_LEVY));
  force = Math.min(force, defense ? N - 1 : N - 2);
  if (!defense && force < WAR_RAID_MIN) return null;
  if (force < 1) return null;
  const weapon = e.storage.weapon || 0, armedCap = Math.floor(weapon);
  if (!defense) { force = Math.min(force, armedCap); if (force < WAR_RAID_MIN) return null; }
  const swordFrac = (e._swordFrac != null ? e._swordFrac : _warSWORD_FRAC_INIT);
  const bowStock = weapon * (1 - swordFrac);
  let archer = Math.min(Math.round(bowStock), force);
  archer = Math.min(archer, Math.max(hunter, mode === 'raid' ? hunter : Math.round(force * 0.5)));
  archer = Math.max(0, Math.min(archer, force));
  let melee = force - archer;
  const weapQ = (e._weapQ != null ? e._weapQ : _warWEAP_Q_STONE);
  let champion = 0;
  if (_T1385_TIN) { champion = Math.round(melee * _t1385Q(e)); champion = Math.min(champion, warrior); champion = Math.min(champion, melee); }   // ★[T1385 ㉯] 켬 = 장부의 청동 몫(위 머리)
  else if (_warBronzeCapable(e) && weapQ > WAR_BRONZE_WEAPQ_TH) {
    const _bfrac = _clamp01((weapQ - WAR_BRONZE_WEAPQ_TH) / (WAR_BRONZE_WEAPQ_CAP - WAR_BRONZE_WEAPQ_TH));
    champion = Math.round(melee * _bfrac); champion = Math.min(champion, warrior); champion = Math.min(champion, melee);
  }
  const stoneMelee = melee - champion;
  let spear = Math.round(stoneMelee * LEVY_SPEAR_FRAC), pike = Math.round(stoneMelee * LEVY_PIKE_FRAC);
  let dagger = stoneMelee - spear - pike;
  if (dagger < 0) { dagger = 0; spear = Math.min(spear, stoneMelee); pike = Math.max(0, stoneMelee - spear); }
  let militia = 0;
  if (defense) { const armedTotal = champion + dagger + spear + pike + archer; militia = Math.max(0, force - armedTotal); }
  const composition = { champion, dagger, spear, pike, archer, slinger: 0, greataxe: 0, militia };
  const arrows = archer * (BattleCore.ARROWS_PER || 20);
  return { composition, force: champion + dagger + spear + pike + archer + militia, warriors: warrior, hunters: hunter, archer, melee, champion, arrows, stones: 0, armed: armedCap, weapQ, mode };
}
function _t1625Of(E) { return (E && E._world && E._world._t1625C) || null; }   // ★[T1626] 아는 것 장부 문(v2 `T1625_KNOWN_WORLD` 켬에서만 선다 · 끔 = null = 아래 네 줄 무동작)
function conscript(v, mode, opts) { const shared = typeof require==='function' ? require('./shared-lab-rules') : (root.EconEngine && root.EconEngine.Rules); if (shared) return shared.conscriptWith(_warConscriptIndividual, _warConscriptAggregate, v, mode, opts); return _warConscriptIndividual(v, mode, opts) || _warConscriptAggregate(v, mode, opts); }

// 편성 비례축소(과밀 방지)
const _COMP_KEYS = ['champion', 'greataxe', 'spear', 'pike', 'dagger', 'archer', 'slinger', 'militia'];
function _warCompTotal(c) { let t = 0; for (const k of _COMP_KEYS) t += (c[k] || 0); return t; }
function _warScaleComp(comp, target) {
  const total = _warCompTotal(comp);
  if (total <= target || total <= 0) return { comp: Object.assign({}, comp), scaled: false, factor: 1 };
  const f = target / total; const out = {}; let acc = 0; const frac = [];
  for (const k of _COMP_KEYS) { const v = comp[k] || 0; if (v <= 0) { out[k] = 0; continue; } const raw = v * f; let n = Math.floor(raw); if (n < 1) n = 1; out[k] = n; acc += n; frac.push([k, raw - Math.floor(raw)]); }
  if (acc > target) { frac.sort((a, b) => a[1] - b[1]); let over = acc - target; for (const [k] of frac) { if (over <= 0) break; while (out[k] > 1 && over > 0) { out[k]--; over--; } } if (over > 0) { const order = _COMP_KEYS.filter(k => out[k] > 0).sort((a, b) => (comp[a] || 0) - (comp[b] || 0)); for (const k of order) { if (over <= 0) break; if (out[k] > 0) { out[k]--; over--; } } } }
  else if (acc < target) { frac.sort((a, b) => b[1] - a[1]); let need = target - acc; let i = 0; while (need > 0 && frac.length) { const [k] = frac[i % frac.length]; out[k]++; need--; i++; } }
  return { comp: out, scaled: true, factor: f };
}
// 마을 편성 → battle-core spec (방어측 conscript·홈 어드밴티지·교전상한)
function toBattleSpec(army, defenderVil, opts) {
  opts = opts || {};
  const dE = defenderVil.econ || defenderVil, ND = dE.npcs ? dE.npcs.length : 0;
  const existential = (army.force || 0) > ND * 0.5;
  const defComp = conscript(defenderVil, existential ? 'full' : 'raid', { defense: true }) || conscript(defenderVil, 'full', { defense: true }) || { composition: { champion: 0, dagger: 0, spear: 0, pike: 0, archer: 0, slinger: 0, greataxe: 0, militia: Math.max(1, Math.min(ND - 1, Math.round(ND * 0.5))) }, weapQ: _warWEAP_Q_STONE, force: 1, arrows: 0 };
  const aWeapQ = (army.weapQ != null ? army.weapQ : ((army.atkEcon && army.atkEcon._weapQ) != null ? army.atkEcon._weapQ : _warWEAP_Q_STONE));
  const dWeapQ = (defComp.weapQ != null ? defComp.weapQ : (dE._weapQ != null ? dE._weapQ : _warWEAP_Q_STONE));
  let A = Object.assign({ form: 'line' }, army.composition);
  let B = Object.assign({ form: 'line' }, defComp.composition);
  const aTot = _warCompTotal(A);
  if (aTot > 0) {
    const engageTarget = existential ? _warCompTotal(B) : Math.min(_warCompTotal(B), Math.max(Math.ceil(aTot * WAR_DEF_ENGAGE_MIN), Math.ceil(aTot * WAR_DEF_ENGAGE_RATIO)));
    const bScaled = _warScaleComp(B, Math.min(engageTarget, WAR_ENGAGE_MAX)); B = Object.assign({ form: B.form || 'line' }, bScaled.comp);
    const aScaled = _warScaleComp(A, WAR_ENGAGE_MAX); A = Object.assign({ form: A.form || 'line' }, aScaled.comp);
  }
  const terrain = opts.terrain || 'village';
  return { A, B, terrain, quality: { A: { weapQ: aWeapQ }, B: { weapQ: dWeapQ } }, playerCmd: false, _defComp: defComp, _atkComp: { composition: A }, _existential: existential };
}
// 헤드리스 전술전투 — battle-core createBattle 인스턴스 경로(결정론 rng 주입). 실체·행군·렌더 없음.
function runBattleHeadless(spec, rng) {
  const b = BattleCore.createBattle(spec, { rng: rng || Math.random });
  let steps = 0;
  while (!b.result && steps < WAR_BATTLE_MAXTICK) { b.step(WAR_BATTLE_DT); steps++; }
  const S = b.sides, r = b.result;
  const winner = r ? r.win : ((S.A.start - S.A.dead) >= (S.B.start - S.B.dead) ? 'A' : 'B');
  const survivorsByType = { A: {}, B: {} }; let routA = 0, routB = 0, _mA = 0, _mB = 0;
  for (const u of b.units) { if (u.hp > 0) { const s = survivorsByType[u.side]; s[u.type] = (s[u.type] || 0) + 1; if (u.routing) { if (u.side === 'A') { routA++; _mA += (u.mrl || 0); } else { routB++; _mB += (u.mrl || 0); } } } }
  return { winner, atkStart: S.A.start, atkDead: S.A.dead, defStart: S.B.start, defDead: S.B.dead, atkSurv: S.A.start - S.A.dead, defSurv: S.B.start - S.B.dead, survivorsByType, ticks: steps, tick: +b.tick.toFixed(2), routA, routB, routMrlA: routA ? _mA / routA : 0.5, routMrlB: routB ? _mB / routB : 0.5 };
}

// ═══════════ 원한/트라우마/명분 (econ plain-object 저장 — serializeEcon 자동 영속) ═══════════
function warFE(e) { const S = e.storage || {}; return (S.food || 0) + (S.fish || 0) + (S.meat || 0) + (S.cooked_food || 0) + (S.vegetable || 0); }
function warGrudge(e, nm) { return (e && e._grudge && e._grudge[nm]) || 0; }
function warAddGrudge(e, nm, amt) { if (!e._grudge) e._grudge = {}; e._grudge[nm] = _clamp01((e._grudge[nm] || 0) + amt); }
function warTrauma(e, nm) { return (e && e._warTrauma && e._warTrauma[nm]) || 0; }
function warAddTrauma(e, nm, amt) { if (!e._warTrauma) e._warTrauma = {}; e._warTrauma[nm] = _clamp01((e._warTrauma[nm] || 0) + amt); }
// warJustice(atkEcon, defName, casus) → 0~1. 명분 기반 + 원한 가산.
//   ※TODO(본체 인계 — §17 벌점 연동 자리): 본게임에선 침략자 벌점(악행 카르마)이 J를 추가 감산한다.
//   설계 예약(3파 — 구현은 central 벌점 레이어 설계 후): central에 개인 벌점 원장(교전 플래그·무고 판정·세탁 방지)
//   → 길드(마을) 집계 karma(0..1) → J' = max(J_floor, J − k×karma) (하한 유지 — 악당 존재 가능 계약 §17).
//   인터페이스 예약: createWar(opts.karmaOf?(vilName)→0..1) 주입 시 이 함수 말미에서 감산 — 현재 미주입·미호출(무해).
function warJustice(atkE, defName, casus) {
  const gr = warGrudge(atkE, defName || '');
  const base = WAR_J_CASUS[casus];
  if (base == null) return Math.min(1, 0.4 + 0.6 * Math.min(1, gr / 0.5));
  return Math.min(1, base + 0.5 * gr);
}
// ═══════════ ★[3파 포로 §18] 포로화(econ 층·pure — 랩 6220~6263 verbatim, 서버 grudge=econ 소재) ═══════════
// warCapture — 포로화 1/2: 후보 산정→상한→npc 객체를 패자 econ에서 splice(+captive 부착·무기직 박탈).
//   ★승자 편입은 warCaptiveIntake(2/2)가 warKill '이후' 수행 — 순서 뒤집히면 승자 사상 주사위가 포로를 집어 죽임(림보 격리).
function warCapture(loserVil, winnerVil, loserDead, winnerSurv, J, day, roster, st) {
  const out = { cand: 0, take: [], freed: 0 };
  if (!WAR_CAP_ON) return out;
  const le = loserVil && loserVil.econ, we = winnerVil && winnerVil.econ;
  if (!le || !we || !le.npcs || !we.npcs) return out;
  const cand = Math.round(Math.max(0, loserDead || 0) * WAR_CAP_FRAC); if (cand < 1) return out;
  out.cand = cand;
  let cap = Math.min(Math.round(J * cand), Math.floor(Math.max(0, winnerSurv || 0) * WAR_CAP_ESCORT));
  cap = Math.max(0, Math.min(cap, le.npcs.length - 1));   // 패자 최후 1인 보존(전멸 방지 — warKill 동형)
  if (cap > 0) {
    const inE = new Set(le.npcs);
    const takeOne = (npc) => {
      const j = le.npcs.indexOf(npc); if (j < 0) return false;
      le.npcs.splice(j, 1); if (le.counts && npc.currentJob) le.counts[npc.currentJob] = Math.max(0, (le.counts[npc.currentJob] || 0) - 1);
      npc.captive = { home: (loserVil.name || '?'), since: day };
      le._capOutTot = (le._capOutTot || 0) + 1;   // ★[T1315] 포로로 빠진 사람 누계(마을마다 · `_warDeadTot` 과 같은 꼴) — 읽는 이는 서버 몸 꼬리표(`villages.js _bxObserve`) 하나 · 세계 무변
      if (npc.currentJob === 'warrior' || npc.currentJob === 'hunter') {   // 무기 직 박탈 — 승자 땅에 맞는 식량직
        const wl = we.land || {}; const opts2 = [['farmer', (wl.fertility || 0) * 1.5], ['fisher', (wl.water || 0) * 1.2], ['forager', 0.3]];
        opts2.sort((a, b) => b[1] - a[1]); npc.currentJob = opts2[0][0]; npc.lastJobChangeDay = day;
      }
      out.take.push(npc); return true;
    };
    if (roster) for (const it of roster) { if (out.take.length >= cap) break; const n = it && it.npc; if (!n || !inE.has(n) || n.captive) continue; takeOne(n); }   // 참전 로스터(실제 싸운 이) 우선
    const rng = makeRng((((day | 0) * 131071) ^ (((loserDead | 0) + 7) * 2246822519) ^ (le.npcs.length * 97 + 13)) >>> 0);
    let guard = 0;
    while (out.take.length < cap && le.npcs.length > 1 && guard++ < 200) { const j = (rng() * le.npcs.length) | 0; const n = le.npcs[j]; if (!n || n.captive) continue; takeOne(n); }
  }
  out.freed = cand - out.take.length;
  if (st) { st.captured = (st.captured || 0) + out.take.length; st.capFreed = (st.capFreed || 0) + out.freed; }
  return out;
}
// warCaptiveIntake — 포로화 2/2: warKill 이후 승자 econ.npcs로 push(같은 객체·counts 정합).
function warCaptiveIntake(winnerVil, take) {
  const we = winnerVil && winnerVil.econ; if (!we || !we.npcs || !take) return;
  for (const npc of take) { if (!npc) continue; we.npcs.push(npc); if (we.counts) we.counts[npc.currentJob] = (we.counts[npc.currentJob] || 0) + 1; }
}
// _capComplete — 포로 귀향 확정(econ): npc 객체를 승자 econ→고향 econ으로 splice 복귀 + captive 해제.
function _capComplete(fromVil, toVil, npc) {
  const fe = fromVil && fromVil.econ, te = toVil && toVil.econ; if (!fe || !te || !fe.npcs || !te.npcs) return false;
  const ni = fe.npcs.indexOf(npc); if (ni < 0) return false;
  if (fe.npcs.length <= 1) return false;   // 억류 마을 최후 1인 보존
  fe.npcs.splice(ni, 1); if (fe.counts && npc.currentJob) fe.counts[npc.currentJob] = Math.max(0, (fe.counts[npc.currentJob] || 0) - 1);
  fe._capOutTot = (fe._capOutTot || 0) + 1;   // ★[T1315] 억류 마을에서 귀향으로 빠진 포로도 같은 칸(그 마을에서 포로로 빠진 사람 — 서버 몸 꼬리표 `captive`)
  te.npcs.push(npc); if (te.counts) te.counts[npc.currentJob] = (te.counts[npc.currentJob] || 0) + 1;
  delete npc.captive;
  return true;
}
// ═══════════ ★[T403] 무기 반출/반납 장부 — 소집 = 곳간에서 꺼낸다 · 복귀 = 내려놓는다 (손잡이 끔) ═══════════
//   X-1 회부 ⑤: *"창·장창·도끼·화살 재고 없이 생김 + 소집 반출/복귀 반납 없음."* 지금 원정군은 곳간 무기를
//   **읽기만** 하고(편성 `_warConscriptIndividual` 의 `swordStock` · `wep` 비율) 한 자루도 안 가져간다 — 그래서
//   원정 중에도 마을 방어·위세·전사 목표·교역이 그 무기를 그대로 센다. 이 층은 **장부만** 옮긴다(몸 무접촉 —
//   손에 드는 것은 2층): 동원 순간 곳간 `weapon` −n · 귀환 도착 순간 +(n − 전투에서 잃은 몫).
//   ★새 수 0 — n = `min(병력, floor(곳간 무기))`(편성의 `armedCap = Math.floor(weapon)` 그 규칙 · 한 사람 한 자루).
//     모자란 사람 수(`병력 − n`)는 **표로만** 적는다(`militia`) — 편성은 안 바꾼다(강등 값은 재민 칸).
//   ★잃는 몫은 새로 안 짓는다 — 결판의 `warWeaponFlow`(드랍·투기) 가 **짐에서** 뺀다(공격이 졌을 때만 흐름이 있다 —
//     종전에도 승자는 제 무기를 잃지 않았다). 그래서 **귀환 뒤 곳간은 끔과 같다** — 다른 것은 원정 **동안**뿐이다.
//   ★방어 소집은 안 건다 — 마을 안에서 들고 마을 안에서 내려놓는다(같은 날 · 장부 무변).
//   손잡이: `T403_ARMS_LEDGER` — ★[T1094] 켬 기본(`=0` 이면 끔). 끔이면 `w._arms` 가 안 생기고 아래 두 함수는 0 을 낸다 = 비트 동일.
// ★[T423] 짐이 먹는다(군량 = 행위 ⓐ) — 손잡이 `T423_RATION_ACT`. 끔이면 아래 문들이 한 글자도 안 돈다.
//   ★★[T861 2026-10-22] **켬 기본**(★PM 10-22 · T845 — 징발 묶임 · 몰사 0 · 재민 09-26 캐논 ⓐ 군량은 짐이 먹는다) — `!== '0'` · 되돌림 `T423_RATION_ACT=0`(= T861 전 바이트).
function _rationActOn() { return typeof process !== 'undefined' && !!process.env && process.env.T423_RATION_ACT !== '0'; }
// ★★[T466] 약탈 = 행위(군량 행위 ⓒ · PM #68 · 재민 "즉시 판정이 아니라 물리 노획 → 운반 → 귀가 저장") — 손잡이(아래 줄 글자 하나).
//   ★★[T1168 2026-11-05 · 카드 감 K28 · 추상 없애기 캐논] **켬 기본** — `!== '0'` · 되돌림 `=0`(= T1168 전 바이트 · 서버 `server/villages.js` 같은 글자).
function _lootActOn() { return typeof process !== 'undefined' && !!process.env && process.env.T466_LOOT_ACT !== '0'; }
//   ★★[T1094 2026-11-03 · ★PM 11-02 캐논 문 5 = ㄱ(재민 보고됨)] **켬 기본** — 원정이 집 곳간 무기를 실어 간다(돌아오면 다시 곳간 · 소멸 0) · `!== '0'` · 되돌림 `T403_ARMS_LEDGER=0`(= T1094 전 바이트).
//     문 6(몸이 질 수 있는 만큼만 · 못 지는 몫은 집 곳간에)은 호스트(`server/villages.js` `T1094_CARRY_CAP`)가 몸에 실을 때 건다 — 장부에서 그 몫을 빼고 곳간에 되돌린다(아래 `rationLeave` · 호스트 무기 줄).
function _armsLedgerOn() { return typeof process !== 'undefined' && !!process.env && process.env.T403_ARMS_LEDGER !== '0'; }
// ★★[T826 2026-10-20 · T811 회부 2] 노획을 몸이 옮긴다 — 손잡이 `T826_LOOT_BODY`(T811 몸 짐 위에서만 돈다 — ★[T1094] `T1094_CARRY_CAP` 켬 기본이면 원정 무기는 늘 몸에 실린다).
//   ★★[T1168 2026-11-05 · 카드 감 K28] **켬 기본** — `!== '0'` · 되돌림 `T826_LOOT_BODY=0`(= 결판 순간 공격 마을 곳간에 선다 · T1168 전 바이트).
//   공격이 이기면 결판 흐름(`warWeaponFlow` — 사망 드랍 × 회수 · 투기 × 회수)의 회수 몫이 결판 순간 공격 마을 곳간에 섰다.
//   켬 ∧ 그 원정 무기가 몸 짐에 실렸으면(`w._armsOnBodies` — 호스트 T811) 그 몫을 곳간이 아니라 **원정 장부**(`w._arms.weapon`)에 얹는다 —
//   정본은 장부(ⓐ T811 꼴): 거울(`_warArmsOut`)이 그 몫까지 세고 · 호스트가 산 몸 짐으로 맞추고 · 귀환 장부 도착(`warArmsReturn`)에 곳간에 선다.
//   ★새 수 0 — 옮기는 양 = 결판 흐름이 낸 `gain` 그대로 · 곳간은 결판 앞 값으로 되돌린다(더하고 빼지 않는다 — 소멸 · 생성 0).
//   ⚠품질(`_weapQ`)은 결판 흐름이 이미 섞었다(마을 칸 · 종전 그대로) — 무기 수만 길 위에 있다.
function _lootBodyOn() { return typeof process !== 'undefined' && !!process.env && process.env.T826_LOOT_BODY !== '0'; }
// ★★[T732 2026-10-14] **군량 짐에도 로트가 실려 다닌다** — 호스트(존 서버 · 손잡이 `T732_MOMENT_LOT=1`)가 곳간 장부 훅을 꽂을 때만.
//   랩 · CLI · 브라우저 · 끈 서버는 안 꽂는다 = `_LOTH` null = 아래 훅 줄이 전부 무동작(비트 동일). 훅은 **관측자**다(값 무변):
//   곳간에서 뗄 때(`_warFoodTake`) 나간 레코드를 모으고 · 줄 때(`_warFoodGive`) 그 레코드째 받는 곳간에 넣는다(약탈 · 공납 · 몸값 · 팩 환급).
let _LOTH = null;
function setLotHook(h) { _LOTH = (h && typeof h === 'object') ? h : null; }
function warArmsOut(e, force) {
  if (!_armsLedgerOn() || !e || !e.storage) return null;
  const F = Math.max(0, force | 0);
  const stock = e.storage.weapon || 0;
  const n = Math.max(0, Math.min(F, Math.floor(stock)));
  e.storage.weapon = stock - n;
  return { weapon: n, out: n, force: F, militia: F - n, back: 0, done: false };
}
function warArmsReturn(w) {
  const a = w && w._arms; if (!a || a.done) return 0;
  const e = w.atk && w.atk.econ;
  const n = Math.max(0, a.weapon || 0);
  if (e && e.storage && n > 0) e.storage.weapon = (e.storage.weapon || 0) + n;
  a.back = n; a.weapon = 0; a.done = true;
  return n;
}
// 무기를 곳간에 들인다 — 품질 가중평균(결판 흐름의 회수 · ★[T857] 전장 더미를 이긴 몸이 주워 곳간에 · 같은 문 하나 · 사본 0)
//   ★[T1532 ②] `loserE`(넷째 · 없어도 된다) = 그 무기를 잃은 마을 econ — 켬이면 노획 근접검도 든 청동으로 센다(economy-sim `t1532In` 을 부른다 · 끔 · 미지정 = 무동작).
function weaponGive(winnerE, qL, gain, loserE) {
  const wOld = winnerE.storage.weapon || 0, qW = (winnerE._weapQ != null ? winnerE._weapQ : _warWEAP_Q_STONE);
  winnerE.storage.weapon = wOld + gain;
  winnerE._weapQ = (wOld + gain) > 0 ? ((qW * wOld + qL * gain) / (wOld + gain)) : qW;
  if (_T1532 && loserE) _t1532LootIn(winnerE, loserE, gain);
}
// ★[T1532 ②] 손잡이 `T1532_CAST_SOLD`(economy-sim 과 같은 글자 · 끔 기본) — 노획 칼의 청동은 economy-sim 의 같은 함수(`t1532In` — 받은 무기 낱개 → 근접검 · 그 안의 청동)가 센다(사본 0).
//   economy-sim 은 이 파일을 늦게 부른다(`_t1187FeudTh`) — 여기도 같은 꼴로 늦게 부른다(노드만 · 랩 묶음엔 손잡이가 없다).
const _T1532 = (typeof process !== 'undefined' && !!process.env && process.env.T1532_CAST_SOLD === '1');
let _t1532Ec = null;
function _t1532LootIn(winnerE, loserE, gain) {
  if (!(gain > 0) || typeof require !== 'function') return;
  if (!_t1532Ec) { try { _t1532Ec = require('./economy-sim'); } catch (e) { _t1532Ec = {}; } }
  if (typeof _t1532Ec.t1532In === 'function') _t1532Ec.t1532In(winnerE, 'weapon', gain, loserE);
}
// 무기 드랍·궤주 투기(econ) — 사망자 드랍 승자 0.7 회수 + 궤주 기대 투기 승자 0.5 회수. 품질 가중평균.
//   ★[T403] `loserHold` — 패자의 무기가 **곳간이 아니라 원정 짐**에 있을 때(반출 장부 켬 · 공격이 졌을 때) 그 짐.
//     규칙(드랍 = 전사 × 무장비 · 투기 = 궤주 × p × 무장비 · 회수 0.7/0.5)은 **한 글자도 안 바뀐다** — 빼는 자리만 바뀐다.
//     미지정(끔 · 방어 · 공격 승)이면 종전 그대로 `loserE.storage` = 비트 동일.
function warWeaponFlow(winnerE, loserE, loserStart, loserDead, routN, routMrl, st, loserHold) {
  if (!winnerE || !loserE) return null;
  const _src = (loserHold && typeof loserHold.weapon === 'number') ? loserHold : loserE.storage;
  const lw0 = _src.weapon || 0; if (lw0 <= 0.01) return null;
  const armed = Math.min(1, lw0 / Math.max(1, loserStart || 1));
  const drop = Math.min(lw0, Math.max(0, loserDead || 0) * armed);
  const mrl = _clamp01(routMrl == null ? 0.5 : routMrl);
  const pDes = _clamp01(WAR_DESERT_P0 + WAR_DESERT_PM * (1 - mrl));
  const desert = Math.min(Math.max(0, lw0 - drop), Math.max(0, routN || 0) * pDes * armed);
  const loss = drop + desert; if (loss <= 0.01) return null;
  _src.weapon = lw0 - loss;
  const gain = drop * WAR_SALV_DEAD + desert * WAR_SALV_DESERT;
  const qW = (winnerE._weapQ != null ? winnerE._weapQ : _warWEAP_Q_STONE), qL = (loserE._weapQ != null ? loserE._weapQ : _warWEAP_Q_STONE);
  weaponGive(winnerE, qL, gain, loserE);   // ★[T1532 ②] 진 마을 칸을 넘긴다(끔 = 넷째 인자 무동작)
  if (st) st.weaponLoot = (st.weaponLoot || 0) + 1;
  return { drop, desert, loss, gain, pDesert: pDes, newQ: winnerE._weapQ, qUp: qL > qW + 0.02 };
}

// ═══════════ ★[2파 작전층] 정찰 근사 승산(pure — 랩 7920~7938 verbatim, _palisade·econ 서버 소재 반영) ═══════════
// 방어 유효전력 — _warNpcMobPlan dEff와 동일 수식(전사1.0/보조 0.25 가중 × 무장 × 목책 × 홈1.25)
function _opDefEff(defVil) {
  const D = defVil && defVil.econ; if (!D) return 1;
  const duc = D.counts || {}, NU = D.npcs.length, dWar = Math.round(duc.warrior || 0), dHun = Math.round(duc.hunter || 0);
  const dEng = _warDefSeen(D);   // ★[T2149] 끔 = 종전 식 그대로(`_warDefReadEng`)
  const dAux = Math.max(0, dEng - dWar);
  const dWep = Math.min(1, (D.storage.weapon || 0) / Math.max(1, dEng)), dArm = Math.min(1, (D.storage.armor || 0) / Math.max(1, dEng));
  return Math.max(1, (dWar + dAux * WAR_AUX_MULT)) * (0.6 + 0.5 * dWep + 0.3 * dArm) * (1 + (D._palisade || 0)) * 1.25;
}
// 공격 시점 승산 — 자기 전력(동원 시점 wep/arm 스냅) vs 방어 정찰 근사
function _opAtkOdds(w) {
  const A = w.atk && w.atk.econ, D = w.def && w.def.econ; if (!A || !D) return 0.5;
  const F = Math.max(1, w.force || 1), war = Math.min(F, Math.round(w.warriors || 0));
  const aEff = Math.max(1, (war + (F - war) * WAR_AUX_MULT)) * (0.6 + 0.5 * (w.wep || 0) + 0.3 * (w.arm || 0));
  const dEff = _opDefEff(w.def);
  return aEff / (aEff + dEff);
}
// 방어 시점 승산 — 정보 비대칭: 자기 전력은 정확히, 공격은 '보이는 머릿수'만(정예 0.4·무장 0.5/0.15 표준 가정)
//   ★[T1168 K5] 셋째 인자 `ammo`(호스트가 몸 층에서 적은 그 전쟁 방어 편의 탄 — 아래 `_opAmmoShare`) — 없으면(랩 · 헤드리스 · 끔 · 교전 전) 종전 그대로.
function _opDefOdds(defVil, atkForce, ammo) {
  const dEff = _opDefEff(defVil) * _opAmmoShare(ammo);
  const F = Math.max(1, atkForce || 1), wG = Math.round(F * 0.4);
  const aEff = Math.max(1, (Math.min(F, wG) + Math.max(0, F - wG) * WAR_AUX_MULT)) * (0.6 + 0.5 * 0.5 + 0.3 * 0.15);
  return dEff / (dEff + aEff);
}
// ★★[T1168 2026-11-05 · 카드 감 K5 · T771 회부 3 · 추상 없애기 캐논] **출격 승산이 몸의 탄을 본다** — 손잡이 `T1168_SORTIE_AMMO`(켬 기본 · `=0` 끔 = 종전 바이트).
//   T771: 방어 몸(궁수)이 화살을 다 쏜 뒤에도 출격 승산이 76 ~ 81% 로 날마다 출격을 정했다(승산은 병력만 본다) — 탄 없는 사수는 물러나고(battle-core) 접촉 0 → 대치가 되풀이됐다.
//   호스트(존 서버 · 교전 몸이 서 있을 때만)가 방어 편의 살아 있는 몸 수 · 사수 수 · 편 탄(`ctx.sides.B.arrows` · `stones`)을 `w._defAmmo` 에 적는다.
//   몸은 표본이다(T295 ⓑ) — 그 표본에서 탄 없는 사수가 잃는 몫을 마을 유효전력에 같은 비로 건다:
//     사수 하나의 몫 = 근접 몫 `mAtk ÷ atk` + 원거리 몫 (1 − mAtk ÷ atk) × 탄 비(편 탄 ÷ (사수 × 한 사람 탄 `ARROWS_PER` · `STONES_PER`) · 0~1)
//     ⇒ 탄이 가득이면 1(종전) · 화살 0 궁수는 근접 몫만(10 ÷ 44) — 비율은 battle-core 병종 표 그대로(새 수 0).
function _t1168AmmoOn() { return typeof process !== 'undefined' && !!process.env && process.env.T1168_SORTIE_AMMO !== '0'; }
function _opAmmoShare(a) {
  if (!a || !(a.n > 0)) return 1;
  const U = BattleCore.UNITS || {};
  let lost = 0;
  for (const [type, per, pool] of [['archer', BattleCore.ARROWS_PER || 20, 'arrows'], ['slinger', BattleCore.STONES_PER || 15, 'stones']]) {
    const k = a[type] || 0, D = U[type]; if (!(k > 0) || !D || !(D.atk > 0)) continue;
    const melee = Math.max(0, Math.min(1, (D.mAtk || 0) / D.atk));
    const r = Math.max(0, Math.min(1, (a[pool] || 0) / (k * per)));
    lost += k * (1 - melee) * (1 - r);
  }
  return Math.max(0, Math.min(1, 1 - lost / a.n));
}
// 방어의 공격 군량 '추정' — 병력 수 기반 근사(정확값 w._packRem 사용 금지 — 정보 비대칭)
function _opDefEstPack(force) { return Math.max(8, Math.min(14, WAR_SIEGE_PACK * (1 - 0.004 * ((force || 20) - 20)))); }

// ═══════════════════════════════════════════════════════════════════════════
// ★★[T295 2026-09-19] 동원의 대가 — ① 징발자는 생산에서 빠진다 · ② 군량은 한 번 싣고 한 곳에서 돌려준다
//   재민 캐논(09-17): *"일을 안 하니 자연히 동결"* · *"규모 비례 적재 → 부족하면 사기↓ → 복귀 시 잔량 곳간 복귀
//   (끝난 방식과 무관)"*.
//
// ⓐ **결속의 정본은 존 pid 다**(PM 판정). 호스트(`server/villages.js _warDraftPids`)가 걷는 병사를 뽑을 때마다
//    `warDraftBind(vil, pid, simJob)` 을 부른다 — 여기서 econ npc 하나를 골라 마크(`_warDraft`)를 붙이고
//    `counts` 에서 뺀다(**직업 자리 비움** · 복귀하면 그 자리로 돌아온다). 반대 방향은 없다:
//    econ 이 먼저 사람을 고르고 pid 를 찾는 길은 안 만들었다.
// ⓑ **물리 병사는 표본이고 econ 되먹임은 전량이다**(종전 규약 · `_warSampleComp` 머리 주석). 그래서 pid 가 붙지
//    않은 나머지 병력은 `warDraftFill(vil, n)` 이 같은 마크로 채운다 — 화면 표본이 경제의 대가를 깎지 않는다.
// ⓒ **생산 제외는 econ 엔진 한 줄**(`economy-sim.js` 생산 루프 `if (npc._warDraft) continue`) — 교역 원정
//    (`_tradingUntil`)과 **같은 자리·같은 문법**이다. 이 감산이 옛 `_laborMul` 동원 항을 **대체**한다.
// ⓓ **사망은 econ 정본 경로 하나**(`_warRemoveNpc` — `warKill` 이 부르는 그 함수). 자리를 이미 비운 징발자면
//    `counts` 를 두 번 빼지 않는다.
// ⚠전쟁이 없는 세계(랩·3시드 판)엔 마크가 하나도 없다 ⇒ 이 절 전체가 **종전 비트**다.
// ═══════════════════════════════════════════════════════════════════════════
// 한 사람을 econ 에서 빼는 자리(사망) — 사본 0.
// ★[T1134] 겪은 일 — 마을 칸 `_t1134E` 에 한 몫(손잡이 `T1134_HAPPY_TARGET` 끔 = 무동작 · econ 이 반감기 30날로 줄인다)
function _t1134On() { return !(typeof process !== 'undefined' && !!process.env && process.env.T1134_HAPPY_TARGET === '0'); }   // ★[T1147] 켬 기본(econ 과 같은 글자)
function _t1134Ev(e, amt) { if (e && amt > 0 && _t1134On()) e._t1134E = (e._t1134E || 0) + amt; }
function _t1206On() { return !(typeof process !== 'undefined' && !!process.env && process.env.T1206_NAT_DEATH === '0'); }   // ★[T1206] econ 과 같은 글자(켬 기본)
function _warRemoveNpc(e, npc) {
  if (!e || !e.npcs || !npc) return false;
  const j = e.npcs.indexOf(npc); if (j < 0) return false;
  _t1134Ev(e, 1 / e.npcs.length);   // ★[T1134] 전사 · 포로 한 사람 = 1/N(빠지기 전 인구)
  e.npcs.splice(j, 1);
  if (_t1206On()) e._t1206Due = (e._t1206Due || 0) + 1;   // ★[T1206 ③] 전사도 부장 — 다음 날 경계가 econ 의 같은 문(`t1206Bury`)으로 묻는다
  e._warDeadTot = (e._warDeadTot || 0) + 1;   // ★[T1307] 전사 누계(마을마다 · `_fdDeadTot` · `_natDeadTot` 과 같은 꼴의 까닭 칸) — 서버 몸 꼬리표(`villages.js _bxObserve`)가 증분을 읽는다 · 읽는 이는 그 하나 · 세계 무변
  if (e.counts && npc.currentJob && !npc._warDraft) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
  if (npc._warDraft) { delete npc._warDraft; if (npc._warPid != null) delete npc._warPid; }   // 비워 둔 자리는 안 돌려준다(전사)
  return true;
}
// 징발 마크 — 자리 비움(counts--). 이미 징발/포로면 건너뛴다.
function _warDraftMark(e, npc, pid) {
  if (!e || !npc || npc._warDraft) return false;
  npc._warDraft = 1;
  if (pid != null) npc._warPid = pid;
  if (e.counts && npc.currentJob) e.counts[npc.currentJob] = Math.max(0, (e.counts[npc.currentJob] || 0) - 1);
  return true;
}
// 복귀 — 같은 직업 자리로 되돌린다(직업은 애초에 안 바꿨다).
function _warDraftUnmark(e, npc) {
  if (!e || !npc || !npc._warDraft) return false;
  delete npc._warDraft; if (npc._warPid != null) delete npc._warPid; if (npc._warPack) delete npc._warPack;
  if (e.counts && npc.currentJob) e.counts[npc.currentJob] = (e.counts[npc.currentJob] || 0) + 1;
  return true;
}
// 징발 후보 — 같은 직업 자유민 우선(pid 의 simJob = econ counts 비례 배정이라 대개 맞는다) → 없으면 아무 자유민.
//   ⚠마을을 비우지 않는다: 남는 비징발 주민이 1명 미만이 되면 안 뽑는다(전멸 방지 — warKill 의 ≥1 과 같은 꼴).
function _warDraftPick(e, job) {
  if (!e || !e.npcs || e.npcs.length < 2) return null;
  let free = 0, first = null, same = null;
  for (const n of e.npcs) {
    if (n._warDraft || n.captive) continue;
    free++;
    if (!first) first = n;
    if (!same && n.currentJob === job) same = n;
  }
  if (free <= 1) return null;
  return same || first;
}
// ═══════════ ★[T295 ②③] 군량 — 적재·환급 한 곳 · 곳간 품목은 섭식 정본 함수가 고른다 ═══════════
//   ⓐ **한 적재**: 행군분(marchDays×2)과 공성분(WAR_SIEGE_PACK)을 **한 번에** 싣는다 — 병력 × 일수 × WAR_RATION
//     (전부 기존 상수 · 새 수 0). 종전엔 `warMobilize` 가 행군분을 곳간에서 빼고 `_opPackLoad` 가 공성분을 또 뺐다.
//   ⓑ **품목**: `storage.food` 한 칸이 아니라 마을이 실제로 먹는 순서(`economy-sim.consumeFood`)로 뗀다.
//     호스트가 그 함수를 주입했을 때만(사본 0) — 미주입(랩·v1 CLI)이면 `food` 한 칸 = **종전 비트**.
//     뗀 품목은 팩에 그대로 적어 두고(`w._packItems`) 환급도 그 품목 그대로 돌려준다.
//   ⓒ **환급 한 곳**: 궤주·항복·철수·무저항 **어느 길이든** `warRationRefund(w, ...)` 하나를 지난다.
//     죽은 병사 몫은 안 돌아온다(들고 있던 것) — 생존 비율만큼만 곳간으로.
function _warFoodTake(e, need, foodFns) {
  if (!_LOTH) return _warFoodTake0(e, need, foodFns);
  // ★[T732] 뗀 레코드를 품목별로 모은다(곳간 장부가 없는 그릇 — 몸 짐 거울 — 이면 안 모인다)
  const on = _LOTH.capBegin(e, null);
  const r = _warFoodTake0(e, need, foodFns);
  const lots = on ? _LOTH.capEnd(e, null) : null;
  if (lots && Object.keys(lots).length) r.lots = lots;
  return r;
}
function _warFoodTake0(e, need, foodFns) {
  // → { got, items } · items = 품목별 실제로 뗀 양(환급이 그대로 돌려준다)
  if (!e || !e.storage || !(need > 0)) return { got: 0, items: null };
  if (foodFns && typeof foodFns.consumeFood === 'function') {
    const keep = e._foodEaten; e._foodEaten = {};                 // ★오늘의 식단 장부를 안 건드린다(잠시 빌려 쓰고 되돌린다)
    let left = need;
    try { left = foodFns.consumeFood(e, need); } catch (_) { left = need; }
    const items = e._foodEaten || {}; e._foodEaten = keep;
    let any = false; for (const k in items) if (items[k] > 0) { any = true; break; }
    return { got: Math.max(0, need - Math.max(0, left || 0)), items: any ? items : null };
  }
  const got = Math.max(0, Math.min(need, e.storage.food || 0));   // 폴백 — 종전 경로(곡물 한 칸)
  e.storage.food = (e.storage.food || 0) - got;
  return { got, items: got > 0 ? { food: got } : null };
}
function _warFoodGive(e, items, frac, lots) {
  if (!e || !e.storage || !items || !(frac > 0)) return 0;
  if (_LOTH) { if (lots) _LOTH.giveBegin(e, lots, frac); else if (_LOTH.giveNoRec) _LOTH.giveNoRec(e, items); }   // ★[T732] 뗀 레코드째 받는다 · 레코드 없는 줌은 센다(끄면 이 줄 무동작)
  let sum = 0;
  for (const k in items) { const q = (items[k] || 0) * frac; if (q > 0) { e.storage[k] = (e.storage[k] || 0) + q; sum += q; } }
  if (_LOTH && lots) _LOTH.giveEnd(e);
  return sum;
}

// ═══════════════════════════════════════════════════════════════════════════
// createWar({villages, world, ...}) — 일일 econ 전쟁 구동 팩토리(headless).
//   villages: 마을 래퍼 배열 [{econ, name, ...}] (전쟁 상태는 .econ 에 저장 — serializeEcon 영속)
//   world: econ world (world._warStats/_warWars/_warTributes/_warSeq 부착)
//   opts.centerOf(v)→{cx,cy}(맵 셀), opts.territoryOf(v)→영토 셀수, opts.seed, opts.infoRange, opts.log(day,msg)
// ═══════════════════════════════════════════════════════════════════════════
function createWar(opts) {
  opts = opts || {};
  const villages = opts.villages;
  const world = opts.world;
  const centerOf = opts.centerOf || (v => v.center || { cx: 0, cy: 0 });
  const territoryOf = opts.territoryOf || (v => (v.econ && v.econ.land && v.econ.land.size ? v.econ.land.size * 25 : 2800));
  const infoRange = opts.infoRange != null ? opts.infoRange : (world && world.infoRange) || 5000;
  const baseSeed = (opts.seed >>> 0) || (world && world.seed >>> 0) || 1;
  const userLog = typeof opts.log === 'function' ? opts.log : null;
  // ★[T295 ③] 섭식 정본 함수 주입(사본 0) — 호스트가 `{ consumeFood }`(economy-sim 의 그 함수)를 넘긴다.
  //   미주입이면 군량은 종전대로 `storage.food` 한 칸만 본다(랩·v1 CLI = 비트 동일).
  const FOOD = opts.food || (typeof window !== 'undefined' && window.EconomySim) || null;
  // ★[T1113 ②] 출정 거부 — 호스트가 econ 술어 둘을 넘긴다(`{ refuseMuster(): bool, unhappy(econ): bool }` · 사본 0). 미주입(랩 · CLI) = 종전 그대로.
  const HAPPY = (opts.happy && typeof opts.happy.unhappy === 'function') ? opts.happy : null;
  // 곳간 식량등가 — 주입돼 있으면 econ 정본(`totalFoodEquivalent`), 아니면 종전 근사(`warFE` 5품목).
  const _feOf = (e) => (FOOD && typeof FOOD.totalFoodEquivalent === 'function') ? FOOD.totalFoodEquivalent(e) : warFE(e);
  // ★[T1260 ⑥] 손잡이 `T1260_FOOD_READS`(끔 기본 · `'1'` 만 켬 · econ 과 같은 글자) — 켬 = 정찰 · 몸값 · 조공 거부 · 출정의 식량 추정도 `_feOf`(주입 정본)를 읽는다.
  //   끔 = `warFE`(다섯 품목 근사 — 밭 세계 곡식 품목 · 생곡 · 보존식을 못 센다) 그대로 = 종전 바이트.
  const _T1260 = typeof process !== 'undefined' && !!process.env && process.env.T1260_FOOD_READS === '1';
  const _feD = (e) => (_T1260 ? _feOf(e) : warFE(e));

  world._warWars = world._warWars || [];
  world._warTributes = world._warTributes || [];
  if (world._warSeq == null) world._warSeq = 1;
  const WARS = world._warWars, TRIBUTES = world._warTributes;

  function stats() { return world._warStats || (world._warStats = { decl: 0, battle: 0, atkWin: 0, defWin: 0, cas: 0, loot: 0, tribute: 0, palisade: 0, weaponLoot: 0, unjust: 0, byCasus: { trade: 0, territory: 0, prestige: 0, feud: 0 }, active: 0, tributes: 0, siege: 0, assault: 0, withdraw: 0, surrender: 0, sortie: 0, walkover: 0, captured: 0, capFreed: 0, escaped: 0, assimilated: 0, ransomed: 0, log: [] }); }   // ★[2파] 작전층 + ★[3파] 포로 카운터(랩 warStats 재동기)
  function log(day, m) { const st = stats(); if (st) { if (st.log.length >= 500) st.log.shift(); st.log.push('D' + day + ' ' + m); } if (userLog) userLog(day, m); }   // ★[T1848 · T1843 회부 2] 500줄 순환(가장 오래된 줄을 밀어냄 — 서버 `createWar({ log: null })` 주석 "500줄 순환 버퍼" 그대로) · 종전 = 500줄에서 멈춤
  // ★★[T764 2026-10-15] **원정 짐의 무기 거울**(T403 켬에서만 선다) — 공격 마을 econ 에 "지금 원정 짐에 나가 있는 무기" 합을 적는다(`_warArmsOut`).
  //   진행 중 전쟁(`_warWars`)은 재기동에 안 실린다(T742 회부 1) — 짐(`w._arms`)이 전쟁째 사라지면 반출한 무기가 세계에서 없어진다(소멸).
  //   econ 칸은 `serializeEcon` 이 그대로 싣는다(새 표 0) ⇒ 다시 뜨면 `rebuildFromEcon` 이 거울에서 그때 짐이 쥔 몫을 뺀 나머지를 곳간에 내려놓는다.
  //   거울은 늘 짐에서 다시 센다(`_syncTribToEcon` 꼴 — 두 번째 장부 0): 반출 · 결판(공격 패 — 짐에서 빠진 몫) · 귀환 반납 뒤.
  //   ⚠끔이면 `w._arms` 가 안 생겨 이 함수를 부르는 줄이 없다(칸 0 · 비트 동일) · 새 수 0.
  function _syncArmsToEcon(vil) {
    const e = vil && vil.econ; if (!e) return;
    let s = 0; for (const w of WARS) if (w.atk === vil && w._arms && !w._arms.done) s += Math.max(0, w._arms.weapon || 0);
    if (s > 0) e._warArmsOut = s; else if (e._warArmsOut != null) _t862DropArms(e);   // 반올림 0 — 짐의 수 그대로(되돌릴 때 한 점도 안 어긋나게)
  }
  function warTerrR(v) { return Math.sqrt(territoryOf(v) / Math.PI); }
  function _battleRng(day, id) { return makeRng(hash2(baseSeed ^ 0x5ca1ab1e, hash2(day | 0, id | 0))); }

  // 영구 인구손실(도적 killTrader 동형·rng 주입) — ≥1 유지(전멸 방지)
  //   ★[T295] 한 사람을 빼는 자리는 `_warRemoveNpc` 하나다(사본 0) — 징발자(자리를 이미 비운 사람)면
  //     `counts` 를 또 빼지 않는다. 징발이 없는 세계(랩·3시드 판)에선 종전과 한 글자도 다르지 않다.
  function warKill(e, k, rng) { let r = 0; for (let i = 0; i < k && e.npcs.length > 1; i++) { const j = (rng() * e.npcs.length) | 0; if (_warRemoveNpc(e, e.npcs[j])) r++; } return r; }

  // 제3자 평판 전파 — J<0.5 불의 침공 관전 마을이 침략자 원한 학습(→_grudgeBlock 창발)
  function warThirdPartyRep(atkVil, defVil, J, day) {
    if (!(J < WAR_REP_TH) || !atkVil || !defVil) return 0;
    const dc = centerOf(defVil); if (!dc) return 0;
    const infoR = infoRange / 2.5; let n = 0;
    for (const o of villages) { if (o === atkVil || o === defVil || !o.econ) continue; const oc = centerOf(o); if (!oc) continue; const d = Math.hypot(oc.cx - dc.cx, oc.cy - dc.cy); if (d > infoR) continue; const prox = Math.max(0, 1 - d / infoR); if (prox <= 0) continue; warAddGrudge(o.econ, atkVil.name, (WAR_REP_TH - J) * WAR_REP_K * prox); n++; }
    const st = stats(); if (st && n) st.unjust = (st.unjust || 0) + 1;
    if (n) log(day, '불의 침공 소문(J ' + J.toFixed(2) + ') — ' + atkVil.name + '→' + defVil.name + ': 관전 ' + n + '개 마을 경계');
    return n;
  }

  // 원한>문턱 상대 교역 기피(econ._grudgeBlock={name:1}) 발행/해제(1일 1회)
  function grudgeBlockSweep(day) {
    for (const vil of villages) { const e = vil.econ; if (!e) continue; let blk = null; if (e._grudge) for (const k in e._grudge) { if (e._grudge[k] > WAR_GRUDGE_BLOCK_TH) { if (!blk) blk = {}; blk[k] = 1; } } if (blk) e._grudgeBlock = blk; else if (e._grudgeBlock) delete e._grudgeBlock; }
  }

  // NPC 동원 알고리즘 — 방어전력×명분배수, 잔류·식량·거리 제약, 승산 미달시 축소/포기
  function _warNpcMobPlan(V, U, casus, dist, day) {
    const e = V.econ, eu = U.econ; if (!e || !eu) return { viable: false };
    const c = e.counts || {}, NV = e.npcs.length, warriors = Math.round(c.warrior || 0), hunters = Math.round(c.hunter || 0);
    const duc = eu.counts || {}, NU = eu.npcs.length, dWar = Math.round(duc.warrior || 0), dHun = Math.round(duc.hunter || 0);
    const marchDays = Math.max(1, Math.ceil(dist / WAR_MARCH));
    const AUX = WAR_AUX_MULT;
    const existentialGuess = (casus === 'existential');
    const dEng = existentialGuess ? Math.max(1, NU - 1) : _warDefSeen(eu);   // ★[T2149] 끔 = 종전 식 그대로(`_warDefReadEng`)
    const dAux = Math.max(0, dEng - dWar);
    const dWep = Math.min(1, (eu.storage.weapon || 0) / Math.max(1, dEng)), dArm = Math.min(1, (eu.storage.armor || 0) / Math.max(1, dEng));
    const dEff = Math.max(1, (dWar + dAux * AUX)) * (0.6 + 0.5 * dWep + 0.3 * dArm) * (1 + (eu._palisade || 0)) * 1.25;
    const mul = WAR_CASUS_MOB[casus] || 1.2;
    const myWepAll = e.storage.weapon || 0, myArmAll = e.storage.armor || 0;
    const attEff = (force) => { const w = Math.min(force, warriors), a = Math.max(0, force - w); const wep = Math.min(1, myWepAll / Math.max(1, force)), arm = Math.min(1, myArmAll / Math.max(1, force)); return Math.max(1, (w + a * AUX)) * (0.6 + 0.5 * wep + 0.3 * arm); };
    const targetEff = dEff * mul;
    const keepAdults = Math.round((NV - 1) * WAR_HOME_KEEP_FRAC);
    const keepWar = Math.round(warriors * WAR_HOME_KEEP_WAR);
    const maxByHome = Math.max(0, (NV - 1) - Math.max(keepAdults, keepWar));
    const foodStore = _feOf(e);   // ★[T295 ③] 적재 상한도 곳간 품목 전체(식량등가) — `food` 한 칸이 아니다
    const maxByFood = Math.floor(foodStore / Math.max(1e-6, marchDays * 2 * WAR_RATION));
    const maxBySupplyDist = Math.floor((NV - 1) / (1 + WAR_SUPPLY_DIST_K * marchDays));
    const maxByEngage = _T2239_ENGAGE_FREE ? Infinity : WAR_ENGAGE_MAX;   // ★[T2239] 켬이면 상한 없음(cap 은 다른 문이 정함 · 까닭 글자 '교전상한'은 안 섬)
    const cap = Math.min(NV - 2, maxByHome, maxByFood, maxBySupplyDist, maxByEngage);
    let want = WAR_RAID_MIN;
    let _reach = false;   // ★[T1843 덧붙임 · T1840 회부 2] 목표 전력에 닿았나 — 고리가 못 닿아도 `want` 를 상한까지 올려 종전엔 '목표달성'으로 찍혔다(글자만 · 값 무변)
    for (let f = WAR_RAID_MIN; f <= Math.max(WAR_RAID_MIN, cap); f++) { if (attEff(f) >= targetEff) { want = f; _reach = true; break; } want = f; }
    let forceCount = Math.min(cap, Math.max(WAR_RAID_MIN, want));
    let capReason = (forceCount < want) ? (forceCount === maxByFood ? '식량' : forceCount === maxByHome ? '잔류' : forceCount === maxBySupplyDist ? '거리' : '교전상한') : _reach ? '목표달성' : ('미달·' + (cap === maxByEngage ? '교전상한' : cap === maxByFood ? '식량' : cap === maxByHome ? '잔류' : cap === maxBySupplyDist ? '거리' : '인원'));
    if (forceCount < WAR_RAID_MIN) return { viable: false, capReason: '병력부족' };
    let mode = 'full';
    const oddsOf = (f) => { const pA = attEff(f); return pA / (pA + dEff); };
    let pWin = oddsOf(forceCount);
    if (pWin < WAR_MOB_ODDS_MIN) {
      const raidF = Math.min(cap, Math.max(WAR_RAID_MIN, warriors + hunters));
      const raidOdds = oddsOf(raidF);
      if (raidF >= WAR_RAID_MIN && raidF < forceCount && raidOdds >= WAR_MOB_ODDS_MIN * 0.9) { forceCount = raidF; mode = 'raid'; pWin = raidOdds; capReason = '소습격축소'; }
      else if (pWin < WAR_MOB_ODDS_MIN * 0.8) { return { viable: false, forceCount, pWin, capReason: '승산부족' }; }
    }
    const rations = forceCount * marchDays * 2 * WAR_RATION;
    return { viable: true, forceCount, marchDays, rations, warriors, aux: Math.max(0, forceCount - Math.min(forceCount, warriors)), mode, pWin, capReason };
  }

  // 동원 — 군량 선차감 + 동원기간 생산정지(_warMobUntil/_warMobFrac) + 편성 저장(WARS push)
  function warMobilize(V, U, casus, dist, day) {
    const e = V.econ, st = stats(), c = e.counts || {}, warriors = Math.round(c.warrior || 0), NV = e.npcs.length;
    if (HAPPY && HAPPY.refuseMuster() && HAPPY.unhappy(e)) {   // ★[T1113 ②] 행복이 중립 밑인 마을은 나서지 않는다(선포 0 · 쿨다운 0 — 다음 날 다시 따진다)
      st.refuseMuster = (st.refuseMuster || 0) + 1;
      log(day, V.name + '→' + U.name + ' 출정 거부(행복 낮음)');
      return false;
    }
    const plan = _warNpcMobPlan(V, U, casus, dist, day);
    if (!plan.viable) return false;
    const force = plan.forceCount, marchDays = plan.marchDays, rations = plan.rations, mode = plan.mode;
    if (_feOf(e) < rations) return false;   // ★[T295 ③] 곳간 품목 전체로 본다(`food` 0 이어도 쌀·생선이 있으면 싣는다)
    e._warMobUntil = day + marchDays * 2 + 1; e._warMobFrac = Math.min(0.8, force / NV); e._warCd = day + WAR_CD;
    const wep = Math.min(1, (e.storage.weapon || 0) / force), arm = Math.min(1, (e.storage.armor || 0) / force);
    const _mob = conscript(V, mode, { forceCount: force });
    const composition = _mob ? _mob.composition : { champion: 0, dagger: Math.max(1, force - warriors), spear: 0, pike: 0, archer: 0 };
    const arrows = _mob ? _mob.arrows : 0, weapQ = (_mob && _mob.weapQ != null ? _mob.weapQ : (e._weapQ != null ? e._weapQ : _warWEAP_Q_STONE));
    const _vetRoster = (_mob && _mob.veteranRoster) ? _mob.veteranRoster : null, stones = (_mob && _mob.stones) || 0;
    const _actualForce = _mob ? _mob.force : force;
    const _war = { id: world._warSeq++, atk: V, def: U, casus, force: _actualForce, warriors, wep, arm, composition, arrows, stones, weapQ, phase: 'march', eta: day + marchDays, marchDays, born: day, _vetRoster };
    { const K = _t1625Of(V.econ); if (K) _war._t1625K = K.carry(V.econ); }   // ★[T1626] 켬(v2 `T1625_KNOWN_WORLD` 장부가 선 세계만) = 원정군이 떠난 마을이 아는 것 전부를 든다 · 끔 = 칸 없음
    if (_t1076On()) { _war._mrl = 1; _war._mrlForce = Math.max(1, _actualForce || 1); }   // ★[T1076] 원정 사기 — 선포 때 1 · 계단의 분모 = 떠난 병력(끔이면 칸 0)
    // ★★[T295 ②] **한 적재** — 행군분(marchDays×2)과 공성분(WAR_SIEGE_PACK)을 한 번에 싣는다(규모 비례:
    //   병력 × 일수 × WAR_RATION · 전부 기존 상수). 종전엔 여기 위에서 행군분을 곳간에서 먼저 빼고
    //   `_opPackLoad` 가 공성분을 또 뺐다 — 두 장부가 갈려 행군분은 환급도 없었다(회부 ②).
    const _packDays = marchDays * 2 + WAR_SIEGE_PACK;
    _war._packDays = _war._packRem = _opPackLoad(V, _actualForce, _packDays, _war);
    _war._packMarch = marchDays * 2;   // 행군에 쓰는 몫(귀환까지) — 주둔 소모는 이 위에서부터 깎인다
    // ★[T403] 무기 반출(손잡이 끔이면 null — 필드 자체가 안 생긴다 · 비트 동일)
    { const _arms = warArmsOut(e, _actualForce); if (_arms) _war._arms = _arms; }
    _war.op = 'march';
    // ★★[T295 ①] 징발 — 동원한 병력만큼 econ 에서 자리를 비운다(전량 · pid 는 호스트가 나중에 붙인다).
    //   이것이 옛 `_laborMul` 동원 항의 자리다: 생산은 이제 "사람이 없어서" 준다(엔진 한 줄).
    _war._draftN = warDraftFill(V, _actualForce, _war.id);
    WARS.push(_war);
    if (_war._arms) _syncArmsToEcon(V);   // ★[T764] 짐에 나간 무기 거울(끔이면 `_arms` 가 없다 — 안 부른다)
    st.decl++; st.byCasus[casus] = (st.byCasus[casus] || 0) + 1;
    log(day, V.name + '→' + U.name + ' 선전포고[' + casus + '·' + mode + '] 병력' + _actualForce + '(전사' + warriors + '·승산' + (plan.pWin * 100 | 0) + '%·' + plan.capReason + ')·행군' + marchDays + '일' + (_war._packDays > 0 ? '·군량 ' + _war._packDays.toFixed(1) + '일분' : ''));
    return true;
  }

  // 조공 등록(payer/payee 래퍼) + payer econ 미러(_warTribOut) — serializeEcon 영속
  function _addTribute(payerVil, payeeVil, day) { TRIBUTES.push({ payer: payerVil, payee: payeeVil, until: day + WAR_TRIB_YRS * 360, next: day + WAR_TRIB_INT }); _syncTribToEcon(payerVil); }
  function _syncTribToEcon(payerVil) { const e = payerVil.econ; if (!e) return; const out = []; for (const t of TRIBUTES) if (t.payer === payerVil) out.push({ payee: t.payee.name, until: t.until, next: t.next }); if (out.length) e._warTribOut = out; else if (e._warTribOut) delete e._warTribOut; }

  // ═══════════ ★[2파 작전층 · §15] camp/siege/assault/withdraw 상태기계 (랩 7939~8140 일 단위 어댑터) ═══════════
  // ★★[T329 2026-09-19 · 재민 "봉쇄 상태 없음 · 배수 없음"] 포위는 **군대의 태세**로만 남는다 —
  //   econ 훅(`_siegeBlock`·`_siegeOutMul`)은 걷어냈다. 마을이 겪는 것은 상태가 아니라 **위협 T**(호스트가 쓴다)이고,
  //   그 T 가 마을 밖 생산 반경(R_out)과 캐러밴 위험에 연속으로 들어간다. 여기 남는 것은 결단·통계·로그뿐이다.
  function _opSetSiege(w, on, day) {
    if (!w || !w.def) return;
    if (on) {
      if (w._siegeOn) return; w._siegeOn = true;
      const st = stats(); st.siege = (st.siege || 0) + 1;
      log(day, w.atk.name + ' → ' + w.def.name + ' 포위 개시(주둔 태세 — 마을은 위협 T 로 겪는다)');
    } else {
      if (!w._siegeOn) return; w._siegeOn = false;
      log(day, w.def.name + ' 포위 해제');
    }
  }
  // 군량 팩 — 적재=곳간 선차감(부족하면 있는 만큼), 잔량 '일수' 단위. 철수·항복 잔량은 환급.
  //   ★[T295 ②] 한 적재 — `w` 를 받으면 뗀 품목을 그 전쟁에 적어 둔다(환급이 같은 품목을 돌려준다).
  function _opPackLoad(atkVil, force, days, w) {
    const A = atkVil && atkVil.econ; const per = (force || 0) * WAR_RATION;
    const D = (days != null) ? days : WAR_SIEGE_PACK;
    if (!A || per <= 0 || !(D > 0)) return 0;
    const take = _warFoodTake(A, per * D, FOOD);
    if (w) { w._packItems = take.items; w._packLoad = take.got; w._packForce = force || 0; if (_LOTH && take.lots) w._packLots = _LOTH.packFrom(take.lots); }   // ★[T732] 팩 레코드(전쟁 객체 곁 칸 · 몸 필드 아님 · 켬만)
    return take.got / per;
  }
  // 환급 한 곳 — 궤주·항복·철수·무저항 넷이 전부 이 함수를 지난다. 잔량 비율 × 생존 비율(전사자 몫은 안 돌아온다).
  function _opPackRefund(atkVil, force, remDays, w) {
    const A = atkVil && atkVil.econ; if (!A) return 0;
    const rem = Math.max(0, remDays || 0); if (!(rem > 0)) return 0;
    const per = (force || 0) * WAR_RATION; if (!(per > 0)) return 0;
    const items = w && w._packItems, load = (w && w._packLoad) || 0;
    const surv = (w && w._packForce > 0 && w._packSurv != null) ? Math.max(0, Math.min(1, w._packSurv / w._packForce)) : 1;   // 전사자 몫 제외
    //   ★[T732] 팩은 원정 동안 **오래된 것부터** 먹혔다 — 남은 몫은 레코드의 새 쪽 꼬리(`packKeep`) · 전사자 몫은 고르게(각자 다 지고 갔다)
    if (items && load > 0) return _warFoodGive(A, items, Math.min(1, (rem * per) / load) * surv, (_LOTH && w && w._packLots) ? _LOTH.packKeep(w._packLots, Math.min(1, (rem * per) / load)) : null);
    A.storage.food = (A.storage.food || 0) + rem * per * surv;   // 폴백(품목 기록 없음 — 구 객체·재부팅)
    return rem * per * surv;
  }
  // ═══════════ ★[T295 ①] 결속 — 호스트(존 pid)가 부르는 문 넷 ═══════════
  //   ⚠정본은 pid 다: 아래 bind 는 **pid 가 뽑힌 뒤에만** 불린다. econ 이 먼저 고르고 pid 를 찾는 길은 없다.
  function warDraftBind(vil, pid, job, warId) {
    const e = vil && vil.econ; if (!e || !e.npcs) return null;
    const id = (warId | 0) || 1;
    // ① 동원이 이미 세어 둔 징발자(전량 fill) 중 pid 가 안 붙은 사람부터 — 같은 직업 우선.
    let free = null;
    for (const n of e.npcs) { if (n._warDraft !== id || n._warPid != null) continue; if (n.currentJob === job) { free = n; break; } if (!free) free = n; }
    if (free) { free._warPid = pid; return free; }
    // ② 없으면(방어 소집 등 동원을 안 거친 길) 새로 마크한다.
    const npc = _warDraftPick(e, job); if (!npc) return null;
    if (!_warDraftMark(e, npc, pid)) return null;
    npc._warDraft = id;
    return npc;
  }
  // 표본 밖 병력(pid 없는 나머지) — econ 되먹임은 전량이다.
  function warDraftFill(vil, n, warId) {
    const e = vil && vil.econ; let k = 0;
    const _pack = _rationActOn();   // ★[T423] 원정군은 팩을 먹는다 — 마을 식사 명부에서 빠진다(econ 이 이 표식을 본다 · 끔이면 안 붙는다)
    for (let i = 0; i < (n | 0); i++) { const npc = _warDraftPick(e, null); if (!npc) break; _warDraftMark(e, npc, null); npc._warDraft = (warId | 0) || 1; if (_pack) npc._warPack = 1; k++; }
    if (e && e.npcs && e.npcs.length) _t1134Ev(e, k / e.npcs.length);   // ★[T1134] 징발로 집 비움 — 한 사람 1/N
    return k;
  }
  function warDraftReleasePid(vil, pid) {
    const e = vil && vil.econ; if (!e || !e.npcs || pid == null) return false;
    for (const n of e.npcs) if (n._warPid === pid) return _warDraftUnmark(e, n);
    return false;
  }
  // 전쟁 하나가 끝났다 — 그 전쟁 표식이 붙은 마크를 양쪽에서 거둔다(남은 것 청소 · 두 번 풀어도 무해).
  function warDraftReleaseWar(w) {
    if (!w) return 0; const id = (w.id | 0) || 1; let k = 0;
    for (const vil of [w.atk, w.def]) { const e = vil && vil.econ; if (!e || !e.npcs) continue; for (const n of e.npcs) if (n._warDraft === id) { if (_warDraftUnmark(e, n)) k++; } }
    return k;
  }
  function warDraftCount(vil) { const e = vil && vil.econ; if (!e || !e.npcs) return 0; let k = 0; for (const n of e.npcs) if (n._warDraft) k++; return k; }

  // ★[T295 ③] 곳간→곳간 식량 이동(약탈·공납·조공) — 뗄 때는 섭식 정본 순서, 줄 때는 **뗀 품목 그대로**.
  //   미주입이면 `food` 한 칸(종전 비트). 양(amount)은 **식량등가**다.
  function _warFoodMove(fromE, toE, amount) {
    if (!(amount > 0)) return 0;
    const t = _warFoodTake(fromE, amount, FOOD);
    if (t.got > 0 && toE) _warFoodGive(toE, t.items, 1, t.lots);
    return t.got;
  }
  // ★★[T466] 약탈 곳간 몫 — **정산 수 그대로**(amount) 같은 문으로 뗀다. 켬 ∧ 짐이 몸에 있음 ∧ 호스트가 받음(`opts.lootCarry`)이면
  //   받은 쪽 몸이 싣고 걸어 귀가해 T423 내려놓기 문(`_warFoodGive`)으로 곳간에 넣는다 — 여기선 A 곳간에 **안 준다**.
  //   호스트가 못 받으면(몸 없음·헤드리스·끔) 종전과 한 글자 같은 즉시 이동. 반환 = 뗀 양(정산 수 · 로그·통계 무변).
  function _warLootMove(w, D, A, amount, kind) {
    if (!(amount > 0)) return 0;
    if (_t1134On()) {
      const fe0 = Math.max(0, _feOf(D)), feA = Math.max(0, _feOf(A)), got = _warLootMove0(w, D, A, amount, kind); if (fe0 > 0) _t1134Ev(D, got / fe0);   // ★[T1134] 곳간 약탈 — 빼앗긴 몫(그 전 곳간 대비)
      if (FOOD && FOOD.T1205_HAPPY && typeof FOOD.t1205Ev === 'function' && got > 0) FOOD.t1205Ev(A, -got / Math.max(feA, got));   // ★[T1205] 승전 — 빼앗아 온 식량 ÷ 우리 곳간(좋은 일 · 겪은 일 −0.2 바닥) · 소굴 토벌도 같은 문(뺏은 양이 작다)
      return got;
    }
    return _warLootMove0(w, D, A, amount, kind);
  }
  function _warLootMove0(w, D, A, amount, kind) {
    if (!(w && _lootActOn() && _rationActOn() && w._packOnBodies && typeof opts.lootCarry === 'function')) return _warFoodMove(D, A, amount);
    const t = _warFoodTake(D, amount, FOOD);
    if (t.got > 0) { let ok = false; try { ok = !!opts.lootCarry(w, t.items, kind, t.lots || null); } catch (_) { ok = false; } if (!ok) _warFoodGive(A, t.items, 1, t.lots); }   // ★[T748] 뗀 레코드째 몸에(호스트 · 끄면 넷째 인수 null)
    return t.got;
  }
  // 몸이 다 싣지 못한 곳간 몫은 **그 곳간에 그대로**(뗀 품목 그대로 되돌림) · 몸이 집에 닿으면 받은 쪽 곳간에 — 둘 다 같은 문.
  function lootGive(e, items, lots) { if (!e || !items) return 0; const fe = bagFE(items, { _world: e._world }); _warFoodGive(e, items, 1, lots || null); return fe; }   // ★[T748] 레코드째(없으면 종전 그대로)

  // ═══════════ ★★[T423] 짐이 먹는다 — 군량 = 행위 ⓐ(설계_군량_행위 §1-ⓐ · PM #68) ═══════════
  //   싣기는 무변(`_opPackLoad` 가 곳간에서 섭식 정본 순서로 뗀다) → 호스트가 그 팩을 **병사 몸의 inventory** 로 나눠 싣고
  //   (`packSplit`) → 하루 경계(아래 `_packTick` · 종전 `_packRem −= 1` 세 자리 그대로)마다 **몸이 제 짐에서 먹는다**
  //   (`bodyEat` = `_warFoodTake` — 싣기와 **같은 문** · 섭식 정본 `consumeFood` 가 품목을 고른다 · 사본 0) → `_packRem` 은
  //   짐 합의 **거울**(일수 = 짐 식량등가 ÷ (병력 × WAR_RATION) · 결단 식 무변) → 귀환 몸이 `_warFoodGive` 로 내려놓는다.
  //   몸이 없는 전쟁(pid 0 · `_warNoArmy`)·몸이 아직 안 선 날은 호스트가 null 을 내고 **종전 장부**로 깎는다(되돌림 문).
  //   ★[T886] 교전 국면(`phase === 'battle'`)에도 짐이 몸에 실렸으면 같은 하루 경계에 먹는다(종전엔 교전 중 정지 — 짐이 그대로 남고 몸은 어디서도 안 먹었다).
  //   ★새 수 0 — 하루치 = `WAR_RATION` · 몸당 몫 = 병력 ÷ 몸 수(유도) · 짐 상한은 싣는 쪽이 표로만 잰다.
  function _packTick(w, day) {
    if (_rationActOn() && typeof opts.rationEat === 'function' && w._packOnBodies) {
      let r = null; try { r = opts.rationEat(w, day); } catch (_) { r = null; }
      if (r != null && Number.isFinite(r)) {
        w._packRem = Math.max(0, r);
        const bk = w._rationBook, d = bk && bk.days[bk.days.length - 1];
        const fg = bk && bk.fgDays && bk.fgDays[bk.fgDays.length - 1];   // ★[T441] 그날 길에서 딴 것(호스트가 적는다 · 끄면 없다)
        if (d && d.day === day) log(day, w.atk.name + ' 짐이 먹는다 — 짐꾼 ' + d.bearers + ' · 먹음 ' + d.eaten.toFixed(1) + ' · 남은 짐 ' + d.left.toFixed(1) + '(' + w._packRem.toFixed(2) + '일) · ration ' + (w._ration != null ? w._ration.toFixed(2) : '-')
          + ((fg && fg.day === day) ? ' · 길에서 딴 것 ' + fg.picks + '포기 ' + fg.units + '단위(지난 칸 ' + fg.cells + ' · 군락 셀 ' + fg.groves + ' · 쓴 시간 ' + fg.usedS + '초)' : ''));
        return;
      }
    }
    // ★[T1074 ⑤] 켬 = 원정군은 **제 짐 빚**(마을 빚 무관) — 장부 길에서 팩이 하루치에 모자라면 모자란 몫(일)을 그 전쟁의 짐 먹는 병사마다 빚에 더한다.
    //   (몸이 짐을 먹는 길 — 호스트 `rationEat` — 은 위에서 이미 돌아갔다 · 그 길의 모자람은 호스트 몫 · 회부) · 끔 = 이 줄 안 돈다.
    if (_T1074_FD && (w._packRem || 0) < 1 && w.atk && w.atk.econ) {
      const _short = 1 - Math.max(0, w._packRem || 0), _id = (w.id | 0) || 1;
      for (const p of w.atk.econ.npcs) if (p._warPack && p._warDraft === _id) p._fd = (p._fd || 0) + _short;
    }
    w._packRem = Math.max(0, (w._packRem || 0) - 1);
  }
  // 팩을 몸 n 개로 나눈다 — 남은 몫(잔량 일수 × 하루치 ÷ 적재)만큼 품목 그대로 · 한 번만(팩은 이제 몸의 것이다).
  function packSplit(w, n) {
    if (!_rationActOn() || !w || w._packOnBodies || !(n > 0)) return null;
    const items = w._packItems, load = w._packLoad || 0, per = (w.force || 0) * WAR_RATION;
    if (!items || !(load > 0) || !(per > 0)) return null;
    const frac = Math.max(0, Math.min(1, ((w._packRem || 0) * per) / load)) / n;
    const one = {}; for (const k in items) { const q = (items[k] || 0) * frac; if (q > 0) one[k] = q; }
    const book = w._rationBook = { load, split: (w._packRem || 0) * per, eaten: 0, back: 0, drop: 0, ledgerEaten: load - (w._packRem || 0) * per, days: [] };
    w._packOnBodies = n; w._packKeys = Object.keys(one); w._packShare = (w.force || 0) / n;
    //   ★[T748] 팩 레코드도 몸으로 — 몸에 싣기 전에 장부로 먹은 몫은 오래된 것부터였다(남은 것 = 새 쪽 꼬리) · 몸마다 고르게(호스트가 몸 짐 줄에 싣는다 · 끄면 이 줄 무동작)
    if (_LOTH && w._packLots && _LOTH.packKeep) { const kept = _LOTH.packKeep(w._packLots, frac * n); if (kept) { const o = {}; for (const r in kept) o[r] = kept[r].map((x) => Object.assign({}, x, { u: x.u / n })); w._packSplitLots = o; } }
    w._packItems = null; w._packLoad = 0; if (w._packLots) w._packLots = null;
    return one;
  }
  // 몸 하나가 먹는다 — 그 짐(품목 칸만 본 거울)에서 섭식 정본 순서로 `need`(식량등가)만큼. → { got, items }
  function bodyEat(bag, need, ctx) {
    const e = { storage: bag, _priceCache: ctx && ctx._priceCache, _world: ctx && ctx._world };
    return _warFoodTake(e, need, FOOD);
  }
  // 짐의 식량등가(econ 정본 `totalFoodEquivalent` 그대로 · 없는 칸은 0 으로 채운 거울에 묻는다)
  function bagFE(bag, ctx) {
    const st = { food: 0, fish: 0, meat: 0, cooked_food: 0 }; for (const k in bag) st[k] = bag[k] || 0;
    return Math.max(0, _feOf({ storage: st, _world: ctx && ctx._world }) || 0);
  }
  // 귀환 몸이 짐을 내려놓는다 — 환급과 **같은 문**(`_warFoodGive` · 품목 그대로 · 세금 0).
  function rationLayDown(w, items, lots) {
    const A = w && w.atk && w.atk.econ; if (!A || !items) return 0;
    const fe = bagFE(items, { _world: A._world });
    _warFoodGive(A, items, 1, lots || null);   // ★[T748] 몸 짐 레코드째(호스트가 몸 짐 줄에서 모았다 · 없으면 종전 그대로 — 레코드 없는 줌으로 센다)
    if (w._rationBook) w._rationBook.back += fe;
    log(world.day, w.atk.name + ' 짐을 곳간에 내려놓는다 — ' + fe.toFixed(1));
    return fe;
  }
  // ★★[T1094 문 6] 못 진 군량은 집 곳간에 남긴다 — 몸에 실을 때 호스트(`T1094_CARRY_CAP`)가 그 몸의 짐 상한(`carry.js CAP_KG`)을 넘는 팩 몫을 덜어 여기로 준다.
  //   내려놓기와 같은 문(`_warFoodGive` · 품목 그대로 · 세금 0 · 레코드째) · 장부 셈은 내려놓음(`back`)에 들고 그중 남긴 몫을 따로 적는다(`left`) — 항등 무변 · 새 수 0.
  function rationLeave(w, items, lots) {
    const A = w && w.atk && w.atk.econ; if (!A || !items) return 0;
    const fe = bagFE(items, { _world: A._world });
    _warFoodGive(A, items, 1, lots || null);
    if (w._rationBook) { w._rationBook.back += fe; w._rationBook.left = (w._rationBook.left || 0) + fe; }
    log(world.day, w.atk.name + ' 못 진 군량을 곳간에 남긴다 — ' + fe.toFixed(1));
    return fe;
  }
  // war-core 귀환 도착 — 아직 몸에 남은 짐을 호스트가 모아 주면 내려놓고 팩을 닫는다(두 번 안 준다).
  function _rationLayDownAll(w) {
    let back = 0;
    if (typeof opts.rationCollect === 'function') { let items = null; try { items = opts.rationCollect(w); } catch (_) { items = null; } const _ll = (_LOTH && w._layLots) ? w._layLots : null; if (w._layLots) w._layLots = null; if (items) back = rationLayDown(w, items, _ll); }   // ★[T748] 호스트가 모은 몸 짐 레코드
    w._packRem = 0; w._packItems = null; w._packLoad = 0; if (w._packLots) w._packLots = null;
    return back;
  }

  // 정산 넷이 부르는 문 하나 — 군량을 돌려주고 팩을 비운다(두 번 돌려주지 않는다).
  function warRationRefund(w, why, survivors) {
    if (!w || w._packRem == null) return 0;
    if (survivors != null) w._packSurv = Math.max(0, survivors);
    const back = _opPackRefund(w.atk, w.force || 0, w._packRem, w);
    w._packRem = 0; w._packItems = null; w._packLoad = 0; if (w._packLots) w._packLots = null;
    return back;
  }
  // 무혈 항복 공통 효과 — 조공 계약+곳간 공납(WAR_LOOT 절반·★음수 하한 0 — 빈 곳간 항복=공납 0+조공 계약만, 랩 최신 수리)·사상 0·방화 없음·원한/피로 소폭
  function _opDoSurrender(atkVil, defVil, day, w) {
    const A = atkVil && atkVil.econ, D = defVil && defVil.econ; if (!A || !D) return 0;
    // [T1183] 실제 교전 뒤 항복: 쓰러진 몸에 결속된 주민만 한 번 제거한다.
    // 항복의 노획·조공은 아래 정본 한 번이며, 교전 승패/포로 주사위를 다시 돌리지 않는다.
    const fallen = typeof opts.surrenderDeaths === 'function' ? opts.surrenderDeaths(w) : null;
    const loss = { A: 0, B: 0 }, wid = w && ((w.id | 0) || 1);
    if (fallen && w) for (const side of ['A', 'B']) {
      const e = side === 'A' ? A : D;
      for (const pid of new Set(Array.isArray(fallen[side]) ? fallen[side] : [])) {
        const npc = e.npcs.find(n => n._warDraft === wid && n._warPid === pid);
        if (npc && _warRemoveNpc(e, npc)) loss[side]++;
      }
    }
    if (loss.A) armyMoraleLoss(w, loss.A);
    if (loss.A + loss.B) stats().cas += loss.A + loss.B;
    const take = _warLootMove(w, D, A, Math.max(0, _feOf(D)) * WAR_LOOT * 0.5, 'surrender');   // ★[T295 ③] 곳간 품목대로(식량등가) · ★[T466] 켬이면 몸이 옮긴다
    if (D.npcs.length > 4) _addTribute(defVil, atkVil, day);
    warAddGrudge(D, atkVil.name, WAR_GRUDGE_UP * 0.5);
    A._warFatigue = (A._warFatigue || 0) + 0.10; D._warFatigue = (D._warFatigue || 0) + 0.25;
    const st = stats(); st.surrender = (st.surrender || 0) + 1;
    const fallText = loss.A + loss.B ? '교전 뒤 항복' : '무혈 항복';
    const casText = loss.A + loss.B ? (loss.A + loss.B) + '(공격 ' + loss.A + '·수비 ' + loss.B + ')' : '0';
    log(day, defVil.name + ' ' + fallText + ' → ' + atkVil.name + ' — 곳간 ' + take.toFixed(0) + ' 공납·조공 ' + WAR_TRIB_YRS + '년·사상 ' + casText + '·성문 개방(방화 없음)');
    return take;
  }
  // 무저항 함락(walkover) — 방어 징발 불가(주민<2)·전투·사상·유령 0. 승리 권리는 J 상한(§17) 그대로.
  //   ※방화(builtFloors--)는 랩 시각층 소유 — 서버 실체 집(buildings 행)엔 미적용(econ 무의미·엔티티 부채로 기록, 2파 TODO 주석).
  function _warWalkoverOutcome(atkVil, defVil, day, casus, w) {
    const A = atkVil && atkVil.econ, D = defVil && defVil.econ; if (!A || !D) return;
    const J = warJustice(A, defVil.name, casus);
    const loot = _warLootMove(w, D, A, Math.max(0, _feOf(D)) * (WAR_J_LOOT0 + WAR_J_LOOT1 * J), 'walkover');   // ★[T295 ③] · ★[T466]
    for (const pg of ['tigerhide', 'hide', 'bronze', 'jade']) { if (D.storage[pg] > 0) { const q = D.storage[pg] * WAR_LOOT_PREST * (WAR_J_PREST0 + WAR_J_PREST1 * J); D.storage[pg] -= q; A.storage[pg] = (A.storage[pg] || 0) + q; } }
    if (D.npcs.length > 4) _addTribute(defVil, atkVil, day);
    warAddGrudge(D, atkVil.name, WAR_GRUDGE_UP * 0.5);
    A._warFatigue = (A._warFatigue || 0) + 0.06;
    if (J < WAR_REP_TH) A._warFatigue += (WAR_REP_TH - J) * WAR_J_FAT;
    warThirdPartyRep(atkVil, defVil, J, day);
    const st = stats(); st.walkover = (st.walkover || 0) + 1;
    log(day, defVil.name + ' 무저항 함락 → ' + atkVil.name + ' — 약탈 ' + loot.toFixed(0) + '(J ' + J.toFixed(2) + ')·위신재(전투·사상 0, 유령 유닛 0)');
  }
  // NPC 전이 실행 — 상태 진입 효과(봉쇄 훅·통계·로그·귀환 전환). withdraw=잔여 팩 환급+phase 'return'.
  function _opTransNPC(w, to, day, why) {
    if (w.op === to) return; w.op = to;
    const st = stats();
    if (to === 'siege') { _opSetSiege(w, true, day); log(day, w.atk.name + ' → ' + w.def.name + ' 포위 유지 결단(' + (why || '') + ')'); return; }
    _opSetSiege(w, false, day);
    if (to === 'assault') { st.assault = (st.assault || 0) + 1; log(day, w.atk.name + ' → ' + w.def.name + ' 돌격 결단(' + (why || '') + ')'); }
    else if (to === 'withdraw') {
      st.withdraw = (st.withdraw || 0) + 1;
      log(day, w.atk.name + ' → ' + w.def.name + ' 철수(' + (why || '') + ') — 도보 귀환');
      // ★[T295 ②] 환급은 여기가 아니다 — **복귀(해제) 한 곳**이다(재민 캐논 *"복귀 시 잔량 곳간 복귀"*).
      //   귀환 행군에도 먹으므로 남는 몫은 집에 닿을 때 정해진다.
      w._sortie = false; w.phase = 'return'; w.eta = day + (w.marchDays || 1);
    }
  }
  // NPC 결단(도착 시+매일·결정론 — 랩 rng 시드 동형): assault(승산) vs siege(소모전 우위) vs withdraw(둘 다 나쁨)
  function _opNpcDecide(w, day) {
    if (w.phase !== 'march') return;
    if (w._mrl != null && _t1076On() && w._mrl < BattleCore.M_BREAK) { _opTransNPC(w, 'withdraw', day, '사기 붕괴 ' + Math.round(w._mrl * 100) + '%'); return; }   // ★[T1076] 사기가 궤주 문턱 밑 — 원정이 무너진다(정책보다 앞)
    if (w._opPolicy === 'assault') { _opTransNPC(w, 'assault', day, '정책'); return; }
    const pWin = _opAtkOdds(w);
    const rng = makeRng((((w.id || 1) * 7919 + (day | 0) * 131 + 17) >>> 0));
    const D = w.def && w.def.econ;
    const defFoodEst = (D ? _feD(D) / Math.max(1, D.npcs.length) : 99) * (0.75 + 0.5 * rng());   // 정찰 추정(±25% 결정론 노이즈 — 정보 비대칭)
    // ★[T295 ②] 결단이 보는 군량 = 팩 잔량 − **귀환 행군 몫**(marchDays). 한 적재로 바뀌어도 문턱(WAR_PACK_CRIT
    //   ·소모전 비교)이 보던 수는 그대로다: 도착일 잔량 = marchDays+공성분 − 귀환 몫 = 공성분(종전 값).
    const pack = Math.max(0, ((w._packRem != null) ? w._packRem : 0) - (w.marchDays || 0));
    // ★[포로 EU] 돌격만 포로를 낳는다 — 기대 포로 가치만큼 돌격 문턱 소폭 완화(상한 0.05). WAR_CAP_EU=0(3파 전)이면 0.
    const _capB = Math.min(0.05, (D && D.npcs ? D.npcs.length : 0) * WAR_CAS_BASE * WAR_CAP_FRAC * WAR_CAP_EU / 800);
    if (w._opPolicy === 'siege') { if (pack < WAR_PACK_CRIT) _opTransNPC(w, 'withdraw', day, '군량 소진(봉쇄 전용 정책)'); else _opTransNPC(w, 'siege', day, '정책'); return; }
    // ★[T956] 돌격 헛걸음 — 몸 층이 남긴 사실(`_assaultMiss` — 어제 돌격이 접촉 없이 대치 · 호스트 손잡이 `T956_ASSAULT_MISS` 켬에서만 선다)이면
    //   오늘 결단은 **돌격 줄을 뺀 같은 표**다(군량 임계 → 철수 · 소모전 우위 → 포위 · 그 밖 → 철수 — 새 수 0). 칸은 한 번 쓰고 지운다. 칸이 없으면 이 줄은 안 돈다(끔 = 종전 비트).
    if (w._assaultMiss != null) { const md = w._assaultMiss; delete w._assaultMiss;
      if (pack < WAR_PACK_CRIT) _opTransNPC(w, 'withdraw', day, '군량 ' + pack.toFixed(1) + '일·D' + md + ' 돌격이 닿지 못했다');
      else if (pack > defFoodEst + 1) _opTransNPC(w, 'siege', day, '소모전 우위 — 군량 ' + pack.toFixed(0) + '일 > 추정 곳간 ' + defFoodEst.toFixed(0) + '일·D' + md + ' 돌격이 닿지 못했다');
      else _opTransNPC(w, 'withdraw', day, '승산 ' + (pWin * 100 | 0) + '%·소모전 열세·D' + md + ' 돌격이 닿지 못했다');
      return; }
    if (pack < WAR_PACK_CRIT) { if (pWin >= WAR_GAMBLE_ODDS) _opTransNPC(w, 'assault', day, '군량 ' + pack.toFixed(1) + '일 — 도박 승산 ' + (pWin * 100 | 0) + '%'); else _opTransNPC(w, 'withdraw', day, '군량 ' + pack.toFixed(1) + '일·승산 ' + (pWin * 100 | 0) + '%'); return; }
    if (pWin >= WAR_ASSAULT_ODDS - _capB) { _opTransNPC(w, 'assault', day, '승산 ' + (pWin * 100 | 0) + '%' + (_capB > 0 ? '(+포로 기대)' : '')); return; }
    if (pack > defFoodEst + 1) { _opTransNPC(w, 'siege', day, '소모전 우위 — 군량 ' + pack.toFixed(0) + '일 > 추정 곳간 ' + defFoodEst.toFixed(0) + '일'); return; }
    if (pWin >= WAR_HOLD_GAMBLE - _capB) { _opTransNPC(w, 'assault', day, '소모전 열세 — 승산 도박 ' + (pWin * 100 | 0) + '%'); return; }
    _opTransNPC(w, 'withdraw', day, '승산 ' + (pWin * 100 | 0) + '%·소모전 열세');
  }
  // 무혈 항복 검사(siege 중·매일) — 절박 완화(곳간<2일=문턱 ×2.2) 포함. true=항복 성립(phase 'return' 전환).
  function _opCheckSurrender(w, day) {
    const D = w.def && w.def.econ; if (!D) return false;
    if (w.op !== 'siege') return false;
    if (w.def._defPolicy === 'respond') return false;   // 결사 항전 정책(프로브 훅)이면 항복 없음
    const fd = _feD(D) / Math.max(1, D.npcs.length);
    if (fd >= WAR_SURR_FOODD) return false;
    const _oddsTh = fd < 2 ? WAR_SURR_ODDS * 2.2 : WAR_SURR_ODDS;   // ★절박 항복(랩 수리): 곳간 2일 미만이면 문턱 완화 — 곳간 음수 추락·공납 불능 결함 차단
    if (_opDefOdds(w.def, w.force || 0) >= _oddsTh) return false;
    _opDoSurrender(w.atk, w.def, day, w);
    _opSetSiege(w, false, day);
    w.op = 'withdraw'; w._sortie = false; w.phase = 'return'; w.eta = day + (w.marchDays || 1);   // ★[T295] 환급은 복귀 한 곳
    return true;
  }
  // 방어 태세 결정(3택 중 ①②) — respond(응전)/hold(버티기). ③위협 소멸 해산 = phase 전환이 소유.
  function _opDefStance(defVil, atkForce, day, w) {
    if (defVil && defVil._defPolicy === 'respond') return 'respond';
    if (defVil && defVil._defPolicy === 'hold') return 'hold';
    const D = defVil && defVil.econ; if (!D) return 'respond';
    const pDef = _opDefOdds(defVil, atkForce);
    if (pDef >= WAR_DEF_RESPOND_ODDS) return 'respond';          // ①전력비 유리 → 나가서 맞선다
    const mo = lMonth(day);
    if ((mo >= 4 && mo <= 9) && pDef >= 0.40) return 'respond';  // ①농번·수확 임박 — 봉쇄 손실이 커 응전 하한 완화
    const fd = _feD(D) / Math.max(1, D.npcs.length);
    const sieged = Math.max(0, day - ((w && w._arriveDay != null) ? w._arriveDay : day));
    if (fd > _opDefEstPack(atkForce) - sieged + 2) return 'hold';   // ②열세·곳간이 상대 군량 추정보다 오래감 → 농성
    return (pDef >= 0.35) ? 'respond' : 'hold';                  // 못 버티면: 승산 어느 정도면 응전, 절망이면 농성(→항복 수렴)
  }
  // 방어 AI 일일 틱(태세 히스테리시스 + sortie 결단) — 랩 _opDefenseTick의 일 단위 어댑터(추상층: respond=상비 포진 간주)
  function _opDefenseDaily(w, day) {
    if (w._defEvalDay != null && day <= w._defEvalDay) return; w._defEvalDay = day;
    // ★[T771] 출격 헛걸음 — 몸 층이 남긴 사실(`_sortieMiss` — 접촉 없이 대치 · 호스트 손잡이 `T771_SORTIE_MISS` 켬에서만 선다)이면
    //   오늘은 버티기다(태세를 바꾸고 히스테리시스 `WAR_DEF_HYST` 그대로 — 그동안 출격이 안 나서 공격 쪽 결단이 돈다). 칸이 없으면 이 줄은 안 돈다(끔 = 종전 비트).
    if (w._sortieMiss != null) { const md = w._sortieMiss; delete w._sortieMiss; w._defMode = 'hold'; w._defModeDay = day; log(day, w.def.name + ' 방어 태세: 버티기(D' + md + ' 출격이 닿지 못했다)'); return; }
    if (w._defMode == null || day - ((w._defModeDay != null) ? w._defModeDay : -99) >= WAR_DEF_HYST) {
      const stance = _opDefStance(w.def, w.force || 0, day, w);
      if (stance !== w._defMode) { w._defMode = stance; w._defModeDay = day; log(day, w.def.name + ' 방어 태세: ' + (stance === 'respond' ? '응전 소집' : '버티기(농성 — 소집 안 함)')); }
    }
    if (w._defMode === 'respond' && !w._sortie && (w._sortieEval == null || day > w._sortieEval)) {
      w._sortieEval = day;
      const pDef = _opDefOdds(w.def, w.force || 0, _t1168AmmoOn() ? w._defAmmo : null);   // ★[T1168 K5] 몸의 탄(칸이 없으면 종전)
      const fd = (w.def.econ) ? _feD(w.def.econ) / Math.max(1, w.def.econ.npcs.length) : 99;
      if (pDef >= WAR_SORTIE_ODDS || (fd < 8 && pDef >= 0.42)) { w._sortie = true; const st = stats(); st.sortie = (st.sortie || 0) + 1; log(day, w.def.name + ' 출격(sortie) 결단 — 응전 승산 ' + (pDef * 100 | 0) + '%'); }
    }
  }
  // ═══════════ ★[3파 포로 §18] 일일 처리(동화·탈출·몸값·추상 이송 — 랩 warCaptiveDaily 서버 어댑터) ═══════════
  //   결정론(makeRng — 랩 _warCapRng 동형 시드). 화면 층(agent 동반·도보 연출)은 호스트(villages P3) 몫 —
  //   여기선 추상 이송 큐(world._capTransit — 비영속: 재부팅 유실분은 esc 마킹으로 재큐, 아래 ⓪′)만.
  function warCaptiveDaily(day) {
    if (!WAR_CAP_ON) return;
    const st = stats();
    const TQ = world._capTransit || (world._capTransit = []);
    for (let i = TQ.length - 1; i >= 0; i--) { const t = TQ[i]; if (day < t.eta) continue; TQ.splice(i, 1); if (_capComplete(t.from, t.to, t.npc)) log(day, '포로 귀향(도보 이송 도착) — ' + (t.npc.id || '?') + ' → ' + (t.to.name || '?')); }   // ⓪이송 도착
    for (let vi = 0; vi < villages.length; vi++) {
      const hv = villages[vi], e = hv.econ; if (!e || !e.npcs) continue;
      let caps = null; for (const n of e.npcs) { if (n && n.captive) (caps || (caps = [])).push(n); }
      if (!caps) continue;
      const rng = makeRng((((day | 0) * 2654435761) ^ (vi * 97 + 13)) >>> 0);
      for (const npc of caps) {
        const cv = npc.captive; if (!cv) continue;
        if (cv.esc != null) {   // ⓪′귀향 중 — 이송 큐에 없으면(재부팅 유실) 재큐(추상층 정직 복구, 랩엔 없는 서버 보강)
          if (!TQ.some(t => t.npc === npc)) { const home0 = villages.find(v2 => v2 && v2 !== hv && v2.name === cv.home && v2.econ && v2.econ.npcs.length > 0); if (home0) TQ.push({ npc, from: hv, to: home0, eta: day + 1 }); else delete cv.esc; }
          continue;
        }
        if (day - cv.since >= WAR_CAP_ASSIM) {   // ①동화(3년) — 필드 삭제(정식 주민)
          delete npc.captive; st.assimilated = (st.assimilated || 0) + 1;
          log(day, '포로 동화 — ' + (npc.id || '?') + ' ' + hv.name + ' 정식 주민(3년 경과)'); continue;
        }
        const home = villages.find(v2 => v2 && v2 !== hv && v2.name === cv.home && v2.econ && v2.econ.npcs && v2.econ.npcs.length > 0);
        if (!home) continue;   // 고향 소멸 → 잔류(captive 유지·동화 대기 — 도적 합류 후보 아님)
        const hc = centerOf(hv), oc = centerOf(home);
        const dist = Math.hypot(hc.cx - oc.cx, hc.cy - oc.cy);
        const p = WAR_CAP_ESC0 + WAR_CAP_ESC1 * Math.max(0, 1 - dist / WAR_CAP_ESC_D);   // ②탈출 — 가까울수록↑
        if (rng() < p) {
          cv.esc = day; st.escaped = (st.escaped || 0) + 1;
          log(day, '포로 탈출 — ' + (npc.id || '?') + ' ' + hv.name + '→' + cv.home + ' 도보 귀향(거리 ' + dist.toFixed(0) + '·p ' + (p * 100).toFixed(2) + '%)');
          TQ.push({ npc, from: hv, to: home, eta: day + Math.max(1, Math.ceil(dist / WAR_MARCH)) });
        }
      }
      if (day % WAR_CAP_RANSOM_INT === 0) {   // ③몸값(마을 단위·드묾)
        const byHome = new Map();
        for (const npc of caps) { const cv = npc.captive; if (!cv || cv.esc != null) continue; if (!byHome.has(cv.home)) byHome.set(cv.home, []); byHome.get(cv.home).push(npc); }
        for (const [hn, list] of byHome) {
          const home = villages.find(v2 => v2 && v2 !== hv && v2.name === hn && v2.econ && v2.econ.npcs && v2.econ.npcs.length > 0);
          if (!home) continue; const he = home.econ, HN = Math.max(1, he.npcs.length);
          if (_feD(he) / HN <= WAR_CAP_RANSOM_FD) continue;               // 고향 식량 여유(>60일치)만 지불
          if (warGrudge(he, hv.name) >= WAR_CAP_RANSOM_GR) continue;       // 원한 깊으면 지불 거부
          if (rng() >= WAR_CAP_RANSOM_P) continue;
          // ★[T329 ③] 몸값도 **곳간 품목**이다 — `storage.food` 한 칸이 아니라 섭식 정본 순서로 떼고 그 품목 그대로 준다(T295 ③ 문법).
          const m = Math.min(list.length, Math.floor(_feOf(he) / WAR_CAP_RANSOM_FOOD)); if (m < 1) continue;
          _warFoodMove(he, e, m * WAR_CAP_RANSOM_FOOD);
          const hc = centerOf(hv), oc = centerOf(home);
          const dist = Math.hypot(hc.cx - oc.cx, hc.cy - oc.cy);
          for (let k = 0; k < m; k++) { const npc = list[k]; npc.captive.esc = day; st.ransomed = (st.ransomed || 0) + 1; TQ.push({ npc, from: hv, to: home, eta: day + Math.max(1, Math.ceil(dist / WAR_MARCH)) }); }
          log(day, '몸값 — ' + hn + '→' + hv.name + ' 식량 ' + (m * WAR_CAP_RANSOM_FOOD) + ' 지불, 포로 ' + m + '명 도보 귀향');
        }
      }
    }
  }

  // 교전 확정(assault·sortie 공통) — ★무저항 함락 검사 → 호스트 실체 훅(opts.onEngage — 관측자 근접 LiveBattle) → headless.
  //   onEngage가 true(실체 개전·w.phase='battle')면 되먹임·귀환은 실체 경로(war-live onResolved) 소유.
  function _opResolveEngage(w, day, why) {
    const D = w.def && w.def.econ;
    _opSetSiege(w, false, day);   // 개전=봉쇄 해제(전투가 봉쇄를 대체 — 랩 8283 정합)
    if (!D || D.npcs.length < 2) { _warWalkoverOutcome(w.atk, w.def, day, w.casus, w); }
    else {
      if (typeof opts.onEngage === 'function') { let took = false; try { took = !!opts.onEngage(w, day, why); } catch (_) { } if (took && w.phase === 'battle') return; }
      warResolveBattle(w, day);
    }
    w._sortie = false; w.phase = 'return'; w.eta = day + (w.marchDays || 1);
  }

  // headless 전투 판정 + 결과 되먹임(약탈·조공·warKill·노획·원한·트라우마·숙련성장). P1: 포로·방화 제외.
  // ★[P2·3인자 additive] warResolveBattle(w, day, precomputedRes) — 랩 전쟁실험실.html 3인자 분리 이식.
  //   precomputedRes({res,spec}) 있으면(server/war-live 실체 전투가 맵 시간축으로 이미 결판) → headless(runBattleHeadless)
  //     스킵하고 그 결과(runBattleHeadless 반환형 동형 res)로 되먹임만 수행. spec은 방어 veteranRoster 승계용.
  //   precomputedRes 없음(기존 2인자 headless 경로) → 내부 toBattleSpec+runBattleHeadless로 즉시 판정.
  //   ★byte 불변: precomputedRes undefined → 아래 if 조건 거짓 → else 분기 = 기존 2줄과 값·순서 동일(P1 헤드리스 회귀 동일).
  // ★[T1076] 원정 사기 하루 — 호스트가 몸이 먹은 뒤 부른다(r = 짐 비율 0~1 · debt = 몸 평균 빚 · 하루치 단위). 반환 = 새 사기(끔 · 칸 없음 = null)
  function armyMoraleDay(w, r, debt) {
    if (!w || w._mrl == null || !_t1076On()) return null;
    w._mrlEq = ArmyMorale.target(r, debt);   // ★[T1100] 식 = sim/army-morale.js(같은 셈 · 같은 값)
    w._mrl = ArmyMorale.day(w._mrl, r, debt);
    return w._mrl;
  }
  // ★[T1076] 원정 몸이 죽었다(교전 공격 사상 · 굶어 죽음) — 계단: 죽은 몫 × battle-core 제 사상 계수
  function armyMoraleLoss(w, dead) {
    if (!w || w._mrl == null || !_t1076On() || !(dead > 0)) return null;
    w._mrl = ArmyMorale.loss(w._mrl, dead, (w._mrlForce || Math.max(1, w.force || 1)));   // ★[T1100] 식 = sim/army-morale.js
    w._mrlDead = (w._mrlDead || 0) + dead;
    return w._mrl;
  }
  function warResolveBattle(w, day, precomputedRes) {
    const st = stats(), A = w.atk.econ, D = w.def.econ;
    if (!A || !D || A.npcs.length < 2 || D.npcs.length < 2) return;
    const rng = _battleRng(day, w.id);
    const _atkArmy = { composition: w.composition || { champion: 0, dagger: Math.max(1, w.force - (w.warriors || 0)), spear: 0, pike: 0, archer: 0 }, force: w.force, weapQ: (w.weapQ != null ? w.weapQ : (A._weapQ != null ? A._weapQ : _warWEAP_Q_STONE)), atkEcon: A };
    let _spec, _res;
    if (precomputedRes && precomputedRes.res) { _res = precomputedRes.res; _spec = precomputedRes.spec || toBattleSpec(_atkArmy, w.def, { terrain: 'village' }); }   // 맵 LiveBattle: 결과·스펙 승계(전술 스킵)
    else { _spec = toBattleSpec(_atkArmy, w.def, { terrain: 'village' }); _res = runBattleHeadless(_spec, rng); }   // 기존 경로 — precomputedRes undefined면 여기 = P1 byte 불변
    const atkWin = _res.winner === 'A'; st.battle++;
    const loserE = atkWin ? D : A, winnerE = atkWin ? A : D;
    const _atkDead = Math.min(A.npcs.length - 1, Math.max(0, _res.atkDead)), _defDead = Math.min(D.npcs.length - 1, Math.max(0, _res.defDead));
    if (_atkDead > 0) armyMoraleLoss(w, _atkDead);   // ★[T1076] 전사 계단(끔이면 무동작)
    const J = warJustice(A, w.def.name, w.casus);
    // ★[3파 포로 §18] 패자 사상 판정자 35% 기절→포로(warKill 前 분리 — 승자 전장 장악). 기절(후보)분은 사망에서 제외.
    //   승자 편입(warCaptiveIntake)은 warKill '이후' — 자군 사상 주사위가 방금 끌려온 포로를 집지 않게(림보 격리, 랩 수리 계승).
    const _capLoserVil = atkWin ? w.def : w.atk, _capWinnerVil = atkWin ? w.atk : w.def;
    const _capLDead = atkWin ? _defDead : _atkDead;
    const _capWSurv = atkWin ? Math.max(0, _res.atkSurv || 0) : Math.max(0, _res.defSurv || 0);
    const _capRoster = atkWin ? ((_spec && _spec._defComp && _spec._defComp.veteranRoster) || null) : (w._vetRoster || null);
    //   ★[T476] 목표가 도적 소굴(`w.def._den` — 호스트가 세운 어댑터)이면 포로 0 — 도적은 마을 명부로 안 들어가고, 마을 사람도 소굴 명부로 안 간다.
    const _den = !!(w.def && w.def._den);
    const _cap = _den ? { cand: 0, take: [], freed: 0 } : warCapture(_capLoserVil, _capWinnerVil, _capLDead, _capWSurv, J, day, _capRoster, st);
    const atkCas = warKill(A, atkWin ? _atkDead : Math.max(0, _atkDead - _cap.cand), rng), defCas = warKill(D, atkWin ? Math.max(0, _defDead - _cap.cand) : _defDead, rng);
    warCaptiveIntake(_capWinnerVil, _cap.take);
    { const _aSet = new Set(A.npcs); if (w._vetRoster) warVeteranGrowth(A, w._vetRoster.filter(it => _aSet.has(it.npc))); const _dSet = new Set(D.npcs), _dvet = (_spec._defComp && _spec._defComp.veteranRoster) || null; if (_dvet) warVeteranGrowth(D, _dvet.filter(it => _dSet.has(it.npc))); }
    w.atk.pop = A.npcs.length; w.def.pop = D.npcs.length;
    w._packSurv = Math.max(0, _res.atkSurv || 0);   // ★[T295 ②] 전사자 몫은 안 돌아온다(들고 있던 것) — 환급은 생존 비율만큼

    const lc = atkWin ? defCas : atkCas, wc = atkWin ? atkCas : defCas;
    A._warFatigue = (A._warFatigue || 0) + atkCas * WAR_FAT_CAS; D._warFatigue = (D._warFatigue || 0) + defCas * WAR_FAT_CAS;
    warAddGrudge(D, w.atk.name, WAR_GRUDGE_UP + defCas * WAR_GRUDGE_CAS);
    st.cas += lc + wc;
    let outcome = '격퇴';
    if (atkWin) {
      st.atkWin++; warAddTrauma(A, w.def.name, -0.4);
      const loot = _warLootMove((precomputedRes && (precomputedRes.res || precomputedRes.bodies)) ? w : null, D, A, Math.max(0, _feOf(D)) * (WAR_J_LOOT0 + WAR_J_LOOT1 * J), 'battle'); st.loot++;   // ★[T466] 실체 교전만(헤드리스 결판은 몸이 없다 — 종전)   // ★[T295 ③] outcome = '약탈곡물' + loot.toFixed(0) + '(J ' + J.toFixed(2) + ')';
      for (const pg of ['tigerhide', 'hide', 'bronze', 'jade']) { if (D.storage[pg] > 0) { const t = D.storage[pg] * WAR_LOOT_PREST * (WAR_J_PREST0 + WAR_J_PREST1 * J); D.storage[pg] -= t; A.storage[pg] = (A.storage[pg] || 0) + t; } }
      if (w.casus === 'feud') { warAddGrudge(A, w.def.name, -1); outcome += ' +원한해소'; }
      else if (w.casus === 'territory') { A._terrSat = day + 720; outcome += ' +경계양보(2년)'; }
      else if (w.casus === 'trade' && D.npcs.length > 4) { _addTribute(w.def, w.atk, day); outcome += ' +조공' + WAR_TRIB_YRS + '년'; }
      if (J < WAR_REP_TH) { A._warFatigue = (A._warFatigue || 0) + (WAR_REP_TH - J) * WAR_J_FAT; outcome += ' [불의전 피로]'; }
    } else { st.defWin++; warAddTrauma(A, w.def.name, WAR_TRAUMA_UP); A._warCaution = Math.min(1, (A._warCaution || 0) + 0.5); }
    if (!_den) warThirdPartyRep(w.atk, w.def, J, day);   // ★[T476] 소굴 토벌엔 관전 마을의 평판 소문이 없다
    { const _ls = atkWin ? _res.defStart : _res.atkStart, _ld = atkWin ? _defDead : _atkDead; const _rn = atkWin ? (_res.routB || 0) : (_res.routA || 0), _rm = atkWin ? _res.routMrlB : _res.routMrlA; const _w0 = winnerE.storage.weapon; const _bodyLose = !atkWin && w._arms && !w._arms.done && w._armsOnBodies; const _wf = _bodyLose ? null : warWeaponFlow(winnerE, loserE, _ls, _ld, _rn, _rm, st, (!atkWin && w._arms) ? w._arms : undefined); if (_bodyLose) outcome += ' +전장 더미(몸 짐)'; if (_wf && atkWin && _wf.gain > 0 && w._arms && !w._arms.done && w._armsOnBodies && _lootBodyOn()) { winnerE.storage.weapon = _w0 || 0; w._arms.weapon += _wf.gain; w._arms.loot = (w._arms.loot || 0) + _wf.gain; st.lootBody = (st.lootBody || 0) + _wf.gain; } if (_wf) outcome += ' +노획' + _wf.gain.toFixed(1) + (_wf.qUp ? '·품질↑' + _wf.newQ.toFixed(2) : ''); if (w._arms) _syncArmsToEcon(w.atk); }   // ★[T764] 짐에서 빠진 몫을 거울에(끔 = 칸 없음)
    // ★[3파 포로] 화면 층 인계 스태시 — villages._warOnResolved가 패자측 사상 표본 pid 일부를 호송 실체로 전환(승자 마을 이관).
    if (_cap.take.length || _cap.freed) {
      w._capResolve = { side: atkWin ? 'B' : 'A', npcs: _cap.take.slice(), freedN: _cap.freed, day };
      outcome += ' +포로' + _cap.take.length + '명' + (_cap.freed ? '(방면' + _cap.freed + ')' : '') + '[후보' + _cap.cand + '·J' + J.toFixed(2) + '·호송상한' + Math.floor(_capWSurv * WAR_CAP_ESCORT) + ']';
      log(day, '포로 ' + _cap.take.length + '명 ' + _capLoserVil.name + '→' + _capWinnerVil.name + (_cap.freed ? ' · 방면 ' + _cap.freed + '명(상한 초과 — 그 자리 해제·귀향)' : '') + ' — 승자 귀환에 호송(도보)');
    }
    log(day, '전투 ' + w.atk.name + ' vs ' + w.def.name + '[' + w.casus + '] → ' + (atkWin ? '공격승' : '방어승') + ' 사상 공' + atkCas + '·방' + defCas + ' [전술 공' + _res.atkStart + '→' + _res.atkSurv + ' 방' + _res.defStart + '→' + _res.defSurv + ' ' + _res.ticks + '틱] · ' + outcome);
    return { winner: atkWin ? 'A' : 'B', atkCas, defCas, loot: st.loot };   // ★[T476] 호출측(소굴 토벌)이 표본 몸에 사상을 옮긴다 — 종전 호출은 반환을 안 읽는다
  }


  // ═══════════ 일일 driver (전쟁실험실 warDaily 의 econ·headless 경로) ═══════════
  function daily(day) {
    const st = stats();
    const rng = makeRng(hash2(baseSeed, day | 0));   // 이 날의 결정론 rng(재부팅 안전 — day만 있으면 재현)
    // 1) 무기 숙련 성장(전사 상비 훈련·전 npc _ws* lazy 초기화) + 원한·트라우마·개전신중·전쟁피로 감쇠 + 목책 방어투자 + 원한최고 캐시
    for (const vil of villages) {
      const e = vil.econ; if (!e) continue;
      warTickWeaponSkills(e);
      if (e._grudge) for (const k in e._grudge) { const nv = e._grudge[k] * WAR_GRUDGE_DK; if (nv < 0.01) delete e._grudge[k]; else e._grudge[k] = nv; }
      if (e._warTrauma) for (const k in e._warTrauma) { const nv = e._warTrauma[k] * WAR_TRAUMA_DK; if (nv < 0.01) delete e._warTrauma[k]; else e._warTrauma[k] = nv; }
      if (e._warCaution) e._warCaution *= 0.99;
      if (e._warFatigue) e._warFatigue *= WAR_FAT_DK;
      let mx = 0, mv = 0; if (e._grudge) for (const k in e._grudge) { const g = e._grudge[k]; if (g > mx) mx = g; if (g > mv && k.charCodeAt(0) !== 1) mv = g; } e._grudgeMax = mv;   // ★[T1494 · T1447 회부 7] 호전 가중(T1187)은 마을끼리 원한만 — 사람 열쇠(U+0001 · server/grudge.js)는 안 센다(사람 원한이 없으면 mv = mx · 종전 값) · 목책은 종전 그대로(mx)
      if (Math.max(e._banditRisk || 0, mx) > 0.35 && (e.storage.wood || 0) > WAR_PAL_WOOD && (e._palisade || 0) < WAR_PAL_MAX) { e.storage.wood -= WAR_PAL_WOOD; e._palisade = Math.min(WAR_PAL_MAX, (e._palisade || 0) + 0.12); st.palisade++; log(day, vil.name + ' 목책 증축(방어+' + ((e._palisade * 100) | 0) + '%)'); }
    }
    // 2) 조공 징수(90일마다 곳간 8%)
    for (let i = TRIBUTES.length - 1; i >= 0; i--) {
      const t = TRIBUTES[i]; if (day >= t.until) { TRIBUTES.splice(i, 1); _syncTribToEcon(t.payer); continue; }
      if (day >= t.next) { const P = t.payer.econ, Q = t.payee.econ; if (P && Q) { const _want = Math.max(0, _feOf(P)) * WAR_TRIB_RATE; if (_want > 1) { const take = _warFoodMove(P, Q, _want);   /* ★[T295 ③] */ { const K = _t1625Of(P); if (K) { const T = K.carry(P); K.hand(P, K.carry(Q), 'tribute'); K.hand(Q, T, 'tribute'); } }   /* ★[T1626] 켬 = 조공 나른 날 두 마을이 아는 것을 나눈다(끔 = 무동작) */ t.next = day + WAR_TRIB_INT; st.tribute++; if (_feD(P) / Math.max(1, P.npcs.length) > WAR_FOOD_RICH * 0.7) { warAddGrudge(Q, t.payer.name, WAR_GRUDGE_UP); TRIBUTES.splice(i, 1); _syncTribToEcon(t.payer); log(day, t.payer.name + ' 조공 거부(회복) → ' + t.payee.name + ' 원한'); } else { _syncTribToEcon(t.payer); log(day, '조공 ' + t.payer.name + '→' + t.payee.name + ' 곡물' + take.toFixed(0)); } } } }
    }
    // 2.5) ★[3파 포로] 일일 처리(동화·탈출·몸값·이송 — 포로 0이면 사실상 no-op·랩 warDaily 위치 정합)
    warCaptiveDaily(day);
    // 3) 행군→(eta 도달=링 도착)→★[2파 작전층] camp 결단 상태기계→귀환→동원 해제.
    //    ★자동 개전 폐지: 도착 ≠ 개전(결단이 연다). ★[T329] 옛 `WAR_OPS=0` 폴백(도착 즉시 headless)은 제거.
    for (let i = WARS.length - 1; i >= 0; i--) {
      const w = WARS[i];
      if (w.phase === 'march') {
        if (w.op == null) w.op = 'march';   // 방어적(훅 경로·구 객체)
        if (w.op === 'march') {
          _packTick(w, day);   // ★[T295 ②] 행군에도 먹는다(한 적재 — 행군분이 팩 안에 있다) · ★[T423] 짐이면 몸이 먹는다
          if (day < w.eta) continue;   // 행군 중
          w.op = 'camp'; w._arriveDay = day;
          if (w._t1625K) { const K = _t1625Of(w.def.econ); if (K) { K.hand(w.def.econ, w._t1625K, 'war'); w._t1625B = K.carry(w.def.econ); } }   // ★[T1626] 켬 = 원정군이 닿은 날 — 맞은 마을이 든 소식을 듣고 · 원정군이 맞은 마을 소식을 든다(끔 = 칸 없음 = 무동작)
          log(day, w.atk.name + ' → ' + w.def.name + ' 앞 도착(포위 결정 링) — 주둔·결단');
        } else if (w.op === 'camp' || w.op === 'siege') {
          _packTick(w, day);   // camp/siege 1일 = 군량 팩 1일분 소모 · ★[T423] 짐이면 몸이 먹는다
          const e = w.atk.econ; if (e && e._warMobUntil) e._warMobUntil = Math.max(e._warMobUntil, day + (w.marchDays || 1) + 1);   // 원정 지속=동원 생산감소 지속(귀환 여유 포함)
        }
        _opDefenseDaily(w, day);                                        // 방어 3택(응전/버티기·히스테리시스 2일) + sortie 결단
        if (w._sortie && w.phase === 'march') { _opResolveEngage(w, day, 'sortie'); continue; }   // 방어 출격 → 교전(방어 결단으로만 열리는 전투)
        if (w.op === 'siege' && _opCheckSurrender(w, day)) continue;    // 무혈 항복 → 귀환 전환됨
        _opNpcDecide(w, day);                                           // 공격 결단(assault/siege/withdraw)
        if (w.op === 'assault' && w.phase === 'march') _opResolveEngage(w, day, 'assault');
      }
      else if (w.phase === 'battle') {   /* ★[P2 LOD] 실체 전투(server/war-live) 진행 중 — 상태머신이 판정·되먹임(warResolveBattle 3인자)·귀환 전환 담당. daily 관여 안 함(랩 warDaily 정합). */
        //   ★[T886] 교전 날에도 짐이 먹는다(T423 ⓐ 남은 칸) — 짐이 몸에 실린 원정만(`_packOnBodies` · 호스트가 몸 수만큼 준다 · 같은 `_packTick` 문).
        //     장부 원정(몸 없음 · noArmy)과 손잡이 끔은 종전대로 교전 중 시계를 멈춘다.
        if (_rationActOn() && w._packOnBodies) _packTick(w, day);
      }
      else {
        // 귀환 중 — 도착까지도 먹는다. 닿으면 ★[T295 ②] **환급 한 곳**(넷 다 이 문을 지난다) + 징발 해제.
        if (day < w.eta) { _packTick(w, day); continue; }
        const e = w.atk.econ;
        if (w._t1625B) { const K = _t1625Of(e); if (K) K.hand(e, w._t1625B, 'war'); }   // ★[T1626] 켬 = 원정군이 돌아온 날 — 집이 든 소식을 듣는다(끔 = 칸 없음 = 무동작)
        const _back = w._packOnBodies ? _rationLayDownAll(w) : warRationRefund(w, 'return');   // ★[T423] 짐이면 몸이 내려놓는다(같은 `_warFoodGive` 문)
        //   ★[T811] 무기가 몸 짐에 실렸으면(호스트가 `_armsOnBodies` 를 단 원정만 · 끔이면 칸이 없다 = 이 줄 무동작) 장부 도착에 몸 짐을 거둔다 —
        //     곳간에 서는 수는 장부(`w._arms.weapon`) 그대로다(몸 짐은 그 거울 · 결정론 — 몸 자리와 무관).
        const _armsBody = (w._armsOnBodies && typeof opts.armsCollect === 'function') ? (() => { try { return opts.armsCollect(w); } catch (_) { return null; } })() : null;
        const _armsBack = warArmsReturn(w);   // ★[T403] 무기 반납(끔이면 0)
        const _rel = warDraftReleaseWar(w);
        if (e) { e._warMobUntil = 0; e._warMobFrac = 0; }
        if (_back > 0 || _rel > 0) log(day, w.atk.name + ' 귀환 — 군량 잔량 ' + _back.toFixed(0) + ' 곳간 복귀 · 징발 해제 ' + _rel + '명');
        if (w._rationBook) { const b = w._rationBook; log(day, w.atk.name + ' 짐 장부 — 적재 ' + b.load.toFixed(1) + (b.pickFE ? ' + 길에서 딴 ' + b.pickFE.toFixed(1) : '') + ((b.lootG || b.lootP) ? ' + 노획 ' + ((b.lootG || 0) + (b.lootP || 0)).toFixed(1) : '') + ' = 장부 ' + b.ledgerEaten.toFixed(1) + ' + 몸이 먹음 ' + b.eaten.toFixed(1) + ' + 내려놓음 ' + b.back.toFixed(1) + ' + 드랍 ' + b.drop.toFixed(1)); }
        if (w._arms) log(day, w.atk.name + ' 귀환 — 무기 반납 ' + _armsBack + '/' + w._arms.out + '(민병 ' + w._arms.militia + ')' + (_armsBody != null ? ' · 몸 짐 ' + (+_armsBody).toFixed(3) : '') + (w._arms.loot ? ' · 노획 ' + w._arms.loot.toFixed(3) : ''));
        WARS.splice(i, 1);
        if (w._arms) _syncArmsToEcon(w.atk);   // ★[T764] 반납 뒤 거울(그 마을의 다른 원정 짐만 남는다)
      }
    }
    // 4) 원한 교역제재 발행(원한>문턱 상대 교역 기피)
    grudgeBlockSweep(day);
    // 5) 개전 명분 평가 — WAR_MIN_DAY 이후, 농번기 억제
    if (day >= WAR_MIN_DAY) {
    const mo = lMonth(day), seasonMul = (mo >= 4 && mo <= 8) ? 0.12 : 1;
    for (const V of villages) {
      const e = V.econ; if (!e || e.npcs.length < 6 || day < (e._warCd || 0) || WARS.some(w => w.atk === V) || (e._warFatigue || 0) > WAR_FAT_GATE) continue;
      const c = e.counts || {}, warriors = Math.round(c.warrior || 0), NV = e.npcs.length, fdV = _feD(e) / NV, prV = (e.lastStats && e.lastStats.prestige) || 0;
      if (warriors < 1) continue;
      const mb = e._expandMBMC ? e._expandMBMC.mb : 0, mc = e._expandMBMC ? e._expandMBMC.mc : 1;
      const Vc = centerOf(V);
      let best = null, bestU = 0;
      for (const U of villages) {
        if (U === V || !U.econ || U.econ.npcs.length < 3) continue;
        const eu = U.econ, NU = eu.npcs.length, Uc = centerOf(U), d = Math.hypot(Vc.cx - Uc.cx, Vc.cy - Uc.cy); if (d > WAR_RANGE) continue;
        const fdU = _feD(eu) / NU, prU = (eu.lastStats && eu.lastStats.prestige) || 0, gr = warGrudge(e, U.name);
        let casus = null, raw = 0;
        if (fdV < WAR_FOOD_CRISIS && fdU > WAR_FOOD_RICH) { casus = 'trade'; raw = _feD(eu) * WAR_LOOT / NV * (1 + gr); }
        if (mb > mc * 1.15 && day > (e._terrSat || 0) && d < warTerrR(V) + warTerrR(U) + 180) { const u = (mb - mc) * 0.05 * (1 + gr); if (u > raw) { casus = 'territory'; raw = u; } }
        if (fdV > WAR_FOOD_RICH && warriors >= 2 && prU > prV + 0.15) { const u = (prU - prV) * 8 * (1 + gr); if (u > raw) { casus = 'prestige'; raw = u; } }
        if (gr > WAR_FEUD_TH) { const u = gr * 16; if (u > raw) { casus = 'feud'; raw = u; } }
        if (!casus) continue;
        raw += NU * WAR_CAS_BASE * WAR_CAP_FRAC * warJustice(e, U.name, casus) * WAR_CAP_EU;
        const plan = _warNpcMobPlan(V, U, casus, d, day);
        if (!plan || !plan.viable) continue;
        const force = plan.forceCount;
        const pWin = plan.pWin * (1 - 0.6 * warTrauma(e, U.name)) * (1 - 0.4 * (e._warCaution || 0));
        const EU = pWin * raw - (1 - pWin) * force * WAR_CAS_W;
        if (EU > bestU) { bestU = EU; best = { U, casus, d }; }
      }
      if (best && bestU > WAR_UTIL_TH && rng() < 0.05 * seasonMul) warMobilize(V, best.U, best.casus, best.d, day);
    }
    }
    // 6) ★[T295 ①] 동원 생산정지(`_laborMul`) 재계산 없음 — 생산은 징발된 사람이 빠져서 준다(`_warDraft` 한 줄).
    //    ★[T329] 봉쇄(`_siegeBlock`) 재계산도 없앴다 — 마을이 겪는 것은 **위협 T**(호스트가 매일·군대 이동마다 쓴다)다.
    st.active = WARS.length; st.tributes = TRIBUTES.length;
  }

  // 재부팅 복원 — 각 econ._warTribOut(serializeEcon 영속분) 에서 world TRIBUTES 재구성(payee 이름→래퍼).
  function rebuildFromEcon() {
    TRIBUTES.length = 0;
    const byName = new Map(villages.map(v => [v.name, v]));
    for (const vil of villages) { const e = vil.econ; if (!e || !Array.isArray(e._warTribOut)) continue; for (const t of e._warTribOut) { const payee = byName.get(t.payee); if (payee) TRIBUTES.push({ payer: vil, payee, until: t.until, next: t.next }); } }
    // ★★[T764] 원정 짐의 무기 — 진행 중 전쟁은 안 실렸다(T742 회부 1). 거울(`_warArmsOut` — T403 켬이 남긴 칸)에서 지금 짐이 쥔 몫을 뺀 나머지를
    //   곳간에 내려놓는다(원정이 끝났다 — 무기는 그 마을 것이다 · 소멸 0 · 새 수 0). 칸이 없으면(끔으로만 돈 세계) 한 줄도 안 돈다.
    //   손잡이가 아니라 **칸**을 본다 — 켬으로 저장하고 끔으로 다시 떠도 반출분이 곳간으로 돌아온다.
    for (const vil of villages) {
      const e = vil.econ; if (!e || !(e._warArmsOut > 0)) continue;
      let held = 0; for (const w of WARS) if (w.atk === vil && w._arms && !w._arms.done) held += Math.max(0, w._arms.weapon || 0);
      const back = Math.max(0, e._warArmsOut - held);
      if (back > 0 && e.storage) e.storage.weapon = (e.storage.weapon || 0) + back;
      if (held > 0) e._warArmsOut = held; else _t862DropArms(e);
      if (back > 0) log(world.day || 0, vil.name + ' 다시 뜸 — 원정 짐 무기 ' + back + ' 곳간에(진행 중 전쟁은 안 실린다)');
    }
    return TRIBUTES.length;
  }

  return {
    daily, stats, conscript, warMobilize, _warNpcMobPlan, warResolveBattle, toBattleSpec,
    grudgeBlockSweep, rebuildFromEcon, warTickWeaponSkills: (e) => warTickWeaponSkills(e),
    // ★[2파 작전층] 게이트·프로브 접점(호스트 villages.js가 OPS_ON으로 P3 게이팅)
    OPS_ON: true, _opNpcDecide, _opCheckSurrender, _opDefenseDaily, _warWalkoverOutcome, _opDoSurrender, _opSetSiege, _opPackLoad, _opPackRefund,
    // ★[T295] 동원의 대가 — 결속(pid 정본) · 군량 환급 한 곳. 호스트(server/villages.js)와 하네스가 이 문만 쓴다.
    warDraftBind, warDraftFill, warDraftReleasePid, warDraftReleaseWar, warDraftCount, warRationRefund,
    armyMoraleDay, armyMoraleLoss, T1076_ON: _t1076On, T1076_DEBT_DAYS,   // ★[T1076] 원정 사기 평형 — 호스트(server/villages.js)와 하네스가 이 문만 쓴다
    packSplit, bodyEat, bagFE, rationLayDown, rationActOn: _rationActOn,
    rationLeave,   // ★[T1094 문 6] 못 진 군량을 집 곳간에 남긴다(호스트가 몸에 실을 때 · 내려놓기 그 문)
    lootGive, lootActOn: _lootActOn, warLog: (day, m) => log(day, m),   // ★[T466] 약탈 = 행위(손잡이 끔 · 끔이면 호스트 훅을 안 부른다)   // ★[T423] 짐이 먹는다(손잡이 끔이면 packSplit 이 null)
    syncArmsMirror: (vil) => _syncArmsToEcon(vil),   // ★[T857] 호스트가 결판 자리에서 장부를 움직인 뒤 거울을 다시 센다(같은 함수 · 사본 0)
    weaponGive,   // ★[T857] 이긴 방어 몸이 결판 자리 더미를 주워 곳간에(결판 흐름의 그 문 · 사본 0)
    _rationLayDownAll,   // ★[T748] 귀환 도착 내려놓기 — 하네스(`test-moment-lot` ⑨)가 **이 함수**를 그대로 부른다(몸 짐 레코드째 · 사본 0)
    // ★[3파 포로] 접점
    CAP_ON: WAR_CAP_ON, warCaptiveDaily,
    get WARS() { return WARS; }, get TRIBUTES() { return TRIBUTES; },
  };
}

// ═══════════ 노출 (battle-core 패턴) ═══════════
const WarCore = {
  // 상수
  WAR_MIN_DAY, WAR_GRUDGE_UP, WAR_GRUDGE_CAS, WAR_GRUDGE_DK, WAR_FEUD_TH, WAR_FAT_CAS, WAR_FAT_DK, WAR_FAT_GATE, WAR_CD,
  WAR_CAS_W, WAR_UTIL_TH, WAR_TRAUMA_UP, WAR_TRAUMA_DK, WAR_AUX_MULT, WAR_MARCH, WAR_FOOD_CRISIS, WAR_FOOD_RICH, WAR_RANGE,
  WAR_LEVY, WAR_RAID_MIN, WAR_RATION, WAR_CAS_BASE, WAR_LOOT, WAR_LOOT_PREST, WAR_TRIB_YRS, WAR_TRIB_RATE, WAR_TRIB_INT,
  WAR_PAL_WOOD, WAR_PAL_MAX, WAR_J_CASUS, WAR_J_LOOT0, WAR_J_LOOT1, WAR_J_PREST0, WAR_J_PREST1, WAR_J_BURN, WAR_J_FAT,
  WAR_REP_TH, WAR_REP_K, WAR_GRUDGE_BLOCK_TH, WAR_SALV_DEAD, WAR_SALV_DESERT, WAR_DESERT_P0, WAR_DESERT_PM,
  WAR_BRONZE_WEAPQ_TH, WAR_BRONZE_WEAPQ_CAP, LEVY_SPEAR_FRAC, LEVY_PIKE_FRAC, WAR_MAX_ARMY, WAR_ENGAGE_MAX,
  WAR_DEF_ENGAGE_RATIO, WAR_DEF_ENGAGE_MIN, WAR_BATTLE_DT, WAR_BATTLE_MAXTICK, WAR_CASUS_MOB, WAR_HOME_KEEP_FRAC,
  WAR_HOME_KEEP_WAR, WAR_SUPPLY_DIST_K, WAR_MOB_ODDS_MIN, WAR_CAP_EU, WAR_CAP_FRAC,
  WAR_WSKILL_MAX, WAR_WS_INIT, WAR_WS_INIT_DEF, WAR_WS_TRAIN, WAR_WS_VET_GAIN,
  // ★[2파 작전층 §15] 상수·정찰 근사(pure)
  WAR_SIEGE_PACK, WAR_PACK_CRIT, WAR_ASSAULT_ODDS, WAR_GAMBLE_ODDS, WAR_HOLD_GAMBLE, WAR_SORTIE_ODDS,
  WAR_DEF_RESPOND_ODDS, WAR_SURR_FOODD, WAR_SURR_ODDS, WAR_DEF_HYST,
  _opDefEff, _opAtkOdds, _opDefOdds, _opDefEstPack, _opAmmoShare, T1168_AMMO_ON: _t1168AmmoOn,
  // ★[3파 포로 §18] 상수·pure
  WAR_CAP_ESCORT, WAR_CAP_ASSIM, WAR_CAP_ESC0, WAR_CAP_ESC1, WAR_CAP_ESC_D,
  WAR_CAP_RANSOM_INT, WAR_CAP_RANSOM_P, WAR_CAP_RANSOM_FOOD, WAR_CAP_RANSOM_FD, WAR_CAP_RANSOM_GR, WAR_CAP_ON,
  warCapture, warCaptiveIntake, _capComplete,
  // RNG·달력
  makeRng, hash2, lMonth,
  // 무기 숙련(pure)
  _warEnsureWSkills, warNPCWSkill, warJobWeaponType, warTickWeaponSkills, warVeteranGrowth, warSlingerCapByStone,
  // 편성·전투(pure)
  _warBronzeCapable, _warConscriptIndividual, _warConscriptAggregate, conscript, _warDefReadEng, _warDefForce, _warDefSeen, _warCompTotal, _warScaleComp, toBattleSpec, runBattleHeadless, warChampSlots,   // ★[T1449] warChampSlots
  // 원한·명분·노획(pure — econ 입력)
  warFE, warGrudge, warAddGrudge, warTrauma, warAddTrauma, warJustice, warWeaponFlow,
  // ★[T403] 무기 반출/반납 장부(손잡이 `T403_ARMS_LEDGER` · 끔 = null/0)
  warArmsOut, warArmsReturn, weaponGive,
  // ★[T732] 곳간 로트 장부 훅(서버 켬일 때만 꽂는다 · 랩·CLI·브라우저는 안 꽂는다 = 무동작)
  setLotHook,
  // 팩토리
  createWar,
};
root.WarCore = WarCore;
if (typeof module !== 'undefined' && module.exports) module.exports = WarCore;

})(typeof window !== 'undefined' ? window : globalThis);
