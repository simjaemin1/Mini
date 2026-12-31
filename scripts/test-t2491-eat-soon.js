#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2491-eat-soon.js — 허기가 낮으면 있는 것부터 굽는다 · 먼 걸음 앞에서 배를 본다 (T2491) ===
// ★왜 [지시 T2491] 배고픔 1단계(허기 51)에서 물고기를 여덟 ~ 열 마리 모은 뒤에야 불로 보내, 한 마리에 48초 드는 물가에서는 모으는 동안 급한 단계(26)로 내려갔다. 움집을 짓는 손님은 허기 40 언저리에서
//   230걸음 밖 갈대밭으로 나서 14 ~ 19 까지 내려갔다(보고/T2487 5절). 제품 칸(`onbNextPlan`)과 기억(`onbFishPileNote`)을 vm 에 그대로 올려 부른다. 몸 깎임 · 굽는 때는 서버 정본에서.
//   ① 한 마리 더 기다리면 급한 단계로 내려갈 때 굽기 · 넉넉하면 · 빨리 낚으면 · 다녀오는 값도 못 버는 한 마리면 더 낚기 · 48초 물가에서 칸만 따라 한 묶음: 불에 닿을 때 급한 단계 위
//   ② 왕복 230걸음 앞: 먹을 것 · 물가와 불이 곁이면 끼니부터 · 넉넉하면 · 가까우면 · 배고픔 표시가 없으면 · 곁이 아니면 · 느린 물가면 · 덤불을 찾아야 하면 · 낼 것이 있으면 그대로 떠남 · 갈대 칸(걸음이 글에만)도
//   ③ 불이 없을 때는 바로 피울 수 있고 낚시가 잘 될 때만 · 버는 배(`onbFishGain`)는 세 마리에서
//   ④ 칸만 따르는 손님: 끼니를 시작하면 다녀올 만큼만 먹고 떠나 급한 단계 위로 돌아옴
// 미끼: ㉠ 있는 것부터 굽는 줄을 뺌 → ① · ㉡ 먼 걸음 앞에서 안 봄 → ② ④ · ㉢ 갈대 걸음을 안 읽음 → ② 갈대 · ㉣ 버는 배를 안 봄 → ③ · ㉤ 시작한 끼니를 잇지 않음 → ④
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait'), ROOT = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), LSRC = rd('public/client/70-lobby.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const Fac = require(path.join(ROOT, 'server/facility.js')), FG = require(path.join(ROOT, 'server/fish-grill.js')), FP = require(path.join(ROOT, 'server/freshfish.js')), Body = require(path.join(ROOT, 'server/body.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

const DAY = require(path.join(ROOT, 'server/kcal.js')).dayHunger(), COOK = Fac.CRAFT_MS.cook / 1000, FISH = 20, CELL = 32, CR = FG.cookMap(), KO = FG.labelMap(), FX = { food: { hunger: DAY } };
for (const id of Object.keys(CR)) { const kg = FP.isFish(CR[id].forItem) ? FP.kgOf(CR[id].forItem) : 0; if (kg > 0) FX[id] = { hunger: 3.4 * kg / 0.3 }; }   // `test-t2436` 과 같은 음식 표
const GR = Object.keys(CR).find((id) => CR[id].forItem === 'crucian'), G1 = FX[GR].hunger;
const FLOOR = 100 * (1 - Body.STAGE_AT.hunger[1] - Body.CFG.STAGE_HYST), rate = (h) => Body.decayRate(h, 2880);   // 급한 단계(배고픔 2단계)로 들어서는 허기

function clientRun(src) {
  const W0 = { x: 400.5 * CELL, y: 400.5 * CELL }, at = (d) => ({ x: W0.x - d * CELL, y: W0.y });   // 물가 · 나무와 불은 서쪽
  const mk = (tag) => ({ tagName: tag, id: '', style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: mk, body: mk('body') }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: W0.x, y: W0.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ crude_rod: '막대 낚싯대', crucian: '붕어', wood: '나무', crude_axe: '급조 돌도끼', tree: '나무' }, KO), run = (q) => vm.runInContext(q, Cx), up = () => run("typeof onbMealUp !== 'undefined' && onbMealUp");
  // d = 물가에서 걸음 · fire = 제 불 자리(걸음) | null · job = 걸어 둔 굽기 { left, done, n, h }
  const base = (x) => { const o = Object.assign({ H: 65, st: 0, d: 0, fire: 0, water: 0, tree: 6, held: 'r1', quest: { item: 'wood', remain: 99 }, up: false, slow: false, sec: FISH, gain: 0, road: false, reed: null, bush: null, job: null, trip: null, cold: 0, bag: {} }, x || {}), me = at(o.d), wd = Math.abs(o.d - o.water), F = o.fire == null ? null : at(o.fire), by = !!F && Math.abs(o.d - o.fire) <= 2;
    return { state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: o.quest }, nearVid: null, me, off: { x: 0, y: 0 }, anchor: (id) => (id === 2 ? Object.assign(at(-300), { name: '이웃' }) : null), itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, bag: o.bag, trip: o.trip,
      toolCfg: { bare: {}, verbs: { chop: { ko: '나무 베기', act: '벨', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' } }, via: { wood: { verb: 'chop', res: 'tree' } } }, bodyNeed: { thirst: 0, hunger: o.st, cold: o.cold }, boardFood: () => null,
      nearRes: (k) => (k && k.indexOf('tree') >= 0 && o.tree != null ? Object.assign(at(o.tree), { res: 'tree' }) : null), recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: CR,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }, { id: 'a1', type: 'crude_axe', d: 25 }], held: o.held, fishWater: () => (o.water == null ? null : wd < 1 ? { adj: true } : Object.assign({ adj: false }, at(o.water))), winterOff: true, fed: true, day: true, hunger: o.H, thirst: 90, homeOwn: false, mealUp: o.up, roadMeal: o.road,
      fishPile: { st: o.st, go: false, drain: Body.decayRate(o.H, 2880), sps: 2, cookSec: COOK, fishSec: o.sec, lastSec: o.sec, gain: o.gain, slow: o.slow, at: { x: me.x, y: me.y } }, myFire: F && { x: F.x, y: F.y, lit: true, hrs: 3 }, cookHere: by, cookJob: o.job && Object.assign({ sec: o.job.left * COOK, label: '구운 붕어', near: by, at: F }, o.job),
      reedWas: () => o.reed, reach: (k) => (k === 'food' && o.bush != null ? { ok: true, res: 'berry_bush', x: me.x, y: me.y, ex: me.x, ey: me.y - o.bush * CELL, steps: o.bush, dir: '북' } : k === 'food' || k === 'cook' ? { ok: false } : null) }; };
  const say = (p) => (p ? { sf: p.selfFood || '', item: p.item, eat: p.food || '', road: !!p.roadMeal, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { sf: '', item: '', eat: '', t: '' });
  const one = (x) => { Cx.__I = base(x); run('__p = onbNextPlan(__I)'); return say(run('__p')); }, note = () => run('onbFishPileNote(__p, __I)');
  const g = (n) => ({ [GR]: n }), r = {};
  // ① 물가 · 불 20걸음
  const f1 = (x) => one(Object.assign({ tree: null, st: 1, H: FLOOR + 1.5, fire: 20, sec: 48, bag: { crucian: 2 } }, x));
  r.bake = f1({}); r.more = { 넉넉: f1({ H: 45 }), '빨리 낚음': f1({ sec: 5 }), '한 마리 · 먼 불': f1({ fire: 150, bag: { crucian: 1 } }) };
  { let H = 34, n = 0, k = 0; while (k++ < 40) { const p = f1({ H, bag: { crucian: n } }); if (p.sf !== 'fish') break; H -= rate(H) * 48; n++; } r.pile = { 마리: n, 불앞허기: +(H - rate(H) * 10).toFixed(1) }; }
  // ② 움집 일 = 배고픔 1단계에는 안 끊기는 칸(그 자리만 갈아 끼움)
  const FAR = 115, way = (d, x) => Object.assign({ stage: 'gather', item: '먼 일', noun: '나무', guide: ['먼 일'], target: at(-d) }, x || {});
  const go = (d, x, q) => { Cx.__w = way(d, q); vm.runInContext('onbNextPlan0 = () => __w', Cx); const v = one(Object.assign({ st: 1, H: 30, bag: g(3) }, x)); return v; };
  r.eat = go(FAR); r.bakeFar = go(FAR, { bag: { crucian: 3 } }); r.fish = go(FAR, { bag: {} });
  r.leave = { 넉넉: go(FAR, { H: 45 }), 가까움: go(60), '표시 없음': go(FAR, { st: 0 }), '물가가 멂': go(FAR, { bag: {}, water: 30, fire: 30 }), '느린 물가': go(FAR, { bag: {}, slow: true }), '덤불 8걸음': go(FAR, { bag: {}, water: null, fire: null, bush: 8 }), '낼 것': go(FAR, {}, { deliver: true }) };
  const e = at(-FAR), A = { ok: true, x: W0.x, y: W0.y, ex: e.x, ey: e.y, steps: FAR, dir: '동' }; r.reed = go(0, { reed: A }, { target: null, noun: run('ONB_REED_NOUN'), item: '풀 모으기' });
  // ③ 불 없음 · 도끼와 나무 여섯 걸음
  r.fire = { '잘 됨': go(FAR, { fire: null, bag: {}, gain: 6 }), '덜 됨': go(FAR, { fire: null, bag: {}, gain: 3 }), '나무가 멂': go(FAR, { fire: null, bag: {}, gain: 6, tree: 40 }) };
  r.gain = ['[[10,4],[20,4],[60,4]]', '[[10,4]]', '[]'].map((l) => run(`typeof onbFishGain === 'function' ? +onbFishGain({ last: ${l} }, 20, 0.04).toFixed(2) : -1`));
  // ④ 불 곁 물가 · 가방에 구운 붕어 — 떠날 때와 돌아왔을 때 허기
  { let H = 30, bag = g(9), k = 0, ate = 0; run('(typeof onbRoadMealOn !== "undefined") && (onbRoadMealOn = false)');
    while (k++ < 20) { const v = go(FAR, { H, bag, road: run("typeof onbRoadMealOn !== 'undefined' && onbRoadMealOn") }); note(); if (!v.eat) break; bag = g(bag[v.eat] - 1); H += FX[v.eat].hunger - rate(H) * 2; ate++; }
    const H1 = H; for (let s = 0; s < FAR; s++) H -= rate(H); r.live = { 먹음: ate, 떠난허기: +H1.toFixed(1), 돌아온허기: +H.toFixed(1) }; }
  return r;
}
const far = (v) => /먼 일|풀 모으기/.test(v.item) && !v.road;
const T = {
  a: (r) => r.bake.sf !== 'fish' && r.bake.sf !== '' && r.pile.불앞허기 > FLOOR && r.pile.마리 >= 1,
  a2: (r) => Object.values(r.more).every((v) => v.sf === 'fish'),
  b: (r) => r.eat.eat === GR && r.bakeFar.sf === 'cook' && r.fish.sf === 'fish' && [r.eat, r.bakeFar, r.fish].every((v) => v.road),
  b2: (r) => Object.values(r.leave).every(far),
  c: (r) => r.reed.eat === GR && r.reed.road,
  d: (r) => r.fire['잘 됨'].road && far(r.fire['덜 됨']) && far(r.fire['나무가 멂']),
  e: (r) => r.live.먹음 >= 2 && r.live.떠난허기 < 60 && r.live.돌아온허기 >= FLOOR + 5,
};
console.log('\n=== 허기가 낮으면 있는 것부터 굽는다 · 먼 걸음 앞에서 배를 본다 (T2491) ===');
const R = clientRun(LSRC), its = (o) => Object.keys(o).map((k) => `${k} → ${o[k].item || '없음'}`).join(' · ');
ok(T.a(R), '① 한 마리 더 기다리면 급한 단계로 내려갈 때는 있는 것부터 굽게 함 · 48초 물가 한 묶음이 불 앞에서 급한 단계 위', `${R.bake.item} · ${JSON.stringify(R.pile)} · 급한 단계 ${FLOOR.toFixed(2)}`);
ok(T.a2(R), '① 넉넉하거나 · 빨리 낚거나 · 다녀오는 값도 못 벌면 더 낚음', its(R.more));
ok(T.b(R), '② 왕복 230걸음 앞에서 먹을 것 · 물가와 불이 곁이면 끼니부터', [R.eat, R.bakeFar, R.fish].map((v) => v.item).join(' · '));
ok(T.b2(R), '② 붙들 까닭이 없으면 그대로 떠남', its(R.leave));
ok(T.c(R), '② 걸음을 글에만 싣는 갈대 칸도 받아 둔 답의 걸음으로 봄', R.reed.item);
ok(T.d(R), '③ 불이 없으면 바로 피울 수 있고 낚시가 잘 될 때만', its(R.fire));
ok(JSON.stringify(R.gain) === '[3,5,0]', '③ 버는 배 — 굽는 초보다 빨리 낚은 것은 굽는 초로', JSON.stringify(R.gain));
ok(T.e(R), '④ 다녀올 만큼만 먹고 떠나 급한 단계 위로 돌아옴', JSON.stringify(R.live));

console.log('\n미끼');
const B = { a: ['< ONB_NEAR_FLOOR.hunger) return null;\n  return { n: F.n, more:', '< -1) return null;\n  return { n: F.n, more:'], b: ['return onbRoadMeal(I, lk || q, (k) => ({ k })) || lk || q;', 'return lk || q;'], c: ['const F = (p.noun === ONB_REED_NOUN && !p.target && onbReedAt(I)) || onbNearAt(I, p); if', 'const F = onbNearAt(I, p); if'], d: ['Q.gain >= ONB_ROAD_GAIN &&', 'true &&'], e: ['+ (I.roadMeal ? ONB_ROAD_SPARE : 0)', '+ 0'] };
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let r = null; if (n === 1) { try { r = clientRun(LSRC.replace(B[k][0], () => B[k][1])); } catch (e) { r = null; } } return { n, r }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = bait('e'), lv = (q) => (q.r ? JSON.stringify(q.r.live) : `${q.n}`);
ok(ba.n === 1 && ba.r && !T.a(ba.r), '미끼 ㉠ 있는 것부터 굽는 줄을 뺌 → ① 빨강 — 바꾼 자리 1곳', ba.r ? JSON.stringify(ba.r.pile) : `${ba.n}`);
ok(bb.n === 1 && bb.r && !T.b(bb.r) && !T.e(bb.r), '미끼 ㉡ 먼 걸음 앞에서 안 봄 → ② ④ 빨강 — 바꾼 자리 1곳', lv(bb));
ok(bc.n === 1 && bc.r && !T.c(bc.r) && T.b(bc.r), '미끼 ㉢ 갈대 걸음을 안 읽음 → ② 갈대 빨강 — 바꾼 자리 1곳', bc.r ? bc.r.reed.item : `${bc.n}`);
ok(bd.n === 1 && bd.r && !T.d(bd.r) && T.b(bd.r), '미끼 ㉣ 버는 배를 안 봄 → ③ 빨강 — 바꾼 자리 1곳', bd.r ? its(bd.r.fire) : `${bd.n}`);
ok(be.n === 1 && be.r && !T.e(be.r) && T.b(be.r), '미끼 ㉤ 시작한 끼니를 잇지 않음 → ④ 빨강 — 바꾼 자리 1곳', lv(be));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
