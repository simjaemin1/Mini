#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2427-next-neighbor.js — 이웃 부탁을 채운 자리에서 다음 이웃으로 바로 · 광맥 답을 기다리는 동안 할 일 먼저 (T2427) ===
// ★왜 [지시 T2427 · 보고/T2425 3-1 · 3-2] 부탁 하나마다 제 마을로 되돌아와 여름 임업1 의 빈터 문이 50분에야 열렸다. 또 손님 여섯이 들어오자마자 「잠시만 기다리십시오」 앞에 5 ~ 80초 섰다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄):
//   ① 채운 자리 — 지금 선 마을에서 가장 가까운 이웃으로 · 길 물음은 떠난 마을부터 · 까닭 한 줄 · 셋째 이웃까지 이어지고 남은 것이 없으면 제 마을로
//   ② 종전대로 돌아가는 때 — 빈터 문이 열림 · 이웃 부탁 없음 · 길 없음 · 15분 밖 · 광석 · 삯 0 · 제 마을에 채울 부탁이 섰다는 소문
//   ③ 여기서 못 얻은 부탁은 두고 가고, 다음 이웃에서 도로 권하지 않는다
//   ④ 답 전 — 빈터 없는 손님은 마을 창 · 재료 · 이웃 부탁 · 물고기 부탁 · (배고프면) 먹을 것 · (첫 답 앞이면) 하루치 먹을 것 · 다 없으면 종전 기다림 · 광석 이름은 안 말함
//   ⑤ 답이 온 뒤 — 문 여는 길이 있으면 같은 걸음 그대로 · 하루치 모으기였으면 그 광석으로 한 번 바뀌고 다시 묻는 동안에도 안 되돌아감
// 미끼: ㉠ 다음 이웃을 안 말함 → ① · ㉡ 길을 제 마을부터 물음 → ① · ㉢ 제 마을 부탁 소문을 안 봄 → ② · ㉣ 두고 온 부탁을 안 적음 → ③ · ㉤ 답 전 걸음을 뺌 → ④ · ㉥ 답 전을 모름(금을 말함) → ④ · ㉦ 첫 물음만 첫 답으로 침 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), WE = rd('public/water-e.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, asked = [], KO = { wood: '나무', stone: '돌', tree: '나무', food: '곡식', fish: '생선', ore_gold: '금 광석', ore_copper: '구리 광석', herb: '약초', pickaxe: '곡괭이' };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(WE, X);
  const TC = { bare: { herb: ['herb_patch'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' }, mine: { ok: ['pickaxe'], make: 'pickaxe', act: '돌을 캘' } } };
  const V = {}; for (const [i, n] of [[1, '가'], [2, '나'], [3, '다'], [4, '라']]) V[i] = { x: me.x + i * 9000, y: me.y, name: n };
  const nb = (vid, steps, o) => Object.assign({ vid, name: V[vid].name, dir: '동쪽', steps, min: Math.round(steps / 120), way: true, ago: 1, item: 'wood', qty: 1, rewItem: 'food', rewQty: 9, rewN: 9, give: ['wood'] }, o || {});
  const own = (item, n) => ({ item, remain: n, qty: n, rewQty: 9, rewN: 9, give: item === 'fish' ? ['fish', 'minnow'] : [item] });
  const ROD = { id: 'r', type: 'crude_rod', d: 9 };
  const mem = () => vm.runInContext('({ matOn: onbMatOn, oreSaid: onbOreSaid, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt })', X);
  const reset = (trip) => { X.__T = trip || null; vm.runInContext('onbMatOn = false; onbOreSaid = null; onbTrip = __T; onbTripAt = 0; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k];', X); };
  //   o: near · bag · boards { 마을: { rows, nbr } } · ores(답 | null) · state · I
  const go = (o) => { CLK.t += 1000; const B = o.boards || {}, at = o.near === undefined ? 1 : o.near;
    X.__I = Object.assign({ state: Object.assign({ vid: 1, contrib: 1, need: 3, firstDone: !o.greet }, o.state), greet: o.greet || null, nearVid: at, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC,
      recipes: { pickaxe: { label: '곡괭이', cost: { wood: 3 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 1 } } }, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 60, fed: true, bag: Object.assign({ food: 3 }, o.bag),
      nearRes: (t) => (t[0] === 'herb_patch' ? null : { x: me.x + 320, y: me.y, d: 320, type: t[0] }), boardFood: () => null, fishWater: () => ({ adj: true }), winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: [{ id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }, ROD], held: 'a',
      myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, boards: (v) => (B[v] ? { rows: B[v].rows || [], nbr: B[v].nbr || [], at: B[v].at || CLK.t } : null),
      reach: (k, it) => { if (k === 'trip') { asked.push(it); return { ok: true, item: it, dir: '남쪽', steps: 321 }; } if (k === 'ores') return o.ores ? Object.assign({ item: it }, o.ores) : null; if (k === 'vein') return { ok: true, item: it, dir: '남쪽', steps: 12, around: false }; return k === 'food' ? { ok: false } : null; } }, o.I || {}, mem());
    const p = vm.runInContext('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()', X) || {}; return { i: p.item, k: p.qItem, stage: p.stage, wait: !!p.oreWait, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const T2 = () => ({ vid: 2, name: '나', item: 'wood', n: 1, t: 5 }), r = {};
  // ① 나(2)에서 채움 → 가까운 라(4 · 209) → 다(3) → 가(1)
  reset(T2()); const N2 = [nb(3, 700), nb(4, 209), nb(1, 100, { item: 'ore_gold', give: ['ore_gold'] })];
  r.chain = []; const c = (o) => { asked.length = 0; const p = go(o); r.chain.push(p.i); return Object.assign(p, { ask: asked.join() }); };
  r.c1 = c({ near: 2, boards: { 2: { nbr: N2 } } }); r.c2 = c({ near: null, boards: { 2: { nbr: N2 } } }); c({ near: 4, boards: { 4: { at: 1 } } }); c({ near: 4, boards: { 4: { rows: [own('wood', 1)], nbr: [nb(3, 226)] } } });
  c({ near: 4, state: { contrib: 2 }, boards: { 4: { rows: [], nbr: [nb(3, 226)] } } }); r.c6 = c({ near: 3, state: { contrib: 2 }, boards: { 3: { rows: [], nbr: [] } } }); r.c7 = c({ near: null, boards: {} }); r.end = (go({ near: 1, boards: { 1: { at: 1 } } }), mem().trip);
  // ②
  const back = (nbr, o) => { reset(T2()); return go(Object.assign({ near: 2, boards: { 2: { nbr } } }, o)).i; };
  r.back = { none: back([]), way: back([nb(4, 209, { way: false })]), far: back([nb(4, 2000, { min: 16 })]), ore: back([nb(4, 209, { item: 'ore_gold', give: ['ore_gold'] })]), pay: back([nb(4, 209, { rewN: 0 })]), bare: back([nb(4, 209, { item: 'herb', give: ['herb'] })]), home: back([nb(4, 209), nb(1, 500)]) };
  r.own = back([nb(4, 209)], { I: { homeOwn: true } });   // ★[T2509] 집이 서도 곧장이 빠르면 잇는다(종전 = 돌아가기) — 견줌은 test-t2509-next-from-home
  r.open = back([nb(4, 209)], { state: { lotOk: true, lot: { x: 9000, y: 0, r: 5 } } });
  // ③ 나의 돌 부탁은 둘레에서 못 얻음 → 다로 · 다의 게시판이 나의 돌을 또 실어도 안 돌아감
  reset(Object.assign(T2(), { item: 'stone' })); const NS = { nearRes: (t) => (t[0] === 'rock' ? null : { x: me.x + 320, y: me.y, d: 320, type: t[0] }), toolCfg: Object.assign({}, TC, { via: { wood: TC.via.wood } }) };
  r.left = [go({ near: 2, I: NS, boards: { 2: { rows: [own('stone', 1)], nbr: [nb(3, 400)] } } }).i, go({ near: 3, boards: { 3: { rows: [], nbr: [nb(2, 400, { item: 'stone', give: ['stone'] })] } } }).i];
  // ④ ⑤
  const G = { vid: 1, lines: ['', '', ''], quest: { item: 'ore_gold', remain: 1 } }, ORE = [own('ore_gold', 1), own('ore_copper', 1)], LK = [{ name: '집', item: '나무', left: 6, ids: ['wood'] }];
  const L = { ok: true, list: { ore_copper: { steps: 40, walk: 0.3, one: 6, first: 7.6, dug: 0 }, ore_gold: { steps: 40, walk: 0.3, one: 54, first: 82, dug: 0 } } };
  const w = (o, ores, rows) => { reset(); if (o.said) vm.runInContext('onbOreSaid = 1', X); return go(Object.assign({ greet: G, ores, boards: { 1: { rows: rows || ORE, nbr: o.nbr || [] } } }, o)); };
  const HU = { bag: { food: 0 }, I: { bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, hunger: 46, held: 'r', vvOpenFor: null } }, EMP = { bag: { food: 0 }, I: { held: 'r' } };
  const CASE = { open: [{ I: { vvOpenFor: null } }], mat: [{ I: { vvLack: LK } }], trip: [{ nbr: [nb(4, 209)] }], fish: [{ I: { held: 'r' } }, ORE.concat([own('fish', 1)])], hungry: [HU], stock: [EMP], none: [{}] };
  r.w = {}; r.g = {}; r.wt = ''; for (const k of Object.keys(CASE)) { const [o, rows] = CASE[k], a = w(o, null, rows), b = w(o, L, rows); r.w[k] = a.i; r.g[k] = b.i; r.wt += a.t; if (k === 'none') r.wait = a.wait; }
  const other = Object.assign({}, L, { item: 'ore_tin', list: { ore_tin: null } }); r.again = w(Object.assign({ said: 1 }, EMP), other).i;   // 광석 걸음을 말한 뒤 다시 묻는 동안
  r.part = w(EMP, other).i;   // 촌장이 말한 하나만 답을 받았고 아직 아무 걸음도 안 말함
  reset(); r.said = [mem().oreSaid]; go({ greet: G, ores: L, boards: { 1: { rows: ORE, nbr: [] } } }); r.said.push(mem().oreSaid);
  r.own1 = [w({ bag: { food: 0 }, I: { homeOwn: true, held: 'r' }, state: { firstDone: false } }, null).i, w({ said: 1, bag: { food: 0 }, I: { homeOwn: true, held: 'r' }, state: { firstDone: false } }, other).i];
  return r;
}
const T = {
  a: (r) => r.chain.join('|') === '라 마을로 가기|라 마을로 가기|라 부탁 보기|라 부탁 — 나무 1개|다 마을로 가기|가 마을로 돌아가기|가 마을로 돌아가기' && r.c1.ask === '2_4' && r.c2.ask === '2_4' && r.c7.ask === '3_1' && r.end === null,
  b: (r) => Object.values(r.back).every((i) => i === '가 마을로 돌아가기') && !/라 마을/.test(r.open) && r.own === '라 마을로 가기',
  c: (r) => r.left[0] === '다 마을로 가기' && r.left[1] === '가 마을로 돌아가기',
  d: (r) => J(r.w) === J({ open: '마을 창 열기', mat: '마을 재료 — 나무 모으기', trip: '이웃 마을 부탁 — 라', fish: '물고기 낚기', hungry: '물고기 낚기', stock: '물고기 낚기', none: '광맥 찾기' }) && r.wait && !/금 광석|구리 광석/.test(r.wt),
  e: (r) => r.part === '물고기 낚기' && r.said[0] === null && r.said[1] === 1,
};
const R = client(LSRC);
console.log('\n=== 이웃에서 다음 이웃으로 · 광맥 답 기다리는 동안 (T2427) ===');
ok(T.a(R), '① 채운 자리에서 가장 가까운 이웃으로 이어 가고 · 길은 떠난 마을부터 묻고 · 남은 것이 없으면 제 마을로', `${J(R.chain)} ${R.c1.ask} · ${R.c7.ask}`);
ok(/나무 1개를 구한다고 들었습니다\. 처음 마을로 돌아가지 않고 바로 가면 됩니다/.test(R.c1.t) && /2번 더 하면 촌장이 빈터를 내어 줍니다/.test(R.c1.t), '① 돌아가지 않아도 된다는 말 · 빈터까지 몇 번', R.c1.t);
ok(T.b(R), '② 문이 열림 · 이웃 부탁 없음 · 길 없음 · 15분 밖 · 광석 · 삯 0 · 맨손 것 · 제 마을 부탁 소문 → 종전', `${J(R.back)} · ${R.open} · 집이 섬 ${R.own}`);
ok(T.c(R), '③ 못 얻은 부탁은 두고 다음 이웃으로 · 거기서 도로 권하지 않음', J(R.left));
ok(T.d(R), '④ 답 전 — 문 여는 길 · 먹을 것이 먼저 · 다 없으면 기다림 · 광석 이름은 안 말함', J(R.w));
ok(['open', 'mat', 'trip', 'fish', 'hungry'].every((k) => R.w[k] === R.g[k]) && /곡괭이/.test(R.g.none) && R.g.stock === R.g.none, '⑤ 답이 와도 그 걸음 그대로 · 하루치 모으기만 그 광석으로', J(R.g));
ok(R.again === '광맥 찾기' && R.own1.join('|') === '물고기 낚기|광맥 찾기', '⑤ 첫 답을 받은 뒤 다시 묻는 동안은 낚시로 안 되돌아감 · 집 선 사람은 첫 답 앞에서만 먹을 것', J([R.again, R.own1]));
ok(T.e(R), '⑤ 촌장이 말한 광석만 답을 받고 다시 묻는 동안(아직 아무 걸음도 안 말함)은 먹을 것 먼저 · 광석 걸음을 그리면 적어 둠', J([R.part, R.said]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); return [s.n === 1 && !f(client(s.src)), `${s.n}`]; };
let r;
r = bait('if (nx) return onbTripPlan(', 'if (0) return onbTripPlan(', T.a); ok(r[0], '미끼 ㉠ 다음 이웃을 안 말함 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('from = T.from != null ? T.from : home;', 'from = home;', T.a); ok(r[0], '미끼 ㉡ 길을 제 마을부터 물음 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('  if (nbr.some((r) => r && r.vid === s.vid && ', '  if (0 && nbr.some((r) => r && r.vid === s.vid && ', T.b); ok(r[0], '미끼 ㉢ 제 마을 부탁 소문을 안 봄 → ② 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('for (const k of onbTrip.no) onbTripNo[k] = 1;', '', T.c); ok(r[0], '미끼 ㉣ 두고 온 부탁을 안 적음 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (q && q.oreWait) q = Object.assign({}, q, { ore: true });', '', T.d); ok(r[0], '미끼 ㉤ 답 전 걸음을 뺌 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (st) st.wait =', 'if (st) st.no =', T.d); ok(r[0], '미끼 ㉥ 답 전을 모름(금을 말함) → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('st.wait && (I.oreSaid == null || I.oreSaid !== vid)', 'st.wait && !A', T.e); ok(r[0], '미끼 ㉦ 첫 물음만 첫 답으로 침 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
