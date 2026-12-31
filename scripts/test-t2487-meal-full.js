#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2487-meal-full.js — 시작한 끼니는 채우고 떠난다 · 낼 몫의 나무로 불을 안 피운다 (T2487) ===
// ★왜 [지시 T2487] 배고픔 표시는 허기 51 에 켜지고 59 에 꺼진다. 꺼지자마자 떠나게 해 2분 반 만에 또 섰다(끼니 사이 123번 가운데 85번이 4분 안). 이웃에 낼 나무 15개를 다 모은 뒤 그 가운데 3개로 모닥불을 피우게 했다.
// 제품 칸(`onbNextPlan`)과 기억(`onbFishPileNote`)을 vm 에 그대로 올려 부른다. 몸 깎임 · 굽는 때 · 표시가 켜지고 꺼지는 자리는 서버 정본에서.
//   ① 표시가 꺼졌어도 시작한 끼니면 가방의 것을 위 문턱까지 먹음 · 시작 안 했으면 · 위 문턱이면 · 다른 걸음이 끼면 안 섬 · 넘치게 먹일 곡식은 안 먹음
//   ② 불 곁 + 날 물고기 → 마저 굽기 · 굽는 중에도 줄에 더 검 · 다 구워진 것은 받고 떠남(굽는 동안 멀리 나섰어도 되돌아가 받음) · 불이 멀면 가던 길
//   ③ 가방이 비었을 때 물가와 불이 다 곁이면 더 낚기 · 하나라도 멀거나 요사이 낚는 것이 느리면 가던 길 · 물고기 부탁이면 모으는 물고기를 안 굽고 더 낚으라고도 안 함
//   ④ 칸만 따르는 손님 한 끼: 80 넘게 채우고 떠나 4분 안에 다시 안 섬
//   ⑤ 낼 나무 15개를 다 모았으면 불은 나무 18개부터 · 아직 모으는 중 · 더 구할 나무를 모름 · 급하게 추움 · 허기가 낮음 → 종전대로 바로 피움
// 미끼: ㉠ 끼니를 잇는 줄을 뺌 → ① ④ · ㉡ 낼 몫을 안 뺌 → ⑤ · ㉢ 곡식 줄을 음식 표에서 빼 채울 허기를 모름 → ② 줄에 더 걸기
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
const HY = Body.CFG.STAGE_HYST, ON = 100 * (1 - Body.STAGE_AT.hunger[0] - HY), OFF = 100 * (1 - Body.STAGE_AT.hunger[0] + HY);   // 배고픔 1단계가 켜지고 꺼지는 허기

function clientRun(src) {
  const W0 = { x: 400.5 * CELL, y: 400.5 * CELL }, at = (d) => ({ x: W0.x - d * CELL, y: W0.y });   // 물가 · 나무와 불은 서쪽
  const mk = (tag) => ({ tagName: tag, id: '', style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: mk, body: mk('body') }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: W0.x, y: W0.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ crude_rod: '막대 낚싯대', crucian: '붕어', wood: '나무', crude_axe: '급조 돌도끼', tree: '나무' }, KO), run = (q) => vm.runInContext(q, Cx), up = () => run("typeof onbMealUp !== 'undefined' && onbMealUp");
  // d = 물가에서 걸음 · fire = 제 불 자리(걸음) | null · job = 걸어 둔 굽기 { left, done, n, h }
  const base = (x) => { const o = Object.assign({ H: 65, st: 0, d: 0, fire: 0, water: 0, tree: 6, held: 'r1', quest: { item: 'wood', remain: 99 }, up: true, slow: false, job: null, trip: null, cold: 0, bag: {} }, x || {}), me = at(o.d), wd = Math.abs(o.d - o.water), F = o.fire == null ? null : at(o.fire), by = !!F && Math.abs(o.d - o.fire) <= 2;
    return { state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: o.quest }, nearVid: null, me, off: { x: 0, y: 0 }, anchor: (id) => (id === 2 ? Object.assign(at(-300), { name: '이웃' }) : null), itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, bag: o.bag, trip: o.trip,
      toolCfg: { bare: {}, verbs: { chop: { ko: '나무 베기', act: '벨', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' } }, via: { wood: { verb: 'chop', res: 'tree' } } }, bodyNeed: { thirst: 0, hunger: o.st, cold: o.cold }, boardFood: () => null,
      nearRes: (k) => (k && k.indexOf('tree') >= 0 && o.tree != null ? Object.assign(at(o.tree), { res: 'tree' }) : null), recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: CR,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }, { id: 'a1', type: 'crude_axe', d: 25 }], held: o.held, fishWater: () => (o.water == null ? null : wd < 1 ? { adj: true } : Object.assign({ adj: false }, at(o.water))), winterOff: true, fed: true, day: true, hunger: o.H, thirst: 90, homeOwn: false, mealUp: o.up,
      fishPile: { st: o.st, go: false, drain: Body.decayRate(o.H, 2880), sps: 2, cookSec: COOK, fishSec: FISH, slow: o.slow, at: { x: me.x, y: me.y } }, myFire: F && { x: F.x, y: F.y, lit: true, hrs: 3 }, cookHere: by, cookJob: o.job && Object.assign({ sec: o.job.left * COOK, label: '구운 붕어', near: by, at: F }, o.job),
      reach: (k) => (k === 'food' || k === 'cook' ? { ok: false } : null) }; };
  const say = (p) => (p ? { sf: p.selfFood || '', item: p.item, eat: p.food || '', more: !!p.mealMore, use: (p.use && p.use.wood) || 0, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { sf: '', item: '', eat: '', use: 0, t: '' });
  const one = (x) => { Cx.__I = base(x); run('__p = onbNextPlan(__I)'); return say(run('__p')); }, note = () => run('onbFishPileNote(__p, __I)');
  const g = (n) => ({ [GR]: n }), r = {};
  // ①
  r.eat = one({ bag: g(3) }); r.eatNo = { '시작 안 함': one({ bag: g(3), up: false }), '다 참': one({ bag: g(3), H: 80.5 }), 곡식: one({ bag: { food: 3 }, fire: null }) };
  run('(typeof onbMealUp !== "undefined") && (onbMealUp = false)'); const m = [];
  one({ st: 0, H: 55, up: false, bag: g(3) }); note(); m.push(up()); one({ st: 1, H: 50, bag: g(3) }); note(); m.push(up()); one({ st: 0, H: 60, bag: g(3), up: up() }); note(); m.push(up()); one({ st: 0, H: 60, fire: null, up: up() }); note(); m.push(up()); r.mem = m;
  // ②
  r.bake = one({ bag: { crucian: 4 } }); r.bakeFar = one({ bag: { crucian: 4 }, fire: 40, water: null }); r.queue = one({ bag: { crucian: 4 }, job: { left: 1, n: 1, h: G1, done: false } }); r.take = one({ H: 81, bag: {}, job: { left: 0, n: 1, h: G1, done: true } }); r.back = one({ H: 63, d: 40, job: { left: 0, n: 5, h: 5 * G1, done: true } });
  // ③
  r.fish = one({}); r.slow = [[12, 12, 12], [20, 25], [48, 48, 48], []].map((l) => { Cx.__R = { last: l.map((q) => [q, G1]), w: 0 }; return run(`typeof onbFishSlow === 'function' && onbFishSlow(__R, ${COOK}, ${Body.decayRate(65, 2880)})`); }).concat((() => { Cx.__R = { last: [[12, G1]], w: 90 }; return run(`typeof onbFishSlow === 'function' && onbFishSlow(__R, ${COOK}, ${Body.decayRate(65, 2880)})`); })(), [60, 100].map((w) => { Cx.__R = { last: [[20, 5 * G1], [30, G1], [30, 5 * G1]], w }; return run(`typeof onbFishSlow === 'function' && onbFishSlow(__R, ${COOK}, ${Body.decayRate(65, 2880)})`); }));
  r.slowBake = one({ slow: true, job: { left: 2, n: 2, h: 2 * G1, done: false } }); r.fishNo = { '불이 멂': one({ fire: 40 }), '물이 멂': one({ d: 40, fire: 40 }), '뜸함': one({ slow: true }), '물고기 부탁': one({ quest: { item: 'crucian', remain: 6 }, bag: { crucian: 3 } }) };
  // ④ 한 끼 — 불 곁 물가에서 시작해, 떠난 뒤 다시 배고픔이 설 때까지
  { let H = ON - 0.5, st = 1, t = 0, bag = {}, job = null, left = null, back = null, H1 = 0, k = 0; run('(typeof onbMealUp !== "undefined") && (onbMealUp = false)');
    const spend = (s) => { t += s; H -= Body.decayRate(H, 2880) * s; if (job) { job.ms = Math.max(0, job.ms - s); const l = Math.ceil(job.ms / COOK - 1e-9); job.left = l; job.done = l < job.n; } if (H <= ON) st = 1; };
    while (k++ < 600 && back == null && t < 1800) { const p = one({ H, st, bag: Object.assign({}, bag), up: up(), job: job && { left: job.left, n: job.n, h: job.n * G1, done: job.done }, d: left == null ? 0 : 60 }); note();
      if (left != null) { if (st) { back = t; break; } spend(5); continue; }
      if (p.eat) { bag[p.eat]--; H += FX[p.eat].hunger; if (H >= OFF) st = 0; spend(2); } else if (p.sf === 'fish') { spend(FISH); bag.crucian = (bag.crucian || 0) + 1; }
      else if (p.sf === 'cook') { bag.crucian--; if (!job) job = { ms: 0, n: 0 }; job.n++; job.ms += COOK; spend(2); } else if (p.sf === 'collect') { bag[GR] = (bag[GR] || 0) + job.n - job.left; job.n = job.left; job.done = false; if (!job.n) job = null; spend(2); }
      else if (p.sf === 'cooking') spend(2); else if (st && /손에 들기/.test(p.item)) spend(2); else { left = t; H1 = H; } }
    r.live = { 끼니분: +((left == null ? NaN : left) / 60).toFixed(1), 떠난허기: +H1.toFixed(1), 다시분: back == null ? null : +((back - left) / 60).toFixed(1) }; }
  // ⑤ 날 물고기를 든 채 물가에서 배고픔 — 아는 불 없음
  const T15 = { vid: 2, name: '이웃', item: 'wood', n: 15, got: true, no: [] }, raw = { crucian: 30 }, f = (wood, x) => one(Object.assign({ st: 1, H: 48, fire: null, held: 'a1', up: false, trip: T15, bag: Object.assign({ wood }, raw) }, x));
  r.keep = f(15); r.keep40 = f(15, { H: 40 }); r.near = [-240, -220].map((d) => f(15, { d, water: d + 40, tree: d + 6 })); r.put = { '열여덟 개': f(18), '모으는 중': f(9, { trip: Object.assign({}, T15, { got: false }) }), '나무 모름': f(15, { tree: null }), '허기 낮음': f(15, { H: 37 }), '급하게 추움': f(15, { cold: 2 }), '이웃 길 아님': f(15, { trip: null }) };
  return r;
}
const T = {
  n: (r) => r.near.every((q) => /이웃/.test(q.item) && /배는 그다음에/.test(q.t)),
  a: (r) => r.eat.eat === GR && r.eat.more && /^배를 더 채우고 떠나십시오\. /.test(r.eat.t) && Object.values(r.eatNo).every((q) => !q.eat && !q.more),
  b: (r) => r.queue.sf === 'cook' && r.queue.more,
  d: (r) => r.live.떠난허기 >= 79 && r.live.다시분 >= 4,
  e: (r) => /나무 모으기/.test(r.keep.item) && r.keep.use === 18 && /15개는 쓸 데가 따로 있습니다/.test(r.keep.t) && !/\[J\]/.test(r.keep.t),
};
console.log('\n=== 시작한 끼니는 채우고 떠난다 · 낼 나무로 불을 안 피운다 (T2487) ===');
const R = clientRun(LSRC), its = (o) => Object.keys(o).map((k) => `${k} → ${o[k].item || '없음'}`).join(' · ');
ok(ON > 50 && ON < 52 && OFF > 58 && OFF < 60, '배고픔 표시가 켜지고 꺼지는 자리(서버 정본)', `${ON.toFixed(1)} · ${OFF.toFixed(1)}`);
ok(T.a(R), '① 표시가 꺼져도 시작한 끼니면 이어 먹음 · 시작 안 함 · 다 참 · 넘치는 곡식이면 안 섬', `${R.eat.t} | ${its(R.eatNo)}`);
ok(JSON.stringify(R.mem) === '[false,true,true,false]', '① 기억 — 표시가 켜져 먹기 칸이 선 뒤부터 · 다른 걸음이 서면 내림', JSON.stringify(R.mem));
ok(R.bake.sf === 'cook' && R.bake.more && !R.bakeFar.more && R.take.sf === 'collect' && R.take.more && R.back.sf === 'collect' && R.back.more, '② 불 곁이면 마저 굽기 · 불이 멀면 가던 길 · 다 구워진 것은 받고 떠남', [R.bake, R.bakeFar, R.take, R.back].map((q) => q.item).join(' · '));
ok(T.b(R), '② 굽는 중에도 가방의 물고기를 이어 검', R.queue.item);
ok(R.fish.sf === 'fish' && R.fish.more && Object.values(R.fishNo).every((q) => !q.more), '③ 가방이 비면 물가와 불이 다 곁일 때만 더 낚기', `${R.fish.t} | ${its(R.fishNo)}`);
ok(JSON.stringify(R.slow) === '[false,false,true,false,true,false,true]' && R.slowBake.sf !== 'fish', '③ 요사이 한 마리에 48초씩 걸리거나 한 마리에 든 초의 세 배째 안 물면(큰 물고기 뒤에도) 느림 — 굽는 동안에도 더 안 낚음', `${JSON.stringify(R.slow)} · ${R.slowBake.item}`);
ok(T.d(R), '④ 한 끼 — 80 까지 채우고 떠나 4분 안에 다시 안 섬', JSON.stringify(R.live));
ok(T.e(R) && R.keep40.use === R.keep.use && /나무 모으기/.test(R.keep40.item), '⑤ 낼 나무 15개는 두고 3개를 더 모음 · 허기 40 에도', R.keep.t);
ok(T.n(R), '⑤ 이웃 마을이 60 · 80걸음 앞이면 나무를 더 모으지 않고 내러 감 — 나무와 마을 사이를 안 되돎', R.near.map((q) => q.item).join(' · '));
ok(Object.values(R.put).every((q) => /\[J\]/.test(q.t) || (q === R.put['급하게 추움'] && /모닥불 피우기/.test(q.item))), '⑤ 남는 나무가 있거나 급하면 종전대로 피움', its(R.put));

console.log('\n미끼');
const B = { n: ['F = (T && q.holdMore) ? null : onbNearAt(I, q)', 'F = onbNearAt(I, q)'], a: ['const mm = onbMealMore(I, K);', 'const mm = null;'], e: ['hold = F ? {} : onbFireHold(I);', 'hold = {};'], b: ['if (!e || (+e.hpDelta || 0) < 0) continue; FX[k] = e;', "if (!e || (+e.hpDelta || 0) < 0 || k === 'food') continue; FX[k] = e;"] };
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let r = null; if (n === 1) { try { r = clientRun(LSRC.replace(B[k][0], () => B[k][1])); } catch (e) { r = null; } } return { n, r }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), be = bait('e'), bb = bait('b'), bn = bait('n');
ok(ba.n === 1 && ba.r && !T.a(ba.r) && !T.d(ba.r), '미끼 ㉠ 끼니를 잇는 줄을 뺌 → ① ④ 빨강 — 바꾼 자리 1곳', ba.r ? JSON.stringify(ba.r.live) : `${ba.n}`);
ok(be.n === 1 && be.r && !T.e(be.r), '미끼 ㉡ 낼 몫을 안 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', `${be.n}`);
ok(bb.n === 1 && bb.r && !T.b(bb.r), '미끼 ㉢ 채울 허기를 모름 → ② 줄에 더 걸기 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bn.n === 1 && bn.r && !T.n(bn.r), '미끼 ㉣ 앞의 나무까지 걸음으로 견줌 → ⑤ 내러 감 빨강 — 바꾼 자리 1곳', bn.r ? bn.r.near.map((q) => q.item).join(' · ') : `${bn.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
