#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2506-grace-barn.js — 자정에 거둬진 부탁을 하루 더 받기 · 곳간에 나무나 돌 하나로 빈터 (T2506 · 둘 다 끔 기본) ===
// ★왜 [지시 T2506] 가을 임업1 손님은 납 광석을 다 캤는데 자정에 마을이 부탁을 거둬 못 냈다. 첫날 · 겨울에는 부탁이 설 때까지 기다리느라 집터를 못 연다. 재민이 고르면 바로 켤 수 있게 두 손잡이를 만들어 둔다.
//   ㉠ 끔 — 거둔 부탁은 누구에게도 안 보이고 못 낸다(종전) · 게시판 줄이 `pid` 를 주나 안 주나 글자까지 같음
//   ㉡ `T2506_ASK_GRACE=1` — 거둬지기 앞 하루 안에 들은 사람만 · 다음 자정까지만 · 삯은 처음 약속 그대로 · 여럿이 내도 남은 몫 하나를 나눠 씀 · 새로 걸리면 새 부탁 · 이웃 게시판으로 들은 것도
//   ㉢ `=2` — 조금이라도 낸 사람만 · ㉣ 삯을 못 갚는 마을은 여전히 거절 · 저장 줄을 안 만든다 · 까닭 글자(시험 훅) 넷
//   ㉤ `T2506_GIVE_LOT=1` — 시작 마을 곳간에 나무 · 돌 하나면 빈터(기여 0 · 말 한 통) · 이웃 마을 곳간 · 먹을 것 · 빈손은 안 엶 · 끔 = 종전 글
//   ㉥ 칸 — 곳간 걸음은 서버가 칸을 실을 때만 · 더 빠른 부탁 · 다 든 부탁 · 배고픔 · 집 선 사람에게는 안 냄 · 단추가 한 개만 넣음
// 미끼: ㉠ 들은 날을 안 봄 → ㉡ · ㉡ 다음 자정에 안 지움 → ㉡ · ㉢ 사람을 안 가림 → ㉡ · ㉣ 이웃 마을 곳간도 엶 → ㉤ · ㉤ 아무 물건이나 엶 → ㉤ · ㉥ 부탁과 안 견줌 → ㉥ (자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0; const J = JSON.stringify;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const EF = path.join(ROOT, 'server/events.js'), OF = path.join(ROOT, 'server/onboarding.js'), ESRC = rd('server/events.js'), OSRC = rd('server/onboarding.js'), ZSRC = rd('server/zone.js'), VSRC = rd('server/villages.js'), LSRC = rd('public/client/70-lobby.js'), WSRC = rd('public/client/52-v-village-view.js');
const quiet = (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const V = quiet(() => require(path.join(ROOT, 'server/villages.js'))), V2 = require('../sim/economy-sim-v2'), M = V.playerVillageDepositMap();
const load = (f, src, env) => { const old = {}; for (const k of ['T2506_ASK_GRACE', 'T2506_GIVE_LOT']) { old[k] = process.env[k]; if (env && env[k] != null) process.env[k] = env[k]; else delete process.env[k]; }
  const m = new Module(f, null); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); try { m._compile(src, f); } finally { for (const k in old) if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k]; } return m.exports; };
const fn = (src, name, end) => { const i = src.indexOf(`function ${name}(`); return src.slice(i, src.indexOf(end || '\n}\n', i) + (end ? 0 : 3)); };

// 마을 둘(1 = 시험 · 2 = 이웃) — 1 은 나무가 모자라 부탁이 선다. 게시판 · 납품은 제품 글자 그대로(`villages.js` 두 함수)
function town(src, grace) {
  const E = load(EF, src, { T2506_ASK_GRACE: grace }), mk = (wood) => ({ name: '가', npcs: [{ id: 1 }], foundedDay: 0, storage: { wood, stone: 50, food: 5000 }, _consEMA: { wood: 10, stone: 0.1 }, _consDay: { wood: 10 }, treasury: {}, counts: {}, surplusEMA: {}, dailyProductionBuf: {} });
  const a = mk(20), b = mk(900), w = { day: 100, villages: [a, b], caravans: [] }, why = [], rows = []; const ids = new Map([[a, 1], [b, 2]]);
  const L = E.createLedger({ econV2: V2, vidOf: (v) => ids.get(v), depositMap: M, onReqClose: (q, y) => why.push(y), onRequest: (q, k) => rows.push(k) }); L.prime(w);
  const vils = { 1: { dbId: 1, name: '가', econ: a }, 2: { dbId: 2, name: '나', econ: b } }, X = vm.createContext({ Math, Number, Object, JSON, Events: E, _T2276H: null, playerVillageDeposit: V.playerVillageDeposit, BOARD_NEWS_N: 0, _newsRows: () => [], _villageNear: (v) => ({ vil: vils[v] }),
    _t2394Nbr: (v) => (v === 2 ? L.board(1).map((r) => ({ vid: 1, item: r.item })) : []), state: { ledger: L, world: w, zoneId: 'z', db: { upsertVillageRequest: () => rows.push('db'), deleteVillageRequest: () => rows.push('db-') } } });
  vm.runInContext(fn(VSRC, 'villageBoard') + fn(VSRC, 'villageDeliver'), X);
  const day = (wood) => { if (wood != null) a.storage.wood = wood; w.day++; L.scanDay(w, w.day, {}); };
  const see = (pid, v) => { const r = X.villageBoard(v || 1, 0, 0, pid); return r.rows; }, has = (pid) => see(pid).filter((r) => r.item === 'wood').map((r) => r.remain).join();
  const give = (pid, n, item) => { const bag = { wood: n }; const r = X.villageDeliver(1, 0, 0, bag, item === null ? undefined : 'wood', n, null, undefined, undefined, pid); return { ok: !!r.ok, err: r.err, rew: r.rew || 0, left: bag.wood, done: r.done }; };
  return { a, L, X, day, see, has, give, why, rows };
}
function grace(src) {
  const r = {};
  { const t = town(src, '0'); t.day(); const q = t.see('p')[0]; r.qty = q.qty; r.rew = q.rewQty; r.txt = J(t.see('p')) === J(t.see()); t.day(900); r.off = [t.has('p'), t.give('p', q.qty).ok, t.why.join()]; }
  { const t = town(src, '1'); t.day(); t.see('p'); t.see('p2'); t.day(900); const line = t.see('p').find((x) => x.item === 'wood'); r.one = [t.has('p'), t.has('q'), t.has(), t.L.board(1).filter((x) => x.item === 'wood').length, /오늘 자정까지는 받아 줍니다/.test((line || {}).line || '')]; t.rows.length = 0;
    const g0 = t.give('q', r.qty), g1 = t.give('p', 4), g2 = t.give('p2', r.qty); r.share = [g0.ok, g1.ok, g2.ok, g2.left, +(g1.rew + g2.rew).toFixed(3), t.has('p'), t.rows.join()]; }
  { const t = town(src, '1'); t.day(); t.see('p'); t.day(900); t.day(900); r.late = t.has('p'); }
  { const t = town(src, '1'); t.day(); t.see('p'); t.day(); t.day(900); r.old = t.has('p'); }
  { const t = town(src, '1'); t.day(); t.see('p', 2); t.day(900); r.nbr = t.has('p'); }
  { const t = town(src, '1'); t.day(); t.see('p'); t.day(900); t.a.storage.wood = 20; t.day(20); r.anew = [t.L.board(1).filter((x) => x.item === 'wood').length, t.see('p').filter((x) => x.item === 'wood' && !x.grace).length]; }
  { const t = town(src, '2'); t.day(); t.see('p'); t.see('q'); const g = t.give('q', 3); t.day(900); r.two = [g.ok, t.has('p'), t.has('q')]; }
  { const t = town(src, '1'); t.day(); t.see('p'); const q = t.L.board(1)[0]; t.day(900); t.a.storage[q.rewItem] = 0; const g = t.give('p', r.qty); r.poor = [g.ok, g.left === r.qty, /갚을 것이 없습니다/.test(g.err)]; }
  { const t = town(src, '0'); t.day(); const q = t.L.board(1)[0]; t.a.storage[q.rewItem] = 0; t.day(); r.why = t.why.join(); }
  { const t = town(src, '0'); t.day(); t.give('p', r.qty); t.day(900); r.why += ' ' + t.why.join(); }
  return r;
}
// 존의 기부 문 — 글자 그대로(곁은 빈 손)
const ARR = Object.fromEntries([[1, '광산1', 2000], [2, '어촌2', 600]].map(([v, name, c]) => [v, { vid: v, name, kind: 'road', cx: c, cy: c, x: c * 32 + 16, y: c * 32 + 16, faceX: 1, faceY: 0, centerX: (c + 40) * 32, centerY: c * 32 }]));
function barn(src, on) {
  const O = load(OF, src, { T2506_GIVE_LOT: on }), out = [], send = (ws, q) => out.push(q), nop = () => {};
  O.init({ db: new (require('better-sqlite3'))(':memory:'), gameDay: () => 7, send, warm: false, offerJoin: () => false, joinOf: () => ({ member: null, offer: null }) }); O.__probe.setArrivals(new Map(Object.entries(ARR).map(([k, v]) => [k | 0, v])));
  const X = vm.createContext({ Math, Number, Object, JSON, console, Onboarding: O, send, Carry: { takeKg: nop, reconcile: nop }, savePlayer: nop, sendInventory: nop, _spoiledGuardItems: () => null, _unitsOfFor: () => undefined, ITEM_LABEL_SERVER: { wood: '나무', stone: '돌', berry: '베리' }, T769: true, T725_HALL: false, T1132_HALL_VIEW: true, T2042_DOOR_DEBT: false, _t732DoorBegin: () => null, _t732DoorEnd: nop, SimVillages: { playerVillageDeposit: V.playerVillageDeposit, playerVillageDepositMap: V.playerVillageDepositMap } });
  vm.runInContext(fn(ZSRC, 'tryVillageDeposit', '\n// ★★[T769] 기부 문'), X);
  const go = (id, vid, item, n) => { const s = O.stateOf(id); s.start_vid = 1; s.arrived = 1; O.__probe.save(id, s); const p = { playerId: id, pid: id, ws: {}, x: 0, y: 0, inventory: { [item]: n } }; out.length = 0;
    X.__a = [p, { [item]: n }, { dbId: vid, name: ARR[vid].name, econ: { storage: {} } }]; vm.runInContext('tryVillageDeposit(__a[0], null, __a[1], __a[2])', X);
    return { at: [1, 2].map((v) => (O.vacantLotAllows(p, ARR[v].x, ARR[v].y) ? v : 0)).join(''), c: O.stateOf(id).contrib | 0, t: out.filter((q) => q.type === 'notice').map((q) => q.text).join(), lot: out.filter((q) => q.kind === 'lot').length }; };
  const w = go('w', 1, 'wood', 1), again = go('w', 1, 'wood', 1);
  return { w, again: [again.lot, /빈터/.test(again.t)], s: go('s', 1, 'stone', 1).at, nbr: go('n', 2, 'wood', 5).at, berry: go('b', 1, 'berry', 9).at, st: 'giveLot' in O.publicState('w') };
}
// 칸 — 제품 글자 그대로. st = 서버가 싣는 상태 칸
function client(src, st) {
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: (id) => (id === 'onbHud' ? HUD : null), createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false }), HUD = { style: {} };
  vm.runInContext(src, X); { const i = WSRC.indexOf('function vvJosa('); vm.runInContext(WSRC.slice(i, WSRC.indexOf('\n}\n', i) + 3), X); }
  const me = { x: 32016, y: 32016 }, KO = { wood: '나무', stone: '돌', tree: '나무', rock: '바위', food: '곡식', ore_copper: '구리 광석' };
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' }, quarry: { ok: ['stone_hoe'], make: 'stone_hoe', act: '돌을 캘' } } };
  const NBR = [{ vid: 2, name: '나', dir: '동쪽', steps: 480, min: 4, way: true, ago: 1, item: 'wood', qty: 5, rewItem: 'food', rewQty: 30, rewN: 30, give: ['wood'] }];
  const LK = [{ name: '움집 짓기', item: '돌', left: 11, ids: ['stone'] }, { name: '움집 짓기', item: '나무', left: 6, ids: ['wood'] }];
  const V2 = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 400 * 32, y: me.y, name: '나' } };
  const plan = (o) => { const far = o.res || 10, rows = o.rows || [];
    const I = Object.assign({ state: Object.assign({ vid: 1, contrib: 0, firstDone: false }, st), greet: { vid: 1, lines: ['', '', ''], quest: null }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: (v) => V2[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: {}, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } },
      bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, fed: true, bag: { food: 3 }, nearRes: () => ({ x: me.x + far * 32, y: me.y, d: far * 32, type: 'tree' }), boardFood: () => null, fishWater: () => null, winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, tools: [{ id: 'a', type: 'axe', d: 9 }], held: 'a', myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true,
      boards: (v) => (v === 1 ? { rows, nbr: o.nbr || [], at: 10 } : null), reach: (k, it) => (k === 'ores' ? { ok: true, item: it, list: { ore_copper: { steps: 9, walk: 1, one: 30, first: 30, dug: 0 } } } : k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 480 } : k === 'vein' ? { ok: true, item: it, dir: '남쪽', steps: 12 } : null), vvLack: o.lack || [], vvNeed: o.need || null }, o.I || {});
    X.__I = I; const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { i: p.item || '', sf: p.selfFood, b: p.btn || '', use: p.use || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const S3 = [{ item: 'stone', remain: 3, qty: 3, rewQty: 3, give: ['stone'] }], W1 = [{ item: 'wood', remain: 1, qty: 1, rewQty: 3, give: ['wood'] }], HIDE = [{ item: 'hide', remain: 1, qty: 1, rewQty: 3, give: ['hide'] }], bag = (o) => ({ bag: Object.assign({ food: 3 }, o) });
  const press = (sends) => { X.sendPrimary = (m) => sends.push(m); vm.runInContext("onbNextPress('barn', { vid: 1, item: 'wood' }); onbNextPress('barn', null)", X); return sends; };
  return { none: plan({}), have: plan({ I: bag({ wood: 1 }) }), far: plan({ I: Object.assign(bag({ wood: 1 }), { nearVid: null }) }), same: plan({ rows: W1 }), slow: plan({ rows: S3.map((r) => Object.assign({}, r, { remain: 40, qty: 40 })) }), hard: plan({ rows: HIDE }), full: plan({ rows: W1, I: bag({ wood: 1 }) }), hungry: plan({ I: Object.assign(bag({}), { bodyNeed: { thirst: 0, hunger: 1, cold: 0 } }) }), home: plan({ I: { homeOwn: true } }), press: press([]) };
}
const T = {
  g: (r) => J(r.one) === J([String(r.qty), '', '', 0, true]) && r.late === '' && r.old === '' && r.nbr === String(r.qty) && J(r.anew) === '[1,1]',
  s: (r) => r.share[0] === false && r.share[1] && r.share[2] && r.share[3] === 4 && Math.abs(r.share[4] - r.rew) < 0.01 && r.share[5] === '' && r.share[6] === '',
  b: (r) => r.w.at === '10' && r.w.c === 0 && r.w.lot === 1 && /대가는 없습니다\. 광산1 마을 어귀 빈터에 내 터를 잡을 수 있습니다\./.test(r.w.t) && J(r.again) === '[0,false]' && r.s === '10' && r.nbr === '00' && r.berry === '00' && r.st,
  c: (q) => /^곳간에 넣을 나무/.test(q.none.i) && J(q.none.use) === '{"wood":1}' && q.have.b === 'barn' && /^곳간에 나무 넣기/.test(q.far.i) && q.far.b === '' && /^곳간에/.test(q.slow.i) && /^곳간에/.test(q.hard.i) && !/곳간/.test(q.full.i) && !/곳간/.test(q.hungry.i) && !/곳간/.test(q.home.i),
  d: (q) => !/곳간/.test(q.same.i),
};
console.log('\n=== 자정에 거둬진 부탁 하루 더 · 곳간에 하나로 빈터 (T2506) ===');
const R = grace(ESRC), B = barn(OSRC, '1'), B0 = barn(OSRC), Q = client(LSRC, { need: 1, siteLot: 1, giveLot: 1 }), Q0 = client(LSRC, { need: 1, siteLot: 1 });
ok(R.qty > 4 && R.txt && R.off[0] === '' && R.off[1] === false, '㉠ 끔 — 거둔 부탁은 안 보이고 못 냄 · 사람을 알려 줘도 게시판 줄이 같음', J(R.off));
ok(T.g(R), '㉡ 켬 1 — 들은 사람만 · 다음 자정까지 · 이틀 전에 들은 사람은 아님 · 이웃 게시판으로 들어도 · 새로 걸리면 새 부탁', J([R.one, R.late, R.old, R.nbr, R.anew]));
ok(T.s(R), '㉡ 여럿이 내도 남은 몫 하나 — 넘친 것은 가방에 · 삯 합 = 처음 약속 · 저장 줄을 안 만듦', J([R.qty, R.rew, R.share]));
ok(J(R.two) === J([true, '', String(R.qty - 3)]), '㉢ 켬 2 — 조금이라도 낸 사람만 · 남은 몫', J(R.two));
ok(J(R.poor) === '[false,true,true]' && R.off[2] === 'stock' && R.why === 'nopay filled', '㉣ 삯을 못 갚는 마을은 거절 · 물건은 가방에 · 거둔 까닭 글자', J([R.poor, R.off[2], R.why]));
ok(T.b(B), '㉤ 켬 — 시작 마을 곳간에 나무 · 돌 하나면 빈터 · 기여 0 · 말 한 통 · 이웃 마을 · 베리는 안 엶', J(B));
ok(B0.w.at === '00' && B0.w.lot === 0 && /대가는 없습니다\.$/.test(B0.w.t) && !B0.st, '㉤ 끔 = 종전 글 · 상태에 새 칸 없음', J(B0.w));
ok(T.c(Q) && T.d(Q), '㉥ 칸 — 할 일이 없거나 느리거나 못 대는 부탁이면 곳간 · 같은 나무 부탁 · 다 든 부탁 · 배고픔 · 집 선 사람은 종전', J([Q.none.i, Q.have.i, Q.slow.i, Q.hard.i, Q.same.i, Q.full.i, Q.hungry.i]));
ok(J(Q.press) === J([{ type: 'village_donate', vid: 1, want: { wood: 1 } }]), '㉥ 단추는 하나만 넣는다', J(Q.press));
ok(!/곳간/.test(J([Q0.none, Q0.have, Q0.far, Q0.slow, Q0.hard])), '㉥ 끔 — 서버가 칸을 안 실으면 곳간 걸음 없음', Q0.none.i);
console.log('\n미끼');
const sw = (src, a, b, run) => { const s = LB.swap(src, a, b); return { n: s.n, r: s.n === 1 ? run(s.src) : null }; };
const b1 = sw(ESRC, 'if (k === _askDay) who.add(p);', 'who.add(p);', grace), b2 = sw(ESRC, 'if (g.day < day) s.grace.delete(item);', ';', grace), b3 = sw(ESRC, 'if (g.who.has(id) && ', 'if (', grace);
const b4 = sw(OSRC, '(stateOf(player.playerId).start_vid | 0) === (vid | 0) ? n : null', 'true ? n : null', (s) => barn(s, '1')), b5 = sw(OSRC, '!((taken.wood | 0) >= 1 || (taken.stone | 0) >= 1)', 'false', (s) => barn(s, '1')), b6 = sw(LSRC, 'if (F && F.sec <= B.sec + ', 'if (false && F.sec <= B.sec + ', (s) => client(s, { need: 1, siteLot: 1, giveLot: 1 }));
ok(b1.n === 1 && !T.g(b1.r) && b1.r.old !== '', '미끼 ㉠ 들은 날을 안 봄 → ㉡ 빨강', `바꾼 자리 ${b1.n}`);
ok(b2.n === 1 && !T.g(b2.r) && b2.r.late !== '', '미끼 ㉡ 다음 자정에 안 지움 → ㉡ 빨강', `바꾼 자리 ${b2.n}`);
ok(b3.n === 1 && !T.g(b3.r) && b3.r.one[1] !== '', '미끼 ㉢ 사람을 안 가림 → ㉡ 빨강', `바꾼 자리 ${b3.n}`);
ok(b4.n === 1 && !T.b(b4.r) && b4.r.nbr === '10', '미끼 ㉣ 이웃 마을 곳간도 엶 → ㉤ 빨강', `바꾼 자리 ${b4.n}`);
ok(b5.n === 1 && !T.b(b5.r) && b5.r.berry === '10', '미끼 ㉤ 아무 물건이나 엶 → ㉤ 빨강', `바꾼 자리 ${b5.n}`);
ok(b6.n === 1 && !T.d(b6.r), '미끼 ㉥ 부탁과 안 견줌 → ㉥ 빨강', `바꾼 자리 ${b6.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
