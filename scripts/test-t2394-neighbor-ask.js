#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2394-neighbor-ask.js — 집 지은 손님의 「쉬어 가기」 앞: 마을 재료 → 이웃 마을 부탁 (T2394 · 판정 137) ===
// ★왜 [지시 T2394 · 보고/T2388] 여름에 집을 지은 새 손님이 38 ~ 45분 동안 「쉬어 가기」만 봤다.
// 클라 칸(vm · 제품 글자 그대로):
//   ① 차례 — 채울 부탁 → 먹을 것 → 마을 재료 → 이웃 마을 부탁 → 쉬어 가기 · 빈터 없는 손님도 같은 차례(T2414)
//   ② 마을 재료 — 얻는 길을 아는 것(나무 · 돌)만 · 모으는 중엔 하나씩 보태러 돌아가지 않고 다 모으면 보태기
//   ③ 이웃 부탁 고르기 — 15분 안 · 길이 난 마을 · 가까운 마을 먼저 · 삯 0개 · 얻는 길 모름은 뺌 · 헛걸음한 부탁은 다시 안 권함
//   ④ 다녀오기 — 가기 → 그 마을 게시판 → 둘레에서 얻기 → 납품 → 제 마을로 돌아오기 · 그새 거뒀으면 다른 부탁 · 없으면 돌아오기 · 도중에 제 마을에 보태기로 새지 않음
//   ⑤ 무거우면 떠나기 전에 짐 덜기 · 게시판 판에 "이웃 마을의 부탁" 묶음(쪽 · 분 · 들은 날 · 거뒀을 수 있음)
// 존(새 세계 · 두 마을 · 이 프로세스 안):
//   ⑥ 게시판 `nbr` = 소문이 닿은 부탁만(선 날 + 도달 일수 ≤ 오늘) · 닿기 전엔 없음 · 지금 진척(`filled` · `remain`)은 안 실음 · 제 마을 부탁은 안 듦 · 장부 무변
//   ⑦ 길 — 교역로 걸음 · 분 · 두 방향 · 길이 난 뒤 `way`
//   ⑧ 칸 물음 `trip` — 말한 쪽으로만 걸어 이웃 마을에 닿고 그대로 돌아온다 · 길에서 스무 걸음 벗어나도 다시 길로 · 길이 없으면 "없음"
//   ⑨ 마을 창 자료에도 같은 줄(뭉뚱그린 이름 0)
// 미끼: ㉠ 마을 재료 걸음을 뺌 → ② · ㉡ 다 모으기 전에도 보태러 감 → ② · ㉢ 15분 문을 뺌 → ③ · ㉣ 돌아가는 걸음을 뺌 → ④ · ㉤ 거둬진 부탁을 그대로 좇음 → ④ · ㉥ 소문 닿은 날을 안 봄 → ⑥ · ㉦ 지금 진척을 실음 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), VSRC = rd('server/villages.js');
const cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n');
const KO = { wood: '나무', stone: '돌', tree: '나무', rock: '바위', food: '곡식', ore_iron: '철광석', herb: '약초', herb_patch: '약초', feather: '깃털' };

function clientRun(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, C = 32;
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const TC = { bare: { stone: ['rock'], herb: ['herb_patch'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, mine: { ok: ['pickaxe'], make: 'crude_pickaxe', act: '돌을 캘' } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 400 * C, y: me.y, name: '나' }, 3: { x: me.x, y: me.y + 900 * C, name: '다' } };
  const row = (vid, item, o) => Object.assign({ vid, name: V[vid].name, dir: '해 뜨는 쪽', steps: vid === 2 ? 480 : 1000, min: vid === 2 ? 4 : 8, way: true, ago: 1, item, qty: 5, rewItem: 'food', rewQty: 30, rewN: 30, give: [item] }, o || {});
  const own = (item, n) => ({ item, remain: n, qty: n, rewQty: 3, give: [item] });
  const mk = (o) => {   // o: near · bag · home(제 마을 판 줄) · nbr · there(이웃 판 { vid: 줄 }) · lack · need · I
    const B = { 1: { rows: o.home || [], nbr: o.nbr || [], at: 10 } }; for (const k of Object.keys(o.there || {})) B[k] = { rows: o.there[k], nbr: [], at: CLK.t };
    return Object.assign({ state: { vid: 1, firstDone: true, lotOk: false }, nearVid: o.near === undefined ? 1 : o.near, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: {}, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } },
      bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, bag: Object.assign({ food: 3 }, o.bag), nearRes: (t) => ({ x: me.x + 320, y: me.y, d: 320, type: t[0] }), boardFood: () => null, fishWater: () => null, winterOff: false, day: true, homeOwn: true, vvOpenFor: 1, tools: [{ id: 'a', type: 'axe', d: 9 }], held: 'a',
      boards: (v) => B[v] || null, reach: (k, it) => ((o.reach || {})[k] !== undefined ? o.reach[k] : k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 321, around: true } : null), vvLack: o.lack || [], vvNeed: o.need || null }, o.I || {});
  };
  // 그려진 칸을 보고 적는 기억(`onbIdleNote`)까지 제품 그대로 — 부른 차례가 곧 손님의 걸음
  const mem = () => vm.runInContext('({ matOn: onbMatOn, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt, roadFood: onbRoadFood })', X);
  const reset = () => vm.runInContext('onbMatOn = false; onbTrip = null; onbRoadFood = false; onbTripAt = 0; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k];', X);
  const go = (o) => { X.__I = Object.assign(mk(o), mem()); CLK.t += 1000; const p = vm.runInContext('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()', X) || {}; return { i: p.item, stage: p.stage, p, trip: mem().trip, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const one = (o) => { reset(); return go(o); };
  const LK = [{ name: '곳간', item: '나무', left: 6, ids: ['wood'] }], ND = { name: '곳간', item: '나무', n: 2, left: 6 }, r = {};
  // ①
  r.ask = one({ home: [own('wood', 2)], lack: LK, nbr: [row(2, 'wood')] }).i; r.mat = one({ lack: LK, nbr: [row(2, 'wood')] }).i; r.trip = one({ nbr: [row(2, 'wood')] }); r.rest = one({}).stage; r.nohome = one({ lack: LK, nbr: [row(2, 'wood')], I: { homeOwn: false } }).i;
  r.vv = one({ lack: LK, nbr: [row(2, 'wood')], I: { vvOpenFor: null } }).i; r.eat = one({ lack: LK, nbr: [row(2, 'wood')], I: { bodyNeed: { thirst: 0, hunger: 2, cold: 0 }, hunger: 25 } }).stage;
  //   먹을 것이 하루치가 안 되면(가을) 마을 재료 · 이웃 부탁 · 다녀오는 길보다 낚시 사다리가 먼저
  const HG = { bag: { food: 0 }, lack: LK, nbr: [row(2, 'wood')], I: { recipes: { crude_rod: { label: '막대 낚싯대', cost: { twig: 2 } } }, fishWater: () => ({ adj: true }), tools: [{ id: 'r', type: 'crude_rod', d: 9 }], held: 'r' } };
  //   ★[T2452] 나선 뒤 길 위에서는 배고픔 무들이 설 때만 — 시작한 마련은 무들이 가셔도 하루치까지 잇고, 차면 이어 간다
  const RD = Object.assign({}, HG, { near: null }), HU = Object.assign({}, RD, { I: Object.assign({}, HG.I, { bodyNeed: { thirst: 0, hunger: 1, cold: 0 } }) });
  r.food = [one(HG).i, (reset(), go({ nbr: HG.nbr, near: null }), go(RD).i), go(HU).i, go(RD).i, go({ nbr: HG.nbr, near: null }).i];
  // ②
  reset(); r.m = [go({ lack: LK }).i, go({ lack: LK, need: ND, bag: { wood: 2 } }).i, go({ lack: LK, need: ND, bag: { wood: 6 } }).i, go({ lack: [], bag: {} }).stage];
  r.mt = one({ lack: LK, bag: { wood: 2 } }).t; r.mno = one({ lack: [{ name: '벽', item: '철광석', left: 2, ids: ['ore_iron'] }] }).stage; r.mgive = one({ lack: LK, need: ND, bag: { wood: 2 } }).i;
  const hv = (kg, w) => { reset(); go({ lack: LK }); return go({ lack: LK, need: ND, bag: { wood: 5 }, I: { carry: { kg, cap: 20, mv: 1 }, weights: { wood: w } } }).i; }; r.mhv = [hv(25, 3), hv(25, 1)];
  // ③
  const pick = (nbr, o) => { const q = one(Object.assign({ nbr }, o)); return q.trip ? `${q.trip.name}:${q.trip.item}` : q.stage; };
  r.p = { near: pick([row(3, 'wood'), row(2, 'wood')]), far: pick([row(3, 'wood', { min: 16 })]), m15: pick([row(3, 'wood', { min: 15 })]), way: pick([row(2, 'wood', { way: false })]), pay0: pick([row(2, 'wood', { rewN: 0 })]), ore: pick([row(2, 'ore_iron')]), next: pick([row(2, 'ore_iron'), row(3, 'wood')]), noroad: pick([row(2, 'wood')], { reach: { trip: { ok: false, item: '1_2' } } }) };
  // ④
  const N = [row(2, 'wood')], W5 = [Object.assign(own('wood', 5), { rewQty: 30 })];
  reset(); const s = [go({ nbr: N }), go({ nbr: N, near: null }), go({ nbr: N, near: 2 }), go({ nbr: N, near: 2, there: { 2: W5 } }), go({ nbr: N, near: null, need: ND, bag: { wood: 3 }, there: { 2: W5 } }), go({ nbr: N, near: null, bag: { wood: 5 }, there: { 2: W5 } }), go({ nbr: N, near: 2, there: { 2: [] } }), go({ nbr: N, near: null, there: { 2: [] } }), go({ nbr: N, near: 1, there: { 2: [] } }), go({ nbr: N, near: 1 })];
  r.s = s.map((q) => q.i); r.st = s.map((q) => q.t); r.send = s[8].trip === null;
  reset(); go({ nbr: N, near: null }); r.gone = [go({ nbr: N, near: 2, there: { 2: [] } }).t, (go({ nbr: N, near: null }), 0)][0];
  reset(); go({ nbr: N, near: null }); r.other = go({ nbr: N, near: 2, there: { 2: [Object.assign(own('stone', 2), { rewQty: 9 })] } }).i;
  reset(); go({ nbr: N, near: null }); const noTree = { near: 2, nbr: N, there: { 2: W5 }, I: { nearRes: () => null }, reach: { tree: { ok: false } } }; r.hard = [go(noTree).t, go({ nbr: N, near: 1 }).i, go({ nbr: N, near: 1 }).stage];
  // ⑤
  r.heavy = one({ nbr: N, bag: { food: 40 }, I: { carry: { kg: 40, cap: 20, mv: 0.5 }, weights: { stone: 1, food: 1, wood: 1 }, packLot: { x: me.x + 3200, y: me.y, on: false }, lotFloor: true } }); r.light = one({ nbr: N, I: { carry: { kg: 5, cap: 20, mv: 1 }, weights: { stone: 1 }, packLot: { x: 0, y: 0, on: false }, lotFloor: true } }).i;
  return r;
}
const G = {
  a: (r) => r.mat === '마을 재료 — 나무 모으기',
  b: (r) => r.m.join('|') === '마을 재료 — 나무 모으기|마을 재료 — 나무 모으기|곳간에 보태기|rest',
  c: (r) => r.p.far === 'rest' && r.p.m15 === '다:wood',
  d: (r) => r.s[6] === '가 마을로 돌아가기' && r.s[7] === '가 마을로 돌아가기' && r.send,
  e: (r) => /지금 채울 수 있는 부탁이 없습니다/.test(r.gone) && r.st[7] === r.st[6] && /나 부탁 — 돌 2개/.test(r.other),
};
console.log('\n=== 이웃 마을 부탁 (T2394) ===');
const r = clientRun(LSRC);
ok(r.ask === '마을 부탁 — 나무 2개' && G.a(r) && r.trip.i === '이웃 마을 부탁 — 나' && r.rest === 'rest' && r.eat === 'eat' && r.vv === '마을 창 열기', '① 차례 = 채울 부탁 → 마을 창 → 마을 재료 → 이웃 마을 부탁 → 쉬어 가기 · 배고픔은 맨 앞', J([r.ask, r.vv, r.mat, r.trip.i, r.rest, r.eat]));
ok(r.food.join('|') === '물고기 낚기|나 마을로 가기|물고기 낚기|물고기 낚기|나 마을로 가기', '① 먹을 것이 하루치가 안 되면 떠나기 전에 낚시가 먼저 — 길 위에서는 배고플 때만 · 시작했으면 하루치까지(T2452)', J(r.food));
ok(/마을 재료/.test(r.nohome), '① ★[T2414] 빈터 없는 손님도 같은 차례', r.nohome);
ok(/나 마을이 나무 5개를 구한다고 1일 전에 들었습니다\. 걸어서 4분쯤 걸립니다/.test(r.trip.t) && /길을 따라 남쪽으로 321걸음/.test(r.trip.t) && /거둬졌을 수 있습니다/.test(r.trip.t), '① 칸이 어느 마을 · 무엇 몇 개 · 몇 분 · 들은 날 · 길을 말함', r.trip.t);
ok(G.b(r) && r.mgive === '곳간에 보태기' && r.mhv.join('|') === '곳간에 보태기|마을 재료 — 나무 모으기', '② 이미 든 것은 바로 보태고 · 모으는 중엔 다 모을 때까지 · 모은 것이 무거우면 그만큼 먼저', J([r.m, r.mhv]));
ok(/곳간에 나무 6개가 모자랍니다\. 지금 2개가/.test(r.mt) && r.mno === 'rest' && /^나무는 남쪽으로 10걸음/.test(r.mt), '② 나무 쪽 · 모자란 수 · 가진 수를 말함 · 얻는 길을 모르는 재료는 안 권함', r.mt);
ok(r.p.near === '나:wood' && G.c(r) && r.p.way === 'rest' && r.p.pay0 === 'rest' && r.p.ore === 'rest' && r.p.next === '다:wood' && r.p.noroad === 'rest', '③ 15분 안 · 길이 난 마을 · 가까운 곳 먼저 · 삯 0 · 광석은 뺌', J(r.p));
ok(r.s.slice(0, 6).join('|') === '이웃 마을 부탁 — 나|나 마을로 가기|나 부탁 보기|나 부탁 — 나무 5개|나 부탁 — 나무 5개|나 부탁 — 나무 5개' && /납품하십시오/.test(r.st[5]) && /곁에서 \[E\]/.test(r.st[3]), '④ 가기 → 게시판 → 얻기(도중에 제 마을 보태기로 안 샘) → 납품', J(r.s));
ok(G.d(r) && /내 집이 있는 마을로 돌아가십시오/.test(r.st[7]) && r.s[9] !== '가 마을로 돌아가기', '④ 마치면 제 마을에 닿을 때까지 돌아가기', J(r.s.slice(6)));
ok(G.e(r), '④ 그새 거뒀으면 거기 걸린 다른 부탁 · 없으면 돌아가기', `${r.gone} / ${r.other}`);
ok(/이 둘레에서 채우기 어렵습니다/.test(r.hard[0]) && r.hard[1] !== '이웃 마을 부탁 — 나' && r.hard[2] === 'rest', '④ 둘레에서 못 얻으면 돌아가고 그 부탁을 다시 안 권함', J(r.hard));
ok(r.heavy.i === '떠나기 전에 짐 덜기' && /곡식 37개를 집터에 두고/.test(r.heavy.t) && r.light === '이웃 마을 부탁 — 나', '⑤ 무거우면 떠나기 전에 집터에 짐을 둠', r.heavy.t);
{
  const S = rd('public/client/47-s-board.js'), X = { itemPic: (k) => `<i>${k}</i>`, itemKo: (k) => KO[k] || k }; vm.createContext(X);
  vm.runInContext(cut(S, 'const boardAgo', ';\n') + cut(S, 'function boardPayNote(', '\n}\n') + cut(S, 'function boardNbrHtml(', '\n}\n'), X);
  X.N = [{ vid: 2, name: '나', dir: '북쪽', min: 4, item: 'wood', qty: 5, rewItem: 'food', rewQty: 30.4, rewN: 30, ago: 0 }, { vid: 2, name: '나', dir: '북쪽', min: 4, item: 'stone', qty: 2, rewItem: 'food', rewQty: 5, ago: 3 }];
  const h = vm.runInContext('boardNbrHtml(N)', X).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  ok(/이웃 마을의 부탁 나 북쪽으로 걸어서 4분쯤/.test(h) && /나무 5 food 곡식 30 오늘 들음/.test(h) && /3일 전에 들음/.test(h) && /거둬졌을 수 있습니다/.test(h) && h.split('걸어서').length === 2 && vm.runInContext('boardNbrHtml([]) + boardNbrHtml()', X) === '', '⑤ 게시판 판 — 마을 머리 하나 · 쪽 · 분 · 들은 날 · 없으면 묶음도 없음', h);
}

(async () => {
  const TMP = path.join(require('./lib-tmp').dir('t2394'), `w-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39994)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2', VILLAGE_ROUTE_WARM_GAP_MS: '0', VILLAGE_ROUTE_WARM_IDLE_MS: '0' });   // 길 데우기의 쉼만 0(파는 셈은 그대로)
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages, wait = (ms) => new Promise((f) => setTimeout(f, ms));
  for (let i = 0; i < 900 && !(SV.eventLedger && (SV.clientVillages() || []).length > 1); i++) await wait(100);
  H.__e2eFreezeZoneDay(true); SV.__e2eDayFreeze(true);   // 존의 날 · 마을 달력 둘 다
  console.log = _l; console.warn = _w; console.error = _e;
  const L = SV.eventLedger, vs = SV.clientVillages().map((v) => SV.villageByDbId(v.id));
  //   마을을 여섯 넘게 켜면 거리표만 30초라 둘만 켜고, 둘째를 다 자란 세계에서 첫 마을(농촌1)의 이웃 마을이 있는 자리(농촌10)에 앉힌다 — 길 · 소문 · 땅은 진짜 · 옮기기 앞에 데운 길 · 소문 표는 버린다
  const [A, B] = vs; B.ccx = 161; B.ccy = 2760; SV.invalidateTradeDistances(); L.rumorInvalidate(); const bd = Math.hypot(A.ccx - B.ccx, A.ccy - B.ccy);
  const C = (t) => t * 32 + 16, board = () => SV.villageBoard(A.dbId, C(A.ccx), C(A.ccy));
  for (const v of vs) for (const q of L.board(v.dbId)) L.claim(v.dbId, q.item, 1e9);
  // ⑧ 앞 — 길이 나기 전 물음
  const got = [], g = { playerId: 't2394', id: 't2394', pid: 't2394', name: 't2394', x: C(A.ccx), y: C(A.ccy), isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const askT = (item) => { H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, { kind: 'trip', item }); for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(2); return got.slice(n).filter((m) => m.type === 'reach_hint').pop() || null; };
  const ab = `${A.dbId}_${B.dbId}`, ba = `${B.dbId}_${A.dbId}`, none = askT(ab), junk = askT('1;2');
  SV.wantRoutes([[A, B]]); for (let i = 0; i < 1200 && !SV.t2394Route(A.dbId, B.dbId); i++) await wait(50);
  // ⑥
  const dly = L.delayTo(A.dbId, B.dbId), hang = (d, item, n, fill) => { L.claim(B.dbId, item, 1e9); L.loadRequest(B.dbId, { item, qty: n, filled: fill || 0, rewItem: 'food', rewQty: 9, day: d }); };
  const today = SV.t1440Day();   // 마을 달력의 오늘 — 띄우는 동안 날 경계를 넘으면 0 이 아니다(T2398 CI 빨강)
  hang(today, 'wood', 3); const soon = board().nbr.length; hang(today - dly, 'wood', 3); const n1 = board().nbr; hang(today - dly - 2, 'wood', 3, 1); const n2 = board().nbr, led0 = J(L.board(B.dbId)); board();
  const vis = { soon, one: n1.length, ago: [n1[0] && n1[0].ago, n2[0] && n2[0].ago] };
  ok(dly >= 1 && soon === 0 && n1.length === 1 && n1[0].vid === B.dbId && vis.ago.join() === '0,2', '⑥ 소문이 닿기 전엔 없고 닿은 날부터 실림 · 들은 지 며칠', J(vis));
  ok(n2.length === 1 && n2[0].qty === 3 && !('filled' in n2[0]) && !('remain' in n2[0]) && J(L.board(B.dbId)) === led0, '⑥ 처음 건 개수만(지금 진척 0) · 장부 무변', J(n2[0]));
  L.loadRequest(A.dbId, { item: 'stone', qty: 2, filled: 0, rewItem: 'food', rewQty: 4, day: today - 9 });
  const b3 = board(); ok(b3.rows.some((q) => q.item === 'stone') && b3.nbr.every((q) => q.vid !== A.dbId), '⑥ 제 마을 부탁은 이웃 묶음에 안 듦');
  // ⑦
  const R1 = SV.t2394Route(A.dbId, B.dbId), R2 = SV.t2394Route(B.dbId, A.dbId), n4 = board().nbr[0], e = (R, v) => Math.hypot(R.cells[0][0] - v.ccx, R.cells[0][1] - v.ccy);
  ok(R1 && R2 && e(R1, A) < 40 && e(R2, B) < 40 && n4.way === true && n4.steps === Math.round(R1.len) && R1.cells.every((c, i, a) => !i || Math.max(Math.abs(c[0] - a[i - 1][0]), Math.abs(c[1] - a[i - 1][1])) === 1), '⑦ 길이 나면 그 걸음 · 두 방향 · 칸이 이어짐', J([n4.steps, n4.min]));
  // ⑧ 말한 쪽(여덟 쪽 낱말)으로만 한 칸씩
  const DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord, V8 = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) if (x || y) V8.push([x, y, DW(x, y)]);
  const free = (x, y) => H._t2262Clear(g.x, g.y, x, y);
  const walk = (item, to, kick) => {
    let n = 0, a = null; const rad = 8;
    for (; n < 6000; n++) {
      if (kick && n === 50) { for (const [dx, dy] of V8) { const x = g.x + dx * 640, y = g.y + dy * 640; if (free(x, y)) { g.x = x; g.y = y; break; } } }
      a = askT(item); if (!a || !a.ok || Math.hypot(g.x / 32 - to.ccx, g.y / 32 - to.ccy) <= rad) break;
      const v = V8.find((q) => q[2] === a.dir); if (!v) break;
      const o = [[v[0], v[1]], [v[0], 0], [0, v[1]]].find(([dx, dy]) => (dx || dy) && free(g.x + dx * 32, g.y + dy * 32)); if (!o) break;
      for (let c = 0; c < Math.min(4, a.steps || 1) && free(g.x + o[0] * 32, g.y + o[1] * 32); c++) { g.x += o[0] * 32; g.y += o[1] * 32; }   // 사람처럼 몇 칸 걷고 다시 봄
    }
    return { n, left: Math.round(Math.hypot(g.x / 32 - to.ccx, g.y / 32 - to.ccy)), last: a && a.ok, steps: a && a.steps };
  };
  H._t2182Wake(g.x, g.y);
  const there = walk(ab, B), back = walk(ba, A, true);
  ok(none && none.ok === false && !junk, '⑧ 길이 없는 쌍은 "없음" · 꼴이 틀린 물음은 답 없음', J(none));
  ok(there.left <= 8 && back.left <= 8 && there.n < R1.len * 1.3 && back.n < R1.len * 1.4, '⑧ 말한 쪽으로만 걸어 이웃 마을에 닿고 그대로 돌아옴(오다 스무 걸음 벗어나도)', J({ there, back, len: Math.round(R1.len) }));
  // ⑨
  const VW = require(path.join(ROOT, 'server/village-view.js')), Q = { isLumped: VW.isLumped, LUMPED: VW.LUMPED, ko: (k) => KO[k] || k, B: { rows: [], nbr: [Object.assign({}, n2[0]), Object.assign({}, n2[0], { item: 'food' })] } }; vm.createContext(Q);
  vm.runInContext(cut(rd('server/village-view.js'), 'function _requests(', '\n}\n'), Q); const req = vm.runInContext('_requests(B)', Q);
  ok(VW.isLumped('food') && req.nbr.length === 1 && req.nbr[0].name === B.name && req.nbr[0].ko === '나무' && req.nbr[0].qty === 3 && !('rewKo' in req.nbr[0]), '⑨ 마을 창 자료에도 같은 줄 · 뭉뚱그린 이름은 뺌', J([VW.isLumped('food'), req.nbr.length, B.name, req.nbr[0]]));

  // 미끼 — 제품 글자 한 자리를 바꾼 사본
  const bait = (src, a, b, green) => { const n = LB.count(src, a); let red = false; try { red = n === 1 && !green(src.split(a).join(b)); } catch (x) { red = false; } return { n, red }; };
  const cl = (g0) => (src) => g0(clientRun(src)); let q;
  q = bait(LSRC, "onbVvOpenPlan(I, K) || onbMatOrTrip(I, K, s);", "onbVvOpenPlan(I, K) || onbTripPlan(I, K, s);", cl(G.a)); ok(q.red, `미끼 ㉠ 마을 재료 걸음을 뺌 → ② 빨강 · 바꾼 자리 ${q.n}`);
  q = bait(LSRC, "const nd = (I.trip || I.matOn) ? null : I.vvNeed || null;", "const nd = I.vvNeed || null;", cl(G.b)); ok(q.red, `미끼 ㉡ 다 모으기 전에도 보태러 감 → ② 빨강 · 바꾼 자리 ${q.n}`);
  q = bait(LSRC, "!r.way || r.min > ONB_TRIP_MIN", "!r.way", cl(G.c)); ok(q.red, `미끼 ㉢ 15분 문을 뺌 → ③ 빨강 · 바꾼 자리 ${q.n}`);
  q = bait(LSRC, "  if (T && T.back) return goHome(T.why || '', T);", "  if (T && T.back) return null;", cl(G.d)); ok(q.red, `미끼 ㉣ 돌아가는 걸음을 뺌 → ④ 빨강 · 바꾼 자리 ${q.n}`);
  q = bait(LSRC, "if (bd && bd.at >= T.t) {", "if (0) {", cl(G.e)); ok(q.red, `미끼 ㉤ 거둬진 부탁을 그대로 좇음 → ④ 빨강 · 바꾼 자리 ${q.n}`);
  const nbr = (src) => { const X = { Math, Map, Number, Infinity, SZ: 32, PX_PER_ECON: 1, state: { ledger: L, world: { day: today }, byDbId: new Map(vs.map((v) => [v.dbId, v])) }, t2394Route: () => null, _DirWord: DW, Events: require(path.join(ROOT, 'server/events.js')), _lifeEcon: () => ({ villageDist: () => 32 * 500 }), A }; vm.createContext(X); vm.runInContext((src.match(/^const T2394_\w+ = .*$/mg) || []).join('\n') + '\n' + cut(src, 'function _t2394Nbr(', '\n}\n'), X); return vm.runInContext('_t2394Nbr(A.dbId, A)', X); };
  { hang(today - dly, 'wood', 3); const q = nbr(VSRC)[0]; ok(q && q.way === false && q.steps === 500 && q.min === 4, '⑦ 길이 아직 안 난 쌍 = 거리표의 걸음 · `way` 거짓(칸은 안 권함)', J(q && [q.steps, q.min, q.way])); }
  //   서버 — `_t2394Nbr` 한 함수만 떼어 진짜 장부 · 마을로 돌린다
  const sv = (g0) => (src) => g0(nbr(src)), none0 = sv((rows) => rows.length === 0), qty3 = sv((rows) => rows.length === 1 && rows[0].qty === 3);
  hang(today, 'wood', 3); const on1 = none0(VSRC);
  q = bait(VSRC, " && L.heardDayOf({ vid: u.dbId | 0, day: r.day }, vid) <= day);", ");", none0); ok(on1 && q.red, `미끼 ㉥ 소문 닿은 날을 안 봄 → ⑥ 빨강 · 바꾼 자리 ${q.n}`);
  hang(today - dly, 'wood', 3, 1); const on2 = qty3(VSRC);
  q = bait(VSRC, "item: r.item, qty: r.qty, rewItem", "item: r.item, qty: r.remain, rewItem", qty3); ok(on2 && q.red, `미끼 ㉦ 지금 진척을 실음 → ⑥ 빨강 · 바꾼 자리 ${q.n}`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (x) {} }
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0);
})().catch((x) => { process.stderr.write(String(x && x.stack) + '\n'); process.exit(1); });
