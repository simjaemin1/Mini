// === server/onboarding.js — 온보딩 v2 "나루터에서 온 이방인" ===================
//
// ★설계 정본: `설계_게임성_사건레이어_TODO.md` §9 [재민 확정 2026-08-25] ·
//   실행 지시 [재민 확정 2026-09-01]. 이 파일이 하는 일은 **넷뿐**이다:
//     ① 마을별 **도착 지점** 산출(51마을 전수 · 결정론)
//     ② 시작 화면이 읽을 **마을 목록**(성격·규모·근황·혼잡도·추천)
//     ③ 30분 대본의 **상태 기계**(첫 의뢰 · 누적 기여 · 빈터 권리 · 하루 정산)
//     ④ 마을 어귀의 **빈터 구역** 판정(기존 클레임 규칙에 게이트 하나)
//
// ─────────────────────────────────────────────────────────────────────────────
// ★★제1 규약: **여기서 새로 계산하는 산수는 없다.**
//   · 도착 지점은 `village-layout.js` 의 **정본 함수**(`axisAt`·`nearestBank`)와
//     `villages.js` 가 이미 내려 주는 **영토 경계**(clientVillages `b`)에서 유도한다.
//   · 마을 성격은 econ 직업 분포(`lifeDebug().econCounts`)를 **읽기만** 한다.
//   · 첫 의뢰는 **게시판 생성기가 실제로 낸 의뢰**에서 고른다 — 새 품목 축을 만들지 않는다.
//   · 보상은 그 의뢰의 보상 그대로다 — **아이템 수도꼭지를 새로 열지 않는다**(B-1 물리 상한 캐논).
//     "납품 → 밥"은 **먹을 것으로 갚는 의뢰를 첫 의뢰로 고르는 것**으로 성립시킨다.
//
// ★★제2 규약: **누적 기여 계량기는 하나다.**
//   빈터 권리(이 배치)와 마을 소속·곳간 인출(T11)이 **같은 카운터**를 쓴다. 새 축 금지.
//
// ★★제3 규약: **대본 상태는 존 로컬 DB 에 산다.**
//   왜 central 플레이어 레코드가 아닌가: 대본은 **이 세계의 마을**에 매인 상태이고
//   (start_vid·기여·빈터 권리 전부 vid 를 가리킨다), central 은 존을 넘는 신원 정본이다.
//   존 로컬에 두면 zone.js 의 저장 경로를 한 줄도 안 건드리고 재접속·재기동을 넘는다.
//   ⚠테이블은 이 파일이 스스로 만든다(`CREATE TABLE IF NOT EXISTS`) — `zone-local-db.js` 무수정.
//
// ★★제4 규약: **화살표·마커·팝업 금지**(§9.5). 안내는 촌장 대사와 도착 방향뿐이다.
'use strict';

const path = require('path');
const VillageLayout = require('./village-layout');

const SZ = 32;                                   // 셀 → 픽셀(프로젝트 공통)
const _num = (n, d) => { const x = parseFloat(process.env[n] != null ? process.env[n] : ''); return isFinite(x) ? x : d; };

// ★★[T2442 2026-12-29 · ★재민 판정 139 「어느 마을 부탁이든 하나」] 빈터 권리는 부탁 하나 또는 집터 재료 한 번으로 열린다 — 손잡이 `T2442_LOT_ONE`(켬 기본 · `=0` = 종전 합 셋).
//   ⓐ 어느 마을 부탁이든 하나를 다 채움(`LOT_AFTER` 기본 1 — 환경의 `ONB_LOT_AFTER` 가 이긴다) ⓑ 받아들여진 집터 재료 한 번(단계가 다 안 차도 — 기여 +1 은 종전대로 `done` 일 때만).
//   열리는 것은 언제나 **시작 마을** 어귀 빈터 하나다(`vacantLotAllows` 무변). 곳간에 넣기는 안 연다. `T1341` 켬(빈터 선물 없음)이면 이 층은 무동작.
const T2442 = process.env.T2442_LOT_ONE !== '0';
const CFG = {
  // ── 도착 ────────────────────────────────────────────────────────────────────
  ARRIVE_OUT: _num('ONB_ARRIVE_OUT', 2),         // 어귀 경계에서 바깥으로 이 셀만큼(마을 앞에 선다)
  ARRIVE_SEARCH: _num('ONB_ARRIVE_SEARCH', 8),   // 막힌 칸이면 이 반경까지 나선 탐색
  GATE_MIN_CELLS: _num('ONB_GATE_MIN_CELLS', 10),  // 어귀는 중심에서 최소 이만큼(셀) — 걸어 들어갈 거리
  GATE_MIN_FRAC: _num('ONB_GATE_MIN_FRAC', 0.45),  // 또는 경계 최대 반경의 이 비율(둘 중 큰 쪽)
  REACH_CAP: _num('ONB_REACH_CAP', 40000),       // 도달성 BFS 방문 셀 상한(안전판)
  // ── 신체 시작값(§9.4 "걷는 동안 허기 1단계") ────────────────────────────────
  //   ★값의 근거: `body.js` 의 허기 1단계 경계는 심각도 0.45(회복 곡선 y=0.95 지점) +
  //     히스테리시스 0.04 = **0.49** → 눈금 51. 감쇠는 100→0 이 2,880초(상태 의존)라
  //     56 에서 출발하면 **2~3분 걸으면 아이콘이 뜬다**. 그게 §9.4 의 "0~3분"이다.
  //   ⚠신체 정본(body.js)은 한 줄도 안 건드린다 — 시작값을 여기서 한 번 세팅할 뿐이다.
  START_HUNGER: _num('ONB_START_HUNGER', 56),
  START_THIRST: _num('ONB_START_THIRST', 92),    // 갈증은 넉넉히(첫 1분에 잔소리 금지)
  // ── 대본 ────────────────────────────────────────────────────────────────────
  LOT_AFTER: _num('ONB_LOT_AFTER', T2442 ? 1 : 3),   // 누적 의뢰 N회 완수 → 빈터 권리(★[T2442] 켬 1 · 끔 3)
  VACANT_R: _num('ONB_VACANT_R', 10),            // 빈터 구역 반경(셀) — 중심은 도착 지점
  RECOMMEND_POP: _num('ONB_RECOMMEND_POP', 8),   // 추천 최소 인구(사람이 없는 마을엔 소식도 없다)
  // ── 배경 굽기 트리클(아래 `_warmStep` 주석) ─────────────────────────────────
  WARM_DUTY: _num('ONB_WARM_DUTY', 4),           // 한 마을을 굽는 데 쓴 시간의 이 배만큼 쉰다(점유율 ≈ 1/(1+배))
  WARM_MIN_GAP: _num('ONB_WARM_MIN_GAP', 40),    // 최소 쉼(ms)
  WARM_MAX_GAP: _num('ONB_WARM_MAX_GAP', 1500),  // 최대 쉼(ms)
};

// 주입되는 것들 — 전부 zone.js 가 이미 갖고 있는 **정본**이다(사본 금지).
let H = null;   // { SimVillages, terrain, ZONE, ZONE_ID, db, send, players, Events, isSeaTileLocal, foodItems, playerCount, gameDay }
let _ready = false;

// ★되돌리기 손잡이 — `ONB_ENABLE=0` 이면 이 층 전체가 no-op 이다(스폰·메시지·클레임 게이트 전부).
//   채택값은 켜짐. A/B 재현 규약(`lab-wiring-check [A2]` 정신)과 같은 결이고,
//   원인 가르기(“이 층이 범인인가”)를 한 줄로 할 수 있게 한다.
const ENABLED = process.env.ONB_ENABLE !== '0';
// ★★[T1086 2026-11-02 · ★재민 11-01 "마을 가입과 개인 사유지 건설은 강하게 유도" · 카드 "첫 의뢰 뒤 바로"]
//   손잡이 `T1086_FIRST_JOIN` — 켬 기본 후보(`'0'` 만 끔 · 끔이면 종전 K-2 그대로: 빈터 = 누적 기여 `LOT_AFTER` · 소속 = `MEMBER_N` · 이 층의 말 · 메시지 칸 무변).
//   켬이면 **시작 마을의 의뢰 하나를 다 채운 순간**(첫 의뢰 · 장부의 `done`) 대본의 다음 두 단계가 바로 선다 —
//     ⓐ 빈터 권리(`lot_ok`) ⓑ 마을 사람 권함(`membership.offerFirst` — 권함 자리만 · 받아들이면 `membership.firstJoinChat` 이 앉힌다).
//   ★새 수 0 — 문은 "그 마을 의뢰 하나를 다 채웠다"(`done`)와 "시작 마을"(대본 상태 `start_vid`)뿐이다. 계량기는 그대로 하나(`contrib`).
//   ★다른 마을에 드는 문은 종전 K-2(`MEMBER_N`) 그대로다 — 이 층은 대본(시작 마을)만 앞당긴다.
// ★★[T2444 2026-12-29 · PM 카드] 마을이 자라며 밭 · 마당이 어귀 빈터를 다 덮으면 빈터가 가까운 빈 들로 옮긴다 — 손잡이 `T2444_LOT_MOVE`(켬 기본 · `=0` = 종전 답 글자 그대로). 자리를 고르는 쪽은 `zone.js` `_t2444*`.
const T2444 = process.env.T2444_LOT_MOVE !== '0';
const T1086 = process.env.T1086_FIRST_JOIN !== '0';
// ★★[T1204 2026-11-07 · ★재민 11-07 문 29 ⓑ "그러자 b"] 「지금 할 일」 칸이 화살 대신 **글로** 방위 · 걸음을 말한다 — 손잡이 `T1204_NOW_WORDS`(켬 기본 · `=0` = 종전 화살).
//   서버가 하는 일은 쉼터 자리 한 칸을 싣는 것뿐이다 — 좌표는 정본 하나(`SimVillages.shelterOf` · 설 자리 = 문 앞)를 부른다(자리를 다시 고르지 않는다 · 쉼터가 없으면 칸도 없다).
//   방위말은 서버 · 클라 공용 정본 `public/dir-word.js`(촌장 대사와 같은 어휘) · 걸음 = 셀 거리(1셀 = 1m = 한 걸음 — 정본 단위)는 클라가 센다.
const T1204 = process.env.T1204_NOW_WORDS !== '0';
function _t1204Shelter(vid) {
  if (!T1204 || vid == null) return null;
  let sh = null; try { sh = H.shelterOf ? H.shelterOf(vid | 0) : null; } catch (e) { sh = null; }
  return (sh && Number.isFinite(sh.x) && Number.isFinite(sh.y)) ? { vid: vid | 0, x: Math.round(sh.x), y: Math.round(sh.y) } : null;
}
//   촌장의 말(하게체 · `지시/지시_T1069.md`) — 권함 한 줄 · 빈터 한 줄. 받아들인 뒤의 말(`membership.firstJoinChat`)도 빈터 줄은 이것을 부른다(사본 0).
const T1086_JOIN_LINE = '이만하면 자네를 우리 마을 사람으로 받겠네. 들겠거든 채팅에 "/소속"이라 적게.';
const T1086_LOT_LINE = '어귀 빈터에 자네 터를 잡게. 거기다 집을 올리게.';
//   「지금 할 일」 칸이 읽는 가입 형편 `{ member, offer }` — 정본은 `membership.joinOf`(존이 부르는 법만 넘긴다). 끔이면 칸 자체를 안 싣는다(옛 바이트).
function _t1086Join(player) {
  if (!T1086 || !H || typeof H.joinOf !== 'function' || !player) return undefined;
  try { return H.joinOf(player) || null; } catch (e) { return null; }
}
function _t1086With(msg, player) { const j = _t1086Join(player); if (j !== undefined) msg.join = j; if (T1341 && msg.state) msg.state.own = _t1341Own(player); return msg; }   // ★[T1341] 켬 — 제 집 줄기 칸(아래)
// ★★[T1341 2026-11-16 · ★재민 11-16 "스스로 집을 지을 수 있도록 유도 · 마을이 필요한 물건은 받아들임 수치만 오르고 보상 없음"]
//   손잡이 `T1341_OWN_HOUSE`(끔 기본 · `=1` 켬 · 판정 재민 · 값은 `events.js` 한 자리 — 사본 0). 켬이면 대본이 두 줄기다:
//     ⓐ 제 집 짓기(대본 앞) — 「지금 할 일」이 집터 값(존 정본 `CLAIM_COST.personal`)을 모으게 하고(가까운 나무 · 바위 자리 = 존 정본 술어 `_t1065ResKind` 로 고른 살아 있는 개체)
//        → 영토 밖 빈 들에서 C → 움집 짓기. **갚음 0 · 선물 0** — 첫 의뢰가 빈터를 내주지 않는다(`lot_ok` 가 안 선다 · 의뢰 3건 문턱도 안 탄다).
//     ⓑ 마을 의뢰 — 채우면 받아들임(계량기 하나 `contrib`)만 오른다(갚음 0 = `events.deliverToVillage` 켬 갈래). 받아들임이 여는 것은 있던 그대로
//        (마을 사람 권함 T1086 · 영토 안 집터 = 인정 구성원 T1137 · 곳간 꺼내기 T779).
//   빈터 예외(`vacantLotAllows`)의 뜻은 "받아들여진 뒤(시작 마을 인정 구성원) 어귀 빈터"로 옮긴다 — 영토 밖 빈 들은 이 예외 없이 누구나다(존 클레임 문 · `zone.js` 켬 갈래).
const T1341 = !!require('./events').T1341_OWN_HOUSE;
//   제 집 줄기 칸 — { cost:{wood,stone}, need: 인정 문턱, recog: 시작 마을 인정 구성원인가, tree:{x,y}|null, rock:{x,y}|null }(자리 = 존 로컬 px · 그 사람 선 자리에서 가까운 것)
function _t1341Own(player) {
  if (!T1341 || !H) return null;
  const s = player ? stateOf(player.playerId) : _BLANK();
  const at = (player && Number.isFinite(player.x)) ? { x: player.x, y: player.y } : null;
  const near = (k) => { try { const r = (at && H.nearRes) ? H.nearRes(k, at.x, at.y) : null; return r ? { x: Math.round(r.x), y: Math.round(r.y) } : null; } catch (e) { return null; } };
  let recog = false; try { recog = !!(player && s.start_vid != null && H.isRecognized && H.isRecognized(player, s.start_vid | 0)); } catch (e) { recog = false; }
  return { cost: (H.claimCost && { wood: H.claimCost.wood | 0, stone: H.claimCost.stone | 0 }) || null, need: (H.memberNeed | 0) || null, recog,
    tree: near('chop'), rock: near('quarry'), ...(H.firstLot ? { reed: near('reed') } : {}) };   // ★[T1392] 켬 — 갈대 자리(이엉 · 결속 풀 · 끔 = 칸 없음 = 종전 바이트)
}
//   촌장의 말(하게체) — 첫 의뢰를 다 채웠을 때(갚음 · 밥 · 빈터 대신). 다음에 열리는 것은 인정 문턱(`MEMBER_N`)에서 센다.
const T1341_THANKS = '고맙네. 마을이 자네 손을 받아들였네.';
function _t1341LeftLine(contrib) {
  const n = Math.max(0, ((H && H.memberNeed) | 0) - (contrib | 0));
  return n > 0 ? `부탁을 ${n}건 더 채우면 우리 마을 영토 안에도 터를 잡게 해 줌세.` : '이제 우리 마을 영토 안에도 터를 잡을 수 있네.';
}
function init(host) {
  if (!ENABLED) { console.log('[onboarding] ONB_ENABLE=0 — 온보딩 층 꺼짐(no-op)'); return false; }
  H = host || {};
  _ensureTable();
  _arrLoad();   // ★[T1587] 적힌 도착 지점(없으면 빈 표 — 종전처럼 굽는다)
  _ready = true;
  // ★★★[성능 — 여기가 옳은 자리다] **부팅 때, 듣기 전에 굽는다.**
  //   `zone.js` 는 마을 시딩을 마친 **뒤**, `server.listen` **전**에 이 함수를 부른다.
  //   그 창에서는 아무도 접속해 있지 않고 틱도 안 돈다 — 50마을 산출 20초가 **누구도 안 굶긴다**.
  //   (배경 트리클로 돌렸더니 그 20초가 부팅 직후 100초에 흩어져 클라의 건물 스트림을 굶겼다:
  //    `e2e-nature` 가 "마을 0 · 경작지 0" 으로, `e2e-mtocc`·`e2e-cold` 가 각자의 방식으로 잡았다.
  //    "배경으로 미루면 안전하다"가 틀렸다 — 부팅 창이 **가장 한가한 시간**이다.)
  //   마을이 아직 안 섰으면(존 설정상 마을 없음·시딩 지연) 배경 트리클로 넘긴다.
  try {
    const list = (H.warm === false) ? null : _villages();
    const ta = list ? _terrainAdapter() : null;
    if (list && list.length && ta) {
      const t0 = Date.now();
      for (const v of list) { if (!_arrCache.has(v.id)) { const a = _arrGet(v, list, ta); if (a) _arrCache.set(v.id, a); } }   // ★[T1587] 적힌 것 먼저
      _arrDone = true;
      const m = _arrCache;
      console.log(`[${H.ZONE_ID || 'zone'}] 🛶 도착 지점 ${m.size}곳 산출(부팅) — ${Date.now() - t0}ms`
        + ` (나루터 ${[...m.values()].filter(a => a.kind === 'dock').length} · 길목 ${[...m.values()].filter(a => a.kind === 'road').length}`
        + ` · 들 ${[...m.values()].filter(a => a.kind === 'field').length} · 어귀 ${[...m.values()].filter(a => a.kind === 'gate').length})`
        + ` · [T1587] 적힌 것 ${_arrStat.loaded} · 새로 구움 ${_arrStat.baked} · 지형이 막아 다시 ${_arrStat.stale}`);
      return true;
    }
  } catch (e) { console.error('[onboarding] 부팅 산출 실패 — 배경으로 넘긴다:', e.message); }
  if (H.warm !== false) _warm(0);   // ★`warm:false` = 하네스가 자기 표를 꽂는다(`__probe.setArrivals`)
  return true;
}
// ★★도착 지점은 **부팅 때 미리 굽는다.**
//   왜: 51마을 산출은 도달성 BFS 때문에 20초쯤 걸린다(실측). 첫 접속자가 그 값을 처음 부르면
//   그 20초가 **이벤트 루프를 통째로 막는다** — 온보딩이 첫 인상을 망치는 가장 확실한 길이다.
//   마을 시딩이 끝나기 전엔 목록이 비어 있으므로, 설 때까지 조용히 되묻는다(최대 5분).
function _warm(tries) {
  const n = tries | 0;
  if (n > 60) return;
  setTimeout(() => {
    try {
      if (!ready() || _arrDone) return;
      const list = _villages(), ta = _terrainAdapter();
      if (!list || !list.length || !ta) { _warm(n + 1); return; }
      _warmStep(list, ta, 0, Date.now());
    } catch (e) { _warm(n + 1); }
  }, n === 0 ? 3000 : 5000).unref?.();
}
// ★★**한 번에 한 마을씩** 굽고 이벤트 루프에 자리를 돌려준다.
//   왜: 51곳을 한 호출에 굽던 1차 실장이 부팅 직후 서버를 수십 초 멎게 했고,
//   렌더 하네스 둘이 그 정지 구간에서 화면을 찍어 **없는 결함**을 보고했다.
function _warmStep(list, ta, i, t0) {
  if (!ready() || _arrDone) return;
  if (i >= list.length) {
    _arrDone = true;
    const m = _arrCache;
    console.log(`[${(H && H.ZONE_ID) || 'zone'}] 🛶 도착 지점 ${m.size}곳 산출 — ${Date.now() - t0}ms`
      + ` (나루터 ${[...m.values()].filter(a => a.kind === 'dock').length} · 길목 ${[...m.values()].filter(a => a.kind === 'road').length}`
      + ` · 들 ${[...m.values()].filter(a => a.kind === 'field').length} · 어귀 ${[...m.values()].filter(a => a.kind === 'gate').length})`);
    return;
  }
  const v = list[i];
  const t1 = Date.now();
  try { if (!_arrCache.has(v.id)) { const a = _arrGet(v, list, ta); if (a) _arrCache.set(v.id, a); } } catch (e) {}   // ★[T1587] 적힌 것 먼저
  // ★★쓴 시간의 `WARM_DUTY` 배를 쉰다 — 이 배경 작업이 **틱을 굶기지 않게**.
  //   `setImmediate` 로 이어 붙이면 "양보"는 하지만 CPU 는 거의 100% 다(그게 79초 굶주림의 정체다).
  const gap = Math.max(CFG.WARM_MIN_GAP, Math.min(CFG.WARM_MAX_GAP, (Date.now() - t1) * CFG.WARM_DUTY));
  setTimeout(() => _warmStep(list, ta, i + 1, t0), gap).unref?.();
}
function ready() { return _ready && !!H; }

// ── 존 로컬 DB — 대본 상태 ────────────────────────────────────────────────────
function _db() { return H && H.db ? H.db : null; }
function _ensureTable() {
  const d = _db(); if (!d) return;
  try {
    d.exec(`CREATE TABLE IF NOT EXISTS onboarding (
      player_id  TEXT PRIMARY KEY,
      zone       TEXT,
      start_vid  INTEGER,
      first_item TEXT,
      first_done INTEGER DEFAULT 0,
      contrib    INTEGER DEFAULT 0,
      lot_ok     INTEGER DEFAULT 0,
      hooked     INTEGER DEFAULT 0,
      day        INTEGER DEFAULT -1,
      day_deliv  INTEGER DEFAULT 0,
      day_fish   INTEGER DEFAULT 0,
      arrived    INTEGER DEFAULT 0,
      updated_at INTEGER
    )`);
  } catch (e) { console.error('[onboarding] 테이블 생성 실패:', e.message); }
  try { d.exec(`CREATE TABLE IF NOT EXISTS onboarding_arrival (vid INTEGER PRIMARY KEY, a TEXT NOT NULL)`); } catch (e) { console.error('[onboarding] 도착 지점 테이블 생성 실패:', e.message); }
  if (T2444) { _lotMv = null; try { d.exec(`CREATE TABLE IF NOT EXISTS onboarding_lot (vid INTEGER PRIMARY KEY, a TEXT NOT NULL)`); } catch (e) { console.error('[onboarding] 옮긴 빈터 테이블 생성 실패:', e.message); } }   // ★[T1587] 아래 `_arrSaved`
}
const _BLANK = () => ({ start_vid: null, first_item: null, first_done: 0, contrib: 0, lot_ok: 0, hooked: 0, day: -1, day_deliv: 0, day_fish: 0, arrived: 0 });
const _cache = new Map();     // playerId → row (쓰기 즉시 DB 반영 — 대본 상태는 작다)

function stateOf(playerId) {
  if (!playerId) return _BLANK();
  if (_cache.has(playerId)) return _cache.get(playerId);
  let row = null;
  try { row = _db() && _db().prepare('SELECT * FROM onboarding WHERE player_id = ?').get(playerId); } catch (e) {}
  const s = Object.assign(_BLANK(), row || {});
  _cache.set(playerId, s);
  return s;
}
function _save(playerId, s) {
  if (!playerId) return;
  _cache.set(playerId, s);
  const d = _db(); if (!d) return;
  try {
    d.prepare(`INSERT INTO onboarding
      (player_id, zone, start_vid, first_item, first_done, contrib, lot_ok, hooked, day, day_deliv, day_fish, arrived, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(player_id) DO UPDATE SET zone=excluded.zone, start_vid=excluded.start_vid,
        first_item=excluded.first_item, first_done=excluded.first_done, contrib=excluded.contrib,
        lot_ok=excluded.lot_ok, hooked=excluded.hooked, day=excluded.day, day_deliv=excluded.day_deliv,
        day_fish=excluded.day_fish, arrived=excluded.arrived, updated_at=excluded.updated_at`)
      .run(String(playerId), String((H && H.ZONE_ID) || ''), s.start_vid == null ? null : (s.start_vid | 0),
        s.first_item || null, s.first_done | 0, s.contrib | 0, s.lot_ok | 0, s.hooked | 0,
        s.day | 0, s.day_deliv | 0, s.day_fish | 0, s.arrived | 0, Date.now());
  } catch (e) { /* 저장 실패가 대본을 죽이지 않는다 */ }
}

// ═══ ① 도착 지점 ═════════════════════════════════════════════════════════════
//
// ★규약(§9.2): **캐릭터는 발생하지 않고 도착한다.** 임의 좌표·구역 내 무작위 금지.
//   도착 지점은 마을마다 **하나**이고, 같은 지도면 언제나 같은 자리다(결정론 · 시드 없음).
//
// 산출 순서 — 전부 이미 있는 정본에서 **유도**한다:
//   ⓐ 방향을 정한다
//        · 물가 마을 : `VillageLayout.nearestBank`(강·호수에 접한 뭍 한 칸) 방향 = **나루터**
//        · 내륙 마을 : 가장 가까운 **이웃 마을** 방향 = **길목**(사람과 짐이 드나드는 쪽)
//        · 둘 다 없으면 배산임수 축 `axisAt().toWater`(들 쪽), 그것도 없으면 남(0,1)
//   ⓑ 그 방향의 **영토 경계 셀**(clientVillages `b` — 배산임수 시딩이 남긴 어귀 링)을 고른다
//   ⓒ 경계에서 바깥으로 ARRIVE_OUT 셀 — 마을 **앞**에 선다(안이 아니라)
//   ⓓ 막혔으면 나선 탐색으로 가장 가까운 통행 가능 칸
//   ⓔ 물가 마을이면 마지막에 다시 `nearestBank` 로 물가에 붙인다(나루터)
//   ⓕ **마을 중심까지 실제로 걸어갈 수 있는지** BFS 로 확인한다(못 가면 ⓓ의 다음 후보)
let _arrCache = new Map();    // vid → { cx, cy, x, y, kind, faceX, faceY, gateCx, gateCy } — ★굽는 동안 **부분**일 수 있다
let _arrDone = false;
// ★★[T1587 2026-12-03 · 버그 고침 · 새 손잡이 0] **도착 지점은 한 번 구우면 세계의 것이다 — 껐다 켜도 다시 굽지 않는다.**
//   왜: 도착 지점은 굽는 그 순간의 영토 테두리(`clientVillages` `b`)로 정해진다. 종전엔 메모리에만 있어서 부팅 때마다 **그날의 영토**로 다시
//   구웠고, 안 끈 세계는 첫 부팅(0날 영토)의 값을 끝까지 쓴다. 그래서 껐다 켠 세계는 도착 지점이 다르고(시드 1020 · 40날에 끊으면 51곳 중 24곳),
//   쉼터는 도착 지점에서 가까운 칸부터 고르므로(`pickShelterSpot`) 60날 쉼터 백필에서 7마을의 쉼터 자리가 갈렸다(→ 63날 사냥터 · 65날 집 칸).
//   라이브는 배포할 때마다 이 일을 겪는다. ⇒ 구운 값을 DB(`onboarding_arrival` · vid → 원값 JSON)에 적고, 부팅은 적힌 것을 먼저 쓴다.
//   · 안 끈 세계: 구울 때 적기만 한다(읽는 일 0 · 값 · 차례 그대로 = 기준선 같음).
//   · 옛 DB 첫 부팅: 표가 비었다 → 종전처럼 굽고 적는다(그 한 번은 종전과 같은 값).
//   · 지도가 바뀐 배포: 적힌 칸이 지금 지형에서 막혔으면 그 마을만 다시 굽는다(`_arrOk`). 같은 지도에서 구운 값은 늘 통행 칸이다(ⓓ 나선).
//   · 마을이 새로 서면(`noteVillage`) 그 한 곳을 굽고 적는다. 사라진 마을의 줄은 남아도 무해하다(목록에 있는 vid 만 묻는다).
let _arrSaved = null;         // vid → 적힌 원값(부팅 때 한 번 읽는다 · 쓰면 지운다)
function _arrLoad() {
  _arrSaved = new Map();
  const d = _db(); if (!d) return;
  try { for (const r of d.prepare('SELECT vid, a FROM onboarding_arrival').all()) { try { _arrSaved.set(r.vid | 0, JSON.parse(r.a)); } catch (e) {} } } catch (e) {}
}
function _arrOk(a, ta) {
  if (!a || !Number.isFinite(a.cx) || !Number.isFinite(a.cy)) return false;
  try { return !(ta && ta.isBlocked && ta.isBlocked(a.cx | 0, a.cy | 0)); } catch (e) { return true; }
}
function _arrPut(vid, a) {
  const d = _db(); if (!d || !a) return;
  try { d.prepare('INSERT OR REPLACE INTO onboarding_arrival (vid, a) VALUES (?, ?)').run(vid | 0, JSON.stringify(a)); } catch (e) {}
}
//   마을 하나 — 적힌 것이 있고 쓸 만하면 그것, 아니면 굽고 적는다(굽는 자리 넷 · init · _warmStep · arrivalOf · noteVillage 가 이 한 문을 부른다).
function _arrGet(v, list, ta) {
  const k = v.id | 0;
  if (_arrSaved && _arrSaved.has(k)) { const s = _arrSaved.get(k); _arrSaved.delete(k); if (_arrOk(s, ta)) { _arrStat.loaded++; return s; } _arrStat.stale++; }
  const a = _arrivalFor(v, list, ta);
  if (a) { _arrPut(k, a); _arrStat.baked++; }
  return a;
}
const _arrStat = { loaded: 0, baked: 0, stale: 0 };

function _terrainAdapter() {
  if (H._ta) return H._ta;
  // ★사본 금지 — villages.js 가 쓰는 **그 어댑터**를 그대로 만든다(`__labProbe.makeTerrainAdapter`).
  const P = H.SimVillages && H.SimVillages.__labProbe;
  if (!P || !P.makeTerrainAdapter) return null;
  H._ta = P.makeTerrainAdapter(H.terrain, H.ZONE, {
    isTerrainBlockedLocal: H.isTerrainBlockedLocal,
    isWaterTileLocal: H.isWaterTileLocal,
    isBridgeLocal: H.isBridgeLocal || null,
  });
  return H._ta;
}
function _villages() {
  try { return (H.SimVillages && H.SimVillages.clientVillages && H.SimVillages.clientVillages()) || null; }
  catch (e) { return null; }
}
// 어귀 링 = **영토 경계 셀**(중심 상대). 원천 셋을 같은 형태로 돌려준다:
//   ⓐ `b` — villages.js 가 welcome 으로 내려 주는 경계 flat [dx,dy,mask]  (라이브 경로)
//   ⓑ `terr` — 레이아웃 원본 영토 [[cx,cy]…]. 4방 이웃이 영토 밖인 셀만 (하네스가 실지도 51곳을
//      조립할 때 쓰는 경로 — villages.js `territoryBoundary` 와 **같은 4방 판정**이다.
//      그 함수가 export 되지 않아 여기 한 곳에 둔다. export 되면 이 갈래는 지운다 → 회부)
//   ⓒ 둘 다 없으면 반경 원 근사(구DB `approx` 갈래와 같은 폴백)
function _boundaryCells(v) {
  const out = [];
  if (v.b && v.b.length) { for (let i = 0; i + 2 < v.b.length; i += 3) out.push([v.b[i], v.b[i + 1]]); return out; }
  if (v.terr && v.terr.length) {
    const set = new Set(); for (const c of v.terr) set.add(c[0] + ',' + c[1]);
    for (const [x, y] of v.terr) {
      if (set.has(x + ',' + (y - 1)) && set.has((x + 1) + ',' + y) && set.has(x + ',' + (y + 1)) && set.has((x - 1) + ',' + y)) continue;
      out.push([x - (v.cx | 0), y - (v.cy | 0)]);
    }
    if (out.length) return out;
  }
  const R = Math.max(4, Math.round((v.r || 800) / SZ));
  for (let a = 0; a < 360; a += 5) { const t = a * Math.PI / 180; out.push([Math.round(Math.cos(t) * R), Math.round(Math.sin(t) * R)]); }
  return out;
}
// ★★[성능 — 통합 러너가 잡았다] **마을당 BFS 는 한 번뿐이다.**
//   1차 실장은 후보 셀마다 `_reaches` 를 불렀다(나선 289칸 × BFS). 라이브 4마을에 **8.2초**,
//   51마을이면 100초 넘게 **이벤트 루프를 통째로 막는다** — 부팅 직후 렌더 하네스 둘이
//   그 정지 구간에서 화면을 찍고 없는 결함을 보고했다. 서버가 몇십 초 멎는 건 그 자체로 결함이다.
//   ⇒ 마을 중심에서 **한 번** 넓혀 도달 가능 셀 집합을 만들고, 후보는 그 집합에 있는지만 본다.
//     (판정은 같다 — 4연결 · 같은 정본 술어 `isBlocked`. 값이 아니라 횟수만 바뀐다.)
function _reachSetFrom(ta, cx, cy, maxR, cap) {
  const seen = new Set([cx + ',' + cy]);
  const q = [[cx, cy]];
  let head = 0, n = 0;
  const LIM = cap || CFG.REACH_CAP;
  while (head < q.length) {
    const [x, y] = q[head++];
    if (++n > LIM) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (Math.abs(nx - cx) > maxR || Math.abs(ny - cy) > maxR) continue;
      const k = nx + ',' + ny;
      if (seen.has(k) || ta.isBlocked(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
// 마을 중심까지 걸어갈 수 있는가 — 통행 가능 셀 4연결 BFS(정본 술어 `isBlocked` 하나만 본다).
//   ★단발 질의용(하네스가 쓴다). 산출 경로는 위 `_reachSetFrom` 한 번으로 갈음한다.
function _reaches(ta, sx, sy, tx, ty, cap) {
  if (sx === tx && sy === ty) return true;
  const seen = new Set([sx + ',' + sy]);
  const q = [[sx, sy]];
  let head = 0, n = 0;
  const LIM = cap || CFG.REACH_CAP;
  while (head < q.length) {
    const [x, y] = q[head++];
    if (Math.abs(x - tx) <= 2 && Math.abs(y - ty) <= 2) return true;
    if (++n > LIM) return false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k)) continue;
      if (ta.isBlocked(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return false;
}
// 나선(반경 오름차순) 탐색 — 결정론. 같은 반경 안에서는 각도 순서가 고정이다.
function _spiral(R) {
  const out = [];
  for (let r = 0; r <= R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    out.push([dx, dy]);
  }
  return out;
}
const _SPIRAL = _spiral(16);

//   ★list/ta 를 넘길 수 있다 — 하네스가 **실지도 51곳을 조립해** 같은 함수를 먹인다(사본 금지).
function _computeArrivals(listIn, taIn) {
  const list = listIn || _villages();
  const ta = taIn || _terrainAdapter();
  const map = new Map();
  if (!list || !ta) return map;
  for (const v of list) { const a = _arrivalFor(v, list, ta); if (a) map.set(v.id, a); }
  return map;
}
// 마을 하나의 도착 지점 — 위 ⓐ~ⓕ 를 한 마을에 적용한다.
function _arrivalFor(v, list, ta0) {
  {
    const ccx = v.cx | 0, ccy = v.cy | 0;
    // ★★[성능 — 통합 러너가 두 번째로 잡았다] **같은 칸을 다시 묻지 않는다.**
    //   실측: 50마을 산출이 **79초**였고, 그 CPU 가 부팅 직후 틱을 굶겨 클라가 마을·경작지를
    //   한 채도 못 받았다(`e2e-nature` 가 "마을 0 · 경작지 0" 으로 잡았다 — 렌더가 아니라 굶주림이었다).
    //   한 마을의 산출은 링 스캔·나선·BFS 가 **같은 칸을 겹쳐** 묻는다. 마을 하나 동안만 메모한다.
    const _mb = new Map(), _mw = new Map();
    const _k = (x, y) => (x * 131071) + y;
    const ta = {
      isBlocked: (x, y) => { const k = _k(x, y); let r = _mb.get(k); if (r === undefined) { r = !!ta0.isBlocked(x, y); _mb.set(k, r); } return r; },
      isWater: (x, y) => { const k = _k(x, y); let r = _mw.get(k); if (r === undefined) { r = !!(ta0.isWater && ta0.isWater(x, y)); _mw.set(k, r); } return r; },
      elev: (x, y) => ta0.elev(x, y), fert: (x, y) => ta0.fert(x, y),
      landValue: ta0.landValue ? ((x, y) => ta0.landValue(x, y)) : null,
    };
    const Rcell = Math.max(6, Math.round((v.r || 800) / SZ));
    // ⓐ 방향
    let dirX = 0, dirY = 1, kind = 'gate';
    const bank = VillageLayout.nearestBank(ta, ccx, ccy, Math.min(30, Rcell + 6));   // ★30 = `generate()` 의 dock 판정과 같은 반경(사본이 아니라 같은 값)
    if (bank) {
      const bx = bank.cx - ccx, by = bank.cy - ccy, bl = Math.hypot(bx, by);
      if (bl > 0.5) { dirX = bx / bl; dirY = by / bl; kind = 'dock'; }
    }
    if (kind !== 'dock') {
      // 길목 — 가장 가까운 이웃 마을 쪽(사람과 짐이 드나드는 방향)
      let best = null, bd = Infinity;
      for (const o of list) {
        if (o.id === v.id) continue;
        const d = Math.hypot(o.cx - ccx, o.cy - ccy);
        if (d < bd) { bd = d; best = o; }
      }
      if (best) { const l = Math.hypot(best.cx - ccx, best.cy - ccy) || 1; dirX = (best.cx - ccx) / l; dirY = (best.cy - ccy) / l; kind = 'road'; }
      else {
        const ax = VillageLayout.axisAt(ta, ccx, ccy);
        const w = ax && ax.toWater ? ax.toWater : null;
        const wl = w ? Math.hypot(w.x, w.y) : 0;
        if (wl > 1e-6) { dirX = w.x / wl; dirY = w.y / wl; kind = 'field'; }
      }
    }
    // ⓑ 그 방향의 어귀(영토 경계 셀)
    //   ★★[전수 검사가 잡은 것] 방향만 보고 고르면 **물가 취락에서 어귀가 중심에 붙는다**.
    //     배산임수 'shore' 배치는 물 쪽으로 납작해서, 물 방향 경계 셀이 중심에서 1~2셀이다.
    //     그러면 "도착해서 마을로 걸어 들어간다"(§9.4 0~3분)가 통째로 사라진다 — 이미 안에 있다.
    //   ⇒ **걸어 들어갈 거리**를 먼저 요구하고(경계 최대 반경의 MIN_FRAC), 그 안에서 방향을 고른다.
    //     물가 마을이면 그 자리에서 다시 물가로 붙이므로(ⓔ) 나루터는 그대로 물가에 선다 —
    //     다만 **마을 옆구리 물가**가 된다. 배가 닿는 곳이 취락 한복판이 아닌 것과 같다.
    const bnd = _boundaryCells(v);
    let maxLen = 0;
    for (const [dx, dy] of bnd) { const l = Math.hypot(dx, dy); if (l > maxLen) maxLen = l; }
    const minLen = Math.max(CFG.GATE_MIN_CELLS, maxLen * CFG.GATE_MIN_FRAC);
    let gate = null, gs = -Infinity;
    for (const pass2 of [0, 1]) {                      // ①거리 요건을 지키며 방향 ②그래도 없으면 전체
      for (const [dx, dy] of bnd) {
        const l = Math.hypot(dx, dy); if (l < 1) continue;
        if (pass2 === 0 && l < minLen) continue;
        const s = (dx / l) * dirX + (dy / l) * dirY + l / (Rcell * 40);   // 방향 우선 · 동률이면 먼 쪽
        if (s > gs) { gs = s; gate = [dx, dy]; }
      }
      if (gate) break;
    }
    if (!gate) gate = [Math.round(dirX * Rcell), Math.round(dirY * Rcell)];
    const gcx = ccx + gate[0], gcy = ccy + gate[1];
    // ⓒⓓⓕ 어귀 바깥 → 통행 가능 · 중심 도달 가능
    //   ★도달 가능 집합을 **한 번** 만든다(위 `_reachSetFrom` 주석 참조).
    const _gd = Math.hypot(gate[0], gate[1]);
    //   ★[T287] 그 반경을 이름 붙여 둔다 — 아래 나루터 폴백이 **같은 값**을 쓴다(사본 0 · 새 수 0).
    const _reachR = Math.round(Math.max(_gd, Rcell)) + CFG.ARRIVE_SEARCH + CFG.ARRIVE_OUT + 6;
    const reach = _reachSetFrom(ta, ccx, ccy, _reachR);
    const okAt = (x, y) => !ta.isBlocked(x, y) && reach.has(x + ',' + y);
    const seed = [gcx + Math.round(dirX * CFG.ARRIVE_OUT), gcy + Math.round(dirY * CFG.ARRIVE_OUT)];
    let picked = null;
    for (const [dx, dy] of _SPIRAL) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) > CFG.ARRIVE_SEARCH) break;
      const x = seed[0] + dx, y = seed[1] + dy;
      if (okAt(x, y)) { picked = [x, y]; break; }
    }
    if (!picked) {
      // 어귀가 통째로 막힌 마을 — 중심에서 바깥으로 훑어 첫 통행 칸(그래도 도달성은 지킨다)
      for (let r = Rcell + 4; r >= 1 && !picked; r--) {
        for (let a = 0; a < 360; a += 10) {
          const t = a * Math.PI / 180;
          const x = ccx + Math.round(Math.cos(t) * r), y = ccy + Math.round(Math.sin(t) * r);
          if (okAt(x, y)) { picked = [x, y]; break; }
        }
      }
    }
    if (!picked) picked = [ccx, ccy];
    // ⓔ 물가 마을이면 물가에 붙인다(나루터) — 붙일 곳이 도달 가능할 때만
    //   ★★[T287 2026-09-14 재민 확정] **못 붙이면 조용히 남지 않는다.**
    //     종전엔 `if (b2 && okAt(...))` 하나뿐이라, 실패하면 `kind` 가 `dock` 인 채 물에서 멀리 떨어진
    //     도착 지점이 남았다(폴백도 경고도 없이). 제품 술어(C · `zone.js:570~650`)로 전수해 보면
    //     **27곳 중 7곳**이 그 상태였다(A 땅 계측기 술어에선 0/26 이라 여태 안 보였다 — T279).
    //   ★실측이 카드의 전제를 좁힌다: 일곱 곳 모두 `okAt` 이 아니라 **`b2` 자체가 null** 이었다 —
    //     물이 18~30셀 밖인데 반경이 6 이었다. 그리고 넓혀서 찾은 물가는 **일곱 곳 다 통행 가능**이다.
    //   ⇒ ⓐ 같은 술어(`nearestBank`)를 **도달 집합을 만든 그 반경**까지 넓혀 다시 찾는다
    //        (새 수 0 — `_reachR` 은 위에서 이미 쓰던 값이고, 그 밖은 `okAt` 이 어차피 거짓이다).
    //      ⓑ 그래도 못 찾으면 이름을 낮춘다(`road`) + 사유 한 줄. "나루터인데 물이 없다"보다 낫다.
    if (kind === 'dock') {
      let b2 = VillageLayout.nearestBank(ta, picked[0], picked[1], 6);
      if (!(b2 && okAt(b2.cx, b2.cy))) b2 = VillageLayout.nearestBank(ta, picked[0], picked[1], _reachR);   // ⓐ
      if (b2 && okAt(b2.cx, b2.cy)) picked = [b2.cx, b2.cy];
      else {                                                                                                // ⓑ
        kind = 'road';
        console.log(`[onboarding] ⚓ ${v.name}: 도달 가능한 물가를 못 찾았다(반경 ${_reachR}) — 나루터 대신 길목으로 내린다`);
      }
    }
    const fx = (ccx - picked[0]), fy = (ccy - picked[1]), fl = Math.hypot(fx, fy) || 1;
    return {
      vid: v.id, name: v.name, cx: picked[0], cy: picked[1],
      x: picked[0] * SZ + SZ / 2, y: picked[1] * SZ + SZ / 2,
      kind, gateCx: gcx, gateCy: gcy,
      faceX: +(fx / fl).toFixed(4), faceY: +(fy / fl).toFixed(4),
      centerX: ccx * SZ + SZ / 2, centerY: ccy * SZ + SZ / 2,
    };
  }
}
function arrivals(force) {
  if (force) { _arrCache = new Map(); _arrDone = false; }
  return _arrCache;
}
// ★없으면 **그 마을 하나만** 굽는다 — 51곳을 한꺼번에 굽느라 서버가 멎지 않게(위 성능 주석).
function arrivalOf(vid) {
  if (vid == null) return null;
  const k = vid | 0;
  if (_arrCache.has(k)) return _arrCache.get(k);
  if (_arrDone) return null;
  const list = _villages(), ta = _terrainAdapter();
  if (!list || !ta) return null;
  const v = list.find((x) => x.id === k);
  if (!v) return null;
  const a = _arrGet(v, list, ta);   // ★[T1587] 적힌 것 먼저
  if (a) _arrCache.set(k, a);
  return a || null;
}
function invalidate() { _arrCache = new Map(); _arrDone = false; }
// ★★[T19 2026-09-02] **마을이 하나 늘었다.** 그 한 곳만 굽는다.
//   왜 따로 필요한가: `arrivalOf` 는 부팅 굽기가 끝나면(`_arrDone`) **없는 vid 에 null 을 돌려준다** —
//   그 조기반환은 "51곳을 다 구웠으니 없는 건 없는 것"이라는 뜻이었고, **마을이 늘 수 있다는 걸
//   셈에 안 넣은 것**이다(§0-ⓒ). 여기서는 목록에 실제로 있는지 먼저 보고, 있으면 굽는다.
//   ⚠전체 무효화(`invalidate`)가 아니다 — 51곳을 다시 구우면 그게 37초 정지다(회부 B-7 의 교훈).
function noteVillage(vid) {
  if (!ready() || vid == null) return null;
  const k = vid | 0;
  if (_arrCache.has(k)) return _arrCache.get(k);
  const list = _villages(), ta = _terrainAdapter();
  if (!list || !ta) return null;
  const v = list.find((x) => x.id === k);
  if (!v) return null;                      // 아직 페이로드에 안 올라왔다 — 다음에 부르면 된다
  let a = null;
  try { a = _arrGet(v, list, ta); } catch (e) { a = null; }   // ★[T1587] 적힌 것 먼저
  if (a) _arrCache.set(k, a);
  return a;
}

// ★근황 한 줄 — 사건 장부 최신 1건을 촌장 브리핑과 같은 생성기(`Events.briefLine`)로. 없으면 브리핑의 그 폴백 줄.
//   ★[T540 추신2] 시작 화면 근황과 **촌장 첫 인사**(빈 판 · 쉼터 안)가 이 한 곳을 부른다(문장 사본 0).
function _newsLine(vid, ledger) {
  const L = ledger || (H && H.SimVillages && H.SimVillages.eventLedger) || null;
  let news = '';
  if (L) { try { const evs = L.recent(vid, 1); if (evs && evs.length) news = H.Events.briefLine(evs[0]) || ''; } catch (e) {} }
  return news || '별일 없네. 자네도 몸 성히 지내게.';
}
// ═══ ② 시작 화면이 읽을 마을 목록 ════════════════════════════════════════════
//
// ★근황 한 줄이 곧 "세계가 살아있다"의 첫 증명(§9.1) — 사건 장부 최신 1건을
//   촌장 브리핑과 **같은 문장 생성기**(`Events.briefLine`)로 만든다(사본 금지).
// ★성격 아이콘은 econ 직업 분포에서 **자동**으로 나온다. 새 축을 만들지 않는다.
//   ⚠어촌 = **강·호수 어촌**이다. 이 지도의 바다는 남쪽 하나뿐이고 해안 마을은 3/51 뿐이라
//     (T3 실측) 바다를 기준으로 삼으면 "어촌"이 사실상 사라진다. 물 술어는 `salt.js` 규약대로
//     **바다(`isSea`)와 민물(`isWaterTileLocal`)을 가른 정본**을 그대로 쓴다(사본 금지).
const CHARS = {
  fishing: { key: 'fishing', ko: '어촌', emo: '🎣' },
  mining: { key: 'mining', ko: '산촌', emo: '⛏️' },
  farming: { key: 'farming', ko: '농촌', emo: '🌾' },
};
// 세 갈래 — **econ 직업 이름 그대로**다(새 분류 축을 만들지 않는다).
//   산촌 = 산에서 얻는 일(광부·석공·나무꾼·사냥꾼) · 어촌 = 어부 · 농촌 = 농부·채집꾼.
const SECTORS = {
  fishing: ['fisher'],
  mining: ['miner', 'mason', 'lumberjack', 'hunter'],
  farming: ['farmer', 'forager'],
};
function _sectorSums(counts) {
  const c = counts || {}, out = { fishing: 0, mining: 0, farming: 0 };
  for (const k of Object.keys(SECTORS)) for (const j of SECTORS[k]) out[k] += (+c[j] || 0);
  return out;
}
// ★★성격은 **절대 수가 아니라 두드러짐**으로 정한다(입지계수 LQ).
//   왜: 어느 마을이든 농부가 제일 많다 — 절대 수로 고르면 51곳이 전부 "농촌"이 된다(실측으로 그랬다).
//   ⇒ `이 마을의 몫 ÷ 세계 평균 몫` 이 가장 큰 갈래가 그 마을의 성격이다.
//     임의 문턱이 없고(경제학의 표준 지표), 세계가 바뀌면 성격도 같이 따라온다.
//   `world` 를 안 주면 절대 몫으로 떨어진다(세계를 모를 때의 폴백).
function characterOf(counts, world) {
  const s = _sectorSums(counts);
  const tot = s.fishing + s.mining + s.farming;
  if (!(tot > 0)) return CHARS.farming;
  const W = world || null;
  const wtot = W ? (W.fishing + W.mining + W.farming) : 0;
  let bestK = 'farming', best = -Infinity;
  for (const k of ['fishing', 'mining', 'farming']) {
    const share = s[k] / tot;
    const wshare = (W && wtot > 0) ? (W[k] / wtot) : 1;
    const lq = wshare > 0 ? share / wshare : (share > 0 ? Infinity : 0);
    if (lq > best) { best = lq; bestK = k; }
  }
  return CHARS[bestK];
}
function worldSectors(countsList) {
  const out = { fishing: 0, mining: 0, farming: 0 };
  for (const c of countsList || []) { const s = _sectorSums(c); out.fishing += s.fishing; out.mining += s.mining; out.farming += s.farming; }
  return out;
}
function popBand(n) {
  const p = n | 0;
  if (p < 40) return { key: 'small', ko: '작은 마을' };
  if (p < 90) return { key: 'mid', ko: '보통 마을' };
  return { key: 'big', ko: '큰 마을' };
}
function busyBand(n) {
  const p = n | 0;
  if (p <= 0) return { key: 'quiet', ko: '한산함' };
  if (p <= 3) return { key: 'some', ko: '몇 사람' };
  return { key: 'busy', ko: '붐빔' };
}

let _countsCache = { at: 0, byName: null };
function _econCounts() {
  const now = Date.now();
  if (_countsCache.byName && now - _countsCache.at < 60000) return _countsCache.byName;
  const byName = new Map();
  try {
    const d = H.SimVillages && H.SimVillages.lifeDebug && H.SimVillages.lifeDebug();
    for (const v of (d && d.villages) || []) byName.set(v.name, v.econCounts || {});
  } catch (e) { /* 관측창이 없으면 성격은 농촌 폴백 */ }
  _countsCache = { at: now, byName };
  return byName;
}

// 마을별 접속 플레이어 수 — 혼잡도(§9.1 "인위적 제한 없음, 자연 분산")
function _playersNear() {
  const out = new Map();
  const ps = (H && H.players) || null;
  if (!ps) return out;
  const arr = arrivals();
  for (const p of ps.values()) {
    if (p.isNpc) continue;
    let best = null, bd = Infinity;
    for (const [vid, a] of arr) {
      const d = Math.hypot(a.centerX - p.x, a.centerY - p.y);
      if (d < bd) { bd = d; best = vid; }
    }
    // 영토 반경 남짓 안에 있는 사람만 그 마을 사람으로 센다
    if (best != null && bd < 1600) out.set(best, (out.get(best) || 0) + 1);
  }
  return out;
}

function startInfo(opts) {
  // ★[T115] `opts.friendVids` — vid → 친구 수(Map). **여기서 세지 않는다**: 세는 정본은
  //   `server/friends.js` 이고 이 함수는 그 결과를 줄에 얹기만 한다(클라 재계산 0 규약의 서버 쪽 짝).
  const fv = (opts && opts.friendVids instanceof Map) ? opts.friendVids : null;
  //   ★[T159] `opts.memberVid` — 그 사람이 소속한 마을 하나(없으면 null). 세는 곳은 `membership.js` 다.
  const mv = (opts && opts.memberVid != null) ? (opts.memberVid | 0) : null;
  const list = _villages();
  if (!list) return { ok: false, err: 'not_ready' };
  const counts = _econCounts();
  const world = worldSectors([...counts.values()]);
  const near = _playersNear();
  const ledger = (H.SimVillages && H.SimVillages.eventLedger) || null;
  const rows = [];
  for (const v of list) {
    //   ★★**캐시만 본다 — 여기서 구우면 안 된다.**
    //     `/startinfo` 는 로비가 부팅 직후에 부르는 요청이다. 여기서 51곳을 즉석에서 구우면
    //     그 요청 하나가 서버를 수십 초 멎게 하고, 그 정지 구간에 접속한 클라는 **렌더 패스가
    //     죽은 채로** 화면을 찍는다(통합 러너에서 마을 켠 하네스 여섯이 그렇게 실패했다).
    //     굽는 건 배경(`_warmStep`)이 한 마을씩 한다. 아직이면 그 마을은 이번 응답에서 빠진다 —
    //     로비가 몇 초 뒤 다시 물으면 채워져 있다(`warming` 플래그가 그 신호다).
    const a = _arrCache.get(v.id) || null;
    const ch = characterOf(counts.get(v.name), world);
    let board = 0;
    if (ledger) { try { board = (ledger.board(v.id) || []).length; } catch (e) {} }
    const news = _newsLine(v.id, ledger);
    const busy = near.get(v.id) || 0;
    // ★★[T19 2026-09-02] **유저 마을은 "이방인 받기"를 켠 곳만 지도에 오른다.**
    //   §9.3: *"유저 마을도 시작지 등록 가능 — 시작 지도가 곧 길드 모집 채널."*
    //   판정은 `server/newcomers.js` 정본 하나가 한다. 여기서 자격을 다시 풀면 그게 사본이다.
    //   ⚠**끄면 지도에서 사라진다**(스위치의 뜻이 그거다). 자격 미달은 촌장 화면이 이유를 본다.
    const nc = (v.player && H.newcomers) ? H.newcomers(v.id) : null;
    if (v.player && !(nc && nc.listed)) continue;
    rows.push({
      vid: v.id, name: v.name, cx: v.cx, cy: v.cy,
      pop: v.pop | 0, popBand: popBand(v.pop).key, popKo: popBand(v.pop).ko,
      ch: ch.key, chKo: ch.ko, chEmo: ch.emo,
      news, board,
      busy, busyKo: busyBand(busy).ko,
      arrive: a ? { x: a.x, y: a.y, kind: a.kind } : null,
      welcome: _welcomes(v, a),
      // ★사람이 세운 마을이라는 표지 — 로비가 배지 하나로 쓴다(클라 재계산 0)
      player: v.player ? 1 : 0,
      founderName: (v.player && nc) ? (nc.founderName || '') : '',
      // ★[T115] 함께 도착 — **그 마을을 처음 고른 벗이 몇인가**(지금 어디 있느냐가 아니다).
      //   `player: 1`·`founderName` 과 **같은 문법**이다: 서버가 세고 로비는 그리기만 한다.
      friendsHere: fv ? (fv.get(v.id) || 0) : 0,
      // ★[T128] 마을 소개문 — 그 마을을 세운 **길드장이 쓴 한 줄**(길이 상한은 central 하나).
      //   유저 마을에만 붙는다: NPC 마을엔 세운 길드가 없다(그래서 `v.player` 게이트가 여기 산다).
      intro: (v.player && H.introOfVillage) ? (H.introOfVillage(v.id) || '') : '',
      // ★★[T159 2026-09-07] **내가 이 마을 사람인가** — `friendsHere`·`player` 와 같은 문법(서버가 세고 로비는 그린다).
      //   ⚠로비는 로그인 **전**이라 `player_id` 를 모른다 ⇒ T115 가 낸 `?as=<이름>` 갈래를 그대로 탄다.
      //   ⚠**지금 이 존에 접속해 있는 사람**만 답할 수 있다(소속은 몸에 실려 있다 · T11 제3 규약).
      //     로그아웃한 사람의 소속을 로비에서 읽으려면 몸을 꺼내 봐야 하고 그건 이 카드가 아니다(회부).
      member: (mv != null && (mv | 0) === (v.id | 0)) ? 1 : 0,
    });
  }
  // 추천 = "이방인 환영" — 도착 지점이 성립하고(배산임수 감사 합격) · 쉼터가 되고(사람이 산다) ·
  //        혼잡도가 낮은 곳. 인위적 제한이 아니라 **자연 분산**의 손잡이다(§9.1).
  //   ★유저 마을은 **스위치를 켠 곳만** 이미 걸러져 들어와 있다 — 추천 후보로도 같이 선다
  //     (§9.3 "시작 지도가 곧 길드 모집 채널" — 모집 중인 곳이 추천에서 빠지면 채널이 아니다).
  const rec = rows.filter((r) => r.welcome.ok).sort((x, y) => (x.busy - y.busy) || (y.pop - x.pop));
  return { ok: true, zone: H.ZONE_ID, villages: rows, recommend: rec.length ? rec[0].vid : (rows[0] ? rows[0].vid : null),
    recommendN: rec.length, lotAfter: CFG.LOT_AFTER, warming: !_arrDone, ready: _arrCache.size, total: list.length,
    playerN: rows.filter((r) => r.player).length };   // ★[T19] 지도에 오른 유저 마을 수
}
function _welcomes(v, a) {
  const why = [];
  if (!a) why.push('내릴 자리가 없습니다');
  if ((v.pop | 0) < CFG.RECOMMEND_POP) why.push('사람이 너무 적습니다');
  return { ok: why.length === 0, why };
}

// ═══ ③ 대본 상태 기계 ════════════════════════════════════════════════════════

// 도착 — **첫 도착일 때만** 좌표를 바꾼다. 이어하기(last_x/y)는 절대 건드리지 않는다.
//   `acct` 는 central 행(없으면 1회용 게스트). 이 존에 마지막 위치나 home 이 있으면 그건 **귀환**이다.
//
// ★★[2026-09-01 통합 러너가 잡은 것] **고르지 않은 접속의 스폰은 한 글자도 안 바꾼다.**
//   1차 실장은 `start_vid` 가 없으면 **추천 마을로 데려갔다**. 그게 세 하네스를 깼다:
//     · `e2e-cutaway`  — `mainSquare` 를 큰집 셀로 패치해 **거기 스폰**시키는 도구가 무력해졌다
//     · `e2e-guest-reconnect` — 마을 옆에 떨어져 "마을을 못 세운다(남의 땅과 너무 가깝다)"
//     · `e2e-cold`     — 마을 51곳 시딩 판에서 같은 갈래
//   그리고 그게 **옳은 실패**였다: 시작 화면을 거치지 않은 접속(옛 클라·원시 WS·하네스 도구)의
//   스폰을 서버가 마음대로 옮기는 건 "선택은 문이지 벽이 아니다"(§9.1)의 반대편이다.
//   ⇒ **문을 지난 사람만 도착한다.** `start_vid` 가 명시된 접속(=시작 화면에서 골랐다)에만 적용한다.
//   ⚠종전 스폰은 이미 마을 광장이다(`ZONE.mainSquare` = 한반도 "농촌22 광장") — 안 고른 사람이
//     허허벌판에 떨어지지 않는다. 대본(촌장 근접·첫 의뢰)은 거기서도 그대로 돈다.
//   회부: 「월드 입장」(마을 미선택)의 기본값을 추천 마을로 할 것인가 — 그러려면 위 하네스들이
//   스폰 도구를 `teleport_debug` 로 옮겨야 한다(T10 몫). `회부_온보딩_다음층.md` B-6.
function arriveFor(startVid, acct, zoneId, playerId, lastSeenDay) {
  if (!ready()) return null;
  // ★★[T203 2026-09-12 재민 확정] **"처음 온 사람"의 정본은 좌표가 아니다.**
  //   종전 판정은 "이 존에 좌표가 있나"(`last_x`·`home_x`)였다. 그런데 central `/auth` 는
  //   **가입 그 순간** `home_zone`·`last_zone`·좌표를 박는다 ⇒ 등록 계정은 **생애 첫 접속이
  //   이미 '이어하기'** 다. 실측(T199 §0-ⓐ #4·#5): 새 계정으로 마을을 골라 들어와도 도착 지점에
  //   안 서고 시작 허기도 안 걸린다 — 온보딩 v2 의 첫 문장("빈손으로, 배고픈 채 도착한다")이
  //   **등록한 사람에겐 거짓**이었다(게스트만 나루터에 온다).
  //   ⇒ "세계를 본 적이 있나"의 정본은 이미 있다: `lastSeenDay`(T7 · `zone.js:412`
  //     *"없으면 처음 온 사람 — 복귀 브리핑은 안 나간다"*). 저장이 늘 그 값을 쓰므로
  //     (`_lastSeenDayToSave`) **한 번이라도 저장된 몸은 유한**이고, 가입만 한 몸은 `null` 이다.
  //   ★새 수 0 · 새 컬럼 0 · 새 메시지 0.
  //   ⚠**좌표 항을 지우지 않는다** — 둘의 **곱**이다. 게스트는 좌표가 생기는 그 저장이 곧
  //     `lastSeenDay` 를 쓰는 저장이라 두 항이 언제나 함께 서고 ⇒ **게스트 경로는 비트 동일**이다
  //     (하네스가 그걸 잰다). 바뀌는 것은 "좌표는 있는데 세계를 본 적은 없는" 한 갈래뿐이고,
  //     그 갈래가 정확히 위의 등록 계정 첫 접속이다.
  //   ⚠인자가 안 오면(옛 호출부) 종전과 **글자 그대로 같다** — `undefined` 는 유한이 아니므로
  //     `seen` 을 좌표 항으로 떨어뜨린다(아래 `=== undefined` 갈래).
  const _hasPos = !!(acct && ((acct.last_zone === zoneId && typeof acct.last_x === 'number')
                            || (acct.home_zone === zoneId && typeof acct.home_x === 'number')));
  const _seen = (lastSeenDay === undefined) ? _hasPos : Number.isFinite(lastSeenDay);
  const returning = _hasPos && _seen;
  // ★★[T115 2026-09-05 · 실측으로 드러난 상류 결함] **고른 것을 적는 일과 데려다 놓는 일은 다르다.**
  //   종전엔 둘이 붙어 있어서 `returning` 이면 **기록까지** 건너뛰었다. 그런데 등록 계정은
  //   `/auth` 가 **첫 가입 그 순간** `home_zone`·`last_zone` 을 박는다(central `/auth` — "신규 가입자에게
  //   home + last_zone 동시 세팅"). ⇒ **생애 첫 접속이 이미 '이어하기'로 분류된다.**
  //   실측: 새 계정 alice/bob 이 시작 화면에서 마을을 골라 들어와도 `start_vid` 가 **null** 이었다
  //   (`e2e-friends ④`가 잡았다 — 그 표지가 영영 0 이라 "함께 도착"이 죽은 채로 났을 뻔했다).
  //   ⇒ **기록은 `returning` 갈래 안에서만** 한다. 위쪽(진짜 첫 도착) 경로는 **한 글자도 안 건드린다** —
  //     1차 실장은 이 줄을 함수 머리에 뒀다가 `e2e-onboarding` 을 61/0 → 56/4 로 깼다(그 판은 게스트라
  //     `returning` 이 아니었는데도 값이 먼저 들어가 뒤 흐름이 달라졌다). **지나가는 길에 손대지 마라.**
  //   ⚠자리는 그대로다(이어하기는 있던 자리). 그리고 **한 번만** 적는다 — "처음"이라는 낱말이 그 뜻이다.
  if (returning) {
    if (playerId && startVid != null && startVid !== '') {
      const st0 = stateOf(playerId);
      if (st0.start_vid == null) { st0.start_vid = parseInt(startVid, 10) | 0; _save(playerId, st0); }
    }
    return null;
  }
  let vid = (startVid == null || startVid === '') ? null : (parseInt(startVid, 10) | 0);
  const s = playerId ? stateOf(playerId) : null;
  //   ★저장된 선택은 살린다 — 첫 저장 전에 재접속한 사람은 **자기가 고른 마을**로 돌아간다.
  if (vid == null && s && s.start_vid != null) vid = s.start_vid | 0;
  if (vid == null) return null;               // ★고르지 않았다 = 종전 스폰 그대로(위 주석)
  let a = arrivalOf(vid);
  if (!a) {                                   // 고르긴 했는데 사라진 마을 — 추천으로 보낸다
    const info = startInfo();
    if (info && info.ok && info.recommend != null) a = arrivalOf(info.recommend);
  }
  if (!a) return null;
  if (playerId) {
    const st = stateOf(playerId);
    st.start_vid = a.vid; st.arrived = 1;
    _save(playerId, st);
  }
  return a;
}
// 신체 시작값 — **첫 도착에만**. 이어하기는 저장본 그대로다(오프라인 감쇠 없음 캐논).
//   ★값의 정본은 여기 하나다(zone.js 는 이걸 읽어 `initHunger`/`initThirst` 에 얹을 뿐 — 사본 금지).
function startGauges() { return { hunger: CFG.START_HUNGER, thirst: CFG.START_THIRST }; }

// 첫 의뢰 고르기 — **게시판 생성기가 실제로 낸 의뢰** 중에서.
//   우선순위: ①보상이 먹을 것인 의뢰(§9.4 "납품 → 밥" — 새 수도꼭지 없이 밥이 나온다)
//             ②잔여 비율이 큰 것(가장 급한 일)
//   ★못 고르면 null 이다. 없는 의뢰를 지어내지 않는다.
function pickFirstQuest(vid) {
  const ledger = (H.SimVillages && H.SimVillages.eventLedger) || null;
  if (!ledger) return null;
  // ★★[T167 2026-09-10] **첫 의뢰는 NPC 마을 것만이다.** 유저 마을엔 의뢰 정본이 없다 —
  //   게시판(`ledger.board`)은 econ 이 스스로 낸 부족·글럿에서 나오고, 그건 NPC 마을의 살림이다.
  //   §0-ⓑ 실측: 지금도 유저 마을은 빈 판을 돌려줘 `q = null` 로 **떨어지긴 한다**. 그런데 그건
  //   "없어서 안 나온" 것이지 **안 내주기로 한** 것이 아니다 — 언젠가 유저 마을에 판이 서면
  //   그날 촌장 없는 마을이 촌장 대사로 의뢰를 건넨다. ⇒ **뜻을 여기 적어 둔다**(회부: 유저 마을 의뢰 정본).
  if (_isPlayerVillage(vid)) return null;
  let rows = [];
  try { rows = ledger.board(vid | 0) || []; } catch (e) { return null; }
  if (!rows.length) return null;
  const food = (H.foodItems instanceof Set) ? H.foodItems : new Set();
  const toItem = (res) => { try { return ledger.deliverable.toEcon.get(res) || null; } catch (e) { return null; } };
  const urg = (r) => r.remain / Math.max(1, r.qty);
  //   ★[T1341] 켬 — 갚음이 없으니 "먹을 것으로 갚는 의뢰"를 앞세울 까닭이 없다: 가장 급한 것 하나 · 갚음 칸은 비운다(끔 = 종전 그대로).
  const edible = T1341 ? [] : rows.filter((r) => { const it = toItem(r.rewItem); return it && food.has(it); });
  //   ★[T1368 · Q19] 켬 — 새 사람이 맨손 · 조잡한 도구로 낼 수 있는 의뢰를 먼저(장부 정본 `newbieHas` · 없으면 종전 차례)
  const newbie = (T1341 && typeof ledger.newbieHas === 'function') ? rows.filter((r) => ledger.newbieHas(r.item)) : [];
  const pool = edible.length ? edible : newbie.length ? newbie : rows;
  pool.sort((a, b) => urg(b) - urg(a));
  const r = pool[0];
  if (T1341) return { item: r.item, qty: r.qty, remain: r.remain, rewItem: null, rewQty: 0, rewPlayerItem: null, meal: false };
  return { item: r.item, qty: r.qty, remain: r.remain, rewItem: r.rewItem, rewQty: r.rewQty,
    rewPlayerItem: toItem(r.rewItem), meal: edible.length > 0 };
}

// 촌장의 첫 마디 — 인사 + 첫 의뢰 제안 + **방향은 대사로**(화살표 금지 · §9.5).
// ★[T56 2026-09-02] 아래 표를 **내보낸다**(`dirWord`) — 쓰러짐의 외침이 방위를 말해야 하는데,
//   같은 8방 표를 두 벌 두면 그게 사본이고 "촌장은 해 지는 쪽이라는데 외침은 서쪽"이 된다.
//   §9.5(화살표 금지 · 방향은 대사로)의 어휘가 이 세계에서 하나여야 한다.
//   ★[T1204] 몸은 서버 · 클라 공용 정본 `public/dir-word.js` 로 옮겼다(글자 그대로) — 「지금 할 일」 칸(클라)이 같은 파일을 읽는다(사본 0).
const _DIRWORD = require('../public/dir-word.js').dirWord;
/** 사람이 세운 마을인가 — 정본은 `villages` 의 `econ.founder` 하나다(여기서 다시 풀지 않는다). */
function _isPlayerVillage(vid) {
  try {
    const list = _villages();
    const v = list && list.find((x) => x.id === (vid | 0));
    return !!(v && v.player);
  } catch (e) { return false; }
}
function greetLines(vid, playerId, pos) {
  const a = arrivalOf(vid);
  const q = pickFirstQuest(vid);
  const s = stateOf(playerId);
  const ko = (r) => { try { return H.Events.koRes(r); } catch (e) { return r; } };
  const lines = [];
  // ★★[T167 2026-09-10] **유저 마을엔 촌장이 없다 — 길드장이 써 둔 소개문이 그 자리에 선다.**
  //   T128 이 시작 화면 줄에 실은 그 한 줄(`/소개`)을 **여기서도 부른다**(문장의 집이 하나다 · 사본 0).
  //   ⚠소개문이 없으면 종전 인사 그대로다 — 빈 줄을 만들지 않는다.
  const _intro = (_isPlayerVillage(vid) && H.introOfVillage) ? String(H.introOfVillage(vid) || '').trim() : '';
  if (_intro) {
    lines.push(`"${_intro}"`);
  } else if (s.first_done) {
    lines.push('또 왔는가. 손이 여물었군.');
  } else {
    lines.push('낯선 얼굴이군. 어디서 왔나.');
  }
  if (q) {
    const j = (n) => { const c = n.charCodeAt(n.length - 1); return (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? '이' : '가'; };
    const n = ko(q.item);
    lines.push(T1341 ? `요즘 ${n}${j(n)} 달리네. ${q.remain}만 구해다 주면 고맙겠네.`   // ★[T1341] 켬 — 갚는 말 0
      : `요즘 ${n}${j(n)} 달리네. ${q.remain}만 구해다 주면 ${ko(q.rewItem)}(으)로 갚음세.`);
    if (a) {
      const where = a.kind === 'dock' ? `${_DIRWORD(-a.faceX, -a.faceY)} 강가로 가 보게` : `${_DIRWORD(-a.faceX, -a.faceY)} 들로 나가 보게`;
      lines.push(`${where}.`);
    }
  } else {
    // ★[T62] 쉼터가 서 있으면 그것을 가리킨다 — 모닥불은 쉼터가 없던 시절의 말이다.
    let _sh0 = null; try { _sh0 = H.shelterOf ? H.shelterOf(vid) : null; } catch (e) { _sh0 = null; }
    // ★★[T540 추신2 · 재민 09-30] **이미 쉼터 안에 선 사람**에게 "쉼터에서 쉬게"는 헛말이다 ⇒ 그 자리엔 마을 근황 한 줄
    //   (`_newsLine` — 시작 화면 근황 · 촌장 브리핑과 같은 생성기 · 새 문장 0). 쉼터 밖이면 종전 그대로(방향을 준다).
    //   안인가 = 쉼터 발자국 [cx−5..cx]×[cy−5..cy−2](`_vbFootprint('shelter')` 그 렉트 · T520 도착 칸이 여기다).
    const _inSh = !!(_sh0 && pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && (() => {
      const px = Math.floor(pos.x / SZ), py = Math.floor(pos.y / SZ);
      return px >= _sh0.cx - 5 && px <= _sh0.cx && py >= _sh0.cy - 5 && py <= _sh0.cy - 2; })());
    if (_inSh) lines.push(_newsLine(vid));
    else lines.push(_sh0 ? '지금은 급한 일이 없네. 마을 쉼터에서 쉬게.' : '지금은 급한 일이 없네. 모닥불 곁에서 쉬게.');
  }
  return { lines, quest: q, arrive: a ? { kind: a.kind } : null };
}

// ★납품 훅 — zone.js `tryVillageDeliver` 가 성사 직후 한 줄로 부른다.
//   여기서 하는 일: 누적 기여(=T11 이 재사용할 **하나의** 카운터) · 곳간 이펙트 · 훅 대사 · 빈터 권리.
//   ⚠아이템을 새로 주지 않는다(밥은 그 의뢰의 보상이다 — B-1 물리 상한 캐논).
function onDeliver(player, r, vid) {
  if (!ready() || !player || !r || !r.ok) return;
  const pid = player.playerId;
  const s = stateOf(pid);
  const day = (typeof H.gameDay === 'function') ? (H.gameDay() | 0) : -1;
  if (s.day !== day) { s.day = day; s.day_deliv = 0; s.day_fish = _fishN(player); }
  s.day_deliv = (s.day_deliv | 0) + 1;
  const a = arrivalOf(vid);
  const out = [];
  const done = !!(r.done);
  if (done) {
    s.contrib = (s.contrib | 0) + 1;
    if (!s.first_done) { s.first_done = 1; if (r.req && r.req.item) s.first_item = String(r.req.item); }
  }
  // ★[T1086] 첫 의뢰 — 시작 마을 의뢰 하나를 다 채운 순간: 빈터 권리 + 마을 사람 권함(위 손잡이 주석 · 끔이면 셋 다 거짓)
  //   권함 자리는 `membership` 정본이 건다(`H.offerJoin` — 이미 마을 사람 · 이미 권함 · 초대제 마을이면 거짓). 말은 아래 촌장 한 통이 한다.
  const _fj = T1086 && done && s.start_vid != null && (vid | 0) === (s.start_vid | 0);
  const _fjLot = _fj && !s.lot_ok && !T1341;   // ★[T1341] 켬 — 첫 의뢰가 빈터를 내주지 않는다(선물 0 · 권함은 그대로)
  if (_fjLot) s.lot_ok = 1;
  const _fjOffer = _fj && typeof H.offerJoin === 'function' && H.offerJoin(player, vid | 0) === true;
  const _lot1 = T2442 && !T1341 && done && !s.lot_ok && s.contrib === 1 && !s.hooked && (s.contrib | 0) >= CFG.LOT_AFTER;   // ★[T2442] 첫 부탁이 이웃 마을 것 — 빈터 말은 아래 훅 한 통에 싣는다(두 통이면 뒤엣것이 밥 · 쉼터 말을 덮는다)
  if (_lot1) s.lot_ok = 1;
  const _fjLines = [];
  if (_fjOffer) _fjLines.push(T1086_JOIN_LINE);
  if (_fjLot) _fjLines.push(T1086_LOT_LINE);
  // 곳간 방향 이펙트 — "내가 낸 물건이 실제로 쌓인다"(§9.4 반응 ②). 새 패널이 아니라 한 번의 연출.
  if (a) out.push({ type: 'onboarding_fx', kind: 'granary', x: a.centerX, y: a.centerY, vid: vid | 0 });
  // ★촌장의 말은 **온보딩 전용 메시지**로 보낸다 — 근접 브리핑(`village_brief`)과 같은 통로를 쓰면
  //   0.7초마다 도는 그쪽이 이 말을 덮어쓴다(실측으로 그랬다). 그리는 건 클라의 같은 말풍선이다.
  if (done && s.contrib === 1 && !s.hooked) {
    s.hooked = 1;
    // ★★[T62 2026-09-03] §9.4 15~20분: *"납품 → **밥 + 공용 쉼터**"*.
    //   여태 이 자리엔 **밥만 있고 쉼터가 없었다** — 쉼터가 세계에 없었기 때문이다(보고 T62 §0-ⓒ).
    //   ⚠대사 정본은 여기다. 좌표는 **정본 하나**(`SimVillages.shelterOf`)를 부른다 — 자리를 다시 고르지 않는다.
    //   ⚠화살표 UI 는 없다(§9.5) — 방향은 촌장의 **말**로 준다(`_DIRWORD` 재사용).
    const _l = [T1341 ? T1341_THANKS : '잘했네. 오늘은 밥이라도 들게.'];   // ★[T1341] 켬 — 갚음 · 밥 0 · 고맙다는 말
    let _sh = null; try { _sh = H.shelterOf ? H.shelterOf(vid) : null; } catch (e) { _sh = null; }
    if (_sh && a) _l.push(`잠자리는 마을 쉼터를 쓰게 — ${_DIRWORD(_sh.x - a.x, _sh.y - a.y)}에 지붕 하나 있네.`);
    else if (_sh) _l.push('잠자리는 마을 쉼터를 쓰게 — 지붕 하나 내어 두었네.');
    //   ★[T1086] 첫 의뢰가 시작 마을이면 "며칠 일손을 보태면 …"(K-2 3회) 대신 지금 서는 두 단계(권함 · 빈터)를 그 자리에서 말한다.
    if (_fjLines.length) _l.push(..._fjLines.splice(0));
    else if (_lot1) _l.push(..._lotLines(s, vid).slice(1));
    else if (!T1341) _l.push('며칠 일손을 보태면 마을 끝 빈터 하나 내어줌세.');
    if (T1341) _l.push(_t1341LeftLine(s.contrib));   // ★[T1341] 켬 — 받아들임이 다음에 여는 것(인정 문턱 · 영토 안 집터)
    out.push(_t1086With({ type: 'onboarding_quest', vid: vid | 0, kind: 'hook', name: (a && a.name) || '', day, quest: null,
      lines: _l, state: publicState(pid) }, player));
  }
  //   ★[T1086] 훅이 이미 지나간 뒤(첫 납품이 다른 마을이었다 · 접속을 끊어 권함이 사라졌다)면 이 두 줄만 한 통으로.
  if (_fjLines.length) {
    out.push(_t1086With({ type: 'onboarding_quest', vid: vid | 0, kind: 'offer', name: (a && a.name) || '', day, quest: null,
      lines: _fjLines.splice(0), state: publicState(pid) }, player));
  }
  let _stSent = false;
  if (!T1341 && !s.lot_ok && (s.contrib | 0) >= CFG.LOT_AFTER) {   // ★[T1341] 켬 — 의뢰 n건이 빈터를 내주지 않는다(선물 0)
    s.lot_ok = 1;
    out.push({ type: 'onboarding_quest', vid: vid | 0, kind: 'lot', name: (a && a.name) || '', day, quest: null,
      lines: _lotLines(s, vid), state: publicState(pid) });
    out.push(_t1086With({ type: 'onboarding_state', state: publicState(pid) }, player));   // ★[T1086] 켬이면 가입 형편 칸도(끔 = 옛 바이트)
    _stSent = true;
  }
  //   ★[T1086] 켬 — 의뢰를 다 채울 때마다(그리고 권함 · 빈터가 선 때) 대본 상태 한 통 — 칸이 다음 단계를, HUD 가 계량기를 바로 본다.
  //     빈터가 첫 의뢰에 서면 종전 빈터 한 통(의뢰 3건째)이 안 가서 클라 계량기가 1에 멎어 보였다(e2e-onboarding "누적 기여 1/3" 실측). 끔이면 종전 그대로.
  if ((T1086 || T1341) && !_stSent && (done || _fjLot || _fjOffer)) out.push(_t1086With({ type: 'onboarding_state', state: publicState(pid) }, player));
  _save(pid, s);
  if (H.send && player.ws) for (const m of out) { try { H.send(player.ws, m); } catch (e) {} }
}
// ★[T2442] 켬 — 빈터는 시작 마을 것이다: 이웃 마을에서 열려도 어느 마을 어귀인지 이름으로 말한다(끔 · 이름을 모름 = 종전 두 줄)
function _startName(s) { const a = s && s.start_vid != null ? arrivalOf(s.start_vid) : null; return (a && a.name) || ''; }
function _lotLines(s, vid) {
  const n = T2442 ? _startName(s) : '';
  if (!n) return _LOT_LINES.slice();
  return [(vid | 0) === (s.start_vid | 0) ? '고맙네. 일손을 보탰으니 자네 터를 잡을 만하네.' : `고맙네. 자네 이야기는 ${n} 마을에도 전하겠네.`, `${n} 마을 어귀 빈터를 쓰게 — 거기다 자네 집을 올리게.`];
}
// ★[T2442] 이 재료 한 번이 빈터를 여나 → 시작 마을 이름('' = 모름) | null(안 연다) — 존의 알림과 `onSiteGive` 가 같이 부른다. 시작 마을이 없는 몸은 열 빈터가 없다.
function siteOpens(player) {
  if (!T2442 || T1341 || !ready() || !player) return null;
  const s = stateOf(player.playerId);
  return (s.lot_ok || s.start_vid == null) ? null : _startName(s);
}
// ★★[T2506 2027-01-02 · PM 카드 · ★끔 기본(재민 판정 앞) · 손잡이 `T2506_GIVE_LOT` '1' 만 켬] **제 마을 곳간에 나무나 돌을 한 번 넣어도 빈터가 열린다** — 판정 139 의 「집터 재료 한 번」과 같은 문(`onSiteGive` · 기여 0).
//   왜: 집을 짓는 중인 마을에서만 재료를 받아(겨울 · 새 세계 첫날 0곳) 첫날 손님은 부탁이 설 때까지 기다린다(보고/T2472). 시작 마을 곳간만 · 나무 · 돌만(먹을 것 · 광석은 안 친다) · 한 개부터.
const T2506_GIVE = process.env.T2506_GIVE_LOT === '1';
function giveOpens(player, vid, taken) {   // → 시작 마을 이름('' = 모름) | null(안 연다)
  if (!T2506_GIVE || !taken || !((taken.wood | 0) >= 1 || (taken.stone | 0) >= 1)) return null;
  const n = siteOpens(player);
  return n != null && (stateOf(player.playerId).start_vid | 0) === (vid | 0) ? n : null;
}
// ★[T2442] 부탁을 이미 채워 둔 저장 손님 — 다시 들어올 때 한 번 열고 한 번 말한다(그 뒤는 `lot_ok` 가 막는다)
function _lotCatchUp(player) {
  if (!T2442 || T1341) return false;
  const s = stateOf(player.playerId);
  if (s.lot_ok || s.start_vid == null || (s.contrib | 0) < Math.max(1, CFG.LOT_AFTER)) return false;
  s.lot_ok = 1; _save(player.playerId, s);
  const v = s.start_vid | 0;
  H.send(player.ws, { type: 'onboarding_quest', vid: v, kind: 'lot', name: _startName(s), day: (typeof H.gameDay === 'function') ? (H.gameDay() | 0) : -1, quest: null, lines: _lotLines(s, v), state: publicState(player.playerId) });
  return true;
}
const _LOT_LINES = ['이만하면 우리 마을 사람일세.', '어귀 빈터를 쓰게 — 거기다 자네 집을 올리게.'];   // 빈터 권리 말(납품 · 재료 가져오기 두 문이 같은 말 — 사본 0)
// ★[T1189 ⑤] 공사에 재료 가져오기 — 지금 단계 자재를 다 채운 한 번(`done`)이 부탁 하나를 다 채운 것과 같은 +1(문 24 ③ "완수 1건 = +1").
//   계량기는 그대로 하나(`contrib`) · 빈터 문턱(`LOT_AFTER`)도 같은 줄로 본다. 밥 · 훅 대사 · 첫 의뢰 권함은 부탁의 몫이라 여기서 안 건다.
function onSiteGive(player, done, vid) {
  const one = siteOpens(player) != null;   // ★[T2442] 켬 — 단계가 안 찼어도 받아들여진 한 번이면 빈터(기여는 아래 종전 줄 그대로)
  if (!ready() || !player || (!done && !one)) return false;
  const pid = player.playerId, s = stateOf(pid), out = [];
  if (done) s.contrib = (s.contrib | 0) + 1;
  const a = arrivalOf(vid);
  if (!T1341 && !s.lot_ok && (one || (s.contrib | 0) >= CFG.LOT_AFTER)) {   // ★[T1341] 켬 — 빈터 선물 0(납품과 같은 줄)
    s.lot_ok = 1;
    out.push({ type: 'onboarding_quest', vid: vid | 0, kind: 'lot', name: (a && a.name) || '', day: (typeof H.gameDay === 'function') ? (H.gameDay() | 0) : -1, quest: null,
      lines: _lotLines(s, vid), state: publicState(pid) });
  }
  out.push(_t1086With({ type: 'onboarding_state', state: publicState(pid) }, player));
  _save(pid, s);
  if (H.send && player.ws) for (const m of out) { try { H.send(player.ws, m); } catch (e) {} }
  return true;
}
// 어획 마릿수 — **낚시 정본의 필드 이름 그대로**(`zone.js` `_fishStats`: casts·caught·missed·kg…).
//   ★1차에 `f.n` 을 봤다. 그런 필드는 없다 — 하루 정산이 늘 0 이었을 것이다(조용히 틀리는 종류).
function _fishN(player) { const f = player && player.fishStats; return (f && Number.isFinite(f.caught)) ? (f.caught | 0) : 0; }

// ═══ ④ 빈터 권리 — 기존 클레임 규칙에 게이트 하나 ═══════════════════════════
//
// ★최소형(§4): 누적 기여 N회를 채우면 **도착한 그 마을 어귀**의 지정 구역에서
//   개인 사유지를 걸 수 있다(길드 영토 요건을 그 구역에서만 면제). 구역 밖은 종전 그대로다.
function vacantZoneOf(vid) {
  const a = arrivalOf(vid);
  if (!a) return null;
  const m = T2444 ? _lotMoved(vid) : null; if (m) return _lotZone(m.cx, m.cy, true);   // ★[T2444] 옮긴 빈터
  return { cx: a.cx, cy: a.cy, r: CFG.VACANT_R, x: a.x, y: a.y, rPx: CFG.VACANT_R * SZ };
}
// ★★[T2444] 옮긴 빈터의 장부 — 마을마다 { cx, cy, old: 앞서 옮겼던 자리들 }. 옮긴 때에만 한 줄 적는다(다시 켜도 같은 답 · 안 옮긴 마을은 줄이 없다).
//   왜: 저장 세계 51마을 가운데 여름 1 · 가을 8 · 겨울 12 마을은 빈터가 밭으로 다 덮여, 빈터 권리를 받은 손님이 "빈 자리가 없습니다" 앞에서 멎었다(보고/T2444).
let _lotMv = null;
function _lotMoved(vid) {
  if (!_lotMv) {
    const d = _db(); if (!d) return null;
    _lotMv = new Map();
    try { for (const r of d.prepare('SELECT vid, a FROM onboarding_lot').all()) { try { _lotMv.set(r.vid | 0, JSON.parse(r.a)); } catch (e) {} } } catch (e) {}
  }
  return _lotMv.get(vid | 0) || null;
}
function _lotZone(cx, cy, moved) { return { cx, cy, r: CFG.VACANT_R, x: cx * SZ + SZ / 2, y: cy * SZ + SZ / 2, rPx: CFG.VACANT_R * SZ, ...(moved ? { moved: true } : {}) }; }
function lotMove(vid, cx, cy) {   // 빈터를 이 칸으로 — 앞 자리는 `old` 에 남긴다(거기 터를 잡은 사람의 넓히기)
  if (!T2444 || !arrivalOf(vid)) return false;
  const k = vid | 0, m = _lotMoved(k); if (!_lotMv) return false;
  const q = { cx, cy, old: m ? [...(m.old || []), [m.cx, m.cy]] : [] }; _lotMv.set(k, q);
  const d = _db(); if (d) try { d.prepare('INSERT OR REPLACE INTO onboarding_lot (vid, a) VALUES (?, ?)').run(k, JSON.stringify(q)); } catch (e) { console.error('[onboarding] 옮긴 빈터 저장 실패:', e.message); }
  return true;
}
function lotMovedFor(pid) { const v = T2444 && ready() ? stateOf(pid).start_vid : null; return v != null && !!_lotMoved(v); }
//   이 사람의 빈터들(지금 것이 맨 앞) — 옮기지 않은 마을이면 하나. 제 개인 땅이 든 빈터가 있으면 그것만: 옛 빈터에 터를 잡은 사람은 거기서 종전대로 넓힌다.
function _lotZones(pid, vid) {
  const z = vacantZoneOf(vid), a = z && z.moved ? arrivalOf(vid) : null; if (!a) return z ? [z] : [];
  const L = [z, ...((_lotMoved(vid).old) || []).map(([x, y]) => _lotZone(x, y, true)).reverse(), { cx: a.cx, cy: a.cy, r: CFG.VACANT_R, x: a.x, y: a.y, rPx: CFG.VACANT_R * SZ }];
  const mine = H.ownsIn ? L.filter((q) => H.ownsIn(pid, q)) : [];
  return mine.length ? mine : L;
}
function vacantLotAllows(player, px, py) {
  if (!ready() || !player) return false;
  const s = stateOf(player.playerId);
  //   ★[T1341] 켬 — 뜻을 옮긴다: 빈터 권리 = 시작 마을이 **받아들인 뒤**(인정 구성원 · T1137 정본 술어 그대로) · 기여로 선 `lot_ok` 는 안 본다.
  if (T1341) {
    if (s.start_vid == null || !H.isRecognized) return false;
    let ok = false; try { ok = !!H.isRecognized(player, s.start_vid | 0); } catch (e) { ok = false; }
    if (!ok) return false;
  } else
  if (!s.lot_ok || s.start_vid == null) return false;
  return _lotZones(player.playerId, s.start_vid).some((z) => Math.hypot(z.x - px, z.y - py) <= z.rPx);   // ★[T2444] 안 옮긴 마을은 종전 하나 그대로
}

// ═══ 상태 · 메시지 ═══════════════════════════════════════════════════════════
function publicState(playerId) {
  const s = stateOf(playerId);
  const z = s.start_vid != null ? (_lotZones(playerId, s.start_vid)[0] || null) : null;   // ★[T2444] 옛 빈터에 터를 잡은 사람에게는 그 빈터
  return { vid: s.start_vid, firstItem: s.first_item, firstDone: !!s.first_done,
    contrib: s.contrib | 0, need: (T1341 && H && (H.memberNeed | 0) > 0) ? (H.memberNeed | 0) : CFG.LOT_AFTER, lotOk: !!s.lot_ok, ...(T2442 && !T1341 ? { siteLot: 1, ...(T2506_GIVE ? { giveLot: 1 } : {}) } : {}),   // ★[T2442] siteLot = 집터 재료 한 번이 빈터를 연다(칸이 읽는다 · 끔 = 칸 없음)  // ★[T1341] 켬 — 다음 문턱 = 인정(빈터 3건 문턱은 안 탄다)
    lot: z ? { x: z.x, y: z.y, r: z.rPx } : null,
    day: { day: s.day, deliv: s.day_deliv | 0, fish: 0 },
    ...(T1204 ? { shelter: _t1204Shelter(s.start_vid) } : {}) };   // ★[T1204] 시작 마을 쉼터의 설 자리(존 로컬 px · 없으면 null · 끔 = 옛 바이트)
}
// 하루 정산 — **이력서 데이터 재사용**(새 패널 금지 · HUD 한 줄).
function daySummary(player) {
  const s = stateOf(player.playerId);
  const day = (typeof H.gameDay === 'function') ? (H.gameDay() | 0) : -1;
  const fishNow = _fishN(player);
  if (s.day !== day) { s.day = day; s.day_deliv = 0; s.day_fish = fishNow; _save(player.playerId, s); }
  const fish = Math.max(0, fishNow - (s.day_fish | 0));
  const parts = [];
  if (fish > 0) parts.push(`물고기 ${fish}`);
  if ((s.day_deliv | 0) > 0) parts.push(`납품 ${s.day_deliv | 0}`);
  return { day, fish, deliv: s.day_deliv | 0, text: parts.length ? `오늘: ${parts.join(' · ')}` : '' };
}
// 촌장의 첫 인사 한 통 — 근접 인사(`onboarding_greet`)와 촌장 몸(★[T529] `villages.js` 생활층)이 **같은 이 함수**를 부른다.
//   ★`by` = 말하는 몸(NPC pid)이 있을 때만 싣는다 — 없으면 종전 바이트 그대로(클라는 `by` 가 있으면 그 사람 입에 말풍선을 건다 · T126 문법).
function sendGreet(player, vid, by) {
  if (!ready() || !player || !H.send || !player.ws || vid == null) return false;
  const g = greetLines(vid, player.playerId, { x: player.x, y: player.y });   // ★[T540 추신2] 선 자리(쉼터 안이면 근황 한 줄)
  const a = arrivalOf(vid);
  H.send(player.ws, _t1086With({ type: 'onboarding_quest', vid, kind: 'greet', name: (a && a.name) || '',
    day: (typeof H.gameDay === 'function') ? (H.gameDay() | 0) : 0,
    lines: g.lines, quest: g.quest, state: publicState(player.playerId), ...(by != null ? { by } : {}) }, player));   // ★[T1086] 켬이면 가입 형편 칸(끔 = 옛 바이트)
  return true;
}
// ★[T1086] 가입 형편이 바뀐 뒤(마을 문 · 소속 명령 · 종전 문턱 권함) 칸이 바로 보게 대본 상태를 한 통 더 — 끔이면 무동작(옛 바이트).
//   ⚠`arrive` 는 안 싣는다 — 클라는 그 칸이 오면 마을 쪽으로 몸을 돌린다(첫 도착 한 번의 연출).
function pushState(player) {
  if (!T1086 || !ready() || !player || !H.send || !player.ws) return false;
  try { H.send(player.ws, _t1086With({ type: 'onboarding_state', state: publicState(player.playerId) }, player)); } catch (e) { return false; }
  return true;
}
// ★[T1392] 첫 집터 · 간이 움집 단계가 바뀐 뒤 — 제 집 줄기 칸(다음 재료 자리)이 바로 보게 한 통(켬 `T1341` 에서만 · 존은 `T1392_FIRST_LOT` 켬에서만 부른다).
function pushOwn(player) {
  if (!T1341 || !ready() || !player || !H.send || !player.ws) return false;
  try { H.send(player.ws, _t1086With({ type: 'onboarding_state', state: publicState(player.playerId) }, player)); } catch (e) { return false; }
  return true;
}
// zone.js `handleMessage` 가 한 줄로 넘긴다.
function handleMsg(player, msg) {
  if (!ready() || !player || !msg || !H.send || !player.ws) return;
  const t = msg.type;
  if (t === 'onboarding_state') {
    _lotCatchUp(player);   // ★[T2442]
    //   ★[T1086] 켬 — 접속해 다시 물으면(클라는 접속마다 한 번 묻는다) 빈터 권리가 선 시작 마을의 권함을 다시 건다(권함은 몸의 메모리 칸이라 접속을 끊으면 사라진다).
    //     걸지 말지는 `membership.offerFirst` 정본이 판다(이미 마을 사람 · 초대제 마을이면 안 건다) · 끔이면 이 줄이 무동작.
    if (T1086 && typeof H.offerJoin === 'function') { const st0 = stateOf(player.playerId); if (st0.lot_ok && st0.start_vid != null) H.offerJoin(player, st0.start_vid | 0); }
    H.send(player.ws, _t1086With({ type: 'onboarding_state', state: publicState(player.playerId), arrive: arrivalOf(stateOf(player.playerId).start_vid) }, player));
  } else if (t === 'onboarding_greet') {
    const vid = msg.vid != null ? (msg.vid | 0) : stateOf(player.playerId).start_vid;
    if (vid == null) return;
    // ★★[T529] 이 사람의 인사를 **촌장 몸**이 맡았으면(손잡이 켬 · 도착 · 촌장 있음) 거리 문 인사는 안 보낸다 — 두 번 말하지 않는다.
    //   손잡이 끔이면 촌장 줄이 없어 거짓이다(비트 동일).
    //   ⚠클라는 한 번만 묻는다(`onbGreeted`) ⇒ 셋째 인자 `true` = "물었다"를 남긴다 — 촌장이 못 오고 끝나면 그때 이 한 통을 대신 보낸다.
    if (H.chiefGreetHas && H.chiefGreetHas(player.pid, vid, true)) return;
    sendGreet(player, vid);
  } else if (t === 'onboarding_day') {
    H.send(player.ws, { type: 'onboarding_day', summary: daySummary(player) });
  }
}

// HTTP — 시작 화면이 읽는다. **CORS 개방**: 로비는 central 오리진에서 뜨고 존은 다른 호스트다
//   (`/lifedbg`·`/roomdbg` 와 같은 규약 — 민감 정보 없음: 마을 이름·인구대·근황 한 줄뿐).
function httpStartInfo(req, res) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  // ★★[T115] `?as=<이름>` — 로비는 **아직 로그인 전**이라 자기 `player_id` 를 모른다.
  //   게스트 토큰으로 물으면 안 된다(그건 열쇠다 · 배치 13). 그래서 **이름**으로 묻고 세는 건 서버가 한다.
  //   ⚠못 물어봐도 **막지 않는다** — 친구 칸이 0 일 뿐 시작 화면은 그대로 뜬다.
  let friendVids = null, memberVid = null;
  try {
    const q = String(req.url || '').split('?')[1] || '';
    const m = /(?:^|&)as=([^&]*)/.exec(q);
    const asName = m ? decodeURIComponent(m[1]).trim() : '';
    //   ⚠**여기서 기다리지 않는다.** 캐시로만 답하고 갱신은 뒤에서 돈다(`friends.js nameVids` 주석 —
    //     1차 실장이 여기서 기다렸다가 온보딩 대본의 시계를 밀어 하네스를 깼다).
    if (asName && H && H.friendVidsByName) friendVids = H.friendVidsByName(asName);
    //   ★[T159] 소속도 같은 이름으로 묻는다 — **접속 중인 사람만** 답이 있다(위 `member` 칸 주석).
    if (asName && H && H.memberVidByName) memberVid = H.memberVidByName(asName);
  } catch (e) { friendVids = null; }
  try { res.end(JSON.stringify(startInfo({ friendVids, memberVid }))); }
  catch (e) { res.end(JSON.stringify({ ok: false, err: e.message })); }
}

module.exports = {
  _t1204Probe: (host, vid) => { const k = H; H = host || {}; try { return { has: T1204, sh: _t1204Shelter(vid), none: _t1204Shelter(99999) }; } finally { H = k; } },   // ★[T1204] 하네스 — 상태 칸이 서나 · 쉼터 자리(정본 `shelterOf`)를 그대로 싣나(존 손 대신 넘긴 손 · 읽기만)
  CFG, init, ready, invalidate,
  arrivals, arrivalOf, arriveFor, startGauges,
  startInfo, httpStartInfo, characterOf, worldSectors, SECTORS, CHARS, popBand, busyBand,
  pickFirstQuest, greetLines, sendGreet, onDeliver, onSiteGive, siteOpens, giveOpens, handleMsg, daySummary, __isPlayerVillage: _isPlayerVillage,
  noteVillage,   // ★[T19] 마을이 하나 늘었을 때 그 곳만 굽는다
  dirWord: _DIRWORD,   // ★[T56] 방위말 정본 — 쓰러짐의 외침이 촌장과 **같은 어휘**를 쓴다
  T1086, T1086_JOIN_LINE, T1086_LOT_LINE, pushState, pushOwn,
  T1341, T1341_THANKS, _t1341Own, _t1341LeftLine,   // ★[T1341] 제 집 줄기 · 의뢰 갚음 0 — 손잡이 · 촌장 말 · 칸(하네스가 정본 그대로 부른다)   // ★[T1086] 첫 의뢰 = 빈터 + 마을 사람 권함 — 손잡이 · 촌장 말 두 줄(정본 · `membership.firstJoinChat` 이 부른다) · 칸 갱신

  T2444, lotMove, lotMovedFor, vacantZoneOf, vacantLotAllows, publicState, stateOf,
  // ★하네스용 — **정본을 그대로 내준다**(하네스가 산출을 다시 짜면 사본이다)
  __probe: { computeArrivals: _computeArrivals, terrainAdapter: _terrainAdapter, boundaryCells: _boundaryCells,
    reaches: _reaches, save: _save, blank: _BLANK, cache: _cache, SZ,
    arrStat: () => Object.assign({}, _arrStat, { saved: _arrSaved ? _arrSaved.size : null }),   // ★[T1587] 도착 지점 — 읽은 것 · 구운 것 · 지형이 막아 다시 구운 것(하네스 읽기만)
    // ★하네스가 **실지도로 조립한** 도착 지점 표를 그대로 꽂는다 — 그래야 아래 권리·구역 판정이
    //   라이브와 **같은 함수**를 밟는다(하네스가 판정을 다시 짜면 그게 사본이다).
    setArrivals: (m) => { _arrCache = m; _arrDone = true; return _arrCache.size; },
    clearCache: () => { _cache.clear(); _countsCache = { at: 0, byName: null }; } },
};
