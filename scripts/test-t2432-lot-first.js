#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2432-lot-first.js — 빈터 둘레에서 모으는 편이 빠르면 터 재료를 지고 먼 길을 걷게 하지 않는다 (T2432) ===
// ★왜 [지시 T2432 · 보고/T2427 2절] 문이 이웃 마을에서 열린 여름 임업1 손님에게 칸이 그 자리에서 나무 · 돌 68 kg 을 모으게 해, 빈터까지 596걸음을 0.4배로 13분 지고 걸었다.
// 클라(vm · 제품 글자 · 무게와 곡선은 서버 표):
//   ① 화면의 무게 곡선 = 서버 `carry.js`(한도의 0 ~ 5배)
//   ② 빈터 둘레 기억 — 마을 땅 · 물가 · 벽 너머를 빼고 가장 가까운 것 · 떠난 뒤에도 남음 · 다시 가 보니 베였으면 다음 것
//   ③ 고름 — 멀면 빈터로(글 · 목표 = 빈터) · 가까우면 종전 칸 · 빈터를 아예 안 봤거나 도구를 만드는 걸음이면 종전 칸 · 바위만 못 봤으면 둘레 어딘가에 있는 것으로 셈(T2505)
//   ④ 셈 — 거리 · 짐 · 이미 가진 것을 바꿔 가며, 하네스가 따로 센 "걷는 초가 짧은 쪽"과 같음 · 먼 데서는 거리를 늘려도 한 번만 바뀜
//   ⑤ 이미 진 몫은 버리라 하지 않고 모자란 몫만 말함 · 다 가졌으면 종전 글 · 내려놓은 터 재료가 있으면 줍기가 먼저(T2421)
//   ⑥ 걷기 — 칸대로만 하는 손님이 길가에 나무가 서 있어도 말이 뒤집히지 않고 빈터 둘레에서 모아 빈터에 섬 · 지고 걸은 초가 종전보다 짧음
// 미끼: ㉠ 늘 종전 칸 → ③ · ㉡ 짐을 안 셈 → ④ · ㉢ 떠나면 잊음 → ② · ㉣ 가진 것을 안 뺌 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const Carry = require(path.join(ROOT, 'server/carry.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOf, DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord;
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
  verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const RC = { crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } }, KO = { stone: '돌', wood: '나무', rock: '바위', tree: '나무', twig: '잔가지', fiber: '풀', pebble: '자갈', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이' };
const W = { wood: KG('wood'), stone: KG('stone') }, COST = { wood: 12, stone: 8 }, CAP = 25, OX = 3200, OY = 6400, LOT = { x: 40000, y: 40000, r: 320 }, S32 = 32;
//   서버 정본에서 잰 배수(가지고 있는 kg → 걸음 배수) — 하네스 쪽 셈은 이것만 쓴다
const mulOf = (kg) => { const C = Carry.MOVE_CURVE, r = kg / CAP; if (r <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (r <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (r - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[C.length - 1][1]; };

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: { __resViewR: 640 }, primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} },
    CL_BUILDING_SIZE: S32, __wall: () => false, __wet: () => false, myAbsPredicted: { x: 0, y: 0 }, sendPrimary() {} };
  X.isTerrainBlockedAtAbs = (x, y) => X.__wall(x, y); X.isWaterAtAbs = (x, y) => X.__wet(x, y);
  const c = { meta: { worldOffsetX: OX, worldOffsetY: OY }, resources: new Map(), claims: new Map(), buildings: new Map(), simVillages: [], groundItems: new Map() }; X.conns = new Map([['z', c]]);
  vm.createContext(X); vm.runInContext(VVJ, X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const run = (code) => vm.runInContext(code, X), TOOLS = [{ id: 'a', type: 'crude_axe', d: 9 }, { id: 'p', type: 'crude_pick', d: 9 }];
  let id = 0;
  const put = (type, x, y) => { const q = { id: 'r' + (++id), type, x: x - OX, y: y - OY, hp: 10 }; c.resources.set(q.id, q); return q; };
  //   I — 칸 입력(자리 · 가방 · 딴 짐 kg). 곁의 자연물은 진짜 `onbNearRes` 로(화면에 온 것 가운데)
  const input = (me, bag, rest, o) => { X.myAbsPredicted = me; const kg = rest + (bag.wood || 0) * W.wood + (bag.stone || 0) * W.stone;
    X.__o = Object.assign({ me, off: { x: OX, y: OY }, words: DW, wordsCell: S32, wordsNear: 2, itemKo: (k) => KO[k] || k, weights: W, bag, inv: { wood: bag.wood | 0, stone: bag.stone | 0 }, carry: { kg, cap: CAP, mv: mulOf(kg) }, foodFx: {}, toolCfg: TC, recipes: RC, anchor: () => null, tools: TOOLS, held: 'a',
      state: { vid: 1, lotOk: true, lot: { x: LOT.x - OX, y: LOT.y - OY, r: LOT.r } }, join: { member: { vid: 1 } }, firstJoin: { cost: COST }, reach: () => null }, o);
    return run(`(() => { const I = __o, c = conns.get('z'); I.nearRes = I.nearRes || ((t, q) => onbNearRes(c, t, q)); I.lotSeen = I.lotSeen || (() => onbLotSeen); return I; })()`); };
  const plan = (I) => { X.__I = I; const p = run('onbNextPlan(__I)'); return p && { p, go: !!p.lotFirst, item: p.item, cItem: p.cItem || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: p.target || null }; };
  const note = (I) => { X.__I = I; run("if (typeof onbLotSeenNote === 'function') { if (onbLotSeen) onbLotSeen.t = 0; onbCellMemo = null; onbLotSeenNote(conns.get('z'), __I); }"); return run("typeof onbLotSeen === 'undefined' || !onbLotSeen ? null : onbLotSeen.at"); };
  const fresh = () => run("onbCellMemo = null;");
  return { X, c, run, put, input, plan, note, fresh };
}
const P = (dx, dy) => ({ x: LOT.x + dx * S32, y: LOT.y + dy * S32 }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
//   빈터 둘레 나무 16 · 바위 45걸음을 본 손님
const seeded = (src, rock) => { const C = client(src); C.put('tree', P(16, 0).x, P(16, 0).y); if (rock !== false) C.put('rock', P(0, 45).x, P(0, 45).y); C.note(C.input(P(0, 20), {}, 0)); C.c.resources.clear(); return C; };

function choose(src) {   // ③
  const C = seeded(src), far = P(0, -500), at = (o, me, bag, rest) => { C.fresh(); return C.plan(C.input(me || far, bag || {}, rest == null ? 10 : rest, o)); }, near = (me) => { C.c.resources.clear(); C.put('tree', me.x + 320, me.y); C.put('rock', me.x + 640, me.y); };
  near(far); const go = at(), eq = at({ held: null }), make = at({ tools: [] }), none = at({ reach: (k) => (k === 'lot' ? { ok: false } : null) }), way = at({ reach: (k) => (k === 'lot' ? { ok: true, dir: '남쪽', n: 30, steps: 596, x: far.x - OX, y: far.y - OY } : null) });
  const home = P(0, -35); near(home); const h = at(null, home);
  const D = seeded(src, false); D.put('tree', far.x + 320, far.y); D.put('rock', far.x + 640, far.y); const noRock = D.plan(D.input(far, {}, 10)), E = client(src); E.put('tree', far.x + 320, far.y); const noSeen = E.plan(E.input(far, {}, 10));
  return { go, eq, make, none, way, h, noRock, noSeen };
}
//   ④ 하네스가 따로 센 초 — 여기서 j 가지를 모으고(칸이 말하는 차례) 나머지는 빈터 둘레에서
function best(me, bag, rest, H, F) {
  const lack = ['wood', 'stone'].filter((k) => (bag[k] || 0) < COST[k]), kg0 = rest + (bag.wood || 0) * W.wood + (bag.stone || 0) * W.stone, w = (k) => (COST[k] - (bag[k] || 0)) * W[k], T = [];
  for (let j = 0; j <= lack.length; j++) { let t = 0, kg = kg0, p = me; const go = (q) => { t += dist(p, q) / mulOf(kg); p = q; };
    for (const k of lack.slice(0, j)) { go(H[k]); kg += w(k); } if (!j) go(LOT); for (const k of lack.slice(j).sort((a, b) => dist(F[a], LOT) - dist(F[b], LOT))) { go(F[k]); kg += w(k); } go(LOT); T.push(t); }
  return { go: T[0] < Math.min(...T.slice(1)), gap: Math.abs(T[0] - Math.min(...T.slice(1))) };
}
function sweep(src) {
  const C = seeded(src), F = { wood: P(16, 0), stone: P(0, 45) }, bad = []; let n = 0, goN = 0, flips = 0;
  for (const rest of [0, 15, 30, 60, 90]) for (const bag of [{}, { wood: 4 }, { wood: 12 }, { stone: 8 }, { wood: 6, stone: 5 }]) for (const ht of [2, 25]) { let last = null, turn = 0;
    for (const d of [20, 30, 45, 70, 110, 180, 300, 500, 900]) {
      const me = P(0, -d), H = { wood: { x: me.x + ht * S32, y: me.y }, stone: { x: me.x - 1.5 * ht * S32, y: me.y } }, b = best(me, bag, rest, H, F); C.fresh(); C.c.resources.clear(); C.put('tree', H.wood.x, H.wood.y); C.put('rock', H.stone.x, H.stone.y);
      const g = C.plan(C.input(me, Object.assign({}, bag), rest)); n++; if (g.go) goN++; if (d >= 70) { if (last != null && last !== g.go) turn++; last = g.go; } if (g.go !== b.go && b.gap > 0.01) bad.push([rest, bag, ht, d, g.go]); }
    if (turn > 1) flips++; }
  return { n, goN, bad, flips };
}
//   ⑥ 칸대로만 하는 손님 — 길가 6걸음마다 나무(길에서 3걸음 옆) · 바위는 떠난 자리 곁과 빈터 둘레에만. 처음 자리는 그 앞에 빈터 둘레를 본 적이 있다
function walk(src) {
  const C = seeded(src), bag = { wood: 0, stone: 0 }; let me = P(0, -500), t = 0, heavy = 0, turns = 0, last = null, i = 0, done = false;
  C.fresh(); C.put('tree', P(16, 0).x, P(16, 0).y); C.put('rock', P(0, 45).x, P(0, 45).y); C.put('rock', P(12, -500).x, P(12, -500).y); for (let y = -500; y < -60; y += 6) C.put('tree', P(3, y).x, P(3, y).y);
  for (; i < 400 && !done; i++) {
    const I = C.input(me, Object.assign({}, bag), 10, { held: bag.wood >= 12 ? 'p' : 'a' }); C.note(I); const q = C.plan(I); if (!q) break;
    const kind = q.go ? 'go' : q.cItem ? 'get' : 'lot'; if (last != null && kind !== last) turns++; last = kind;
    if (kind === 'lot' && dist(me, LOT) <= 10) { done = true; break; }
    const to = q.at; if (!to) break; const d = dist(me, to), s = Math.min(d, kind === 'get' ? d : 5), v = mulOf(I.carry.kg); t += s / v / 2; if (v < 0.6) heavy += s / v / 2; me = d > 0 ? { x: me.x + (to.x - me.x) * s / d, y: me.y + (to.y - me.y) * s / d } : me;
    if (kind === 'get' && s === d) bag[q.cItem] = COST[q.cItem];
  }
  return { done, turns, t: Math.round(t), heavy: Math.round(heavy), i };
}
function seen(src) {   // ②
  const C = client(src), me = P(0, 20), of = (a) => (a && a.tree && a.tree.id) || null; C.put('tree', P(4, 0).x, P(4, 0).y); C.put('tree', P(-8, 0).x, P(-8, 0).y);
  const t1 = C.put('tree', P(12, 0).x, P(12, 0).y), t2 = C.put('tree', P(0, 14).x, P(0, 14).y); C.put('rock', P(0, -30).x, P(0, -30).y);
  C.X.__wet = (x, y) => Math.hypot(x - P(5, 0).x, y - P(5, 0).y) < 20; C.X.__wall = (x) => x < P(-5, 0).x && x > P(-7, 0).x;
  const a = C.note(C.input(me, {}, 0)), id = of(a), rk = !!(a && a.rock); C.c.resources.clear(); const kept = of(C.note(C.input(P(0, -400), {}, 0))); C.c.resources.set(t2.id, t2);
  return { id, rk, kept, next: of(C.note(C.input(P(4, 8), {}, 0))), t1: t1.id, t2: t2.id };
}
function carried(src) {   // ⑤
  const C = seeded(src), far = P(0, -500); C.put('tree', far.x + 320, far.y); C.put('rock', far.x + 640, far.y);
  const at = (bag) => { C.fresh(); return C.plan(C.input(far, bag, 10)); }, part = at({ wood: 5 }), one = at({ wood: 12, stone: 2 }), full = at({ wood: 12, stone: 8 }); C.fresh();
  const I = C.input(far, {}, 10), drop = C.plan(I); C.run('onbLotPileNote({ back: true, item: "wood", n: 12 }, { x: myAbsPredicted.x + 3200, y: myAbsPredicted.y })'); const pile = C.plan(I); return { part, one, full, drop, pile };
}

{ const C = client(LSRC); let bad = 0; if (C.run("typeof onbLoadMul === 'function'")) for (let r = 0; r <= 5; r += 0.05) { const a = C.run(`onbLoadMul(${r})`), b = Math.max(0.4, mulOf(r * CAP)); if (Math.abs(a - b) > 1e-9) bad++; } else bad = -1;
  ok(bad === 0 && Carry.CFG && Carry.CFG.MOVE_FLOOR <= Carry.MOVE_CURVE[Carry.MOVE_CURVE.length - 1][1], '① 화면의 무게 곡선 = 서버 곡선', `다른 자리 ${bad}`); }
{ const q = seen(LSRC); ok(q.id === q.t1 && q.rk && q.kept === q.t1 && q.next === q.t2, '② 물가 · 벽 너머를 빼고 가장 가까운 것 · 떠나도 남음 · 베였으면 다음 것', J(q)); }
const A = choose(LSRC);
ok(A.go.go && A.go.at && A.go.at.x === LOT.x && /빈터는 .*500걸음/.test(A.go.t) && /나무 12개와 돌 8개는 빈터 둘레에서 모으십시오/.test(A.go.t), '③ 먼 이웃 마을 — 먼저 빈터로', A.go.t);
ok(A.way.go && /모두 596걸음쯤입니다 — 남쪽으로 30걸음/.test(A.way.t) && !A.way.at, '③ 돌아가는 길은 서버 답 그대로(T2424)', A.way.t);
ok(A.none.go && /길을 찾지 못했습니다/.test(A.none.t) && /빈터 둘레에서 모으십시오/.test(A.none.t), '③ 서버가 길을 못 찾아도(멀면 자주 그렇다) 여기서 모으라고 뒤집지 않음', A.none.t);
ok(A.eq.go, '③ 도구가 가방에 있으면 손에 드는 것은 빈터 둘레에서');
ok(!A.h.go && A.h.cItem === 'wood' && !A.make.go && A.noRock.go && !A.noSeen.go, '③ 가까운 제 마을 · 도구 만드는 걸음 · 본 적 없음 = 종전 칸 · 바위만 못 봤으면 그래도 빈터로(T2505)', J([A.h.item, A.make.item, A.noRock.item, A.noSeen.item]));
const B = sweep(LSRC); ok(B.bad.length === 0 && B.goN > 40 && B.goN < B.n - 40, `④ ${B.n}자리 — 걷는 초가 짧은 쪽과 같음(먼저 빈터로 ${B.goN})`, J(B.bad.slice(0, 4))); ok(B.flips === 0, '④ 70걸음부터는 거리를 늘려도 답이 한 번만 바뀜');
const D = carried(LSRC);
ok(D.part.go && /나무 7개와 돌 8개는/.test(D.part.t) && D.one.go && /모자란 돌 6개는/.test(D.one.t) && !D.full.go && /빈터는/.test(D.full.t) && [D.part, D.one].every((q) => !q.p.dropLot), '⑤ 이미 진 몫은 두고 모자란 몫만 · 다 가졌으면 종전 글', D.part.t);
ok(D.drop.go && D.pile.item === '내려놓은 터 재료 줍기', '⑤ 내려놓은 터 재료가 있으면 줍기가 먼저');
const old = LB.swap(LSRC, '  if (!go || (I.lotKeep && I.lotKeep().by)) return p;\n  const full', '  return p;\n  const full'), w1 = walk(LSRC), w0 = walk(old.src);
ok(w1.done && w1.turns <= 4 && w1.t < w0.t && w1.heavy < w0.heavy / 2, '⑥ 칸대로만 걸어 빈터에 섬 · 말이 안 뒤집힘 · 지고 걸은 초가 종전의 절반 밑', J([w1, w0]));

console.log('\n미끼');
const s2 = LB.swap(LSRC, 'const v = (kg) => onbLoadMul(kg / C.cap);', 'const v = () => 1;'), s3 = LB.swap(LSRC, 'Math.hypot(o.x - me.x, o.y - me.y) < vr', 'true'), s4 = LB.swap(LSRC, "const n = (cost[k] | 0) - Math.floor((I.bag || {})[k] || 0), res = (via[k] || {}).res;", "const n = cost[k] | 0, res = (via[k] || {}).res;");
const q1 = choose(old.src), q2 = sweep(s2.src), q3 = seen(s3.src), q4 = carried(s4.src);
ok(old.n === 1 && !q1.go.go, '미끼 ㉠ 늘 종전 칸 → ③ 빨강 — 바꾼 자리 1곳', q1.go.item);
ok(s2.n === 1 && q2.bad.length > 0, '미끼 ㉡ 짐을 안 셈 → ④ 빨강 — 바꾼 자리 1곳', q2.bad.length);
ok(s3.n === 1 && q3.id === q3.t1 && !q3.kept, '미끼 ㉢ 떠나면 잊음 → ② 빨강 — 바꾼 자리 1곳', J(q3));
ok(s4.n === 1 && !/나무 7개와 돌 8개는/.test(q4.part.t), '미끼 ㉣ 가진 것을 안 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', q4.part.t);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
