// === server/forage.js — 맨손 채집(잔가지·자갈·섬유) [재민 확정 2026-08-28] =======
//
// 재민 원문: *"돌멩이를 줍고 나뭇가지를 줍고"* · 채집 방식 확정:
//   **낙하물 스캐터 금지 — 이미 렌더된 자연물이 채집원이다.**
//   덤불 E = 잔가지 · 물가 바위밭/자갈 지형 E = 자갈 · 갈대 군락 E = 섬유.
//   땅에 아이템을 흩뿌리지 않는다("소품 밀도 낮게, 스폰 광장이 첫인상" 캐논 위반).
//
// ★★고갈은 **개체별 lazy 번영도**다 — 낚시 자리(`fishing.js`)·광맥(`mined_cells`)과 **같은 문법**:
//   ① 안 건드린 자리는 **저장하지 않는다**(없으면 = 만땅).
//   ② 시간은 **조회할 때** 닫힌 해로 한 번에 적분한다(틱 비용 0 · dt 가 며칠이어도 오차 없음).
//   새 물리를 발명하지 않았다 — 이미 두 번 쓴 문법을 세 번째로 쓴다.
//
// ★★반독점(재민 논의 확정):
//   · **전역 공유 풀 금지.** 고갈은 개체(덤불 하나·셀 하나)에만 걸린다 —
//     한 자리에 눌러앉은 사람은 **자기 앞 덤불만** 죽이고, 옆 사람은 옆 덤불을 쓴다.
//   · 리필은 **재료 티어에 비례**. 잔가지·자갈·섬유는 **시작 재료**라 희귀해질 이유가 없다 —
//     분 단위로 찬다(`FORAGE_REFILL_MIN` 기본 3분). 편재성 캐논.
//   · **소스 다종화** — 잔가지는 덤불에서도, 숲 바닥에서도 나온다.
//
// ⚠영속하지 않는다(메모리 Map). 분 단위 리필이라 재기동이 곧 "만땅"이고, 그건 위 ①과 같은 뜻이다.
//   (광맥은 게임일 단위라 영속이 필요했지만, 여기는 그 층이 아니다.)
'use strict';
const _num = (k, d) => { const v = parseFloat(process.env[k]); return Number.isFinite(v) ? v : d; };
const CFG = {
  CAP: Math.max(1, Math.round(_num('FORAGE_CAP', 4))),          // 한 개체가 품고 있는 양
  REFILL_MIN: _num('FORAGE_REFILL_MIN', 3),                     // 바닥에서 만땅까지(분)
  COOLDOWN_MS: Math.max(0, Math.round(_num('FORAGE_COOLDOWN_MS', 900))),  // 한 번 훑는 데 드는 시간
  BUSH_PX: _num('FORAGE_BUSH_PX', 56),                          // 덤불로 손이 닿는 거리
  CELL_PX: 32,
  // ★★[T347 2026-09-22] **"도보 15초" 를 여기로 옮겼다** — 이 수는 마을 채집 감사의 기준이고
  //   군락을 심는 자리를 정한 수다(`scripts/audit-village-forage.js` R = MOVE_SPEED × 15 = 960px = 30셀 ·
  //   `scripts/plan-village-forage.js` 가 링 700~840 + 군락 반경 110 = 950 < 960 으로 **그 안에** 심는다).
  //   여태 그 15 는 **감사 스크립트 안에만** 있었다. 이제 행위 층(`villages.js _t347Scan`)도 같은 수를
  //   봐야 하므로 정본을 하나로 둔다 — 두 벌이면 "감사는 통과인데 채집꾼은 못 간다"가 된다(실측으로 겪었다:
  //   나무 반경 16셀로 스캔했더니 **51마을 전부 군락 0**이었다 · 최근접 군락 중앙 858px = 26.8셀).
  //   ⚠새 수가 아니다 — 옮긴 것이다. 거리는 `MOVE_SPEED × WALK_SEC` 로 **부르는 쪽이** 유도한다.
  WALK_SEC: _num('FORAGE_WALK_SEC', 15),
};
const KO = { twig: '잔가지', pebble: '자갈', fiber: '풀', brine: '짠물' };
// ⚠갯벌 산출(굴·해조·전복)의 이름표는 여기 안 적는다 — `tidal.js` 가 정본이고 zone 의 표에 **주입**한다.

// ── lazy 번영도 ─────────────────────────────────────────────────────────────
const _state = new Map();   // key → { v, t }   (없으면 만땅)
function left(key, now) {
  if (key == null) return CFG.CAP;   // ★[자염] 고갈 없는 소스
  const rec = _state.get(key);
  if (!rec) return CFG.CAP;
  const min = (now - rec.t) / 60000;
  const v = Math.min(CFG.CAP, rec.v + (CFG.REFILL_MIN > 0 ? (min / CFG.REFILL_MIN) * CFG.CAP : CFG.CAP));
  return v;
}
// 한 줌 가져간다. 남은 게 없으면 0.
function take(key, now, n = 1) {
  if (key == null) return n;   // ★[자염] 고갈이 없는 소스(바다) — 상태를 만들지 않는다
  const v = left(key, now);
  if (v < n) { _state.set(key, { v, t: now }); return 0; }
  const after = v - n;
  if (after >= CFG.CAP - 1e-9) _state.delete(key);   // 만땅이면 안 적는다(위 ①)
  else _state.set(key, { v: after, t: now });
  return n;
}
function reset() { _state.clear(); }
function size() { return _state.size; }

// ── 이 자리는 무엇을 주는가 ─────────────────────────────────────────────────
//   ctx: { forestMult(x,y), isRock(x,y), isWater(x,y) }
//   ★지형을 여기서 다시 풀지 않는다 — 정본 술어를 **주입받는다**(사본 계측기 금지와 같은 규약).
// ★`salt.js` 는 **늦게** 부른다 — `forage` 는 아주 이른 모듈이라 맞물림을 만들지 않는다.
let _S = null;
function _Salt() { if (!_S) _S = require('./salt'); return _S; }
// ★[T52] 갯벌 정본도 같은 규약으로 **늦게** 부른다(맞물림 금지 — `salt` 와 같은 자리).
let _T = null;
function _Tidal() { if (!_T) _T = require('./tidal'); return _T; }
const RING = (() => {
  const o = [];
  for (const r of [2, 6]) for (let a = 0; a < 8; a++) {
    const th = a * Math.PI / 4;
    o.push([Math.round(Math.cos(th) * r), Math.round(Math.sin(th) * r)]);
  }
  return o;
})();
const RING_PX = Math.max(...RING.map(([dx, dy]) => Math.hypot(dx, dy))) * CFG.CELL_PX;   // ★[T1065] 링 가장 바깥 반경(px) — ③′ 바위 개체 둘레(표에서 유도)
// ★덤불은 여기 없다 — **파괴형 채집**(`zone.tryGather` 의 `berry_bush` 산출)이 맡는다.
//   재민 확정 "덤불 E = 잔가지"는 그쪽 산출에 잔가지를 넣어 지켰다(열매·풀과 함께 나온다).
//   여기는 **개체가 곁에 없을 때** 땅 자체가 주는 것들이다(비파괴 · 개체별 lazy 고갈).
const PICK = 'pebble';   // ★[T2463] 지목해 주울 수 있는 것 하나 — 바위 덩이 곁 자갈
function sourceAt(x, y, ctx) {
  // ★[T2463] 줍기 지목(`ctx.pick`) — 바위 덩이 곁이면 물가 · 갯벌이어도 그 자갈이다. 칸 · 고갈 · 거리는 아래 '바위 곁' 갈래와 같은 것.
  if (ctx.pick === PICK && ctx.rockNear && ctx.rockNear(x, y, RING_PX)) {
    return { kind: PICK, key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '바위 곁', picked: true };
  }
  // ★★⓪ 갯벌 — **바다에 접한 뭍**. [자염 배치 2026-09-01 재민 확정 ①]
  //   ★새 개체도 새 지형층도 없다: 판정은 `salt.isTidalFlat` 하나이고, 그건 이미 있는 두 술어
  //     (해안선 타일 · 강호수 셀)의 차집합일 뿐이다. **갯벌은 배치하는 게 아니라 있는 것이다.**
  //   ★**용기가 없으면 이 갈래가 아예 안 열린다** — 그래서 물병 없이 바닷가에 서면
  //     종전대로 ① 갈대가 나온다(기존 동작을 안 뺏는다). 손으로 물을 뜰 수는 없다는 게 전부다.
  //   ★고갈은 다른 갈래와 **같은 문법**(개체별 lazy · 셀 키)이지만, 바다는 마르지 않는다 —
  //     실질 병목은 `CFG.COOLDOWN_MS`(한 번 뜨는 시간)와 **들고 갈 수 있는 무게**다.
  //     ⇒ 리필을 만땅으로 둔다(`brine` 키는 상태를 안 적는다 = 위 ①과 같은 뜻).
  if (ctx.isSea && _Salt().isTidalFlat(x, y, ctx)) {
    // ⓪-a **짠물** — 병이 있으면 물을 뜬다(T3 · 기존 동작 그대로 · 고갈 없음).
    if (ctx.hasVessel) return { kind: 'brine', key: null, where: '갯벌' };
    // ⓪-b ★★[T52] **갯벌 채집** — 병이 없으면 손으로 캔다.
    //   ★두 갈래의 순서가 곧 계약이다: 병을 들고 갯벌에 서면 **여전히 짠물이 먼저**다
    //     (자염의 동선을 안 뺏는다 — 물을 뜨러 온 사람이 굴을 캐고 있으면 그게 결함이다).
    //     굴을 캐려면 병을 두고 오면 된다. **무엇을 들고 가느냐가 판단이 된다.**
    //   ★물이 차 있으면 `pickAt` 이 null 을 낸다 ⇒ 아래 ① 갈대로 떨어진다(기존 동작 유지).
    //   ★고갈은 **여기엔 있다**(짠물과 다르다): 바다는 안 마르지만 **조개밭은 마른다**.
    //     키를 셀로 잡아 개체별 lazy 번영도 그대로 — 한 자리에 눌러앉으면 그 자리만 죽는다.
    const got = _Tidal().pickAt(x, y);
    if (got) {
      return { kind: got, key: `t:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`,
               where: `갯벌(${_Tidal().tideKo()})` };
    }
  }
  // ① 갈대 군락 — 물 **바로 옆**. (목이 마르면 위에서 물 마시기로 갈라진다)
  const adj = [[CFG.CELL_PX, 0], [-CFG.CELL_PX, 0], [0, CFG.CELL_PX], [0, -CFG.CELL_PX]];
  // ★★⓪-c **민물 채수** — 병이 있으면 강·호수·샘의 물을 담는다. [T54 재민 확정 2026-09-02]
  //   ★갯벌(⓪) **뒤, 갈대(①) 앞**이다(카드가 정한 우선순위). 왜 갈대보다 앞인가:
  //     물가에서 병을 들고 있다는 것 자체가 **판단**이다 — 물을 뜨러 온 사람이 갈대를 베고 있으면
  //     그게 결함이다(⓪-a 가 짠물에서 이미 세운 계약의 민물판).
  //   ★★**갈대를 뺏지 않는다.** 이 갈래는 `hasVessel` 이라야 열리고, 병을 다 채우면 병이 없어지므로
  //     **스스로 닫힌다** — 그 다음 E 는 종전대로 갈대다. 병이 없는 사람은 애초에 아무것도 안 바뀐다.
  //   ★★**목마른 사람의 동작도 안 뺏는다.** `zone.tryGather` 는 갈증이 95% 아래면 **그 자리에서 마신다** —
  //     여기로 내려오지도 않는다. ⇒ 담기는 "목이 안 마를 때 물가에서 하는 일"이 된다(갈대와 같은 자리).
  //   ★고갈 없음(`key: null`) — 강은 마르지 않는다. 짠물과 **같은 이유·같은 문법**이고,
  //     실질 병목은 `COOLDOWN_MS`(한 되 뜨는 시간)와 들고 갈 수 있는 무게다.
  //   ⚠**바다는 여기서 걸러야 한다** — `ctx.isWater` 는 해안선 띠를 **포함한다**(자염 §0 실측).
  //     안 거르면 갯벌에서 짠물 대신 민물이 나온다(세계가 거짓말을 한다).
  if (ctx.hasVessel) {
    for (const [dx, dy] of adj) {
      const wx = x + dx, wy = y + dy;
      const _well = !!(ctx.isWell && ctx.isWell(wx, wy));   // ★[T509] 우물 칸 — 민물(손잡이 끔이면 `isWell` 없음 = 종전)
      const _st = !_well && !!(ctx.isStream && ctx.isStream(wx, wy));   // ★[T585] 개울 칸 — 민물(개울 없으면 `isStream` 없음 = 종전)
      if (!ctx.isWater(wx, wy) && !_well && !_st) continue;
      if (!_well && !_st && ctx.isSea && ctx.isSea(wx, wy)) continue;
      return { kind: _Tidal().FRESH, key: null, where: _well ? '우물' : _st ? '개울' : '물가' };
    }
  }

  for (const [dx, dy] of adj) if (ctx.isWater(x + dx, y + dy)) {
    return { kind: 'fiber', key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '갈대 군락' };
  }
  // ★★[T1368 · 검사 카드 T1354 Q16] 켬(`T1341_OWN_HOUSE` — 존이 `ctx.rockFirst` 로 넘긴다)이면 **바위 덩이 곁은 숲 바닥보다 자갈이 먼저**다.
  //   왜: 「지금 할 일」이 "바위 곁에서" 를 가리키는데 숲 마을에선 그 바위 곁 칸이 ② 숲 바닥이라 맨손 E 가 잔가지만 줬다(네 시작 마을 중 셋 · 자갈 0) —
  //   새 사람이 안내만으로 조잡한 돌괭이 · 돌도끼(자갈)를 못 만든다. 자갈은 그 바위 곁 땅에서 나온다(③′ 그 판정 · 링 반경 그대로 · 새 수 0 · 주머니에 넣어 주지 않는다).
  //   숲 바닥 잔가지는 바위 곁이 아닌 숲 칸 · 덤불에서 그대로 나온다. 끔 = `rockFirst` 없음 = 아래 종전 차례 그대로(바이트 같음).
  //   ★[T2158] 존이 이제 늘 `rockFirst` 를 넘긴다(손잡이 밖 — T1368 은 카드 규약으로 켬 안에 넣었을 뿐 · 플레이어 줍기만 이 ctx 를 쓴다). 칸 없는 부름(하네스 · 자)은 종전 차례.
  if (ctx.rockFirst && ctx.rockNear && ctx.rockNear(x, y, RING_PX)) {
    return { kind: 'pebble', key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '바위 곁' };
  }
  // ② 숲 바닥 — 삭정이가 발에 걸린다(잔가지의 둘째 소스)
  if (ctx.forestMult(x, y) > 1.5) {
    return { kind: 'twig', key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '숲 바닥' };
  }
  // ③ 물가 바위밭·자갈 지형 — 둘레에 바위나 물이 있는 땅
  for (const [dx, dy] of RING) {
    const cx = x + dx * CFG.CELL_PX, cy = y + dy * CFG.CELL_PX;
    if (ctx.isRock(cx, cy) || ctx.isWater(cx, cy)) {
      return { kind: 'pebble', key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '자갈 지형' };
    }
  }
  // ③′ ★[T1065 2026-11-02] **바위 덩이(개체) 둘레도 같은 자갈 땅이다** — 위 ③ 의 "둘레에 바위가 있는 땅"을 바위 개체에도 적용한다(링 반경 그대로 · 새 수 0).
  //   왜: T1065 켬이면 맨손 채석이 닫힌다 → 마을 어귀에 심은 바위 군락(재민 #58 · `groves`)이 맨손 자갈 소스였던 15곳(1,200px 안)이 첫 급조 도구를 못 만든다(돌괭이도 자갈 3).
  //   ⇒ 바위는 그대로 두고 그 곁 자갈을 손으로 줍는다. `ctx.rockNear` 는 켬 판만 준다(끔 = 없음 = 종전 바이트).
  if (ctx.rockNear && ctx.rockNear(x, y, RING_PX)) {
    return { kind: 'pebble', key: `c:${Math.floor(x / CFG.CELL_PX)}_${Math.floor(y / CFG.CELL_PX)}`, where: '바위 곁' };
  }
  return null;   // ★들판 한복판엔 주울 게 없다 — "어디서 주울까"가 판단이 되게 한다
}
// ★★[T52] **바다 갈래만** 보는 술어 — zone 의 입력 경로(`tryGather`)가 묻는다.
//   왜 필요한가: `tryGather` 는 물가에서 갈래를 가르는데 바다 쪽 게이트가 **"병이 있나"** 였다.
//   그래서 병 없는 사람은 갯벌에 서도 "짠물이다"만 듣고 **`tryForage` 에 도달하지 못했다** —
//   `sourceAt` 에 갈래를 넣는 것과 **그 갈래에 도달하는 것은 다른 명제**다(족보 (83)의 입력판).
//   ★서버 하네스는 `tryForage` 를 직접 불러 이 함정을 못 봤고 **실클라 하네스가 잡았다**(T3 물병과 같은 족).
//   ⇒ 게이트를 "여기서 **바다 것**이 열리나"로 바꾼다. ①갈대·②숲·③자갈은 여기서 안 센다 —
//     그걸 세면 바닷가에서 갈대가 열려 `drinkBrine` 안내를 덮는다(종전 동작을 뺏는 것이다).
function seaSourceAt(x, y, ctx) {
  const s = sourceAt(x, y, ctx);
  if (!s) return null;
  if (s.kind === 'brine') return s;
  return _Tidal().isCatch(s.kind) ? s : null;
}
module.exports = { CFG, KO, left, take, reset, size, sourceAt, seaSourceAt, RING, RING_PX, PICK };
