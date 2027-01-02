#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2414-door-first.js — 빈터 없는 손님에게 빈터 문을 여는 길을 먼저 말한다 (T2414) ===
// ★왜 [지시 T2414 · 보고/T2409 4절] 문이 열린 손님 넷은 다 집을 지었고, 안 열린 여덟은 60분 끝에 0 ÷ 3 이었다. 서버 문(이웃 부탁 + 이번 단계 재료 합 셋)은 있는데 칸이 그 길을 안 말했다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 0):
//   ㉠ 걸린 부탁이 0 인 빈터 없는 손님 — 배고프면 먹을 것 → 마을 창 → 마을 재료 → 이웃 마을 부탁 → 하루치 먹을 것 모으기 → 쉬어 가기(하루치가 먼저면 여름 임업1 이 28분 내내 베리와 쉼터 사이를 맴돌았다) · 인사를 받았으면 게시판을 조용히 묻는다 · 나중에 걸린 부탁도 말함
//   ㉡ 광석뿐인 부탁(기대 60분 안) — 문 여는 길 먼저 · 끝에 까닭과 미룬 광석 부탁 · 할 것이 없으면 그 광석 · 제 마을 물고기 부탁이 같이 있으면 그것 · 집터가 열렸으면 빈터로
//   ㉢ 다 모아 든 제 마을 부탁 — 배고픔 1단계 · 첫 끼 앞이라도 내기 먼저 · 허기 20 이면 먹기 · 이웃 마을 부탁이면 종전
//   ㉣ 겨울에 문이 열린 뒤 — 배고프고 먹을 것이 없으면 빈터로 가기 · 터 잡기보다 낚시 먼저(안 고프거나 철 안이면 종전 · first30 겨울 첫 밥 3.1 → 13.1분이던 자리)
// 미끼: ㉠ 쉬어 가기 앞 문을 되돌림 → ㉠ · ㉡ 광석을 여러 날짜리만 미룸 → ㉡ · ㉢ 첫 끼 문을 되돌림 → ㉢ · ㉣ 하루치 모으기를 앞으로 되돌림 → ㉠ · ㉡ · ㉤ 빈 목표가 재료 자리를 지움 → ㉠ · ㉥ 문이 열린 뒤 겨울 낚시를 뺌 → ㉣ (자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

function client(src) {
  const me = { x: 32016, y: 32016 }, sent = [], CLK = { t: 1e6 };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { wood: '나무', tree: '나무', food: '곡식', fish: '생선', minnow: '피라미', berry: '산딸기', ore_copper: '구리 광석', twig: '잔가지', fiber: '풀' };
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 400 * 32, y: me.y, name: '나' } };
  const row = (item, give) => ({ item, remain: 1, qty: 1, rewQty: 3, give: give || [item] }), ORE = row('ore_copper'), FISH = row('fish', ['fish', 'minnow']);
  const NBR = [{ vid: 2, name: '나', dir: '동쪽', steps: 480, min: 4, way: true, ago: 1, item: 'wood', qty: 5, rewItem: 'food', rewQty: 30, rewN: 30, give: ['wood'] }], LK = [{ name: '집', item: '나무', left: 6, ids: ['wood'] }];
  const ROD = [{ id: 'r', type: 'crude_rod', d: 9 }];
  const plan = (rows, o) => { o = o || {};
    const at = o.vid || 1, far = o.far || 0, I = Object.assign({ state: Object.assign({ vid: 1, contrib: 1, need: 3 }, o.state), greet: { vid: at, lines: ['', '지금은 급한 일이 없네.', ''], quest: o.quiet || !rows.length ? null : { item: rows[0].item, remain: 1 } }, nearVid: far ? null : at, me: { x: me.x, y: me.y + far * 32 }, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC,
      recipes: { pickaxe: { cost: { wood: 3 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 1, fiber: 2 } } }, bldRecipes: {}, cookRecipes: { gm: { label: '구운 피라미', forItem: 'minnow', cost: { minnow: 1 } } }, foodFx: { food: { hunger: 40 }, berry: { hunger: 6 }, gm: { hunger: 3 } },
      bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, fed: true, bag: { food: 3 }, nearRes: () => ({ x: me.x + 320, y: me.y, d: 320, type: 'tree' }), boardFood: () => null, fishWater: () => ({ adj: true }), winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, tools: [{ id: 'p', type: 'pickaxe', d: 9 }, { id: 'a', type: 'axe', d: 9 }].concat(ROD), held: 'a',
      myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, boards: (v) => (v === at ? { rows, nbr: o.nbr || [], at: 10 } : null), reach: (k, it) => (k === 'ores' ? { ok: true, item: it, list: { ore_copper: { steps: 9, walk: 1, one: 30, first: 30, dug: 0 } } } : k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 321 } : k === 'vein' ? { ok: true, item: it, dir: '남쪽', steps: 12, around: false } : k === 'food' ? { ok: false } : null), vvLack: o.lack || [], vvNeed: null }, o.I || {});
    X.__I = I; const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { i: p.item, k: p.qItem, stage: p.stage, d: !!p.deliver, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: !!p.target }; };
  const E = { bag: { twig: 1 } }, HU = { bag: { twig: 1 }, held: 'r', hunger: 46, bodyNeed: { thirst: 0, hunger: 1, cold: 0 } }, r = {};   // E = 가방에 먹을 것 0 · 안 배고픔 · HU = 배고픔 1단계
  // ㉠
  r.none = [plan([], { lack: LK, nbr: NBR, I: HU }), plan([], { lack: LK, nbr: NBR, I: Object.assign({ vvOpenFor: null }, E) }), plan([], { lack: LK, nbr: NBR, I: E }), plan([], { nbr: NBR, I: E }), plan([], { I: Object.assign({}, E, { held: 'r' }) }), plan([])];
  r.first = [plan([], { lack: LK, state: { firstDone: true } }).i, plan([], { state: { firstDone: true } }).i];   // 첫 의뢰가 지난 뒤(이웃 마을 부탁을 먼저 채움)
  r.late = plan([row('wood')], { quiet: true }); r.lot = plan([], { lack: LK, state: { lotOk: true, lot: { x: 9000, y: 0, r: 5 } } }).stage;
  const peek = (g) => { sent.length = 0; CLK.t += 1e6; X.__g = g; vm.runInContext('onbGreetGot = __g; onbBoardAsk = null; onbBoardPeek({ nearVid: 1, homeOwn: false, state: { vid: 1 }, trip: null })', X); return sent.length; };
  r.peek = [peek({ vid: 1, quest: null }), peek(null)];
  //   연장이 없으면 재료 자리(덤불)를 가리킨다 — 마을 재료 · 이웃 마을 부탁 둘 다
  const NT = { recipes: { axe: { label: '돌도끼', cost: { twig: 1 } } }, toolCfg: Object.assign({}, TC, { bare: { twig: ['berry_bush'] } }), nearRes: () => ({ x: me.x + 320, y: me.y, d: 320, type: 'berry_bush' }), tools: [], held: null };
  r.tool = [plan([], { lack: LK, I: NT }), plan([], { vid: 1, I: Object.assign({}, NT, { nearVid: 2, trip: { vid: 2, name: '나', item: 'wood', n: 5, t: 5 }, boards: (v) => (v === 2 ? { rows: [Object.assign(row('wood'), { rewN: 30 })], nbr: [], at: 10 } : { rows: [], nbr: [], at: 10 }) }) })];
  // ㉡
  r.ore = [plan([ORE], { lack: LK, nbr: NBR, I: E }), plan([ORE], { nbr: NBR, I: E }), plan([ORE], { I: E })]; r.oreFirst = plan([ORE], { lack: LK, state: { firstDone: true } }).i; r.oreFish = plan([ORE, FISH], { lack: LK, I: { held: 'r' } });
  r.oreHome = plan([ORE], { lack: LK, state: { own: { need: 5 } } }).k;
  // ㉢
  const H = (bag, o) => Object.assign({ bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, hunger: 46, fed: false, winterOff: true, held: 'r', bag }, o);
  r.give = [plan([FISH], { I: H({ minnow: 5 }) }), plan([FISH], { I: H({ minnow: 5, berry: 2 }) }), plan([FISH, ORE], { I: H({ minnow: 5 }) })]; r.low = plan([FISH], { I: H({ minnow: 5 }, { hunger: 20 }) }); r.lowFar = plan([FISH], { far: 60, I: H({ minnow: 5 }, { hunger: 20 }) }); r.far = [[216, 46], [1200, 46], [216, 24], [216, 46, 0]].map(([far, hunger, drain]) => plan([FISH], { far, I: H({ minnow: 5 }, { hunger, fishPile: { sps: 2, drain: drain === 0 ? NaN : 0.05, st: 1 } }) }).d); r.nbrGive = plan([FISH], { vid: 2, I: H({ minnow: 5, berry: 2 }) });
  // ㉣ 문이 열린 뒤(먼 빈터 · 빈터 안)
  const lot = (at, o) => plan([], { state: { lotOk: true, lot: { x: at, y: me.y, r: 160 } }, I: H({ twig: 1 }, Object.assign({ join: { member: true }, firstJoin: { cost: { wood: 5, stone: 5 } } }, o)) });
  r.won = [lot(9000), lot(me.x), lot(9000, { winterOff: false }), lot(me.x, { bodyNeed: { thirst: 0, hunger: 0, cold: 0 } })];
  return r;
}
const seq = (a) => a.map((q) => q.i).join('|');
const T = {
  a: (r) => seq(r.none) === '물고기 낚기|마을 창 열기|마을 재료 — 나무 모으기|이웃 마을 부탁 — 나|물고기 낚기|쉬어 가기',
  b: (r) => seq(r.ore.slice(0, 2)) === '마을 재료 — 나무 모으기|이웃 마을 부탁 — 나' && r.ore[2].k === 'ore_copper',
  e: (r) => r.tool.every((q) => / 만들기$/.test(q.i) && q.at),
  c: (r) => r.give.every((q) => q.d && /납품/.test(q.t)),
  d: (r) => r.won.slice(0, 2).every((q) => q.i === '물고기 낚기') && r.won.slice(2).every((q) => q.i !== '물고기 낚기'),
};
const R = client(LSRC);
console.log('\n=== 빈터 문을 여는 길 먼저 (T2414) ===');
ok(T.a(R), '㉠ 걸린 부탁 0 — 배고프면 먹을 것 → 마을 창 → 마을 재료 → 이웃 마을 부탁 → 하루치 먹을 것 모으기 → 쉬어 가기', seq(R.none));
ok(/2번 더 하면 촌장이 빈터를 내어 줍니다/.test(R.none[2].t) && /2번 더/.test(R.none[3].t) && !/빈터/.test(R.none[0].t), '㉠ 까닭 한 줄(빈터까지 몇 번) · 먹을 것 칸에는 없음', R.none[2].t);
ok(R.first[0] === '마을 재료 — 나무 모으기' && R.first[1] === '게시판 의뢰 하기', '㉠ 첫 의뢰가 지난 뒤에도 · 할 것이 없으면 종전 칸', R.first.join(' · '));
ok(R.late.k === 'wood' && R.lot === 'lot', '㉠ 인사 뒤에 걸린 제 마을 부탁도 말함 · 빈터가 열렸으면 빈터로', `${R.late.i} · ${R.lot}`);
ok(R.peek.join() === '1,0', '㉠ 부탁이 0 이어도 인사를 받았으면 게시판을 한 번 묻는다 · 인사 전이면 안 묻음', R.peek.join());
ok(T.e(R), '㉠ 연장이 없으면 그 재료(덤불)의 자리를 가리킨다 — 마을 재료 · 이웃 마을 부탁', R.tool.map((q) => `${q.i} ${q.at}`).join(' · '));
ok(T.b(R), '㉡ 광석뿐(기대 30분) — 마을 재료 → 이웃 마을 부탁 → 할 것이 없으면 그 광석', `${seq(R.ore)}`);
ok(/구리 광석 부탁은 그 뒤에 해도 됩니다/.test(R.ore[0].t) && R.oreFirst === '마을 재료 — 나무 모으기', '㉡ 미룬 광석 부탁을 끝에 적음 · 첫 의뢰가 지난 뒤에도', R.ore[0].t);
ok(R.oreFish.k === 'fish' && R.oreHome === 'ore_copper', '㉡ 제 마을 물고기 부탁이 같이 있으면 그것(하나로 열림) · 빈터 문과 상관없는 사람은 종전', `${R.oreFish.i} · ${R.oreHome}`);
ok(T.c(R), '㉢ 다 모아 들었으면 배고픔 1단계 · 첫 끼 앞이라도 내기 먼저(베리를 들었어도)', seq(R.give));
ok(R.low.d && R.lowFar.stage === 'eat' && !R.lowFar.d && !R.nbrGive.d, '㉢ 허기 20 — 그 마을 한복판이면 내고(T2503) · 열 걸음 밖이면 먹기 · 이웃 마을 부탁이면 종전대로 먹기 먼저', `${R.low.i} · ${R.nbrGive.i}`);
ok(R.far.join() === 'true,false,false,false', '㉢ 200걸음 밖이라도 닿을 때 허기가 20 위면 내기 먼저(216걸음 · 허기 46) · 1200걸음 · 허기 24 · 깎이는 값을 모르면 종전', R.far.join());
ok(T.d(R), '㉣ 겨울에 문이 열려도 배고프면 낚시가 먼저(먼 빈터 · 빈터 안) · 철 안이거나 안 고프면 종전', seq(R.won));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; if (s.n === 1) red = !f(client(s.src)); return { n: s.n, red }; };
const b1 = bait('const door = () => (no ? onbDoorTail(I, s, onbIdlePlan(Object.assign({}, I, { idleAll: true }), K, s)) : null);', 'const door = () => null;', T.a);
const b4 = bait('if (dr || sf) p = dr || sf;', 'if (sf) p = sf;', T.a), b5 = bait('&& onbGuestFood(I, K)) || idle() ||', '&& onbGuestFood(I, K)) || onbGuestFood(I, K) || idle() ||', T.b);
const b6 = bait(" && !(x === 'target' && !base.target)", '', T.e);
const b2 = bait('(q.late || (q.ore && no))', 'q.late', T.b);
const b3 = bait("const onbDoorAsk = (I, s, p) => !!(p && p.deliver && onbNoLot(I, s) && p.gate === s.vid);", 'const onbDoorAsk = () => false;', T.c);
const b7 = bait(" || p.claimStep || p.stage === 'lot')", ')', T.d);
ok(b1.n === 1 && b1.red, '미끼 ㉠ 쉬어 가기 앞 문을 되돌림 → ㉠ 빨강 — 바꾼 자리 1곳', `${b1.n}`);
ok(b4.n === 1 && b4.red && b5.n === 1 && b5.red, '미끼 ㉣ 하루치 모으기를 문 여는 길 앞으로 되돌림(부탁 0 · 광석뿐) → ㉠ · ㉡ 빨강 — 바꾼 자리 1곳씩', `${b4.n} · ${b5.n}`);
ok(b6.n === 1 && b6.red, '미끼 ㉤ 빈 목표가 재료 자리를 지우게 되돌림 → ㉠ 빨강 — 바꾼 자리 1곳', `${b6.n}`);
ok(b2.n === 1 && b2.red, '미끼 ㉡ 여러 날짜리 광석만 미룸 → ㉡ 빨강 — 바꾼 자리 1곳', `${b2.n}`);
ok(b3.n === 1 && b3.red, '미끼 ㉢ 첫 끼 앞 납품을 되돌림 → ㉢ 빨강 — 바꾼 자리 1곳', `${b3.n}`);
ok(b7.n === 1 && b7.red, '미끼 ㉥ 문이 열린 뒤 겨울 낚시를 뺌 → ㉣ 빨강 — 바꾼 자리 1곳', `${b7.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
