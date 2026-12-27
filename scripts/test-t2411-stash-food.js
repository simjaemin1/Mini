#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2411-stash-food.js — 집터 · 상자에 둔 먹을 것이 있으면 새 먹을 것보다 먼저 가져와 먹으라고 한다 (T2411) ===
// ★왜 [지시 T2411 · 보고/T2390 6절] 칸이 무거운 삯 곡식을 집터에 두고 가라 해 놓고, 배고파지면 가방만 보고 "새 먹을 것을 찾으라"(낚시 · 채집)고 했다.
// 진짜 존(아이 · 마을 없는 새 세계) — 칸 물음 `stash`:
//   ① 제 집터 바닥의 곡식 25개 → 개수 · 더미 · 방위 · 걸음(길 찾기 그대로) · 묻는 둘레 밖이면 곧은 줄(155걸음보다 작게 말하지 않음)
//   ② 상한 것 · 시든 것만이면 없음 · 섞였으면 성한 것만 셈 · 남의 집터 · 집터 밖 · 배가 안 차는 약초 · 돌 = 없음
//   ③ 제 상자 — 앞에 상한 묶음이 있으면 건너뛸 수를 싣고 그만큼 더 꺼내면 성한 셋이 든다(진짜 `tryChestTake`) · 남의 상자 = 없음
//   ④ 남이 더미를 주우면(진짜 `tryPickupItem`) 다음 답이 없음 · 날곡식은 먹으면 배가 차고 체력이 안 깎인다(진짜 먹기 — 칸 글의 근거)
// 클라 칸(vm · 제품 글자):
//   ⑤ 배고픔 칸 — 둔 곡식이 낚시보다 가까우면 가져오기(글 · 걸음) · 멀면 종전 칸과 바이트 같음 · 곁의 덤불이 빠르면 덤불
//   ⑥ 닿으면 단추 — 바닥은 `pickup_item`(먹을 만큼 — T2413) · 상자는 `chest_take`(건너뛸 수 + 셋) · 더미째 줍고 무거우면 남은 것 내려놓기
//   ⑦ 더미가 그새 없어졌으면(바닥 짐 목록에 없음) 같은 틱에 종전 칸 · 다시 물음 · 집터도 상자도 없으면 묻지 않음
//   ⑧ 가방에 먹을 것이 있으면 먹기 · 다 구운 것이 곁에 있으면 받기가 먼저 · 집 있는 손님의 먹을 것 마련도 같은 차례 · 둔 것이 없으면 종전과 바이트 같음
// 미끼: ㉠ 서버가 상한 것도 셈 → ② · ㉡ 없어진 더미의 답을 믿음 → ⑦ · ㉢ 걸음을 안 견줌 → ⑤
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
const ZB = { rot: ["if (Spoil.stageOf(f) === 'fresh') {", 'if (true) {'] };

if (process.env.T2411_CHILD) {
  const mode = process.env.T2411_CHILD, TMP = path.join(require('./lib-tmp').dir('t2411'), `w-${mode}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46111)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 함수를 내는 줄 · 마을이 아는 둘레를 켜고 끄는 한 줄만 더한다(제품 0줄)
  M.prototype._compile = function (src, f) { if (f === zf) { if (ZB[mode]) { const r = LB.swap(src, ZB[mode][0], ZB[mode][1]); baitN = r.n; src = r.src; }
    src = src.replace('function _t2262Known(x, y) {', 'function _t2262Known(x, y) { if (globalThis.__known) return 1;');
    src += '\nmodule.exports.__t2411 = { ask: _t2262Ask, tick: _t2262Tick, last: _t2262Last, claims, groundItems, buildings, pick: tryPickupItem, take: tryChestTake, drop: tryDropItem, eat: doEat, day: zoneGameDay, fx: FOOD_EFFECTS, clear: _t2262Clear };\n'; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const T = require(zf).__t2411, C = (t) => t * 32 + 16;
  let at = null;   // 서쪽으로 40칸이 곧게 트인 자리
  for (let y = 200; y < 4000 && !at; y += 37) for (let x = 200; x < 4000; x += 41) if (T.clear(C(x), C(y), C(x - 40), C(y)) && T.clear(C(x), C(y), C(x), C(y + 3)) && T.clear(C(x), C(y), C(x + 3), C(y))) { at = { x: C(x), y: C(y) }; break; }
  const got = [], man = (id, x, y) => ({ pid: id, playerId: id, name: id, ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'reach_hint') got.push(m); } }, x, y, floor: 0, inventory: {}, lots: {}, equipment: [], equipSlots: {}, toolItems: [], oreCarry: {}, oreLedger: {}, craftSkill: {}, hunger: 40, thirst: 100, hp: 60, maxHp: 100, persistent: false });
  const me = man('anon_me', at.x, at.y), thief = man('anon_thief', at.x, at.y), day = T.day();
  const ask = () => { const n = got.length; T.last.clear(); T.ask(me, { kind: 'stash' }); for (let i = 0; i < 4000 && got.length === n; i++) T.tick(5); const a = got[n] || {}; return a; };
  const claim = (id, who, x, y) => T.claims.set(id, { id, kind: 'personal', ownerPid: who, ownerName: who, x: x - 48, y: y - 48, w: 96, h: 96, state: 'active' });
  let gn = 0; const pile = (item, lots, x, y) => { const id = `t${++gn}`; T.groundItems.set(id, { id, x, y, item, count: lots.reduce((s, l) => s + l.n, 0), droppedAt: Date.now(), lots: lots.map((l) => Object.assign({ d: day, e: 0, t: day + 1, m: 1, w: 0 }, l)) }); return id; };
  const wipe = () => { T.groundItems.clear(); T.buildings.clear(); };
  const ROT = { e: 1e6 }, brief = (a) => (a.ok ? [a.res, a.n, a.place] : a.ok), o = { baitN };
  (async () => {
    globalThis.__known = true;
    claim('c1', 'anon_me', at.x, at.y); claim('c2', 'anon_other', at.x + 960, at.y);
    const g = pile('food', [{ n: 25 }], at.x, at.y + 10);
    me.x = at.x - 30 * 32; o.a = ask(); o.gid = g; o.bee = Math.hypot(at.x - me.x, 10) / 32;
    globalThis.__known = false; me.x = at.x - 20 * 32; o.far = ask(); globalThis.__known = true;
    me.x = at.x - 10 * 32;
    const one = (item, lots, x) => { wipe(); pile(item, lots, x === undefined ? at.x : x, at.y); return brief(ask()); };
    const Sp = require(path.join(ROOT, 'server/spoil.js')); let we = 0; for (let e = 0; e < 4000 && !we; e += 1) if (Sp.stageOf(Sp.freshnessOf('food', e)) === 'wilt') we = e;
    o.b = { rot: one('food', [{ n: 9, ...ROT }]), wilt: one('food', [{ n: 9, e: we }]), mix: one('food', [{ n: 15, ...ROT }, { n: 10 }]), other: one('food', [{ n: 9 }], at.x + 960), off: one('food', [{ n: 9 }], at.x - 160), herb: one('herb', [{ n: 9 }]), stone: one('stone', [{ n: 9 }]) };
    wipe();
    const chest = (id, who) => T.buildings.set(id, { id, dbId: 9e9, type: 'chest', ownerId: who, ownerName: who, x: at.x, y: at.y, floor: 0, data: { food: 30, _lots: { food: [{ d: day, n: 5, ...ROT, t: day + 1, m: 1, w: 0 }, { d: day, n: 25, e: 0, t: day + 1, m: 1, w: 0 }] } } });
    chest('b9', 'anon_me'); const c = ask(); o.c = [brief(c), c.bid, c.skip];
    me.x = at.x; me.inventory = {}; me.lots = {}; await T.take(me, 'b9', 'food', (c.skip || 0) + 3);
    o.took = [me.inventory.food, (me.lots.food || []).filter((l) => Sp.stageOf(Sp.freshnessOf('food', Sp.exposureOf(l, day))) === 'fresh').reduce((s, l) => s + l.n, 0)];
    wipe(); chest('b8', 'anon_other'); me.x = at.x - 320; o.c2 = brief(ask());
    wipe(); const g2 = pile('food', [{ n: 25 }], at.x, at.y); o.d = [brief(ask())]; T.pick(thief, g2); o.d.push(thief.inventory.food, brief(ask()));
    me.inventory = { food: 1 }; me.lots = {}; const h0 = me.hunger, p0 = me.hp; T.eat(me, 'food'); o.eat = [+(me.hunger - h0).toFixed(1), me.hp - p0, me.inventory.food || 0];
    for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
    process.stdout.write('@@' + J(o) + '\n'); process.exit(0);
  })().catch((e) => { process.stderr.write(String(e && e.stack)); process.exit(1); });
  return;
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2411_CHILD: mode }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) || '답 없음' }); });
});
const LSRC = rd('public/client/70-lobby.js'), cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n'), DW = require(path.join(ROOT, 'public/dir-word.js'));

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, sent = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: me,
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(JSON.parse(J(m))), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { food: '곡식', berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', crucian: '붕어', grilled_crucian: '구운 붕어' };
  const V = { 1: { x: me.x, y: me.y, name: '가' } };
  const A = (steps, o) => Object.assign({ kind: 'stash', ok: true, place: 'lot', res: 'food', n: 25, f: 0.9, skip: 0, gid: 'g1', r: 80, x: me.x, y: me.y, gx: me.x + steps * 32, gy: me.y, steps, dir: '동쪽', around: false }, o);
  const mk = (o) => { const st = o.st === undefined ? 2 : o.st, H = o.H === undefined ? 26 : o.H;
    return Object.assign({ state: { vid: 1, contrib: 0, need: 3 }, greet: { vid: 1, lines: ['', '', ''], quest: null }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: DW.dirWord, wordsCell: 32, wordsNear: 10,
      toolCfg: { bare: { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] } }, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, bldRecipes: {}, cookRecipes: { grilled_crucian: { label: '구운 붕어', forItem: 'crucian', cost: { crucian: 1 } } },
      foodFx: { food: { hunger: 50 }, berry: { hunger: 5 }, grilled_crucian: { hunger: 3.4 } }, bodyNeed: { thirst: 0, hunger: st, cold: 0 }, hunger: H, fed: true, bag: o.bag || {}, nearRes: () => (o.bush ? { x: me.x + o.bush * 32, y: me.y, d: o.bush * 32, type: 'berry_bush' } : null), boardFood: () => null,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }], held: 'r1', fishWater: () => ({ adj: true }), fishPile: { st, go: false, drain: 50 / 1440, sps: 2, cookSec: 20, fishSec: 9 }, winterOff: false, day: true, homeOwn: !!o.home, vvOpenFor: 1, lineCut: () => false,
      reach: (k) => (k === 'food' ? { ok: false } : k === 'cook' ? { ok: true, dir: '북쪽', steps: 30, bk: '화덕' } : null) }, o.a ? { stash: () => o.a } : {}, o.I || {}); };
  const go = (o) => { X.__I = mk(o); CLK.t += 1000; return vm.runInContext('onbNextPlan(__I)', X) || {}; };
  const B = (o) => { const p = go(o); return { i: p.item, k: p.stash ? 'stash' : p.selfFood || (p.foodAt ? 'bush' : p.stage), btn: p.btn || null, lot: p.stashLot || p.dropLot || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const same = (o) => J(go(o)) === J(go(Object.assign({}, o, { a: null }))), r = {};
  // ⑤ 낚시(3.4씩 · 한 마리 29초 · 허기 33 채우기) ↔ 둔 곡식 · 곁의 덤불(5씩 · 하나 8초)
  r.go = B({ a: A(100) }); r.far = [B({ a: A(3000) }).k, same({ a: A(3000) })]; r.edge = (() => { for (let s = 1; s < 4000; s++) if (B({ a: A(s) }).k !== 'stash') return s; return 0; })();
  r.bush = [B({ a: A(400), bush: 3 }).k, B({ a: A(20), bush: 3 }).k, same({ a: A(400), bush: 3 })];
  r.walked = B({ a: Object.assign(A(100), { x: me.x - 80 * 32, gx: me.x + 20 * 32 }) }).t;   // 80걸음 전에 들은 답
  // ⑥
  const press = (p) => { sent.length = 0; X.__p = p; vm.runInContext('onbNextPress(__p.btn, __p.lot)', X); return J(sent); };
  const n1 = B({ a: A(1) }), n2 = B({ a: A(1, { place: 'chest', gid: undefined, bid: 'b9', skip: 5, r: 64 }) });
  r.near = [n1.btn, n1.t, press(n1), n2.btn, n2.t, press(n2)];
  const back = (n, mv, on) => B({ st: 0, H: 80, home: true, bag: { food: n }, I: { stashTook: 'food', packLot: { x: me.x, y: me.y, on }, carry: { kg: 22, cap: 25, mv } } });
  r.back = [back(24, 0.6, true), back(24, 0.95, true).i, back(3, 0.6, true).i, back(24, 0.6, false).i];
  // ⑦ 진짜 입력 함수
  const G = new Map([['g1', { id: 'g1', x: 32016, y: 32016, item: 'food', count: 25 }]]), c = { claims: new Map([['c', { ownerPid: 'me', kind: 'personal', x: 0, y: 0, w: 96, h: 96 }]]), groundItems: G, buildings: new Map(), meta: {} };
  X.conns.set('z', c); X.__c = c; const get = () => vm.runInContext("typeof onbStashGet === 'function' ? onbStashGet(__c) : undefined", X);
  const plan = () => { CLK.t += 3000; return B({ a: 1, I: { stash: get } }).k; }, take = (m) => { X.__m = m; vm.runInContext('onbReachTake(__m)', X); }, asks = () => sent.filter((m) => m.type === 'reach_ask' && m.kind === 'stash').length;
  sent.length = 0; r.live = [plan(), asks()]; take(Object.assign(A(100), { gap: 1000 })); r.live.push(plan(), asks()); G.delete('g1'); r.live.push(plan(), asks());
  sent.length = 0; c.claims.clear(); CLK.t += 9000; r.noLot = [plan(), asks()];
  // ⑧
  r.first = [B({ a: A(1), bag: { food: 1 } }).i, B({ a: A(40), I: { cookJob: { label: '구운 붕어', done: true, near: true, n: 1, h: 3.4 }, cookHere: true } }).k];
  r.self = [B({ a: A(60), st: 0, H: 80, home: true }), B({ a: A(3000), st: 0, H: 80, home: true }).k, B({ a: A(60), st: 0, H: 80, home: true, bag: { food: 2 } }).k];
  r.none = [{}, { bush: 3 }, { st: 1, H: 50 }, { st: 0, H: 80, home: true }, { st: 1, H: 50, home: true }].every((o) => J(go(Object.assign({ a: { ok: false } }, o))) === J(go(o)));
  return r;
}
const T = {
  b: (o) => !!o.b && o.b.rot === false && o.b.wilt === false && J(o.b.mix) === '["food",10,"lot"]' && [o.b.other, o.b.off, o.b.herb, o.b.stone].every((v) => v === false),
  go: (r) => r.go.k === 'stash' && /집터에 둔 곡식 25개를 가져와 드십시오\. 걸어서 닿는 내 집터는 동쪽으로 100걸음입니다\. 곡식은 익히지 않고 그대로 먹을 수 있습니다/.test(r.go.t) && J(r.far) === '["fish",true]' && r.edge > 200 && r.edge < 1500 && J(r.bush) === '["bush","stash",true]',
  live: (r) => r.live[1] === 1 && r.live[2] === 'stash' && r.live[4] === 'fish' && r.live[5] === r.live[3] + 1 && J(r.noLot) === '["fish",0]',
};
(async () => {
  const [Z, Z1] = await Promise.all(['on', 'rot'].map(run)), R = client(LSRC), a = Z.a || {}, f = Z.far || {};
  ok(!Z.err && a.ok && a.res === 'food' && a.n === 25 && a.gid === Z.gid && a.place === 'lot' && !!a.dir && Math.abs(a.steps - Z.bee) <= 3 && !a.far, '① 집터 바닥 곡식 25개 — 개수 · 더미 · 방위 · 걸음', Z.err || `${a.dir} ${a.steps}걸음(곧은 줄 ${Z.bee.toFixed(1)})`);
  ok(f.ok && f.far && f.steps >= 156 && f.gid === Z.gid && !!f.dir, '① 묻는 둘레 밖 = 곧은 줄 · 155걸음보다 작게 말하지 않음', `${f.dir} ${f.steps}`);
  ok(T.b(Z), '② 상한 것 · 시든 것 · 남의 집터 · 집터 밖 · 약초 · 돌 = 없음 · 섞였으면 성한 열 개만', J(Z.b));
  ok(J(Z.c) === '[["food",25,"chest"],"b9",5]' && J(Z.took) === '[8,3]' && Z.c2 === false, '③ 제 상자 — 앞의 상한 다섯을 건너뛸 수로 싣고 · 여덟을 꺼내면 성한 셋이 듦 · 남의 상자 = 없음', J([Z.c, Z.took, Z.c2]));
  ok(J(Z.d) === '[["food",25,"lot"],25,false]' && Z.eat && Z.eat[0] >= 30 && Z.eat[1] === 0 && Z.eat[2] === 0, '④ 남이 주우면 다음 답이 없음 · 날곡식은 배가 차고 체력이 안 깎임', J([Z.d, Z.eat]));
  ok(T.go(R), '⑤ 가까우면 가져오기 · 멀면 종전 칸과 같음 · 곁의 덤불이 빠르면 덤불', `${R.go.t} | 낚시와 갈리는 걸음 ${R.edge} · ${J(R.bush)}`);
  ok(/내 집터는 \S.*으로 20걸음입니다/.test(R.walked), '⑤ 80걸음 전에 들은 답이면 지금 자리에서 다시 셈', R.walked);
  ok(R.near[0] === 'stash' && /여기 집터에 둔 곡식 25개가 있습니다/.test(R.near[1]) && /「곡식 2개 줍기」/.test(R.near[1]) && R.near[2] === J([{ type: 'pickup_item', giId: 'g1', amount: 2 }]) && /여기 내 상자에 둔/.test(R.near[4]) && R.near[5] === J([{ type: 'chest_take', buildingId: 'b9', item: 'food', amount: 8 }]), '⑥ 닿으면 단추 — 줍기 · 꺼내기(건너뛸 다섯 + 셋)', `${R.near[1]} | ${R.near[4]}`);
  ok(R.back[0].btn === 'drop' && J(R.back[0].lot) === J({ item: 'food', n: 21 }) && R.back.slice(1).every((i) => i !== R.back[0].i), '⑥ 줍고 무거우면 셋만 남기고 도로 내려놓기 · 안 무거움 · 셋뿐 · 집터 밖이면 없음', R.back[0].t);
  ok(T.live(R), '⑦ 더미가 없어지면 같은 틱에 종전 칸 · 다시 물음 · 집터도 상자도 없으면 안 물음', J([R.live, R.noLot]));
  ok(R.first[0] === '먹을 것 먹기' && R.first[1] === 'collect', '⑧ 가방의 먹을 것 · 다 구운 것 받기가 먼저', J(R.first));
  ok(R.self[0].k === 'stash' && /하루치가 안 됩니다\. 집터에 둔 곡식/.test(R.self[0].t) && R.self[1] === 'fish' && R.self[2] !== 'stash' && R.none, '⑧ 집 있는 손님의 먹을 것 마련도 같은 차례 · 하루치가 있으면 안 섬 · 둔 것이 없으면 종전과 바이트 같음', R.self[0].t);

  console.log('\n미끼');
  ok(Z1.baitN === 1 && !Z1.err && !T.b(Z1) && Z1.a && Z1.a.n === 25, '미끼 ㉠ 서버가 상한 것도 셈 → ② 빨강 — 바꾼 자리 1곳', Z1.err || J(Z1.b));
  const cb = (x, y, t) => { const s = LB.swap(LSRC, x, y); return { n: s.n, red: s.n === 1 && !t(client(s.src)) }; };
  const b2 = cb('if (A && A.ok && A.gid && !(c.groundItems && c.groundItems.has(A.gid)))', 'if (false)', T.live), b3 = cb('if (S.sec > onbNewFoodSec(I, p0, G, seen.res)) return null;', '', T.go);
  ok(b2.red, '미끼 ㉡ 없어진 더미의 답을 믿음 → ⑦ 빨강 — 바꾼 자리 1곳', String(b2.n));
  ok(b3.red, '미끼 ㉢ 걸음을 안 견줌 → ⑤ 빨강 — 바꾼 자리 1곳', String(b3.n));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
