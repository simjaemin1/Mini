#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2456-trip-load.js — 이웃이 바라는 것은 가는 길에 모으고 · 돌아올 때는 남은 돌 · 나무를 두고 온다 (T2456) ===
// ★왜 [지시 T2456 · 보고/T2456] 겨울 광산4 손님이 나무 15개를 바라는 이웃으로 1,258걸음을 걸으며 길가 나무를 다 지나쳐 셋으로 닿았고, 봄 어촌1 손님은 돌 1개를 내고 남은 다섯을 지고 700걸음을 0.6배로 돌아왔다.
// 클라(vm · 제품 글자): 자연물 고르기(`onbNearRes` · `onbTripRes`)와 그려진 칸의 기억(`onbIdleNote`)까지 제품 그대로.
//   ① 그 순간 하나(겨울 판 기록 2,831초 · 자리 · 가방 · 진짜 나무 자리) — 나무 모으기 · 모자란 만큼 다 모으면 다시 걷기 · 그 뒤 모자라져도 길에서 안 샘
//   ② 그 순간 둘(봄 판 기록 2,952초의 가방 · 50 kg) — 남은 돌 다섯과 나무를 내려놓게 함 · 가벼우면 종전 글
//   ③ 셈 — 무거운 짐은 이웃 가까이에서 · 가벼운 것은 보이는 대로 · 이웃 둘레에 바로 있으면 종전대로 · 연장이 없으면 안 모음
//   ④ 안 버리는 것 — 받은 삯 · 터 값 · 제 마을 광석 부탁에 쓸 곡괭이 값 · 먹을 것 · 만든 것
//   ⑤ 고른 나무를 붙듦 · 두 번 놓치면 그만둠 · 낼 몫을 다른 짐 칸이 버리게 하지 않음 · 맨손 것은 제 마을에 보일 때만 나섬
// 미끼: ㉠ 다 모은 뒤 문을 안 닫음 → ① · ㉡ 받은 삯을 안 셈 → ④ · ㉢ 무거워 느려지는 몫을 안 셈 → ③
'use strict';
const path = require('path'), fs = require('fs'), LB = require('./lib-bait'), { client } = require('./test-t2451-pack-fetch.js');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, KG = require(path.join(ROOT, 'server/weights.js')).kgOf;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const W = {}; for (const k of ['wood', 'stone', 'twig', 'fiber', 'pebble', 'food', 'herb', 'rafter']) W[k] = KG(k) || 0.1;
const KO = { wood: '나무', stone: '돌', twig: '잔가지' }, P = (q) => ({ x: q[0] * 32 + 16, y: q[1] * 32 + 16 }), FX = { food: { hunger: 50 }, grilled_crucian: { hunger: 6 } };
// 겨울 판 2,831초: 손님 칸 (402, 889) · 어촌15 한복판 (334, 781) · 둘레 진짜 나무(T2448 겨울 세계)
const ME = [402, 889], TOWN = [334, 781], TREES = [[408, 874], [382, 879], [379, 883], [387, 862], [435, 874], [433, 870], [426, 860], [378, 858], [411, 850]];
const TRIP = { t: 1, vid: 2, name: '어촌15', item: 'wood', n: 15, far: 30 };
function world(src, o) {   // plan(고침) → 칸 · 기억은 제품이 적는다
  const C = client(src), { X, CLK } = C; X.CL_BUILDING_SIZE = 32; X.window.__resViewR = 1500; X.uiCfg.nextTool = TC;
  const res = new Map(); (o.trees || []).forEach((p, i) => res.set('t' + i, Object.assign({ type: o.type || 'tree', hp: 1, r: 0 }, P(p)))); const c = { resources: res, meta: {}, claims: new Map(), buildings: new Map() }; X.conns.set('z', c);
  C.run(`onbTrip = ${J(o.trip || null)}; onbTripAt = 0; onbMatOn = false; onbRoadFood = false;`); const V = { 1: Object.assign({ name: '가' }, P(o.home || [1285, 1330])), 2: Object.assign({ name: '어촌15' }, P(o.town || TOWN)) }, st = { me: o.me || ME, bag: Object.assign({}, o.bag), rest: o.rest, res, C };
  st.plan = (q) => {
    CLK.t += 1000; Object.assign(st, q); const abs = P(st.me); Object.assign(X.myAbsPredicted, abs); const kg = st.rest + Object.keys(st.bag).reduce((a, k) => a + st.bag[k] * (W[k] || 0), 0), near = st.near == null ? null : st.near;
    X.__I = Object.assign({ state: { vid: 1, firstDone: true, lotOk: true }, nearVid: near, homeOwn: true, me: abs, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: { pickaxe: { cost: { wood: 3, stone: 5 }, label: '곡괭이' } }, bldRecipes: {}, cookRecipes: {}, foodFx: FX, weights: W, carry: { kg, cap: 25, mv: C.call('onbLoadMul', kg / 25), rest: st.rest },
      bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 80, fed: true, bag: Object.assign({}, st.bag), nearRes: (ty, a) => C.call('onbNearRes', c, ty, a), boardFood: () => null, fishWater: () => null, day: true, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: st.tools || [{ id: 'a', type: 'crude_axe', d: 9 }, { id: 'p', type: 'crude_pick', d: 9 }], held: st.type === 'rock' ? 'p' : 'a',
      ...(C.run('typeof onbTripRes') === 'function' ? { tripRes: (a, b, f) => C.call('onbTripRes', c, a, b, f), resBy: (a, b) => C.call('onbResBy', c, a, b), resView: 1500 } : {}),
      boards: (v) => (v === 1 ? { rows: o.rows || [], nbr: o.nbr || [], at: 10 } : st.there || null), reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '북쪽', steps: st.steps || 144 } : null) }, st.I, C.run('({ trip: onbTrip, tripNo: {}, tripAt: onbTripAt, roadFood: onbRoadFood })'));
    return C.run('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()') || {};
  };
  st.trip = () => C.run('onbTrip'); return st;
}
const GET = '어촌15에 낼 나무 모으기', GO = '어촌15 마을로 가기', txt = (p) => (p.guide || []).map((g) => (typeof g === 'string' ? g : '')).join('');
const REC1 = { wood: 6, twig: 2, crucian: 3, pebble: 1 };
function m1(src) {   // 그 순간 → 고른 나무마다 여섯 개씩 → 걷기 → 불에 셋 씀 → 걷기
  const w = world(src, { trip: TRIP, trees: TREES, bag: REC1, rest: 4 }), a = []; let p = w.plan(), n = 0; a.push(p.item);
  while (p.item === GET && n++ < 6) { const at = [(p.target.x - 16) / 32, (p.target.y - 16) / 32]; for (const [k, r] of w.res) if (r.x === p.target.x && r.y === p.target.y) w.res.delete(k); p = w.plan({ me: at, bag: Object.assign({}, w.bag, { wood: w.bag.wood + 6 }) }); a.push(p.item); }
  if (p.btn === 'drop') { a[a.length - 1] = `${p.dropLot.item}:${p.dropLot.n}`; a.push(w.plan({ bag: Object.assign({}, w.bag, { wood: w.bag.wood - p.dropLot.n }) }).item); }
  a.push(w.bag.wood, w.plan({ bag: Object.assign({}, w.bag, { wood: w.bag.wood - 3 }) }).item); return a;
}
const G1 = (a) => J(a) === J([GET, GET, 'wood:3', GO, 15, GO]);
const REC2 = { wood: 3, stone: 5, fiber: 2, twig: 9, pebble: 8, grilled_crucian: 3, food: 2, rafter: 1, herb: 20 }, BACK = { t: 1, vid: 2, name: '어촌15', item: 'wood', n: 1, back: true, why: '채울 수 있는 부탁이 없습니다. ' };
const drops = (src, o) => { const w = world(src, Object.assign({ trip: BACK, rest: 50 - Object.keys(REC2).reduce((a, k) => a + REC2[k] * (W[k] || 0), 0), bag: REC2 }, o)), out = []; for (let i = 0; i < 6; i++) { const p = w.plan(); if (p.btn !== 'drop') { out.push(p.item); break; } out.push(`${p.dropLot.item}:${p.dropLot.n}`); if (!/걸음입니다/.test(txt(p))) out.push('길 말 없음'); const b = Object.assign({}, w.bag); b[p.dropLot.item] -= p.dropLot.n; w.plan({ bag: b }); w.bag = b; } return out.join(' '); };
const HOME = '가 마을로 돌아가기';
console.log('\n=== 이웃에 낼 것 · 돌아올 때 짐 (T2456) ===');
{ const a = m1(LSRC); ok(G1(a), '① 겨울 그 순간 — 길 곁 나무를 모으고 · 다 모으면 걷고 · 불에 써서 모자라져도 다시 안 샘', J(a)); }
{ const a = drops(LSRC), b = drops(LSRC, { rest: 10, bag: { wood: 2, stone: 1 } }); ok(/^stone:5 wood:\d /.test(a) && a.endsWith(HOME) && b === HOME, '② 봄 그 순간 — 남은 돌 다섯과 나무를 내려놓고 돌아감(길도 같이 말함) · 가벼우면 종전 글', J([a, b])); }
const at = (src, steps, o) => { const back = [TOWN[0], TOWN[1] + steps], w = world(src, Object.assign({ trip: Object.assign({}, TRIP, o && o.T), me: back, trees: [[back[0] + 3, back[1]]], bag: {}, rest: 10 }, o)); return w.plan({ steps }).tripGet ? 1 : 0; };
const m3 = (src) => [at(src, 900), at(src, 90), at(src, 900, { T: { n: 1 } }), at(src, 90, { T: { far: 0 } }), at(src, 90, { T: { n: 1, far: 0 } })].join('');
{ const a = m3(LSRC), w = world(LSRC, { trip: TRIP, trees: TREES, bag: REC1, rest: 4 }), p = w.plan({ tools: [] }), far = world(LSRC, { trip: Object.assign({}, TRIP, { n: 1 }), me: [360, 800], trees: [[366, 806], [335, 782]], bag: {}, rest: 10 }).plan({ steps: 40 });
  ok(a === '01100' && !p.tripGet && far.target && far.target.x === P([335, 782]).x, '③ 나무 15개는 900걸음 앞에서 안 지고 90걸음 앞에서 모음 · 1개는 보이는 대로 · 이웃에 바로 있으면 길에서 안 돌아감 · 연장이 없으면 종전', J([a, p.item, far.item])); }
const paid = (src) => {   // 돌 삯을 받는 부탁을 내고 돌아섬
  const row = { item: 'wood', qty: 1, remain: 1, rewQty: 9, rewN: 9, rewItem: 'stone', take: 'stone', give: ['wood'] }, w = world(src, { trip: { t: 1, vid: 2, name: '어촌15', item: 'wood', n: 1 }, bag: { wood: 1 }, rest: 10 }), a = [];
  a.push(!!w.plan({ near: 2, me: TOWN, there: { at: 1e9, rows: [row], nbr: [] } }).deliver); const p = w.plan({ there: { at: 1e9, rows: [], nbr: [] }, bag: { stone: 12 } }); a.push(p.dropLot ? p.dropLot.n : 0); return J(a);
};
{ const a = paid(LSRC), noLot = drops(LSRC, { trip: Object.assign({}, BACK), bag: { wood: 12, stone: 8 }, rest: 10 }), keep = (() => { const w = world(LSRC, { trip: BACK, bag: { wood: 12, stone: 9 }, rest: 10 }); return w.plan({ I: { homeOwn: false, state: { vid: 1, firstDone: true, lotOk: false }, firstJoin: { cost: { wood: 12, stone: 8 } } } }); })();
  const ore = drops(LSRC, { bag: { stone: 6 }, rest: 24, rows: [{ item: 'ore_copper', qty: 1, remain: 1, rewQty: 1, rewN: 1, rewItem: 'food', give: ['ore_copper'] }] }), food = drops(LSRC, { bag: { food: 40, rafter: 9 }, rest: 20 });
  ok(a === '[true,3]' && J(keep.dropLot) === J({ item: 'stone', n: 1 }) && /stone|wood/.test(noLot) && ore.startsWith('stone:1 ') && food === HOME, '④ 받은 돌 삯 아홉 · 터 값 · 곡괭이 값은 남김 · 먹을 것과 만든 것은 안 고름', J([a, keep.dropLot, noLot, ore, food])); }
{ const w = world(LSRC, { trip: TRIP, trees: TREES, bag: REC1, rest: 4 }), p = w.plan(), g = w.trip().get, q = w.plan({ me: [ME[0] - 3, ME[1] - 6] }); const same = p.target.x === q.target.x && p.target.y === q.target.y;
  w.C.X.isTerrainBlockedAtAbs = () => true; w.res.set('x', { type: 'tree', hp: 0, x: 0, y: 0 }); const r = w.plan({ me: [ME[0] - 4, ME[1] - 6] }); w.C.X.isTerrainBlockedAtAbs = () => false; w.res.delete('x'); const r1 = w.plan({ me: [ME[0] - 5, ME[1] - 6] }).item; w.C.X.isTerrainBlockedAtAbs = () => true; w.plan({ me: [ME[0] - 6, ME[1] - 7] }); w.C.X.isTerrainBlockedAtAbs = () => false; const r2 = w.plan({ me: [ME[0] - 7, ME[1] - 7] }).item;
  ok(!!g && same && r.item === GO && r1 === GET && r2 === GO, '⑤ 고른 나무를 붙듦 · 막히면 걷고 · 두 번 놓치면 그만둠', J([same, r.item, r1, r2])); }
{ const C = client(LSRC), I = { trip: { vid: 2, name: '나', item: 'wood', n: 15 }, carry: { kg: 65, cap: 25, mv: 0.46 }, weights: W, bag: { wood: 18 }, toolCfg: TC, itemKo: (k) => KO[k] || k }, a = C.call('onbHeavyPile', I, { stage: 'eat', body: 'hunger', guide: [] }), b = C.call('onbHeavyPile', Object.assign({}, I, { trip: null }), { stage: 'eat', body: 'hunger', guide: [] });
  const NB = { vid: 2, name: '어촌15', item: 'twig', qty: 3, remain: 3, rewQty: 1, rewN: 1, rewItem: 'food', give: ['twig'], way: true, steps: 700, min: 6, ago: 0 }, go = (trees) => { const w = world(LSRC, { trees, type: 'berry_bush', nbr: [NB], me: [1285, 1330], bag: {}, rest: 10 }), x = [w.plan({ near: 1 }).item, w.plan({ near: 1 }).item]; return x; }, y = go([[1290, 1335]]), z = go([]);
  ok(a && a.n === 3 && b && b.n > 3 && y[0] === '이웃 마을 부탁 — 어촌15' && y[1] === '어촌15에 낼 잔가지 모으기' && z[0] !== y[0], '⑤ 배고픈 동안에도 낼 열다섯은 안 버림 · 맨손 것은 제 마을에 보일 때만 모아서 나섬', J([a, b, y, z])); }
console.log('\n미끼');
const b1 = LB.swap(LSRC, '  if (T.got) return { T };\n', '\n'), b2 = LB.swap(LSRC, 'for (const q of Object.values(T.pay || {})) add({ [q[0]]: q[1] });', ''), b3 = LB.swap(LSRC, 'v1 = onbLoadMul((C.kg + miss * kg1) / C.cap)', 'v1 = v0');
const x1 = m1(b1.src), x2 = paid(b2.src), x3 = m3(b3.src);
ok(b1.n === 1 && !G1(x1) && x1[0] === GET, '미끼 ㉠ 다 모은 뒤 문을 안 닫음 → ① 빨강 — 바꾼 자리 1곳', J(x1));
ok(b2.n === 1 && x2 !== '[true,3]' && x2.startsWith('[true,'), '미끼 ㉡ 받은 삯을 안 셈 → ④ 빨강 — 바꾼 자리 1곳', x2);
ok(b3.n === 1 && x3 !== '01100' && x3[1] === '1', '미끼 ㉢ 무거워 느려지는 몫을 안 셈 → ③ 빨강 — 바꾼 자리 1곳', x3);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
