#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2429-hearth-memory.js — 아까 굽던 마을 화덕을 기억 · 굽는 짬이 안 나면 한 마리 더 (T2429) ===
// ★왜 [지시 T2429] 가을 광산3 손님이 60분 내내 물고기 한 마리를 낚아 110걸음을 걸어 굽고 되돌아왔다. 모아 굽기(T2399)가 안 선 까닭 = 물가에서 물으면 서버가 「닿는 불 없음」 이라 답함
//   (손님이 멀어져 마을 둘레가 잠들면 그 화덕이 둘레 불 목록에 없다). 봄 판은 불이 17 ~ 24걸음인데 한 마리씩 걸고 20초를 섰다.
// 제품 칸(`onbNextPlan`)과 답 받는 함수(`onbReachTake`)를 vm 에 그대로 올려 부른다. 몸 · 불 · 찾는 둘레는 서버 정본에서.
//   ① 클라가 쥔 둘레 = 서버 값
//   ② 화덕 곁에서 답을 들은 뒤 물가에서 "없음" → 한 마리면 더 낚으라 · 다 모으면 그 화덕 쪽 · 걸음(배고픔 칸 · 집 없는 손님의 제 먹을 것 칸)
//   ③ 잊는 때 — 화덕에서 40걸음 안의 "없음" · 둘레 밖 · 모닥불 · 답 받은 적 없음 · 들판("out") → 종전 글(손수 불) · 새 답이 오면 새 답
//   ④ 바로 굽는 때(첫 끼 앞 · 3단계 · 체력 깎일 자리)는 기억한 화덕으로 곧장
//   ⑤ 짬이 안 나면 한 마리 더 — 가까운 불에서 하나 늘고 · 걸음 1 ~ 120 에서 줄지 않고 한 마리 넘게 안 튐 · 짬이 나는 자리는 그대로
//   ⑥ 칸만 따르는 손님 60분(물가에서는 늘 "없음"): 다녀온 번이 줄고 가장 낮은 허기가 안 낮아지고 0 에 안 닿음
//   ⑦ 시작한 끼니는 먹을 것 답이 자리마다 갈려도(없음 ↔ 60걸음) · 제 마을을 나서도 잇는다 · 시작 앞과 배고픔이 가신 뒤는 가던 길
// 미끼: ㉠ 화덕을 안 기억함 → ② · ㉡ 한 마리 더를 안 셈 → ⑤
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LSRC = rd('public/client/70-lobby.js');
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const Body = require(path.join(ROOT, 'server/body.js')), Fac = require(path.join(ROOT, 'server/facility.js'));
const FG = require(path.join(ROOT, 'server/fish-grill.js')), FP = require(path.join(ROOT, 'server/freshfish.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

const DAY = require(path.join(ROOT, 'server/kcal.js')).dayHunger(), DRAIN = DAY / 1440, COOK = Fac.CRAFT_MS.cook / 1000, FISH = 9;   // 하루 24분 · 굽기 20초 · 한 마리 낚는 9초
const CR = FG.cookMap(), KO = FG.labelMap(), SA = Body.STAGE_AT.hunger, HY = Body.CFG.STAGE_HYST;
const FX = { food: { hunger: DAY } };
for (const id of Object.keys(CR)) { const kg = FP.isFish(CR[id].forItem) ? FP.kgOf(CR[id].forItem) : 0; if (kg > 0) FX[id] = { hunger: 3.4 * kg / 0.3 }; }   // `test-t2399` 와 같은 음식 표(붕어 0.3 kg = +3.4)
const FAR = +(/const T2190_FAR_STEPS = (\d+);/.exec(rd('server/zone.js')) || [])[1];

function clientRun(src) {
  const CELL = 32, W0 = { x: 400.5 * CELL, y: 400.5 * CELL };   // 물가
  const mk = (tag) => ({ tagName: tag, id: '', style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: mk, body: mk('body') }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: W0.x, y: W0.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ crude_rod: '막대 낚싯대', crucian: '붕어', twig: '잔가지', fiber: '풀', wood: '나무' }, KO);
  const js = (o) => { Cx.__m = o; vm.runInContext('onbReachTake(__m)', Cx); };
  const forget = () => vm.runInContext('delete onbReach.cook', Cx);
  // 서버 답 흉내 — 불은 물가에서 북쪽 d칸. 가까이서는 답 · 물가에서는 "없음"
  const near = (d, x) => js(Object.assign({ type: 'reach_hint', kind: 'cook', ok: true, dir: '북쪽', steps: 1, x: W0.x, y: W0.y - (d - 1) * CELL, gx: W0.x, gy: W0.y - d * CELL, bk: '화덕' }, x || {}));
  const none = (x) => js(Object.assign({ type: 'reach_hint', kind: 'cook', ok: false, x: W0.x, y: W0.y }, x || {}));
  const base = (x) => { const o = Object.assign({ H: 26, st: 2, fishSec: FISH }, x || {}); const Q = Object.assign({ st: o.st, go: false, drain: DRAIN, sps: 2, cookSec: COOK, fishSec: o.fishSec, at: { x: W0.x, y: W0.y } }, o.Q || {});
    return Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me: W0, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX,
      toolCfg: { bare: { twig: ['berry_bush'], fiber: ['berry_bush'] }, verbs: { chop: { ko: '나무 베기', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' } }, via: { wood: { verb: 'chop', res: 'tree' } } }, bodyNeed: { thirst: 0, hunger: o.st, cold: 0 }, bag: { crucian: 1 }, nearRes: () => null, boardFood: () => null,
      recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: CR,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }], held: 'r1', fishWater: () => ({ adj: true }), winterOff: true, fed: true, hunger: o.H, fishPile: Q,
      reach: (k) => (k === 'cook' ? vm.runInContext('onbReach.cook || null', Cx) : k === 'food' ? { ok: false } : null) }, o); };
  const plan = (I) => { Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx); return p ? { sf: p.selfFood || '', item: p.item, stage: p.stage, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { sf: '', item: '', t: '' }; };
  const after = (d, x, a, b) => { forget(); near(d, a); none(b); return plan(base(x)); };
  const many = { bag: { crucian: 30 } }, r = { FAR: vm.runInContext("typeof ONB_COOK_FAR === 'number' ? ONB_COOK_FAR : null", Cx) };
  // ②
  r.one = after(110); r.full = after(110, many); none(); r.twice = plan(base(many));
  const G = (x) => Object.assign({ st: 0, H: 80, winterOff: false, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, state: { vid: 1, shelter: { vid: 1, x: W0.x, y: W0.y } } }, x);
  r.gOne = after(110, G({})); r.gFull = after(110, G({ bag: { crucian: 30 } }));
  // 돌아가는 몫 — 화덕 답이 곧은 칸보다 20걸음 길었으면 그만큼 더
  r.round = after(110, many, { x: W0.x, y: W0.y - 60 * CELL, steps: 70 });
  // ③
  forget(); none(); r.never = plan(base(many));
  r.gone = after(39, many); r.edge = after(41, many); r.far = after(156, many); r.camp = after(110, many, { bk: '모닥불' });
  forget(); near(110); none({ out: true }); none(); r.out = plan(base(many));
  forget(); near(110); none(); js({ kind: 'cook', ok: true, dir: '남쪽', steps: 7, x: W0.x, y: W0.y, gx: W0.x, gy: W0.y + 7 * CELL, bk: '화덕' }); r.fresh = plan(base(many));
  // ④
  r.now = [after(110, { fed: false }), after(110, { st: 3, H: 6 }), after(110, { H: 12 })];
  // ⑤
  const need = (d, x) => { forget(); js({ kind: 'cook', ok: true, dir: '북쪽', steps: d, x: W0.x, y: W0.y, gx: W0.x, gy: W0.y - d * CELL, bk: '화덕' }); for (let n = 1; n <= 40; n++) if (plan(base(Object.assign({ st: 1, H: 57.5 }, x, { bag: { crucian: n } }))).sf === 'cook') return n; return 99; };
  r.need = []; for (let d = 1; d <= 120; d++) r.need.push(need(d));
  r.need26 = []; for (let d = 1; d <= 120; d++) r.need26.push(need(d, { st: 2, H: 26 }));
  // ⑥ 칸만 따르는 손님 — 불 d걸음 · 굽고 돌아오면 물가 답은 "없음" · 칸이 불을 못 말하면(도끼 길) 한 마리를 들고 마을 쪽으로 걸어 화덕에서 굽는다(손님 판의 그 꼴)
  const live = (d, H0) => {
    let H = H0, t = 0, st = 2, n = 0, low = H0, trips = 0, fish = 0, ate = 0, k = 0; const go = (s) => { t += s; H -= s * DRAIN; low = Math.min(low, H); };
    forget(); near(d); none();
    while (t < 3600 && H > 0 && k++ < 3000) {
      const sv = 1 - H / 100; while (st < 3 && sv >= SA[st] + HY) st++; while (st > 0 && sv < SA[st - 1] - HY) st--;
      if (st === 0) { go(5); continue; }
      const P = fish ? plan(base({ H, st, bag: { crucian: fish } })) : { sf: 'fish' };
      if (P.sf === 'fish') { go(FISH); fish++; n++; continue; }
      trips++; go(d / 2); for (; fish > 0; fish--) { go(COOK); H += FX.grilled_crucian.hunger; ate++; } go(d / 2); near(d); none();
    }
    return { low: +low.toFixed(1), end: +H.toFixed(1), trips, ate, per: +(ate / Math.max(1, trips)).toFixed(1) };
  };
  r.live = live(110, 34);
  // ⑦ 이웃 마을에 나선 손님 — 걸어서 닿는 먹을 것 답이 자리마다 갈린다(가을 = 철 밖 · 봄 = 철 안에서 제 마을 안팎)
  forget(); near(20);
  const note = (I) => { Cx.__I = I; vm.runInContext('(function () { const p = onbNextPlan(__I); onbFishPileNote(p, __I); })()', Cx); };
  const FAR60 = { ok: true, res: 'berry_bush', dir: '남쪽', steps: 60, x: W0.x, y: W0.y };
  const trip = (food, x) => { const I = base(Object.assign({ st: 1, H: 45, bag: {}, nearVid: null, day: true, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, state: { vid: 1, need: 3, contrib: 0, shelter: { vid: 1, x: W0.x, y: W0.y } }, trip: { vid: 9, name: '어촌14', item: 'wood', n: 5, t: 1 }, boards: () => null, anchor: (v) => ({ x: W0.x + (v === 9 ? 9000 : 0), y: W0.y, name: v === 9 ? '어촌14' : '광산3' }),
    reach: (k) => (k === 'food' ? (food ? FAR60 : { ok: false }) : k === 'cook' ? vm.runInContext('onbReach.cook || null', Cx) : null) }, x || {})); I.mealGo = vm.runInContext("typeof onbMealGo === 'boolean' && onbMealGo", Cx); const q = plan(I); note(I); return q; };
  const calm = { bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, st: 0, H: 60 }, sip = { bodyNeed: { thirst: 2, hunger: 1, cold: 0 }, water: () => ({ adj: true }) }, hung = { cookJob: { label: '구운 누치', done: true, near: false, n: 1, h: 7, sec: 0, left: 0, at: { x: W0.x, y: W0.y - 640 } } };
  r.trip = [trip(1), trip(0), trip(1), trip(1, sip), trip(1, hung), trip(1, calm), trip(1)].map((q) => q.item);
  const bom = (nv, x) => trip(0, Object.assign({ winterOff: false, nearVid: nv }, x || {}));
  r.spring = [bom(null), bom(1), bom(null), bom(null, calm), bom(null)].map((q) => q.item);
  return r;
}
const T = {
  a: (r) => r.one.sf === 'fish' && /1마리 있습니다\. 불까지 110걸음이니 \d+마리쯤 더 낚아/.test(r.one.t) && [r.full, r.twice].every((q) => q.sf === 'cook' && /걸어서 닿는 화덕은 .*?으로 110걸음입니다/.test(q.t)),
  b: (r) => r.need[19] === 2 && r.need[2] === 1,
  mono: (r) => [r.need, r.need26].every((A) => A[119] > A[0] && A.every((n, i) => !i || (n >= A[i - 1] && n - A[i - 1] <= 1))),
};
console.log('\n=== 아까 굽던 화덕 기억 · 한 마리 더 (T2429) ===');
const R = clientRun(LSRC), noFire = (q) => /구울 불이 없습니다/.test(q.t);
ok(R.FAR === FAR, '① 화덕을 기억하는 둘레 = 서버가 불을 찾는 둘레', `${R.FAR} · ${FAR}`);
ok(T.a(R), '② 물가에서 "없음"이어도 한 마리면 더 낚으라 · 다 모으면 그 화덕으로(다시 물어 또 "없음"이어도)', `${R.one.t} | ${R.full.t}`);
ok(R.gOne.sf === 'fish' && /더 낚아 한꺼번에/.test(R.gOne.t) && R.gFull.sf === 'cook' && /화덕은 .*?110걸음/.test(R.gFull.t), '② 배고프지 않은 집 없는 손님 칸도 같음', `${R.gOne.t} | ${R.gFull.t}`);
ok(/130걸음입니다/.test(R.round.t), '② 돌아가는 몫(답 걸음 − 곧은 걸음)을 더함', R.round.t);
ok([R.never, R.gone, R.far, R.camp, R.out].every(noFire) && !noFire(R.edge), '③ 잊는 때 다섯은 종전 글(손수 불) · 41걸음은 아직 기억', [R.never, R.gone, R.far, R.camp, R.out, R.edge].map((q) => q.item).join(' · '));
ok(/화덕은 남쪽으로 7걸음/.test(R.fresh.t), '③ 새 답이 오면 새 답', R.fresh.t);
ok(R.now.every((q) => q.sf === 'cook' && /110걸음/.test(q.t)), '④ 첫 끼 앞 · 3단계 · 체력 깎일 자리는 곧장 그 화덕으로', R.now.map((q) => q.item).join(' · '));
ok(T.b(R), '⑤ 불 20걸음 · 허기 57.5 — 한 마리로 안 가고 둘 · 3걸음이면 굽는 동안 낚으니 하나', `20걸음 ${R.need[19]} · 3걸음 ${R.need[2]}`);
ok(T.mono(R), '⑤ 불이 멀수록 안 줄고 한 걸음에 한 마리 넘게 안 튐(허기 57.5 · 26)', `허기 57.5: ${R.need[0]} · ${R.need[29]} · ${R.need[59]} · ${R.need[119]} | 허기 26: ${R.need26[0]} · ${R.need26[59]} · ${R.need26[119]}`);
ok(R.live.low > 11 && R.live.end >= 34 && R.live.per >= 4, '⑥ 칸만 따르는 손님 60분(불 110걸음 · 물가는 늘 "없음") — 허기가 체력 깎일 자리에 안 닿고 시작 밑으로 안 끝남 · 한 번에 넷 넘게', JSON.stringify(R.live));
const GO = '어촌14 마을로 가기', FI = '물고기 낚기';
ok(R.trip.join('|') === [GO, FI, FI, '물 마시기', '구운 누치 받으러 가기', GO, GO].join('|'), '⑦ 가을 — 시작한 끼니는 먼 먹을 것 답이 와도 이음(물 마시기가 끼어도 · 불에 건 것도 받으러) · 시작 앞과 배고픔이 가신 뒤는 가던 길', R.trip.join(' → '));
ok(R.spring.join('|') === [GO, FI, FI, GO, GO].join('|'), '⑦ 봄 — 제 마을 안에서 시작한 끼니는 마을을 나서도 이음', R.spring.join(' → '));

console.log('\n미끼');
const B = { a: [' || onbCookWas(P, msg);', ';'], b: ['(onbPileIdle(Q, go, F.n) ? one : 0)', '0'] };
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.replace(B[k][0], () => B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 화덕을 안 기억함 → ② 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 한 마리 더를 안 셈 → ⑤ 빨강 — 바꾼 자리 1곳', `${bb.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
