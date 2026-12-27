#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2418-bake-idle.js — 굽는 동안 할 일 · 집터에 둔 재료를 그 수만 줍는 단추 (T2418) ===
// ★왜 [지시 T2418 · 보고/T2409 3절] 한 마리 굽는 20초마다 칸이 "다 되면 받기를 누르십시오"만 말해 손님이 불 곁에 73분 섰다.
//   집 재료 줄은 "나무 n개"라면서 더미째 끄는 길을 가르쳤다.
// 진짜 존(아이 · 마을 없는 새 세계 · 진짜 쪽지 처리):
//   ① 셋을 걸고 멀리 떠남 — 남이 받기를 눌러도 못 받음 · 오래 지나도 셋 다 그대로 · 주인이 돌아오면 한 번에 셋 · 한 불에 다섯까지 · 하나씩 익는다
// 클라(vm · 제품 글자):
//   ② 갔다 오는 걷는 초 + 거기서 일하는 초가 다 익을 때까지 남은 초 안인 물가 → 더 낚기(안 붙었으면 물가로) · 한 걸음 더 멀면 아님 · 짐이 무거워 느리면 가까운 데까지 · 여럿 걸어 남은 초가 길면 먼 데도 · 하루치가 찼으면 아님
//   ③ 물가가 없으면 다음 연장 재료(자갈 · 풀 · 잔가지) · 다 있으면 종전 글 · 다녀올 수 없는 것은 안 시킴 · 서버 답(잔가지)도 같은 문턱
//   ④ 나섰으면 남은 것이 익는 동안 이어 하고 · 다 익으면 받으러(던져 둔 줄이 있으면 그 줄만 채고) · 불 곁이면 익은 것부터 받기 · 배고픔 3단계면 첫 것이 익자마자 · 더 걸 것이 있으면 걸기부터
//   ⑤ 추워서 불 곁에 머무는 손님은 안 보냄 · 안 추우면 보냄 · 집 있는 손님 칸도 같음 · 둔 곡식과의 견줌은 종전 값
//   ⑥ 대기열 쪽지에서 남은 수 · 남은 초를 셈
//   ⑦ 집 재료 줄 — 그 수만(짐 한도 · 더미 수까지 · 적어도 하나) · 단추가 그 수를 보냄 · 멀면 단추 없음 · 다른 단추가 있으면 가방 길
//   ⑧ 줍기 손 닿는 거리 = 서버 값
// 미끼: ㉠ 굽는 동안 할 일을 안 냄 → ② · ㉢ 문턱을 안 봄 → ② · ㉡ 재료 줍기가 짐 한도를 안 봄 → ⑦ · ㉣ 제 불이 있으면 화덕 곁을 안 봄 → ⑤
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;

if (process.env.T2418_CHILD) {
  const TMP = path.join(require('./lib-tmp').dir('t2418'), `w-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46151)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 함수를 내는 줄만 더한다(제품 0줄)
  M.prototype._compile = function (src, f) { if (f === zf) src += '\nmodule.exports.__t2418 = { msg: handlePlayerInput, buildings, Facility };\n'; return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const now0 = Date.now; let skew = 0; Date.now = () => now0() + skew;
  const T = require(zf).__t2418, at = { x: 32016, y: 32016 }, o = {};
  const man = (id) => { const say = []; return { say, pid: id, playerId: id, name: id, ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'notice') say.push(m.text); } }, x: at.x, y: at.y, floor: 0, inventory: {}, lots: {}, equipment: [], equipSlots: {}, toolItems: [], dishes: [], oreCarry: {}, oreLedger: {}, craftSkill: {}, hunger: 40, thirst: 100, hp: 60, maxHp: 100, persistent: false }; };
  try {
    const CR = require(path.join(ROOT, 'server/fish-grill.js')).cookMap(), id = Object.keys(CR).find((k) => CR[k].forItem === 'crucian'), dish = Object.keys(CR[id].produces)[0];
    const b = { id: 'f1', type: 'campfire', x: at.x + 32, y: at.y, floor: 0, ownerId: 'anon_me', data: {} }; T.buildings.set('f1', b);
    const me = man('anon_me'), you = man('anon_you'); me.inventory.crucian = 7;
    const cook = () => T.msg(me, J({ type: 'cook', recipe: id })), take = (p) => T.msg(p, J({ type: 'craft_collect', buildingId: 'f1' }));
    for (let i = 0; i < 3; i++) cook();
    const q = T.Facility.view(b, Date.now()); o.q = [q.length, q.map((j) => Math.round((j.doneAt - q[0].doneAt) / T.Facility.CRAFT_MS.cook))];
    me.x += 32 * 300; skew += 3600e3; take(you); o.you = [you.inventory[dish] || 0, T.Facility.view(b, Date.now()).length];
    take(me); o.far = me.inventory[dish] || 0; me.x = at.x; take(me); o.back = [me.inventory[dish] || 0, T.Facility.view(b, Date.now()).length];
    me.inventory.crucian = 7; for (let i = 0; i < 7; i++) cook(); o.max = [T.Facility.view(b, Date.now()).length, me.inventory.crucian];
  } catch (e) { o.err = String(e && e.stack).slice(0, 500); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(o) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const zone = () => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2418_CHILD: '1' }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) || '답 없음' }); });
});
const LSRC = rd('public/client/70-lobby.js'), cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const FG = require(path.join(ROOT, 'server/fish-grill.js')), CR = FG.cookMap(), KO = FG.labelMap(), CRU = require(path.join(ROOT, 'server/stone-uses.js')).CRUDE_TOOLS;
const CELL = 32, FIRE = { x: 32016, y: 32016 };

function client(src) {
  const sent = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: FIRE.x, y: FIRE.y },
    setTimeout: (f) => f(), showNotice() {}, localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(JSON.parse(J(m))), myPlayerId: 'me', foodEffects: {}, CL_BUILDING_SIZE: CELL, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const ko = Object.assign({ crucian: '붕어', twig: '잔가지', fiber: '풀', pebble: '자갈', berry_bush: '덤불', rock: '바위', wood: '나무', crude_rod: '막대 낚싯대' }, KO);
  const V = { chop: { act: '벨', make: 'crude_axe', ok: ['axe', 'crude_axe'] }, mine: { act: '캘', make: 'crude_pick', ok: ['pickaxe', 'crude_pick'] } };
  const st = (n) => ({ x: FIRE.x + n * CELL, y: FIRE.y });   // 불에서 n걸음
  const rods = (n) => Array.from({ length: n }, (_, i) => ({ id: 'r' + i, type: 'crude_rod', d: 25 }));
  const inp = (o) => { const me = st(o.me == null ? 1 : o.me), W = o.water;
    return Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10,
      foodFx: { food: { hunger: 50 }, grilled_crucian: { hunger: 3.4 } }, toolCfg: { verbs: V, via: {}, bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] } }, bodyNeed: { thirst: 0, cold: 0, hunger: 2 }, hunger: 26, fed: true, bag: {}, boardFood: () => null,
      nearRes: (ts) => { const c = (o.res || []).filter((r) => ts.indexOf(r[0]) >= 0).map((r) => ({ type: r[0], x: st(r[1]).x, y: st(r[1]).y, d: Math.abs(st(r[1]).x - me.x) })).sort((a, b) => a.d - b.d); return c[0] || null; },
      recipes: Object.assign({ crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, CRU), cookRecipes: CR, tools: rods(1), held: 'r0', winterOff: true, lineCut: () => false, cookHere: (o.me == null ? 1 : o.me) <= 3,
      fishWater: () => (W == null ? null : Math.abs((o.me == null ? 1 : o.me) - W) <= 1 ? { adj: true } : { x: st(W).x, y: st(W).y, d: Math.abs(st(W).x - me.x) }),
      fishPile: { st: 2, go: false, drain: 50 / 1440, sps: 2, cookSec: 20, fishSec: 12 }, cookJob: Object.assign({ label: '구운 붕어', done: false, near: (o.me == null ? 1 : o.me) <= 3, n: 1, h: 3.4, left: 1, sec: 20, at: FIRE }, o.job || {}),
      reach: (k) => (k === 'food' ? { ok: false } : (o.reach || {})[k] || null) }, o.I || {}); };
  const out = (p) => (p ? { i: p.item, sf: p.selfFood || '', to: p.target ? Math.round((p.target.x - FIRE.x) / CELL) : null, btn: p.btn || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { i: '', sf: '', t: '' });
  const plan = (o) => { X.__I = inp(o); return out(vm.runInContext('onbNextPlan(__I)', X)); }, r = {};
  r.fish = plan({ water: 2 }); r.go = plan({ water: 8 }); r.wet = plan({ water: 9, me: 8 }); r.far = plan({ water: 9 }); r.edge = plan({ water: 8 });
  const slow = { fishPile: { st: 2, go: false, drain: 50 / 1440, sps: 1, cookSec: 20, fishSec: 0 } }; r.slow = [plan({ water: 6, I: slow }), plan({ water: 7, I: slow })]; r.batch = [plan({ water: 48, job: { n: 3, left: 3, sec: 60 } }), plan({ water: 58, job: { n: 3, left: 3, sec: 60 } })]; r.full = plan({ water: 2, job: { h: 60 } });
  const none = { recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, bag: { twig: 1, fiber: 2 }, tools: rods(1).concat([{ id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }]) };
  r.mat = plan({ res: [['berry_bush', 6]] }); r.peb = plan({ res: [['rock', 4]], I: { bag: { twig: 1, fiber: 2 } } }); r.off = plan({ res: [['berry_bush', 13]] }); r.none = plan({ res: [['berry_bush', 6], ['rock', 4]], I: none });
  r.ask = plan({ reach: { twig: { ok: true, dir: '북쪽', steps: 8, x: FIRE.x, y: FIRE.y } } }); r.askFar = plan({ reach: { twig: { ok: true, dir: '북쪽', steps: 30, x: FIRE.x, y: FIRE.y } } }); r.askOld = plan({ reach: { twig: { ok: true, here: true, steps: 1, x: FIRE.x + 58 * CELL, y: FIRE.y } } });
  const some = { done: true, left: 2, n: 3 }, late = { me: 12, water: 20, job: { sec: 5 } };
  r.late = [plan(late), plan(Object.assign({ I: { bakeGo: 'fish' } }, late)), plan(Object.assign({ I: { bakeGo: 'twig' } }, late))];
  r.rod = [plan({ water: 58, job: { n: 4, left: 4, sec: 80 }, I: { tools: [], bag: { twig: 1, fiber: 2 } } }), plan({ water: 58, job: { n: 4, left: 4, sec: 50 }, I: { bakeGo: 'rod', held: null } }), plan({ water: 58, job: { n: 4, left: 4, sec: 50 }, I: { bakeGo: 'rod' } }), plan({ water: 58, job: { n: 4, left: 4, sec: 72 }, I: { bakeGo: 'rod' } })];
  r.tail = [plan({ me: 9, water: 10, job: { done: true, left: 0, n: 3, sec: 0 }, I: { bakeGo: 'fish', lineOut: true } }), plan({ me: 9, water: 10, job: { done: true, left: 0, n: 3, sec: 0 }, I: { bakeGo: 'fish' } })];
  r.stay = plan({ me: 9, water: 10, job: some }); r.ripe = plan({ me: 9, water: 10, job: { done: true, left: 0, n: 3 } }); r.here = plan({ water: 2, job: some }); r.st3 = plan({ me: 9, water: 10, job: some, I: { bodyNeed: { thirst: 0, cold: 0, hunger: 3 } } });
  r.more = plan({ water: 2, I: { bag: { crucian: 2 } } });
  const F = { x: FIRE.x, y: FIRE.y, lit: true }, quiet = { greet: { vid: 1, lines: ['', ''], quest: null }, myFire: F, day: false, winterOff: false, hunger: 45 };
  r.cold = plan({ water: 2, I: Object.assign({}, quiet, { bodyNeed: { thirst: 0, cold: 1, hunger: 1 } }) }); r.cold2 = plan({ water: 5, I: { bodyNeed: { thirst: 0, cold: 2, hunger: 1 }, litFire: () => F } });
  r.warm = plan({ water: 5, I: Object.assign({}, quiet, { bodyNeed: { thirst: 0, cold: 0, hunger: 1 } }) });
  r.soft = plan({ res: [['berry_bush', 6]], I: Object.assign({}, quiet, { need: { craft: 'crude_pick' }, needSoft: true, bodyNeed: { thirst: 0, cold: 0, hunger: 1 } }) });
  r.backTo = [plan({ me: 9 }), plan({ me: 9, I: Object.assign({}, quiet, { homeOwn: true, bodyNeed: { thirst: 0, cold: 0, hunger: 1 } }) }), plan({ me: 1 })];
  r.home = plan({ water: 5, I: Object.assign({}, quiet, { homeOwn: true, bodyNeed: { thirst: 0, cold: 0, hunger: 1 } }) });
  // ⑤-2 마을 화덕 곁 — 제 모닥불이 94걸음 밖에서 타고 있음(평소 칸 `onbSelfFoodPlan`)
  const self = (cut, here, d) => { X.__I = inp({ I: { selfAll: true, myFire: { x: FIRE.x + d * CELL, y: FIRE.y, lit: true }, lineCut: () => cut, cookHere: here, cookJob: null, bag: { crucian: 1 }, day: true, reach: () => ({ ok: true, bk: '화덕', dir: '북쪽', steps: 1, x: FIRE.x, y: FIRE.y }) } });
    return out(vm.runInContext('onbSelfFoodPlan(__I, (k) => ({ k }))', X)); };
  r.hearth = [self(false, true, 94), self(true, true, 94), self(false, false, 94), self(false, true, 2)];
  X.__I = inp({ water: 5 }); r.sec = vm.runInContext("onbNewFoodSec(__I, onbBodyPlan(__I, (k) => ({ k })), 10)", X);
  // ⑥
  X.cookRecipes = CR; X.srvNow = () => 1000; X.myFacility = { near: null, queue: [{ bid: 'f1', x: 1, y: 2, jobs: [{ kind: 'cook', label: '구운 붕어', done: true, doneAt: 900 }, { kind: 'cook', label: '구운 붕어', doneAt: 950, leftMs: 5 }, { kind: 'cook', label: '구운 붕어', doneAt: 2000, leftMs: 1000 }] }] };
  r.job = (({ left, n, done, sec }) => [left, n, done, sec])(vm.runInContext('onbCookJob(null)', X));
  // ⑥-2 불에서 1,200 px 밖 — 쪽지에 그 불이 없어도 나선 동안은 이어 봄
  { let now = 1000; const at = (n) => { X.myAbsPredicted = { x: FIRE.x + n * CELL, y: FIRE.y }; }, see = () => { const q = vm.runInContext("typeof onbCookSeen === 'function' ? onbCookSeen({ meta: {} }) : null", X); return q ? [q.left, Math.round(q.sec), q.done, q.near] : null; };
    const Q = [{ bid: 'f1', x: FIRE.x, y: FIRE.y, jobs: [{ kind: 'cook', label: '구운 붕어', doneAt: 61000 }] }], go = (v) => vm.runInContext(`onbBakeGo = ${v}`, X), run = (v) => { now = 1000; go("null"); X.myFacility = { near: { bid: 'f1' }, queue: Q }; at(0); see(); go(v); see(); X.myFacility = { near: null, queue: [] }; };
    X.srvNow = () => now; const o = r.mem = {};
    run("'fish'"); at(48); now = 31000; o.out = see(); now = 70000; go('null'); o.ripe = see(); at(20); o.gone = see(); at(48); o.forgot = see(); run('null'); at(48); o.idle = see(); }
  // ⑦
  const c = { claims: new Map([['c', { ownerPid: 'me', kind: 'personal', x: 32000, y: 32000, w: 96, h: 96 }]]), buildings: new Map(), meta: {}, groundItems: new Map([['g1', { id: 'g1', x: 32050, y: 32050, item: 'wood', count: 40 }], ['g2', { id: 'g2', x: 33000, y: 32050, item: 'wood', count: 5 }]]) };
  X.__c = c;
  const lot = (o) => { if (o.count) c.groundItems.get('g1').count = o.count; const me = { x: FIRE.x + (o.dx || 0), y: FIRE.y }; X.myAbsPredicted = me; X.__p = Object.assign({ stage: 'build', item: '움집 짓기', guide: [''], use: { wood: 6 } }, o.p || {});
    X.__I = { me, off: { x: 0, y: 0 }, itemKo: (k) => ko[k] || k, weights: { wood: 4 }, bag: { wood: 1 }, lotFloor: { half: 2.5 }, myLotFloor: vm.runInContext('onbMyLotFloor(__c)', X), carry: Object.assign({ kg: 4, cap: 25, mv: 1 }, o.C || {}) };
    sent.length = 0;
    const has = vm.runInContext("typeof onbLotBtn === 'function'", X); if (has) vm.runInContext('onbLotBtn(__I, __p)', X);
    if (X.__p.btn === 'stash') vm.runInContext('onbNextPress(__p.btn, __p.stashLot)', X); return { btn: X.__p.btn || null, lab: X.__p.btnLabel || '', sent: J(sent), t: vm.runInContext('onbCarryLine(__I, __p)', X) }; };
  r.lot = lot({}); r.cap = [lot({ C: { kg: 13 } }), lot({ C: { kg: 60, mv: 0.7 } })]; r.lotFar = lot({ dx: 400 }); r.lotBtn = lot({ p: { btn: 'hut' } }); r.lotNo = lot({ p: { use: { wood: 1 } } }); r.few = lot({ count: 2 });
  r.R = vm.runInContext("typeof ONB_PICK_R === 'number' ? ONB_PICK_R : 0", X);
  return r;
}
const NOSTAND = /다 되면 받기를 누르십시오/, HEAD = /불에 구운 붕어를 걸어 두었습니다\. 곁을 떠나도 타지 않고 남이 받아 갈 수 없습니다\. 다 익을 동안 /;
const T = {
  fish: (r) => r.fish.sf === 'fish' && HEAD.test(r.fish.t) && /더 낚으십시오\. \[Shift F\] 키로 낚싯줄을/.test(r.fish.t) && !NOSTAND.test(r.fish.t) && r.go.sf === 'water' && r.go.to === 8 && r.wet.sf === 'fish',
  edge: (r) => r.edge.sf === 'water' && r.far.sf === 'cooking' && r.slow[0].sf === 'water' && r.slow[1].sf === 'cooking' && r.batch[0].sf === 'water' && r.batch[1].sf === 'cooking',
  hearth: (r) => r.hearth.slice(0, 2).every((q) => q.sf === 'cook' && q.to === null && /불 곁입니다\. .*만들기를 누르십시오/.test(q.t)),
  cap: (r) => J(r.cap.map((x) => x.lab)) === J(['나무 3개 줍기', '나무 1개 줍기']),
};
const safe = (src) => { try { return client(src); } catch (e) { return { err: String(e && e.stack).slice(0, 300) }; } };
(async () => {
  const Z = await zone(), R = safe(LSRC); if (R.err) { ok(false, '클라 판', R.err); process.exit(1); }
  ok(!Z.err && J(Z.q) === '[3,[0,1,2]]' && J(Z.you) === '[0,3]' && Z.far === 0 && J(Z.back) === '[3,0]' && J(Z.max) === '[5,2]', '① 셋을 걸고 떠나 한 시간 — 남은 못 받고 · 셋 다 그대로 · 돌아와 한 번에 받음 · 하나씩 차례로 익음 · 한 불에 다섯까지(재료도 다섯만 듦)', Z.err || J(Z));
  ok(T.fish(R), '② 다녀올 수 있는 물가 — 더 낚기 · 물가로 가기', `${R.fish.t} | ${R.go.t}`);
  ok(T.edge(R), '② 문턱 = 갔다 오는 걷는 초 + 한 마리 낚는 초 ≤ 남은 초 — 20초 · 낚는 데 12초 · 1초 두 걸음이면 8걸음까지 · 1초 한 걸음(낚는 초 모름 = 9초)이면 6걸음까지 · 셋 60초면 48걸음 ○ 58걸음 ✗', J([R.edge.i, R.far.i, R.slow.map((q) => q.i), R.batch.map((q) => q.i)]));
  ok([R.far, R.full].every((q) => q.sf === 'cooking' && NOSTAND.test(q.t)), '② 9걸음 · 건 것으로 하루치가 차면 = 종전 글', J([R.far.i, R.full.i]));
  ok(R.mat.sf === 'bakeMat' && R.mat.to === 6 && HEAD.test(R.mat.t) && /막대 낚싯대에 쓸 (풀|잔가지)[을를] 모으십시오/.test(R.mat.t) && /\[E\] 키로 얻으십시오/.test(R.mat.t) && R.peb.to === 4 && /조잡한 돌도끼에 쓸 자갈을/.test(R.peb.t), '③ 물가가 없으면 다음 연장 재료', `${R.mat.t} | ${R.peb.t}`);
  ok([R.off, R.none, R.askFar].every((q) => q.sf === 'cooking') && R.ask.sf === 'bakeMat' && /걸어서 닿는 잔가지 자리는 북쪽으로 8걸음입니다\. 거기서 \[E\]/.test(R.ask.t), '③ 13걸음 밖(줍기 8초) · 모자란 것 없음 · 서버 답 30걸음 = 종전 글 · 8걸음이면 그 자리', `${R.ask.t} | ${J([R.off.i, R.none.i, R.askFar.i])}`);
  ok(R.rod.map((q) => q.sf).join() === 'rod,hold,cooking,water', '④ 낚싯대부터 마련하면 그동안은 이어 하고, 물가로 나설 때 남은 초를 다시 견줌', J(R.rod.map((q) => q.i)));
  ok(R.askOld.sf === 'cooking', '③ 58걸음 떨어진 데서 들은 "1걸음"은 지금 자리까지를 더해 셈 — 안 나섬', R.askOld.i);
  ok(R.stay.sf === 'fish' && R.ripe.sf === 'collect' && R.ripe.to === 0 && R.here.sf === 'collect' && R.st3.sf === 'collect' && R.more.sf === 'cook', '④ 떨어져 있으면 다 익을 때까지 이어 함 · 다 익으면 받으러 · 불 곁이면 익은 것부터 · 3단계면 바로 · 더 걸 것이 있으면 걸기', J([R.stay.i, R.ripe.i, R.here.i, R.st3.i, R.more.i]));
  ok(R.late.map((q) => q.sf).join() === 'cooking,water,cooking' && R.tail[0].sf === 'fish' && /다 구워졌습니다\. 던져 둔 줄만 채고 받으러 가십시오\. 찌가 흔들리면 \[Shift F\]/.test(R.tail[0].t) && R.tail[1].sf === 'collect', '④ 나선 일은 남은 초가 줄어도 이어 함(딴 일은 다시 견줌) · 다 익었을 때 던져 둔 줄이 있으면 그 줄까지만', J([R.late.map((q) => q.i), R.tail[0].t, R.tail[1].i]));
  ok(R.cold.sf === 'cooking' && R.cold2.sf === 'cooking' && R.warm.sf === 'water' && R.home.sf === 'water' && HEAD.test(R.home.t) && R.sec === 20, '⑤ 추워서 머무는 손님은 안 보냄 · 안 추운 밤 · 집 있는 손님은 보냄 · 둔 곡식과의 견줌은 굽는 20초 그대로', J([R.cold.i, R.cold2.i, R.warm.i, R.home.i, R.sec]));
  ok(R.soft.sf === 'bakeMat' && HEAD.test(R.soft.t) && R.soft.to === 6, '⑤ 바위 곁 맨손 줍기의 돌괭이 말이 걸려 있어도 굽는 동안 할 일이 그대로 선다', R.soft.t);
  ok(R.backTo.map((q) => q.sf).join() === 'cooking,cooking,cooking' && R.backTo.map((q) => q.to).join() === '0,0,' && /걸어 두었습니다\. .*그 불 곁으로 돌아가 다 되면 받기를/.test(R.backTo[0].t) && !/돌아가/.test(R.backTo[2].t), '⑤ 떨어져 있는데 더 시킬 일이 없으면 그 불로 돌아감 · 불 곁이면 종전 글', J(R.backTo.map((q) => [q.t, q.to])));
  ok(T.hearth(R) && R.hearth[2].to === 94 && /불 곁에 서면 모닥불 창이 열립니다/.test(R.hearth[3].t), '⑤ 마을 화덕 곁이면 제 모닥불이 멀리 타고 있어도 여기서 굽기 — 곧은 줄이 물에 끊기든 아니든 같은 글 · 화덕 곁이 아니면 제 불 쪽 · 제 불 곁이면 종전 글', J(R.hearth.map((q) => [q.to, q.t])));
  ok(J(R.job) === '[1,3,true,1]', '⑥ 대기열 셋 가운데 아직 안 익은 것 하나 · 남은 1초', J(R.job));
  const rad = (/_bldNear\(player\.x, player\.y, (\d+), true\)\) \{   \/\/ ★\[T2113\]/.exec(rd('server/zone.js')) || [])[1];
  ok(J(R.mem) === J({ out: [1, 30, false, false], ripe: [0, 0, true, false], gone: null, forgot: null, idle: null }) && LSRC.indexOf(`ONB_FIRE_SEEN = ${rad},`) > 0, '⑥ 불에서 48걸음(쪽지에 그 불이 안 실림) — 나선 손님은 남은 초를 이어 세고 다 익으면 받으러 · 돌아왔는데 없으면 잊음 · 안 나선 손님은 종전 · 거리 = 서버 값', `${J(R.mem)} ${rad}`);
  ok(R.lot.btn === 'stash' && R.lot.lab === '나무 5개 줍기' && R.lot.sent === J([{ type: 'pickup_item', giId: 'g1', amount: 5 }]) && R.lot.t === '집터에 둔 나무 5개를 가져오십시오. 아래 「나무 5개 줍기」 단추를 누르면 됩니다.' && R.few.lab === '나무 2개 줍기', '⑦ 집 재료 — 모자란 다섯만 줍는 단추 · 더미에 둘뿐이면 둘', J([R.lot, R.few.lab]));
  ok(T.cap(R) && /나누어 줍습니다/.test(R.cap[0].t), '⑦ 짐 자리 12 kg(하나 4 kg) → 셋 · 이미 넘쳤으면 하나', J(R.cap));
  ok(R.lotFar.btn === null && /그 더미 곁에 서면 줍기 단추가/.test(R.lotFar.t) && R.lotBtn.btn === 'hut' && /오른쪽 누르면 몇 개만 주울 수/.test(R.lotBtn.t) && R.lotNo.btn === null && R.lotNo.t === '' && !/끌어 오면/.test(LSRC.slice(LSRC.indexOf('function onbCarryLine('), LSRC.indexOf('function onbMyLotFloor('))), '⑦ 멀면 단추 없이 어디 서라 · 다른 단추가 있으면 가방 길 · 안 모자라면 없음', J([R.lotFar.t, R.lotBtn.t]));
  const pk = cut(rd('server/zone.js'), 'function _t2413Pick(', '\n}\n'), sr = (/if \(dist > (\d+)\)/.exec(pk + cut(rd('server/zone.js'), 'const dist = Math.hypot(gi.x - player.x, gi.y - player.y);', '{')) || [])[1];
  ok(+sr === R.R && R.R > 0, '⑧ 줍기 손 닿는 거리 = 서버 값', `${R.R} ↔ ${sr}`);
  ok(/if \(inGame\) onbLotBtn\(I, p\);/.test(LSRC), '[이음] 칸이 그 단추를 단다');
  console.log('\n미끼');
  const a = LB.swap(LSRC, "const bk0 = onbBakeStep(I, K, H, at, 0);", 'const bk0 = null;'), ra = a.n === 1 ? safe(a.src) : {};
  ok(a.n === 1 && !ra.err && !T.fish(ra) && NOSTAND.test(ra.fish.t) && T.cap(ra), '미끼 ㉠ 굽는 동안 할 일을 안 냄 → ② 빨강 — 바꾼 자리 1곳', `${a.n} ${ra.err || ra.fish.t}`);
  const b = LB.swap(LSRC, 'Math.min(fe.n, g.n, room)', 'Math.min(fe.n, g.n)'), rb = b.n === 1 ? safe(b.src) : {};
  ok(b.n === 1 && !rb.err && !T.cap(rb) && T.fish(rb), '미끼 ㉡ 재료 줍기가 짐 한도를 안 봄 → ⑦ 빨강 — 바꾼 자리 1곳', `${b.n} ${rb.err || J(rb.cap.map((x) => x.lab))}`);
  const d = LB.swap(LSRC, 'steps / sps + work(key) <= cj.sec', 'true'), rd2 = d.n === 1 ? safe(d.src) : {};
  ok(d.n === 1 && !rd2.err && !T.edge(rd2) && T.fish(rd2), '미끼 ㉢ 남은 초를 안 견줌 → ② 문턱 빨강 — 바꾼 자리 1곳', `${d.n} ${rd2.err || rd2.far.i}`);
  const e = LB.swap(LSRC, 'if (I.cookHere && !(lf && lf.d <= ONB_COOK_NEAR))', 'if (I.cookHere && !lf)'), re = e.n === 1 ? safe(e.src) : {};
  ok(e.n === 1 && !re.err && re.hearth[0].to === 94 && /화덕은 북쪽으로 1걸음/.test(re.hearth[1].t) && T.fish(re), '미끼 ㉣ 제 불이 있으면 화덕 곁을 안 봄(종전) → ⑤ 빨강 — 바꾼 자리 1곳', `${e.n} ${re.err || J(re.hearth.map((q) => q.t.slice(0, 40)))}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})();
