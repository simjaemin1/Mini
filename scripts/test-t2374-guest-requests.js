#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2374-guest-requests.js — 「지금 할 일」의 부탁 칸 셋: 집 선 사람에게도 빨리 캘 광석 · 다 모았으면 먹기보다 납품 · 물고기와 소금의 첫 걸음 (T2374) ===
// ★왜 [지시 T2374 · 보고/T2366] 가을 광산4 가 움집을 지은 뒤 11분짜리 흑요석 부탁을 두고 "채울 수 있는 부탁이 없습니다"에 12.4분 섰고 ·
//   임업1 이 납을 들고 마을 31걸음 앞에서 배고파 돌아갔다 온 사이 부탁이 거둬졌고 · 피라미 · 소금 부탁은 이름만 말했다.
// 클라 칸(vm · 제품 글자 그대로):
//   ① 집 선 사람 — 기대 분(걸음 + 캐는 분) 15분 안인 광석은 권하고 그보다 길거나 닿는 광맥이 없거나 답 전이면 종전("쉬어 가기") · 여럿이면 빨리 캘 것 · 곡괭이가 없으면 곡괭이 사다리 ·
//      맨손 · 돌연장 부탁이 있으면 그것 먼저(묻지도 않음) · 걸어서 닿는 나무가 없으면 광석으로 · 가죽 · 고기만이면 종전
//   ② 다 모아 들었으면 — 허기 20 위 · 마을까지 200걸음 안이면 납품 · 허기 20 이하 · 201걸음 · 목마름 · 추위 · 덜 모음이면 종전(몸 먼저) · 집을 짓는 중이라 칸이 납품을 안 낼 때는 끼어들지 않음
//   ③ 물고기 부탁 = 낚싯대 사다리(재료 → 제작 → 들기 → 물가 → 낚기) · "배가 고픕니다" · 굽기 말 없음 · 종류를 섞어 모아도 납품 · 15분 넘게 걸리는 광석보다 먼저, 15분 안 광석보다 뒤(T2461) · 재료 자리가 없으면 "얻기 어렵습니다"
//   ④ 소금 부탁 = 걸어서 닿는 갯벌 쪽 걸음 · 없으면 "이 마을 둘레에서는 얻기 어렵습니다" · "없음" 답은 칸을 옮겨도 60초 동안 다시 안 묻는다
// 존 아이(새 세계):
//   ⑤ 갯벌 물음 — 바닷가 마을에서 답한 칸에 물병을 들고 서면 줍기가 짠물 · 그 칸에서 물으면 here · 뭍 마을은 "없음" · 마을 사람은 안 듦
//   ⑥ 곧게 닿는 나무가 하나도 없는 숲(4천 그루) — 땅 물음은 칸마다 한 번 · 같은 칸에서 다시 물으면 0번(가을 광산4 화면이 몇 분씩 멎던 것)
// 미끼: ㉠ 15분 문을 뺌 → ① · ㉡ 집 선 사람 광석을 뺌 → ① · ㉢ 허기 문을 뺌 → ② · ㉣ 걸음 문을 뺌 → ② · ㉤ 물고기 걸음을 뺌 → ③ · ㉥ 갯벌 걸음을 뺌 → ④ · ㉦ 서버가 갯벌 대신 아무 물가 → ⑤ · ㉧ 철 밖 낚시 사다리 앞 납품을 뺌 → ② · ㉨ 칸 답 기억을 뺌 → ⑥ (자리마다 1곳)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm');
const { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ZB = ['const ctx = { isSea: isSeaTileLocal };', 'const ctx = { isSea: isWaterTileLocal };'];

// 마을 자리(칸) — 마을을 켜고 띄우면 거리 행렬만 60초라 자리만 적어 두고 존은 마을 없이 띄운다(3초). 바다까지 거리는 아이가 그 땅에서 다시 잰다
const SPOTS = [['어촌6', 2032, 3930], ['농촌12', 157, 3849], ['광산1', 2120, 2117], ['광산2', 2007, 218], ['광산3', 1425, 794]];

async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2374'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39974)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm !== 'on') {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) { if (LB.count(content, ZB[0]) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait' }) + '\n'); process.exit(3); } content = content.split(ZB[0]).join(ZB[1]); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const T0 = Date.now(), H = Zone.__testBind(), Salt = require(path.join(ROOT, 'server/salt.js')), C = (t) => t * 32 + 16, out = {}, got = [];
  const g = { playerId: 't2374', id: 't2374', name: 't2374', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const flat = (x, y) => Salt.isTidalFlat(x, y, { isSea: H.isSeaTileLocal });
  const ask = (x, y) => { g.x = x; g.y = y; H._t2262Last.clear(); H._t2262Stat.sliceMax = 0; const n0 = got.length; H._t2262Ask(g, { kind: 'tidal' }); const inQ = H._t2262Q.length; for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(2); return { a: got.slice(n0).filter((m) => m.type === 'reach_hint').pop(), inQ }; };
  try {
    // 바다까지 거리 — 다섯 칸 걸러 바다 칸만 훑는다(다 훑으면 존 아이가 4분 · 갯벌은 바다 곁 칸)
    const V = SPOTS.map(([name, cx, cy], i) => ({ id: 'v' + i, name, cx, cy, r: 20 })), R = 170, near = (v) => { let d = Infinity; for (let dx = -R; dx <= R; dx += 5) for (let dy = -R; dy <= R; dy += 5) if (H.isSeaTileLocal(C(v.cx + dx), C(v.cy + dy))) d = Math.min(d, Math.hypot(dx, dy)); return d; };
    const by = V.map((v) => ({ v, d: near(v) })).sort((a, b) => a.d - b.d); out.coast = by.filter((q) => q.d <= 60).length; out.ms = [Date.now() - T0];
    H.SimVillages.clientVillages = () => V;   // 칸 물음의 아는 마을 문
    out.sea = [];
    for (const q of by.filter((z) => z.d <= 60).slice(0, 3)) {
      const x = C(q.v.cx), y = C(q.v.cy); H._t2182Wake(x, y); const a = ask(x, y).a, r = { nm: q.v.name, ok: !!(a && a.ok), steps: a && a.steps, dir: a && a.dir };
      if (r.ok) { r.flat = flat(a.ex, a.ey); const b = ask(a.ex, a.ey).a; r.here = !!(b && b.ok && b.here); g.x = a.ex; g.y = a.ey; g._forageAt = 0; g.inventory = { water_bottle: 1 }; H.tryForage ? H.tryForage(g) : H.tryGather(g); r.brine = g.inventory.brine || 0; g.inventory = {}; }
      out.sea.push(r);
    }
    const far = by.filter((q) => q.d === Infinity).slice(0, 3).map((q) => q.v); out.land = far.map((v) => { const a = ask(C(v.cx), C(v.cy)).a; return { nm: v.name, ok: a ? a.ok : null, out: !!(a && a.out) }; });
    if (by[0]) { g.isNpc = true; out.npc = ask(C(by[0].v.cx), C(by[0].v.cy)).inQ; g.isNpc = false; }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
const KO = { ore_gold: '금 광석', ore_copper: '구리 광석', ore_obsidian: '흑요석 원석', pickaxe: '곡괭이', wood: '나무', hide: '가죽', meat: '고기', fish: '생선', minnow: '피라미', carp: '잉어', salt: '소금', brine: '짠물', water_bottle: '물병', stone: '돌', twig: '잔가지', fiber: '풀', berry: '산딸기', crude_rod: '막대 낚싯대', crude_axe: '조잡한 돌도끼', tree: '나무', rock: '바위', pebble: '자갈' };
const FISH = ['fish', 'carp', 'minnow'];

function clientRun(src) {
  const me = { x: 3216, y: 3216 }, CLK = { t: 1e6 }, sent = [];
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y }, inventory: {},
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  const TC = { bare: { berry: ['berry_bush'] }, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, attack: { ok: [], make: 'crude_axe', act: '싸울' } } };
  const RC = { pickaxe: { label: '곡괭이', cost: { wood: 3, stone: 5 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2, fiber: 2 } }, crude_axe: { label: '조잡한 돌도끼', cost: { twig: 1, pebble: 2 } } };
  const PICK = [{ id: 'p', type: 'pickaxe', d: 9 }, { id: 'a', type: 'axe', d: 9 }], ROD = [{ id: 'r', type: 'crude_rod', d: 9 }];
  const asked = [];
  // home = 집 선 사람(첫 부탁을 마친 뒤) · 아니면 인사한 손님
  const plan = (rows, o) => {
    o = o || {}; const at = o.at || 0, A = Object.assign({ x: me.x, y: me.y - at * 32, name: '가마을' });
    const reach = (k, item) => { asked.push(k); const q = (o.reach || {})[k]; if (q !== undefined) return q; if (k === 'ores') return o.ores ? { ok: true, item, list: o.ores } : null; return k === 'vein' ? { ok: true, item, dir: '남쪽', steps: 12, around: false } : null; };
    const I = Object.assign({ state: Object.assign({ vid: 1, firstDone: !!o.home }, o.home ? { lotOk: false } : {}), greet: { vid: 1, lines: ['', ''], quest: o.home ? null : { item: rows[0].item, remain: rows[0].remain } }, nearVid: at ? null : 1, me, off: { x: 0, y: 0 }, anchor: () => A, itemKo: (k) => KO[k] || k,
      words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: RC, bldRecipes: {}, cookRecipes: {}, foodFx: { berry: { hunger: 5 }, food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, bag: {}, nearRes: () => null, boardFood: () => null, fishWater: () => null, winterOff: false, day: true,
      homeOwn: !!o.home, vvOpenFor: 1, tools: PICK, held: 'p', boards: () => ({ rows }), reach }, o.I || {});
    if (o.home) I.bag = Object.assign({ food: 3 }, I.bag);   // 하루치 먹을 것이 찬 사람(제 먹을 것 걸음이 안 섬)
    Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx) || {}; return { k: p.qItem, p, stage: p.stage, body: p.body, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') };
  };
  const R = (item, remain, give) => ({ item, remain: remain || 1, rewQty: 1, give: give || [item] }), W = (one, walk) => ({ steps: 1, walk: walk || 0, one, dug: 0 });
  const r = {}, H = (rows, o) => plan(rows, Object.assign({ home: true }, o)), G = R('ore_gold', 1, ['ore_gold', 'gold']), O = R('ore_obsidian', 1, ['ore_obsidian', 'obsidian']), F = R('fish', 1, FISH);
  // ①
  r.h11 = H([G, O], { ores: { ore_gold: W(107), ore_obsidian: W(10, 1) } }); r.h15 = H([O], { ores: { ore_obsidian: W(14, 1) } }); r.h16 = H([O], { ores: { ore_obsidian: W(14, 1.1) } }); r.hn = H([O], { ores: { ore_obsidian: null } }); r.h0 = H([O], {});
  r.two = H([O, R('ore_copper')], { ores: { ore_obsidian: W(11), ore_copper: W(3) } }).k; r.nopick = H([O], { ores: { ore_obsidian: W(11) }, I: { tools: [], held: null } });
  asked.length = 0; r.wood = H([O, R('wood')], { ores: { ore_obsidian: W(3) }, I: { nearRes: () => ({ x: me.x + 320, y: me.y, d: 320, type: 'tree' }) } }).k; r.woodAsk = asked.includes('ores');
  r.notree = H([O, R('wood')], { ores: { ore_obsidian: W(3) }, reach: { tree: { ok: false } } }).k; r.hide = H([R('hide'), R('meat', 1, ['meat_raw'])], {});
  // ②
  const hun = (h, x) => Object.assign({ bodyNeed: { thirst: 0, hunger: 2, cold: 0 }, hunger: h, bag: { ore_gold: 1, berry: 3 } }, x || {});
  const D = (o) => plan([G], o), dl = (q) => q.stage === 'quest' && /납품하십시오/.test(q.t);
  r.d = { near: dl(D({ at: 31, I: hun(21) })), at200: dl(D({ at: 200, I: hun(21) })), in: dl(D({ I: hun(40) })), home: dl(H([G], { at: 31, I: hun(21) })), sorted: dl(D({ at: 31, I: hun(21, { bag: { gold: 1 } }) })) };
  //   [T2383] 가방에서 산딸기를 뺌 — 든 채면 먹기 칸(`onbBagEat`)이 먼저 서서 낚시 사다리 앞 납품을 못 잰다
  const MN = { fiber: 2, minnow: 19, pebble: 1 }, NOF = { food: { ok: false } }, st1 = { bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, fed: true, winterOff: true, tools: ROD, held: null, cookRecipes: {}, bag: MN };
  r.win = [40, 20].map((h) => plan([F], { at: 57, reach: NOF, I: Object.assign({ hunger: h }, st1) })); r.unfed = plan([F], { at: 57, reach: NOF, I: Object.assign({ hunger: 40 }, st1, { fed: false }) }).stage; r.unfedH = plan([F], { home: true, at: 57, reach: NOF, I: Object.assign({ hunger: 40 }, st1, { fed: false, bag: Object.assign({ food: 0 }, MN) }) }).stage; r.fn = [56, 40, 40, 43, 30].map((h) => vm.runInContext(`typeof onbFedNote === "function" ? onbFedNote(${h}) : "없음"`, Cx)).join(); r.wfar = plan([F], { at: 201, reach: NOF, I: Object.assign({ hunger: 40 }, st1) }).stage;
  r.hfood = [40, 20].map((h) => H([F], { at: 57, I: { bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: h, bag: { minnow: 19, food: 0 }, tools: ROD, held: null, nearRes: (t) => (t.includes('berry_bush') ? { x: me.x + 320, y: me.y, d: 320, type: 'berry_bush' } : null) } }));
  r.nd = { h20: D({ at: 31, I: hun(20) }).stage, h5: D({ at: 31, I: hun(5) }).stage, at201: D({ at: 201, I: hun(21) }).stage, less: plan([R('ore_gold', 2)], { at: 31, I: hun(21) }).stage };
  r.th = D({ at: 31, I: hun(21, { bodyNeed: { thirst: 2, hunger: 2, cold: 0 } }) }).stage; r.build = plan([R('wood')], { I: hun(21, { bag: { wood: 9, berry: 1 }, need: { verb: 'chop' }, tools: [], held: null }) }).stage; r.dtxt = D({ at: 31, I: hun(21) }).t;
  // ③
  const NOROD = { tools: [], held: null }, TW = { ok: true, dir: '북쪽', steps: 9, around: false }, f = (I, reach, home) => plan([F], { I, reach, home });
  r.f = [f(NOROD, { twig: TW, reed: Object.assign({}, TW, { steps: 20 }) }), f(Object.assign({}, NOROD, { bag: { twig: 2, fiber: 2 } })), f({ tools: ROD, held: null }), f({ tools: ROD, held: 'r' }, { fish: Object.assign({}, TW, { steps: 33 }) }), f({ tools: ROD, held: 'r', fishWater: () => ({ adj: true }) })];
  r.fh = f({ tools: ROD, held: 'r', fishWater: () => ({ adj: true }) }, {}, true); r.fsee = f({ tools: ROD, held: 'r', fishWater: () => ({ x: me.x + 640, y: me.y, d: 640 }) });
  r.fmix = plan([R('fish', 2, FISH)], { I: { bag: { carp: 1, minnow: 1 } } }); r.fraw = f({ bag: { minnow: 1 } }); r.fno = f(NOROD, { twig: { ok: false }, reed: { ok: false } });
  r.ford = [plan([G, F], { ores: { ore_gold: W(107) } }).k, plan([G, F], { ores: { ore_gold: W(54) } }).k, plan([G, F], { ores: { ore_gold: W(54) }, I: { state: { vid: 1, firstDone: false, own: { need: 5 } } } }).k, plan([G, F], { ores: { ore_gold: W(12) }, I: { state: { vid: 1, firstDone: false, own: { need: 5 } } } }).k];
  // ④
  const S = R('salt'), T5 = { ok: true, dir: '남쪽', steps: 80, around: false, ex: 1, ey: 1 };
  r.s = plan([S], { reach: { tidal: T5 } }); r.sh = plan([S], { reach: { tidal: Object.assign({}, T5, { here: true }) }, I: { bag: { water_bottle: 2 } } }); r.sn = plan([S], { reach: { tidal: { ok: false } } }); r.shome = [H([S], { reach: { tidal: T5 } }).k, H([S], { reach: { tidal: { ok: false } } }).stage];
  r.meat = plan([R('meat', 1, ['meat_raw'])], {}).t;
  const get = (dx) => { Cx.myAbsPredicted.x = me.x + dx * 32; const n = sent.length; vm.runInContext("onbReachGet({ meta: {} }, 'tidal')", Cx); return sent.length - n; }, take = (m) => { Cx.__m = Object.assign({ type: 'reach_hint', kind: 'tidal', x: me.x, y: me.y, gap: 1000 }, m); vm.runInContext('onbReachTake(__m)', Cx); };
  r.g = [get(0)]; take({ ok: false }); CLK.t += 5000; r.g.push(get(3)); CLK.t += 61000; r.g.push(get(4)); take({ ok: true, dir: '남쪽', steps: 9 }); CLK.t += 5000; r.g.push(get(6));
  return r;
}
function forestAsk(src) {   // 둘레 47 ~ 50칸이 물 고리 · 나무는 다 그 밖
  const n = { land: 0 }, c = { resources: new Map(), meta: { worldOffsetX: 0, worldOffsetY: 0 } }; let sd = 7; const rnd = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 4000; i++) { const a = rnd() * 2 * Math.PI, d = 1700 + rnd() * 4000; c.resources.set(i, { type: 'tree', hp: 5, r: 12, x: 160016 + Math.cos(a) * d, y: 160016 + Math.sin(a) * d }); }
  const ring = (x, y) => { const d = Math.hypot(x - 160016, y - 160016); return d > 1500 && d < 1600; };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return 5e6; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, conns: new Map(), primaryZoneId: 'z', window: {}, inventory: {}, CL_BUILDING_SIZE: 32, myAbsPredicted: { x: 160016, y: 160016 }, isWaterAtAbs: ring, isTerrainBlockedAtAbs: (x, y) => { n.land++; return ring(x, y); } };
  vm.createContext(X); vm.runInContext(rd('public/water-e.js'), X); vm.runInContext(src, X); X.c = c; const go = () => { n.land = 0; const r = vm.runInContext("onbNearRes(c, ['tree'])", X); return [n.land, r && r.cut, r && Math.round(r.d)]; };
  return { a: go(), b: go() };
}
const dlv = (q) => q.stage === 'quest' && /납품하십시오/.test(q.t);
const T = {
  g: (r) => dlv(r.win[0]),
  a: (r) => r.h11.k === 'ore_obsidian' && r.h15.k === 'ore_obsidian' && r.h16.stage === 'rest',
  b: (r) => r.h11.k === 'ore_obsidian' && /흑요석 광맥은 남쪽으로 12걸음/.test(r.h11.t),
  c: (r) => r.nd.h20 === 'eat' && r.nd.h5 === 'eat',
  d: (r) => r.d.at200 === true && r.nd.at201 === 'eat',
  e: (r) => r.f.map((q) => q.p.item).join('|') === '잔가지 모으기|막대 낚싯대 만들기|막대 낚싯대 손에 들기|물가로 가기|물고기 낚기',
  f: (r) => /갯벌은 남쪽으로 80걸음입니다/.test(r.s.t) && /얻기 어렵습니다/.test(r.sn.t),
};
console.log('\n=== 손님 칸 부탁 셋 (T2374) ===');
const R = clientRun(LSRC);
ok(T.a(R) && T.b(R), '① 집 선 사람 — 기대 15분까지는 권하고 넘으면 종전', `${R.h11.t} | 15.1분: ${R.h16.t}`);
ok(R.hn.stage === 'rest' && R.h0.stage === 'rest', '① 닿는 광맥 없음 · 답 전 → 종전');
ok(R.two === 'ore_copper', '① 여럿이면 빨리 캘 것', R.two);
ok(R.nopick.p.qItem === 'ore_obsidian' && R.nopick.p.questStep && /곡괭이/.test(R.nopick.t), '① 곡괭이가 없으면 곡괭이 사다리', R.nopick.t);
ok(R.wood === 'wood' && !R.woodAsk && R.notree === 'ore_obsidian', '① 나무 부탁이 있으면 그것 먼저(광석을 안 물음) · 닿는 나무가 없으면 광석', `${R.wood} · ${R.notree}`);
ok(R.hide.stage === 'rest', '① 가죽 · 고기만이면 종전', R.hide.t);
ok(R.d.near && R.d.at200 && R.d.in && R.d.home && R.d.sorted, '② 허기 20 위 · 200걸음 안 → 납품 먼저(집 선 사람 · 가려낸 꼴도)', R.dtxt);
ok(T.c(R) && T.d(R) && R.nd.less === 'eat', '② 허기 20 이하 · 201걸음 · 덜 모음 → 먹기 먼저', JSON.stringify(R.nd));
ok(dlv(R.win[0]) && R.win[1].stage === 'eat' && R.wfar === 'eat', '② 산딸기 철 밖(배고픔 1단계 · 낚시 사다리가 부탁 앞)에도 납품 먼저 · 허기 20 · 201걸음이면 낚시', `${R.win[0].t} | ${R.win[1].stage} · ${R.wfar}`);
ok(R.unfed === 'quest' && R.unfedH === 'eat' && R.fn === 'false,false,false,true,true', '② 배고픔 1단계에서 첫 끼 전이면 집 선 사람은 먹기 먼저 · ★[T2414] 빈터 없는 손님은 문 여는 납품 먼저 · 허기 수가 오르면 먹은 것', `${R.unfedH} · ${R.unfed} · ${R.fn}`);
ok(dlv(R.hfood[0]) && !dlv(R.hfood[1]), '② 집 선 사람 — 하루치 먹을 것이 없어도 다 모았으면 납품 먼저 · 허기 20이면 종전', `${R.hfood[0].t} | ${R.hfood[1].t}`);
ok(R.th === 'drink' && R.build === 'eat', '② 목마름이 급하면 물 먼저 · 칸이 납품을 안 낼 때는 끼어들지 않음', `${R.th} · ${R.build}`);
ok(T.e(R), '③ 물고기 부탁 — 낚싯대 사다리 다섯 걸음', R.f.map((q) => q.p.item).join(' → '));
ok(R.f.concat([R.fh, R.fsee]).every((q) => q.k === 'fish' && q.stage === 'quest' && !q.body && /부탁/.test(q.t) && !/배가 고픕|구워/.test(q.t)), '③ 부탁 머리 · 배고픔 · 굽기 말 없음(집 선 사람도)', R.f[4].t);
ok((R.fsee.t.match(/물가는/g) || []).length === 1 && /20걸음/.test(R.fsee.t), '③ 보이는 물가 쪽 · 걸음은 한 번만', R.fsee.t);
ok(/납품하십시오/.test(R.fmix.t) && /납품하십시오/.test(R.fraw.t), '③ 종류를 섞어 모아도 · 한 종이어도 납품', R.fmix.t);
ok(/얻기 어렵습니다/.test(R.fno.t), '③ 낚싯대 재료 자리가 없으면 어렵다고', R.fno.t);
ok(R.ford.join() === 'fish,fish,fish,ore_gold', '③ 15분 넘게 걸리는 광석보다 먼저 · 15분 안 광석보다 뒤(★[T2461] 종전 60분)(★[T2414] 빈터 없는 손님은 그때도 먼저)', R.ford.join(' · '));
ok(T.f(R), '④ 소금 — 갯벌 쪽 걸음 · 없으면 어렵다고', `${R.s.t} | ${R.sn.t}`);
ok(/여기가 갯벌입니다\. \[E\]/.test(R.sh.t) && R.shome.join() === 'salt,rest', '④ 갯벌에 서면 E · 집 선 사람은 갯벌이 닿을 때만', `${R.sh.t} | ${R.shome}`);
ok(R.g.join() === '1,0,1,1', '④ "없음"은 60초 동안 다시 안 묻고 · 닿는 답은 칸마다', R.g.join());
ok(!/얻기 어렵습니다|걸음입니다/.test(R.meat), '④ 고기 부탁은 종전 글(걸음을 안 지어냄)', R.meat);
const FA = forestAsk(LSRC), FT = (q) => q.a[0] < 12000 && q.b[0] === 0 && q.a[1] === true && q.b[1] === true && q.a[2] === q.b[2];
ok(FT(FA), '⑥ 다 막힌 숲 4천 그루 — 땅 물음은 칸마다 한 번 · 다시 물으면 0번 · 답 같음', JSON.stringify(FA));

function run(arm) {
  return new Promise((res) => {
    const c = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT }); let o = '', e = '';
    c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
    const kill = setTimeout(() => c.kill('SIGKILL'), 900000);
    c.on('close', (rc) => { clearTimeout(kill); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } });
  });
}
(async () => {
const [S, B] = await Promise.all([run('on'), run('bait')]);
const TS = (o) => Array.isArray(o.sea) && o.sea.length > 0 && o.sea.every((q) => q.ok && q.flat && q.here && q.brine === 1);
const TL = (o) => (o.land || []).length > 0 && o.land.every((q) => q.ok === false && !q.out);
ok(!S.err, '[전제] 존 아이가 다 돌았다', S.err);
ok(TS(S), '⑤ 바닷가 마을 — 답한 칸에서 물병 들고 E = 짠물 · 그 칸이면 here', JSON.stringify(S.sea));
ok(TL(S), '⑤ 뭍 마을 — 없음', JSON.stringify(S.land));
ok(S.npc === 0, '⑤ 마을 사람은 줄에 안 듦');

console.log('\n미끼');
const CB = {
  a: ['M[c.k] <= ONB_HOME_ORE_MIN + (', 'M[c.k] <= Infinity + ('],
  b: ['  for (const c of ore.concat(more', '  for (const c of [].concat(more'],
  c: ['  if (!p || !p.deliver || !(I.hunger > ONB_DELIVER_HUNGER)) return false;', '  if (!p || !p.deliver) return false;'],
  g: ['&& !((I.fed || onbDoorAsk(I, s, p)) && onbDeliverNear(I, p))) { const wf', ') { const wf'],
  d: ['if (st <= ONB_DELIVER_STEPS) return true;', 'if (st <= 1e9) return true;'],
  e: ['  if (onbIsFishAsk(k, give)) {', '  if (false) {'],
  f: ['  if (k !== ONB_SALT) return null;', '  if (k) return null;'],
};
const bait = (k) => { const n = LB.count(LSRC, CB[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(CB[k][0]).join(CB[k][1]))); } catch (e) { red = false; } } return { n, red }; };
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = bait('e'), bf = bait('f'), bg = bait('g'), bz = LB.count(rd('server/zone.js'), ZB[0]);
ok(ba.n === 1 && ba.red, '미끼 ㉠ 15분 문을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 집 선 사람 광석을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 허기 문을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 걸음 문을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 물고기 걸음을 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${be.n}`);
ok(bf.n === 1 && bf.red, '미끼 ㉥ 갯벌 걸음을 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${bf.n}`);
ok(bg.n === 1 && bg.red, '미끼 ㉧ 철 밖 낚시 사다리 앞 납품을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bg.n}`);
const nM = "let v = M.get(k); if (v === undefined)", bi = LB.count(LSRC, nM), fi = forestAsk(LSRC.split(nM).join('let v; if (v === undefined)'));
ok(bi === 1 && !FT(fi), '미끼 ㉨ 칸 답 기억을 뺌 → ⑥ 빨강 — 바꾼 자리 1곳', `${bi} · ${JSON.stringify(fi)}`);
ok(bz === 1 && !B.err && !(TS(B) && TL(B)), '미끼 ㉦ 갯벌 대신 아무 물가 → ⑤ 빨강 — 바꾼 자리 1곳', `${bz} ${B.err || JSON.stringify([B.sea, B.land])}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})();
