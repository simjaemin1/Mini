#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2509-next-from-home.js — 집 있는 손님이 이웃 마을에서 다음 이웃으로 곧장 (T2509) ===
// ★왜 [지시 T2509 · 보고/T2502 5절 ③] 집 선 손님은 부탁 하나마다 집으로 돌아왔다가 다시 나섰다(여름 광산4 가 428걸음 옆 마을에 가려고 1,552걸음).
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄 · 걸음은 칸 수 · 마을 자리는 그 수에서):
//   ① 곧장 — 곧장이 빠르면 다음 이웃으로 · 길은 떠난 마을부터 · 글은 「집으로 돌아가지 않고」 · 앞에서 받은 삯을 이어 적음
//   ② 들름 — 받은 삯이 무거워 들르는 쪽이 빠르면 집으로(가벼우면 곧장) · 금 = 그 삯까지 지고 집까지 15분
//   ③ 배 — 그 길을 다녀올 만큼 안 부르면 집으로 · 먹을 것이 있으면 곧장
//   ④ 제 마을에 낼 부탁 소문이 왔으면 집으로 · 여럿이면 빨리 끝날 것부터 · 집 없는 손님은 종전 글
//   ⑤ 이어 가는 길 위에서 무거운 짐을 덜러 집으로 되돌아가지 않음(집이 바로 곁이라 덜고 가는 쪽이 빠르면 덜기)
// 미끼: ㉠ 집 선 손님을 안 이음 → ① · ㉡ 길이를 안 견줌 → ② · ㉢ 짐 무게를 안 침 → ② · ㉣ 금을 안 봄 → ② · ㉤ 배를 안 봄 → ③ · ㉥ 제 마을 소문을 안 봄 → ④ · ㉦ 삯을 안 이어 적음 → ① · ㉧ 길 위에서 늘 덜러 감 → ⑤ · ㉨ 길 위에서 안 덞 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), WE = rd('public/water-e.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

function client(src) {
  const O = { x: 320000, y: 320000 }, CLK = { t: 1e6 }, asked = [], KO = { wood: '나무', stone: '돌', food: '곡식' };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: O.x, y: O.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(WE, X);
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' }, mine: { ok: ['pickaxe'], make: 'pickaxe', act: '돌을 캘' } } };
  const NAME = { 1: '가', 2: '나', 3: '다', 4: '라' }, P = (x, y) => ({ x: O.x + x * 32, y: O.y + y * 32 });
  //   o: at(마을별 자리 [칸, 칸]) · nbr([마을, 걸음, 덮을 것]) · kg · pay · food(곡식 수) · hunger · own · me
  const inp = (o) => { const V = {}; for (const k of Object.keys(NAME)) { const a = (o.at || {})[k] || [0, 0]; V[k] = Object.assign(P(a[0], a[1]), { name: NAME[k] }); }
    const nb = ([vid, steps, q]) => Object.assign({ vid, name: NAME[vid], dir: '동쪽', steps, min: Math.round(steps / 120), way: true, ago: 1, item: 'wood', qty: 1, rewItem: 'food', rewQty: 2, rewN: 2, give: ['wood'] }, q || {});
    const food = o.food === undefined ? 4 : o.food, me = o.me ? P(o.me[0], o.me[1]) : { x: V[2].x, y: V[2].y }, lot = V[1];
    const mem = vm.runInContext('({ matOn: onbMatOn, oreSaid: onbOreSaid, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt })', X);
    return Object.assign({ state: { vid: 1, contrib: 3, need: 3, firstDone: true }, greet: null, nearVid: o.me ? null : 2, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, weights: { wood: 1, stone: 1, food: 0.7 }, carry: { kg: o.kg === undefined ? 5 : o.kg, cap: 25, mv: o.kg > 25 ? 0.5 : 1, rest: 0 },
      recipes: {}, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 6 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: o.hunger || 90, fed: true, bag: Object.assign({ food, wood: 1 }, o.bag), nearRes: (t) => ({ x: me.x + 320, y: me.y, d: 320, type: t[0] }), boardFood: () => null, fishWater: () => ({ adj: true }), winterOff: false, day: true,
      homeOwn: o.own !== false, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: [{ id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }, { id: 'r', type: 'crude_rod', d: 9 }], held: 'a', myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, packLot: { x: lot.x, y: lot.y, on: false }, lotFloor: { half: 2.5 }, myLotFloor: { seen: false, items: {}, piles: [] },
      boards: (v) => (String(v) === '2' ? { rows: [], nbr: (o.nbr || []).map(nb), at: CLK.t } : null), reach: (k, it) => { if (k === 'trip') { asked.push(it); return { ok: true, item: it, dir: '남쪽', steps: 321 }; } return k === 'spot' ? { ok: true, item: it, dir: '북쪽', steps: 9, around: false } : null; } }, mem); };
  const trip = (o) => Object.assign({ vid: 2, name: '나', item: 'wood', n: 1, t: 5 }, o);
  const go = (o) => { CLK.t += 1000; asked.length = 0; X.__T = o.trip || trip(o.pay ? { pay: o.pay } : {}); vm.runInContext('onbMatOn = false; onbOreSaid = null; onbTrip = __T; onbTripAt = 0; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k];', X); X.__I = inp(o);
    const p = vm.runInContext('(() => { const p = onbNextPlan(__I), q = onbPayPack(__I, p); onbIdleNote(p, __I); return Object.assign({}, p, { shown: q.item }); })()', X) || {}; return { i: p.item, shown: p.shown, ask: asked.join(), trip: p.trip || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  // 집 ↔ 나 800칸 · 나 ↔ 다 400 · 집 ↔ 다 900 — 곧장 1,300 ↔ 들름 2,600
  const A = { at: { 1: [0, 0], 2: [800, 0], 3: [700, 400] }, nbr: [[3, 400], [1, 1000, { item: 'ore_gold', give: ['ore_gold'] }]] }, r = {}, PAY = { 2: ['food', 40] };
  r.on = go(Object.assign({ pay: { 2: ['food', 2] } }, A)); r.noOwn = go(Object.assign({}, A, { own: false }));
  // 나 ↔ 다가 집을 거치는 것과 거의 같음(나 200 · 다 200 의 반대쪽) — 가벼우면 곧장, 삯 28 kg 이면 들름. 짐 30 kg 이라도 삯이 아니면 덜 것이 없음
  const B = { at: { 1: [0, 0], 2: [300, 0], 3: [-300, 0] }, nbr: [[3, 700]] }; r.light = go(Object.assign({}, B)).i; r.heavy = go(Object.assign({ kg: 45, food: 40, pay: PAY }, B)).i; r.own = go(Object.assign({ kg: 45 }, B)).i;
  r.long = go({ at: B.at, nbr: [[3, 1300]] }).i;   // 곧장 1,300 + 375 ↔ 들름 375 × 3
  // 금 — 다가 집에서 멀다: 1,300칸 × 1.25 = 13.5분은 곧장 · 1,500칸 = 15.6분은 집 · 1,300칸이라도 삯 40 kg 이면 집
  const C = (x, q, o) => go(Object.assign({ at: { 1: [0, 0], 2: [1200, 0], 3: [x, 0] }, nbr: [[3, 400, q]], food: 9 }, o)).i; r.far = [C(1300), C(1500), C(1300, { rewQty: 60, rewN: 60 })];
  // ③ 배
  r.eat = [go(Object.assign({}, A, { hunger: 31, food: 0 })).i, go(Object.assign({}, A, { hunger: 31, food: 9 })).i];
  // ④
  r.news = go({ at: A.at, nbr: [[3, 400], [1, 1000]] }).i; r.pick = go({ at: Object.assign({ 4: [800, 200] }, A.at), nbr: [[3, 400], [4, 210]] }).i;
  // ⑤ 이어 가는 길 — 집까지 800칸 · 다까지 200 / 집이 20칸 곁이고 다까지 900
  const T = trip({ vid: 3, name: '다', from: 2, pay: PAY, no: [] }), H = { trip: T, kg: 45, food: 52, bag: { wood: 1 } };
  r.road = go(Object.assign({}, A, H, { me: [750, 200] })); r.by = go(Object.assign({}, A, H, { at: { 1: [0, 0], 2: [-60, 0], 3: [900, 0] }, me: [20, 0] }));
  return r;
}
const HOME = '가 마을로 돌아가기', NEXT = '다 마을로 가기', PILE = '무거운 짐 내려놓기';
const T = {
  a: (r) => r.on.i === NEXT && r.on.ask === '2_3' && /집으로 돌아가지 않고 바로 가면 됩니다/.test(r.on.t) && J((r.on.trip || {}).pay) === J({ 2: ['food', 2] }),
  b: (r) => r.light === NEXT && r.heavy === HOME && r.own === NEXT && r.long === HOME && J(r.far) === J([NEXT, HOME, HOME]),
  c: (r) => J(r.eat) === J([HOME, NEXT]),
  d: (r) => r.news === HOME && r.pick === '라 마을로 가기',
  n: (r) => r.noOwn.i === NEXT && /처음 마을로 돌아가지 않고/.test(r.noOwn.t),
  e: (r) => r.road.i === NEXT && r.road.shown === NEXT && r.by.i === NEXT && r.by.shown === PILE,
};
const R = client(LSRC);
console.log('\n=== 집 있는 손님이 이웃에서 다음 이웃으로 곧장 (T2509) ===');
ok(T.a(R), '① 곧장이 빠르면 다음 이웃으로 · 길은 떠난 마을부터 · 받은 삯을 이어 적음', J(R.on));
ok(T.b(R), '② 가벼우면 곧장 · 무거운 삯이면 집 먼저 · 삯 아닌 짐은 덜 것이 없어 곧장 · 더 길면 집 · 집까지 15분 밖(짐 친 분)이면 집', J([R.light, R.heavy, R.own, R.long, R.far]));
ok(T.c(R), '③ 다녀올 만큼 안 부르면 집 · 먹을 것이 있으면 곧장', J(R.eat));
ok(T.d(R), '④ 제 마을에 낼 부탁 소문이 왔으면 집 · 여럿이면 빨리 끝날 것부터', J([R.news, R.pick]));
ok(T.n(R), '④ 집 없는 손님은 종전 글', R.noOwn.t);
ok(T.e(R), '⑤ 이어 가는 길에서 먼 집으로 덜러 안 돌아섬 · 집이 바로 곁이면 덞', J([R.road.i, R.road.shown, R.by.i, R.by.shown]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); return [s.n === 1 && !f(client(s.src)), `${s.n}`]; };
let b;
b = bait('if (I.homeOwn) return onbTripOn(I, s, T, nbr, no);', 'if (I.homeOwn) return null;', T.a); ok(b[0], '미끼 ㉠ 집 선 손님을 안 이음 → ① 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('if (!(on < via)) continue;', '', T.b); ok(b[0], '미끼 ㉡ 길이를 안 견줌 → ② 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('hb / v(kg - pay) + hb / v(kg - pay + p2)', 'hb / v(kg) + hb / v(kg + p2)', T.b); ok(b[0], '미끼 ㉢ 짐 무게를 안 침 → ② 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('hb / v(kg + p2) / 60 > ONB_TRIP_MIN || ', '', T.b); ok(b[0], '미끼 ㉣ 금을 안 봄 → ② 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('if (I.hunger + has - c.sec * rH <= low ||', 'if (0) continue; if (0 &&', T.c); ok(b[0], '미끼 ㉤ 배를 안 봄 → ③ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('if (nbr.some((r) => r && r.vid === home && ', 'if (0 && nbr.some((r) => r && r.vid === home && ', T.d); ok(b[0], '미끼 ㉥ 제 마을 소문을 안 봄 → ④ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait(", side: 'there' } : {}), ...(T.pay ? { pay: T.pay } : {}) };", ", side: 'there' } : {}) };", T.a); ok(b[0], '미끼 ㉦ 삯을 안 이어 적음 → ① 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('return h / u(C.kg) + 2 * b / u(C.kg - H.kg) <', 'return true || h <', T.e); ok(b[0], '미끼 ㉧ 길 위에서 늘 덜러 감 → ⑤ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('return h / u(C.kg) + 2 * b / u(C.kg - H.kg) <', 'return false && h <', T.e); ok(b[0], '미끼 ㉨ 길 위에서 안 덞 → ⑤ 빨강 — 바꾼 자리 1곳', b[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
