#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2442-lot-one.js — 어느 마을 부탁이든 하나, 또는 집터 재료 한 번이면 빈터 권리가 열린다 (T2442) ===
// ★왜 [지시 T2442 · 재민 판정 139] 시작 마을에 부탁이 없는 손님은 이웃 부탁 · 단계 재료를 합쳐 셋을 채워야 했다. 60분 판 열두 손님 가운데 둘이 하나만 채우고 끝났다.
// 서버(대본 · 존의 재료 문 · 곳간 문 · 제품 글자 그대로 · 존 0) · 클라 칸(vm):
//   ㉠ 이웃 마을 부탁 하나 → 시작 마을 빈터만 열림 · 말은 한 통 · 시작 마을 이름 · 기여 1
//   ㉡ 재료 한 번(단계 안 참) → 열림 · 기여 0 · 알림에 빈터 · 단계를 채우면 기여 1 · 거절된 재료 · 곳간에 넣기는 안 열림
//   ㉢ 부탁을 이미 하나 · 둘 채워 둔 저장 손님 → 들어올 때 열림 · 말은 한 번만 · 0건이면 그대로
//   ㉣ 칸 — 재료는 한 개만 · 가방에 있으면 바로 내기 · 이웃 부탁은 "이 부탁 하나" · 재료가 이웃 마을보다 멀면 이웃 먼저 · HUD 0/1
//   ㉤ 끔(`'0'`) = 종전(셋 · 단계가 다 찬 한 번만 +1 · 종전 말 · 상태에 새 칸 없음) · 환경의 `ONB_LOT_AFTER` 가 이김
// 미끼: ㉠ 문턱을 셋으로 → ㉠ · ㉡ 단계가 다 차야 여는 종전 줄 → ㉡ · ㉢ 저장 손님을 안 엶 → ㉢ · ㉣ 칸이 단계 몫을 다 모으게 함 → ㉣ · ㉤ 재료 한 번에 기여까지 줌 → ㉡ (자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const OF = path.join(ROOT, 'server', 'onboarding.js'), OSRC = rd('server/onboarding.js'), ZSRC = rd('server/zone.js'), LSRC = rd('public/client/70-lobby.js'), WSRC = rd('public/client/52-v-village-view.js');
const V = (() => { const l = console.log, w = console.warn; console.log = console.warn = () => {}; try { return require(path.join(ROOT, 'server', 'villages.js')); } finally { console.log = l; console.warn = w; } })();
const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
const ST = [...Array(E.hutStageCount()).keys()].find((i) => (E.hutEconStage(i) || {}).stone > 0), NEED = E.hutEconStage(ST);
const ARR = Object.fromEntries([[1, '광산1', 2000], [2, '어촌2', 600]].map(([v, name, c]) => [v, { vid: v, name, kind: 'road', cx: c, cy: c, x: c * 32 + 16, y: c * 32 + 16, faceX: 1, faceY: 0, centerX: (c + 40) * 32, centerY: c * 32 }]));

// 서버 한 벌 — env = 손잡이(모듈을 올릴 때 읽는다)
function world(src, env) {
  const KEYS = ['T2442_LOT_ONE', 'ONB_LOT_AFTER'], old = KEYS.map((k) => process.env[k]), m = new Module(OF, null), out = [];
  for (const k of KEYS) { if (env && env[k] !== undefined) process.env[k] = env[k]; else delete process.env[k]; }
  m.filename = OF; m.paths = Module._nodeModulePaths(path.dirname(OF));
  try { m._compile(src, OF); } finally { KEYS.forEach((k, i) => { if (old[i] === undefined) delete process.env[k]; else process.env[k] = old[i]; }); }
  const O = m.exports, send = (ws, q) => out.push(q);
  O.init({ db: new (require('better-sqlite3'))(':memory:'), gameDay: () => 7, send, warm: false, offerJoin: () => false, joinOf: () => ({ member: null, offer: null }) });
  O.__probe.setArrivals(new Map(Object.entries(ARR).map(([k, v]) => [k | 0, v])));
  const mk = (id, contrib) => { const s = O.stateOf(id); s.start_vid = 1; s.arrived = 1; s.contrib = contrib | 0; s.hooked = contrib ? 1 : 0; O.__probe.save(id, s); return { playerId: id, pid: id, ws: {}, x: 0, y: 0, inventory: {} }; };
  const at = (p) => [1, 2].map((v) => (O.vacantLotAllows(p, ARR[v].x, ARR[v].y) ? v : 0)).join('');
  // 존의 두 문(재료 가져오기 · 곳간에 넣기) — 글자 그대로 · 곁은 빈 손
  const cut = (a, b) => { const i = ZSRC.indexOf(`function ${a}(`); return ZSRC.slice(i, ZSRC.indexOf(b, i)); };
  const vils = {}; const vil = (v) => vils[v] || (vils[v] = { dbId: v, name: ARR[v].name, _site: { stage: ST, mat: {} }, econ: { storage: {} } });
  const nop = () => {}, X = vm.createContext({ Math, Number, Object, JSON, console, Onboarding: O, send, Lots: { isLot: () => false }, Carry: { takeKg: nop, reconcile: nop }, savePlayer: nop, sendInventory: nop, _spoiledGuardItems: () => null, _unitsOfFor: () => ((it, q) => q), ITEM_LABEL_SERVER: { wood: '나무', stone: '돌' },
    T769: true, T725_HALL: false, T1132_HALL_VIEW: true, T2042_DOOR_DEBT: false, _t732DoorBegin: () => null, _t732DoorEnd: nop, SimVillages: { villageWithdrawGate: (v) => ({ vil: vil(v) }), playerSiteGive: V.playerSiteGive, playerVillageDeposit: V.playerVillageDeposit, playerVillageDepositMap: V.playerVillageDepositMap, playerVillageInventory: () => null } });
  vm.runInContext(cut('tryVillageSiteGive', '\n// ═══') + cut('tryVillageDeposit', '\n// ★★[T769] 기부 문'), X);
  const put = (p, item, n, v) => { p.inventory[item] = n; out.length = 0; X.__a = [p, v || 1, { [item]: n }]; vm.runInContext('tryVillageSiteGive(__a[0], __a[1], __a[2])', X); return out.map((q) => q.text || '').join(''); };
  const hall = (p, item, n) => { p.inventory[item] = n; X.__a = [p, { [item]: n }, vil(1)]; vm.runInContext('tryVillageDeposit(__a[0], null, __a[1], __a[2])', X); return p.inventory[item]; };
  const ask = (p, v) => { out.length = 0; O.onDeliver(p, { ok: true, done: true, req: { item: 'wood' } }, v); return out.filter((q) => q.type === 'onboarding_quest'); };
  const enter = (p) => { out.length = 0; O.handleMsg(p, { type: 'onboarding_state' }); return out.filter((q) => q.kind === 'lot').length; };
  const c = (p) => O.stateOf(p.playerId).contrib | 0, r = {};
  { const p = mk('n'); const q = ask(p, 2); r.nbr = { at: at(p), c: c(p), n: q.length, say: q.map((z) => z.lines.join(' ')).join(' / '), again: ask(p, 2).length }; }
  { const p = mk('m'); const t = put(p, 'wood', 1), a = at(p), c0 = c(p), say = out.filter((q) => q.kind === 'lot').map((q) => q.lines.join(' ')).join(' / ');
    const t2 = put(p, 'wood', NEED.wood - 1) + put(p, 'stone', Math.ceil(NEED.stone)); r.mat = { at: a, c: c0, t, say, full: c(p), t2 }; }
  { const p = mk('x'), t = put(p, 'berry', 3); r.no = { at: at(p), t }; }
  { const p = mk('e'), t = put(p, 'wood', 1, 2), say = out.filter((q) => q.kind === 'lot').map((q) => q.lines.join(' ')).join(''); r.nbrMat = { at: at(p), t, say }; }
  { const p = mk('h'), left = hall(p, 'wood', 5); r.hall = { at: at(p), left, c: c(p) }; }
  r.saved = [0, 1, 2].map((k) => { const p = mk('s' + k, k); return [enter(p), enter(p), at(p), c(p)].join(); });
  const S = O.publicState('n'); r.st = { need: S.need, siteLot: S.siteLot, has: 'siteLot' in S };
  return r;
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
    X.__I = I; const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { i: p.item || '', sf: p.selfFood, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const ORE = [{ item: 'ore_copper', remain: 1, qty: 1, rewQty: 3, give: ['ore_copper'] }], HAVE = { name: '움집 짓기', item: '나무', have: 0, need: 6 };
  X.__s = Object.assign({ contrib: 0 }, st); vm.runInContext('onbState = __s; onbHudLine()', X);
  return { mat: plan({ lack: LK, nbr: NBR }), give: plan({ lack: LK, need: HAVE, I: { bag: { food: 3, wood: 1 } } }), giveOre: plan({ rows: ORE, lack: LK, need: HAVE, I: { bag: { food: 3, wood: 1 } } }), trip: plan({ nbr: NBR }), far: plan({ lack: LK, nbr: NBR, res: 300 }), open: plan({ I: { vvOpenFor: null } }), hud: HUD.textContent };
}
const T = {
  a: (r) => r.nbr.at === '10' && r.nbr.c === 1 && r.nbr.n === 1 && /광산1 마을 어귀 빈터/.test(r.nbr.say) && !/며칠/.test(r.nbr.say) && r.nbr.again === 0,
  b: (r) => r.mat.at === '10' && r.mat.c === 0 && /어귀 빈터에 내 터/.test(r.mat.t) && /광산1 마을 어귀 빈터/.test(r.mat.say) && r.mat.full === 1 && !/빈터/.test(r.mat.t2),
  c: (r) => r.saved.join(' ') === '0,0,00,0 1,0,10,1 1,0,10,2',
  d: (q) => q.mat.i === '마을 재료 — 나무 1개' && /한 번만 보태면 촌장이 빈터를 내어 줍니다/.test(q.mat.t),
};
const R = world(OSRC), Q = client(LSRC, { need: 1, siteLot: 1 });
console.log('\n=== 어느 마을 부탁이든 하나 · 재료 한 번이면 빈터 (T2442) ===');
ok(T.a(R), '㉠ 이웃 마을 부탁 하나 — 시작 마을 빈터만 열림(이웃 어귀는 아님) · 말 한 통 · 기여 1 · 둘째 부탁에는 말 없음', JSON.stringify(R.nbr));
ok(T.b(R), '㉡ 재료 한 번(단계 안 참) — 열림 · 기여 0 · 단계를 다 채우면 그때 기여 1 · 빈터 말은 한 번', JSON.stringify(R.mat));
ok(R.no.at === '00' && !/빈터/.test(R.no.t) && R.hall.at === '00' && R.hall.left === 0 && R.hall.c === 0, '㉡ 거절된 재료 · 곳간에 넣기(받아들여짐)는 안 엶', JSON.stringify([R.no, R.hall]));
ok(R.nbrMat.at === '10' && /어촌2 집터/.test(R.nbrMat.t) && /광산1 마을 어귀 빈터/.test(R.nbrMat.t) && /광산1 마을 어귀 빈터/.test(R.nbrMat.say), '㉡ 이웃 마을 집터에 낸 재료 — 여는 것은 시작 마을 빈터 · 이름으로 말함', R.nbrMat.t);
ok(T.c(R), '㉢ 저장 손님(0 · 1 · 2건) — 1건부터 들어올 때 열림 · 말은 한 번 · 기여 그대로', R.saved.join(' '));
ok(T.d(Q) && !/이번 단계/.test(Q.mat.t), '㉣ 마을 재료는 한 개만 · 연장이 있는 쪽(나무)부터 · 까닭 한 줄', Q.mat.t);
ok(Q.give.sf === 'give' && Q.giveOre.sf === 'give' && /구리 광석 부탁은 그 뒤에/.test(Q.giveOre.t) && !/갚는 것은 없습니다/.test(Q.give.t), '㉣ 가방에 낼 재료가 있으면 바로 내기(광석 부탁이 걸려 있어도)', Q.give.t);
ok(/^이웃 마을 부탁/.test(Q.trip.i) && /이 부탁 하나를 채우면 처음 들어간 마을 촌장이 빈터/.test(Q.trip.t) && /^이웃 마을 부탁/.test(Q.far.i), '㉣ 집터가 없으면 이웃 부탁 하나 · 재료가 이웃 마을보다 멀면(300 + 300 ↔ 480걸음) 이웃 먼저', `${Q.trip.t} · ${Q.far.i}`);
ok(/어느 마을 부탁이든 하나를 채우면/.test(Q.open.t) && /의뢰 0\/1/.test(Q.hud), '㉣ 마을 창 열기 칸의 말 · HUD 의뢰 0/1', `${Q.open.t} · ${Q.hud}`);
const F = world(OSRC, { T2442_LOT_ONE: '0' }), FQ = client(LSRC, { need: 3 }), N3 = world(OSRC, { ONB_LOT_AFTER: '3' });
ok(F.nbr.at === '00' && /며칠 일손을 보태면/.test(F.nbr.say) && F.mat.at === '00' && F.mat.c === 0 && !/빈터/.test(F.mat.t) && F.mat.full === 1 && F.saved.join(' ') === '0,0,00,0 0,0,00,1 0,0,00,2' && F.st.need === 3 && !F.st.has, '㉤ 끔 — 하나로 안 열림 · 종전 말 · 단계를 다 채운 한 번만 기여 · 상태 칸 종전', JSON.stringify([F.nbr, F.st]));
ok(FQ.mat.i === '마을 재료 — 돌 모으기' && /돌 11개가 모자랍니다/.test(FQ.mat.t) && /3번 더 하면/.test(FQ.mat.t), '㉤ 끔 — 칸도 종전 글(단계 몫 · 3번 더)', FQ.mat.t);
ok(N3.nbr.at === '00' && N3.mat.at === '10' && N3.st.need === 3 && R.st.need === 1 && R.st.siteLot === 1, '㉤ 환경의 `ONB_LOT_AFTER=3` 이 부탁 문턱을 이김(재료 한 번은 그대로)', JSON.stringify([N3.st, R.st]));
console.log('\n미끼');
const sb = (a, b) => { const s = LB.swap(OSRC, a, b); return { n: s.n, r: s.n === 1 ? world(s.src) : null }; };
const b1 = sb('T2442 ? 1 : 3', '3'), b2 = sb('(one || (s.contrib | 0) >= CFG.LOT_AFTER)', '(s.contrib | 0) >= CFG.LOT_AFTER'), b3 = sb('    _lotCatchUp(player);', '    '), b5 = sb('  if (done) s.contrib = (s.contrib | 0) + 1;\n  const a', '  s.contrib = (s.contrib | 0) + 1;\n  const a');
const s4 = LB.swap(LSRC, '  if (onbSiteLot(I, I.state)) return onbMatOne(I, K);', ''), b4 = s4.n === 1 ? client(s4.src, { need: 1, siteLot: 1 }) : null;
ok(b1.n === 1 && !T.a(b1.r), '미끼 ㉠ 문턱을 셋으로 되돌림 → ㉠ 빨강', `바꾼 자리 ${b1.n}`);
ok(b2.n === 1 && !T.b(b2.r) && T.a(b2.r), '미끼 ㉡ 단계가 다 차야 열리는 종전 줄 → ㉡ 만 빨강', `바꾼 자리 ${b2.n}`);
ok(b3.n === 1 && !T.c(b3.r) && T.a(b3.r), '미끼 ㉢ 저장 손님을 안 엶 → ㉢ 만 빨강', `바꾼 자리 ${b3.n}`);
ok(s4.n === 1 && !T.d(b4), '미끼 ㉣ 칸이 단계 몫을 다 모으게 함 → ㉣ 빨강', `바꾼 자리 ${s4.n}`);
ok(b5.n === 1 && !T.b(b5.r), '미끼 ㉤ 단계가 안 찬 한 번에도 기여를 줌 → ㉡ 빨강', `바꾼 자리 ${b5.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
