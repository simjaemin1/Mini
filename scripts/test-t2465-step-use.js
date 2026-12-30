#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2465-step-use.js — 재료를 모으거나 쓰라는 칸마다, 내려놓은 뒤에도 그 걸음을 할 수 있다 (T2465) ===
// ★왜 [지시 T2465] 집터를 세 칸 넓힐 나무 아홉이 드는데 「무거운 짐 내려놓기」가 여덟만 남기게 해, 가을 광산4 손님이 하나를 구하러 백 걸음을 일곱 번 오갔다. 넓히는 칸이 쓸 몫(`use`)을 안 실었다.
// 클라(vm · 제품 글자 · 칸은 진짜 셈 함수가 낸 것 · kg · 단계 · 걸음 곡선은 서버 표):
//   ① 표 — 재료 칸마다: 내려놓기 단추를 누른 뒤 가방에 남은 것 + 집터 바닥에 둔 것 ≥ 그 걸음에 쓸 수(가진 것까지) · 집터 밖에서는 가방만
//   ② 넓히는 손님 — 칸대로만 하면(캐기 · 내려놓기 · 줍기 · 칸 잡기) 세 칸이 잡힘 · 둔 것을 다시 캐지 않음
//   ③ 집터에 둔 몫 — 모자란 것만 구하러 보내고, 다 있으면 거기서 주우라 함(단추 하나로 다 줍기)
//   ④ 구하러 나선 길에서 남는 것만 덜러 집터까지 되돌리지 않음 · 집터가 바로 곁이면 종전대로 덞 · 쓸 것이 다 모였으면 종전
//   ⑤ 다 지면 걸음 곡선의 바닥까지 느려지는 양 — 칸을 나눠 잡으라 함 · 부탁은 모은 만큼 먼저 내라 함
//   ⑥ 집터까지 걷는 길이 없으면(강 건너) 곧은 쪽으로 덜러 보내지 않고 가린 칸을 둠 — 이웃에서 돌아오는 길(집터를 따로 안 물음) · 다른 칸은 한 번 듣고 열두 걸음 안에서는 안 되물음 · 길이 있거나 모르면 종전
// 미끼: ㉠ 넓히는 칸이 쓸 몫을 안 실음 → ① · ㉡ 바닥에 둔 것을 안 셈 → ③ · ㉢ 늘 덜러 되돌림 → ④ · ㉣ 돌덩이를 부탁 몫으로 안 봄 → ① · ㉤ 나눠 잡기를 안 말함 → ⑤ · ㉥ 길이 없어도 집터로 보냄 → ⑥
// `--table [70-lobby.js 길]` = ① 의 표만(보고용)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault, HS = require(path.join(ROOT, 'server/hut-stages.js')), MC = require(path.join(ROOT, 'server/carry.js')).MOVE_CURVE, DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord, ZSRC = rd('server/zone.js');
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const CELL = vm.runInNewContext('(' + /const CLAIM_COST = \{\s*personal: (\{[^}]*\})/.exec(ZSRC)[1] + ')'), LOT = { wood: CELL.wood * 4, stone: CELL.stone * 4 };   // 빈터 값 = 한 칸 값의 네 배(서버 `T1392_MULT`)
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const RCP = { axe: { cost: { wood: 5, stone: 2 } }, pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
const KO = { stone: '돌', wood: '나무', rock: '바위', tree: '나무', twig: '잔가지', fiber: '풀', pebble: '자갈', axe: '도끼', pickaxe: '곡괭이', pillar: '기둥', rafter: '서까래', thatch: '이엉', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이', ore_copper: '구리 광석', copper: '구리', ore_chunk: '돌덩이' };
const FL = { side: 3, cost: LOT, stages: { small: HS.SMALL_STAGES, big: HS.HUT_STAGES }, recipes: Object.fromEntries(Object.entries(HS.HUT_RECIPES).map(([k, r]) => [k, { from: r.from, to: r.to, tool: r.requiresTool || null }])) };
const W = {}; for (const k of Object.keys(KO)) W[k] = KG(k);
const CAP = 25, S = 32, SITE = { x: 40000, y: 40000 }, RESTS = [2, 8, 14, 20, 26], P = (a, b) => ({ x: SITE.x + a * S, y: SITE.y + b * S }), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S;
const trip = (bag, rest) => { const per = CELL.wood * W.wood + CELL.stone * W.stone, held = Math.min(Math.floor((bag.wood || 0) / CELL.wood), Math.floor((bag.stone || 0) / CELL.stone)), other = rest + Object.keys(bag).reduce((a, k) => a + (CELL[k] ? 0 : bag[k] * W[k]), 0); return Math.max(1, Math.min(3, Math.max(held, Math.floor((MC[MC.length - 1][0] * CAP - other) / per)))); };   // 넓힐 때 한 번에 지고 걸을 칸 몫
const mulOf = (kg) => { const r = kg / CAP; if (r <= 1) return 1; for (let i = 1; i < MC.length; i++) if (r <= MC[i][0]) return MC[i - 1][1] + (MC[i][1] - MC[i - 1][1]) * (r - MC[i - 1][0]) / (MC[i][0] - MC[i - 1][0]); return MC[MC.length - 1][1]; };
const CELLS = [[-1, -2], [0, -2], [1, -2]].map((q) => P(q[0], q[1]));

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map(), claims: new Map(), resources: new Map() }]]), primaryZoneId: 'z', myAbsPredicted: null, localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(X); vm.runInContext(VVJ, X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const call = (f, ...a) => { a.forEach((x, i) => { X[`__${i}`] = x; }); return vm.runInContext(`${f}(${a.map((_, i) => `__${i}`).join(',')})`, X); }, K = (k) => ({ k });
  //   G = { me, bag, rest, floor, lot: 집터 있음, fix: 넓힐 칸 수 | null, at: { tree · rock 자리 } }
  const I = (G, o) => { const kg = G.rest + Object.keys(G.bag).reduce((a, k) => a + G.bag[k] * W[k], 0), on = D(G.me, SITE) <= 1.4, fl = G.floor || {}, me = G.me; X.myAbsPredicted = me;
    return Object.assign({ me, off: { x: 0, y: 0 }, words: DW, wordsCell: S, wordsNear: 2, itemKo: (k) => KO[k] || k, weights: W, bag: Object.assign({}, G.bag), inv: G.bag, carry: { kg, cap: CAP, mv: mulOf(kg) }, foodFx: {}, toolCfg: TC, recipes: RCP, bldRecipes: { fire: { _buildType: 'campfire', wood: 3 } }, firstLot: FL, anchor: () => null, reach: () => null, tools: [{ id: 'a', type: 'crude_axe', d: 90 }, { id: 'p', type: 'crude_pick', d: 90 }, { id: 'k', type: 'pickaxe', d: 90 }], held: G.held || 'a',
      state: { vid: 1, lotOk: true, firstDone: true }, join: { member: { vid: 1 } }, firstJoin: { cost: LOT }, nearRes: (t) => { const q = G.at && G.at[t[0]]; return q ? { x: q.x, y: q.y, type: t[0], d: D(q, me) } : null; } },
    G.lot ? { myLot: { x: SITE.x, y: SITE.y, inside: on }, myLot9: { x: SITE.x, y: SITE.y, inside: on }, packLot: { x: SITE.x, y: SITE.y, on }, lotFloor: { half: 2.5 }, myLotFloor: { seen: D(me, SITE) <= 15, items: fl, piles: Object.keys(fl).map((k) => ({ id: k, k, n: fl[k], x: SITE.x, y: SITE.y })) } } : {},
    G.fix == null ? {} : { hutFix: { left: CELLS.slice(3 - G.fix).map((q) => ({ x: q.x, y: q.y, in: D(q, me) < 0.6 })), at: { x: SITE.x, y: SITE.y, in: on }, cost: CELL } }, o); };
  const shown = (i, p) => { const q = call('onbPayPack', i, p); return call('onbLotBtn', i, q); }, txt = (p) => [p.item].concat((p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q))).join(' ');
  return { X, call, I, K, shown, txt };
}
// 칸 표 — [이름, 칸을 내는 함수, 손님, 그 걸음에 쓸 수(하네스가 서버 표에서 따로 셈), 그 칸이 맞는지 볼 말]
const ST = HS.SMALL_STAGES, far = { me: P(-60, 0), lot: true, at: { tree: P(-63, 0), rock: P(-90, 0) } }, onLot = { me: P(0, 0), lot: true, at: { tree: P(-90, 0), rock: P(-90, 0) } }, out = { me: P(-60, 0), at: { tree: P(-63, 0), rock: P(-90, 0) } }, times = (o, n) => Object.fromEntries(Object.keys(o).map((k) => [k, o[k] * n]));
const next = (C, i) => C.call('onbNextPlan', i), own = { state: { vid: 1, own: { cost: LOT } }, firstJoin: null, join: null }, site = (n, near) => ({ mySite: { id: 's', small: true, stage: n, near: !!near, x: SITE.x, y: SITE.y } }), mat = (id, left) => ({ vvLack: [{ name: '창고', item: KO[id], left, ids: [id] }] });
const board = { boards: () => ({ rows: [{ item: 'ore_copper', remain: 30, give: ['ore_copper', 'copper'] }] }) }, AX = { tools: [{ id: 'x', type: 'axe', d: 9 }, { id: 'p', type: 'crude_pick', d: 9 }], held: 'x' };
const ROWS = [
  ['집터 넓힐 돌 모으기(집터 위)', next, Object.assign({}, onLot, { fix: 3, bag: { wood: 9, stone: 1 } }), null, times(CELL, 3), /더 잡으려면/],
  ['집터 넓힐 돌 모으기(바위 곁)', next, Object.assign({}, far, { fix: 3, bag: { wood: 13, stone: 1 } }), null, times(CELL, 3), /더 잡으려면|이 집터 그대로/],
  ['집터 넓힐 나무 모으기(집터 위)', next, Object.assign({}, onLot, { fix: 3, bag: { wood: 2, stone: 8 } }), null, times(CELL, 3), /더 잡으려면/],
  ['집터 넓히기(다 있음 · 집터 위)', next, Object.assign({}, onLot, { fix: 3, bag: { wood: 9, stone: 6 } }), null, times(CELL, 3), /더 잡으면/],
  ['집터 넓히러 돌아가기', next, Object.assign({}, far, { fix: 3, bag: { wood: 9, stone: 6 } }), null, times(CELL, 3), /내 집터/],
  ['터에 쓸 돌 모으기', next, Object.assign({}, out, { held: 'p', bag: { wood: LOT.wood, stone: 1 } }), null, LOT, /터를 잡으려면/],
  ['터에 쓸 나무 모으기', next, Object.assign({}, out, { bag: { wood: 9, stone: LOT.stone } }), null, LOT, /터를 잡으려면/],
  ['제 집 줄기 — 집터 돌 모으기', (C, i) => C.call('onbOwnPlan', i, i.state, C.K), Object.assign({}, out, { bag: { wood: LOT.wood, stone: 1 } }), own, LOT, /집터를 잡으려면/],
  ['제 집 줄기 — 집터 나무 모으기', (C, i) => C.call('onbOwnPlan', i, i.state, C.K), Object.assign({}, out, { bag: { wood: 9, stone: LOT.stone } }), own, LOT, /집터를 잡으려면/],
  ['제 집 줄기 — 기둥 나무 모으기', (C, i) => C.call('onbHutPlan', i, i.state, C.K, FL, {}), Object.assign({}, far, { bag: { wood: 2, stone: 9 } }), Object.assign({}, site(1), AX, { firstLot: FL, mySite: { small: false, stage: 1, near: false, x: SITE.x, y: SITE.y } }), null, /더 있어야/],
  ['움집 도끼 재료', next, Object.assign({}, far, { bag: { wood: 10, stone: 1 } }), site(1), RCP.axe.cost, /도끼/],
  ['움집 기둥 나무 모으기', next, Object.assign({}, far, { bag: { wood: 5 } }), Object.assign(site(1), AX), null, /기둥/],
  ['마을 재료 모으기', (C, i) => C.call('onbMatPlan', i, C.K), Object.assign({}, out, { bag: { wood: 11 } }), mat('wood', 14), { wood: 14 }, /모자랍니다/],
  ['마을 재료 보태러 가기', (C, i) => C.call('onbGiveStep', i, C.K, { name: '창고', item: '나무', have: 0, need: 14 }), Object.assign({}, out, { bag: { wood: 12 } }), mat('wood', 14), { wood: 14 }, /보탤 수/],
  ['마을 부탁 — 나무', (C, i) => { const g = C.call('onbGetStep', i, C.K, 'wood', 2, '나무 15개를 구해 오면 됩니다. ', [], { stage: 'quest', item: '나무 15개', qItem: 'wood', qVid: 1 }); g.use = { wood: 15 }; return g; }, Object.assign({}, out, { bag: { wood: 12 } }), null, { wood: 15 }, /구해 오면/],
  ['광석 부탁 — 캔 돌덩이', (C, i) => ({ stage: 'quest', item: '구리 광석 30개', qItem: 'ore_copper', qVid: 1, guide: ['광맥에서 곡괭이로 캡니다.'], target: { x: P(-90, 0).x, y: P(-90, 0).y } }), Object.assign({}, onLot, { bag: { ore_chunk: Math.ceil(30 / W.ore_chunk) } }), board, { ore_chunk: Math.ceil(30 / W.ore_chunk) }, /광맥/],
  ['광석 부탁 — 가려낸 구리', (C, i) => ({ stage: 'quest', item: '구리 광석 30개', qItem: 'ore_copper', qVid: 1, guide: ['광맥에서 곡괭이로 캡니다.'], target: { x: P(-90, 0).x, y: P(-90, 0).y } }), Object.assign({}, onLot, { bag: { copper: Math.ceil(30 / W.copper) } }), board, { copper: Math.ceil(30 / W.copper) }, /광맥/],
  ['모닥불 나무 베기', (C, i) => C.call('onbFirePlan', i, C.K), Object.assign({}, out, { bag: { wood: 2, stone: 9 } }), null, { wood: 3 }, /모닥불/],
];
function table(src) {
  const C = client(src);
  return ROWS.map(([name, fn, G, o, mat0, re]) => {
    const r = { name, bag: G.bag, use: mat0, plan: true, txt: '', ds: [], lost: [] };
    for (const rest of RESTS) {
      const i = C.I(Object.assign({}, G, { rest }), o), p = fn(C, i); r.txt = p ? C.txt(p) : ''; if (!p || !re.test(r.txt)) { r.plan = false; r.ds.push('칸 없음'); continue; }
      const use = (/넓/.test(name) ? times(CELL, trip(G.bag, rest)) : mat0) || p.use || p.want || {}, q = C.shown(i, p), d = q.btn === 'drop' ? q.dropLot : null, go = q.payPack && !d ? (/나머지 (\S+) (\d+)개/.exec(C.txt(q)) || []) : null;   // go = 집터로 덜러 가라는 말
      r.use = use; r.ds.push(d ? `${KO[d.item]} ${d.n}` : go ? `집터로(${go[1]} ${go[2]})` : '없음');
      const cut = d ? [d.item, d.n] : go ? [Object.keys(KO).find((k) => KO[k] === go[1]), +go[2]] : null;
      if (cut && use[cut[0]] > 0 && (G.bag[cut[0]] || 0) - cut[1] < Math.min(G.bag[cut[0]], use[cut[0]]) && r.lost.indexOf(cut[0]) < 0) r.lost.push(cut[0]);
    }
    return r;
  });
}
if (process.argv[2] === '--table') {
  console.log('| 칸 | 가방 | 그 걸음에 쓸 수 | 내려놓으라는 말(딴 짐 ' + RESTS.join(' / ') + ' kg) | 남나 |\n| --- | --- | --- | --- | --- |'); const T = (b) => Object.keys(b || {}).map((k) => `${KO[k] || k} ${b[k]}`).join(' · ');
  for (const r of table(process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : LSRC)) console.log(`| ${r.name} | ${T(r.bag)} | ${T(r.use)} | ${r.ds.join(' / ')} | ${r.lost.length ? '★모자람' : '남음'} |${r.plan ? '' : ' 칸이 다름 ' + r.txt}`);
  process.exit(0);
}
// 칸대로만 하는 넓히는 손님 — 나무는 서쪽 90걸음 · 바위는 그 너머 10걸음
function loop(src, rest) {
  const C = client(src), G = { me: P(0, 0), lot: true, fix: 3, bag: { wood: 13, stone: 1 }, floor: {}, rest, held: 'a', at: { tree: P(-90, 0), rock: P(-100, 0) } }, log = []; let again = 0, back = 0, walk = 0;
  for (let n = 0; n < 400 && G.fix > 0; n++) {
    const i = C.I(G), q = C.shown(i, C.call('onbNextPlan', i)), t = C.txt(q);
    if (q.btn === 'drop') { const l = q.dropLot; G.bag[l.item] -= l.n; G.floor[l.item] = (G.floor[l.item] || 0) + l.n; log.push(`놓음 ${l.item} ${l.n}`); continue; }
    if (q.btn === 'stash') { const l = q.stashLot; G.floor[l.item] -= l.n; if (!G.floor[l.item]) delete G.floor[l.item]; G.bag[l.item] = (G.bag[l.item] || 0) + l.n; log.push(`주움 ${l.item} ${l.n}`); continue; }
    if (q.btn === 'claim') { for (const k of Object.keys(CELL)) G.bag[k] -= CELL[k]; if (G.bag.wood < 0 || G.bag.stone < 0) { log.push('터 값 모자람'); break; } G.fix--; log.push('칸 잡음'); continue; }
    const h = /조잡한 돌(도끼|괭이)를 손에/.exec(t); if (h) { G.held = h[1] === '도끼' ? 'a' : 'p'; continue; }
    let at = q.target; if (!at && q.item === '집터 넓히기') at = CELLS.slice(3 - G.fix).sort((a, b) => D(G.me, a) - D(G.me, b))[0]; if (!at) { log.push('쪽 없음 ' + t); break; }
    const gather = !q.payPack && (D(at, G.at.tree) < 1 ? 'wood' : D(at, G.at.rock) < 1 ? 'stone' : null), d = D(G.me, at);
    if (gather && d < 1.5) { if (G.floor[gather] > 0) again++; G.bag[gather] = (G.bag[gather] || 0) + 6; log.push(`캠 ${gather}`); continue; }
    if (q.payPack && D(G.me, SITE) > 80 && (G.bag.stone || 0) < 6) back++; const s = Math.min(3, Math.max(d, 0.3)); walk += s; G.me = { x: G.me.x + (at.x - G.me.x) / (d || 1) * s, y: G.me.y + (at.y - G.me.y) / (d || 1) * s };
  }
  return { done: G.fix === 0, again, back, walk: Math.round(walk), log };
}

const A = table(LSRC), C = client(LSRC);
ok(A.every((r) => r.plan), `① 칸 ${A.length} — 재려던 칸이 섬`, A.filter((r) => !r.plan).map((r) => `${r.name}: ${r.txt}`).join(' / '));
ok(A.every((r) => !r.lost.length), '① 내려놓은 뒤에도 그 걸음에 쓸 수가 남음(딴 짐 다섯 가지)', A.filter((r) => r.lost.length).map((r) => `${r.name} ${J(r.ds)}`).join(' / '));
ok(A.some((r) => r.ds.some((x) => x !== '없음')), '① 남는 것은 종전대로 내려놓으라 함(표가 비지 않음)');
const L = [2, 8, 14, 20].map((r) => loop(LSRC, r)); ok(L.every((r) => r.done && !r.again && !r.back && r.walk < 230 && r.log.some((x) => /놓음/.test(x))), '② 칸대로만 해도 세 칸이 잡힘 · 둔 것을 또 캐지 않음 · 한 번 다녀옴', L.map((r) => `${r.walk}걸음 ${r.log.length}일`).join(' · ') + ' ' + J(L[1].log));
const fix = (o) => Object.assign({}, onLot, { fix: 3, rest: 2 }, o), sh = (Z, G, o) => { const i = Z.I(G, o); return Z.shown(i, Z.call('onbNextPlan', i)); };
const floorCase = (Z) => { const a = sh(Z, fix({ bag: { wood: 1, stone: 1 }, floor: { wood: 8 } })), b = sh(Z, fix({ bag: { wood: 1, stone: 6 }, floor: { wood: 8 } })), t = Z.txt(a); return { a, b, t, ok: /바위 곁에서|돌괭이/.test(t) && !/나무 곁에서/.test(t) && /집터에 둔 것까지 지금 나무 9개와 돌 1개/.test(t) && b.btn === 'stash' && J(b.stashLot) === J({ item: 'wood', gid: 'wood', n: 8 }) }; };
{ const r = floorCase(C); ok(r.ok, '③ 집터에 나무 여덟 — 돌만 구하러 · 돌이 차면 「나무 8개 줍기」 단추 하나', r.ok ? r.b.btnLabel : r.t + J(r.b)); }
const goes = (Z) => { const g = (o) => !!sh(Z, Object.assign({ lot: true, fix: 3, rest: 2, held: 'p' }, o)).payPack; return [g({ me: P(-90, 0), at: { rock: P(-100, 0) }, bag: { wood: 13, stone: 1 } }), g({ me: P(-90, 0), at: {}, bag: { wood: 13, stone: 1 } }), g({ me: P(-3, 0), at: { rock: P(-100, 0) }, bag: { wood: 20, stone: 1 } }), g({ me: P(-90, 0), at: {}, bag: { wood: 13, stone: 6 } })]; };
ok(J(goes(C)) === J([false, false, true, true]), '④ 바위 열 걸음 앞에서는 나무 넷을 덜러 안 돌아감(바위가 안 보여도) · 집터 세 걸음 앞이면 덞 · 다 모였으면 집터로', J(goes(C)));
const shares = (Z) => { const t = Z.txt(sh(Z, fix({ rest: 45, bag: { wood: 1 } }))), u = Z.txt(sh(Z, fix({ rest: 2, bag: { wood: 1 } }))), i = Z.I(Object.assign({}, out, { rest: 5, bag: { wood: 12 } })), line = (n) => Z.call('onbCarryLine', i, { stage: 'quest', item: '', guide: [], qItem: 'wood', use: { wood: n } }); return [/먼저 1칸 몫만/.test(t) && /나무 3개와 돌 2개/.test(t), !/몫만/.test(u) && /나무 9개와 돌 6개/.test(u), /모은 만큼 먼저 내고/.test(line(40)), !/모은 만큼/.test(line(15))]; };
ok(shares(C).every(Boolean), '⑤ 다 지면 못 걷는 양 — 한 칸 몫씩 · 걸을 만하면 세 칸 몫 · 나무 40개 부탁은 나눠 내라 · 15개는 그런 말 없음', J(shares(C)));
ok(J(vm.runInContext('ONB_LOAD_CURVE', C.X)) === J(MC), '⑤ 화면의 걸음 곡선 = 서버');

// ⑥ 가린 칸 p 하나마다 [말한 칸 이름, 집터를 물은 번] — ans = 서버의 집터 길 답
const KEY = `${SITE.x / S}_${SITE.y / S}`, NO = { ok: false, item: KEY }, OUT = { ok: false, out: true, item: KEY }, WAY = { ok: true, item: KEY, dir: '북쪽', n: 9, steps: 120, x: 0, y: 0 };
const BACK = { stage: 'quest', tripStep: true, item: '마을로 돌아가기', target: null, trip: { back: true }, guide: ['마을은 걸어서 모두 522걸음쯤입니다.'] }, REST = { stage: 'rest', item: '쉬어 가기', target: null, guide: ['쉽니다.'] };
const shut = (Z, p, ans, me) => { let n = 0; const i = Z.I({ me: me || P(-84, 0), lot: true, rest: 5, bag: { wood: 14 } }, { reach: (k, it) => { if (k !== 'spot') return null; n++; return ans && ans.item === it ? ans : null; } }), q = Z.call('onbPayPack', i, Object.assign({}, p)); return [q.payPack ? '덜기' : '그대로', n]; };
const river = (Z) => [shut(Z, Object.assign({ reach: 'spot' }, BACK), null), shut(Z, BACK, NO), shut(Z, Object.assign({ reach: 'trip' }, BACK), WAY)];
const R6 = river(client(LSRC)), Z2 = client(LSRC), again = [shut(Z2, REST, NO), shut(Z2, REST, null, P(-80, 0)), shut(Z2, REST, WAY, P(-60, 0))], Z3 = client(LSRC), unk = [shut(Z3, Object.assign({ reach: 'vein' }, REST), null)[0], shut(Z3, REST, null)[0], shut(Z3, REST, OUT)[0], shut(Z3, Object.assign({ reach: 'vein' }, REST), OUT, P(-83, 0))[0]];
ok(J(R6) === J([['그대로', 0], ['그대로', 0], ['덜기', 2]]), '⑥ 이웃에서 돌아오는 길 — 집터를 안 묻고 「마을로 돌아가기」 그대로 · 교역로 위에서 집터 길을 알면 집터로', J(R6));
ok(J(again) === J([['그대로', 1], ['그대로', 0], ['덜기', 2]]), '⑥ 길이 없다는 답 — 가린 칸 그대로 · 네 걸음 옮겨도 안 되물음 · 스무 걸음 옮기면 다시 물음', J(again));
ok(J(unk) === J(['그대로', '덜기', '덜기', '그대로']), '⑥ 답 전 · 찾는 둘레 밖은 종전대로 곧은 쪽 · 걷는 길을 아는 칸은 남김', J(unk));

console.log('\n미끼');
const bait = (from, to, red) => { const s = LB.swap(LSRC, from, to); return s.n === 1 && red(s.src); };
ok(bait('return Object.assign(f, { use, hutFix: true,', 'return Object.assign(f, { hutFix: true,', (s) => table(s).some((r) => r.lost.length && /넓힐/.test(r.name))), '미끼 ㉠ 넓히는 칸이 쓸 몫을 안 실음 → ① 빨강 — 바꾼 자리 1곳');
ok(bait('all[k] = has(k) + (FL[k] | 0);', 'all[k] = has(k);', (s) => !floorCase(client(s)).ok), '미끼 ㉡ 바닥에 둔 것을 안 셈 → ③ 빨강 — 바꾼 자리 1곳');
ok(bait('(!onbPackGo(I, p, H) || onbPackShut(I, p, H))', 'onbPackShut(I, p, H)', (s) => goes(client(s))[0] === true), '미끼 ㉢ 늘 덜러 되돌림 → ④ 빨강 — 바꾼 자리 1곳');
ok(bait(" || onbAskAlso(I, p, top.k)) return null;", ') return null;', (s) => table(s).some((r) => r.lost.length && /광석 부탁/.test(r.name))), '미끼 ㉣ 돌덩이를 부탁 몫으로 안 봄 → ① 빨강 — 바꾼 자리 1곳');
ok(bait('Math.max(1, Math.min(n, Math.max(Math.min(', 'Math.max(n, Math.min(n, Math.max(Math.min(', (s) => !shares(client(s))[0]), '미끼 ㉤ 나눠 잡기를 안 말함 → ⑤ 빨강 — 바꾼 자리 1곳');
ok(bait('!onbPackGo(I, p, H) || onbPackShut(I, p, H)', '!onbPackGo(I, p, H)', (s) => shut(client(s), BACK, NO)[0] === '덜기'), '미끼 ㉥ 길이 없어도 집터로 보냄 → ⑥ 빨강 — 바꾼 자리 1곳');
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
