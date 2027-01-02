#!/usr/bin/env node
// @regress
// @bait 12
// === scripts/test-t2503-here-first.js — 선 자리에서 단추 몇 번이면 끝나는 일은 몸이 급해도 먼저 (T2503) ===
// ★왜 [지시 T2503] 겨울 임업1 손님이 움집터에서 이엉 셋을 들고 마지막 단추 하나를 남긴 채 허기 26 의 끼니 칸에 밀려 223걸음 밖으로 나갔다가 9분 뒤에 돌아왔다.
// 제품 칸(`onbNextPlan` · `onbHereFirst`)을 vm 에 그대로 올려 부른다. 움집 단계 · 드는 것은 서버 표.
//   ① 진짜 칸 차례 — 움집터 곁 · 재료 다 있음 · 배고픔 · 목마름 · 추위 2단계 → 움집 올리기 · 올리고 나면 먹는 칸
//   ② 체력이 깎이는 단계(3) · 먹을 것이 손에 있음 · 물이 바로 곁 → 몸이 먼저
//   ③ 거리 — 열 걸음 안이면 그 일 · 넘거나 물 · 바위가 끼면 몸이 먼저
//   ④ 터 잡기 — 값이 다 있으면 먼저 · 모자라거나 옮길 자리가 멀면 몸이 먼저  ⑤ 부탁 내기 — 마을 한복판에서 열 걸음 안
//   ⑥ 만들기 — 열 초 안(단추 셋까지) · 낚싯대가 없으면 잔가지 · 풀은 안 씀(움집터 곁은 빼고)
//   ⑦ 서버가 거절해 같은 일이 30초 그대로면 몸에 자리를 내주고 · 하나라도 나아가면 다시 셈  ⑧ 물어만 봐서는 칸들의 기억이 안 바뀜  ⑨ 1초에 한 번만 물음
// 미끼: ㉠ 안 세움(종전) → ① · ㉡ 깎이는 단계를 안 봄 → ② · ㉢ 손에 든 먹을 것을 안 봄 → ② · ㉣ 거리를 안 봄 → ③ · ㉤ 터 값을 안 셈 → ④ · ㉥ 납품 자리를 안 봄 → ⑤ · ㉦ 만드는 초를 안 봄 → ⑥ · ㉧ 낚싯대 몫을 안 지킴 → ⑥ · ㉨ 거절을 안 봄 → ⑦ · ㉩ 기억을 안 되돌림 → ⑧ · ㉪ 그릴 때마다 물음 → ⑨ · ㉫ 길 답으로 말하는 움집터를 놓침 → ③
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, HS = require(path.join(ROOT, 'server/hut-stages.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = 32, O = { x: 40000, y: 40000 }, E = (n) => ({ x: O.x + n * S, y: O.y }), SM = HS.SMALL_STAGES, N = SM.length, LAST = SM[N - 1].need;
const row = (s) => ({ need: Object.assign({}, s.need), tool: s.tool || null, label: s.label }), FL = { side: 3, cost: { wood: 12, stone: 8 }, stages: { small: SM.map(row), big: HS.HUT_STAGES.map(row) }, recipes: Object.fromEntries(Object.entries(HS.HUT_RECIPES).map(([k, r]) => [k, { from: r.from, to: r.to, tool: r.requiresTool || null }])) };
const RC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } } }, ROD = { id: 'r', type: 'crude_rod', d: 25 }, W = Object.fromEntries(['wood', 'stone', 'fiber', 'pillar', 'rafter', 'thatch'].map((k) => [k, KG(k)]));

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, URLSearchParams, __T: 1e12, location: { search: '' }, document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myAbsPredicted: { x: O.x, y: O.y }, vvJosa: (w, a) => a };
  X.Date = class extends Date { static now() { return X.__T; } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const base = (o) => Object.assign({ me: O, off: { x: 0, y: 0 }, wordsCell: S, words: () => '북쪽', wordsNear: 2, itemKo: (k) => k, weights: W, bag: {}, carry: { kg: 2, cap: 25, mv: 1 }, foodFx: { food: { hunger: 20 } }, cookRecipes: {}, toolCfg: { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: {}, verbs: {} }, recipes: RC, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, tools: [ROD], held: 'r',
    state: { vid: 1, lotOk: true, lot: { x: O.x, y: O.y, r: 320 } }, join: { member: { vid: 1 } }, firstJoin: { cost: FL.cost }, firstLot: FL, bodyNeed: {}, hunger: 80, thirst: 80, anchor: () => null, reach: () => null, nearRes: () => null, nearReed: () => null, winterOff: true, fed: true, fishPile: { st: 1, sps: 2, drain: 0.05, cookSec: 20, fishSec: 12 } }, o);
  //   at = 이 물음이 오는 때(초) — 한 손님이 이어서 묻는다
  return { X, here: (I, p, q, at) => { X.__T = 1e12 + (at || 0) * 1000; X.__I = base(I); X.__p = p; X.__q = q; return vm.runInContext("(() => { if (typeof onbHereFirst !== 'function') return null; const f = onbNextPlan0; onbNextPlan0 = () => JSON.parse(JSON.stringify(__p)); try { return onbHereFirst(__I, __q); } finally { onbNextPlan0 = f; } })()", X); },
    plan: (I) => { X.__I = base(I); return vm.runInContext('onbNextPlan(__I)', X); } };
}
const RED = (src, T) => T.filter(([, a, w]) => !!client(src).here(...a) !== w).map((r) => r[0]), run = (T) => { const r = RED(LSRC, T); T.forEach(([n, , w]) => ok(!r.includes(n), `${n} → ${w ? '그 일이 먼저' : '몸이 먼저'}`)); };
const eat = (o) => Object.assign({ stage: 'eat', body: 'hunger', fishLadder: true, selfFood: 'fish', item: '물고기 낚기', guide: ['배가 고픕니다.'], target: E(-200) }, o), sip = { stage: 'drink', body: 'thirst', item: '물 마시기', guide: ['목이 마릅니다.'], target: E(-90) }, warm = { stage: 'fire', body: 'cold', item: '몸 녹이기', guide: ['춥습니다.'], target: E(-90) };
const hu = (n, o) => Object.assign({ bodyNeed: { hunger: n }, hunger: 26 }, o), site = (d) => ({ id: 's', stage: N - 1, small: true, x: E(d).x, y: O.y, near: d <= 3 });

// ① 진짜 칸 차례
const AT = (B, o) => Object.assign({ bodyNeed: B, hunger: B.hunger ? 26 : 80, thirst: B.thirst ? 29 : 80, myLot: { x: O.x, y: O.y, inside: true }, myLot9: { x: O.x, y: O.y, inside: true }, mySite: site(1), bag: Object.assign({}, LAST), fishWater: () => null }, o);
const REAL = [['① 배고픔 2단계 · 마지막 단계 재료를 다 듦', AT({ hunger: 2 }), true], ['① 목마름 2단계', AT({ thirst: 2 }), true], ['① 추위 2단계', AT({ cold: 2 }), true], ['① 재료가 하나 모자람 — 먹으러 감', AT({ hunger: 2 }, { bag: {} }), false], ['① 체력이 깎이는 배고픔', AT({ hunger: 3 }), false]];
const real = (src) => REAL.filter(([, I, w]) => ((client(src).plan(I) || {}).btn === 'hut') !== w).map((r) => r[0]), rg = real(LSRC);
REAL.forEach(([n, I, w]) => { const p = client(LSRC).plan(I); ok(!rg.includes(n), `${n} → ${w ? '움집 올리기' : '몸이 먼저'}`, p && p.item); });
{ const p = client(LSRC).plan(AT({ hunger: 2 })), q = client(LSRC).plan(AT({ hunger: 2 }, { mySite: null, myHut: true, bag: {} })); ok(/배는 그다음에/.test(p.guide.map((x) => x.k || x).join('')) && !!q.body, '① 까닭 한 줄을 붙이고 · 집이 서면 바로 먹는 칸', q.item); }

//   나머지 일도 진짜 칸 차례로(지은 칸 말고 제품이 낸 칸) — 급하지 않을 때와 같은 일이 서야 한다
const OTHER = [['터파기', { mySite: null, bag: { pillar: 2 } }], ['마을 가입', { state: { vid: 1 }, join: { offer: 1 }, nearVid: 1, anchor: () => O, mySite: null, myLot: null, myLot9: null }], ['터 잡기', { mySite: null, myLot: null, myLot9: null, inLot: true, bag: FL.cost, inv: FL.cost }], ['이엉 만들기', { bag: { fiber: 12 } }]];
for (const [n, o] of OTHER) { const at = (B) => (client(LSRC).plan(AT(B, o)) || {}).item, c = at({}), r = [{ hunger: 2 }, { thirst: 2 }, { cold: 2 }].map(at); ok(c && r.every((x) => x === c) && !/찾기|피우기/.test(c), `① ${n} — 배고픔 · 목마름 · 추위 2단계에도 먼저`, J([c, ...r])); }

const HUT = { stage: 'build', homeStep: true, item: '이엉 얹기', btn: 'hut', noun: '움집터', guide: ['움집'] }, WALK = (d, o) => Object.assign({}, HUT, { btn: undefined, target: E(d) }, o), BODY = [
  ['② 배고픔 2단계', [hu(2), HUT, eat()], true], ['② 배고픔 3단계', [hu(3), HUT, eat()], false], ['② 배고픔 2 · 추위 3단계', [hu(2, { bodyNeed: { hunger: 2, cold: 3 } }), HUT, eat()], false],
  ['② 먹을 것이 손에 있음', [hu(2), HUT, eat({ food: 'food', btn: undefined })], false], ['② 물이 바로 곁', [{ bodyNeed: { thirst: 2 }, water: () => ({ adj: true }) }, HUT, sip], false], ['② 물이 멂', [{ bodyNeed: { thirst: 2 }, water: () => ({ x: 1, y: 1 }) }, HUT, sip], true], ['② 추위 · 불이 멂', [{ bodyNeed: { cold: 2 } }, HUT, warm], true],
  ['② 안 고픈 손님의 하루치 모으기는 안 건드림', [hu(0), HUT, { stage: 'self', selfFood: 'fish', guide: [] }], false]];
run(BODY);
const FAR = [['③ 움집터 10걸음', [hu(2), WALK(10), eat()], true], ['③ 움집터 11걸음', [hu(2), WALK(11), eat()], false], ['③ 길 답으로 말함(가리킨 것 없음) · 움집터 9걸음', [hu(2, { mySite: site(9) }), WALK(9, { target: null }), eat()], true], ['③ 길 답으로 말함 · 움집터 30걸음', [hu(2, { mySite: site(30) }), WALK(30, { target: null }), eat()], false], ['③ 5걸음이지만 물이 낌', [hu(2, { lineCut: () => true }), WALK(5), eat()], false],
  ['③ 집터에 둔 재료 8걸음', [hu(2), { stage: 'build', homeStep: true, lotTake: true, target: E(8), guide: [] }, eat()], true], ['③ 새 재료를 구하러 나서는 걸음', [hu(2), { stage: 'build', homeStep: true, noun: 'tree', target: E(4), guide: [] }, eat()], false]];
run(FAR);
const CL = { stage: 'claim', claimStep: true, btn: 'claim', guide: [] }, paid = { bag: FL.cost }, LOT = [['④ 터 값이 다 있음', [hu(2, paid), CL, eat()], true], ['④ 돌 하나 모자람', [hu(2, { bag: { wood: 12, stone: 7 } }), CL, eat()], false], ['④ 옮길 자리 14걸음', [hu(2, paid), Object.assign({ spotSteps: 14 }, CL), eat()], false],
  ['④ 빈터 가장자리까지 9걸음', [hu(2, Object.assign({ state: { vid: 1, lotOk: true, lot: { x: E(19).x, y: O.y, r: 320 } } }, paid)), { stage: 'claim', claimStep: true, target: E(19), guide: [] }, eat()], true]];
run(LOT);
const v = (d) => ({ anchor: (i) => (i === 1 ? E(d) : null) }), DV = { stage: 'quest', deliver: true, gate: 1, guide: [] }, ASK = [['⑤ 마을 한복판에 섬', [hu(2, { nearVid: 1, anchor: () => E(6) }), DV, eat()], true], ['⑤ 마을까지 9걸음', [hu(2, v(9)), DV, eat()], true], ['⑤ 마을까지 60걸음', [hu(2, v(60)), DV, eat()], false]];
run(ASK);
const MK = (n, use, o) => Object.assign({ stage: 'build', homeStep: true, item: '만들기', target: null, use, guide: [`제작 창에서 것을 만드십시오${n ? `(${n}번)` : ''}. 제작 창은 `, { k: 'K' }, ' 키로 엽니다.'] }, o), no = { tools: [] }, MAKE = [['⑥ 세 번', [hu(2), MK(3, { fiber: 12 }), eat()], true], ['⑥ 네 번', [hu(2), MK(4, { fiber: 16 }), eat()], false], ['⑥ 한 번(횟수 없는 글)', [hu(2), MK(0, { wood: 5 }), eat()], true],
  ['⑥ 낚싯대 없음 · 풀을 씀', [hu(2, no), MK(3, { fiber: 12 }), eat()], false], ['⑥ 낚싯대 없음 · 나무만 씀', [hu(2, no), MK(2, { wood: 4 }), eat()], true], ['⑥ 낚싯대 없음 · 움집터 곁', [hu(2, Object.assign({ mySite: site(4) }, no)), MK(3, { fiber: 12 }), eat()], true],
  ['⑥ 낚싯대 없음 · 연장 칸(드는 것은 표에서)', [hu(2, no), MK(0, undefined, { step: { do: 'craft', what: 'crude_axe' } }), eat()], false], ['⑥ 낚싯대 만들기는 먹는 일', [hu(2, no), MK(0, {}, { selfFood: 'rod' }), eat()], false]];
run(MAKE);
// ⑦ 같은 손님이 이어 묻는다
const hold = (src) => { const C = client(src), a = (t, b) => !!C.here(hu(2, { bag: b || {} }), HUT, eat(), t); return [a(0), a(20), a(31), a(40), a(41, { thatch: 1 }), a(200)]; }, hg = hold(LSRC);
ok(J(hg) === J([true, true, false, false, true, true]), '⑦ 30초 그대로면 몸이 먼저 · 가방이 바뀌면(나아감) 다시 · 한참 뒤에는 다시 꺼냄', J(hg));

// ⑧ 물어만 보는 것 — 몸이 안 급하면 설 칸을 물어도 칸들의 기억(고른 덤불 · 돌기 · 묶음)이 그대로다(안 되돌리면 물 마시러 걷는 동안 딴 덤불을 붙들어 그 뒤 길이 바뀐다)
const mem = (src) => { const C = client(src).X, run = (t) => vm.runInContext(t, C);
  run(`onbTour = { k: 'fiber' }; onbLotKeep = { came: 1 }; onbHutKeep = { c: 'a' }; onbTrip = null; onbLotPile = null; onbHutReed = null; onbNearGo = ''; onbResAim.set('덤불', { id: 1, said: true }); onbHeldA.set('덤불', { x: 1 });`);
  const see = () => run('JSON.stringify([onbTour, onbLotKeep, onbHutKeep, onbTrip, onbLotPile, onbHutReed, onbNearGo, [...onbResAim], [...onbHeldA]])'), a = see();
  run(`onbNextPlan0 = () => { onbTour = { k: 'wood' }; onbLotKeep.came = 2; onbHutKeep.c = 'b'; onbTrip = {}; onbLotPile = {}; onbHutReed = {}; onbNearGo = 'x'; onbResAim.get('덤불').said = false; onbResAim.set('나무', {}); onbHeldA.delete('덤불'); return { guide: [] }; };
    onbHereFirst({ me: { x: 0, y: 0 }, state: { vid: 1 }, bodyNeed: { hunger: 2 }, hunger: 26 }, { body: 'hunger', guide: [] })`);
  return [a, see()]; };
{ const [a, z] = mem(LSRC); ok(a === z && a.length > 60, '⑧ 물어보기 앞뒤로 기억 아홉 가지가 그대로', a === z ? '' : a + ' → ' + z); }

// ⑨ 묻는 값 — 칸은 0.1초마다 그린다. 없다고 나오면 1초 쉬고 · 가방이 바뀌거나 칸을 옮기면 바로 · 서버에는 받아 둔 답만 묻는다
const asks = (src) => { const C = client(src).X, run = (t) => vm.runInContext(t, C); run(`__n = 0; __r = []; onbNextPlan0 = (I) => { __n++; I.reach('water'); return { guide: [] }; }; __I = { me: { x: 0, y: 0 }, state: { vid: 1 }, bodyNeed: { hunger: 2 }, hunger: 26, bag: {}, reach: (...a) => { __r.push(a[4] === true); return null; } };`);
  const go = (t) => { C.__T = 1e12 + t; run(`onbHereFirst(__I, { body: 'hunger', guide: [] })`); }; for (let t = 0; t < 2000; t += 100) go(t); const n = run('__n'); run('__I.bag = { wood: 1 }'); go(1950); run('__I.me = { x: 40, y: 0 }'); go(1960); return [n, run('__n') - n, run('__r.every((x) => x)')]; };
{ const a = asks(LSRC); ok(J(a) === '[2,2,true]', '⑨ 선 채 2초(스무 번 그림)에 두 번만 묻고 · 가방이 바뀌거나 칸을 옮기면 바로 · 새 서버 물음 0', J(a)); }

console.log('\n미끼');
const b = (x, y) => LB.swap(LSRC, x, y), hit = (m, r, k, re) => m.n === 1 && r.length === k && re.test(r[0]); let m, r;
m = b('hj = nf ? null : onbHereFirst(I, q0);', 'hj = null;'); r = real(m.src); ok(hit(m, r, 3, /^① 배고픔 2/), '미끼 ㉠ 안 세움(종전) → ① 빨강 — 바꾼 자리 1곳', J(r));
m = b('>= ONB_BODY_DRAIN || onbSickRest(I) || q.body ===', '> ONB_BODY_DRAIN || onbSickRest(I) || q.body ==='); r = RED(m.src, BODY); ok(hit(m, r, 2, /^② 배고픔 3/), '미끼 ㉡ 깎이는 단계를 안 봄 → ② 빨강 — 바꾼 자리 1곳', J(r));
m = b("q.body === 'sick' || q.food || q.btn ||", "q.body === 'sick' || q.btn ||"); r = RED(m.src, BODY); ok(hit(m, r, 1, /^② 먹을 것/), '미끼 ㉢ 손에 든 먹을 것을 안 봄 → ② 빨강 — 바꾼 자리 1곳', J(r));
m = b('- (r || 0)) / cell <= ONB_HERE_STEPS &&', '- (r || 0)) / cell <= 999 &&'); r = RED(m.src, FAR); ok(hit(m, r, 2, /^③ 움집터 11/), '미끼 ㉣ 거리를 안 봄 → ③ 빨강 — 바꾼 자리 1곳', J(r));
m = b('p.target || (p.lotTake ? null : I.mySite || I.myLot)', 'p.target'); r = RED(m.src, FAR); ok(hit(m, r, 1, /^③ 길 답으로 말함\(/), '미끼 ㉫ 길 답으로 말하는 움집터를 놓침 → ③ 빨강 — 바꾼 자리 1곳', J(r));
m = b("< (c[k] | 0))) return ''; return p.btn", "< 0)) return ''; return p.btn"); r = RED(m.src, LOT); ok(hit(m, r, 1, /^④ 돌 하나/), '미끼 ㉤ 터 값을 안 셈 → ④ 빨강 — 바꾼 자리 1곳', J(r));
m = b("onbHereNear(I, a) ? 'deliver' : '';", "true ? 'deliver' : '';"); r = RED(m.src, ASK); ok(hit(m, r, 1, /^⑤ 마을까지 60/), '미끼 ㉥ 납품 자리를 안 봄 → ⑤ 빨강 — 바꾼 자리 1곳', J(r));
m = b('* ONB_HERE_PRESS > ONB_HERE_SEC', '* ONB_HERE_PRESS > 999'); r = RED(m.src, MAKE); ok(hit(m, r, 1, /^⑥ 네 번/), '미끼 ㉦ 만드는 초를 안 봄 → ⑥ 빨강 — 바꾼 자리 1곳', J(r));
m = b("some((k) => rod[k] > 0) ? 'make'", "some((k) => false) ? 'make'"); r = RED(m.src, MAKE); ok(hit(m, r, 2, /^⑥ 낚싯대 없음 · 풀/), '미끼 ㉧ 낚싯대 몫을 안 지킴 → ⑥ 빨강 — 바꾼 자리 1곳', J(r));
m = b('if (now - onbHere.t > ONB_HERE_MS) return null;', ''); r = hold(m.src); ok(m.n === 1 && r[2] === true, '미끼 ㉨ 거절을 안 봄 → ⑦ 빨강 — 바꾼 자리 1곳', J(r));
m = b('[onbTour, onbLotKeep, onbHutKeep] = k;', ''); { const [a, z] = mem(m.src); ok(m.n === 1 && a !== z, '미끼 ㉩ 기억을 안 되돌림 → ⑧ 빨강 — 바꾼 자리 1곳'); }
m = b('now - onbHereNo.t < ONB_HERE_ASK', 'false'); r = asks(m.src); ok(m.n === 1 && r[0] === 20, '미끼 ㉪ 그릴 때마다 물음 → ⑨ 빨강 — 바꾼 자리 1곳', J(r));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
