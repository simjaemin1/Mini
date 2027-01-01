#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2492-wood-drop.js — 불에 쓸 나무를 내려놓으라 하고 또 베라 하지 않는다 · 집터에서 먼 나무로 나설 때 짐을 두고 간다 (T2492) ===
// ★왜 [지시 T2492 · 보고/T2491 6절] 이웃에 낼 나무 15개를 다 지키느라 불 나무 3개를 더 베게 한다. 다 벤 순간 「무거운 짐 내려놓기」가 그 3개를 버리게 하고, 또 베라 했다(겨울 광산4 1분 반에 일곱 번 · 온 마을 네 철 셈 2,378번).
// 제품 칸(`onbPayPack` · `onbNextPlan`)을 vm 에 그대로 올려 부른다. 무게 · 걸음 곡선은 서버 표.
//   ① 칸만 따르는 손님(나무 15 → 베기 → 불) — 내려놓고 또 베는 일 0 · 불을 놓음 · 나무 열여덟 넘게 벤 판도
//   ② 불을 놓을 수 있는 칸은 짐 덜기 앞에 선다 · 불을 놓은 뒤에는 종전대로 덜라 함 · 도끼를 드는 사이에도 낼 몫 + 불 몫을 지킴
//   ③ 불 나무를 갖추고 가다 목이 마르면 불 몫은 두고 나머지만 덜라 함 · 배가 안 고프면 종전
//   ④ 집터에서 먼 나무 · 바위로 나설 때 나뉜 짐을 두고 가게 함 · 가까우면 · 받아 둔 답이 없으면 말없음 · 서버에 새로 안 물음
// 미끼: ㉠ 옛 꼴(불 놓는 칸이 쓸 몫을 안 실음) → ① · ㉡ 불 놓기 앞에 안 섬 → ② · ㉢ 도끼를 드는 칸이 몫을 모름 → ② · ㉣ 물 마시는 칸이 불 몫을 모름 → ③ · ㉤ 나무 칸의 걸음을 모름 → ④
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait'), ROOT = path.join(__dirname, '..'), J = JSON.stringify;
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), LSRC = rd('public/client/70-lobby.js'), DW = require(path.join(ROOT, 'public/dir-word.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault, CV = require(path.join(ROOT, 'server/carry.js')).MOVE_CURVE, FG = require(path.join(ROOT, 'server/fish-grill.js')), HS = require(path.join(ROOT, 'server/hut-stages.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const CELL = 32, CAP = 25, W = {}, CR = FG.cookMap(), GR = Object.keys(CR).find((id) => CR[id].forItem === 'crucian');
for (const k of ['wood', 'stone', 'pebble', 'twig', 'fiber', 'pillar', 'rafter', 'thatch', 'crucian', GR]) W[k] = KG(k);
const kgOf = (b) => Object.keys(b).reduce((a, k) => a + b[k] * W[k], 0), mul = (kg) => { const r = kg / CAP; for (let i = 1; i < CV.length; i++) if (r <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * Math.max(0, r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; };
const TRIP = { vid: 2, name: '이웃', item: 'wood', n: 15, got: true, no: [] }, TC = { bare: { pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ko: '나무 베기', act: '벨', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' }, quarry: { ko: '돌 캐기', act: '캘', ok: ['crude_pickaxe'], make: 'crude_pickaxe', gives: 'stone' } } };

function client(src) {
  const W0 = { x: 400.5 * CELL, y: 400.5 * CELL }, at = (d) => ({ x: W0.x - d * CELL, y: W0.y }), mk = (tag) => ({ tagName: tag, style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: mk, body: mk('body') }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: W0.x, y: W0.y }, vvJosa: (w, a) => a };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(rd('public/water-e.js'), X); X.CL_BUILDING_SIZE = CELL; X.isTerrainBlockedAtAbs = () => false; X.isWaterAtAbs = () => false;
  const KO = { wood: '나무', tree: '나무', rock: '바위', stone: '돌', pebble: '자갈', crucian: '붕어', crude_axe: '급조 돌도끼', crude_rod: '막대 낚싯대' }, run = (q) => vm.runInContext(q, X); let asked = [];
  //   물가 0 · 나무 tree 걸음 · 제 불 fire · 선 자리 d
  const base = (o) => { const me = at(o.d || 0), wd = Math.abs(o.d || 0), kg = kgOf(o.bag), F = o.fire ? at(0) : null, tr = o.tree == null ? 6 : o.tree;
    return Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'wood', remain: 99 } }, me, off: { x: 0, y: 0 }, anchor: (id) => (id === 2 ? Object.assign(at(-300), { name: '이웃' }) : null), itemKo: (k) => KO[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: { [GR]: { hunger: 14 } }, bag: o.bag, inv: o.bag, weights: W, carry: { kg, cap: CAP, mv: mul(kg) }, trip: o.trip === undefined ? TRIP : o.trip,
      toolCfg: TC, bodyNeed: { thirst: o.th || 0, hunger: o.st == null ? 1 : o.st, cold: 0 }, boardFood: () => null, nearRes: (k) => (k && k.indexOf('tree') >= 0 && !o.noSee ? Object.assign(at(tr), { res: 'tree' }) : null), recipes: { crude_axe: { cost: { twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: CR,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }, { id: 'a1', type: 'crude_axe', d: 25 }], held: o.held || 'a1', fishWater: () => (wd < 1 ? { adj: true } : Object.assign({ adj: false }, at(0))), water: () => (wd < 1 ? { adj: true, x: me.x, y: me.y } : Object.assign({ kind: 'stream' }, at(0))), waterWas: () => null, winterOff: true, fed: true, day: true, hunger: o.H || 48, thirst: o.th ? 29 : 90, homeOwn: false, mealUp: false,
      fishPile: { st: 1, go: false, drain: 0.01, sps: 2, cookSec: 20, fishSec: 20, at: { x: me.x, y: me.y } }, myFire: F && { x: F.x, y: F.y, lit: true, hrs: 3 }, cookHere: !!F, cookJob: null, reach: (k) => (k === 'food' || k === 'cook' ? { ok: false } : null) }, o.I); };
  const plan = (o) => { X.__I = base(o); X.__p = o.p || null; const p = run(o.p ? 'onbPayPack(__I, __p)' : 'onbPayPack(__I, onbNextPlan(__I))') || {}; return { item: p.item || '', drop: p.btn === 'drop' ? `${p.dropLot.item} ${p.dropLot.n}` : '', lot: p.dropLot, haul: !!p.haul, body: p.body, put: !!p.put, use: (p.use && p.use.wood) || 0 }; };
  //   ① 칸만 따르는 손님 — 나무 한 그루에 cut 개
  const live = (cut) => { const bag = { wood: 15, crucian: 10 }, L = []; let d = 0, back = 0, dropped = false, held = 'a1';
    for (let i = 0; i < 40; i++) { const p = plan({ bag: Object.assign({}, bag), d, held }); L.push(p.drop ? `놓기 ${p.drop}` : p.item);
      if (p.drop) { bag[p.lot.item] -= p.lot.n; if (p.lot.item === 'wood') dropped = true; } else if (/나무 모으기/.test(p.item)) { if (d !== 6) { d = 6; continue; } bag.wood += cut; if (dropped) back++; dropped = false; } else if (/물가로 돌아가기/.test(p.item)) d = 0; else if (p.put) return { back, fire: true, wood: bag.wood, L }; else return { back, fire: false, wood: bag.wood, L }; }
    return { back, fire: false, wood: bag.wood, L }; };
  //   ④ 제 집터 — 나뉜 짐 · 나무/바위 칸은 걸음을 글에만 적는다(목표 없음)
  const SITE = at(0), FL = { side: 3, cost: {}, stages: { small: HS.SMALL_STAGES.map((s) => ({ need: s.need, label: s.label })), big: [] }, recipes: {} };
  const lot = (noun, steps, bag) => { asked = []; const A = steps == null ? null : { ok: true, dir: '북쪽', steps, x: SITE.x, y: SITE.y, ex: SITE.x, ey: SITE.y - steps * CELL };
    const p = plan({ bag, st: 0, H: 80, trip: null, p: { stage: 'build', homeStep: true, item: '재료 모으기', noun, target: null, guide: ['걸음은 글에'], use: { wood: 4 } }, I: { firstLot: FL, firstJoin: { cost: {} }, state: { vid: 1, lotOk: true }, bodyNeed: {}, packLot: { x: SITE.x, y: SITE.y, on: true }, lotFloor: { half: 2.5 }, mySite: { id: 's', stage: 1, small: true, x: SITE.x, y: SITE.y, near: true }, myLotFloor: { seen: true, items: {}, piles: [] }, reach: (k, i, v, n, peek) => { asked.push(!!peek); return k === (noun === '나무' ? 'tree' : 'rock') ? A : null; } } });
    return p.haul ? p.drop : p.drop ? `더미 ${p.drop}` : ''; };
  return { plan, live, lot, asked: () => asked };
}
const all = (src) => { const C = client(src), fish = { crucian: 10 }, w = (n, x) => C.plan(Object.assign({ bag: Object.assign({ wood: n }, fish) }, x)), P = { wood: 4, pebble: 39 };
  return { live: [3, 4, 5, 6, 7].map(C.live), put: [w(18), w(21), w(24)], after: w(21, { fire: true }), axe: w(17, { held: 'r1' }), sip: w(20, { th: 2 }), sip2: w(20, { th: 2, st: 0, H: 80 }), lot: [C.lot('나무', 132, P), C.lot('바위', 132, P)], asked: C.asked().every((q) => q), lotNo: [C.lot('나무', 4, P), C.lot('나무', null, P)] }; };
const T = {
  a: (r) => r.live.every((q) => q.fire && q.back === 0 && q.wood >= 18),
  b: (r) => r.put.every((q) => q.put && !q.drop && q.use === 18),
  c: (r) => !r.axe.drop && /손에 들기/.test(r.axe.item),
  d: (r) => r.sip.drop === 'wood 2',
  e: (r) => r.lot.every((q) => q === 'pebble 36'),
};
console.log('\n=== 불 나무를 내려놓으라 하지 않는다 · 먼 나무로 나설 때 짐을 두고 간다 (T2492) ===');
const R = all(LSRC);
ok(T.a(R), '① 칸만 따르는 손님 — 한 그루에 3 ~ 7개, 내려놓고 또 벤 일 0 · 불을 놓음', R.live.map((q) => `${q.back}(${q.L.join(' > ')})`)[1]);
ok(T.b(R), '② 불에 쓸 나무가 있으면 몇 개를 졌든 불부터', R.put.map((q) => q.drop || q.item).join(' · '));
ok(R.after.drop === 'wood 6', '② 불을 놓은 뒤에는 종전대로 낼 몫만 남기고 덜라 함', R.after.drop || R.after.item);
ok(T.c(R), '② 도끼를 손에 드는 사이에도 나무를 덜라 하지 않음', R.axe.drop || R.axe.item);
ok(T.d(R), '③ 불 나무를 갖추고 가다 목이 마르면 열여덟 개는 둠', R.sip.drop || R.sip.item);
ok(R.sip2.drop === 'wood 5', '③ 배가 안 고프면(불을 안 놓을 것이면) 종전', R.sip2.drop || R.sip2.item);
ok(T.e(R), '④ 집터에서 132걸음 밖 나무 · 바위로 나서면 자갈 서른여섯 개를 두고 가게 함', R.lot.join(' · '));
ok(R.lotNo.every((q) => !q) && R.asked, '④ 네 걸음 앞 · 답을 못 받았으면 말없음 · 서버에 새로 안 물음', J(R.lotNo));

console.log('\n미끼');
const sw = (...L) => { let s = LSRC, n = []; for (const [a, b, all1] of L) { n.push(LB.count(s, a)); s = s.split(a).join(b); } let r = null; try { r = all(s); } catch (e) { r = null; } return { n, r }; };
const red = (m, k) => !!m.r && !T[k](m.r), one = (m) => m.n.every((n) => n === 1), FR = '  if (p.fireReady && !(I.lotFloor && I.packLot)) return p;', SAY = (m) => J(m.n);
const m1 = sw([FR, ''], ['put: true, full: true, fireReady: true, use,', 'put: true, full: true,'], ['put: true, fireReady: true, use,', 'put: true,'], ['fireReady: true, use: fp.use,', '']), m2 = sw([FR, '']), m3 = sw(['{ tp.holdMore = true; if (!tp.use) tp.use = use; }', 'tp.holdMore = true;']), m4 = sw([' || onbSipFire(I, p)', '']), m5 = sw([' || onbResAt(I, p)', '']);
ok(one(m1) && red(m1, 'a') && m1.r.live.some((q) => q.back > 3), '미끼 ㉠ 옛 꼴 → ① 내려놓고 또 벰 — 바꾼 자리 저마다 1곳', m1.r ? m1.r.live.map((q) => q.back).join(' · ') : SAY(m1));
ok(one(m2) && red(m2, 'b'), '미끼 ㉡ 불 놓기가 짐 덜기 앞에 안 섬 → ② 빨강 — 바꾼 자리 1곳', SAY(m2));
ok(one(m3) && red(m3, 'c'), '미끼 ㉢ 도끼를 드는 칸이 몫을 모름 → ② 빨강 — 바꾼 자리 1곳', m3.r ? m3.r.axe.drop : SAY(m3));
ok(one(m4) && red(m4, 'd'), '미끼 ㉣ 물 마시는 칸이 불 몫을 모름 → ③ 빨강 — 바꾼 자리 1곳', m4.r ? m4.r.sip.drop : SAY(m4));
ok(one(m5) && red(m5, 'e'), '미끼 ㉤ 나무 칸의 걸음을 모름 → ④ 빨강 — 바꾼 자리 1곳', m5.r ? J(m5.r.lot) : SAY(m5));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
