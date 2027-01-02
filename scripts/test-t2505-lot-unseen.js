#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2505-lot-unseen.js — 빈터 둘레에서 본 적 없는 터 재료를 "없다"로 세어 먼 데서 지고 오게 하지 않는다 (T2505) ===
// ★왜 [지시 T2505 · 보고/T2502 5절 ④] 겨울 임업2 손님이 이웃 마을에서 부탁을 낸 뒤, 빈터 둘레 나무를 본 적이 없다는 까닭으로 그 자리에서 나무 열둘을 모아 778 ~ 994걸음을 반 빠르기로 걸었다.
// 클라(vm · 제품 글자 · 무게와 곡선은 서버 표):
//   ① 나무 · 바위 · 둘 다를 못 봤어도 멀면 먼저 빈터로 — 말은 "대개 빠릅니다" · 다 본 손님에게는 종전 말
//   ② 셈 — 못 본 것은 빈터에서 몇 걸음 밖(화면 상수)에 있는 것으로 쳐 하네스가 따로 센 "걷는 초가 짧은 쪽"과 같음
//   ③ 빈터 둘레가 화면에 다 와 있는데도 못 봤으면 종전 칸 · 둘레에서 걷는 길로 멀어져도 그대로(곧게 안 닿는 바위)
//   ④ 걷기 — 칸대로만 하는 손님이 빈터에 섬 · 지고 걸은 초가 종전의 절반 밑 · 말이 안 뒤집힘
//   ⑤ 돌아가는 바위 길이 걷는 사이 길어져도 "먼저 빈터로"와 번갈지 않음 · 하나 모았거나 아주 멀어지면 다시 셈
// 미끼: ㉠ 못 본 것 = 종전 칸 → ① · ㉡ 못 본 것을 빈터 한복판에 있다고 셈 → ② · ㉢ 둘레에 와서도 계속 모른다고 셈 → ③ · ㉣ 길어진 길을 안 적음 → ⑤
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
    return run(`(() => { const I = __o, c = conns.get('z'); I.nearRes = I.nearRes || ((t, q) => onbNearRes(c, t, q)); I.lotSeen = I.lotSeen || (() => onbLotSeen); I.lotKeep = () => (onbLotKeep || (onbLotKeep = {})); return I; })()`); };
  const plan = (I) => { X.__I = I; const p = run('onbNextPlan(__I)'); return p && { p, go: !!p.lotFirst, item: p.item, cItem: p.cItem || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: p.target || null }; };
  const note = (I) => { X.__I = I; run("if (typeof onbLotSeenNote === 'function') { if (onbLotSeen) onbLotSeen.t = 0; onbCellMemo = null; onbLotSeenNote(conns.get('z'), __I); }"); return run("typeof onbLotSeen === 'undefined' || !onbLotSeen ? null : onbLotSeen.at"); };
  const fresh = () => run("onbCellMemo = null;");
  return { X, c, run, put, input, plan, note, fresh };
}
const P = (dx, dy) => ({ x: LOT.x + dx * S32, y: LOT.y + dy * S32 }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
//   빈터 둘레를 본 손님 — seen = 본 것 { tree, rock: 빈터에서 [dx, dy] }
const seeded = (src, seen) => { const C = client(src); for (const k of Object.keys(seen)) C.put(k, P(...seen[k]).x, P(...seen[k]).y); C.note(C.input(P(0, 20), {}, 0)); C.c.resources.clear(); return C; };
const ALL = { tree: [16, 0], rock: [0, 45] }, NOTREE = { rock: [0, 45] }, NOROCK = { tree: [16, 0] }, NONE = {};
const UNSEEN = +(/const ONB_LOT_UNSEEN = (\d+)/.exec(LSRC) || [])[1] || 0, SEE = +(/const ONB_TOUR_SEE = (\d+)/.exec(LSRC) || [])[1] / S32;
const by = (C, me) => { C.c.resources.clear(); C.put('tree', me.x + 320, me.y); C.put('rock', me.x + 640, me.y); };

function choose(src) {   // ①
  const far = P(0, -500), o = {}; for (const [n, seen] of Object.entries({ ALL, NOTREE, NOROCK, NONE })) { const C = seeded(src, seen); by(C, far); C.fresh(); o[n] = C.plan(C.input(far, {}, 10)); } return o;
}
//   ② 하네스가 따로 센 초 — 못 본 것은 빈터에서 UNSEEN 걸음 밖 어느 쪽(쪽을 모르니 건너가는 걸음은 빈터까지로, 빈터에서 오가는 걸음은 그만큼으로)
function best(me, bag, rest, H, F) {
  const lack = ['wood', 'stone'].filter((k) => (bag[k] || 0) < COST[k]), kg0 = rest + (bag.wood || 0) * W.wood + (bag.stone || 0) * W.stone, w = (k) => (COST[k] - (bag[k] || 0)) * W[k], T = [], Z = { x: LOT.x, y: LOT.y, ring: 0 };
  const G = (k) => F[k] || { x: LOT.x, y: LOT.y, ring: UNSEEN }, off = (k) => (F[k] ? dist(F[k], LOT) : UNSEEN), len = (a, b) => (a.ring != null && b.ring != null ? Math.max(a.ring, b.ring) : dist(a, b));
  for (let j = 0; j <= lack.length; j++) { let t = 0, kg = kg0, p = me; const go = (q) => { t += len(p, q) / mulOf(kg); p = q; };
    for (const k of lack.slice(0, j)) { go(H[k]); kg += w(k); } if (!j) go(Z); for (const k of lack.slice(j).sort((a, b) => off(a) - off(b))) { go(G(k)); kg += w(k); } go(Z); T.push(t); }
  return { go: T[0] < Math.min(...T.slice(1)), gap: Math.abs(T[0] - Math.min(...T.slice(1))) };
}
function sweep(src) {
  const bad = []; let n = 0, goN = 0;
  for (const seen of [NOTREE, NOROCK, NONE]) { const C = seeded(src, seen), F = { wood: seen.tree && P(...seen.tree), stone: seen.rock && P(...seen.rock) };
    for (const rest of [0, 20, 60]) for (const bag of [{}, { wood: 4 }, { wood: 12 }, { wood: 6, stone: 5 }]) for (const ht of [2, 25]) for (const d of [70, 110, 180, 300, 500, 900]) {
      const me = P(0, -d), H = { wood: { x: me.x + ht * S32, y: me.y }, stone: { x: me.x - 1.5 * ht * S32, y: me.y } }, b = best(me, bag, rest, H, F); C.fresh(); C.run('onbLotKeep = null; onbTour = null'); C.c.resources.clear(); C.put('tree', H.wood.x, H.wood.y); C.put('rock', H.stone.x, H.stone.y);
      const g = C.plan(C.input(me, Object.assign({}, bag), rest)); n++; if (g.go) goN++; if (g.go !== b.go && b.gap > 0.01) bad.push([Object.keys(seen), rest, bag, ht, d, g.go]); } }
  return { n, goN, bad };
}
function round(src) {   // ③ 둘레에 섬(나무를 못 봄 · 바위는 봄) · 나무가 곧게 안 닿아 길 답으로 도는 손님
  const C = seeded(src, NOTREE), at = (d, rest) => { const me = P(0, -d); C.fresh(); C.c.resources.clear(); C.put('tree', P(-4, -d - 60).x, P(-4, -d - 60).y); return C.plan(C.input(me, {}, rest == null ? 30 : rest)); };
  const far = at(SEE + 100), near = at(SEE - 4), D = seeded(src, NOTREE), R = { reach: (k) => (k === 'tree' ? { ok: true, dir: '북쪽', n: 10, steps: 90 } : null), nearRes: () => null }, go = (d) => { D.fresh(); return D.plan(D.input(P(0, -d), {}, 30, R)); };
  const bent = [SEE - 4, SEE + 6, SEE + 20, SEE + 40].map((d) => go(d).go); return { far: far.go, near: near.go, bent, gone: go(SEE * 5).go };
}
//   ④ 칸대로만 하는 손님 — 떠난 자리 곁과 길가에 나무 · 빈터 둘레 나무는 본 적이 없고 가면 있다
function walk(src) {
  const C = seeded(src, NOTREE), bag = { wood: 0, stone: 0 }; let me = P(0, -700), t = 0, heavy = 0, turns = 0, last = null, i = 0, done = false, held = 'a'; C.fresh();
  const L = [['tree', 30, 40], ['rock', 0, 45], ['rock', 12, -700]]; for (let y = -700; y < -300; y += 6) L.push(['tree', 3, y]);
  for (; i < 500 && !done; i++) {
    C.c.resources.clear(); for (const [k, x, y] of L) if (dist(P(x, y), me) < SEE) C.put(k, P(x, y).x, P(x, y).y);   // 화면에 온 것만
    const I = C.input(me, Object.assign({}, bag), 10, { held }); C.note(I); const q = C.plan(I); if (!q) break; const eq = /돌(도끼|괭이) 손에 들기/.exec(q.item); if (eq) { held = eq[1] === '괭이' ? 'p' : 'a'; continue; }
    const kind = q.go ? 'go' : q.cItem ? 'get' : 'lot'; if (last != null && kind !== last) turns++; last = kind; if (kind === 'lot' && dist(me, LOT) <= 10) { done = true; break; }
    const to = q.at; if (!to) break; const d = dist(me, to), s = Math.min(d, kind === 'get' ? d : 5), v = mulOf(I.carry.kg); t += s / v / 2; if (v < 0.6) heavy += s / v / 2; me = d > 0 ? { x: me.x + (to.x - me.x) * s / d, y: me.y + (to.y - me.y) * s / d } : me;
    if (kind === 'get' && s === d) bag[q.cItem] = COST[q.cItem];
  }
  return { done, turns, t: Math.round(t), heavy: Math.round(heavy), i };
}
//   ⑤ 빈터 58걸음에서 고른 바위(물 너머) — 걷는 길 답이 86 → 102걸음으로 길어져 버려진 뒤의 말
function longer(src) {
  const C = seeded(src, ALL), me = P(0, -(SEE + 20)), rock = P(40, -100), bag = { wood: 12 }; C.fresh(); const r = C.put('rock', rock.x, rock.y); C.X.__wall = (x) => x > P(20, 0).x && x < P(22, 0).x;
  const say = (at, b, far) => { C.fresh(); return C.plan(C.input(at, b, 10, { reach: (k) => (k === 'pile' ? { ok: true, item: `${Math.floor(r.x / 32)}_${Math.floor(r.y / 32)}`, dir: '동쪽', n: 10, steps: far, x: at.x - OX, y: at.y - OY } : null) })); };
  C.X.__r = { id: r.id, x: rock.x, y: rock.y, type: 'rock', d: dist(me, rock) * 32 };
  C.run(`onbLotKeep = null; onbTour = { key: [${LOT.x}, ${LOT.y}, 0, 8].join(), k: 'stone', at: __r, near: 1, last: 'stone', bent: true, t: Date.now(), d: 86 * 32, left: 1 }`);
  const a = say(me, bag, 102), keep = !!C.run('!!(onbLotKeep && onbLotKeep.by)'), b = say(P(0, -(SEE + 30)), bag, 110); C.run('onbTour = null'); const c = say(P(0, -900), bag, 999); return { a: a.go, keep, b: b.go, far: c.go };
}

const A = choose(LSRC), LAST = /여기서 모아 지고 가는 것보다 대개 빠릅니다/;
ok(['NOTREE', 'NOROCK', 'NONE'].every((k) => A[k].go && LAST.test(A[k].t) && A[k].at && A[k].at.x === LOT.x), '① 나무 · 바위 · 둘 다 못 봤어도 먼저 빈터로(대개 빠릅니다)', A.NOTREE.t);
ok(A.ALL.go && /것보다 빠릅니다/.test(A.ALL.t), '① 다 본 손님에게는 종전 말');
const B = sweep(LSRC); ok(UNSEEN > 0 && B.bad.length === 0 && B.goN > 40 && B.goN < B.n - 40, `② ${B.n}자리 — 못 본 것을 ${UNSEEN}걸음 밖으로 쳐 걷는 초가 짧은 쪽과 같음(먼저 빈터로 ${B.goN})`, J(B.bad.slice(0, 4)));
const R = round(LSRC); ok(R.far && !R.near, '③ 둘레에 와서도 못 봤으면 보이는 것으로', J([R.far, R.near])); ok(R.bent.every((q) => !q) && R.gone, '③ 걷는 길로 둘레를 벗어나도 안 뒤집힘 · 아주 멀어지면 다시 빈터로', J([R.bent, R.gone]));
const o1 = LB.swap(LSRC, 'far: s && s.d <= ONB_LOT_UNSEEN * cell ? s : { d: ONB_LOT_UNSEEN * cell, any: true }', 'far: s'), old = LB.swap(o1.src, '    if (!res) return null;\n    if (!s &&', '    if (!q.far) return null;\n    if (!s &&'), w1 = walk(LSRC), w0 = walk(old.src);
ok(w1.done && w1.turns <= 4 && w1.t < w0.t && w1.heavy < w0.heavy / 2, '④ 칸대로만 걸어 빈터에 섬 · 말이 안 뒤집힘 · 지고 걸은 초가 종전의 절반 밑', J([w1, w0]));
const E = longer(LSRC); ok(!E.a && E.keep && !E.b && E.far, '⑤ 바위로 도는 길이 길어져도 빈터로 되돌리지 않음 · 아주 멀어지면 다시 셈', J(E));

console.log('\n미끼');
const s2 = LB.swap(LSRC, '{ d: ONB_LOT_UNSEEN * cell, any: true }', '{ d: 0, any: true }'), s3 = LB.swap(LSRC, 'if (!s && line * cell <= ONB_TOUR_SEE) all = true;', ''), s4 = LB.swap(LSRC, 'if (go && far > T.d + lot.r && Math.hypot(me.x - lot.x, me.y - lot.y) <= ONB_TOUR_SEE * ONB_LOT_BY) I.lotKeep().by = true;', '');
const q1 = choose(old.src), q2 = sweep(s2.src), q3 = round(s3.src), q4 = longer(s4.src);
ok(o1.n === 1 && old.n === 1 && !q1.NOTREE.go && q1.ALL.go, '미끼 ㉠ 못 본 것 = 종전 칸 → ① 빨강 — 바꾼 자리 2곳', q1.NOTREE.item);
ok(s2.n === 1 && q2.bad.length > 0, '미끼 ㉡ 빈터 한복판에 있다고 셈 → ② 빨강 — 바꾼 자리 1곳', q2.bad.length);
ok(s3.n === 1 && (q3.near || q3.bent.some((q) => q)), '미끼 ㉢ 둘레에 와서도 모른다고 셈 → ③ 빨강 — 바꾼 자리 1곳', J(q3));
ok(s4.n === 1 && (q4.a || q4.b), '미끼 ㉣ 길어진 길을 안 적음 → ⑤ 빨강 — 바꾼 자리 1곳', J(q4));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
