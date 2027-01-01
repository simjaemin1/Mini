#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2498-door-meal.js — 첫 부탁 코앞에서 낚싯대를 만들러 돌아서지 않는다 · 안 쓰는 연장 알림은 몸 뒤로 (T2498) ===
// ★왜 [지시 T2498] 가을 임업1 손님이 첫 부탁(어촌13 · 돌 5개) 273걸음 앞에서 71걸음 뒤 잔가지로 돌아서 다섯 판 모두 8.5 ~ 16.8분을 낚싯대 만들고 낚고 굽는 데 썼다. 삯이 곡식이라 내자마자 먹을 수 있었다.
//   겨울 임업1 손님은 잔가지를 줍다 나무를 눌러 「돌도끼가 있어야」가 오자 물고기 부탁과 배고픔보다 그 칸이 앞에 서서 3.5분을 썼다.
// 제품 칸(`onbNextPlan` · `onbNearFirst` · `onbFishLadder` · `onbNeedLater`)을 vm 에 그대로 올려 부른다.
//   ① 가는 길 — 낚싯대부터 만드는 끼니는 첫 입까지의 초와 견줘 남은 길이 짧고, 닿아서 구하는 일까지 해도 급한 단계가 아니면 마저 감. 가기로 했으면 급한 단계가 될 셈일 때만 돌아섬
//   ② 재료가 다 곁 · 일까지 하면 급한 단계 · 일이 긺(갈대가 먼 둘레) · 못 먹는 삯 · 삯을 모름 · 급한 몸 · 돌아오는 길 = 종전
//   ③ 닿은 뒤 — 게시판을 봤으면 구하는 일이 먼저(마을 문 안 · 밖) · 급한 단계가 될 몸 = 먹는 것이 먼저(낚싯대를 가진 손님도 같은 셈 — T2500)
//   ④ 연장 알림 — 그 연장이 안 드는 부탁 · 시작한 끼니면 그 뒤 · 그 연장이 드는 부탁이면 종전대로 앞(배고파도) · 아무 일도 없으면 종전대로 앞
// 미끼: ㉠ 첫 입까지의 초를 안 셈(종전) → ① · ㉡ 닿은 뒤 일을 안 셈 → ② · ㉢ 삯을 안 봄 → ② · ㉣ 서버가 답한 갈대 걸음을 안 봄 → ② · ㉤ 게시판을 본 것을 안 봄 → ③ · ㉥ 닿으면 늘 먹기(종전) → ③ · ㉦ 알림이 늘 앞(종전) → ④ · ㉧ 드는 부탁에도 뒤로 → ④ · ㉨ 가기로 한 뒤에도 걸음으로 다시 견줌 → ①
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, BODY = require(path.join(ROOT, 'server/body.js')), KC = require(path.join(ROOT, 'server/kcal.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = 32, O = { x: 40000, y: 40000 }, E = (n, m) => ({ x: O.x + n * S, y: O.y + (m || 0) * S });
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['crude_axe'], make: 'crude_axe', act: '벨', gives: 'wood' }, quarry: { ok: ['crude_pick'], make: 'crude_pick', act: '캘', gives: 'stone' } } };
const RC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 }, label: '급조 돌도끼' }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 }, label: '조잡한 돌괭이' } };

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myAbsPredicted: { x: O.x, y: O.y }, worldClock: { serverNowOffset: 0 }, vvJosa: (w, a) => a };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const base = (o) => Object.assign({ me: O, off: { x: 0, y: 0 }, wordsCell: S, words: () => '북쪽', wordsNear: 2, itemKo: (k) => k, weights: { stone: 4, wood: 2 }, bag: {}, carry: { kg: 2, cap: 25, mv: 1 }, foodFx: { food: { hunger: KC.hungerOf('food') }, grilled_crucian: { hunger: 3.4 } }, cookRecipes: { grilled_crucian: { forItem: 'crucian' } }, toolCfg: TC, recipes: RC, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, tools: [], held: null,
    state: { vid: 1, lotOk: false }, bodyNeed: {}, hunger: 80, thirst: 80, anchor: () => null, reach: () => null, nearRes: () => null, nearReed: () => null, winterOff: true, homeOwn: false, fed: true, fishPile: { st: 1, sps: 2, drain: 0.05, cookSec: 20, fishSec: 12 } }, o);
  return { X,
    near: (I, p, q, go) => { X.__go = go || ''; X.__I = base(I); X.__p = p; X.__q = q; return vm.runInContext("(() => { const f = onbNextPlan0; onbNearSaw = { hunger: { v: __I.hunger, t: Date.now(), r: 0.042 } }; onbNearGo = __go; onbNextPlan0 = () => Object.assign({}, __p); try { return onbNearFirst(__I, __q); } finally { onbNextPlan0 = f; } })()", X); },
    ladder: (I) => { X.__I = base(I); return vm.runInContext("onbFishLadder(__I, (k) => ({ k }), () => ({ txt: '', where: null }))", X); },
    plan: (I) => { X.__I = base(I); return vm.runInContext("onbNearSaw = {}; onbNearGo = ''; onbNextPlan(__I)", X); } };
}

// ① ② ③ — go = 남은 길 · f = 낚싯대 재료까지 걸음(뒤쪽) · 삯 = 들은 줄의 take
const TR = { vid: 2, name: '저쪽', item: 'stone', n: 5, t: 10 }, AT = { reach: 'trip', gate: 2 }, GO = (o) => Object.assign({ stage: 'quest', tripStep: true, trip: TR, item: '저쪽 마을로 가기', guide: ['저쪽 마을은'] }, AT, o), DIG = () => ({ stage: 'quest', tripStep: true, questStep: true, trip: TR, qVid: 2, qItem: 'stone', item: '저쪽 부탁', guide: ['바위는'] });
const rod = (f) => ({ stage: 'eat', body: 'hunger', fishLadder: true, selfFood: 'rodMat', item: '잔가지 모으기', guide: ['배가 고픕니다.'], target: E(-f) }), fish = { stage: 'eat', body: 'hunger', fishLadder: true, selfFood: 'fish', item: '물고기 낚기', guide: ['배가 고픕니다.'] };
const nbr = (take) => ({ at: 5, rows: [], nbr: [{ vid: 2, name: '저쪽', item: 'stone', n: 5, qty: 5, remain: 5, rewN: 26, take, way: true, min: 5, steps: 600, ago: 0 }] }), seen = (take) => ({ at: 20, rows: [{ item: 'stone', qty: 5, remain: 5, rewN: 26, take }], nbr: [] });
const all = (d) => (ks) => { for (const k of ks) if (d[k] != null) return { x: E(-d[k]).x, y: E(-d[k]).y, res: k, type: k }; return null; };
const trip = (go, h, o) => Object.assign({ trip: TR, nearVid: null, bodyNeed: { hunger: 1 }, hunger: h, thirst: 60, nearRes: all({ berry_bush: 71 }), fishWater: () => null, anchor: (v) => (v === 2 ? Object.assign({ name: '저쪽' }, E(go)) : Object.assign({ name: '이쪽' }, E(-600))), boards: (v) => (v === 1 ? nbr('food') : null), reach: (k) => (k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: go, x: O.x, y: O.y } : null) }, o);
const there = (h, o) => trip(4, h, Object.assign({ nearVid: 2, thirst: 45, boards: (v) => (v === 2 ? seen('food') : nbr('food')), nearRes: all({ berry_bush: 12, rock: 14 }) }, o)), far = (d) => (k) => (k === 'reed' ? { kind: 'reed', ok: true, dir: '북쪽', steps: d, x: O.x, y: O.y } : k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: 4, x: O.x, y: O.y } : null), noFiber = (ks) => (ks.indexOf('rock') >= 0 ? { x: E(-9).x, y: E(-9).y, res: 'rock', type: 'rock' } : null);
const WAY = [
  ['① 273걸음 남음 · 잔가지 71걸음 뒤 · 허기 47', [trip(273, 47), GO(), rod(71)], true],
  ['① 150걸음 남음 · 재료가 스무 걸음 안', [trip(150, 50, { nearRes: all({ berry_bush: 20 }) }), GO(), rod(20)], true],
  ['② 300걸음 남음 · 재료와 물이 다 곁 — 여기서 먹는 편이 짧음', [trip(300, 50, { nearRes: all({ berry_bush: 3 }), fishWater: () => ({ adj: true }) }), GO(), rod(3)], false],
  ['① 가기로 한 뒤 덤불 · 물이 곁에 보임 · 234걸음 — 되돌지 않음', [trip(234, 47, { nearRes: all({ berry_bush: 3 }), fishWater: () => ({ adj: true }) }), GO(), rod(3), 'way'], true],
  ['② 가기로 한 뒤라도 급한 단계가 될 셈 · 허기 36', [trip(234, 36), GO(), rod(71), 'way'], false],
  ['② 닿아서 일까지 하면 급한 단계 — 273걸음 · 허기 40', [trip(273, 40), GO(), rod(71)], false],
  ['② 못 먹는 삯(가죽)', [trip(273, 47, { boards: (v) => (v === 1 ? nbr('hide') : null) }), GO(), rod(71)], false],
  ['② 삯을 모름', [trip(273, 47, { boards: () => null }), GO(), rod(71)], false],
  ['② 배고픔 2단계', [trip(100, 26, { bodyNeed: { hunger: 2 } }), GO(), rod(71)], false],
  ['② 돌아오는 길', [trip(100, 50, { trip: Object.assign({ back: true }, TR) }), GO(), rod(71)], false],
  ['③ 마을에 닿아 게시판을 봄 · 허기 37', [there(37), DIG(), rod(12)], true],
  ['③ 게시판을 보고 문 밖 바위로 나섬', [there(37, { nearVid: null }), DIG(), rod(12)], true],
  ['③ 일을 마치기 전에 급한 단계 — 허기 31', [there(31), DIG(), rod(12)], false],
  ['③ 갈대가 150걸음 밖이라 일이 긺 · 허기 35', [there(35, { nearRes: noFiber, reach: far(150) }), DIG(), rod(12)], false],
  ['③ 서버가 답한 갈대가 60걸음 · 허기 37', [there(37, { nearRes: noFiber, reach: far(60) }), DIG(), rod(12)], true],
  ['③ 낚싯대를 가진 손님도 같은 셈([T2500] 카드가 뒤집은 줄)', [there(37, { tools: [{ id: 'r', type: 'crude_rod', d: 25 }], nearVid: null }), DIG(), fish], true],
  ['③ 게시판에 그 부탁이 없음(거둬짐)', [there(37, { boards: (v) => (v === 2 ? { at: 20, rows: [], nbr: [] } : nbr('food')) }), DIG(), rod(12)], false],
];
const way = (src) => WAY.map(([, a]) => ((client(src).near(...a) || {}).nearFirst === 'way')), wg = way(LSRC); WAY.forEach(([n, , w], i) => ok(wg[i] === w, `${n} → ${w ? '그 일이 먼저' : '종전'}`));
{ const p = client(LSRC).near(...WAY[0][1]) || {}, t = (p.guide || []).join(''); ok(/저쪽 마을/.test(t) && /배는 그다음에/.test(t), '① 글 — 가던 마을을 그대로 말하고 배는 그다음이라 함', t); }
{ const q = client(LSRC).ladder({ bodyNeed: { hunger: 1 }, hunger: 45, nearRes: all({ berry_bush: 71 }) }); ok(q && q.selfFood === 'rodMat' && q.fishLadder, '① 진짜 사다리 — 낚싯대가 없는 손님의 끼니 칸이 그 표지(rodMat)를 싣는다', q && q.item);
  const r = client(LSRC).ladder({ bodyNeed: { hunger: 1 }, hunger: 45, bag: { twig: 1, fiber: 2 } }); ok(r && r.selfFood === 'rod', '① 진짜 사다리 — 재료를 다 모았으면 rod', r && r.item); }
{ const C = client(LSRC), b = vm.runInContext('ONB_NEAR_FLOOR.hunger', C.X), W = 100 * (1 - BODY.STAGE_AT.hunger[1] - 0.04); ok(Math.abs(b - W) < 0.05, '② 급한 단계로 드는 허기 = 서버 2단계', `${b} · ${W.toFixed(2)}`); }

// ④ 연장 알림 — 진짜 칸 차례(`onbNextPlan0`)로
const ask = (item, n, o) => Object.assign({ need: { verb: 'chop' }, needSoft: false, nearVid: 1, arrive: { vid: 1, name: '이쪽' }, anchor: () => Object.assign({ name: '이쪽' }, E(0)), greet: { vid: 1, lines: ['', '', '구해 오게'], quest: { item, remain: n } }, state: { vid: 1, lotOk: false }, nearRes: all({ berry_bush: 8, rock: 9, tree: 7 }), boards: (v) => (v === 1 ? { at: 5, rows: [{ item, qty: n, remain: n, rewN: 26, take: 'food', give: item === 'fish' ? ['crucian'] : [item] }], nbr: [] } : null), fishWater: () => ({ adj: true }) }, o);
const AXE = (p) => !!(p && p.stage === 'tool'), hungry = { bodyNeed: { hunger: 1 }, hunger: 45, mealGo: true };   // 시작한 끼니를 잇는 배고픔 1단계
const TOOL = [
  ['④ 물고기 부탁 — 도끼가 안 듦', [ask('fish', 3)], false],
  ['④ 물고기 부탁 · 배고픔 1단계', [ask('fish', 3, hungry)], false],
  ['④ 부탁 없음', [ask('fish', 3, { greet: { vid: 1, lines: ['', '급한 일이 없네'], quest: null }, boards: () => null, state: { vid: 1, lotOk: false, shelter: { vid: 1, x: O.x, y: O.y } } })], true],
  ['④ 나무 부탁 — 도끼가 듦', [ask('wood', 5)], true],
  ['④ 나무 부탁 · 배고픔 1단계', [ask('wood', 5, hungry)], true],
  ['④ 인사 전 — 다른 할 일이 없음', [ask('fish', 3, { greet: null, boards: () => null })], true],
];
const tool = (src) => TOOL.map(([, a]) => AXE(client(src).plan(...a))), tg = tool(LSRC); TOOL.forEach(([n, a, w], i) => { const p = client(LSRC).plan(...a); ok(tg[i] === w, `${n} → ${w ? '알림이 앞(종전)' : '그 일이 앞'}`, p && `${p.stage} · ${p.item}`); });
ok(TOOL.every(([, a]) => { const C = client(LSRC), p = C.plan(Object.assign({}, a[0], { need: null })), q = C.plan(a[0]); return AXE(q) || J(p.item) === J(q.item); }), '④ 뒤로 물러난 칸은 알림이 없을 때와 같은 칸');

console.log('\n미끼');
const red = (g, R) => R.filter((r, i) => g[i] !== r[2]).map((r) => r[0]), b = (x, y) => LB.swap(LSRC, x, y);
const m1 = b("const rd = T === go0 ? onbRodMeal(I, q) : null", 'const rd = null'), m2 = b("sec = (there ? back : go / v) + jb + (om || 0);", "sec = (there ? back : go / v) + (om || 0);"), m3 = b('pays = rm != null && onbTripPaysFood(I, T)', 'pays = rm != null'), m4 = b('A && A.ok) M[k] =', 'false) M[k] =');
const m5 = b('|| I.nearVid === T.vid || onbTripSeen(I, T))) {', '|| I.nearVid === T.vid)) {'), m6 = b('    if (jb != null) {', '    if (jb != null && !there) {'), m7 = b('const nl = tp0 && !I.needSoft ? onbNeedLater(I) : null;', 'const nl = null;'), m8 = b('return v && (w.verb === n.verb', 'return false && (w.verb === n.verb');
const m9 = b("there || onbNearGo === 'way' ? [0, 1]", 'there ? [0, 1]');
const g = (m, f, T) => red(f(m.src), T), hit = (m, r, k, re) => m.n === 1 && r.length === k && re.test(r[0]); let r;
r = g(m1, way, WAY); ok(hit(m1, r, 6, /^① 273/), '미끼 ㉠ 첫 입까지의 초를 안 셈(종전) → ① 빨강 — 바꾼 자리 1곳', J(r));
r = g(m2, way, WAY); ok(hit(m2, r, 4, /^② 가기로 한 뒤라도/), '미끼 ㉡ 닿은 뒤 일을 안 셈 → ② 빨강 — 바꾼 자리 1곳', J(r));
r = g(m3, way, WAY); ok(hit(m3, r, 2, /^② 못 먹는/), '미끼 ㉢ 삯을 안 봄 → ② 빨강 — 바꾼 자리 1곳', J(r));
r = g(m4, way, WAY); ok(hit(m4, r, 1, /^③ 서버가 답한 갈대/), '미끼 ㉣ 서버가 답한 갈대 걸음을 안 봄 → ③ 빨강 — 바꾼 자리 1곳', J(r));
r = g(m5, way, WAY); ok(hit(m5, r, 2, /^③ 게시판을 보고/), '미끼 ㉤ 게시판을 본 것을 안 봄 → ③ 빨강 — 바꾼 자리 1곳', J(r));
r = g(m6, way, WAY); ok(hit(m6, r, 4, /^③ 마을에/), '미끼 ㉥ 닿으면 늘 먹기(종전) → ③ 빨강 — 바꾼 자리 1곳', J(r));
r = g(m7, tool, TOOL); ok(hit(m7, r, 2, /^④ 물고기/), '미끼 ㉦ 알림이 늘 앞(종전) → ④ 빨강 — 바꾼 자리 1곳', J(r));
r = g(m8, tool, TOOL); ok(hit(m8, r, 1, /^④ 나무 부탁 · 배고픔/), '미끼 ㉧ 드는 부탁에도 뒤로 → ④ 빨강 — 바꾼 자리 1곳', J(r));
r = g(m9, way, WAY); ok(hit(m9, r, 1, /^① 가기로/), '미끼 ㉨ 가기로 한 뒤에도 걸음으로 다시 견줌 → ① 빨강 — 바꾼 자리 1곳', J(r));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
