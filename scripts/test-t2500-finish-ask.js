#!/usr/bin/env node
// @regress
// @bait 12
// === scripts/test-t2500-finish-ask.js — 이웃 마을에서 조금 남은 부탁은 낚싯대가 있어도 마저 구해 낸다 · 순한 연장 알림은 이웃 부탁 뒤로 · 물이 안 보여도 갈대 답으로 물고기 부탁을 셈 (T2500) ===
// ★왜 [지시 T2500] 겨울 임업2 손님이 이웃 마을에서 나무 12 ÷ 13 을 들고 낚시로 돌아서 8분, 앞 판은 0 ÷ 13 으로 11분. 삯이 곡식이라 구해 내자마자 먹을 수 있었다.
//   같은 손님이 자갈을 줍다 온 「돌괭이가 있어야」(순한 알림)에 끌려 12 ÷ 13 에서 3.3분을 썼다. 겨울 임업1 손님은 1분 뒤 온 광석 답에 물고기 부탁 칸이 밀려 「마을 창 열기」를 봤다.
//   둘째 60분 판에서는 나무 13개를 다 들고도 그 마을 쪽을 안 알려 줘 4.5분을 제자리에서 냈다가 거절당했다(걷는 길이 안 잡히는 자리).
// 제품 칸(`onbNearFirst` · `onbNextPlan` · `onbAskWater`)을 vm 에 그대로 올려 부른다.
//   ① 닿은 뒤 — 낚싯대를 가진 손님도 구하는 일이 먼저 · 걸어 둔 굽기 · 손에 든 먹을 것 · 일이 길어 끼니 한 번 할 허기가 안 남음 = 먹는 것이 먼저
//   ② 목마름 — 물이 멀면 일이 먼저 · 물이 코앞이면 마심
//   ③ 못 먹는 삯 — 끼니 한 번보다 짧은 일만 먼저
//   ④ 길 위 — 낚싯대를 가진 손님은 종전 셈
//   ⑤ 순한 연장 알림 — 이웃 부탁이 서 있으면 그 부탁 · 아무 일도 없으면 종전대로 앞
//   ⑥ 물 — 보이는 물 · 서버 답이 없어도 받아 둔 갈대 답까지의 걸음으로 셈 · 갈대 답도 없으면 모름
//   ⑦ 다 모은 뒤 — 걷는 길 답이 없어도 낼 마을 쪽과 걸음을 말함 · 길이 안 잡히는 자리에서도 마저 구해 냄 · 내러 가는 걸음까지 친 허기
// 미끼: ㉠ 낚싯대를 가진 손님은 안 셈(종전) → ① · ㉡ 끼니 한 번 몫을 안 남김 → ① · ㉢ 낚아 둔 것을 하나만 굽는 셈 → ① · ㉣ 걸어 둔 굽기를 안 봄 → ① · ㉤ 코앞의 물도 미룸 → ② · ㉥ 못 먹는 삯도 늘 먼저 → ③ · ㉦ 길 위에서도 셈 → ④ · ㉧ 순한 알림이 이웃 부탁 앞(종전) → ⑤ · ㉨ 갈대 답을 안 봄(종전) → ⑥ · ㉩ 낼 마을 쪽을 안 말함(종전) → ⑦ · ㉪ 길이 안 잡히면 안 셈(종전) → ⑦ · ㉫ 내러 가는 걸음을 안 셈 → ⑦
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
    water: (I) => { X.__I = base(I); return vm.runInContext("onbAskWater(__I)", X); },
    plan: (I) => { X.__I = base(I); return vm.runInContext("onbNearSaw = {}; onbNearGo = ''; onbNextPlan(__I)", X); } };
}

// ① ② ③ — go = 남은 길 · f = 낚싯대 재료까지 걸음(뒤쪽) · 삯 = 들은 줄의 take
const TR = { vid: 2, name: '저쪽', item: 'stone', n: 5, t: 10 }, AT = { reach: 'trip', gate: 2 }, GO = (o) => Object.assign({ stage: 'quest', tripStep: true, trip: TR, item: '저쪽 마을로 가기', guide: ['저쪽 마을은'] }, AT, o), DIG = () => ({ stage: 'quest', tripStep: true, questStep: true, trip: TR, qVid: 2, qItem: 'stone', item: '저쪽 부탁', guide: ['바위는'] });
const rod = (f) => ({ stage: 'eat', body: 'hunger', fishLadder: true, selfFood: 'rodMat', item: '잔가지 모으기', guide: ['배가 고픕니다.'], target: E(-f) }), fish = { stage: 'eat', body: 'hunger', fishLadder: true, selfFood: 'fish', item: '물고기 낚기', guide: ['배가 고픕니다.'] };
const nbr = (take) => ({ at: 5, rows: [], nbr: [{ vid: 2, name: '저쪽', item: 'stone', n: 5, qty: 5, remain: 5, rewN: 26, take, way: true, min: 5, steps: 600, ago: 0 }] }), seen = (take) => ({ at: 20, rows: [{ item: 'stone', qty: 5, remain: 5, rewN: 26, take }], nbr: [] });
const all = (d) => (ks) => { for (const k of ks) if (d[k] != null) return { x: E(-d[k]).x, y: E(-d[k]).y, res: k, type: k }; return null; };
const trip = (go, h, o) => Object.assign({ trip: TR, nearVid: null, bodyNeed: { hunger: 1 }, hunger: h, thirst: 60, nearRes: all({ berry_bush: 71 }), fishWater: () => null, anchor: (v) => (v === 2 ? Object.assign({ name: '저쪽' }, E(go)) : Object.assign({ name: '이쪽' }, E(-600))), boards: (v) => (v === 1 ? nbr('food') : null), reach: (k) => (k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: go, x: O.x, y: O.y } : null) }, o);
const there = (h, o) => trip(4, h, Object.assign({ nearVid: 2, thirst: 45, boards: (v) => (v === 2 ? seen('food') : nbr('food')), nearRes: all({ berry_bush: 12, rock: 14 }) }, o)), far = (d) => (k) => (k === 'reed' ? { kind: 'reed', ok: true, dir: '북쪽', steps: d, x: O.x, y: O.y } : k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: 4, x: O.x, y: O.y } : null), noFiber = (ks) => (ks.indexOf('rock') >= 0 ? { x: E(-9).x, y: E(-9).y, res: 'rock', type: 'rock' } : null);
const ROD = { id: 'r', type: 'crude_rod', d: 25 }, R = (h, o) => there(h, Object.assign({ tools: [ROD] }, o)), wf = (f, o) => Object.assign({}, fish, { target: E(-f) }, o), sip = (f) => ({ stage: 'drink', body: 'thirst', item: '물가로 가기', guide: ['목이 마릅니다.'], target: E(-f) });
const hide = (v) => (v === 2 ? seen('hide') : nbr('hide')), PICK = { id: 'p', type: 'crude_pick', d: 25 };
const lost = (k, i) => (k === 'trip' || k === 'spot' ? { kind: k, ok: false, item: i, x: O.x, y: O.y } : null), off145 = (v) => (v === 2 ? Object.assign({ name: '저쪽' }, E(0, 145)) : Object.assign({ name: '이쪽' }, E(-600)));
const WAY = [
  ['① 낚싯대를 가진 손님 · 물 30걸음 · 허기 40', [R(40), DIG(), wf(30)], true],
  ['① 낚싯대를 가진 손님 · 물이 코앞이어도 낚아서 구워야 함', [R(40), DIG(), wf(2)], true],
  ['① 끼니 한 번 몫까지 치면 급한 단계 — 물 150걸음 · 허기 34', [R(34), DIG(), wf(150)], false],
  ['① 낚아 둔 다섯 마리는 다 굽는 데 100초 · 허기 36', [R(36, { bag: { crucian: 5 } }), DIG(), wf(4)], false],
  ['① 걸어 둔 굽기가 있음', [R(40, { cookJob: { n: 2 } }), DIG(), wf(30)], false],
  ['① 먹을 것이 손에 있음', [R(40), DIG(), wf(0, { food: 'grilled_crucian' })], false],
  ['② 목마름 · 물 80걸음', [R(50, { bodyNeed: { thirst: 1 }, thirst: 29 }), DIG(), sip(80)], true],
  ['② 목마름 · 물 3걸음', [R(50, { bodyNeed: { thirst: 1 }, thirst: 29 }), DIG(), sip(3)], false],
  ['③ 못 먹는 삯 · 일이 끼니보다 짧음', [R(45, { boards: hide, tools: [ROD, PICK] }), DIG(), wf(150)], true],
  ['③ 못 먹는 삯 · 일이 끼니보다 긺', [R(45, { boards: hide }), DIG(), wf(5)], false],
  ['④ 길 위 90걸음 남음 · 물 50걸음 — 종전대로 먹고 감', [trip(90, 50, { tools: [ROD] }), GO(), wf(50)], false],
  ['④ 길 위 100걸음 남음 · 물 120걸음 — 종전대로 마저 감', [trip(100, 50, { tools: [ROD] }), GO(), wf(120)], true],
  ['⑦ 길이 안 잡히는 자리 · 마을까지 145걸음 · 허기 50', [R(50, { nearVid: null, reach: lost, anchor: off145 }), DIG(), wf(0)], true],
  ['⑦ 내러 가는 걸음까지 치면 급한 단계 · 허기 36', [R(36, { nearVid: null, reach: lost, anchor: off145 }), DIG(), wf(0)], false],
];
const way = (src) => WAY.map(([, a]) => ((client(src).near(...a) || {}).nearFirst === 'way')), wg = way(LSRC); WAY.forEach(([n, , w], i) => ok(wg[i] === w, `${n} → ${w ? '그 일이 먼저' : '먹는(마시는) 것이 먼저'}`));

// ⑤ 진짜 칸 차례로 — 이웃 마을에서 돌을 구하는 중 순한 알림
const TW = { vid: 2, name: '저쪽', item: 'wood', n: 13, t: 10 }, soft = (o) => Object.assign({}, there(70, { trip: TW, tools: [{ id: 'a', type: 'crude_axe', d: 25 }], held: 'a', bag: { wood: 12, pebble: 3 }, nearRes: all({ tree: 5, berry_bush: 12, rock: 14 }), boards: (v) => (v === 2 ? { at: 20, rows: [{ item: 'wood', qty: 13, remain: 13, rewN: 26, take: 'food' }], nbr: [] } : nbr('food')), bodyNeed: {}, need: { verb: 'quarry' }, needSoft: true, greet: { vid: 1, lines: ['', '급한 일이 없네'], quest: null } }), o), isTool = (p) => !!(p && p.stage === 'tool' && /crude_pick/.test(p.item));
const SOFT = [
  ['⑤ 이웃 부탁을 구하는 중', soft(), false],
  ['⑤ 둘레에 나무가 안 보임 — 그 마을 쪽 걸음', soft({ nearVid: null, nearRes: all({ rock: 14 }) }), false],
  ['⑤ 이웃 마을로 가는 길', soft({ nearVid: null, boards: (v) => (v === 1 ? nbr('food') : null) }), false],
  ['⑤ 할 일이 없음', soft({ trip: null, nearVid: 1, boards: () => null, greet: null }), true],
];
const sf = (src) => SOFT.map(([, I]) => isTool(client(src).plan(I))), sg = sf(LSRC); SOFT.forEach(([n, I, w], i) => { const p = client(LSRC).plan(I); ok(sg[i] === w, `${n} → ${w ? '알림이 앞(종전)' : '그 부탁이 앞'}`, p && `${p.stage} · ${p.item}`); });

// ⑥ 물
const no = { kind: 'fish', ok: false, x: O.x, y: O.y }, reed = { kind: 'reed', ok: true, steps: 169, x: O.x - 10 * S, y: O.y };
const W = (o) => Object.assign({ fishWater: () => null, reach: (k) => (k === 'fish' ? no : null), reedWas: () => reed }, o);
const WATER = [
  ['⑥ 물 없음 · 갈대 답 169걸음 · 물은 뒤 10걸음 옮김', W(), 179],
  ['⑥ 물 없음 · 갈대 답도 없음', W({ reedWas: () => null }), null],
  ['⑥ 물 없음 · 갈대 못 찾음', W({ reedWas: () => ({ kind: 'reed', ok: false, x: O.x, y: O.y }) }), null],
  ['⑥ 서버가 낚을 물을 답함 — 그 걸음', W({ reach: () => ({ ok: true, steps: 40, x: O.x, y: O.y }) }), 40],
  ['⑥ 보이는 물이 먼저', W({ fishWater: () => ({ d: 12 * S }) }), 12],
  ['⑥ 둘레를 벗어난 답(다시 물을 것)', W({ reach: () => Object.assign({ out: true }, no) }), null],
];
const wt = (src) => WATER.map(([, I]) => { const v = client(src).water(I); return v == null ? null : Math.round(v); }), tg = wt(LSRC); WATER.forEach(([n, , w], i) => ok(tg[i] === w, `${n} → ${w == null ? '모름' : w + '걸음'}`, String(tg[i])));

// ⑦ 다 모은 뒤 낼 마을 쪽
const give = (o) => there(60, Object.assign({ nearVid: null, bodyNeed: {}, bag: { stone: 5 }, greet: { vid: 1, lines: ['', ''], quest: null }, anchor: off145, reach: lost }, o)), says = (p) => (p && p.guide || []).map((x) => (x && x.k) || x).join('');
const GIVE = [
  ['⑦ 길이 안 잡힘 — 마을 쪽 145걸음을 말함', give(), true],
  ['⑦ 답을 기다리는 중 — 마을 쪽을 말함', give({ reach: () => null }), true],
  ['⑦ 마을 한복판에 섬 — 쪽을 안 말함', give({ nearVid: 2 }), false],
];
const gv = (src) => GIVE.map(([, I]) => /저쪽 마을은 .*145걸음/.test(says(client(src).plan(I)))), gg = gv(LSRC); GIVE.forEach(([n, I, w], i) => ok(gg[i] === w, n, says(client(LSRC).plan(I))));

console.log('\n미끼');
const red = (g, T) => T.filter((r, i) => g[i] !== r[2]).map((r) => r[0]), b = (x, y) => LB.swap(LSRC, x, y), hit = (m, r, k, re) => m.n === 1 && r.length === k && re.test(r[0]); let r;
const m1 = b('om = T === go0 && there && rd == null ? onbOneMeal(I, q, f) : null', 'om = null'), m2 = b('+ jb + (om || 0);', '+ jb;'), m3 = b('ONB_BAKE_SEC * Math.min(ONB_FIRE_Q, Math.max(1, n))', 'ONB_BAKE_SEC'), m4 = b('if (!q || q.food || I.cookJob ||', 'if (!q || q.food ||');
const m5 = b('return f > ONB_MEAL_NEAR ? f / ONB_WALK_SPS : null;', 'return f / ONB_WALK_SPS;'), m6 = b('was = !pays ? [jb, om] : there', 'was = there'), m7 = b('om = T === go0 && there && rd == null', 'om = T === go0 && rd == null'), m8 = b('!p.questStep && !p.tripStep && !p.claimStep', '!p.questStep && !p.claimStep'), m9 = b('!A.out && I.reedWas ? I.reedWas() : null', 'false ? I.reedWas() : null');
r = red(way(m1.src), WAY); ok(hit(m1, r, 5, /^① 낚싯대를/), '미끼 ㉠ 낚싯대를 가진 손님은 안 셈(종전) → ① 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m2.src), WAY); ok(hit(m2, r, 2, /^① 끼니 한/), '미끼 ㉡ 끼니 한 번 몫을 안 남김 → ① 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m3.src), WAY); ok(hit(m3, r, 1, /^① 낚아 둔/), '미끼 ㉢ 낚아 둔 것을 하나만 굽는 셈 → ① 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m4.src), WAY); ok(hit(m4, r, 1, /^① 걸어 둔/), '미끼 ㉣ 걸어 둔 굽기를 안 봄 → ① 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m5.src), WAY); ok(hit(m5, r, 1, /^② 목마름 · 물 3/), '미끼 ㉤ 코앞의 물도 미룸 → ② 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m6.src), WAY); ok(hit(m6, r, 1, /^③ 못 먹는 삯 · 일이 끼니보다 긺/), '미끼 ㉥ 못 먹는 삯도 늘 먼저 → ③ 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m7.src), WAY); ok(hit(m7, r, 1, /^④ /), '미끼 ㉦ 길 위에서도 셈 → ④ 빨강 — 바꾼 자리 1곳', J(r));
r = red(sf(m8.src), SOFT); ok(hit(m8, r, 1, /^⑤ 이웃/), '미끼 ㉧ 순한 알림이 이웃 부탁 앞(종전) → ⑤ 빨강 — 바꾼 자리 1곳', J(r));
r = red(wt(m9.src), WATER); ok(hit(m9, r, 1, /^⑥ 물 없음 · 갈대 답 169/), '미끼 ㉨ 갈대 답을 안 봄(종전) → ⑥ 빨강 — 바꾼 자리 1곳', J(r));
const m10 = b('gate: T.vid, target: w.target, guide:', 'gate: T.vid, guide:'), m11 = b('I.nearVid === T.vid || (there && T === go0) ? { steps: 0 }', 'I.nearVid === T.vid ? { steps: 0 }'), m12 = b('sec = (there ? back : go / v)', 'sec = (there ? 0 : go / v)');
r = red(gv(m10.src), GIVE); ok(hit(m10, r, 2, /^⑦ 길이 안/), '미끼 ㉩ 낼 마을 쪽을 안 말함(종전) → ⑦ 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m11.src), WAY); ok(hit(m11, r, 1, /^⑦ 길이 안/), '미끼 ㉪ 길이 안 잡히면 안 셈(종전) → ⑦ 빨강 — 바꾼 자리 1곳', J(r));
r = red(way(m12.src), WAY); ok(hit(m12, r, 1, /^⑦ 내러/), '미끼 ㉫ 내러 가는 걸음을 안 셈 → ⑦ 빨강 — 바꾼 자리 1곳', J(r));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
