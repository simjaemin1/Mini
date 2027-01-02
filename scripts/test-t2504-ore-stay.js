#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2504-ore-stay.js — 제 마을 광석의 길 답이 아직 안 왔으면 먼 이웃으로 나서지 않는다 (T2504) ===
// ★왜 [지시 T2504 · 보고/T2503 4절] 겨울 광산4 손님은 광맥 길 답이 늦은 판마다 제 마을 흑요석을 두고 1,258걸음 밖 나무로 떠나 한 시간 안에 집을 못 지었다.
// 제품 칸(`onbNextPlan` · `onbIdleNote` · `onbReachGet`)을 vm 에 그대로 올려 부른다. 시계는 하네스가 준다.
//   ① 답 전 + 600걸음 넘는 이웃 → 연장부터(가까운 재료 쪽) · 광석 이름 · 이웃 이름은 안 말함  ② 답이 오면 총 분이 짧은 쪽으로 한 번만 바뀐다
//   ③ 600걸음 안 이웃 · 답이 제때 온 손님 · 집 선 사람은 종전 그대로  ④ 90초까지만 · 한 번 떠나면 같은 날 다시 안 붙들고 · 새 날 부탁을 들으면 다시 셈
//   ⑤ 연장이 다 있으면 먹을 것 → 그것도 없으면 기다림  ⑥ 게시판을 막 물었으면 광석 물음은 판이 온 뒤 한 번에 · 판이 5초 안 오면 종전대로
// 미끼: ㉠ 안 붙듦(종전) → ① · ㉡ 걸음을 안 봄 → ③ · ㉢ 상한이 없음 → ④ · ㉣ 처음 붙든 때를 안 적음 → ④ · ㉤ 날을 안 봄 → ④ · ㉥ 연장을 안 시킴 → ① · ㉦ 먹을 것을 건너뜀 → ⑤ · ㉧ 판을 안 기다림 → ⑥ · ㉨ 입력에 안 실음 → ①
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
const KO = { wood: '나무', stone: '돌', tree: '나무', rock: '바위', berry_bush: '덤불', ore_obsidian: '흑요석 원석', ore_copper: '구리 광석', pickaxe: '곡괭이', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이', twig: '잔가지', fiber: '풀', pebble: '자갈', food: '곡식' };

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e9 }, sent = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, URLSearchParams, location: { search: '' }, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: { __evGameDay: 5 },
    conns: new Map([['z', { meta: { worldOffsetX: 0, worldOffsetY: 0 } }]]), primaryZoneId: 'z', myAbsPredicted: me, localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); const run = (s) => vm.runInContext(s, X);
  const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, mine: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const RC = { pickaxe: { label: '곡괭이', cost: { wood: 3, stone: 5 } }, crude_axe: { label: '조잡한 돌도끼', cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { label: '조잡한 돌괭이', cost: { pebble: 3, twig: 1, fiber: 2 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 1, fiber: 2 } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 40000, y: me.y, name: '나' } }, NB = (steps) => ({ vid: 2, name: '나', dir: '동쪽', steps, min: Math.min(15, Math.round(steps / 120)), way: true, ago: 1, item: 'wood', qty: 15, remain: 15, rewItem: 'food', rewQty: 9, rewN: 9, give: ['wood'] });
  const ROWS = [{ item: 'ore_copper', remain: 1, qty: 1, rewQty: 9, rewN: 9, give: ['ore_copper'] }, { item: 'ore_obsidian', remain: 1, qty: 1, rewQty: 9, rewN: 9, give: ['ore_obsidian'] }];
  const ANS = (one) => ({ ok: true, vid: 1, list: { ore_copper: null, ore_obsidian: { steps: 10, walk: 0.1, one, first: one, dug: 0 } } });
  const reset = () => { CLK.t += 1e6; run('onbMatOn = false; onbOreSaid = null; onbTrip = null; onbTripAt = 0; onbAskHeld = null; if (typeof onbStayAt !== "undefined") onbStayAt = null; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k]; for (const k of Object.keys(onbHeard)) delete onbHeard[k]; onbHeard[1] = { day: 5, no: 0 }; onbState = { vid: 1 };'); X.window.__evGameDay = 5; };
  //   제품이 입력에 싣는 그 글 그대로(없으면 안 실린다)
  const STAY = (/^ {4}oreStay: (.*?),   \/\/ .*★\[T2504\]/m.exec(src) || [])[1] || 'undefined';
  const go = (o) => { CLK.t += 1000 * (o.dt == null ? 1 : o.dt);
    X.__I = Object.assign({ state: { vid: 1, contrib: 0, need: 1, siteLot: true, firstDone: false }, greet: { vid: 1, lines: ['', '', ''], quest: { item: 'ore_copper', remain: 1 } }, nearVid: o.near === undefined ? 1 : o.near, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC,
      recipes: RC, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 90, fed: true, bag: {}, weights: {}, carry: { kg: 0, cap: 25, mv: 1 }, heard: { day: X.window.__evGameDay, of: run('onbHeard') },
      nearRes: (t) => ({ x: me.x + 320, y: me.y, d: 320, type: t[0] }), tripRes: () => null, resBy: () => null, waterBy: () => null, boardFood: () => null, fishWater: () => null, day: true, homeOwn: false, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: [], held: null, myFire: null,
      boards: (v) => (v === 1 ? { rows: ROWS, nbr: [NB(o.steps || 1258)], at: 10 } : null), oreStay: run(STAY),
      reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: o.steps || 1258 } : k === 'ores' ? (o.ores ? Object.assign({ item: it }, o.ores) : null) : k === 'tree' ? { ok: true, dir: '남쪽', steps: 20 } : null) }, o.I || {}, run('({ matOn: onbMatOn, oreSaid: onbOreSaid, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt, askHeld: onbAskHeld })'));
    const p = run('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()') || {}; return { k: p.oreStay ? '붙듦' : p.trip ? '이웃' : p.qItem && /^ore/.test(p.qItem) ? '제 광석' : p.stage, i: p.item, at: p.target ? Math.round((p.target.x - me.x) / 32) : null, trip: !!run('onbTrip'), t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const r = {}, seq = (L) => { reset(); return L.map(go).map((p) => p.k).join('|'); };
  reset(); r.hold = go({}); r.away = go({ near: null });
  r.fast = seq([{}, { dt: 20 }, { ores: ANS(9), near: null }, { ores: ANS(9), near: null }]); r.slow = seq([{}, { dt: 20 }, { ores: ANS(40) }, { ores: ANS(40), near: null }]);
  r.near = [seq([{ steps: 600 }]), seq([{ steps: 601 }])]; r.prompt = [seq([{ ores: ANS(9) }]), seq([{ ores: ANS(40) }])]; r.own = seq([{ I: { homeOwn: true } }]);
  r.cap = seq([{}, { dt: 89 }, { dt: 2 }, { dt: 2 }]);
  reset(); r.day = [go({}).k, go({ dt: 91 }).k]; X.window.__evGameDay = 6; run('onbHeard[1] = { day: 6, no: 0 }; onbTrip = null;'); r.day.push(go({}).k); r.day = r.day.join('|');
  const ALL = [{ id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }];
  reset(); r.done = go({ I: { tools: ALL, held: 'a' } }); reset(); r.food = go({ I: { tools: ALL.concat([{ id: 'r', type: 'crude_rod', d: 9 }]), held: 'r', fed: false, hunger: 60, fishWater: () => ({ adj: true }) } });
  // ⑥ 물음 — 진짜 `onbReachGet`
  const C = 'conns.get("z")', ask = (items) => { sent.length = 0; run(`onbReachGet(${C}, "ores", "${items}", 1, {})`); return sent.map((m) => m.item).join('+') || '-'; };
  const clear = () => { CLK.t += 1e6; run('for (const k of Object.keys(onbReach)) delete onbReach[k]; for (const k of Object.keys(onbReachAsk)) delete onbReachAsk[k]; for (const k of Object.keys(onbBoards)) delete onbBoards[k]; onbBoardAsk = null;'); };
  clear(); run('onbBoardAsk = { vid: 1, t: Date.now() };'); r.ask = [ask('ore_copper')]; CLK.t += 2000; run('onbBoardTake({ vid: 1, rows: [], nbr: [] })'); r.ask.push(ask('ore_copper,ore_obsidian'));
  clear(); run('onbBoardAsk = { vid: 1, t: Date.now() };'); ask('ore_copper'); CLK.t += 5000; r.ask.push(ask('ore_copper')); clear(); r.ask.push(ask('ore_copper')); r.ask = r.ask.join(' ');
  return r;
}
const T = {
  a: (r) => r.hold.k === '붙듦' && r.hold.at === 10 && /조잡한 돌도끼/.test(r.hold.i) && /가 마을 부탁은 광석입니다\. 광맥까지 가는 길을 알아보는 중입니다\. 그동안 연장부터 만드십시오\. /.test(r.hold.t) && !/흑요석|구리|나 마을/.test(r.hold.t) && !r.hold.trip && r.away.k === '붙듦',
  b: (r) => r.fast === '붙듦|붙듦|제 광석|제 광석' && r.slow === '붙듦|붙듦|이웃|이웃',
  c: (r) => r.near.join() === '이웃,붙듦' && r.prompt.join() === '제 광석,이웃' && !/붙듦/.test(r.own),
  d: (r) => r.cap === '붙듦|붙듦|이웃|이웃' && r.day === '붙듦|이웃|붙듦',
  e: (r) => r.done.k === '붙듦' && r.done.i === '광맥 찾기' && r.food.k === '붙듦' && /낚기/.test(r.food.i),
  f: (r) => r.ask === '- ore_copper,ore_obsidian ore_copper ore_copper',
};
const R = client(LSRC);
console.log('\n=== 광석 답이 늦으면 먼 이웃으로 안 나선다 (T2504) ===');
ok(T.a(R), '① 답 전 + 1,258걸음 이웃 → 연장부터 · 재료 쪽 · 이름은 안 말함 · 마을을 벗어나도 그대로', `${R.hold.i} ${R.hold.at} · ${R.hold.t.slice(0, 120)}`);
ok(T.b(R), '② 답이 오면 짧은 쪽으로 한 번만 — 제 광석이 빠름 · 이웃이 빠름', `${R.fast} · ${R.slow}`);
ok(T.c(R), '③ 600걸음 안 · 제때 온 답 · 집 선 사람은 종전', J([R.near, R.prompt, R.own]));
ok(T.d(R), '④ 90초까지 · 떠난 뒤 다시 안 붙듦 · 새 날 부탁이면 다시', `${R.cap} · ${R.day}`);
ok(T.e(R), '⑤ 연장이 다 있으면 먹을 것 · 없으면 기다림', `${R.food.i} · ${R.done.i}`);
ok(T.f(R), '⑥ 게시판을 물은 동안은 안 묻고 · 판이 오면 넷을 한 번에 · 5초 안 오면 종전', R.ask);
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = !f(client(s.src)); } catch (e) { return [false, `${s.n} ${e.message}`]; } return [s.n === 1 && red, `${s.n}`]; };
let r;
r = bait('if (sy) return sy;', '', T.a); ok(r[0], '미끼 ㉠ 안 붙듦(종전) → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (!r || !(+r.steps > ONB_STAY_STEPS)) return null;', 'if (!r) return null;', T.c); ok(r[0], '미끼 ㉡ 걸음을 안 봄 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('ONB_STAY_MS = 90000;', 'ONB_STAY_MS = 9e9;', T.d); ok(r[0], '미끼 ㉢ 상한이 없음 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (p && p.oreStay && !(onbStayAt', 'if (0 && p.oreStay && !(onbStayAt', T.d); ok(r[0], '미끼 ㉣ 처음 붙든 때를 안 적음 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('return h ? h.day : null; };', 'return h ? 1 : null; };', T.d); ok(r[0], '미끼 ㉤ 들은 날을 안 봄 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('  const tp = onbNoTreeFor(I, ONB_REACH_TREE) ? null : ', '  const tp = 1 ? null : ', T.a); ok(r[0], '미끼 ㉥ 연장을 안 시킴 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('const f = onbGuestFood(I, K); if (f) return Object.assign(f, mark);', '', T.e); ok(r[0], '미끼 ㉦ 먹을 것을 건너뜀 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('onbBoardAsk.vid === vid && now - onbBoardAsk.t < ONB_BOARD_ASK_MS) return A || null;', '0) return A || null;', T.f); ok(r[0], '미끼 ㉧ 판을 안 기다림 → ⑥ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('    oreStay: onbState ?', '    oreStay_: onbState ?', T.a); ok(r[0], '미끼 ㉨ 입력에 안 실음 → ① 빨강 — 바꾼 자리 1곳', r[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
