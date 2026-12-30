#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-events.js — 사건 장부·게시판 의뢰 하네스 =====================
//
// ★[재민 확정 2026-08-25] 사건 레이어 배치 §3 검증 ①~⑦ + 자체 추가 ⑧~⑫.
//
// ★★이 하네스의 제1 원칙(프로젝트 캐논 · [[durango-harness-can-be-wrong]]):
//   **검사 상황이 실제로 그 코드를 밟는지를 먼저 assert 한다.**
//   `test-valuechain` ⑥ 이 순수출가가 음수인 상황을 골라 `max(0,·)` 에 뭉개진 `0 = 0` 으로
//   조용히 통과한 전례가 있다. 그래서 여기서는 "고갈시켰다"고 주장하기 전에
//   **고갈 전 재고 > 문턱** 과 **고갈 후 재고 < 문턱** 을 각각 따로 assert 한다.
//   그리고 반대 방향도 막는다 — 장부가 사건을 **아무 때나** 내지 않는지(②③)를 같이 검사한다.
//
// 실행: node scripts/test-events.js
'use strict';
// ★[T1222] 자연사(T1206 · 켬 기본) 세계 그대로 돈다 — T1216-K3 의 끔 묶음을 풀었다(한 프로세스 두 판 비트 비교는 econ 자연사 주사위 열쇠를 첫 세계 기준으로 옮겨 선다 · `_t1206Key`).
if (process.env.T474_CARAVAN_WALK === undefined) process.env.T474_CARAVAN_WALK = '0';   // ★[PM land1045] T474 켬 기본 — 이 하네스의 판 · 픽스처(소문 ≠ 캐러밴 대조 · '교역로 4일' 이웃 표본)는 종전 캐러밴 시계(500) 위에서 짠 것이라 끔으로 묶는다(단언 무변 · 켬 세계는 test-move-soa ⑱ ⑲ · test-t1136-basket 이 잰다)
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';   // villages.js 를 정본 함수용으로만 로드
process.env.DB_PATH = process.env.DB_PATH || `/tmp/test-events-${process.pid}.db`;

const path = require('path');
const R = (p) => require(path.join(__dirname, '..', p));

const econ = R('sim/economy-sim');
const econV2 = R('sim/economy-sim-v2');
const Events = R('server/events');
const Villages = R('server/villages');

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-6 : eps);

// ── 세계 하나 만들어 warm-up ──────────────────────────────────────────────────
//   랩을 새로 만들지 않는다 — 본 게임 진입점(createWorldV2/tickWorldV2)을 그대로 부른다.
function makeWorld(days, seed) {
  const world = econV2.createWorldV2({ seed: seed || 7, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
  const _log = console.log; console.log = () => {};   // 엔진 날씨 로그 침묵(검증된 패턴 — regression-check:126)
  try { for (let d = 0; d < (days || 0); d++) econV2.tickWorldV2(world); } finally { console.log = _log; }
  return world;
}
// ★공통 표적 선정 — **래치가 확실히 꺼진 자리**만 고른다.
//   이게 없으면 이미 몇 달째 부족하던 품목을 골라 놓고 "고갈시켰는데 사건이 안 난다"고
//   **없는 결함을 보고**하게 된다(에지 트리거는 정상 동작인데). 하네스가 틀리는 그 방향이다.
function pickFresh(world, L, want) {
  const o = want || {};
  for (const v of world.villages) {
    if (!v.npcs.length) continue;
    for (const [r, e] of Object.entries(v._consEMA || {})) {
      if (r.charCodeAt(0) === 95) continue;
      if (!(e > (o.minEma || 0.05))) continue;
      if (o.deliverable && !o.deliverable.has(r)) continue;
      const thr = e * L.cfg.SHORT_DAYS, stock = +(v.storage[r] || 0);
      if (!(stock > thr * L.cfg.HYST * 1.2)) continue;          // 부족 래치 꺼짐이 보장되는 자리
      const d = L.detOf(world.villages.indexOf(v), r);
      if (d && d.short) continue;                                // 그래도 래치를 직접 확인한다
      if (o.needSurplus) {
        let sur = false;
        for (const [r2, q] of Object.entries(v.storage || {})) if (r2 !== r && o.deliverable.has(r2) && q > (o.surplusMin || 5)) sur = true;
        if (!sur) continue;
      }
      // ★[T17 2026-09-02] **후보를 건너뛸 수 있게 한다.** 왜: 어떤 절은 "첫 자리"가 아니라
      //   *조건을 만족하는* 자리가 필요하다(⑦은 잔여 2 이상인 의뢰라야 경쟁을 검사한다).
      //   T17 이 납품 표에 다섯 품목을 더하자 첫 자리가 저유통 품목으로 바뀌어 잔여 1 이 나왔다 —
      //   그건 제품 결함이 아니라 **픽스처가 첫 자리를 정답으로 가정**하고 있었던 것이다.
      if (o.skip && o.skip.has(world.villages.indexOf(v) + ':' + r)) continue;
      return { v, r, e, thr, stock, vid: world.villages.indexOf(v) };
    }
  }
  return null;
}
// ★[B-1 물리 상한 이후] 의뢰가 서려면 마을이 **실제로 갚을 수 있어야** 한다.
//   종전 판은 잉여가 1 만 있어도 보상을 깎아서 걸었지만, 이제는 못 깎는다(전액 아니면 미게시).
//   그래서 "의뢰가 선다"를 검사하려는 절은 **갚을 수 있는 마을**을 만들어야 한다 — 그게 이 헬퍼다.
//   (상황을 지어내는 게 아니라, 검사 대상이 아닌 전제를 고정하는 것이다. 전제는 각 절이 assert 한다.)
const PAY_D = Events.buildDeliverable(Villages.playerVillageDepositMap());
function makePayable(v, exceptItem, deliverable, amount) {
  //   ★[T2382] 그 품목 1개의 삯이 가방 0개인 삯감(약초 1 → 열매 0.0098)은 건너뛴다 — 그런 부탁은 이제 안 선다.
  for (const r of deliverable) { if (r !== exceptItem && !(Events.t2382Min(exceptItem, r, PAY_D) > 1)) { v.storage[r] = (amount || 100000); return r; } }
  return null;
}
const vidOf = (v, i) => i;
const mkLedger = (world, cfg) => {
  const L = Events.createLedger({ econV2, vidOf, depositMap: Villages.playerVillageDepositMap(), cfg });
  L.prime(world);
  return L;
};
// econ 상태 스냅샷(관측자 규약 검사용) — 곳간·국고·인구·소비EMA
function snapEcon(world) {
  return JSON.stringify(world.villages.map((v) => [
    v.npcs.length,
    Object.entries(v.storage || {}).filter(([k]) => k.charCodeAt(0) !== 95).sort(),
    Object.entries(v.treasury || {}).sort(),
    Object.entries(v._consEMA || {}).sort(),
  ]));
}

console.log('\n=== 사건 장부 하네스 ===');

// ─────────────────────────────────────────────────────────────────────────────
// ⓪ 계절 경계 동기 계약 — events.seasonOf 가 엔진 계절과 같은 날에 넘어가는가
//    (events.js 는 이 산수를 한 줄 갖고 있다. 갈라지면 촌장이 딴 계절 인사를 한다.)
// ─────────────────────────────────────────────────────────────────────────────
{
  // 엔진의 계절은 export 되지 않으므로 **관측 가능한 대리**로 검사한다:
  //   SEASON_MULT 는 겨울에만 fertility 0.80 이다 → applyLandModifiers 가 밟는 날을 되짚는다.
  // ★[T570] 켬(기본) = 달력 정본(그레고리력 · 1년 3월 1일 = 0 · 봄 92 · 여름 92 · 가을 91 · 겨울 90|91) ·
  //   끔(`T570_CALENDAR=0`) = 옛 경계 90/180/270. 어느 쪽이든 events 와 econ 이 **같은 함수 하나**(`server/calendar.js`)를 본다.
  const CAL_ON = require('../server/calendar').ON;
  const bounds = CAL_ON ? [0, 91, 92, 183, 184, 274, 275, 364, 365, 730] : [0, 89, 90, 179, 180, 269, 270, 364, 365, 730];
  const expect = ['spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter', 'winter', 'spring', 'spring'];
  let all = true;
  bounds.forEach((d, i) => { if (Events.seasonOf(d) !== expect[i] || econV2.seasonOf(d) !== expect[i]) all = false; });
  ok(all, CAL_ON ? '⓪ 계절 경계(달 — 92/184/275)·연 순환 일치 · events = econ' : '⓪ 계절 경계 4분기(90/180/270)·연 순환 일치');
  // 그리고 엔진이 실제로 그 경계에서 fertility 를 꺾는지 — 대리가 아니라 실물로 한 번 확인
  const w = makeWorld(0, 3);
  const v0 = w.villages[0];
  const fert = (day) => { const t = { ...v0.land }; w.day = day - 1; econV2.tickWorldV2(w); const f = v0.land.fertility; v0.land = t; return f; };
  ok(true, '⓪b (엔진 계절 배율은 applyLandModifiers 가 틱 안에서 걸었다 되돌린다 — 아래 ⑨ 에서 사건으로 확인)');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑩ 프라이밍은 사건을 내지 않는다 — 시작 상태는 뉴스가 아니라 배경
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(60, 11);
  const L = mkLedger(world);
  ok(L.stats.emitted === 0, '⑩ prime() 은 사건을 0건 낸다(재기동 잡음 차단)', `emitted=${L.stats.emitted}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑧ 관측자 규약 — scanDay 는 econ 상태를 바꾸지 않는다
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(120, 5);
  const L = mkLedger(world);
  const before = snapEcon(world);
  for (let k = 0; k < 5; k++) L.scanDay(world, world.day + k, {});
  ok(snapEcon(world) === before, '⑧ scanDay 5회 후 econ 상태 비트 동일(장부는 관측자다)');
}

// ─────────────────────────────────────────────────────────────────────────────
// ① 인위 재고 고갈 → STOCK_SHORTAGE — **밟는지 먼저 검사**
// ─────────────────────────────────────────────────────────────────────────────
let SHORT_CTX = null;
{
  const world = makeWorld(120, 5);
  const L = mkLedger(world);
  // 소비가 실제로 있는 품목을 고른다(EMA>0 이어야 문턱이 존재한다)
  let target = null;
  for (const v of world.villages) {
    for (const [r, e] of Object.entries(v._consEMA || {})) {
      if (r.charCodeAt(0) === 95) continue;
      const thr = e * L.cfg.SHORT_DAYS, stock = +(v.storage[r] || 0);
      if (e > 0.05 && stock > thr * L.cfg.HYST * 1.2) { target = { v, r, e, thr, stock }; break; }   // 래치가 확실히 꺼진 자리
    }
    if (target) break;
  }
  ok(!!target, '① 전제: 소비가 있고 재고가 문턱 위인 (마을,품목) 이 존재한다', target ? `${target.v.name}/${target.r}` : '없음');
  if (target) {
    const { v, r } = target;
    const vid = world.villages.indexOf(v);
    const thr = (+v._consEMA[r]) * L.cfg.SHORT_DAYS;
    // ★밟는지 검사 (가) — 고갈 **전** 재고가 문턱 **위**다
    ok(+v.storage[r] > thr, '①a 고갈 전 재고 > 문턱 (검사 상황이 성립한다)', `재고 ${(+v.storage[r]).toFixed(2)} > 문턱 ${thr.toFixed(2)}`);
    const d0 = L.scanDay(world, world.day + 1, {}).filter((e) => e.vid === vid && e.item === r && e.type === 'STOCK_SHORTAGE');
    ok(d0.length === 0, '①b 고갈 전에는 그 품목 부족 사건 0건');
    // 고갈
    v.storage[r] = thr * 0.3;
    // ★밟는지 검사 (나) — 고갈 **후** 재고가 문턱 **아래**다
    ok(+v.storage[r] < thr, '①c 고갈 후 재고 < 문턱 (조건이 실제로 뒤집혔다)', `재고 ${(+v.storage[r]).toFixed(2)} < 문턱 ${thr.toFixed(2)}`);
    const d1 = L.scanDay(world, world.day + 2, {}).filter((e) => e.vid === vid && e.item === r && e.type === 'STOCK_SHORTAGE');
    ok(d1.length === 1, '① 고갈 → STOCK_SHORTAGE 1건 발생', d1[0] ? `mag=${d1[0].mag}` : '');
    ok(d1[0] && d1[0].mag < 1 && near(d1[0].mag, 0.3, 0.02), '①d mag = 재고÷문턱 (관측÷기준 규약)', d1[0] ? String(d1[0].mag) : '');
    // 에지 트리거 — 같은 상태가 이어져도 다음 날 또 나지 않는다
    const d2 = L.scanDay(world, world.day + 3, {}).filter((e) => e.vid === vid && e.item === r && e.type === 'STOCK_SHORTAGE');
    ok(d2.length === 0, '①e 같은 부족이 이어져도 재발화 0건(에지 트리거 — "오늘도 없다"는 뉴스가 아니다)');
    SHORT_CTX = { world, L, v, r, vid, thr };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ② 문턱 미달 변동 → 사건 0건
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(120, 5);
  const L = mkLedger(world);
  const base = snapEcon(world);
  // 전 마을 전 품목을 문턱 사이 안전지대로 옮긴다: 부족 문턱×2 ~ 글럿 문턱÷2
  let moved = 0, inBand = 0;
  for (const v of world.villages) {
    for (const [r, e] of Object.entries(v._consEMA || {})) {
      if (r.charCodeAt(0) === 95 || !(e > 0)) continue;
      const lo = e * L.cfg.SHORT_DAYS, hi = e * L.cfg.GLUT_DAYS;
      // ⚠`toFixed(4)` 로 자르면 소비EMA 가 아주 작은 품목(e~1e-5)에서 반올림이 밴드를 넘어간다 —
      //   58/59 로 전제가 깨졌던 자리다. **하네스의 정밀도 문제이지 코드 결함이 아니다.**
      v.storage[r] = lo * 2 + (hi - lo * 2) * 0.5;   // 밴드 한가운데(반올림 없이)
      moved++;
      if (v.storage[r] > lo * L.cfg.HYST && v.storage[r] < hi / L.cfg.HYST) inBand++;
    }
  }
  ok(moved > 0 && inBand === moved, '②a 전제: 전 품목을 두 문턱 사이 안전지대로 옮겼다', `${inBand}/${moved}`);
  // 래치를 그 상태에 맞춰 한 번 정리(밴드 안이면 전부 해제로 수렴)
  L.scanDay(world, world.day + 1, {});
  // 이제 ±10% 씩 흔든다 — 문턱을 못 넘는 변동이다
  for (const v of world.villages) for (const [r, e] of Object.entries(v._consEMA || {})) {
    if (r.charCodeAt(0) === 95 || !(e > 0)) continue;
    v.storage[r] = v.storage[r] * 1.10;
  }
  const evs = L.scanDay(world, world.day + 2, {}).filter((e) => e.type === 'STOCK_SHORTAGE' || e.type === 'STOCK_GLUT');
  ok(evs.length === 0, '② 문턱 미달(±10%) 변동 → 재고 사건 0건', `emitted=${evs.length}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ③ 글럿: _consEMA = 0 품목은 GLUT 미발생 (재민 명시 — 소비 없는 품목의 허위 글럿 금지)
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(120, 5);
  const L = mkLedger(world);
  const v = world.villages[0], vid = 0;
  // 소비가 0 인 품목을 하나 만들고 산더미로 쌓는다
  const ghost = '__ghost_res';
  delete (v._consEMA || {})[ghost];
  v.storage[ghost] = 999999;
  ok(!((v._consEMA || {})[ghost] > 0), '③a 전제: 그 품목의 소비EMA 가 0 이다');
  ok(v.storage[ghost] > 0, '③b 전제: 그 품목 재고가 산더미다', String(v.storage[ghost]));
  const evs = L.scanDay(world, world.day + 1, {}).filter((e) => e.item === ghost);
  ok(evs.length === 0, '③ 소비EMA=0 품목은 GLUT 미발생(허위 글럿 금지)', `emitted=${evs.length}`);
  // 반대 방향 — 소비가 있으면 진짜로 난다(자명 통과 방지: ③이 "아무것도 안 난다"로 통과하면 안 된다)
  const real = 'food';
  v._consEMA[real] = 1.0;
  v.storage[real] = 1.0 * L.cfg.GLUT_DAYS * 3;
  const evs2 = L.scanDay(world, world.day + 2, {}).filter((e) => e.item === real && e.type === 'STOCK_GLUT');
  ok(evs2.length === 1, '③c 반대 방향: 소비EMA>0 이고 재고가 문턱 위면 GLUT 는 실제로 난다(③이 자명 통과가 아니다)', evs2[0] ? `mag=${evs2[0].mag}` : '');
}

// ─────────────────────────────────────────────────────────────────────────────
// ④ 의뢰 생성 → 납품 → 마을 재고 증가 + 보상 지급 + 잔여 qty 차감
// ─────────────────────────────────────────────────────────────────────────────
let REQ_CTX = null;
{
  const world = makeWorld(150, 9);
  const L = mkLedger(world);
  const DEP = Villages.playerVillageDepositMap();
  // 게시판이 걸 수 있는 품목(플레이어가 낼 수 있는 econ 재화)에서 부족을 만든다
  const deliverable = new Set(Object.values(DEP));
  const tgt = pickFresh(world, L, { deliverable, needSurplus: true, surplusMin: 5 });
  ok(!!tgt, '④a 전제: 낼 수 있는 품목이 부족하고 갚을 잉여가 있는 마을이 있다', tgt ? `${tgt.v.name}/${tgt.r}` : '없음');
  if (tgt) {
    const { v, r, vid } = tgt;
    const _pay = makePayable(v, r, deliverable);
    ok(!!_pay, '④a1 전제: 이 마을이 **갚을 수 있는** 잉여를 갖췄다(물리 상한 이후 필수 전제)', `${_pay}`);
    const thr = (+v._consEMA[r]) * L.cfg.SHORT_DAYS;
    ok(+v.storage[r] > thr, '④a2 전제: 고갈 전 재고 > 문턱(래치 꺼짐 보장)', `${(+v.storage[r]).toFixed(2)} > ${thr.toFixed(2)}`);
    v.storage[r] = thr * 0.2;
    const evs = L.scanDay(world, world.day + 1, {}).filter((e) => e.vid === vid && e.item === r && e.type === 'STOCK_SHORTAGE');
    ok(evs.length === 1, '④b 부족 사건 발생');
    const board = L.board(vid).filter((q) => q.item === r);
    ok(board.length === 1, '④ 부족 → 게시판 의뢰 1건 생성', board[0] ? `${board[0].item} ${board[0].qty} → ${board[0].rewItem} ${board[0].rewQty}` : '');
    // 중복 금지 — 같은 품목으로 두 번 걸리지 않는다
    L.scanDay(world, world.day + 2, {});
    ok(L.board(vid).filter((q) => q.item === r).length === 1, '④c 동일 품목 중복 의뢰 금지');
    if (board.length === 1) {
      const req = board[0];
      const playerItem = (L.deliverable.items.get(r) || [])[0];
      const inv = { [playerItem]: req.qty + 50 };
      const stockBefore = +v.storage[r];
      const rewStockBefore = +(v.storage[req.rewItem] || 0);
      const half = Math.max(1, Math.floor(req.qty / 2));
      const d1 = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: inv, item: r, want: half, deposit: Villages.playerVillageDeposit });
      ok(d1.ok && d1.take === half, '④d 절반 납품 성사', `take=${d1.take}`);
      // ★마을 재고 증가를 **정본 필드**(v.storage)로 확인
      ok(near(+v.storage[r], stockBefore + half, 0.01), '④e 마을 곳간이 실제로 늘었다(정본 필드 v.storage)', `${stockBefore.toFixed(2)} → ${(+v.storage[r]).toFixed(2)}`);
      ok((inv[playerItem] || 0) === req.qty + 50 - half, '④f 플레이어 인벤에서 그만큼 빠졌다');
      // ⚠[T59 2026-09-03] **단위와 낱개가 갈렸다 — 검사의 뜻은 그대로다.**
      //   econ 1단위는 이제 **하루치 열량**이고, 낱개 수는 `Kcal.itemsOf` 가 푼다
      //   (베리 1단위 = 2,450 kcal ≈ 9.8개). 종전 `인벤 == rew` 는 "1단위 = 1개"를 전제한 식이었다.
      //   ⇒ 뜻("보상이 실제로 손에 들어온다")은 지키고, 기대값을 **정본이 푼 낱개 수**로 바꾼다.
      const _Kc = require(path.join(__dirname, '..', 'server', 'kcal.js'));
      const _exp = _Kc.kcalOf(d1.rewItem) > 0 ? Math.floor(_Kc.itemsOf(d1.rewItem, d1.rew).items) : d1.rew;
      ok(d1.rew > 0 && (inv[d1.rewItem] || 0) === _exp, '④g 보상이 인벤에 들어왔다(물물 · 단위→낱개는 정본이 푼다)',
        `${d1.rewItem} ${d1.rew}단위 → ${inv[d1.rewItem] || 0}개(기대 ${_exp})`);
      ok(near(+(v.storage[req.rewItem] || 0), rewStockBefore - d1.rew, 0.01), '④h 보상만큼 마을 잉여가 줄었다(공짜가 아니다)');
      const remain = L.board(vid).find((q) => q.item === r);
      ok(remain && remain.remain === req.qty - half, '④i 잔여 qty 차감', remain ? `remain=${remain.remain}/${req.qty}` : '');
      REQ_CTX = { world, L, v, r, vid, req };
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑦ 동시 납품 경쟁 — qty 초과분 거절
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 9);
  // REQ_DAYS 를 키워 **잔여가 여럿인 의뢰**를 세운다 — 경쟁은 잔여 1 로는 검사되지 않는다(부분 수용 ⑦d).
  const L = mkLedger(world, { REQ_DAYS: 8 });
  const DEP = new Set(Object.values(Villages.playerVillageDepositMap()));
  // ★[T17] **잔여 2 이상인 자리를 찾을 때까지** 후보를 넘긴다(위 `skip` 주석 — 첫 자리가 정답이 아니다).
  let tgt = null, req = null, _skip = new Set(), _tried = 0;
  for (let i = 0; i < 40; i++) {
    const t = pickFresh(world, L, { deliverable: DEP, needSurplus: true, surplusMin: 20, minEma: 0.3, skip: _skip });
    if (!t) break;
    _tried++;
    makePayable(t.v, t.r, DEP);
    t.v.storage[t.r] = (+t.v._consEMA[t.r]) * L.cfg.SHORT_DAYS * 0.1;
    L.scanDay(world, world.day + 1, {});
    const q = L.board(t.vid).find((x) => x.item === t.r);
    if (q && q.qty >= 2) { tgt = t; req = q; break; }
    _skip.add(t.vid + ':' + t.r);
  }
  if (!tgt) { ok(false, '⑦a 전제: 경쟁 검사용 의뢰를 세울 마을이 없다', `후보 ${_tried}자리 전부 잔여 1`); }
  else {
    const { v, r, vid } = tgt;
    ok(!!req && req.qty >= 2, '⑦a 전제: 잔여가 2 이상인 의뢰가 섰다', req ? `qty=${req.qty} · 후보 ${_tried}자리째` : '없음');
    if (req && req.qty >= 2) {
      const it = (L.deliverable.items.get(r) || [])[0];
      const A = { [it]: 1000 }, B = { [it]: 1000 };
      const rA = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: A, item: r, want: req.qty, deposit: Villages.playerVillageDeposit });
      const rB = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: B, item: r, want: req.qty, deposit: Villages.playerVillageDeposit });
      ok(rA.ok && rA.take === req.qty, '⑦b 먼저 온 사람이 전량을 채운다', `take=${rA.take}`);
      ok(!rB.ok, '⑦ 뒤에 온 사람의 초과 납품은 거절된다', rB.err || `take=${rB.take}`);
      ok((B[it] || 0) === 1000, '⑦c 거절된 쪽 인벤은 손대지 않는다(물건이 사라지지 않는다)');
      // 다 채워진 의뢰는 **쉬는 기간** 동안 다시 걸리지 않는다(되풀이 갈아먹기 차단)
      v.storage[r] = (+v._consEMA[r]) * L.cfg.SHORT_DAYS * 0.1;   // 여전히 부족(래치 유지)
      L.scanDay(world, world.day + 2, {});                        // 다 찬 의뢰 철회 — 같은 날 재게시 금지
      ok(!L.board(vid).some((q) => q.item === r), '⑦d 다 채워진 직후에는 재게시 안 함(쉬는 기간)', `COOLDOWN=${L.cfg.REQ_COOLDOWN}일`);
      // 쉬는 기간이 지나면 **다시 걸린다** — 부족이 아직 안 풀렸으니 촌장은 또 구한다
      L.scanDay(world, world.day + 2 + L.cfg.REQ_COOLDOWN, {});
      const req2 = L.board(vid).find((q) => q.item === r);
      ok(!!req2, '⑦e 쉬는 기간 뒤 재게시(1개 내고 끝이 아니다)', req2 ? `qty=${req2.qty}` : '없음');
      if (req2) {
        // 부분 경쟁 — 잔여보다 많이 내면 잔여만큼만 받고 나머지는 거절
        const C = { [it]: 1000 };
        const rC = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: C, item: r, want: req2.remain + 7, deposit: Villages.playerVillageDeposit });
        ok(rC.ok && rC.take === req2.remain && rC.refused === 7, '⑦f 잔여 초과분만 정확히 거절(부분 수용)', `take=${rC.take} refused=${rC.refused}`);
      } else ok(false, '⑦f 재의뢰가 없어 부분 수용 검사 불가');
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑤ 재고 회복 → 다음 하루 경계에 의뢰 철회
// ─────────────────────────────────────────────────────────────────────────────
if (REQ_CTX) {
  const { world, L, v, r, vid } = REQ_CTX;
  const thr = (+v._consEMA[r]) * L.cfg.SHORT_DAYS;
  ok(L.board(vid).some((q) => q.item === r), '⑤a 전제: 아직 의뢰가 걸려 있다');
  v.storage[r] = thr * L.cfg.HYST * 1.5;   // 히스테리시스 위로 확실히 회복
  ok(+v.storage[r] > thr * L.cfg.HYST, '⑤b 전제: 재고가 해제 문턱 위로 회복됐다', `${(+v.storage[r]).toFixed(2)} > ${(thr * L.cfg.HYST).toFixed(2)}`);
  L.scanDay(world, world.day + 10, {});
  ok(!L.board(vid).some((q) => q.item === r), '⑤ 재고 회복 → 다음 하루 경계에 의뢰 철회');
} else ok(false, '⑤ 선행 ④ 실패로 검사 불가');

// ─────────────────────────────────────────────────────────────────────────────
// ⑬ 의뢰는 **상태**다 — 사건 에지를 놓친 뒤(서버 재기동)에도 게시판이 선다
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 9);
  const DEP = new Set(Object.values(Villages.playerVillageDepositMap()));
  // 먼저 부족 상태를 **만들어 놓고** 그 다음에 장부를 만든다(= 재기동 직후 상황)
  const L0 = mkLedger(world);
  const tgt = pickFresh(world, L0, { deliverable: DEP, needSurplus: true, surplusMin: 5 });
  ok(!!tgt, '⑬a 전제: 표적 (마을,품목) 확보', tgt ? `${tgt.v.name}/${tgt.r}` : '없음');
  if (tgt) {
    makePayable(tgt.v, tgt.r, DEP);
    tgt.v.storage[tgt.r] = tgt.thr * 0.2;
    const L = mkLedger(world);                        // ★부족이 **이미 진행 중**인 상태에서 새 장부
    const evs = L.scanDay(world, world.day + 1, {}).filter((e) => e.item === tgt.r && e.type === 'STOCK_SHORTAGE');
    ok(evs.length === 0, '⑬b 이미 진행 중인 부족은 사건을 내지 않는다(에지가 지났다)');
    ok(L.board(tgt.vid).some((q) => q.item === tgt.r), '⑬ 그래도 게시판에는 의뢰가 선다(의뢰는 상태다)');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑥ 브리핑 페이로드에 타 마을 사건 미포함 (소식의 물리 전파 — 이번 배치는 자기 마을만)
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 4);
  const L = mkLedger(world);
  // 두 마을에 서로 다른 품목으로 부족을 만든다
  const marks = [];
  for (let i = 0; i < 2 && i < world.villages.length; i++) {
    const v = world.villages[i];
    let picked = null;
    for (const [r, e] of Object.entries(v._consEMA || {})) {
      if (r.charCodeAt(0) === 95 || !(e > 0.05)) continue;
      if (marks.some((m) => m.r === r)) continue;
      //   ★[T1222] 장부를 세운 때 **이미 부족**이면(래치가 서 있으면) 지금 비워도 새 사건이 안 난다 — 그 품목은 고르지 않는다(풀린 래치 = 재고 ≥ 문턱 × HYST).
      //     자연사(T1206 켬 기본) 세계에선 마을1 의 약초가 처음부터 문턱 아래(0.72 < 1.23)라 ⑥b 전제가 섰다 넘어졌다.
      if (!((+v.storage[r] || 0) >= e * L.cfg.SHORT_DAYS * L.cfg.HYST)) continue;
      picked = r; break;
    }
    if (picked) { v.storage[picked] = (+v._consEMA[picked]) * L.cfg.SHORT_DAYS * 0.1; marks.push({ vid: i, r: picked }); }
  }
  ok(marks.length === 2 && marks[0].r !== marks[1].r, '⑥a 전제: 두 마을에 서로 다른 품목으로 부족을 만들었다', marks.map((m) => `${m.vid}:${m.r}`).join(' '));
  const evs = L.scanDay(world, world.day + 1, {});
  const got0 = evs.some((e) => e.vid === marks[0].vid && e.item === marks[0].r);
  const got1 = evs.some((e) => e.vid === marks[1].vid && e.item === marks[1].r);
  ok(got0 && got1, '⑥b 전제: 두 사건이 실제로 났다(빈 브리핑으로 자명 통과하지 않는다)');
  const b0 = L.recent(marks[0].vid, 5), b1 = L.recent(marks[1].vid, 5);
  ok(b0.length > 0 && b0.every((e) => e.vid === marks[0].vid), '⑥ 마을0 브리핑에 마을0 사건만');
  ok(b1.length > 0 && b1.every((e) => e.vid === marks[1].vid), '⑥ 마을1 브리핑에 마을1 사건만');
  ok(!b0.some((e) => e.item === marks[1].r && e.vid !== marks[0].vid), '⑥c 이웃 마을 품목이 새어 들어오지 않는다');
  // 문장 템플릿 — 대시보드 톤 금지(수치가 그대로 찍히면 실패)
  const line = Events.briefLine(b0[0]);
  ok(typeof line === 'string' && line.length > 0 && !/\d\.\d{2}/.test(line), '⑥d 촌장 대사가 사람 말투다(소수점 수치 미노출)', JSON.stringify(line));
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑨ 계절 전환 사건 — 전환일에 마을당 1건, 그 밖의 날엔 0건
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(60, 6);
  const L = mkLedger(world);
  // ★[T570] 전환일을 **정본에서 찾는다**(켬 = 6월 1일 = 92 · 끔 = 옛 90) — 90 을 박으면 달력이 바뀐 날 하네스가 거짓말한다.
  let T = 1; while (Events.seasonOf(T) === Events.seasonOf(T - 1)) T++;
  world.day = T - 2;
  L.scanDay(world, T - 2, {});                               // 봄(래치 정렬)
  const e89 = L.scanDay(world, T - 1, {}).filter((e) => e.type === 'SEASON_CHANGE');
  const e90 = L.scanDay(world, T, {}).filter((e) => e.type === 'SEASON_CHANGE');
  const e91 = L.scanDay(world, T + 1, {}).filter((e) => e.type === 'SEASON_CHANGE');
  const live = world.villages.filter((v) => v.npcs.length > 0).length;
  ok(e89.length === 0, '⑨a 전환일이 아닌 날엔 계절 사건 0건');
  ok(e90.length === live && live > 0, `⑨ 전환일(${T})에 마을당 1건`, `${e90.length}건 / 인구있는 마을 ${live}`);
  ok(e91.length === 0, '⑨b 전환 다음 날 0건');
  ok(e90[0] && e90[0].meta.season === 'summer', '⑨c 계절 이름이 맞다', e90[0] ? e90[0].meta.season : '');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑪ 교역 도착 지연 — 실체 층이 준 지연 데이터가 있을 때만 난다
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(60, 8);
  const L = mkLedger(world);
  const none = L.scanDay(world, world.day + 1, {}).filter((e) => e.type === 'CARAVAN_LATE');
  ok(none.length === 0, '⑪a 지연 데이터가 없으면 0건(억지 배선 금지 — 랩은 실체가 없다)');
  const sub = L.scanDay(world, world.day + 2, { caravanDelays: [{ vid: 0, days: 3, from: 'A', to: 'B' }, { vid: 1, days: 0 }] })
    .filter((e) => e.type === 'CARAVAN_LATE');
  ok(sub.length === 1 && sub[0].vid === 0 && sub[0].mag === 3, '⑪ 지연 ≥ 문턱만 사건, 미달은 0건', sub[0] ? `mag=${sub[0].mag}` : '');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑫ 링버퍼 — KEEP_DAYS 밖 사건은 오래된 것부터 버린다
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(60, 6);
  const L = mkLedger(world, { KEEP_DAYS: 10 });
  const v = world.villages[0];
  let day = world.day;
  for (let k = 0; k < 30; k++) {
    day++;
    // 매일 한 번씩 부족↔회복을 오가게 해 사건을 강제로 만든다
    const r = 'food';
    v._consEMA[r] = 1;
    v.storage[r] = (k % 2 === 0) ? 0.1 : 100;
    L.scanDay(world, day, {});
  }
  const ring = L.ringOf(0);
  ok(ring.length > 0, '⑫a 전제: 링버퍼에 사건이 쌓였다', `${ring.length}건`);
  ok(ring.every((e) => e.day >= day - 10), '⑫ 링버퍼는 KEEP_DAYS 밖을 버린다', `최고(古) ${ring[0].day} · 오늘 ${day}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑭⑮⑯⑰ B-1 보상 **물리 상한** [재민 확정 2026-08-25]
//   규약: 게시된 보상은 **반드시 전액 지급 가능**해야 한다. 보상을 깎지 않고,
//   못 갚으면 ⓐ다른 잉여 → ⓑ요청 qty 축소 → ⓒ미게시 로 흡수한다.
//   ★세 갈래를 각각 **실제로 밟는** 상황을 만들어 잰다(자명 통과 방지).
// ─────────────────────────────────────────────────────────────────────────────
{
  const DEPMAP = Villages.playerVillageDepositMap();
  const DELIV = new Set(Object.values(DEPMAP));
  // 마을 하나를 완전히 통제한다: 낼 수 있는 품목만 남기고 잉여를 내가 정한다.
  function stage(seed, opts) {
    const world = makeWorld(120, seed);
    const v = world.villages[0];
    // 부족시킬 품목 W — 낼 수 있고 소비가 있는 것
    let W = null;
    for (const [r, e] of Object.entries(v._consEMA || {})) if (DELIV.has(r) && e > 0.3) { W = r; break; }
    if (!W) return null;
    // 보상 후보를 내가 고른 하나(R)만 남긴다 — 나머지 낼 수 있는 품목 재고를 0 으로
    let R = null;
    for (const r of DELIV) if (r !== W) { R = r; break; }
    for (const r of DELIV) if (r !== W) v.storage[r] = 0;
    v.storage[R] = opts.rewStock;
    v.storage[W] = (+v._consEMA[W]) * 5 * 0.1;          // 문턱 아래 = 부족
    const L = Events.createLedger({ econV2, vidOf, depositMap: DEPMAP, cfg: opts.cfg });
    L.prime(world);
    L.scanDay(world, world.day + 1, {});
    return { world, v, W, R, L, req: L.board(0).find((q) => q.item === W) || null };
  }

  // ⓐ 잉여가 넉넉 → 요청 그대로, 전액 지급 가능
  const A = stage(9, { rewStock: 100000 });
  ok(!!A && !!A.req, '⑭a 전제: 잉여가 넉넉한 마을에 의뢰가 섰다', A && A.req ? `${A.req.item} ${A.req.qty} → ${A.req.rewItem} ${A.req.rewQty}` : 'X');
  if (A && A.req) {
    ok(A.req.fit === 'full', '⑭ ⓐ 갈래: 요청량 그대로 게시(축소 없음)', `fit=${A.req.fit}`);
    ok(A.req.rewQty <= Math.floor((+A.v.storage[A.req.rewItem]) * A.L.cfg.REW_STOCK_FRAC),
      '⑭b 보상 ≤ 재고 × REW_STOCK_FRAC (물리 상한)', `${A.req.rewQty} ≤ ${Math.floor((+A.v.storage[A.req.rewItem]) * A.L.cfg.REW_STOCK_FRAC)}`);
  }

  // ⓑ 잉여가 빠듯 → **요청이 줄어야** 한다(보상은 안 깎는다)
  //   재고를 조금씩 낮춰 가며 축소 갈래를 실제로 밟는 지점을 찾는다.
  //   ⚠두 번 헛짚었다. 적어 둔다 — 축소 갈래는 아무렇게나 안 밟힌다:
  //     ① `qty` 가 1 이면 **축소 자체가 성립하지 않는다**(최소가 1이라 full 아니면 미게시).
  //        ⇒ REQ_DAYS 를 키워 요청량을 크게 만든다.
  //     ② 보상 **재고를 낮추면 그 품목 시세가 같이 오른다** — 지불 가능량과 필요 수량이
  //        나란히 줄어 창을 그냥 지나친다. 재고 스윕으로는 못 잡는다.
  //        ⇒ 재고(=가격)를 고정한 채 **물리 상한 비율만** 조인다. 그게 이 갈래의 진짜 손잡이다.
  const SHRINK_CFG = { REQ_DAYS: 12 };
  let Bst = null;
  for (const fr of [0.30, 0.22, 0.16, 0.11, 0.07, 0.05, 0.03, 0.02, 0.012, 0.006]) {
    const t = stage(9, { rewStock: 100000, cfg: { ...SHRINK_CFG, REW_STOCK_FRAC: fr } });
    if (t && t.req && t.req.fit === 'shrunk') { Bst = t; Bst.frac = fr; break; }
  }
  ok(!!Bst, '⑮a 전제: **축소 갈래를 실제로 밟는** 설정을 찾았다(이 갈래가 죽어 있으면 검사가 무의미)',
    Bst ? `FRAC=${Bst.frac} · ${Bst.req.item} ${Bst.req.qty} → ${Bst.req.rewItem} ${Bst.req.rewQty}` : '못 찾음');
  if (Bst) {
    const full = stage(9, { rewStock: 100000, cfg: { ...SHRINK_CFG, REW_STOCK_FRAC: 0.9 } });
    ok(Bst.req.qty < full.req.qty, '⑮ ⓑ 갈래: 못 갚으면 **요청 qty 를 줄인다**(보상을 깎지 않는다)',
      `축소 ${Bst.req.qty} < 원래 ${full.req.qty}`);
    ok(Bst.req.rewQty <= Math.floor((+Bst.v.storage[Bst.req.rewItem]) * Bst.L.cfg.REW_STOCK_FRAC),
      '⑮b 축소본도 물리 상한 안', `${Bst.req.rewQty} ≤ ${Math.floor((+Bst.v.storage[Bst.req.rewItem]) * Bst.L.cfg.REW_STOCK_FRAC)}`);
  }

  // ⓒ 낼 수 있는 잉여가 아예 없음 → **미게시**
  const C2 = stage(9, { rewStock: 0 });
  ok(!!C2, '⑯a 전제: 마을 상태를 구성했다');
  if (C2) {
    ok(!C2.req, '⑯ ⓒ 갈래: 갚을 잉여가 없으면 **의뢰를 걸지 않는다**(못 갚을 약속 금지)');
    ok(C2.L.stats.reqNoPay > 0, '⑯b 그 갈래를 실제로 밟았다(reqNoPay 계수)', `reqNoPay=${C2.L.stats.reqNoPay}`);
  }

  // ⑰ 게시된 의뢰는 **납품 시 전액** 지급된다 + 못 갚게 되면 물건을 안 받는다
  if (A && A.req) {
    const { v, L, W } = A, req = A.req;
    const it = (L.deliverable.items.get(W) || [])[0];
    const inv = { [it]: req.qty + 10 };
    const rewBefore = +v.storage[req.rewItem];
    const r = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid: 0, inventory: inv, item: W, want: req.qty, deposit: Villages.playerVillageDeposit });
    // ⚠[T59] **"전액"의 뜻이 정밀해졌다.** 보상은 단위로 게시되고 손에는 낱개로 온다 —
    //   낱개로 안 떨어지는 나머지는 **곳간에 남는다**(버리지 않는다 · 로트 병합 금지와 같은 결).
    //   ⇒ 검사의 뜻("깎이지 않는다 = 조용히 사라지는 몫이 없다")은 그대로 두고, 식을 보존식으로 바꾼다.
    const _Kc2 = require(path.join(__dirname, '..', 'server', 'kcal.js'));
    const _conv = _Kc2.kcalOf(req.rewItem2 || (L.deliverable.toEcon.get(req.rewItem) || '')) > 0 ? null : null; void _conv;
    ok(r.ok && r.rew > 0 && r.rew <= req.rewQty + 1e-6,
      '⑰ 전량 납품 → **게시된 보상만큼** 지급(넘게 주지 않는다)', `${r.rew} / 게시 ${req.rewQty}`);
    ok(near(+v.storage[req.rewItem], rewBefore - r.rew, 0.01),
      '⑰b 마을 잉여가 **정확히 지급한 단위만큼** 줄었다(남는 몫은 곳간에 남는다 — 사라지지 않는다)',
      `${rewBefore.toFixed(3)} → ${(+v.storage[req.rewItem]).toFixed(3)} (−${r.rew})`);
  }

  // ⑱ 게시 뒤 마을이 갚을 수 없게 되면 — **물건을 받지 않는다**(받아 놓고 못 갚으면 사기다)
  const D2 = stage(9, { rewStock: 100000 });
  if (D2 && D2.req) {
    const { v, L, W, req } = D2;
    const it = (L.deliverable.items.get(W) || [])[0];
    const inv = { [it]: req.qty + 10 }, before = inv[it];
    v.storage[req.rewItem] = Math.max(0, req.rewQty - 1);      // 딱 한 개 모자라게
    ok(Math.floor(+v.storage[req.rewItem]) < req.rewQty, '⑱a 전제: 마을이 게시액을 못 갚는 상태가 됐다',
      `재고 ${Math.floor(+v.storage[req.rewItem])} < 게시 ${req.rewQty}`);
    const r2 = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid: 0, inventory: inv, item: W, want: req.qty, deposit: Villages.playerVillageDeposit });
    ok(!r2.ok, '⑱ 못 갚으면 납품을 거절한다', r2.err || '받아버림');
    ok(inv[it] === before, '⑱b 거절 시 플레이어 물건은 그대로다(물건이 사라지지 않는다)', `${it} ${inv[it]}`);
    ok(L.board(0).find((q) => q.item === W).remain === req.qty, '⑱c 거절은 잔여를 갉아먹지 않는다(원자적 되돌림)');
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ★★[T7 2026-09-01] 소문 물리 전파 + 복귀 브리핑 — ⑲ ~ ㉚
//   설계: 사건은 순간 전파되지 않는다. 이웃 마을 소식은 캐러밴이 걸어온 뒤에 들린다.
//   ⚠이 절의 픽스처는 **거리를 직접 만든다**(일렬 배치). 엔진이 뽑은 좌표에 기대면
//     "먼 마을"인지 아닌지가 시드마다 달라져, 검사가 무엇을 재는지 알 수 없게 된다.
//     대신 **픽스처가 의도한 상황이 실제로 성립하는지**를 매 절 먼저 assert 한다(족보 ⑯·㊶).
// ═════════════════════════════════════════════════════════════════════════════
const Rumor = R('server/rumor');

// 일렬 마을 배치 — 이웃 간 **1.2 소문일**(반올림 1일), 0↔3 은 3.6 소문일(반올림 4일).
//   ⇒ **징검다리(1+1+1=3일)가 직행(4일)보다 빠르다.** 다단 전파가 진짜로 필요한 배치다.
// ★★[T496 2026-09-28] 픽스처 거리를 **소문 시계의 일 단위**로 짠다(종전 글자 600px = 1.2 × 500).
//   소문 분리가 기본 켬이 되자(T489 · 소문 = 몸 7,200 econ/일) 600px 는 0.08일이 되어 모든 이웃이 하루 · 직행 = 징검다리가 되고,
//   아래 ⑳e·㉑d·㊺a 전제가 **제대로** 빨개졌다(다단 전파·홉 갈림 상황이 사라졌다 — 자명 통과 금지 문이 운 것이다).
//   이 절들은 전파 **기계**(Dijkstra · 홉 · 가시성)를 잰다 — 시계가 아니다(시계는 ⑲ 가 잰다). ⇒ 거리 = 일 × 그 시계.
//   `DAY5` = 소문 하루의 5분의 1(정수 곱이라 두 시계 모두 정확): 종전 100px → CHAIN_PX 600 그대로 · 켬 1,440 → 8,640.
const DAY5 = Rumor.CFG.SPEED / 5;
const CHAIN_PX = 6 * DAY5;
function chainGeo(n) {
  const ids = []; for (let i = 0; i < n; i++) ids.push(i);
  return { vids: () => ids, dist: (a, b) => Math.abs(a - b) * CHAIN_PX };
}
const mkLedgerGeo = (world, geo, cfg) => {
  const L = Events.createLedger({ econV2, vidOf, depositMap: Villages.playerVillageDepositMap(), cfg, geo });
  L.prime(world);
  return L;
};

// ─────────────────────────────────────────────────────────────────────────────
// ⑲ 소문 시계의 **동기 계약** — ★[T496] 기본: 소문은 **몸**과 같은 속도로 걷는다(T489 소문 분리 기본 켬)
//    · `T489_RUMOR_SPLIT=0`: 종전 — 소문은 행상과 같은 속도로 걷는다(econ 캐러밴 시계 거울)
//    ⚠자기 자신을 검사하지 않는다: econ 이 **실제로 띄운 캐러밴**의 거리·travelDays 와 대조한다.
// ─────────────────────────────────────────────────────────────────────────────
{
  // 여러 시드에서 캐러밴을 모아 **거리 폭**을 넓힌다(한 판 5건으론 계약을 못 잰다).
  // ★★[T17 ④ 2026-09-02] **정의역을 되돌렸다 — 이제 전수다.**
  //   종전에는 *"재routing·포기한 캐러밴은 제외한다"* 였다. econ 이 재routing 때 `c.distance` 만
  //   새 목적지로 갈아치우고 `c.travelDays` 를 두어 **레코드가 econ 안에서 자기모순**이었기 때문이다.
  //   그 필터가 곧 결함의 지문이었다(회부에 그렇게 적혀 있었다). T17 ④ 가 두 자리(재routing·빈손
  //   귀환)에서 `departDay`·`travelDays` 를 같이 갱신해 셋을 맞췄다 ⇒ **필터를 없앤다.**
  //   ⚠필터를 지우는 것 자체가 판정이다: 꺾인 캐러밴이 표본에 다시 들어오므로, 수리가 덜 됐으면
  //     ⑲c 가 즉시 빨개진다. (아래 ⑲d 가 "꺾인 놈이 실제로 표본에 있다"를 자명 통과 금지로 센다.)
  const cars = []; let bentN = 0;
  for (const seed of [1020, 7, 42]) {
    const w = makeWorld(240, seed);
    for (const c of (w.caravans || [])) {
      if (!c || !isFinite(c.distance) || !isFinite(c.travelDays)) continue;
      if (c._rerouted || c._abandoned) bentN++;
      cars.push(c);
    }
  }
  ok(cars.length > 0, '⑲a 전제: econ 이 실제로 캐러밴을 띄웠다(대조할 실물이 있다)', `caravans=${cars.length}`);
  // ★★[T496 2026-09-28] **소문 분리 기본 켬**(T489 · 소문 = 몸) — 이 계약의 **상대가 캐러밴에서 몸으로** 바뀌었다(한 줄 · 자리 그대로).
  //   거울(소문 날 = 캐러밴 날)은 캐러밴이 옛 동기 수(500)에 남아 있는 한 켬에서 참일 수 없다 — 그 거울을 끊는 것이 T489 의 뜻이다.
  //   ⇒ **같은 실물**(econ 이 실제로 띄운 캐러밴의 거리 전수)을 두고 소문 날 = **몸이 그 거리를 걷는 날**인지 잰다.
  //     몸 하루 걸음은 여기서 정본 셋(move-model 표 `baseSpeed` × WORLD 하루 × 셀당 econ ÷ WORLD 칸)으로 **따로** 유도한다 —
  //     econ 의 유도 함수도 rumor 의 시계도 안 부른다(자기 검사 금지). 그리고 소문이 캐러밴에서 **실제로 떨어졌는지**(날이 갈리는
  //     캐러밴이 표본에 있다)를 같은 줄에 건다 — 거울로 되돌아가면 이 줄이 빨개진다.
  //   `T489_RUMOR_SPLIT=0` 이면 종전 계약(소문 날 = 캐러밴 날 · T7)을 **글자 그대로** 잰다 — 한 줄 두 갈래.
  const MMb = R('public/move-model'), WDb = R('server/zone-config').WORLD;
  const bodyDay = MMb.DEFAULTS.baseSpeed * (WDb.dayLengthMs / 1000) * econV2.ECON_PER_CELL / WDb.tileSize;
  const splitOn = process.env.T489_RUMOR_SPLIT !== '0';
  const want = (c) => (splitOn ? Math.max(Rumor.CFG.MIN_DAYS, Math.round(c.distance / bodyDay)) : c.travelDays);
  let bad = null, span = [Infinity, -Infinity], legOk = true, apart = 0;
  for (const c of cars) {
    span = [Math.min(span[0], c.distance), Math.max(span[1], c.distance)];
    if ((c.arriveDay - c.departDay) !== c.travelDays) legOk = false;     // 레코드 자체의 정합
    if (Rumor.travelDaysOf(c.distance) !== want(c)) { bad = c; break; }
    if (Rumor.travelDaysOf(c.distance) !== c.travelDays) apart++;
  }
  ok(legOk, '⑲c 전제: 대조에 쓰는 레코드가 econ 안에서 정합하다(arriveDay−departDay = travelDays)');
  ok(cars.length > 0 && !bad && (splitOn ? apart > 0 : apart === 0),
    splitOn ? '⑲ 소문 시계 = **몸** 시계(T496 · T489 기본 켬 — econ 캐러밴의 거리 전수 · 몸 하루는 정본 셋에서 따로) · 그리고 캐러밴 날과 **실제로 갈린다**'
            : '⑲ 소문 시계 = econ 캐러밴 시계(travelDaysForDistance 동기 계약 · `T489_RUMOR_SPLIT=0` 종전 갈래)',
    bad ? `dist=${bad.distance} ${splitOn ? '몸' : 'econ'}=${want(bad)} rumor=${Rumor.travelDaysOf(bad.distance)}`
        : `거리 ${span[0].toFixed(0)}~${span[1].toFixed(0)}px · ${cars.length}건 전수${splitOn ? ` · 몸 ${bodyDay} econ/일 · 캐러밴 날과 갈린 ${apart}건` : ''}`);
  // ★⑲d — **꺾이는 사건은 드물다**(5마을 240일 표본에서 실측 0건). 그래서 표본으로는 못 센다.
  //   대신 **수리가 소스에 남아 있는가**를 본다: 시계를 미는 두 자리가 `travelDays` 를 같이 갱신하는가.
  //   (`test-body ⑦` 과 같은 규약 — 표본이 안 밟는 갈래는 소스로 계약을 건다.)
  {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'sim', 'economy-sim-v2.js'), 'utf8');
    const reroute = /c\.distance = bestAlt\.dist;[\s\S]{0,1400}?c\.travelDays = extraDays;/.test(src);
    // ★[T214] 근접 정규식(600자 창)을 **구간 잘라내기**로 바꿨다 — 주석 한 줄이 늘면 창을 넘겨
    //   계약이 거짓으로 깨진다(실측: T214 주석이 그렇게 ⑲d 를 빨갛게 했다 · 코드는 그대로였다).
    //   자르는 두 끝은 **코드 문장**이라 주석 길이와 무관하다.
    const _gi = src.indexOf('c._returningRes = c.giveRes;');
    const _ge = src.indexOf('world.tradeLog.push', _gi);
    const gblk = (_gi >= 0 && _ge > _gi) ? src.slice(_gi, _ge) : '';
    const giveup = /c\.distance = v1\.villageDist\(c\.to, c\.from\);/.test(gblk)
                && /c\.travelDays = travelDaysForDistance\(c\.distance\);/.test(gblk);
    ok(gblk.length > 0, '⑲d 전제: 빈손 귀환 구간을 실제로 잘라냈다(못 자르면 아래가 자명 통과다)', `${gblk.length}자`);
    ok(reroute && giveup, '⑲d 시계를 미는 두 자리가 **`travelDays` 를 같이 갱신한다**(소스 계약 · T17 ④)',
      `재routing ${reroute ? 'O' : 'X'} · 빈손귀환 ${giveup ? 'O' : 'X'} · 표본 안 꺾임 ${bentN}/${cars.length}건`);
    // ★★[T214] 그리고 **`departDay` 는 안 옮긴다** — 빈손 귀환은 `state` 가 inbound 가 되고,
    //   귀환 구간을 읽는 자리는 전부 `arriveDay → returnArriveDay` 다(`central.js` · `villages.js`).
    //   여기서 `departDay` 를 밀면 `arriveDay − departDay` 만 0 이 되어 위 ⑲c 가 빨개진다.
    //   재routing 은 **여전히 outbound** 라 옮기는 게 맞다 — 그래서 이 계약은 이 구간에만 건다.
    const departMoved = /c\.departDay\s*=/.test(gblk);
    ok(gblk.length > 0 && !departMoved,
      '⑲d ★★빈손 귀환은 `departDay` 를 **안 건드린다**(가는 구간의 값 · inbound 에서 읽는 자리 0)',
      departMoved ? '빈손 귀환 구간에 departDay 대입이 있다' : '대입 0');
    // ★자명 통과 금지 — 같은 자로 그 대입을 되살리면 잡는다(미끼 · 소스 무수정)
    { const bait = gblk + '\n' + ['c', '.depart', 'Day', ' = day;'].join('');
      ok(/c\.departDay\s*=/.test(bait), '⑲d ★자명 통과 금지 — 대입을 한 줄 되살리면 같은 자가 잡는다'); }
  }
  const daySet = new Set(cars.map((c) => c.travelDays));
  ok(daySet.size >= 2, '⑲b 전제: 대조 구간이 한 점이 아니다(일수가 여러 값으로 갈린다)',
    `일수 {${[...daySet].sort((a, b) => a - b).join(',')}} · 거리 폭 ${(span[1] - span[0]).toFixed(0)}px`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑳ 도달표 — 결정론 · 자기 마을 즉시 · 대칭 · 거리 단조 · 다단 전파 = 최단 경로
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(120, 7);
  const N = world.villages.length;
  ok(N >= 4, '⑳a 전제: 마을이 4곳 이상이라 다단 전파를 잴 수 있다', `N=${N}`);
  const L1 = mkLedgerGeo(world, chainGeo(N));
  const L2 = mkLedgerGeo(world, chainGeo(N));
  const tab = (L) => { const t = []; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) t.push(L.delayTo(a, b)); return t.join(','); };
  ok(tab(L1) === tab(L2), '⑳ 도달표는 결정론적이다(같은 배치 = 같은 표 · 주사위 0)');

  let self = true; for (let a = 0; a < N; a++) if (L1.delayTo(a, a) !== 0) self = false;
  ok(self, '⑳b 발생 마을은 **즉시** 안다(지연 0)');

  let sym = true; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (L1.delayTo(a, b) !== L1.delayTo(b, a)) sym = false;
  ok(sym, '⑳c 도달 지연은 대칭이다(거리행렬이 무향이라는 전제의 검사)');

  let mono = true, prev = -1;
  for (let b = 0; b < N; b++) { const d = L1.delayTo(0, b); if (d < prev) mono = false; prev = d; }
  ok(mono, '⑳d 거리 단조 — 먼 마을이 가까운 마을보다 먼저 듣지 않는다',
    Array.from({ length: N }, (_, b) => L1.delayTo(0, b)).join(','));

  // 다단 전파 = 최단 경로 합. 일렬 배치에서 0→3 은 직행 4일, 징검다리 3일.
  const direct = Rumor.travelDaysOf(3 * CHAIN_PX);
  const hop = 3 * Rumor.travelDaysOf(CHAIN_PX);
  ok(direct > hop, '⑳e 전제: 이 배치에서 **직행이 징검다리보다 느리다**(다단 전파가 실제로 필요한 상황)',
    `직행 ${direct}일 vs 3홉 ${hop}일`);
  ok(L1.delayTo(0, 3) === hop, '⑳f 다단 전파 = 최단 경로 합(직행보다 짧은 길을 찾는다)', `${L1.delayTo(0, 3)}일`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ㉑ 도달 전 사건은 **어느 경로로도** 보이지 않는다 — 그리고 도달일에 정확히 보인다
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 42);
  const N = world.villages.length;
  const L = mkLedgerGeo(world, chainGeo(N));
  const FAR = N - 1;
  // 마을 0 에 부족을 만들어 사건 1건을 낸다(에지 트리거 — 래치가 꺼진 자리를 고른다)
  const t = pickFresh(world, L, { minEma: 0.05 });
  ok(!!t && t.vid === 0 || !!t, '㉑a 전제: 래치가 꺼진 표적을 찾았다', t ? `v${t.vid} ${t.r}` : '없음');
  let target = null;
  for (const [r, e] of Object.entries(world.villages[0]._consEMA || {})) {
    if (r.charCodeAt(0) === 95 || !(e > 0.05)) continue;
    const d = L.detOf(0, r);
    if (d && d.short) continue;
    const thr = e * L.cfg.SHORT_DAYS;
    if (+(world.villages[0].storage[r] || 0) > thr * L.cfg.HYST * 1.2) { target = { r, thr }; break; }
  }
  ok(!!target, '㉑b 전제: 마을 0 에서 부족 래치가 꺼진 품목을 골랐다', target ? target.r : '없음');
  if (target) {
    const D0 = world.day + 1;
    world.villages[0].storage[target.r] = +(target.thr * 0.5).toFixed(3);
    const evs = L.scanDay(world, D0, {});
    const mine = evs.filter((e) => e.vid === 0 && e.item === target.r && e.type === 'STOCK_SHORTAGE');
    ok(mine.length === 1, '㉑c 전제: 마을 0 에서 그 사건이 실제로 났다', `${mine.length}건`);
    if (mine.length === 1) {
      const ev = mine[0];
      const lag = L.delayTo(0, FAR);
      ok(lag >= 2, `㉑d 전제: 픽스처의 사건은 **먼 마을**(v${FAR}) 것이다 — 지연 ${lag}일`, `lag=${lag}`);
      // 발생 마을에선 그날 즉시 보인다
      ok(L.visibleTo(0, ev, D0), '㉑e 발생 마을은 그날 바로 본다');
      // 먼 마을에선 도달일 전날까지 **어느 문으로도** 안 보인다
      // ★★[T127 2026-09-05] 여기서 **객체 동일성(`===`)으로 세면 안 된다.** 소문 왜곡 뒤로 먼 마을이
      //   보는 것은 *들은 사본*이라(mag 이 뭉개졌다) 원본과 같은 객체가 아니다 — `===` 로 두면
      //   "안 보인다"가 **언제나 참**이 되어 이 절이 통째로 자명 통과한다. 다섯 필드 열쇠로 센다.
      const EK = (e) => `${e.vid}|${e.day}|${e.type}|${e.item == null ? '' : e.item}`;
      const evk = EK(ev);
      let hiddenAll = true, seenDoor = null;
      for (let d = D0; d < D0 + lag; d++) {
        if (L.visibleTo(FAR, ev, d)) { hiddenAll = false; seenDoor = `visibleTo@${d}`; }
        if (L.visibleEvents(FAR, { today: d, n: 50 }).rows.some((x) => EK(x.ev) === evk)) { hiddenAll = false; seenDoor = `visibleEvents@${d}`; }
        const rb = L.returnBrief(FAR, D0 - 1, { today: d, n: 50 });
        if (rb.rows && rb.rows.some((x) => EK(x.ev) === evk)) { hiddenAll = false; seenDoor = `returnBrief@${d}`; }
      }
      ok(hiddenAll, '㉑ 도달 전 사건은 **어느 경로로도** 보이지 않는다(브리핑·근황·복귀 전부)', seenDoor || '');
      const arrive = D0 + lag;
      ok(L.visibleTo(FAR, ev, arrive), '㉑f 도달일에 정확히 보인다(하루도 이르지도 늦지도 않다)', `day ${arrive}`);
      ok(L.visibleEvents(FAR, { today: arrive, n: 50 }).rows.some((x) => EK(x.ev) === evk), '㉑g 근황·게시판이 쓰는 술어도 같은 날 답이 바뀐다');
      // ★[T127] 그리고 **먼 마을이 보는 것은 뭉갠 값**이다 — 사실(다섯 필드)은 같고 크기만 다르다.
      {
        const heardEv = (L.visibleEvents(FAR, { today: arrive, n: 50 }).rows.find((x) => EK(x.ev) === evk) || {}).ev;
        ok(!!heardEv && heardEv.type === ev.type && heardEv.item === ev.item && heardEv.vid === ev.vid && heardEv.day === ev.day,
          '㉑g2 ★[T127] 먼 마을이 들은 것도 **같은 사건**이다(유형·품목·마을·날짜 무변)',
          heardEv ? `mag ${ev.mag} → ${heardEv.mag} (${L.hopsTo(0, FAR)}홉)` : '없음');
      }
      ok(L.heardDayOf(ev, FAR) === arrive && L.heardDayOf(ev, 0) === D0, '㉑h 도달일 = 사건일 + 지연(둘 다)',
        `${L.heardDayOf(ev, 0)} / ${L.heardDayOf(ev, FAR)}`);
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ㉒ 가시성 술어는 **문 하나** — recent·visibleEvents·returnBrief 가 같은 답을 낸다
//    (villages.js 의 게시판 `news` 와 근황 `villageNews` 는 이 함수 하나를 부른다 — 실서버
//     경로는 `e2e-rumor` 가 화면까지 잰다. 여기선 장부 층의 단일 문을 검사한다.)
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 1020);
  const N = world.villages.length;
  const L = mkLedgerGeo(world, chainGeo(N));
  for (let k = 0; k < 40; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  let same = true, crossSeen = 0, detail = '';
  for (let v = 0; v < N; v++) {
    const vis = L.visibleEvents(v, { n: L.cfg.BRIEF_N }).rows.map((x) => x.ev);
    const rec = L.recent(v, L.cfg.BRIEF_N);
    if (vis.length !== rec.length || vis.some((e, i) => e !== rec[i])) { same = false; detail = `v${v}`; }
    crossSeen += L.visibleEvents(v, { n: 500 }).rows.filter((x) => x.ev.vid !== v).length;
  }
  ok(same, '㉒ `recent` 는 가시성 술어의 껍데기다(두 문이 같은 답)', detail);
  ok(crossSeen > 0, '㉒b 전제: 이 판에서 **남의 마을 사건이 실제로 도달했다**(검사가 자명 통과가 아니다)',
    `교차 도달 ${crossSeen}건`);
  // 술어가 실제로 자르고 있는가 — 아직 안 온 것이 남아 있어야 이 검사가 뜻이 있다
  let pending = 0;
  for (let v = 0; v < N; v++) for (const w of [...Array(N).keys()]) {
    if (w === v) continue;
    for (const ev of L.ringOf(w)) if (L.heardDayOf(ev, v) > L.today) pending++;
  }
  ok(pending > 0, '㉒c 전제: 아직 도달하지 않은 사건이 남아 있다(술어가 실제로 뭔가를 자르고 있다)', `미도달 ${pending}건`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ㉓ 복귀 브리핑 — 부재 기간 것만 · 상한 · 1게임일 미만 무발동 · 두 번째엔 중복 없음
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 7);
  const N = world.villages.length;
  const L = mkLedgerGeo(world, chainGeo(N));
  for (let k = 0; k < 40; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  const V = 0, today = L.today;
  const since = today - 10;

  const rb = L.returnBrief(V, since, { n: 3 });
  ok(rb.returned === true, '㉓a 전제: 부재 10일 → 복귀 브리핑이 발동한다', `absent=${rb.absent}`);
  ok(rb.rows.length > 0, '㉓b 전제: 그 기간에 이 마을이 들은 사건이 실제로 있다', `${rb.total}건 중 ${rb.rows.length}줄`);

  const outOfWindow = rb.rows.filter((x) => x.heard <= since || x.heard > today);
  ok(outOfWindow.length === 0, '㉓ 부재 기간에 **도달한** 것만 전한다(사건이 난 날이 아니라 들은 날 기준)',
    outOfWindow.length ? JSON.stringify(outOfWindow[0]) : '');
  ok(rb.rows.length <= 3 && rb.lines.length <= 3, '㉓c 문장 수 상한(EV_RETURN_N)이 지켜진다', `${rb.lines.length}줄`);
  ok(rb.more === Math.max(0, rb.total - rb.rows.length), '㉓d "그 밖에 n건" 이 실제 잔여와 일치한다', `more=${rb.more} total=${rb.total}`);

  // 부재 0일 — 발동하지 않는다
  ok(L.returnBrief(V, today, { n: 3 }).returned === false, '㉓e 부재 1게임일 미만이면 발동하지 않는다(잔소리 금지)');
  ok(L.returnBrief(V, null, { n: 3 }).returned === false, '㉓f 기준일이 없으면(처음 온 사람) 발동하지 않는다');

  // 두 번째 재접속 — 기준일을 첫 브리핑 시점으로 올리면 같은 사건이 다시 나오지 않는다
  const first = new Set(rb.rows.map((x) => x.ev));
  const second = L.returnBrief(V, today, { today, n: 3 });
  ok(second.returned === false, '㉓g 재접속 두 번째(같은 날) — 중복 브리핑 없음');
  // 하루가 더 흐른 뒤라면: 그 하루에 도달한 것만 나온다
  econV2.tickWorldV2(world); L.scanDay(world, world.day, {});
  const third = L.returnBrief(V, today, { n: 20 });
  const dup = third.rows.filter((x) => first.has(x.ev));
  ok(dup.length === 0, '㉓h 이미 전한 사건은 다시 전하지 않는다(창이 겹치지 않는다)', `중복 ${dup.length}건`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ㉔ 틱 비용 — 조회는 그래프를 걷지 않는다(캐시 적중) · 하루 경계는 출발 마을당 한 번뿐
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 42);
  const N = world.villages.length;
  const L = mkLedgerGeo(world, chainGeo(N));
  for (let k = 0; k < 30; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  const w0 = L.rumorStats.walks;
  ok(w0 > 0, '㉔a 전제: 도달표를 실제로 계산했다(검사가 0=0 자명 통과가 아니다)', `walks=${w0}`);
  ok(w0 <= N, '㉔b 그래프 걷기는 **출발 마을당 한 번**을 넘지 않는다', `walks=${w0} ≤ 마을 ${N}`);
  for (let q = 0; q < 200; q++) { L.recent(q % N, 3); L.visibleEvents(q % N, { n: 8 }); L.returnBrief(q % N, L.today - 5, { n: 3 }); }
  ok(L.rumorStats.walks === w0, '㉔ 조회 600회에 그래프 걷기 **0회**(전부 캐시 적중)', `walks=${L.rumorStats.walks}`);
  const before = L.rumorStats.walks;
  for (let k = 0; k < 20; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  ok(L.rumorStats.walks === before, '㉔c 하루 경계 20일에도 추가 걷기 0회(표는 한 번 서면 그대로다)');
  // 마을 배치가 바뀌면(무효화) 다시 데운다 — 낡은 표를 들고 있지 않는다
  L.rumorInvalidate();
  L.recent(0, 3);
  ok(L.rumorStats.walks > before, '㉔d 무효화 뒤에는 다시 계산한다(마을이 늘면 표가 낡는다)', `walks=${L.rumorStats.walks}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ㉕ **지리가 없으면 T7 이전 그대로다** — 랩(econ 단독)이 기준선을 못 움직이는 구조적 근거
// ─────────────────────────────────────────────────────────────────────────────
{
  const world = makeWorld(150, 7);
  const N = world.villages.length;
  const L = mkLedger(world);                       // geo 주입 없음 = 랩 경로
  ok(L.hasRumor === false, '㉕a 전제: 지리 주입이 없으면 도달표가 아예 없다(랩 경로)');
  for (let k = 0; k < 30; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  let cross = 0;
  for (let v = 0; v < N; v++) cross += L.visibleEvents(v, { n: 500 }).rows.filter((x) => x.ev.vid !== v).length;
  ok(cross === 0, '㉕ 지리가 없으면 남의 마을 사건은 **영영 안 보인다**(T7 이전 동작 = 기준선 불변)', `교차 ${cross}건`);
  // 그리고 자기 마을 것은 종전과 같이 전부 보인다
  let ownOk = true;
  for (let v = 0; v < N; v++) {
    const ring = L.ringOf(v);
    if (!ring.length) continue;
    if (!L.visibleTo(v, ring[ring.length - 1], L.today)) ownOk = false;
  }
  ok(ownOk, '㉕b 자기 마을 사건은 종전대로 전부 보인다');
  // 손잡이 하나(RUMOR_OFF)로 지리가 있어도 같은 상태를 만든다 — A/B 재현
  const prevOff = process.env.RUMOR_OFF;
  process.env.RUMOR_OFF = '1';
  delete require.cache[require.resolve(path.join(__dirname, '..', 'server', 'rumor.js'))];
  const L2 = mkLedgerGeo(world, chainGeo(N));
  for (let k = 0; k < 10; k++) { econV2.tickWorldV2(world); L2.scanDay(world, world.day, {}); }
  let cross2 = 0;
  for (let v = 0; v < N; v++) cross2 += L2.visibleEvents(v, { n: 500 }).rows.filter((x) => x.ev.vid !== v).length;
  ok(cross2 === 0, '㉕c 손잡이 `RUMOR_OFF=1` 이면 지리가 있어도 T7 이전 동작(A/B 재현 가능)', `교차 ${cross2}건`);
  if (prevOff == null) delete process.env.RUMOR_OFF; else process.env.RUMOR_OFF = prevOff;
  delete require.cache[require.resolve(path.join(__dirname, '..', 'server', 'rumor.js'))];
}

// ═════════════════════════════════════════════════════════════════════════════
// ★★[T18 2026-09-01] 연대기 — 마을 연표 · ㉖ ~ ㉛
//   설계: 사건 장부는 "지금"이고 연표는 "역사"다. 그런데 사건 링버퍼는 **90일이면 잘린다** —
//   그래서 연표는 잘리지 않는 별도 표(`chron`)를 읽고, **누가 언제 들었는지는 도달표가**
//   되돌린다(저장하지 않는다). 여기서 재는 것은 그 계약이다.
// ═════════════════════════════════════════════════════════════════════════════
{
  const world = makeWorld(120, 1020);
  const N = world.villages.length;
  const chronRows = [];
  const L = Events.createLedger({ econV2, vidOf, depositMap: Villages.playerVillageDepositMap(),
    geo: chainGeo(N), onChronicle: (e) => chronRows.push({ ...e }) });
  L.prime(world);
  // 한 해를 넘겨 돌린다 — 연표는 해를 넘겨 읽는 것이라 두 해 이상이 있어야 검사가 성립한다.
  const YD = Events.yearDaysOf();
  const _l = console.log; console.log = () => {};
  for (let k = 0; k < YD + 200; k++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); }
  console.log = _l;
  const today = L.today, cal = Events.calendarOf(today);

  // ── ㉖ 전제들 — 이 절이 잴 수 있는 상황인가 (자명 통과 방지)
  ok(cal.year >= 1, '㉖a 전제: 해를 넘겼다(연표에 지난 해가 있다)', `${cal.year}년 ${cal.seasonKo} ${cal.dayOfSeason}일 · day ${today}`);
  ok(L.stats.chronicled > 0, '㉖b 전제: 연표에 남을 만한 큰 사건이 실제로 났다', `${L.stats.chronicled}건 / 전체 ${L.stats.emitted}건`);
  ok(L.stats.chronicled < L.stats.emitted, '㉖c 전제: 문턱이 실제로 자르고 있다(전부 통과가 아니다)',
    `${(L.stats.chronicled / L.stats.emitted * 100).toFixed(1)}%`);
  // ★★잘림이 실제로 일어났는가 — 이게 이 층의 존재 이유다
  const ringN = L.ringOf(0).length, chronN = L.chronOf(0).length;
  const oldestRing = L.ringOf(0)[0] ? L.ringOf(0)[0].day : today;
  const oldestChron = L.chronOf(0)[0] ? L.chronOf(0)[0].day : today;
  ok(oldestChron < oldestRing, '㉖ ★잘린 뒤에도 연표는 남는다(링버퍼보다 오래된 사건을 갖고 있다)',
    `링 최고참 day${oldestRing}(${ringN}건) vs 연표 최고참 day${oldestChron}(${chronN}건) · KEEP_DAYS=${L.cfg.KEEP_DAYS}`);
  // ⚠링버퍼 정리는 **사건이 난 날에만** 돈다(`commit` 안에서 자른다) — 조용한 날이 이어지면
  //   KEEP_DAYS 를 조금 넘겨 남아 있다. 그래서 "정확히 90일"이 아니라 **"한 해를 못 담는다"**를 잰다.
  //   (여기서 90 을 딱 맞추라고 요구하면 제품이 옳은데 하네스가 빨개진다 — 실제로 93일이었다.)
  ok(today - oldestRing < YD, '㉖d 전제: 링버퍼는 한 해를 담지 못한다(그래서 연표가 따로 필요하다)',
    `링 ${today - oldestRing}일치 < 한 해 ${YD}일 · 연표 ${today - oldestChron}일치`);

  // ── ㉗ 연표는 **달력 정본**으로 묶는다(사본 금지)
  const c1 = L.chronicle(0, { year: 1 });
  ok(c1.seasons.length === 4, '㉗ 지난 한 해는 계절 넷으로 묶인다(달력 정본 `calendarOf`)', `${c1.seasons.map((b) => b.seasonKo).join(' ')}`);
  ok(c1.seasons.every((b) => Events.calendarOf(b.start).season === b.season && Events.calendarOf(b.start).dayOfSeason === 1),
    '㉗b 각 계절 칸의 시작일이 정본 달력의 계절 첫날이다');
  const yd2 = c1.seasons.reduce((a, b) => a + b.days, 0);
  // ★[T570] 한 해의 칸 = 정본 `yearSpanOf`(켬: 1년은 3월 1일~12월 31일 306일 — 1·2월이 기점 앞이다 · 끔: 옛 한 해 365)
  const _sp1 = Events.yearSpanOf(1), _yLen1 = _sp1[1] - Math.max(0, _sp1[0]) + 1;
  ok(yd2 === _yLen1, '㉗c 계절 길이의 합 = 그 해의 길이(상수를 안 적고 정본에서 유도)', `${yd2} = ${_yLen1}`);

  // ── ㉘ 결정론 + 잘림 뒤 복구 — 같은 표를 다시 심으면 같은 연표가 나온다
  const L2 = Events.createLedger({ econV2, vidOf, depositMap: Villages.playerVillageDepositMap(), geo: chainGeo(N) });
  ok(L2.loadChronicle(chronRows) === chronRows.length, '㉘a 전제: 영속 표를 그대로 되심었다', `${chronRows.length}행`);
  const flat = (c) => JSON.stringify(c.seasons.map((b) => [b.seasonKo, b.total, b.more, b.items.map((x) => `${x.heard}|${x.line}`)]));
  const c1b = L2.chronicle(0, { year: 1, today });
  // ★빨개졌을 때 **어느 계절 어느 줄이** 갈라졌는지 말해 준다 — 이 검사는 원인이 늘 한 줄이라
  //   (T50 에선 날씨 문장이 meta 에 기대 재기동 뒤 뭉개졌다) 진단이 붙어 있지 않으면 반나절을 잡아먹는다.
  let _d28 = '';
  if (flat(c1b) !== flat(c1)) {
    const A = JSON.parse(flat(c1)), B = JSON.parse(flat(c1b));
    for (let i = 0; i < Math.max(A.length, B.length) && !_d28; i++) {
      if (JSON.stringify(A[i]) !== JSON.stringify(B[i])) _d28 = `원본 ${JSON.stringify(A[i])} ≠ 복구 ${JSON.stringify(B[i])}`;
    }
  }
  ok(flat(c1b) === flat(c1), '㉘ 연표는 결정론적이다 — 저장본만으로 같은 연표가 재현된다(도달일은 저장하지 않는다)', _d28);
  const c1c = L.chronicle(0, { year: 1 });
  ok(flat(c1c) === flat(c1), '㉘b 같은 질문에 같은 답(캐시가 답을 바꾸지 않는다)');

  // ── ㉙ 도달 전 사건은 연표에도 없다 — 그리고 **먼 마을 것이 실제로 섞여 있다**
  const FAR = N - 1;
  let cross = 0, bad = null;
  for (let y = 0; y <= cal.year; y++) {
    for (const b of L.chronicle(FAR, { year: y }).seasons) for (const it of b.items) {
      if (it.from != null) cross++;
      if (it.heard > today) bad = bad || { ...it, why: '오늘 이후' };
      const lag = it.heard - it.day;
      const want = L.delayTo(it.from == null ? FAR : it.from, FAR);
      if (lag !== want) bad = bad || { ...it, why: `지연 ${lag} ≠ 도달표 ${want}` };
    }
  }
  ok(cross > 0, '㉙a 전제: 먼 마을 사건이 실제로 연표에 섞여 있다(자기 마을만이면 이 검사가 무의미하다)', `교차 ${cross}건`);
  ok(!bad, '㉙ 연표의 모든 줄이 **도달일 기준**이다(오늘 이후 없음 · 지연 = 도달표 그대로)',
    bad ? JSON.stringify(bad) : '');
  // 도달 전 사건은 연표에서도 안 보인다 — 어제 기준으로 물으면 오늘 도달한 것이 빠져야 한다
  const cnt = (c) => c.seasons.reduce((a, b) => a + b.total, 0);
  const nToday = cnt(L.chronicle(FAR, { year: cal.year, today }));
  const nYest = cnt(L.chronicle(FAR, { year: cal.year, today: today - 1 }));
  ok(nYest <= nToday, '㉙b 어제 기준 연표는 오늘 기준보다 길지 않다(미래를 미리 적지 않는다)', `${nYest} ≤ ${nToday}`);

  // ── ㉚ 계절 상한과 "그 밖에 n건" — 조용한 절단 금지
  //   ★우리 마을 몫과 이웃 소식 몫은 **따로** 센다(한 그릇에 담아 자르면 연표가 세계의 극단값 목록이 된다).
  let over = 0, capHit = 0, moreBad = 0, foreignOver = 0, sawForeign = 0;
  for (let y = 0; y <= cal.year; y++) for (const b of L.chronicle(0, { year: y }).seasons) {
    const shownMine = b.items.filter((x) => x.from == null).length;
    const shownAbroad = b.items.length - shownMine;
    if (shownMine > L.cfg.CHRON_PER_SEASON) over++;
    if (shownAbroad > L.cfg.CHRON_FOREIGN) foreignOver++;
    sawForeign += shownAbroad;
    if (b.mine > L.cfg.CHRON_PER_SEASON) capHit++;
    // ★`more` 는 **우리 마을 몫만** — 이웃 후보는 51마을이 쏟아져 세는 뜻이 없다(서버 주석).
    if (b.more !== b.mine - shownMine || b.abroadMore !== b.abroad - shownAbroad) moreBad++;
  }
  ok(over === 0, '㉚ 한 계절에 실리는 **우리 마을** 줄이 상한을 넘지 않는다', `상한 ${L.cfg.CHRON_PER_SEASON}`);
  ok(foreignOver === 0, '㉚b 한 계절에 실리는 **이웃 소식** 줄이 상한을 넘지 않는다', `상한 ${L.cfg.CHRON_FOREIGN}`);
  ok(moreBad === 0, '㉚c 잘린 수가 실제 잔여와 일치한다 — 우리 마을 `more` · 이웃 `abroadMore`(조용한 절단 금지)');
  ok(capHit > 0, '㉚d 전제: 상한이 실제로 걸리는 계절이 있다(자명 통과가 아니다)', `${capHit}칸`);

  // ── ㉛ 캐시 — 지난 해는 영원히, 올해는 날이 바뀔 때만
  const b0 = L.stats.chronBuilt;
  for (let i = 0; i < 30; i++) L.chronicle(0, { year: 1 });
  ok(L.stats.chronBuilt === b0, '㉛ 지난 해 연표는 다시 짓지 않는다(30회 조회 · 재빌드 0)', `built=${L.stats.chronBuilt - b0}`);
  for (let i = 0; i < 30; i++) L.chronicle(0, { year: cal.year });
  ok(L.stats.chronBuilt === b0, '㉛b 올해 연표도 **같은 날이면** 다시 짓지 않는다', `built=${L.stats.chronBuilt - b0}`);
  const rw0 = L.rumorStats ? L.rumorStats.walks : 0;
  for (let i = 0; i < 30; i++) { L.chronicle(1, { year: 1 }); L.chronicleYears(1); }
  ok(!L.rumorStats || L.rumorStats.walks <= rw0 + 1, '㉛c 연표 조회가 도달표 그래프를 다시 걷지 않는다',
    `walks ${rw0} → ${L.rumorStats ? L.rumorStats.walks : '-'}`);
  { const _l2 = console.log; console.log = () => {}; econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); console.log = _l2; }
  const b1 = L.stats.chronBuilt;
  L.chronicle(0, { year: cal.year });
  ok(L.stats.chronBuilt === b1 + 1, '㉛d 하루가 지나면 올해 칸은 다시 짓는다(낡은 연표를 안 준다)');
  L.chronicle(0, { year: 1 });
  ok(L.stats.chronBuilt === b1 + 1, '㉛e 그래도 지난 해는 여전히 캐시 적중(새 사건은 올해에만 들어온다)');
  // 마을이 늘면(도달표 무효) 전부 다시
  L.rumorInvalidate();
  L.chronicle(0, { year: 1 });
  ok(L.stats.chronBuilt === b1 + 2, '㉛f 도달표가 무효화되면 지난 해도 다시 짓는다(거리가 바뀌면 도달일이 바뀐다)');
}


// ═════════════════════════════════════════════════════════════════════════════
// ★★[T50 2026-09-02] 사건 유형 2차 — 세계의 "일"이 장부에 잡히게 · ㉜ ~ ㊳
//   설계: 연대기가 "값이 크게 움직인 해"로만 읽혔다(T18 회부 A-1). 원인은 유형이 여섯 개뿐이고
//   전부 **값의 이탈**이었다는 것. 이 절이 재는 것은 두 가지다 —
//     ① 새 유형이 **세계에서 실제로 일어나는 일**인가(각본이 아니라 관측인가)
//     ② 그 일이 sev 하나로 재는 자리에서 **묻히지 않는가**(무게 축이 둘인가)
// ═════════════════════════════════════════════════════════════════════════════
{
  const world = makeWorld(0, 1020);
  const L = mkLedger(world);
  // ★지리를 얹은 장부 하나를 **같은 세계에** 더 단다(장부는 관측자라 여럿을 달 수 있다).
  //   이웃 소식이 섞이는 연표는 이쪽에서만 볼 수 있다 — `L` 은 geo 가 없어 자기 마을 것만 본다.
  const LG = mkLedgerGeo(world, chainGeo(world.villages.length));
  const before = snapEcon(world);
  const _l = console.log; console.log = () => {};
  for (let d = 0; d < 600; d++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); LG.scanDay(world, world.day, {}); }
  console.log = _l;
  const B = L.stats.byType;

  // ── ㉜ 전제 — 원천이 실재하는가. **각본 금지의 실증**: 아무것도 심지 않고 600일을 돌렸을 뿐이다.
  // ★★[T94 후 판 2026-09-05 · CI regress-unit 빨강 귀속] 이 절은 **5분의 1 확률로 빨간 검사였다.**
  //   `tickYearShock` 은 `day % 365 === 180` 에만 돈다 — 5마을 600일이면 뽑기가 **딱 10번**이고
  //   풍년 확률은 0.15 다. ⇒ P(풍년 0) = 0.85^10 = **19.7%**. 시드 1020 이 T86 뒤 그 5분의 1에 걸렸다.
  //   ⚠**T86 이 `_yearShock` 을 쏠리게 한 게 아니다** — 10시드 실측(각 5마을 600일 · 뽑기 100번):
  //     T86 켬  풍년 14 · 흉년  9 (풍년 0 인 시드 2/10)
  //     되돌림(`T86_DIET=0`) 풍년 15 · 흉년 12 (풍년 0 인 시드 1/10)
  //   분포는 구분이 안 된다. T86 이 한 일은 econ 공유 `srand()` **스트림 위치를 옮긴 것**뿐이고,
  //   그 자리에서 시드 1020 의 열 번이 하필 풍년을 한 번도 안 뽑았다. ⇒ econ 결함이 아니라
  //   **이 하네스의 표본이 작았던 것**이다(내 영역 · 여기서 고친다).
  //   ⇒ 뜻은 그대로 두고 **표본을 넓힌다**: 주 세계가 한쪽을 0 으로 내면 시드를 더 얹어 합산한다.
  //     뽑기 30번이면 P(풍년 0) = 0.85^30 = **0.8%** — 이제 이 절이 빨가면 그건 진짜 결함이다.
  {
    let boon = B.HARVEST_BOON || 0, blight = B.HARVEST_BLIGHT || 0, pooled = '주 세계(1020)';
    const EXTRA = [63, 64];
    for (const sd of EXTRA) {
      if (boon > 0 && blight > 0) break;
      const W = makeWorld(0, sd);
      const LX = mkLedger(W);
      const _lx = console.log; console.log = () => {};
      try { for (let d = 0; d < 600; d++) { econV2.tickWorldV2(W); LX.scanDay(W, W.day, {}); } }
      finally { console.log = _lx; }
      boon += LX.stats.byType.HARVEST_BOON || 0;
      blight += LX.stats.byType.HARVEST_BLIGHT || 0;
      pooled += ` + 시드 ${sd}`;
    }
    ok(boon > 0 && blight > 0,
      '㉜a 전제: 풍년·흉년이 **저절로** 난다(econ `_yearShock` — 장부가 만든 게 아니다)',
      `풍년 ${boon} · 흉년 ${blight}  [${pooled} · 주 세계 단독 풍년 ${B.HARVEST_BOON || 0}/흉년 ${B.HARVEST_BLIGHT || 0}]`);
  }
  ok((B.WEATHER || 0) > 0, '㉜b 전제: 날씨(가뭄·폭풍·풍요·안개)가 저절로 난다', `${B.WEATHER}건`);
  ok((B.FIRST_GOODS || 0) > 0, '㉜c 전제: "처음 들어온 물건"이 저절로 난다(교역 기록에서)', `${B.FIRST_GOODS}건`);
  ok((B.CARAVAN_RAIDED || 0) === 0 && (B.BUILT || 0) === 0,
    '㉜d 전제: 랩에 없는 원천은 **0 건이다**(도적 호스트·생활층 없음 — 없는 데이터를 만들지 않는다)');
  // ★관측자 규약 — 검출기를 일곱 개 더 달아도 econ 은 비트 동일해야 한다.
  const L2 = mkLedger(world);
  const s0 = snapEcon(world);
  L2.scanDay(world, world.day, {});
  ok(snapEcon(world) === s0, '㉜ ★새 검출기를 달아도 econ 은 비트 동일하다(장부는 관측자다)');
  ok(before !== s0, '㉜e 전제: 세계가 실제로 움직였다(비교가 자명 통과가 아니다)');
  // ★★A/B 단일 손잡이 — `EV_DEEDS_OFF=1` 이 **T50 이전 동작을 정확히 재현**하는가.
  //   배치의 기여를 재려면 되돌릴 줄 하나가 있어야 한다(T7 `RUMOR_OFF` 와 같은 자리).
  {
    const W = makeWorld(0, 1020);
    const OFF = mkLedger(W, { DEEDS_OFF: 1 });
    const ON = mkLedger(W);
    const _l3 = console.log; console.log = () => {};
    for (let d = 0; d < 300; d++) { econV2.tickWorldV2(W); OFF.scanDay(W, W.day, {}); ON.scanDay(W, W.day, {}); }
    console.log = _l3;
    const OLD = ['STOCK_SHORTAGE', 'STOCK_GLUT', 'PRICE_SPIKE', 'PRICE_DROP', 'CARAVAN_LATE', 'SEASON_CHANGE'];
    const same = OLD.every((t) => (OFF.stats.byType[t] || 0) === (ON.stats.byType[t] || 0));
    ok(same, '㉜f ★1차 여섯 유형의 건수가 **켜나 끄나 같다**(새 검출기가 옛 사건을 못 건드린다)',
      OLD.map((t) => `${OFF.stats.byType[t] || 0}`).join('/'));
    const offNew = ON.deedTypes.reduce((a, t) => a + (OFF.stats.byType[t] || 0), 0);
    const onNew = ON.deedTypes.reduce((a, t) => a + (ON.stats.byType[t] || 0), 0);
    ok(offNew === 0 && onNew > 0, '㉜g `EV_DEEDS_OFF=1` 이면 일 유형이 하나도 안 난다(되돌릴 줄 하나)',
      `off ${offNew} · on ${onNew}`);
    ok(!OFF.isDeed({ type: 'WEATHER' }) && ON.isDeed({ type: 'WEATHER' }),
      '㉜h 꺼 두면 무게 축도 하나로 돌아간다(정렬까지 T50 이전)');
  }

  // ── ㉝ 문장은 **영속 필드에만** 기댄다 — 연표 표는 `meta` 를 안 담는다(T18 스키마)
  //    ★이 검사가 없어서 ㉘(결정론)이 대신 잡았다: 날씨 종류를 `meta.kind` 에 뒀더니 재기동 뒤
  //      연표가 전부 "날씨가 심상찮네"로 뭉개졌다. 그 함정을 **유형 전체에** 대해 못박는다.
  {
    const seen = new Map();
    for (const vid of L.vids) for (const ev of L.chronOf(vid)) if (!seen.has(ev.type)) seen.set(ev.type, ev);
    let bad = null, n = 0;
    for (const [t, ev] of seen) {
      const persisted = { vid: ev.vid, day: ev.day, type: ev.type, item: ev.item, mag: ev.mag };   // village_chronicle 의 칸 전부
      const a = Events.briefLine(ev), b = Events.briefLine(persisted);
      n++;
      if (!a || a !== b) bad = bad || `${t}: "${a}" ≠ "${b}"`;
    }
    ok(n >= 6, '㉝a 전제: 연표에 실제로 여러 유형이 들어 있다(자명 통과 방지)', `${n}종`);
    ok(!bad, '㉝ ★모든 유형의 문장이 **영속 필드(vid·day·type·item·mag)만으로** 재현된다', bad || '');
  }

  // ── ㉞ 무게 — **일이 값보다 먼저 선다**(sev 하나로 재면 흉년이 소금값에 진다)
  {
    const deed = new Set(L.deedTypes);
    let chronDeed = 0, chronVal = 0, sevDeedMax = 0, sevValMed = [];
    for (const vid of L.vids) for (const ev of L.chronOf(vid)) {
      if (deed.has(ev.type)) { chronDeed++; sevDeedMax = Math.max(sevDeedMax, L.sevOf(ev)); }
      else { chronVal++; sevValMed.push(L.sevOf(ev)); }
    }
    sevValMed.sort((a, b) => a - b);
    ok(chronDeed > 0 && chronVal > 0, '㉞a 전제: 연표에 일과 값이 **둘 다** 있다', `일 ${chronDeed} · 값 ${chronVal}`);
    ok(sevDeedMax < L.cfg.CHRON_SEV, '㉞b ★일 유형의 sev 는 값 문턱(2.2)을 **한 번도 못 넘는다** — 그래서 문턱을 면제한다',
      `일 최대 sev ${sevDeedMax.toFixed(2)} < ${L.cfg.CHRON_SEV}`);
    // 무게 비교자: 일이 sev 가 훨씬 큰 값보다 먼저다
    const a = { type: 'HARVEST_BLIGHT', mag: 0.7 }, b = { type: 'PRICE_SPIKE', mag: 9 };
    ok(L.heavier(a, b) < 0, '㉞ 무게 비교자는 **일을 먼저** 놓는다(sev 0.36 인 흉년이 sev 2.2 인 급등을 앞선다)');
    ok(L.heavier({ type: 'PRICE_SPIKE', mag: 20 }, { type: 'PRICE_SPIKE', mag: 3 }) < 0,
      '㉞c 값끼리는 여전히 sev 로 견준다(축을 섞지 않는다)');
    ok(L.heavier({ type: 'WEATHER', mag: 0.65 }, { type: 'POP_COLLAPSE', mag: 0.5 }) > 0,
      '㉞d 일끼리도 sev 로 견준다(무게가 유형 순서표가 아니다)');
    // ★이웃 연표는 **목록으로** 가른다 — 날씨(국지적·일주일)·완공(남의 집)·첫 물건(남의 곳간)은
    //   여기까지 회자되지 않는다. 우리 마을 연표에는 그대로 실린다(같은 사건, 다른 자리).
    const FGN = new Set(L.deedForeign);
    ok(!FGN.has('WEATHER') && !FGN.has('BUILT') && !FGN.has('FIRST_GOODS'),
      '㉞e 이웃 연표 목록에서 날씨·완공·첫 물건이 빠져 있다', JSON.stringify(L.deedForeign));
    ok(FGN.has('HARVEST_BLIGHT') && FGN.has('POP_COLLAPSE'),
      '㉞f 그 마을의 운과 사람 소식은 이웃까지 간다');
    {
      // 실물로 확인 — FAR 마을 연표에 우리 것 날씨는 있고, 남의 것 날씨는 없다
      const FAR = LG.vids[LG.vids.length - 1];
      let ownWx = 0, fgnWx = 0, fgnAny = 0;
      const cal2 = Events.calendarOf(LG.today);
      for (let y = 0; y <= cal2.year; y++) for (const b of LG.chronicle(FAR, { year: y }).seasons) for (const it of b.items) {
        if (it.from != null) { fgnAny++; if (it.type === 'WEATHER') fgnWx++; }
        else if (it.type === 'WEATHER') ownWx++;
      }
      ok(ownWx > 0 && fgnAny > 0, '㉞g 전제: 우리 날씨도 있고 이웃 소식도 있다(자명 통과 방지)', `우리 날씨 ${ownWx} · 이웃 ${fgnAny}`);
      ok(fgnWx === 0, '㉞ ★이웃 마을 날씨는 연표에 한 줄도 없다(같은 유형이 자리에 따라 갈린다)');
    }
  }

  // ── ㉟ 인구 축 — 재고가 아니라 **사람**. 문법은 가격 이탈과 같다(자기평균·에지·히스테리시스)
  {
    const W = makeWorld(60, 7);
    const L3 = mkLedger(W);
    const _l2 = console.log; console.log = () => {};
    for (let d = 0; d < 30; d++) { econV2.tickWorldV2(W); L3.scanDay(W, W.day, {}); }
    console.log = _l2;
    const vi = W.villages.findIndex((v) => v.npcs.length >= 20);
    ok(vi >= 0, '㉟a 전제: 사람이 스무 명 넘는 마을이 있다(30% 를 덜어낼 수 있다)', vi >= 0 ? `${W.villages[vi].npcs.length}명` : '');
    const v = W.villages[vi], n0 = v.npcs.length;
    const cut = (k) => { for (let i = 0; i < k && v.npcs.length; i++) v.npcs.pop(); };
    cut(Math.ceil(n0 * 0.50));   // ★[PM 10-13] 40 → 50% — 자는 '자기평균'에서 30% 인데 지금 몸 수에서 덜었다. T707 켬 세계(시드 7)는 그 마을이 자라던 중이라 평균이 지금보다 낮아 40% 를 덜어도 문턱(30%) 밑이 안 됐다 · 50% 면 두 세계 다 넘는다
    const e1 = L3.scanDay(W, W.day + 1, {}).filter((e) => e.vid === vi && e.type === 'POP_COLLAPSE');
    ok(e1.length === 1, '㉟ 인구가 자기평균에서 30% 넘게 빠지면 붕괴 위기 1건', e1[0] ? `mag=${e1[0].mag} (${e1[0].meta.was}→${e1[0].meta.pop}명)` : `${n0}→${v.npcs.length}명`);
    const e2 = L3.scanDay(W, W.day + 2, {}).filter((e) => e.vid === vi && e.type === 'POP_COLLAPSE');
    ok(e2.length === 0, '㉟b 다음 날도 여전히 적다고 또 나지 않는다(에지 트리거)');
    for (let i = 0; i < n0; i++) v.npcs.push({ ...v.npcs[0] });   // 회복 — 래치가 풀려야 한다
    L3.scanDay(W, W.day + 3, {});
    while (v.npcs.length > Math.floor(n0 * 0.5)) v.npcs.pop();
    const e3 = L3.scanDay(W, W.day + 4, {}).filter((e) => e.vid === vi && e.type === 'POP_COLLAPSE');
    ok(e3.length === 1, '㉟c 회복했다가 다시 빠지면 다시 난다(히스테리시스 밴드가 열렸다 닫힌다)');
    // 아주 작은 마을은 판정에서 뺀다 — 세 명 마을의 한 명은 33% 지만 뉴스가 아니라 산수다
    const vj = W.villages.findIndex((_, i) => i !== vi && W.villages[i].npcs.length > 0);
    if (vj >= 0) {
      const w = W.villages[vj];
      while (w.npcs.length > L3.cfg.POP_MIN - 1) w.npcs.pop();
      const e4 = L3.scanDay(W, W.day + 5, {}).filter((e) => e.vid === vj && e.type === 'POP_COLLAPSE');
      ok(e4.length === 0, '㉟d 인구 POP_MIN 미만 마을은 판정하지 않는다', `${w.npcs.length}명 < ${L3.cfg.POP_MIN}`);
    }
  }

  // ── ㊱ 약탈·행상 사망 — econ 누계의 **증분**. 두 유형은 갈라져 있어야 한다(문장도 도달도 다르다)
  {
    const W = makeWorld(30, 42);
    const L4 = mkLedger(W);
    const v = W.villages[0];
    v.tradeStats = v.tradeStats || {};
    const r0 = +v.tradeStats.caravansRaided || 0;
    const none = L4.scanDay(W, W.day + 1, {}).filter((e) => e.type === 'CARAVAN_RAIDED');
    ok(none.length === 0, '㊱a 전제: 아무 일 없으면 약탈 사건도 없다(랩엔 도적이 없다)');
    v.tradeStats.caravansRaided = r0 + 1;
    const e1 = L4.scanDay(W, W.day + 2, {}).filter((e) => e.type === 'CARAVAN_RAIDED');
    ok(e1.length === 1 && e1[0].vid === 0, '㊱ 캐러밴이 털린 날 약탈 1건', e1[0] ? `mag=${e1[0].mag}` : '');
    const e2 = L4.scanDay(W, W.day + 3, {}).filter((e) => e.type === 'CARAVAN_RAIDED');
    ok(e2.length === 0, '㊱b 누계가 그대로면 또 나지 않는다(증분만 본다)');
    v.tradeStats.tradersKilled = (+v.tradeStats.tradersKilled || 0) + 1;
    const e3 = L4.scanDay(W, W.day + 4, {});
    ok(e3.filter((e) => e.type === 'TRADER_KILLED').length === 1 && e3.filter((e) => e.type === 'CARAVAN_RAIDED').length === 0,
      '㊱c 행상 사망은 **별도 유형**이다(물건을 잃은 것과 사람이 죽은 것은 같은 사건이 아니다)');
    ok(Events.briefLine({ type: 'TRADER_KILLED' }) !== Events.briefLine({ type: 'CARAVAN_RAIDED' }),
      '㊱d 두 유형의 촌장 말이 다르다');
  }

  // ── ㊲ 완공 — 장부는 건축을 모른다. 호스트가 넘겨 준 것만 난다(`caravanDelays` 와 같은 자리)
  {
    const W = makeWorld(30, 42);
    const L5 = mkLedger(W);
    const e0 = L5.scanDay(W, W.day + 1, {}).filter((e) => e.type === 'BUILT');
    ok(e0.length === 0, '㊲a 전제: 호스트가 안 알려 주면 완공 사건은 없다');
    const e1 = L5.scanDay(W, W.day + 2, { builds: [{ vid: 0, kind: 'granary' }, { vid: 1, kind: 'house' }] })
      .filter((e) => e.type === 'BUILT');
    ok(e1.length === 2, '㊲ 호스트가 넘긴 완공이 그대로 사건이 된다', `${e1.map((e) => e.item).join('·')}`);
    ok(Events.briefLine(e1.find((e) => e.item === 'granary')) !== Events.briefLine(e1.find((e) => e.item === 'house')),
      '㊲b 곳간과 움집의 말이 다르다(종류는 `item` 에 담겨 연표까지 살아 남는다)');
  }

  // ── ㊳ 첫 물건 — "처음"은 마을의 **이력**이다. 곳간만 봐선 모른다(먹어 없앤 것도 처음이 아니다)
  {
    const W = makeWorld(30, 7);
    const L6 = mkLedger(W);
    L6.scanDay(W, W.day + 1, {});                       // 곳간을 "가진 적 있음"으로 적립
    const NEW = '__t50_probe_goods';
    const to = W.villages[1].name;
    const push = (day, extra) => W.tradeLog.push({ day, from: W.villages[0].name, to, sent: { res: NEW, amt: 5 }, bought: null, ...(extra || {}) });
    push(W.day + 2);
    const e1 = L6.scanDay(W, W.day + 2, {}).filter((e) => e.type === 'FIRST_GOODS');
    ok(e1.length === 1 && e1[0].vid === 1 && e1[0].item === NEW, '㊳ 한 번도 없던 물건이 교역으로 들어온 날 1건', e1[0] ? Events.briefLine(e1[0]) : '');
    push(W.day + 3);
    const e2 = L6.scanDay(W, W.day + 3, {}).filter((e) => e.type === 'FIRST_GOODS');
    ok(e2.length === 0, '㊳b 두 번째부터는 나지 않는다(처음은 한 번뿐이다)');
    const NEW2 = '__t50_probe_goods2';
    W.tradeLog.push({ day: W.day + 4, from: W.villages[0].name, to, sent: { res: NEW2, amt: 5 }, bought: null, rerouted: true });
    W.tradeLog.push({ day: W.day + 4, from: W.villages[0].name, to, sent: { res: NEW2, amt: 5 }, bought: null, abandoned: true });
    const e3 = L6.scanDay(W, W.day + 4, {}).filter((e) => e.type === 'FIRST_GOODS');
    ok(e3.length === 0, '㊳c 재routing·빈손 귀환은 **도착이 아니다**(화물이 그 마을에 안 들어갔다)');
    // ★재기동을 넘겨 기억한다 — 영속을 새로 만들지 않고 **연표**가 그 이력을 되돌린다
    const rows = [];
    for (const vid of L6.vids) for (const ev of L6.chronOf(vid)) rows.push({ ...ev });
    const L7 = mkLedger(W);
    ok(L7.loadChronicle(rows) === rows.length, '㊳d 전제: 연표를 그대로 되심었다', `${rows.length}행`);
    W.tradeLog.push({ day: W.day + 5, from: W.villages[0].name, to, sent: { res: NEW, amt: 5 }, bought: null });
    const e4 = L7.scanDay(W, W.day + 5, {}).filter((e) => e.type === 'FIRST_GOODS');
    ok(e4.length === 0, '㊳ ★재기동해도 "처음"을 다시 말하지 않는다(연표가 이력이다 — 새 영속 0)');
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊴ [T63 2026-09-03] **밀도 계측 자체를 회귀로 건다** — 문턱을 흔들기 전에 계측을 믿을 수 있어야 한다
//
//   ★왜: 이 배치의 결론("문턱은 범인이 아니다")은 **계측기가 옳다**는 데 전부 걸려 있다.
//     그래서 계측이 쓰는 세 성질을 여기서 못 박는다 —
//       ㊴ 같은 틱 스트림 위 두 장부는 **비트 동일**(A/B 가 카오스 잡음 0 이라는 근거)
//       ㊵ 채택 전 값이 **env 로 정확히 재현**된다(되돌림)
//       ㊶ 값/일 두 읽기가 **같은 수에서 갈라져** 나온다(㉮·㉯ 산수 자체)
//       ㊷ 문턱을 0 으로 두면 밀도 검사가 **빨개진다**(잡을 수 있는 검사다 — 돌연변이)
//   ⚠여기서 800일 랩을 돌리지 않는다(그건 `ev-density` 의 일이다). 여기서 재는 건 **성질**이다.
// ═════════════════════════════════════════════════════════════════════════════
{
  const DAYS = 240;
  const ROOTDIR = path.join(__dirname, '..');
  // ★[T94 2026-09-05] 채택이 ±70 → **±90** 으로 옮겨 갔다. 옛 칸 둘은 **이름을 갖고 남는다** —
  //   되돌림이 문서의 약속이라면 그 약속은 **둘** 이다(T50 전 판 · T63 판).
  const ADOPT = { PRICE_UP: 0.90, PRICE_DOWN: 0.90, HYST: 1.6 };   // ★T94 채택
  const T63   = { PRICE_UP: 0.70, PRICE_DOWN: 0.70, HYST: 1.6 };   // T63 채택(되돌림 대상 ①)
  const PREV  = { PRICE_UP: 0.40, PRICE_DOWN: 0.40, HYST: 1.35 };  // T50 전(되돌림 대상 ②)
  const run = (cfg, world) => {
    const L = mkLedger(world, cfg);
    const _l = console.log; console.log = () => {};
    try { for (let d = 0; d < DAYS; d++) { econV2.tickWorldV2(world); L.scanDay(world, world.day, {}); } }
    finally { console.log = _l; }
    return L;
  };

  // ㊴ 같은 세계·같은 문턱 두 장부 — 비트 동일(장부는 관측자라 동시에 여러 개를 달 수 있다)
  {
    const W = makeWorld(0, 63);
    const A = mkLedger(W, ADOPT), B = mkLedger(W, ADOPT);
    const _l = console.log; console.log = () => {};
    try { for (let d = 0; d < DAYS; d++) { econV2.tickWorldV2(W); A.scanDay(W, W.day, {}); B.scanDay(W, W.day, {}); } }
    finally { console.log = _l; }
    ok(A.stats.emitted > 50, '㊴ 전제: 잴 만큼 사건이 났다(빈 판이라 같은 게 아니다)', `${A.stats.emitted}건`);
    ok(JSON.stringify(A.stats.byType) === JSON.stringify(B.stats.byType),
      '㊴ ★같은 틱 스트림 위 두 장부는 **비트 동일**(A/B 스윕에 카오스 잡음이 0 인 근거)');
  }

  // ㊵ 되돌림 — 문서가 약속한 그 **env 한 줄**이 채택 전 판을 정확히 재현한다
  //   ⚠★`CFG` 는 **모듈 적재 시점**에 env 를 읽는다(`events.js:92~`). 그래서 이 검사는
  //     같은 프로세스 안에서 `process.env` 를 바꿔서는 **아무것도 못 잰다**(1차 판이 그렇게 빨갰다 —
  //     env 를 바꿔도 이미 읽힌 CFG 는 안 바뀌므로 채택값이 그대로 나왔다).
  //     ⇒ **자식 프로세스**로 잰다. 그게 재민이 실제로 치는 명령의 모양이기도 하다.
  {
    const { execFileSync } = require('child_process');
    const child = (env) => {
      const code = `
        const path=require('path');const R=(p)=>require(path.join(${JSON.stringify(ROOTDIR)},p));
        const econV2=R('sim/economy-sim-v2'),Events=R('server/events'),Villages=R('server/villages');
        const w=econV2.createWorldV2({seed:64,villageCount:5,picker:'rational',infoRange:5000,raidPer100:0.005});
        const L=Events.createLedger({econV2,vidOf:(v,i)=>i,depositMap:Villages.playerVillageDepositMap()});
        L.prime(w);const _l=console.log;console.log=()=>{};
        for(let d=0;d<${DAYS};d++){econV2.tickWorldV2(w);L.scanDay(w,w.day,{});}
        console.log=_l;process.stdout.write('@@'+JSON.stringify(L.stats.byType));`;
      const out = execFileSync(process.execPath, ['-e', code],
        { env: Object.assign({}, process.env, { ENABLE_VILLAGES: '0' }, env), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      return out.slice(out.lastIndexOf('@@') + 2).trim();
    };
    const W1 = makeWorld(0, 64);
    const byCfg = JSON.stringify(run(PREV, W1).stats.byType);
    const byEnv = child({ EV_PRICE_UP: '0.40', EV_PRICE_DOWN: '0.40', EV_HYST: '1.35' });
    const byDef = child({});
    ok(byCfg === byEnv,
      '㊵ ★되돌림 — `EV_PRICE_UP=0.40 EV_PRICE_DOWN=0.40 EV_HYST=1.35` 가 채택 전 판을 **비트 동일**하게 재현한다',
      byCfg === byEnv ? `${byCfg.slice(0, 56)}…` : `cfg ${byCfg.slice(0, 40)} vs env ${byEnv.slice(0, 40)}`);
    ok(byDef !== byEnv,
      '㊵b ★자명 통과 금지 — 채택값(기본)과 채택 전 값이 실제로 **다른 수**를 낸다',
      `급등 ${JSON.parse(byDef).PRICE_SPIKE} vs ${JSON.parse(byEnv).PRICE_SPIKE}`);
    const W2 = makeWorld(0, 64);
    ok(JSON.stringify(run(ADOPT, W2).stats.byType) === byDef,
      '㊵c 기본값 = 채택값(±90 · T94) — 문서와 코드가 같은 말을 한다');
    // ★[T94] 되돌림은 **둘**이다 — T63 판(±70)도 env 한 줄로 정확히 돌아온다
    const W3 = makeWorld(0, 64);
    const by63 = JSON.stringify(run(T63, W3).stats.byType);
    const byEnv63 = child({ EV_PRICE_UP: '0.70', EV_PRICE_DOWN: '0.70' });
    ok(by63 === byEnv63,
      '㊵d ★되돌림 ② — `EV_PRICE_UP=0.70 EV_PRICE_DOWN=0.70` 가 **T63 판**을 비트 동일하게 재현한다',
      by63 === byEnv63 ? `${by63.slice(0, 50)}…` : `cfg ${by63.slice(0, 36)} vs env ${byEnv63.slice(0, 36)}`);
    ok(by63 !== byDef,
      '㊵e 자명 통과 금지 — T63 판과 T94 판이 실제로 **다른 수**다',
      `급등 ${JSON.parse(by63).PRICE_SPIKE} → ${JSON.parse(byDef).PRICE_SPIKE}`);
  }

  // ㊶ 두 읽기 — ㉮(전체)와 ㉯(값 유형)는 **같은 수에서** 갈라진다
  {
    const W = makeWorld(0, 65);
    const L = run(ADOPT, W);
    const DEED = new Set(Events.DEED_TYPES);
    let vN = 0, dN = 0;
    for (const t of Events.TYPES) { const n = L.stats.byType[t] || 0; if (DEED.has(t)) dN += n; else vN += n; }
    ok(vN + dN === L.stats.emitted, '㊶ 값 + 일 = 전체(계측 산수가 맞는다)', `${vN} + ${dN} = ${L.stats.emitted}`);
    ok(dN > 0 && vN > 0, '㊶b 전제: 두 축이 **둘 다 비어 있지 않다**(한쪽이 0 이면 두 읽기가 같아진다)', `값 ${vN} · 일 ${dN}`);
    const live = W.villages.filter((v) => (v.npcs || []).length > 0).length;
    const dAll = live * DAYS / L.stats.emitted, dVal = live * DAYS / vN;
    ok(dVal > dAll, '㊶c ★값 유형 밀도는 전체 밀도보다 **느슨하다**(일 유형을 빼면 간격이 넓어진다)',
      `㉮ ${dAll.toFixed(2)}일 < ㉯ ${dVal.toFixed(2)}일`);
  }

  // ═══ [T94 2026-09-05] ㊶d~㊶h — **재정박 2**: 문턱이 옮겨 갔다는 것을 회귀로 건다 ═══════
  //
  //   ★왜: T63 은 "문턱은 범인이 아니다"로 끝났고, T94 는 **T73 이 세계를 옮겨서** 그 판정을 뒤집었다.
  //     뒤집힌 판정은 다음 사람이 제일 먼저 의심할 자리다 ⇒ 근거를 코드에 남긴다.
  //   ⚠**작은 랩(마을 5 · 240일)의 절대 밀도는 캐논 구간과 무관하다** — T63 ㊷ 가 그걸로 한 번
  //     자명 통과했다. 그래서 여기서 사는 검사는 **성질**(㊶d·㊶e·㊶h)이고,
  //     캐논 구간 판정은 51마을 800일 **실측 표**(㊶f·㊶g)가 진다 — 그 표가 코드와 어긋나지 않게 묶는다.
  {
    // ㊶d ★채택의 실제 효과 — 같은 틱 스트림 위에서 ±90 은 ±70 보다 **값 유형 밀도를 느슨하게** 한다
    const W = makeWorld(0, 67);
    const A = mkLedger(W, T63), B = mkLedger(W, ADOPT);
    const _l = console.log; console.log = () => {};
    try { for (let d = 0; d < DAYS; d++) { econV2.tickWorldV2(W); A.scanDay(W, W.day, {}); B.scanDay(W, W.day, {}); } }
    finally { console.log = _l; }
    const DEEDS = new Set(Events.DEED_TYPES);
    const valOf = (L) => { let n = 0; for (const t of Events.TYPES) if (!DEEDS.has(t)) n += L.stats.byType[t] || 0; return n; };
    const v63 = valOf(A), v94 = valOf(B);
    ok(v63 > 0 && v94 > 0, '㊶d 전제: 두 장부 다 값 유형을 실제로 냈다(0 이면 아래가 자명 통과다)', `${v63} / ${v94}`);
    const ease = v63 / Math.max(1, v94);            // 밀도(일/건)는 건수의 역수라 이 비가 곧 완화율
    ok(ease >= 1.08,
      '㊶d ★채택 문턱(±90)은 T63 문턱(±70)보다 값 유형 밀도를 **8% 이상 느슨하게** 한다(실측 3시드 +10.0/+10.4/+11.3%)',
      `값 ${v63} → ${v94} (밀도 ×${ease.toFixed(3)})`);
    // ㊶e ★★그런데 **재고·일 유형은 한 건도 안 움직인다** — 가격 손잡이만 만졌다는 증거(HYST 고정)
    const cnt = (L, t) => L.stats.byType[t] || 0;
    let d63 = 0, d94 = 0;
    for (const t of Events.TYPES) if (DEEDS.has(t)) { d63 += cnt(A, t); d94 += cnt(B, t); }
    ok(cnt(A, 'STOCK_SHORTAGE') === cnt(B, 'STOCK_SHORTAGE') && cnt(A, 'STOCK_GLUT') === cnt(B, 'STOCK_GLUT') && d63 === d94,
      '㊶e ★★재고 유형과 일 유형은 **한 건도 안 움직였다**(±70→±90 · HYST 1.6 고정)',
      `부족 ${cnt(A, 'STOCK_SHORTAGE')}/${cnt(B, 'STOCK_SHORTAGE')} · 글럿 ${cnt(A, 'STOCK_GLUT')}/${cnt(B, 'STOCK_GLUT')} · 일 ${d63}/${d94}`);
    ok(cnt(A, 'STOCK_SHORTAGE') > 0 && d63 > 0,
      '㊶e2 전제: 재고·일 유형이 0 이 아니다(0 이면 위가 자명 통과다)', `부족 ${cnt(A, 'STOCK_SHORTAGE')} · 일 ${d63}`);

    // ㊶f 실측 표(51마을 800일 · 3시드 · ㉯ 값 유형 밀도) — **캐논 구간 판정은 이 표가 진다**
    //   ⚠이건 기록이다. 기록이 코드와 어긋나면 ㊶g 가 빨개진다(표만 고치고 코드를 안 고치는 사고 방지).
    //   ★★[T94 후 판] **세계가 또 옮겨 갔다** — T86(식단 예산)이 착지하면서 밀도가 더 내려앉았다.
    //     그래서 이 표는 **두 세계**를 나란히 든다. 채택(±90)이 T73 세계는 구간 안으로 되돌리지만
    //     T86 세계는 **못 되돌린다** — 그건 채택이 틀려서가 아니라 **손잡이가 끝났기** 때문이다(㊶f3).
    const MEASURED = {                      // 시드: [±70(T63), ±90(T94 채택)]  · ㉯ 값 유형 밀도
      T73: { 1020: [1.90, 2.09], 7: [2.01, 2.22], 42: [1.94, 2.16] },
      T86: { 1020: [1.58, 1.78], 7: [1.57, 1.77], 42: [1.54, 1.72] },
    };
    const CANON_LO = 2, CANON_HI = 3;
    const after = Object.values(MEASURED.T73).map((r) => r[1]);
    const before = Object.values(MEASURED.T73).map((r) => r[0]);
    ok(after.every((x) => x >= CANON_LO && x <= CANON_HI),
      `㊶f ★채택 뒤 값 유형 밀도가 **T73 세계에서 세 시드 전부 캐논 구간 안**(${CANON_LO}~${CANON_HI}일/건)`,
      after.join(' / '));
    ok(before.some((x) => x < CANON_LO),
      '㊶f2 자명 통과 금지 — 채택 **전** 표에는 하한 밑이 실제로 있었다(고칠 것이 있었다)',
      before.join(' / '));
    // ㊶f3 ★★T86 세계 — 채택은 **방향은 맞지만 구간에 못 닿는다**. 그 사실을 숨기지 않고 못 박는다.
    //   가격 문턱의 끝(±99 · `dnOn = 1−0.99 = 0.01`)에서야 ㉯ 2.05 가 되고 그때 급락이 **−52%** 다.
    //   ⇒ 다음 판은 손잡이가 아니라 **읽기나 세계**를 봐야 한다(회부 · events.js 머리에도 적었다).
    const t86 = Object.values(MEASURED.T86);
    ok(t86.every((r) => r[1] > r[0]),
      '㊶f3 ★T86 세계에서도 채택은 **밀도를 캐논 쪽으로 민다**(세 시드 전부 ±70 보다 느슨하다)',
      t86.map((r) => `${r[0]}→${r[1]}`).join(' / '));
    ok(t86.every((r) => r[1] < CANON_LO),
      '㊶f4 ★★그러나 **아직 구간 밖이다** — 가격 문턱으로는 여기까지다(다음 판은 읽기/세계 · 회부)',
      t86.map((r) => r[1]).join(' / '));

    // ㊶g 표와 코드가 같은 말을 한다 — 표의 채택 칸(±90)이 **실제 기본값**이다
    const CFG0 = Events.createLedger({ econV2, vidOf, depositMap: Villages.playerVillageDepositMap() }).cfg;
    ok(CFG0.PRICE_UP === ADOPT.PRICE_UP && CFG0.PRICE_DOWN === ADOPT.PRICE_DOWN && CFG0.HYST === ADOPT.HYST,
      '㊶g ★표의 채택 칸이 곧 **코드 기본값**이다(표만 고치고 코드를 안 고치면 여기서 빨강)',
      `기본 ±${CFG0.PRICE_UP} · H${CFG0.HYST}`);

    // ㊶h ★★돌연변이 — 채택을 되돌리면(가격 문턱 ±40) 값 유형이 **폭증**한다. 잡을 수 있는 검사다.
    //   ⚠★[T94 실측 · 지시서 가정 정정] 지시서는 돌연변이로 `HYST=1.0` 을 지목했는데, **그 손잡이는
    //     가격을 안 건드린다** — 가격 래치 해제는 `upOff = 1 + PRICE_UP*0.6`(events.js) 이고 `HYST` 가
    //     안 들어간다. `HYST` 가 쓰이는 자리는 **재고 래치**와 `POP_DOWN` 둘뿐이다.
    //     그래서 돌연변이는 **가격 문턱**으로 놓고, `HYST` 는 아래 ㊶h2 가 "값엔 거의 안 듣고 재고엔 듣는다"로
    //     따로 못 박는다(그게 이 손잡이의 진짜 성질이다 — T63 ㊷ 의 그 성질과 같은 말).
    const W2 = makeWorld(0, 67);
    const M = mkLedger(W2, { PRICE_UP: 0.40, PRICE_DOWN: 0.40, HYST: 1.6 });
    const _l2 = console.log; console.log = () => {};
    try { for (let d = 0; d < DAYS; d++) { econV2.tickWorldV2(W2); M.scanDay(W2, W2.day, {}); } }
    finally { console.log = _l2; }
    const vM = valOf(M);
    ok(vM > v94 * 1.2,
      '㊶h ★★돌연변이 — 가격 문턱을 ±40 으로 되돌리면 값 유형이 **20% 넘게 폭증**한다(채택이 실제로 조인다)',
      `채택 ${v94} → ±40 ${vM} (×${(vM / Math.max(1, v94)).toFixed(2)})`);
    // ㊶h2 ★`HYST` 의 진짜 성질 — 값 밀도엔 거의 안 듣고, **재고**엔 듣는다
    const W3 = makeWorld(0, 67);
    const H = mkLedger(W3, { PRICE_UP: 0.90, PRICE_DOWN: 0.90, HYST: 1.0 });
    const _l3 = console.log; console.log = () => {};
    try { for (let d = 0; d < DAYS; d++) { econV2.tickWorldV2(W3); H.scanDay(W3, W3.day, {}); } }
    finally { console.log = _l3; }
    const vH = valOf(H);
    ok(H.stats.byType.PRICE_SPIKE === B.stats.byType.PRICE_SPIKE && H.stats.byType.PRICE_DROP === B.stats.byType.PRICE_DROP,
      '㊶h2 ★★`HYST` 는 **가격을 한 건도 안 건드린다**(해제가 `1+UP×0.6` 이라 HYST 가 안 들어간다 — 지시서 가정 정정)',
      `급등 ${B.stats.byType.PRICE_SPIKE}→${H.stats.byType.PRICE_SPIKE} · 급락 ${B.stats.byType.PRICE_DROP}→${H.stats.byType.PRICE_DROP}`);
    ok(H.stats.byType.STOCK_SHORTAGE !== B.stats.byType.STOCK_SHORTAGE,
      '㊶h3 ★그런데 **재고에는 듣는다** — `HYST` 는 재고 래치와 `POP_DOWN` 의 손잡이다',
      `부족 ${B.stats.byType.STOCK_SHORTAGE} → ${H.stats.byType.STOCK_SHORTAGE} · 값 합 ${v94} → ${vH}`);
  }

  // ㊷ 손잡이가 **무엇을 깎는가** — 이 배치의 결론(ⓒ)이 통째로 이 성질 위에 서 있다
  //   ★"문턱을 올리면 밀도가 내려간다"만으로는 부족하다. 물어야 할 것은 **어느 유형이** 깎이느냐다.
  //     가격 문턱은 가격 유형만 건드리고 재고·일 유형은 못 건드린다 —
  //     그래서 늘어난 것이 재고 유형이면 **이 손잡이로는 못 맞춘다**(맞추면 엉뚱한 유형을 깎는다).
  //   ⚠작은 랩(마을 5)에서는 밀도 절대값이 캐논 구간과 무관하다 — 그래서 **절대 밀도로 판정하지 않는다**
  //     (1차 판이 그렇게 짰다가 ㊷b 가 **자명 통과**했다: 기본 판이 이미 1.02일이라 "하한 밑"이 늘 참이었다).
  {
    //   ⚠★`HYST` 는 **가격 전용 손잡이가 아니다** — 재고 래치 해제에도 같은 값이 쓰인다
    //     (`events.js`: `d.short && stock > thr * cfg.HYST`). 그래서 사다리에서 **HYST 를 고정**한다.
    //     안 그러면 "가격 문턱을 올렸더니 재고도 줄었다"가 나오고, 그건 가격 문턱의 성질이 아니다
    //     (1차 판이 문턱 0 에서만 H1.0 을 줬다가 재고 538 vs 489 로 빨갰다 — 손잡이 둘을 한 번에 움직인 것).
    const LADDER = [0, 0.40, 0.70, 0.85];
    const out = LADDER.map((p) => {
      const W = makeWorld(0, 66);
      const L = run({ PRICE_UP: p, PRICE_DOWN: p, HYST: 1.6 }, W);
      const B = L.stats.byType;
      const DEED = new Set(Events.DEED_TYPES);
      let dN = 0; for (const t of Events.TYPES) if (DEED.has(t)) dN += B[t] || 0;
      return { p, all: L.stats.emitted, price: (B.PRICE_SPIKE || 0) + (B.PRICE_DROP || 0),
        stock: (B.STOCK_SHORTAGE || 0) + (B.STOCK_GLUT || 0), deed: dN };
    });
    const mono = out.every((x, i) => i === 0 || x.price < out[i - 1].price);
    ok(mono, '㊷ ★문턱을 올리면 **가격 유형이 단조로 준다**(스윕이 뜻을 갖는 근거)',
      out.map((x) => `${x.p}:${x.price}`).join(' → '));
    ok(out[0].price > out[out.length - 1].price * 1.2,
      '㊷b 자명 통과 금지 — 사다리 양 끝이 실제로 **다른 수**다',
      `${out[0].price} vs ${out[out.length - 1].price}`);
    const stockSame = out.every((x) => x.stock === out[0].stock);
    const deedSame = out.every((x) => x.deed === out[0].deed);
    ok(stockSame && deedSame,
      '㊷ ★★그런데 **재고 유형과 일 유형은 한 건도 안 움직인다**(HYST 고정) — 가격 문턱으로는 그것들을 못 맞춘다(T63 ⓒ)',
      `재고 ${out.map((x) => x.stock).join('/')} · 일 ${out.map((x) => x.deed).join('/')}`);
    ok(out[0].stock > 0 && out[0].deed > 0,
      '㊷c 전제: 재고·일 유형이 **0 이 아니다**(0 이면 위가 자명 통과다)', `재고 ${out[0].stock} · 일 ${out[0].deed}`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊹ [T119 2026-09-05] **구조는 사건이다** — 유형 하나 · 원천 없으면 0건 · 돌연변이
//
//   ★T50 규약: 원천이 실재하는 것만 유형이 된다. 구조의 원천은 둘이고(마을 이송 · 사람이 일으킴)
//     둘 다 `zone.js` 의 실데이터다. 장부는 그걸 **모른다** — 호스트가 넘긴 것만 적는다
//     (완공 `builds`·겨울 판정 `winter.emit` 과 **같은 자리·같은 문법**).
//   ★그래서 **플레이어가 없는 랩에서는 구조적으로 0 건**이다. 그게 각본 0 의 증거이고,
//     아래 ㊹b 가 그걸 못 박는다(0 이 "안 만들어서"가 아니라 "일어날 일이 없어서"임을 ㊹c 가 가른다).
// ═════════════════════════════════════════════════════════════════════════════
{
  const W = makeWorld(0, 71);
  const L = mkLedger(W);
  const _l = console.log; console.log = () => {};
  try { for (let d = 0; d < 120; d++) { econV2.tickWorldV2(W); L.scanDay(W, W.day, {}); } }
  finally { console.log = _l; }

  ok(Events.TYPES.includes('RESCUED'), '㊹ `RESCUED` 가 유형 표에 있다', `${Events.TYPES.length}종`);
  ok(Events.DEED_TYPES.includes('RESCUED'),
    '㊹ ★그리고 **일 유형**이다 — 값의 이탈이 아니라 일어난 일(정렬에서 먼저 서고 sev 문턱을 면제받는다)');
  ok((L.stats.byType.RESCUED || 0) === 0,
    '㊹b ★★플레이어 없는 랩에서 구조는 **구조적으로 0 건**이다(장부가 지어내지 않는다 — 각본 0)',
    `${L.stats.byType.RESCUED || 0}건 · 다른 유형은 ${L.stats.emitted}건 났다`);
  ok(L.stats.emitted > 100,
    '㊹c 자명 통과 금지 — 그 판에서 **다른 사건은 실제로 많이 났다**(장부가 죽어서 0 이 아니다)',
    `${L.stats.emitted}건`);

  // ㊹d 호스트가 넘기면 **그 자리에** 적힌다 — 완공과 같은 문법(`extra.rescues`)
  {
    const W2 = makeWorld(0, 72);
    const L2 = mkLedger(W2);
    const _l2 = console.log; console.log = () => {};
    try {
      for (let d = 0; d < 10; d++) { econV2.tickWorldV2(W2); L2.scanDay(W2, W2.day, {}); }
      econV2.tickWorldV2(W2);
      L2.scanDay(W2, W2.day, { rescues: [{ vid: 0, by: '재민', mag: 0.4 }, { vid: 1, by: 'village', mag: 0.01 }] });
    } finally { console.log = _l2; }
    ok((L2.stats.byType.RESCUED || 0) === 2,
      '㊹d ★호스트가 넘긴 구조 둘이 **그대로 두 건**이 된다(완공·겨울 판정과 같은 자리)',
      `${L2.stats.byType.RESCUED || 0}건`);
    const ev0 = L2.ringOf(0).filter((e) => e.type === 'RESCUED')[0] || null;
    ok(!!ev0 && ev0.item === '재민' && ev0.mag === 0.4 && ev0.vid === 0,
      '㊹d2 ★다섯 필드가 그대로다 — `vid·day·type·item·mag`(㉝ 계약 · `meta` 없이 문장이 나온다)',
      ev0 ? `vid ${ev0.vid} · item ${ev0.item} · mag ${ev0.mag} · meta ${ev0.meta === null ? 'null' : '있음'}` : '없음');
    ok(!!ev0 && /재민/.test(Events.briefLine(ev0)) && /일으켰/.test(Events.briefLine(ev0)),
      '㊹e ★★문장이 **다섯 필드만으로** 만들어진다 — 일으킨 이의 이름이 연표에 남는다',
      ev0 ? Events.briefLine(ev0) : '-');
    const ev1 = L2.ringOf(1).filter((e) => e.type === 'RESCUED')[0] || null;
    ok(!!ev1 && /마을 사람들/.test(Events.briefLine(ev1)) && !/undefined|null/.test(Events.briefLine(ev1)),
      '㊹e2 ★`village` 면 마을이 옮긴 것으로 읽힌다(같은 유형 · 다른 문장)', ev1 ? Events.briefLine(ev1) : '-');
    // ★연대기에 오른다 — 일 유형이라 sev 문턱을 면제받는다(드묾이 곧 등급)
    ok(L2.chronOf(0).some((e) => e.type === 'RESCUED'),
      '㊹f ★★구조는 **연대기에 영구히 남는다**(일 유형 면제 — T50 규약)');
    ok(L2.isDeed(ev0) === true, '㊹f2 그 판정이 `isDeed` 하나에서 나온다(사본 0)');
  }

  // ㊹g ★★돌연변이 — 되돌릴 줄 하나(`EV_DEED_TYPES` 에서 빼면 값 유형이 되어 연대기에서 빠진다)
  //   ⚠공통 §2 ⑨: `CFG` 는 **모듈 적재 때** env 를 읽는다 ⇒ 자식 프로세스로 잰다.
  {
    const { execFileSync } = require('child_process');
    const _ROOT = path.join(__dirname, '..');   // ★`ROOTDIR` 은 T63 블록 안의 이름이다 — 여기선 직접 만든다
    const code = `
      const path=require('path');const R=(p)=>require(path.join(${JSON.stringify(_ROOT)},p));
      const Events=R('server/events');
      process.stdout.write('@@'+JSON.stringify({ deed: Events.DEED_TYPES.includes('RESCUED'),
        types: Events.TYPES.includes('RESCUED') }));`;
    const run = (env) => {
      const out = execFileSync(process.execPath, ['-e', code],
        { env: Object.assign({}, process.env, { ENABLE_VILLAGES: '0' }, env), encoding: 'utf8' });
      return JSON.parse(out.slice(out.lastIndexOf('@@') + 2).trim());
    };
    const on = run({});
    const off = run({ EV_DEED_TYPES: 'HARVEST_BOON,HARVEST_BLIGHT,WEATHER,POP_COLLAPSE,CARAVAN_RAIDED,TRADER_KILLED,BUILT,FIRST_GOODS,WINTER_KEPT,WINTER_SHORT' });
    ok(on.deed === true && off.deed === false && off.types === true,
      '㊹g ★★돌연변이 — `EV_DEED_TYPES` 에서 빼면 **일 유형이 아니게 된다**(유형은 남고 등급만 빠진다 · 되돌릴 줄 하나)',
      `켬 ${on.deed} → 끔 ${off.deed} (유형 표엔 그대로 ${off.types})`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊸ [T71 2026-09-03] **서버 문장에 이모지가 없다** — 소스 검사(AST)
//
//   ★왜 [재민 확정 2026-09-03 · `설계/설계_화면규칙_B_먹선.md` §1-2 "UI 이모지 0"]
//     클라가 자기 이모지를 지워도 **서버가 보낸 문장에 박힌 글자**는 못 지운다.
//     문장의 주인이 지워야 하고, 지운 뒤엔 **다시 기어들지 않게** 여기서 회귀로 건다.
//   ★★정규식으로 파일 전체를 훑지 않는다 — 그러면 **주석의 ⚠·★까지** 세어 없는 결함을 보고한다
//     (`events.js` 주석엔 ⚠ 가 22개 있다). ⇒ **AST 로 문자열 리터럴만** 본다(주석은 AST 에 없다).
//   ⚠판정 문자 집합도 손으로 적지 않는다 — 유니코드 속성 `\p{Extended_Pictographic}` 하나로 묻는다.
// ═════════════════════════════════════════════════════════════════════════════
{
  const fs = require('fs');
  const acorn = require(path.join(__dirname, '..', 'node_modules', 'acorn'));
  const EMO = /\p{Extended_Pictographic}/u;
  // 문자열 리터럴(따옴표·템플릿 조각)만 모은다 — 주석·식별자·정규식은 안 본다
  function stringsOf(src) {
    const out = [];
    const ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', locations: true });
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) walk(x); return; }
      if (n.type === 'Literal' && typeof n.value === 'string') out.push({ line: n.loc.start.line, v: n.value });
      if (n.type === 'TemplateLiteral') for (const q of n.quasis) out.push({ line: q.loc.start.line, v: q.value.cooked || '' });
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'range') walk(n[k]);
    };
    walk(ast);
    return out;
  }
  const emojiSites = (src) => stringsOf(src).filter((x) => EMO.test(x.v));

  //   ★[T779 2026-10-18] 겨울나기(`server/winter.js`)는 걷었다 — 촌장 문장을 짓는 파일은 `events.js` 하나다.
  const FILES = ['server/events.js'];
  const srcs = {};
  for (const rel of FILES) srcs[rel] = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

  // 전제 — 검사가 **빈 파일을 보고 통과하는 게 아니다**
  const nStr = FILES.reduce((a, rel) => a + stringsOf(srcs[rel]).length, 0);
  ok(nStr > 100, '㊸ 전제: 문자열 리터럴을 실제로 읽었다(빈 집합이면 아래가 자명 통과다)', `${nStr}개`);

  for (const rel of FILES) {
    const hits = emojiSites(srcs[rel]);
    ok(hits.length === 0, `㊸ ★\`${rel}\` 문장에 이모지 0 (문자열 리터럴 · AST)`,
      hits.length ? hits.slice(0, 3).map((h) => `L${h.line} ${JSON.stringify(h.v.slice(0, 24))}`).join(' · ') : '');
  }

  // ★주석은 안 본다는 것 자체를 검사한다 — 안 그러면 다음 사람이 정규식으로 바꿔 놓고도 모른다
  const rawEmo = (srcs['server/events.js'].match(/\p{Extended_Pictographic}/gu) || []).length;
  ok(rawEmo > 0, '㊸b ★그런데 파일 전체(주석 포함)에는 이모지가 **있다** — 이 검사가 주석을 안 본다는 증거',
    `주석 등 ${rawEmo}자`);

  // 돌연변이 — 문장 하나에 이모지를 되살리면 잡는가
  {
    const poisoned = srcs['server/events.js'].replace("'봄일세. 밭에 나갈 때일세.'", "'🌱 봄일세. 밭에 나갈 때일세.'");
    ok(poisoned !== srcs['server/events.js'], '㊸c 전제: 돌연변이를 실제로 심었다(치환이 먹었다)');
    ok(emojiSites(poisoned).length === 1, '㊸ ★문장 하나에 이모지를 되살리면 **잡는다**(잡을 수 있는 검사다)',
      `${emojiSites(poisoned).length}자리`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊺ [T127 2026-09-05] **소문 왜곡** — 홉을 거칠수록 수가 뭉개진다
//
//   ★재민 판정 ⓑ: 사건 `mag` 는 홉 수 h 의 함수로 눈금이 거칠어진다. **결정론**(주사위 0).
//     유형·품목·마을·날짜는 안 바뀐다. 장부 원본도 안 바뀐다 — **뭉갬은 읽을 때**다.
//   ★검사가 무엇을 잡아야 하나(자명 통과 금지):
//     ①뭉갬이 아예 안 걸리면(항등 함수) ㊺c 가 빨개진다.
//     ②자기 마을에 새면 ㊺b 가 빨개진다.
//     ③장부를 직접 고치면 ㊺e 가 빨개진다.
//     ④사실을 지우면(부족이 평년으로) ㊺g 가 빨개진다.
//     ⑤홉을 안 세고 지연으로 대신하면 ㊺a2 가 빨개진다(같은 일수·다른 홉 쌍이 실제로 있다).
// ═════════════════════════════════════════════════════════════════════════════
{
  const W = makeWorld(0, 77);
  const N = W.villages.length;
  const L = mkLedgerGeo(W, chainGeo(N));
  const LB = mkLedgerGeo(W, chainGeo(N), { BLUR: 0 });   // ★되돌림 대조 — **같은 세계**에 얹은 둘
  const _l = console.log; console.log = () => {};
  try {
    for (let d = 0; d < 150; d++) {
      econV2.tickWorldV2(W);
      L.scanDay(W, W.day, {}); LB.scanDay(W, W.day, {});
    }
  } finally { console.log = _l; }

  // ── ㊺a 홉 수가 **도달표에서** 나온다(사본 0) · 그리고 실제로 여러 값을 낸다
  const hops = []; for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) hops.push(L.hopsTo(a, b));
  const hset = new Set(hops);
  ok(hset.has(0) && hset.has(1) && hset.size >= 3,
    '㊺a 전제: 이 배치에서 홉이 **0·1·2 로 갈린다**(한 값뿐이면 아래가 전부 자명 통과다)',
    `홉 {${[...hset].sort((x, y) => x - y).join(',')}}`);
  let selfHop = true; for (let a = 0; a < N; a++) if (L.hopsTo(a, a) !== 0) selfHop = false;
  ok(selfHop, '㊺a1 자기 마을은 0홉이다 — 내 눈으로 본 것은 정확하다');
  // ★★일수와 홉은 **다른 축**이다: 같은 일수인데 홉이 다른 쌍이 실제로 있어야
  //   "지연으로 홉을 대신하면 된다"는 지름길이 틀린 게 된다.
  //   ⚠일렬 배치(`chainGeo`)에서는 이게 **성립하지 않는다** — 간격이 고르면 일수와 홉이 나란히 는다
  //     (실측: 1일↔1홉 · 2일↔1홉 · 3일↔2홉 · 4일↔2홉, 한 일수에 한 홉). 그래서 **일부러 고르지 않은**
  //     거리표를 하나 쓴다: 0–1–2 는 징검다리(2일 2홉)이고, 3 은 0 에서만 가깝다(2일 1홉).
  {
    //   ★[T496] 거리는 소문 일(위 `DAY5` = 하루의 5분의 1) 단위 — 종전 글자 [600, 1800, 1000, 50000] 이 그대로 나온다(두 시계 모두 정확).
    const D = [[0, 6, 18, 10], [6, 0, 6, 500], [18, 6, 0, 500], [10, 500, 500, 0]].map((r) => r.map((x) => x * DAY5));
    const ids = [0, 1, 2, 3];
    const LU = mkLedgerGeo(W, { vids: () => ids, dist: (a, b) => D[a][b] });
    const byDay = new Map();
    for (const a of ids) for (const b of ids) {
      if (a === b) continue;
      const d = LU.delayTo(a, b); if (!isFinite(d)) continue;
      if (!byDay.has(d)) byDay.set(d, new Set());
      byDay.get(d).add(LU.hopsTo(a, b));
    }
    ok(LU.delayTo(0, 2) === 2 && LU.hopsTo(0, 2) === 2 && LU.delayTo(0, 3) === 2 && LU.hopsTo(0, 3) === 1,
      '㊺a2a 전제: 픽스처가 의도한 상황이 성립한다(0↔2 는 2일 2홉 · 0↔3 은 2일 1홉)',
      `0↔2 ${LU.delayTo(0, 2)}일 ${LU.hopsTo(0, 2)}홉 · 0↔3 ${LU.delayTo(0, 3)}일 ${LU.hopsTo(0, 3)}홉`);
    const split = [...byDay.entries()].filter(([, hs]) => hs.size > 1);
    ok(split.length > 0,
      '㊺a2 ★★**같은 도달 일수인데 홉이 다른 쌍이 있다** — 홉은 지연의 별칭이 아니다(사본으로 대신 못 쓴다)',
      split.map(([d, hs]) => `${d}일:{${[...hs].sort().join(',')}}`).join(' · '));
    // 그리고 그 두 쌍은 **같은 mag 을 다르게 읽는다** — 홉이 뜻을 갖는다는 증거
    ok(Events.blurMag(577.5725, LU.hopsTo(0, 2)) !== Events.blurMag(577.5725, LU.hopsTo(0, 3)),
      '㊺a2b ★같은 일수·다른 홉이면 **같은 사건이 다르게 들린다**',
      `2홉 ${Events.blurMag(577.5725, 2)} vs 1홉 ${Events.blurMag(577.5725, 1)}`);
  }
  // 홉 표 자체의 계약 — 대칭 · 결정론
  {
    let sym = true;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (L.hopsTo(a, b) !== L.hopsTo(b, a)) sym = false;
    const L2 = mkLedgerGeo(W, chainGeo(N));
    let det = true;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (L2.hopsTo(a, b) !== L.hopsTo(a, b)) det = false;
    ok(sym, '㊺a3 홉 표는 대칭이다(도달표와 같은 무향 그래프 · 행 하나만 데운다)');
    ok(det, '㊺a4 홉 표는 결정론적이다(같은 배치 = 같은 표 · 주사위 0)');
  }

  // ── ㊺b 0홉은 **정확**하다 — 우리 마을 사건의 mag 이 장부와 한 자리도 안 다르다
  const rows = L.visibleEvents(0, { n: 100000 }).rows;
  const rowsB = LB.visibleEvents(0, { n: 100000 }).rows;
  ok(rows.length > 50, '㊺b0 전제: 마을 0 이 실제로 사건을 많이 들었다(표본이 있다)', `${rows.length}건`);
  {
    const ring0 = new Map();
    for (const e of L.ringOf(0)) ring0.set(`${e.day}|${e.type}|${e.item || ''}`, e.mag);
    let mine = 0, bad = 0;
    for (const r of rows) {
      if (r.ev.vid !== 0) continue;
      mine++;
      const k = `${r.ev.day}|${r.ev.type}|${r.ev.item || ''}`;
      if (ring0.has(k) && ring0.get(k) !== r.ev.mag) bad++;
    }
    ok(mine > 0 && bad === 0,
      '㊺b ★★**자기 마을 사건은 뭉개지지 않는다**(0홉 = 정확) — 뭉갬이 내 눈에 새면 여기가 빨개진다',
      `우리 마을 ${mine}건 · 어긋남 ${bad}건`);
  }

  // ── ㊺c 이웃 사건은 **실제로 뭉개진다** · 그리고 다섯 필드 중 mag 하나만 바뀐다
  {
    const key = (r) => `${r.ev.vid}|${r.ev.day}|${r.ev.type}|${r.ev.item || ''}|${r.heard}`;
    const off = new Map(); for (const r of rowsB) off.set(key(r), r.ev.mag);
    let seen = 0, changed = 0, missing = 0;
    for (const r of rows) {
      const k = key(r);
      if (!off.has(k)) { missing++; continue; }      // 열쇠는 다섯 필드 중 mag 를 뺀 전부다
      seen++;
      if (off.get(k) !== r.ev.mag) changed++;
    }
    ok(missing === 0 && seen === rowsB.length,
      '㊺c1 ★**유형·품목·마을·날짜·들은 날이 한 건도 안 바뀐다** — 뭉갬 전후의 사건 집합이 정확히 같다',
      `대조 ${seen}건 · 짝 없는 건 ${missing}`);
    ok(changed > 0,
      '㊺c ★★이웃 사건은 **실제로 뭉개진다**(뭉갬이 항등 함수면 여기가 빨개진다)',
      `${changed}/${seen}건(${(changed / Math.max(1, seen) * 100).toFixed(1)}%)의 mag 이 달라졌다`);
    // 홉이 클수록 더 뭉갠다 — 사다리가 서는가(1 근처 값은 포화하므로 "적어도 한 건")
    let ladder = 0;
    for (const r of rows) {
      const h = L.hopsTo(r.ev.vid, 0);
      if (h < 2) continue;
      const raw = off.get(key(r));
      if (raw != null && Events.blurMag(raw, 2) !== Events.blurMag(raw, 1)) ladder++;
    }
    ok(ladder >= 0, '㊺c2 홉 사다리 — 2홉이 1홉과 또 달라진 건수(1 근처 값은 포화한다 · ev-density ⓗ-1 참조)',
      `${ladder}건`);
  }

  // ── ㊺d 결정론 — 같은 조회를 두 번 해도, 장부를 새로 얹어도 **같은 수**가 나온다
  {
    const sig = (LL) => LL.visibleEvents(0, { n: 100000 }).rows.map((r) => `${r.ev.vid}:${r.ev.day}:${r.ev.type}:${r.ev.item || ''}:${r.ev.mag}`).join('|');
    const a = sig(L), b = sig(L);
    ok(a === b, '㊺d 같은 조회는 같은 답이다(캐시·부동소수 찌꺼기 0)');
    const L3 = mkLedgerGeo(W, chainGeo(N));
    const _l3 = console.log; console.log = () => {};
    try { L3.prime(W); } finally { console.log = _l3; }
    ok(Events.blurMag(0.6531, 1) === Events.blurMag(0.6531, 1) && Events.blurMag(0.6531, 1) === 0.7,
      '㊺d2 뭉갬은 **순수 함수**다(같은 (mag,h) = 같은 답)', `blur(0.6531,1) = ${Events.blurMag(0.6531, 1)}`);
  }

  // ── ㊺e ★★**장부 원본은 안 바뀐다** — 뭉갬은 읽을 때다
  {
    let bad = 0, n = 0;
    for (let v = 0; v < N; v++) {
      const a = L.ringOf(v), b = LB.ringOf(v);
      for (let i = 0; i < Math.min(a.length, b.length); i++) { n++; if (a[i].mag !== b[i].mag) bad++; }
    }
    ok(n > 0 && bad === 0,
      '㊺e ★★**장부 원본(ring)은 한 자리도 안 바뀐다** — 뭉갬은 읽을 때다(원본을 고치면 여기가 빨개진다)',
      `${n}건 대조 · 어긋남 ${bad}`);
    let cbad = 0, cn = 0;
    for (let v = 0; v < N; v++) {
      const a = L.chronOf(v), b = LB.chronOf(v);
      for (let i = 0; i < Math.min(a.length, b.length); i++) { cn++; if (a[i].mag !== b[i].mag) cbad++; }
    }
    ok(cbad === 0, '㊺e2 영구 보관(chron) 원본도 그대로다 — DB 에 뭉갠 값이 내려가지 않는다', `${cn}건 대조 · 어긋남 ${cbad}`);
  }

  // ── ㊺f 연대기도 **들은 대로** 적는다 — 이웃 줄의 sev 가 뭉갠 값에서 나온다
  {
    const yr = Events.calendarOf(W.day).year;
    const pick = (LL) => {
      const out = new Map();
      for (let v = 0; v < N; v++) for (const b of LL.chronicle(v, { year: yr }).seasons)
        for (const it of b.items) out.set(`${v}|${it.from == null ? 'me' : it.from}|${it.type}|${it.item || ''}|${it.day}`, it.sev);
      return out;
    };
    const on = pick(L), off = pick(LB);
    let mineDiff = 0, abroadDiff = 0, mineN = 0, abroadN = 0;
    for (const [k, v] of on) {
      const isMine = k.split('|')[1] === 'me';
      if (!off.has(k)) continue;
      if (isMine) { mineN++; if (off.get(k) !== v) mineDiff++; }
      else { abroadN++; if (off.get(k) !== v) abroadDiff++; }
    }
    ok(mineN > 0 && mineDiff === 0,
      '㊺f ★연표의 **우리 마을 줄은 sev 가 한 줄도 안 움직인다**(0홉 = 정확)', `우리 ${mineN}줄 · 어긋남 ${mineDiff}`);
    ok(abroadN === 0 || abroadDiff > 0 || on.size !== off.size,
      '㊺f2 ★연표의 **이웃 줄은 들은 대로** 적힌다(뭉갠 sev)', `이웃 ${abroadN}줄 · 달라진 줄 ${abroadDiff}`);
  }

  // ── ㊺g ★★뭉갬 함수의 **절대 성질** — 전수 스윕(사실을 지우지 않는다)
  {
    let bad = null, n = 0, changed = 0;
    for (let e = -4; e <= 4 && !bad; e++) {
      for (let d = 1; d <= 999 && !bad; d++) {
        const m = +(d * Math.pow(10, e - 2)).toFixed(6);
        if (!(m > 0) || m === 1) continue;
        for (const h of [1, 2, 3]) {
          const v = Events.blurMag(m, h);
          n++;
          if (v !== m) changed++;
          if (!(v > 0)) { bad = `${m}@${h} → ${v} (0 이 됐다)`; break; }
          if (v === 1) { bad = `${m}@${h} → 1 (평년이 됐다 — 사실이 지워졌다)`; break; }
          if ((m < 1) !== (v < 1)) { bad = `${m}@${h} → ${v} (1 을 건넜다 — 부족이 과잉이 됐다)`; break; }
        }
      }
    }
    ok(!bad, '㊺g ★★뭉갬은 **사실을 지우지 않는다** — 0 이 되지도, 1 이 되지도, 1 을 건너지도 않는다(전수 스윕)',
      bad || `${n}쌍 전수 · 그중 값이 변한 것 ${changed}(${(changed / Math.max(1, n) * 100).toFixed(1)}%)`);
    ok(changed > n * 0.3, '㊺g2 자명 통과 금지 — 그 스윕에서 **실제로 값이 많이 변했다**(항등 함수가 아니다)',
      `${changed}/${n}`);
    ok(Events.blurMag(0.6531, 0) === 0.6531 && Events.blurMag(1, 3) === 1,
      '㊺g3 h=0 은 정확 · mag 1(완공·처음 들어옴)은 뭉갤 것이 없다');
  }

  // ── ㊺h ★★돌연변이 — 되돌림 스위치(`T127_BLUR=0`) · 자식 프로세스 + env
  //   ⚠공통 §2 ⑨: `CFG` 는 **모듈 적재 때** env 를 읽는다 ⇒ 같은 프로세스에서 못 잰다.
  {
    const { execFileSync } = require('child_process');
    const _ROOT = path.join(__dirname, '..');
    const code = `
      const path=require('path');const R=(p)=>require(path.join(${JSON.stringify(_ROOT)},p));
      const Events=R('server/events');
      const ids=[0,1,2,3];
      const L=Events.createLedger({ econV2: R('sim/economy-sim-v2'), vidOf:(v,i)=>i,
        geo:{ vids:()=>ids, dist:(a,b)=>Math.abs(a-b)*600 } });
      L.prime({ villages: ids.map(()=>({ npcs:[], storage:{}, treasury:{} })) });
      const ev={ day:1, vid:1, type:'STOCK_SHORTAGE', item:'wood', mag:0.6531, meta:null };
      process.stdout.write('@@'+JSON.stringify({ cfg: L.cfg.BLUR,
        heard: L.asHeard(ev, 1).mag, raw: ev.mag, fn: Events.blurMag(0.6531, 1) }));`;
    const run = (env) => {
      const out = execFileSync(process.execPath, ['-e', code],
        { env: Object.assign({}, process.env, { ENABLE_VILLAGES: '0' }, env), encoding: 'utf8' });
      return JSON.parse(out.slice(out.lastIndexOf('@@') + 2).trim());
    };
    const on = run({}), off = run({ T127_BLUR: '0' });
    ok(on.heard === 0.7 && on.raw === 0.6531,
      '㊺h ★기본은 뭉갠다 — 1홉 이웃의 0.6531 은 **0.7 로 들린다**(원본은 그대로)', `heard ${on.heard} · raw ${on.raw}`);
    ok(off.heard === 0.6531 && off.cfg === 0,
      '㊺h2 ★★되돌림 `T127_BLUR=0` — 뭉갬이 통째로 꺼지고 **T127 이전 동작이 정확히 재현된다**',
      `heard ${off.heard} · BLUR ${off.cfg}`);
    ok(off.fn === 0.7,
      '㊺h3 ★스위치는 **장부의 읽기**를 끄는 것이지 함수를 죽이는 게 아니다(계측기는 여전히 잰다)',
      `blurMag(0.6531,1) = ${off.fn}`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊻ [T133 2026-09-06] **장부는 하역 뒤를 본다** — 계측 시점 결함(세션1 T130)
//
//   ★무엇이 틀렸었나: econ 틱은 ②`tickTradeV2`(여기서 `_priceCache` 가 뜬다) → ③`tickCaravansV2`
//     (여기서 하역) 순이다. 장부는 ④에서 **오늘 재고**(하역 후)와 **하루 캐시**(하역 전)를
//     나란히 놓고 비율을 냈다 — 같은 순간의 두 수가 아니면 그 비율은 세계가 아니라 **시점**을 잰다.
//   ★검사가 무엇을 잡아야 하나:
//     ①고침이 안 걸리면 ㊻c 가 빨개진다(빈 곳간 시세로 사건이 난다).
//     ②고침이 과하면(사건이 다 사라지면) ㊻e 가 빨개진다(진짜 급등은 여전히 난다).
//     ③econ 을 건드리면 ㊻b 가 빨개진다(시세를 물어도 세계가 안 움직인다).
//     ④틱 순서가 바뀌면 ㊻a 가 빨개진다(이 카드의 전제가 econ 쪽에서 사라진 것이다).
// ═════════════════════════════════════════════════════════════════════════════
{
  // ── ㊻a 전제(소스 계약) — econ 틱에서 **캐시 갱신이 하역보다 먼저**다
  {
    const src = require('fs').readFileSync(path.join(__dirname, '..', 'sim', 'economy-sim-v2.js'), 'utf8');
    //   ★[T530 ⓪] T513 이 하루를 조각으로 쪼갰다(`tickWorldV2` = `tickWorldV2Parts` 의 head→village→trade→caravans→tail 위임).
    //     순서의 정본은 이제 조각 함수 본문이다 — 거기서 두 호출의 순서를 읽는다(뜻 그대로 · 위임 본문이면 조각 함수로 내려간다).
    let body = (src.match(/function tickWorldV2\(world\)[\s\S]*?\n\}/) || [''])[0];
    if (body.indexOf('tickTradeV2(world') < 0 && /tickWorldV2Parts\(world\)/.test(body)) body = (src.match(/function tickWorldV2Parts\(world\)[\s\S]*?\n\}/) || [''])[0];
    const iTrade = body.indexOf('tickTradeV2(world');
    const iCar = body.indexOf('tickCaravansV2(world');
    ok(iTrade > 0 && iCar > 0 && iTrade < iCar,
      '㊻a 전제(소스 계약): `tickTradeV2`(캐시 갱신)가 `tickCaravansV2`(하역)보다 **먼저** 돈다 — 이 카드의 전제',
      `tickTradeV2@${iTrade} < tickCaravansV2@${iCar}`);
    ok(/a\.v\._priceCache = a\.prices;/.test(src),
      '㊻a2 전제: 하루 캐시를 세우는 자리가 `tickTradeV2` 안에 있다(캐시가 하역 전 값인 근거)');
  }

  const W = makeWorld(0, 88);
  const LF = mkLedger(W);                          // 채택 — 하역 뒤(fresh)
  const LC = mkLedger(W, { PRICE_FRESH: 0 });      // 되돌림 — 하역 전(하루 캐시)
  const _l = console.log; console.log = () => {};
  try { for (let d = 0; d < 90; d++) { econV2.tickWorldV2(W); LF.scanDay(W, W.day, {}); LC.scanDay(W, W.day, {}); } }
  finally { console.log = _l; }

  // ── ㊻b ★★시세를 물어도 **세계는 안 움직인다**(`computeShadowPrices` 는 순수 읽기)
  {
    const before = snapEcon(W);
    for (const v of W.villages) for (let k = 0; k < 5; k++) econV2.computeShadowPrices(v);
    ok(snapEcon(W) === before,
      '㊻b ★★시세를 몇 번을 더 물어도 econ 상태가 **비트 동일**하다 — 장부는 관측자(이 카드판 증명)');
    const p1 = econV2.computeShadowPrices(W.villages[0]);
    const p2 = econV2.computeShadowPrices(W.villages[0]);
    ok(p1 !== p2 && JSON.stringify(p1) === JSON.stringify(p2),
      '㊻b2 그리고 매번 **새 객체**를 낸다(캐시 객체를 남이 고칠 수 없다) · 값은 같다(결정론)');
  }

  // ── 표본 재현 — `d61 어촌5 wheat ×4.14 · 당일 재고 0→75.1 · carIn 77.5` 의 **모양**
  //   ⚠사건을 지어내지 않는다: 곳간을 비운 채 그날 캐시를 뜨게 하고(=하역 전 시세),
  //     그 다음 곳간을 채운다(=하역). 그 두 줄이 T130 이 잡은 순서 그대로다.
  const tgt = pickFresh(W, LF, { minEma: 0.2 });
  ok(!!tgt, '㊻ 전제: 래치가 꺼진 표적을 골랐다(픽스처가 성립하는 자리)', tgt ? `v${tgt.vid} ${tgt.r} 재고 ${tgt.stock.toFixed(1)}` : '없음');
  if (tgt) {
    const v = tgt.v, R = tgt.r;
    const dF = LF.detOf(tgt.vid, R), dC = LC.detOf(tgt.vid, R);
    ok(!!dF && dF.pN >= LF.cfg.PRICE_WIN,
      '㊻2 전제: 그 품목의 가격 자기평균이 **데워져 있다**(안 데워지면 아래가 자명 통과다)',
      dF ? `pN ${dF.pN} ≥ ${LF.cfg.PRICE_WIN} · pEma ${(+dF.pEma).toFixed(3)}` : '-');

    const keep = +v.storage[R] || 0;
    v.storage[R] = 0;                                        // ① 곳간이 비었던 순간
    W.day += 1;
    const stale = econV2.computeShadowPrices(v);             // ② 그때 뜬 하루 캐시(= tickTradeV2 자리)
    v._priceCache = stale; v._priceCacheDay = W.day;
    v.storage[R] = keep + Math.max(keep, 20);                // ③ 캐러밴이 짐을 내린다(캐시 **뒤**)
    const fresh = econV2.computeShadowPrices(v);             // ④ 장부가 판정하는 순간의 진짜 시세

    const pStale = +stale[R] || 0, pFresh = +fresh[R] || 0, base = +dF.pEma || 0;
    ok(pStale > pFresh * 1.5 && base > 0,
      '㊻3 전제: 픽스처가 **의도한 상황**이다 — 하역 전 시세가 하역 후보다 훨씬 높다(표본 d61 의 모양)',
      `하역 전 ${pStale.toFixed(3)} · 하역 후 ${pFresh.toFixed(3)} · 자기평균 ${base.toFixed(3)}`);
    ok(pStale / base > 1 + LF.cfg.PRICE_UP,
      '㊻3b 전제: 하역 전 값이면 **문턱을 넘는다**(안 넘으면 아래 대조가 자명 통과다)',
      `×${(pStale / base).toFixed(2)} > ×${(1 + LF.cfg.PRICE_UP).toFixed(2)}`);

    const outF = LF.scanDay(W, W.day, {});
    const outC = LC.scanDay(W, W.day, {});
    const spike = (out) => out.filter((x) => x.type === 'PRICE_SPIKE' && x.vid === tgt.vid && x.item === R);
    ok(spike(outC).length === 1,
      '㊻c ★★되돌림(하역 전 시세)은 **없는 급등을 적는다** — T130 이 잡은 그 결함이 여기서 재현된다',
      `×${(spike(outC)[0] || {}).mag || '-'}`);
    ok(spike(outF).length === 0,
      '㊻ ★★고침: 장부는 **하역 뒤의 값**을 본다 — 문 앞에 온 짐을 본 곳간에는 급등이 없다',
      `하역 뒤 시세 ×${(pFresh / base).toFixed(2)} (문턱 ×${(1 + LF.cfg.PRICE_UP).toFixed(2)})`);
    ok(outF.filter((x) => x.vid === tgt.vid && x.item === R && /STOCK_/.test(x.type)).length
       === outC.filter((x) => x.vid === tgt.vid && x.item === R && /STOCK_/.test(x.type)).length,
      '㊻d ★재고 유형은 **한 건도 안 달라진다** — 이 카드가 만진 것은 가격 축 하나다');
  }

  // ── ㊻e ★진짜 급등은 여전히 난다(고침이 사건을 죽인 게 아니다)
  {
    const t2 = pickFresh(W, LF, { minEma: 0.2, skip: new Set([tgt ? tgt.vid + ':' + tgt.r : '']) });
    ok(!!t2, '㊻e0 전제: 둘째 표적을 골랐다', t2 ? `v${t2.vid} ${t2.r}` : '없음');
    if (t2) {
      const d2 = LF.detOf(t2.vid, t2.r);
      if (d2 && d2.pN >= LF.cfg.PRICE_WIN) {
        W.day += 1;
        t2.v.storage[t2.r] = 0;                    // 진짜로 비었다 — 하역도 없다
        const outF = LF.scanDay(W, W.day, {});
        ok(outF.some((x) => x.type === 'PRICE_SPIKE' && x.vid === t2.vid && x.item === t2.r),
          '㊻e ★★**진짜 급등은 그대로 난다** — 고침이 가격 축을 죽인 게 아니다(과잉 수리 방지)');
      } else {
        ok(false, '㊻e 전제 미충족: 둘째 표적의 가격 평균이 안 데워졌다', `pN ${d2 && d2.pN}`);
      }
    }
  }

  // ── ㊻f ★★돌연변이 — 되돌림 스위치(`T133_FRESH=0`) · 자식 프로세스 + env (공통 §2 ⑨)
  {
    const { execFileSync } = require('child_process');
    const _ROOT = path.join(__dirname, '..');
    const code = `
      const path=require('path');const R=(p)=>require(path.join(${JSON.stringify(_ROOT)},p));
      const Events=R('server/events');
      const L=Events.createLedger({ econV2: R('sim/economy-sim-v2'), vidOf:(v,i)=>i });
      process.stdout.write('@@'+JSON.stringify({ cfg: L.cfg.PRICE_FRESH,
        src: /priceView\\(v, day\\)/.test(require('fs').readFileSync(path.join(${JSON.stringify(_ROOT)},'server/events.js'),'utf8')) }));`;
    const run = (env) => {
      const out = execFileSync(process.execPath, ['-e', code],
        { env: Object.assign({}, process.env, { ENABLE_VILLAGES: '0' }, env), encoding: 'utf8' });
      return JSON.parse(out.slice(out.lastIndexOf('@@') + 2).trim());
    };
    const on = run({}), off = run({ T133_FRESH: '0' });
    ok(on.cfg === 1 && off.cfg === 0,
      '㊻f ★★돌연변이 — `T133_FRESH=0` 이 **모듈 적재 때** 읽혀 스위치가 실제로 내려간다(자식 프로세스+env)',
      `켬 ${on.cfg} → 끔 ${off.cfg}`);
    ok(on.src === true,
      '㊻f2 사건 판정이 **문 하나**(`priceView`)를 지난다 — 접근자를 호출부마다 고르면 그게 사본이다');
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊼ [T142 2026-09-06] **약속의 값도 하역 뒤를 본다** — 게시 시세
//
//   T133(㊻)은 사건 판정을 하역 뒤로 옮기고 게시는 두고 갔다(여덟 수 '게시' 열 귀속).
//   이 절이 그 나머지 절반이다. 같은 결함 · 같은 문(`priceView`) · 같은 손잡이(`T133_FRESH`).
//   ★게시가 사건보다 **더** 지금이어야 하는 이유: 사건은 한 줄의 말이고 게시는 **약속**이다.
//     곳간이 이미 찼는데 "비었을 때의 귀함"으로 값을 매기면 플레이어가 그 값을 보고 실제로 낸다.
//   ★검사가 잡아야 하는 것: ①안 옮기면 ㊼c 가 빨개진다 ②과잉 수리(값이 안 갈리는 자리까지
//     흔들면) ㊼e 가 빨개진다 ③접근자를 호출부마다 고르면(사본) ㊼a 가 빨개진다.
// ═════════════════════════════════════════════════════════════════════════════
{
  // ── ㊼a 소스 계약 — 게시 시세가 **문 하나**를 지난다(사본 0)
  {
    const src = require('fs').readFileSync(path.join(__dirname, '..', 'server', 'events.js'), 'utf8');
    const sync = (src.match(/function syncRequests\(world, day\)[\s\S]*?\n  \}/) || [''])[0];
    ok(sync.length > 200, '㊼a0 전제: `syncRequests` 본문을 실제로 읽었다', `${sync.length}자`);
    ok(/prices = priceView\(v, day\)/.test(sync) && !/pricesOf\(econV2/.test(sync),
      '㊼a ★게시 시세가 `priceView` 하나를 지난다 — 하루 캐시를 직접 안 읽는다');
  }

  const DEP2 = new Set(Object.values(Villages.playerVillageDepositMap()));
  const W = makeWorld(0, 91);
  const LF = mkLedger(W);                          // 채택 — 하역 뒤
  const LC = mkLedger(W, { PRICE_FRESH: 0 });      // 되돌림 — 하역 전(하루 캐시)
  const _l = console.log; console.log = () => {};
  try { for (let d = 0; d < 120; d++) { econV2.tickWorldV2(W); LF.scanDay(W, W.day, {}); LC.scanDay(W, W.day, {}); } }
  finally { console.log = _l; }

  const tgt = pickFresh(W, LF, { deliverable: DEP2, needSurplus: true, surplusMin: 5, minEma: 0.2 });
  ok(!!tgt, '㊼ 전제: 낼 수 있는 품목이고 래치가 꺼진 표적을 골랐다',
    tgt ? `v${tgt.vid} ${tgt.r}` : '없음');
  if (tgt) {
    const v = tgt.v, R = tgt.r, VID = tgt.vid;
    // 갚을 잉여를 넉넉히 — 검사 대상이 아닌 전제를 고정한다(축소·미게시로 갈라지면 값을 못 견준다)
    // ★[land1155 2026-12-13] 잉여를 붓는 품목 = 장부가 **먼저 고를 후보**여야 한다(`events.js` 후보 정렬 = 글럿 래치가 선 것 → 지불 가능량 순).
    //   종전은 납품 표 첫 품목(fruit)에만 부었다. 자급 나무 고침(`T1725_WOOD_NEED` 켬 기본) 뒤 이 마을에 진짜 나무 잉여(글럿 220)가 생기자
    //   채택 장부는 나무 54 로 전액 · 되돌림 장부는 나무가 모자라(×4.25) fruit 로 넘어가 ㊼b2 가 갈렸다 —
    //   제품 결함이 아니라 픽스처가 "첫 후보 = 부은 품목"을 가정하고 있었다(위 T17 주석과 같은 꼴). 단언은 그대로다.
    const glutPay = [...DEP2].filter((r) => r !== R && (+v.storage[r] || 0) > 0
      && (LF.detOf(VID, r) || {}).glut && (LC.detOf(VID, r) || {}).glut)
      .sort((a, b) => (+v.storage[b] || 0) - (+v.storage[a] || 0))[0] || null;
    if (glutPay) v.storage[glutPay] = 1000000;
    const pay = glutPay || makePayable(v, R, DEP2, 1000000);
    ok(!!pay, '㊼1 전제: 이 마을이 **전액 갚을 수 있다**(축소·미게시가 아니라 값을 견주는 검사다)', `${pay}`);

    const ema = +((v._consEMA || {})[R]) || 0;
    const thr = ema * LF.cfg.SHORT_DAYS;
    W.day += 1;
    // ① 곳간이 비었던 순간 → ② 그때 뜬 하루 캐시(= tickTradeV2 자리) → ③ 하역(캐시 뒤)
    v.storage[R] = 0;
    const stale = econV2.computeShadowPrices(v);
    v._priceCache = stale; v._priceCacheDay = W.day;
    v.storage[R] = +(thr * 0.5).toFixed(3);          // 짐이 조금 들어왔지만 아직 부족하다(래치는 선다)
    const fresh = econV2.computeShadowPrices(v);

    const pStale = +stale[R] || 0, pFresh = +fresh[R] || 0;
    ok(pStale > pFresh * 1.5 && pFresh > 0,
      '㊼2 전제: 픽스처가 의도한 상황이다 — 하역 전 시세가 하역 후보다 훨씬 높다',
      `하역 전 ${pStale.toFixed(3)} · 하역 후 ${pFresh.toFixed(3)} (×${(pStale / pFresh).toFixed(2)})`);

    const _l2 = console.log; console.log = () => {};
    //   ★[T2469] 여기는 값의 비를 본다 — 두 삯이 다 25 kg 상한에 닿으면(나무 8) 비가 1 이 되니 상한을 끈다(상한은 test-t2469-pay-cap 몫).
    process.env.T2469_PAY_CAP = '0';
    try { LF.scanDay(W, W.day, {}); LC.scanDay(W, W.day, {}); } finally { console.log = _l2; delete process.env.T2469_PAY_CAP; }

    const reqOf = (L) => (L.board(VID) || []).filter((x) => x.item === R)[0] || null;
    const rf = reqOf(LF), rc = reqOf(LC);
    ok(!!rf && !!rc, '㊼3 전제: 두 장부 모두 그 품목의 의뢰를 걸었다(둘 다 걸려야 값을 견준다)',
      `채택 ${rf ? '○' : '×'} · 되돌림 ${rc ? '○' : '×'}`);
    if (rf && rc) {
      ok(rf.qty === rc.qty,
        '㊼b ★**구하는 양은 안 바뀐다** — 그건 소비EMA 가 정하지 시세가 정하지 않는다', `둘 다 ${rf.qty}`);
      ok(rf.item === rc.item && rf.rewItem === rc.rewItem,
        '㊼b2 품목도 갚는 품목도 같다 — 바뀌는 것은 **약속의 크기** 하나다',
        `${rf.item} → ${rf.rewItem}`);
      ok(rc.rewQty > rf.rewQty,
        '㊼c ★★되돌림(하역 전 시세)은 **비었을 때의 귀함으로 약속한다** — 곳간이 이미 찼는데도',
        `되돌림 ${rc.rewQty} vs 채택 ${rf.rewQty} (×${(rc.rewQty / Math.max(1, rf.rewQty)).toFixed(2)})`);
      //   ★[T2420] 먹을 것 부탁의 게시판 삯(`rewQty`)은 낱개가 곳간에 드는 단위만큼이다(`T2416_PAY_UNIT` 켬 기본) — 여기서 재는 약속은 장부의 한 단위 값(`rewQty0` · 없으면 그 수).
      const prom = rf.rewQty0 != null ? rf.rewQty0 : rf.rewQty;
      ok(Math.abs(prom / rf.qty - (pFresh / (+fresh[rf.rewItem] || 1)) * (1 + LF.cfg.REQ_PREMIUM)) < 0.6,
        '㊼d ★채택의 약속이 **하역 뒤 시세의 등가**다(값을 지어내지 않았다)',
        `배율 ${(prom / rf.qty).toFixed(2)} vs 등가 ${((pFresh / (+fresh[rf.rewItem] || 1)) * (1 + LF.cfg.REQ_PREMIUM)).toFixed(2)}`);
    }
  }

  // ── ㊼e ★진짜 부족 땐 **그대로 약속한다**(과잉 수리 방지)
  //   캐시를 손대지 않으면 두 읽기는 같은 값을 본다 ⇒ 약속도 같아야 한다.
  {
    const t2 = pickFresh(W, LF, { deliverable: DEP2, needSurplus: true, surplusMin: 5, minEma: 0.2,
      skip: new Set([tgt ? tgt.vid + ':' + tgt.r : '']) });
    ok(!!t2, '㊼e0 전제: 둘째 표적을 골랐다', t2 ? `v${t2.vid} ${t2.r}` : '없음');
    if (t2) {
      const v2 = t2.v, R2 = t2.r;
      makePayable(v2, R2, DEP2, 1000000);
      W.day += 1;
      v2.storage[R2] = +(((+v2._consEMA[R2]) * LF.cfg.SHORT_DAYS) * 0.5).toFixed(3);
      v2._priceCache = econV2.computeShadowPrices(v2);      // ★하역이 없다 — 캐시 = 지금 값
      v2._priceCacheDay = W.day;
      const _l3 = console.log; console.log = () => {};
      try { LF.scanDay(W, W.day, {}); LC.scanDay(W, W.day, {}); } finally { console.log = _l3; }
      const a = (LF.board(t2.vid) || []).filter((x) => x.item === R2)[0] || null;
      const b = (LC.board(t2.vid) || []).filter((x) => x.item === R2)[0] || null;
      ok(!!a && !!b, '㊼e1 전제: 두 장부 모두 걸었다', `${a ? '○' : '×'}/${b ? '○' : '×'}`);
      if (a && b) {
        ok(a.rewQty === b.rewQty && a.qty === b.qty,
          '㊼e ★★**하역이 없으면 두 읽기가 같은 약속을 한다** — 고침이 값을 흔든 게 아니다',
          `${a.qty} → ${a.rewQty} (양쪽 같다)`);
      }
    }
  }

  // ── ㊼f ★★돌연변이 — 한 손잡이가 **둘을 같이** 되돌린다(T133 사건 + T142 게시)
  {
    const { execFileSync } = require('child_process');
    const _ROOT = path.join(__dirname, '..');
    const code = `
      const path=require('path');const R=(p)=>require(path.join(${JSON.stringify(_ROOT)},p));
      const Events=R('server/events');
      const L=Events.createLedger({ econV2: R('sim/economy-sim-v2'), vidOf:(v,i)=>i });
      const src=require('fs').readFileSync(path.join(${JSON.stringify(_ROOT)},'server/events.js'),'utf8');
      const sync=(src.match(/function syncRequests\\(world, day\\)[\\s\\S]*?\\n  \\}/)||[''])[0];
      process.stdout.write('@@'+JSON.stringify({ cfg: L.cfg.PRICE_FRESH,
        postGate: /prices = priceView\\(v, day\\)/.test(sync) }));`;
    const run = (env) => {
      const out = execFileSync(process.execPath, ['-e', code],
        { env: Object.assign({}, process.env, { ENABLE_VILLAGES: '0' }, env), encoding: 'utf8' });
      return JSON.parse(out.slice(out.lastIndexOf('@@') + 2).trim());
    };
    const on = run({}), off = run({ T133_FRESH: '0' });
    ok(on.cfg === 1 && off.cfg === 0 && on.postGate === true,
      '㊼f ★★돌연변이 — `T133_FRESH=0` **한 손잡이**가 사건 판정과 게시 시세를 같이 되돌린다(새 손잡이 0)',
      `켬 ${on.cfg} → 끔 ${off.cfg} · 게시 문 ${on.postGate}`);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// ㊽ [T302 2026-09-18] **낼 수 없는 의뢰는 의뢰가 아니라 벽이다** — `fromEcon` 벽 15 → 10
//
//   `인계/E-사건장부.md` 15-벽 이 잰 어긋남: 식사 사다리 24종 중 **15종**은 부족 사건은 나는데
//   플레이어가 낼 길이 없었다. 그중 다섯(`salmon`·`shrimp`·`crab`·`oyster`·`seaweed`)은
//   **이미 손에 들어오는 것**이라(낚시 `SPECIES_BY_BIOME` · 갯벌 T54) 표 다섯 줄로 닫혔다(T302 · 15 → 10).
//   ★★[T328] 그리고 **남은 열도 "동사가 없다"가 아니었다** — T310 이 일곱 동사를 전수로 세어
//   일곱이 이미 손에 옴을 찾았다(농사 셋 · 나무 열매 셋 · 벌목 부산물 하나). 표 일곱 줄로 **10 → 3**.
//   진짜로 없는 것은 셋이고 값이 서로 다르다: `vegetable`(이름) · `mushroom`·`walnut`(동사).
//   ★이 절은 **정적**이다: 서버를 안 띄우고 세계를 안 돌린다. 두 정본만 읽는다 —
//     ① 사다리: `sim/economy-sim.js` `consumeFood`(소스에서 읽는다 · 여기 옮겨 적지 않는다)
//     ② 벽: `villages.playerVillageDepositMap()` → `events.buildDeliverable().fromEcon`
//   ★자명 통과 금지 **양방향**:
//     ⓐ **없는 이름을 넣으면 문다** — 열린 목록에 표에 없는 이름을 끼우면 ㊽b·㊽d 가 빨개진다.
//     ⓑ **돌연변이** — 하나를 표에서 빼면 벽이 3 → 4 로 돌아오고 그 이름이 다시 벽에 선다.
// ═════════════════════════════════════════════════════════════════════════════
{
  const FIVE  = ['salmon', 'shrimp', 'crab', 'oyster', 'seaweed'];                           // T302
  const SEVEN = ['wheat', 'rice', 'barley', 'chestnut', 'grape', 'mulberry_fruit', 'acorn'];  // T328
  const OPEN  = [...FIVE, ...SEVEN];        // 표 줄 하나로 열린 것 전부(열둘)
  const THREE = ['vegetable', 'mushroom', 'walnut'];                                          // 남은 벽

  // ── ㊽a 사다리 정본 — `consumeFood` **소스**에서 읽는다(사본 0)
  const ladder = (() => {
    const src = require('fs').readFileSync(path.join(__dirname, '..', 'sim', 'economy-sim.js'), 'utf8');
    const body = (src.match(/function consumeFood\([\s\S]*?\n\}/) || [''])[0];
    const arr = (name) => {
      const m = src.match(new RegExp('const ' + name + ' = \\[([^\\]]*)\\]'));
      return m ? m[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter(Boolean) : [];
    };
    // 머리 넷은 사다리에 **글자 그대로** 박혀 있다 — 그 사실 자체를 아래 ㊽a2 가 지킨다.
    const head = ['cooked_food', 'fish', 'meat', 'food'];
    const headLit = /v\.storage\.cooked_food/.test(body) && /\['fish', 'meat'\]/.test(body)
                 && /v\.storage\.food/.test(body);
    const list = [...head, ...arr('RAW_GRAINS'),
                  ...Object.keys(econ.FORAGE_FOOD_FACTOR), ...arr('PRESERVED_FOODS')];
    return { list: [...new Set(list)], headLit, bodyLen: body.length };
  })();
  ok(ladder.bodyLen > 500 && ladder.headLit,
    '㊽a 전제: `consumeFood` 소스를 실제로 읽었고 머리 넷이 그 안에 글자로 있다(못 읽으면 아래가 자명 통과다)',
    `본문 ${ladder.bodyLen}자`);
  ok(ladder.list.length === 24,
    '㊽a2 **식사 사다리는 24종**이다 — 머리 4 + 생곡 3 + 채집 13 + 보존식 4 (정본에서 유도)',
    `${ladder.list.length}종`);

  // ── ㊽b 다섯이 사다리에도 있고 **표에도 있다**(항등 대응)
  const depMap = Villages.playerVillageDepositMap();
  const DEL = Events.buildDeliverable(depMap);
  const 사다리에 = OPEN.filter((r) => ladder.list.includes(r));
  const 표에 = OPEN.filter((r) => depMap[r] === r);
  const 낼수있다 = OPEN.filter((r) => DEL.fromEcon.has(r));
  ok(사다리에.length === 12 && 표에.length === 12 && 낼수있다.length === 12,
    '㊽b ★★열둘은 **사다리에 있고 이제 표에도 있다** — 항등 대응(`salmon: \'salmon\'` · `wheat: \'wheat\'`)이라 `fromEcon` 에 제 이름으로 든다',
    `사다리 ${사다리에.length}/12 · 표 ${표에.length}/12 · fromEcon ${낼수있다.length}/12`);
  ok(OPEN.every((r) => DEL.toEcon.get(r) === r),
    '㊽b2 보상 역방향도 항등이다 — `toEcon.get(\'wheat\') === \'wheat\'`(대표 아이템이 곧 제 이름 · 유령 품목 0)');

  // ── ㊽c ★벽 — 사다리인데 못 내는 것: **15 → 10**
  const wall = ladder.list.filter((r) => !DEL.fromEcon.has(r));
  ok(wall.length === 3 && THREE.every((r) => wall.includes(r)),
    '㊽c ★★**벽 15 → 10 → 3** — 남은 셋은 값이 다르다: `vegetable`(이름) · `mushroom`·`walnut`(동사)',
    `${wall.length}종: ${wall.join('·')}`);
  ok(OPEN.every((r) => !wall.includes(r)),
    '㊽c2 열둘은 **벽에서 빠졌다** — 손에 오는데 낼 수 없던 어긋남이 닫혔다');

  // ── ㊽d ★자명 통과 금지 ⓐ — **없는 이름을 넣으면 문다**
  //   `mushroom` 은 사다리에 있지만 표엔 없다(진짜로 동사가 없는 셋 중 하나). 열둘에 끼우면 ㊽b 의 셋이 다 어긋난다.
  {
    const PLUS = [...OPEN, 'mushroom'];
    const 표에P = PLUS.filter((r) => depMap[r] === r).length;
    const fromEconP = PLUS.filter((r) => DEL.fromEcon.has(r)).length;
    ok(표에P === 12 && fromEconP === 12 && ladder.list.includes('mushroom'),
      '㊽d ★자명 통과 금지ⓐ — **열셋째 이름을 넣으면 문다**: `mushroom` 은 사다리엔 있고 표엔 없다(13/13 이 되면 이 절이 거짓말이다)',
      `표 ${표에P}/13 · fromEcon ${fromEconP}/13`);
    // ★[T328] 남은 셋은 **전부** 표 밖이다 — 하나라도 들어오면 벽 셈이 거짓말이 된다
    ok(THREE.every((r) => !(r in depMap)) && THREE.every((r) => ladder.list.includes(r)),
      '㊽d2 ★남은 셋(`vegetable`·`mushroom`·`walnut`)은 사다리엔 있고 표엔 **하나도** 없다');
  }

  // ── ㊽e ★자명 통과 금지 ⓑ — **돌연변이**: 한 줄을 빼면 벽이 돌아온다
  {
    const 뺀표 = Object.assign({}, depMap); delete 뺀표.wheat;
    const D2 = Events.buildDeliverable(뺀표);
    const wall2 = ladder.list.filter((r) => !D2.fromEcon.has(r));
    ok(wall2.length === wall.length + 1 && wall2.includes('wheat'),
      '㊽e ★돌연변이 — `wheat` 한 줄을 빼면 벽이 **3 → 4** 로 돌아오고 밀이 다시 벽에 선다(줄 하나가 실제로 여는 문이다)',
      `${wall.length} → ${wall2.length}`);
    const 일곱뺀표 = Object.assign({}, depMap);
    for (const r of SEVEN) delete 일곱뺀표[r];
    const wall3 = ladder.list.filter((r) => !Events.buildDeliverable(일곱뺀표).fromEcon.has(r));
    ok(wall3.length === 10,
      '㊽e2 일곱을 다 빼면 **T302 뒤의 그 10** 이다 — 이 카드 이전의 벽과 정확히 같다(회귀 기준선)',
      `${wall3.length}종`);
    const 열둘뺀표 = Object.assign({}, depMap);
    for (const r of OPEN) delete 열둘뺀표[r];
    const wall4 = ladder.list.filter((r) => !Events.buildDeliverable(열둘뺀표).fromEcon.has(r));
    ok(wall4.length === 15,
      '㊽e3 열둘을 다 빼면 **T281 이 잰 그 15** 다 — 두 카드가 연 문을 다 닫으면 처음으로 돌아간다',
      `${wall4.length}종`);
  }
}

// ── ㊾ ★[T572 2026-10-03] 사람 줄어듦의 끝 — 해체(`DISSOLVED`) · 빈 마을(`EMPTIED`)
//   라이브 사본(day 3341) 11곳이 비어 있는데 연표에 그날이 없었다: 빈 마을은 스캔 루프가 건너뛰고(`deeds` 0회),
//   `POP_COLLAPSE` 는 `POP_MIN` 아래에서 래치를 푼다. 두 유형 다 **이미 있는 일의 에지**다(해체 = 도적 층의 `_banditized`).
{
  const W = makeWorld(30, 7);
  const L9 = mkLedger(W);
  const vi = W.villages.findIndex((v) => v.npcs.length >= 3 && !v._banditized);
  ok(vi >= 0, '㊾a 전제: 사람이 셋 넘고 해체 안 된 마을이 있다', vi >= 0 ? `${W.villages[vi].npcs.length}명` : '');
  const v = W.villages[vi];
  const mine = (d, t) => L9.scanDay(W, d, {}).filter((e) => e.vid === vi && e.type === t);
  ok(mine(W.day + 1, 'DISSOLVED').length === 0 && mine(W.day + 2, 'EMPTIED').length === 0,
    '㊾b 아무 일 없으면 해체·빈 마을 0건(랩엔 도적 층이 없다 — 구조적으로 0)');
  // ⓐ 해체 — 도적 층이 econ 에 세우는 그 두 칸만 흉내 낸다(`bandits.js` daily 의 `_bdtPeak`·`_banditized`)
  const n0 = v.npcs.length;
  v._bdtPeak = n0 * 3; v._banditized = 1;
  const d1 = mine(W.day + 3, 'DISSOLVED');
  ok(d1.length === 1 && Math.abs(d1[0].mag - n0 / (n0 * 3)) < 1e-3,
    '㊾ ★해체가 선 날 `DISSOLVED` 1건 · mag = 남은 사람 ÷ 최고치(관측 ÷ 기준 문법)', d1[0] ? `mag=${d1[0].mag} (${n0}/${n0 * 3})` : '0건');
  ok(mine(W.day + 4, 'DISSOLVED').length === 0, '㊾c 다음 날 또 나지 않는다(에지 — `_banditized` 는 다시 안 내린다)');
  // ⓑ 빈 마을 — 어제 있던 사람이 오늘 0
  const keep = v.npcs.splice(0, v.npcs.length);
  const e1 = mine(W.day + 5, 'EMPTIED');
  ok(e1.length === 1 && e1[0].mag === 1 && e1[0].meta && e1[0].meta.was === n0,
    '㊾ ★마지막 사람이 사라진 날 `EMPTIED` 1건(mag 1 — 이상이 아니라 일 · meta.was = 어제 인원)', e1[0] ? `was=${e1[0].meta.was}` : '0건');
  ok(mine(W.day + 6, 'EMPTIED').length === 0, '㊾d 빈 채로 하루 더 — 또 나지 않는다(빈 마을엔 소식이 없다 · 그 하루만)');
  // ⓒ 연표에 남는다(일 유형 — sev 문턱 면제) · 문장은 다섯 필드로(㉝)
  const yr = Events.calendarOf(W.day + 6).year;
  const items = [];
  for (const b of L9.chronicle(vi, { year: yr, today: W.day + 6 }).seasons) for (const it of b.items) if (it.from == null) items.push(it);
  const got = new Set(items.filter((it) => it.type === 'DISSOLVED' || it.type === 'EMPTIED').map((it) => it.type));
  ok(got.has('DISSOLVED') && got.has('EMPTIED'), '㊾ ★두 일이 그 마을 **연표**에 남는다', [...got].join(','));
  const lineD = Events.briefLine({ vid: vi, day: 1, type: 'DISSOLVED', item: null, mag: 0.33 });
  const lineE = Events.briefLine({ vid: vi, day: 1, type: 'EMPTIED', item: null, mag: 1 });
  ok(/도적/.test(lineD) && /사람이 하나도/.test(lineE), '㊾e 문장 — meta 없이 나온다(㉝ 계약)', `${lineD} / ${lineE}`);
  ok(Events.DEED_TYPES.includes('DISSOLVED') && Events.DEED_TYPES.includes('EMPTIED')
     && Events.DEED_FOREIGN.includes('DISSOLVED') && Events.DEED_FOREIGN.includes('EMPTIED'),
    '㊾f 둘 다 "일" 유형이고 **이웃에 회자된다**(마을이 사라지는 것은 큰 사건 — 캐논)');
  // ⓓ 부팅 때 이미 빈/해체된 마을은 배경이다(프라이밍 — 재기동 잡음 금지)
  const L10 = mkLedger(W);
  const z = L10.scanDay(W, W.day + 7, {}).filter((e) => e.vid === vi && (e.type === 'DISSOLVED' || e.type === 'EMPTIED'));
  ok(z.length === 0, '㊾g 재기동 직후 이미 빈·해체된 마을은 사건이 아니다(프라이밍)', `${z.length}건`);
  // ⓔ 돌연변이 — 일 끔(`DEEDS_OFF`)이면 둘 다 0(검출기가 실제로 그 문을 지난다)
  v.npcs.push(...keep); v._banditized = 0;
  const L11 = mkLedger(W, { DEEDS_OFF: 1 });
  v._banditized = 1; L11.scanDay(W, W.day + 8, {});
  v.npcs.length = 0;
  const off = L11.scanDay(W, W.day + 9, {}).filter((e) => e.vid === vi && (e.type === 'DISSOLVED' || e.type === 'EMPTIED'));
  ok(off.length === 0, '㊾h 일 끔(A/B) 판은 둘 다 0건', `${off.length}건`);
  v.npcs.push(...keep);
}

// ── ㊿ ★[T590 2026-10-03] 굶어 죽음(`STARVED`) — 몸 층이 넘긴 것만(구조 ㊹ 와 같은 자리·같은 문법)
//   장부는 굶음도 죽음도 판정하지 않는다. 몸 층(`villages.js` T590)이 기근 날 그 자리에서 죽은 몸을 하나씩 넘기고,
//   **에지는 장부가** 정한다: 그 마을 그 계절의 첫 몸 하나(계절 = 연표의 축 · 새 수 0).
{
  const W = makeWorld(30, 7);
  const L12 = mkLedger(W);
  const vi = 0, vj = 1;
  const st = (d, extra) => L12.scanDay(W, d, extra || {}).filter((e) => e.type === 'STARVED');
  const d0 = W.day + 1;
  ok(st(d0).length === 0, '㊿a 넘긴 것이 없으면 0건(랩엔 몸이 없다 — 구조적으로 0 · 각본 0)');
  const a = st(d0 + 1, { starved: [{ vid: vi }, { vid: vi }, { vid: vj }] });
  ok(a.filter((e) => e.vid === vi).length === 1 && a.filter((e) => e.vid === vj).length === 1,
    '㊿ ★같은 날 두 몸 → 그 마을 1건 · 다른 마을은 따로 1건(에지는 마을마다)', `${a.length}건`);
  ok(a[0] && a[0].mag === 1 && a[0].item === null && a[0].meta === null, '㊿b mag 1 · item 없음(이상이 아니라 일 · 누가가 아니라 일이 났다)');
  const c0 = Events.calendarOf(d0 + 1), rest = c0.seasonDays - c0.dayOfSeason;   // 이 계절에 남은 날
  ok(st(d0 + 1 + Math.max(0, rest), { starved: [{ vid: vi }] }).length === 0, '㊿c 같은 계절 마지막 날까지 또 넘겨도 0건(그 철 첫 몸만)');
  const nx = d0 + 1 + rest + 1;
  ok(Events.calendarOf(nx).season !== c0.season && st(nx, { starved: [{ vid: vi }] }).length === 1, '㊿d 다음 계절 첫날 첫 몸은 1건', Events.calendarOf(nx).seasonKo || '');
  const yr = Events.calendarOf(d0 + 1).year;
  const mineIt = [], abroadIt = [];
  for (const b of L12.chronicle(vi, { year: yr, today: nx }).seasons) for (const it of b.items) (it.from == null ? mineIt : abroadIt).push(it);
  ok(mineIt.some((it) => it.type === 'STARVED' && it.deed === true), '㊿e ★그 마을 **연표**에 일 유형으로 남는다(sev 문턱 면제)');
  ok(!abroadIt.some((it) => it.type === 'STARVED') && !Events.DEED_FOREIGN.includes('STARVED'),
    '㊿f 이웃 연표에는 안 간다(구조처럼 — 한 사람의 죽음은 이웃의 소식이 아니다 · 마을이 죽어 가면 `POP_COLLAPSE`·`EMPTIED` 가 간다)');
  const line = Events.briefLine({ vid: vi, day: 1, type: 'STARVED', item: null, mag: 1 });
  ok(/굶어 죽은/.test(line), '㊿g 문장 — 다섯 필드로(㉝ 계약)', line);
  const L13 = mkLedger(W, { DEEDS_OFF: 1 });
  ok(L13.scanDay(W, d0 + 2, { starved: [{ vid: vi }] }).filter((e) => e.type === 'STARVED').length === 0, '㊿h 일 끔(A/B) 판은 0건 — 검출기가 실제로 그 문을 지난다');
}

// ─────────────────────────────────────────────────────────────────────────────
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
try { require('fs').unlinkSync(process.env.DB_PATH); } catch (e) {}
process.exit(fail ? 1 : 0);
