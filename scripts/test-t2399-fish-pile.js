#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2399-fish-pile.js — 물고기를 모아서 굽기 · 부탁 없는 집 없는 손님의 먹을 것 (T2399) ===
// ★왜 [지시 T2399 · 보고/T2392 §3] 칸이 물고기가 하나라도 들어오면 구우라 해서, 불까지 70걸음이던 겨울 어촌1 은 먹을수록 허기가 27 → 12 로 내려갔다.
//   봄 새 세계(부탁 0)의 집 없는 손님은 허기 34 ~ 39 에도 "쉬어 가기"였다.
// 제품 칸(`onbNextPlan`)을 vm 에 그대로 올려 부른다. 몸 · 불의 수는 서버 정본(`body.js` · `facility.js` · `kcal.js`)에서.
//   ① 클라가 쥔 세 수 = 서버 값
//   ② 칸이 시키는 대로만 움직이는 손님 60분(불 70 · 52 · 20걸음): 모아 구우면 허기가 안 내려가고 · 한 마리씩보다 먹는 고리 분이 짧다
//   ③ 바로 굽는 때 — 첫 끼 앞 · 3단계 · 체력 깎일 자리 가까이 · 시든 날것 · 불 쪽으로 나선 뒤 · 물가가 아님 · 낚싯대 없음 · 값 모름
//   ④ 불이 멀수록 모으는 수가 줄지 않고 한 걸음에 한 마리 넘게 안 튐 · 배고플수록 더 모음 · 낚는 것이 아주 느리면 다녀오는 값만 넘기고 감
//   ⑤ 집 있는 손님 칸도 같은 셈 · 굽는 중인 불에 더 걸기(모자랄 때만 · 다섯까지)
//   ⑥ 부탁 없는 집 없는 손님 — 배고프면 배고픔 칸 · 안 고프면 제 먹을 것 마련 · 부탁이 있으면 부탁 · 할 것이 없으면 쉬어 가기
// 미끼: ㉠ 모으지 않음 → ② · ㉡ 집 없는 손님 줄을 뺌 → ⑥ · ㉢ 다녀오는 걸음 값을 안 셈 → ④ · ㉣ 낡은 걸음 답을 그대로 믿음 → ④ · ㉤ 안 추운 불 곁 차례에 셈을 안 이음 → ⑤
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

const DAY = require(path.join(ROOT, 'server/kcal.js')).dayHunger(), DRAIN = DAY / 1440, COOK = Fac.CRAFT_MS.cook / 1000;   // 하루 24분 · 굽기 20초
const CR = FG.cookMap(), KO = FG.labelMap();
const FX = { food: { hunger: DAY }, berry: { hunger: 6 } };
for (const id of Object.keys(CR)) { const kg = FP.isFish(CR[id].forItem) ? FP.kgOf(CR[id].forItem) : 0; if (kg > 0) FX[id] = { hunger: 3.4 * kg / 0.3 }; }   // T2392 겨울 판이 잰 붕어 0.3 kg = +3.4 의 무게 비례(음식 표는 존이 뜰 때 채운다)
const SA = Body.STAGE_AT.hunger, HY = Body.CFG.STAGE_HYST;

function fakeDom() {
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { this.children.push(c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  return { getElementById: () => null, createElement: (t) => mk(t), body: mk('body') };
}
function clientRun(src) {
  const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ crude_rod: '막대 낚싯대', crucian: '붕어', twig: '잔가지', fiber: '풀', berry: '열매', berry_bush: '덤불', wood: '나무' }, KO);
  const base = (x) => { const o = Object.assign({ steps: 70, H: 26, st: 2, fishSec: 12 }, x || {}); const Q = Object.assign({ st: o.st, go: false, drain: DRAIN, sps: 2, cookSec: COOK, fishSec: o.fishSec }, o.Q || {});
    const I = Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX,
      toolCfg: { bare: { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] } }, bodyNeed: { thirst: 0, hunger: o.st, cold: 0 }, bag: { crucian: 1 }, nearRes: () => null, boardFood: () => null, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, cookRecipes: CR,
      tools: [{ id: 'r1', type: 'crude_rod', d: 25 }], held: 'r1', fishWater: () => ({ adj: true }), winterOff: true, fed: true, hunger: o.H, fishPile: Q,
      reach: (k) => (k === 'food' ? { ok: false } : k === 'cook' ? { ok: true, dir: '북쪽', steps: o.steps, bk: '화덕' } : null) }, o); return I; };
  const plan = (I) => { Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx); return p ? { p, sf: p.selfFood || '', item: p.item, stage: p.stage, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { sf: '', item: '', t: '' }; };
  // 칸만 따르는 손님 — 낚기 12초 · 걸음 1초에 둘 · 굽기는 이어 걸고 다 익으면 먹음
  const live = (steps, on, H0) => {
    let H = H0, t = 0, loop = 0, st = 2, fish = 0, n = 0, low = H0, go = false; const pass1 = (s) => { t += s; H -= s * DRAIN; low = Math.min(low, H); };
    while (t < 3600 && H > 0 && n++ < 2000) {
      const sv = 1 - H / 100; while (st < 3 && sv >= SA[st] + HY) st++; while (st > 0 && sv < SA[st - 1] - HY) st--;
      if (st === 0) { pass1(5); continue; }
      const t1 = t;
      const P = fish ? plan(base({ steps, H, st, bag: { crucian: fish }, Q: { go }, ...(on ? {} : { fed: false }) })) : { sf: 'fish' };
      if (P.sf === 'fish') { pass1(12); fish++; } else if (P.sf === 'cook') { pass1(steps / 2); for (; fish > 0; fish--) { pass1(COOK); H += FX.grilled_crucian.hunger; } pass1(steps / 2); } else return { err: P.item };
      loop += t - t1;
    }
    return { end: +H.toFixed(1), low: +low.toFixed(1), loop: Math.round(loop / 60) };
  };
  const fix = base;
  const r = { K: vm.runInContext("typeof onbFishPile === 'function' ? [ONB_HUNGER_CLEAR, ONB_HUNGER_HURT, ONB_FIRE_Q] : []", Cx) };
  r.live = [70, 52, 20].map((s) => [s, live(s, true, 26), live(s, false, 26)]);
  const need = (x) => { for (let n = 1; n <= 60; n++) if (plan(base(Object.assign({}, x, { bag: { crucian: n } }))).sf === 'cook') return n; return 99; };
  r.one = plan(fix({})); r.seven = need({});
  r.now = { first: { fed: false }, st3: { st: 3, H: 6 }, hurt: { H: 12 }, wilt: { lots: { crucian: [{ n: 1, stage: 'wilt', day: 1 }] } }, going: { Q: { go: true } }, away: { fishWater: () => ({ x: me.x + 320, y: me.y, d: 320 }) }, noRod: { tools: [], held: null }, unknown: { Q: { cookSec: NaN } } };
  for (const k of Object.keys(r.now)) r.now[k] = plan(fix(r.now[k])).sf;
  r.bySteps = []; for (let s = 1; s <= 120; s++) r.bySteps.push(need({ steps: s }));
  r.byH = [33, 30, 28, 26, 24].map((H) => need({ H }));
  r.slow = need({ fishSec: 200 });
  // 낡은 걸음 답 — 1걸음이라는 답을 84칸 떨어진 자리에서 받았다(가을 광산4 14.5분) · 지금 자리에서 받은 85걸음과 같아야
  const oldAns = (n) => plan(fix({ bag: { crucian: n }, Q: { at: { x: me.x, y: me.y } }, reach: (k) => (k === 'cook' ? { ok: true, dir: '북쪽', steps: 1, bk: '화덕', x: me.x, y: me.y - 84 * CELL } : { ok: false }) }));
  r.old = [1, 99].map((n0) => { for (let n = 1; n <= n0; n++) if (oldAns(n).sf === 'cook') return n; return oldAns(1).t; });
  r.at85 = need({ steps: 85 });
  const home = (x) => fix(Object.assign({ homeOwn: true, st: 1, H: 45, greet: { vid: 1, lines: ['', ''], quest: null }, winterOff: false, myFire: { x: me.x + 52 * CELL, y: me.y, lit: true }, lineCut: () => false }, x));
  const warm = (x) => fix(Object.assign({ st: 1, H: 45, winterOff: false, greet: { vid: 1, lines: ['', ''], quest: null }, myFire: { x: me.x + 52 * CELL, y: me.y, lit: true }, lineCut: () => false, day: false }, x));   // 집 없음 · 제 불 · 안 추운 밤(T2400 `onbWarmNext`)
  r.warm1 = plan(warm({})); r.warmN = plan(warm({ bag: { crucian: 14 } }));
  r.home1 = plan(home({})); r.homeN = plan(home({ bag: { crucian: 14 } }));
  const job = (x, y) => plan(fix(Object.assign({ cookHere: true, cookJob: Object.assign({ label: '구운 붕어', done: false, near: true, n: 1, h: 3.4 }, x) }, y || {})));
  r.jMore = job({}); r.jFull = job({ n: 5, h: 5 }); r.jEnough = job({ n: 3, h: 10.2 }); r.jNone = job({}, { bag: {} }); r.jHome = plan(home({ myFire: { x: me.x + CELL, y: me.y, lit: true }, cookHere: true, cookJob: { label: '구운 붕어', done: false, near: true, n: 1, h: 3.4 } }));
  const G = (x) => plan(fix(Object.assign({ st: 1, H: 38, winterOff: false, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, state: { vid: 1, shelter: { vid: 1, x: me.x, y: me.y } }, bag: {} }, x)));
  r.gHungry = G({}); r.gFull = G({ st: 0, H: 80 }); const Q = (item) => G({ state: { vid: 1, own: { need: 5 } }, greet: { vid: 1, lines: ['', ''], quest: { item, remain: 1 } } }); r.gQuest = Q('wood'); r.gOreWait = Q('ore_gold');   // ★[T2427] 광석은 이 판의 `reach` 가 답을 안 주므로 '답 전' — 그동안은 제 먹을 것이 먼저
  r.gNone = G({ fishWater: () => null, recipes: {}, tools: [], held: null }); r.gFullCook = G({ st: 0, H: 80, bag: { crucian: 20 } });
  r.gGive = G({ st: 0, H: 80, fishWater: () => null, vvNeed: { name: '곳간', item: '나무', have: 0, need: 3 } });
  return r;
}
const T = {
  a: (r) => r.live.every(([, on, off]) => on.loop < off.loop && on.end >= 26) && r.live[0][1].end > r.live[0][2].end && r.live[0][1].low > r.live[0][2].low,
  b: (r) => r.gHungry.sf === 'fish' && /배가 고픕니다/.test(r.gHungry.t) && r.gFull.stage === 'self' && r.gFull.sf === 'fish',
  d: (r) => r.old[1] === r.at85 && r.at85 > r.bySteps[0] && /불까지 85걸음이니/.test(r.old[0]),
  e: (r) => r.warm1.sf === 'fish' && /불까지 52걸음이니 \d+마리쯤 더 낚아/.test(r.warm1.t) && r.warmN.sf === 'cook',
  c: (r) => r.bySteps[119] > r.bySteps[0] && r.bySteps.every((n, i, a) => !i || (n >= a[i - 1] && n - a[i - 1] <= 1)),
};
console.log('\n=== 물고기를 모아서 굽기 (T2399) ===');
const R = clientRun(LSRC);
ok(R.K.length === 3 && Math.abs(R.K[0][0] - 100 * (1 - SA[0] + HY)) < 1e-6 && Math.abs(R.K[0][1] - 100 * (1 - SA[1] + HY)) < 1e-6 && Math.abs(R.K[1] - 100 * (1 - Body.extremeAt('hunger'))) < 1e-6 && R.K[2] === Fac.MAX_QUEUE, '① 클라가 쥔 수 = 서버 값(무들 풀리는 허기 둘 · 체력 깎이는 허기 · 불 대기열)', JSON.stringify(R.K));
ok(T.a(R), '② 칸만 따르는 손님 60분 — 모아 구우면 허기가 시작 밑으로 안 끝나고 먹는 고리 분(loop)이 한 마리씩보다 짧다 · 70걸음은 끝 · 낮은 허기도 높다', JSON.stringify(R.live));
ok(R.one.sf === 'fish' && /가방에 구울 물고기가 1마리 있습니다\. 불까지 70걸음이니 \d+마리쯤 더 낚아 한꺼번에 구우십시오\. \[Shift F\] 키로 낚싯줄을/.test(R.one.t), '② 한 마리 · 불 70걸음 → 더 낚으라고', `${R.one.t} | 구우러 갈 때 ${R.seven}마리`);
ok(Object.values(R.now).every((v) => v === 'cook'), '③ 바로 굽는 때 여덟', JSON.stringify(R.now));
ok(T.c(R), '④ 불이 멀수록 더 모으고 한 걸음에 한 마리 넘게 안 튐', `1걸음 ${R.bySteps[0]} · 50걸음 ${R.bySteps[49]} · 120걸음 ${R.bySteps[119]}`);
ok(T.d(R), '④ 앞 자리에서 받은 걸음 답이면 거기서 여기까지를 더해 셈(84칸 떨어진 자리의 1걸음 = 85걸음)', `${R.old[1]} ↔ ${R.at85} | ${R.old[0]}`);
ok(R.byH.every((n, i, a) => !i || n >= a[i - 1]) && R.slow < R.seven, '④ 더 배고프면 더 모음 · 낚기가 아주 느리면 다녀오는 값만 넘기고 감', `${R.byH} | 느림 ${R.slow}`);
ok(R.home1.sf === 'fish' && /마리쯤 더 낚아/.test(R.home1.t) && R.homeN.sf === 'cook', '⑤ 집 있는 손님 칸도 같은 셈', `${R.home1.t} | ${R.homeN.item}`);
ok(T.e(R), '⑤ 제 불을 피운 집 없는 손님 — 안 추운 밤에도 한 마리로 불에 돌아가지 않음(T2400 차례와 이음)', `${R.warm1.t} | ${R.warmN.item}`);
ok(R.jMore.sf === 'cook' && R.jHome.sf === 'cook' && [R.jFull, R.jEnough, R.jNone].every((q) => q.sf === 'cooking'), '⑤ 굽는 중 — 모자라면 더 걸기 · 다섯이 찼거나 넉넉하거나 구울 것이 없으면 기다림', `${R.jMore.t} | ${R.jFull.item} | ${R.jEnough.item} | ${R.jNone.item}`);
ok(T.b(R), '⑥ 부탁 없는 집 없는 손님 — 배고프면 배고픔 칸 · 안 고프면 제 먹을 것 마련', `${R.gHungry.t} | ${R.gFull.item}`);
ok(R.gQuest.stage === 'quest' && R.gNone.stage === 'rest' && /보태기$/.test(R.gGive.item), '⑥ 부탁이 있으면 부탁 · 할 것이 없으면 쉬어 가기 · ★[T2414] 마을 짓기에 보태기는 빈터 없는 손님도', `${R.gQuest.item} | ${R.gNone.item} | ${R.gGive.item}`);
ok(R.gOreWait.item === '물고기 낚기', '⑥ ★[T2427] 광석 부탁의 첫 답을 기다리는 동안은 제 먹을 것 마련이 먼저', R.gOreWait.item);
ok(R.gFullCook.sf === 'cook' && /걸어서 닿는 화덕은 북쪽으로 70걸음/.test(R.gFullCook.t), '⑥ 제 불이 없으면 마을 화덕으로', R.gFullCook.t);
ok(/fishPile: onbFishPileIn\(c\),/.test(LSRC) && /if \(inGame\) onbFishPileNote\(p, I\);/.test(LSRC), '[이음] 칸 입력 · 기억');

console.log('\n미끼');
const B = {
  a: ['  if (!(left > 0)) return null;\n', '  return null;\n'],
  b: ['p = p || onbGuestFood(I, K);', 'p = p || null;'],
  c: ['trip = 2 * go * Q.drain,', 'trip = 0,'],
  d: ['  return +RC.steps + d;', '  return +RC.steps;'],
  e: ['fishPile: I.warm ? I.fishPile : null,', 'fishPile: null,'],
};
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(B[k][0]).join(B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = bait('e');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 모으지 않음 → ② 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 집 없는 손님 줄을 뺌 → ⑥ 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 다녀오는 걸음 값을 안 셈 → ④ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 낡은 걸음 답을 그대로 믿음 → ④ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 안 추운 불 곁 차례에 셈을 안 이음 → ⑤ 빨강 — 바꾼 자리 1곳', `${be.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
