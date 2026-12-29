#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2435-hut-trip.js — 움집 재료는 가는 김에 다음 단계 몫까지 (T2435) ===
// ★왜 [지시 T2435] 움집이 네 단계라 칸이 단계마다 손님을 움집터로 되돌려 보냈다가 다시 내보냈다(지난 판 열한 손님이 한 채에 두 ~ 네 번 · 250 ~ 850걸음).
// 클라(vm · 제품 글자 · 단계 재료 · 무게 · 곡선은 서버 표):
//   ① 칸 — 곡괭이를 만든 자리에서 다음 단계 재료를 마저 말함(단계 이름 · 드는 것 · 모자란 수) · 재료가 되면 그 자리에서 만들어 짐을 덜라 함 · 다 모이고 다 만들었으면 종전 돌아가기
//   ② 고름 — 거리 · 짐 · 가진 것을 바꿔 가며, 하네스가 따로 센 "다 지을 때까지 걷는 초가 가장 짧은 쪽"과 같음
//   ③ 걸음 배수가 단계마다 다닐 때보다 더 떨어져 0.6 밑이 되는 나무 · 돌 묶음은 안 말함(★[T2454] 풀은 가벼워 안 센다 — `test-t2454-build-guide`)
//   ④ 돌아갈 때까지의 허기가 20 밑이면 종전대로 돌아감
//   ⑤ 터 곁에서 본 갈대를 기억하면 풀은 거기서 · 가진 것과 지금 단계 몫은 두고 모자란 수만 · 연장이 없거나 자연물이 안 보이면 종전 칸
//   ⑥ 걷기 — 칸대로만 하는 손님이 움집을 끝까지 짓고, 나간 번과 걸은 초가 종전보다 적고, 말이 뒤집히지 않음(여러 자리)
//   ⑦ 집터 바닥에 내려놓은 재료 — 새로 구하는 곳보다 가까우면 그 더미부터(더 가까운 나무가 있으면 나무) · 멀리서 셈할 때도 그만큼 덜 모음
// 미끼: ㉠ 늘 종전 칸 → ⑥ · ㉡ 짐을 안 셈 → ② · ㉢ 0.6 규칙 없음 → ③ · ㉣ 허기를 안 봄 → ④ · ㉤ 가진 것을 안 뺌 → ⑤ · ㉥ 갈대를 안 기억 → ⑤ · ㉦ 바닥 더미를 안 봄 → ⑦
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const Carry = require(path.join(ROOT, 'server/carry.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault, HS = require(path.join(ROOT, 'server/hut-stages.js')), DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord;
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
  verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const RCP = { axe: { cost: { wood: 5, stone: 2 } }, pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
const KO = { stone: '돌', wood: '나무', rock: '바위', tree: '나무', twig: '잔가지', fiber: '풀', pebble: '자갈', axe: '도끼', pickaxe: '곡괭이', pillar: '기둥', rafter: '서까래', thatch: '이엉', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이' };
const OK = Object.fromEntries(Object.entries(KO).filter(([k]) => k !== 'tree').map(([k, v]) => [v, k]));
const SM = HS.SMALL_STAGES, HR = HS.HUT_RECIPES, row = (s) => ({ need: Object.assign({}, s.need), tool: s.tool || null, label: s.label });
const FL = { side: 3, cost: { wood: 12, stone: 8 }, stages: { small: SM.map(row), big: HS.HUT_STAGES.map(row) }, recipes: Object.fromEntries(Object.entries(HR).map(([k, r]) => [k, { from: r.from, to: r.to, tool: r.requiresTool || null }])) };
const W = {}; for (const k of ['wood', 'stone', 'fiber', 'pillar', 'rafter', 'thatch', 'axe', 'pickaxe', 'twig', 'pebble']) W[k] = KG(k);
const CAP = 25, OX = 3200, OY = 6400, S32 = 32, SITE = { x: 40000, y: 40000 }, DIG = 6;
const mulOf = (kg) => { const C = Carry.MOVE_CURVE, r = kg / CAP; if (r <= C[0][0]) return C[0][1]; for (let i = 1; i < C.length; i++) if (r <= C[i][0]) return C[i - 1][1] + (C[i][1] - C[i - 1][1]) * (r - C[i - 1][0]) / (C[i][0] - C[i - 1][0]); return C[C.length - 1][1]; };
const P = (dx, dy) => ({ x: SITE.x + dx * S32, y: SITE.y + dy * S32 }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
const bagKg = (b) => Object.keys(b).reduce((a, k) => a + b[k] * W[k], 0);

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: { __resViewR: 640 }, primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} },
    CL_BUILDING_SIZE: S32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, myAbsPredicted: { x: 0, y: 0 }, sendPrimary() {} };
  const c = { meta: { worldOffsetX: OX, worldOffsetY: OY }, resources: new Map(), claims: new Map(), buildings: new Map(), simVillages: [], groundItems: new Map() }; X.conns = new Map([['z', c]]);
  vm.createContext(X); vm.runInContext(VVJ, X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const run = (code) => vm.runInContext(code, X), res = [], reeds = [];
  //   G = 손님 { me, bag, tools, stage: null(안 팜) | 1 ~ 4, rest: 딴 짐 kg, hunger, drain }
  const input = (G, o) => { X.myAbsPredicted = G.me; const kg = G.rest + bagKg(G.bag), d = dist(G.me, SITE), mv = mulOf(kg), site = G.stage == null ? null : { id: 's', stage: G.stage, small: true, x: SITE.x, y: SITE.y, near: d <= 3 };
    const near = (L) => { let b = null; for (const q of L) { const t = dist(q, G.me); if (t <= (G.view || 400) && (!b || t < b.d)) b = { x: q.x, y: q.y, d: t, res: q.res, type: q.res }; } return b; };
    X.__I = Object.assign({ me: G.me, off: { x: OX, y: OY }, words: DW, wordsCell: S32, wordsNear: 2, itemKo: (k) => KO[k] || k, weights: W, bag: Object.assign({}, G.bag), inv: { wood: G.bag.wood | 0, stone: G.bag.stone | 0 }, carry: { kg, cap: CAP, mv }, foodFx: {}, toolCfg: TC, recipes: RCP, anchor: () => null, tools: G.tools.map((t) => ({ id: t, type: t, d: 90 })), held: G.held || null,
      state: { vid: 1, lotOk: true, lot: { x: SITE.x - OX, y: SITE.y - OY, r: 320 } }, join: { member: { vid: 1 } }, firstJoin: { cost: FL.cost }, firstLot: FL, myLot: { x: SITE.x, y: SITE.y, inside: d <= 1.5 }, myLot9: { x: SITE.x, y: SITE.y, inside: d <= 1.5 }, mySite: site, myHut: G.stage >= 4,
      hunger: G.hunger == null ? 80 : G.hunger, fishPile: { drain: G.drain == null ? 0.01 : G.drain, sps: 2 * mv }, reach: () => null,
      nearRes: (t, o1) => near(res.filter((q) => t.indexOf(q.res) >= 0 && !(o1 && o1.skip && o1.skip.has(`${Math.round(q.x)},${Math.round(q.y)}`)))), nearReed: () => near(reeds), lotSeen: () => G.seen || null }, G.floor ? { lotFloor: { half: 2.5 }, myLotFloor: { seen: d <= 15, items: G.floor, piles: Object.keys(G.floor).map((k, i) => ({ id: 'g' + i, k, n: G.floor[k], x: SITE.x - OX, y: SITE.y - OY })) } } : {}, o); return X.__I; };
  const plan = (G, o) => { input(G, o); const p = run('onbNextPlan(__I)'); return p && { p, ahead: !!p.hutAhead, item: p.item, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), at: p.target || null, btn: p.btn || null, noun: p.noun || null }; };
  const note = (G) => { input(G); run("if (typeof onbHutReedNote === 'function') onbHutReedNote(__I)"); };
  const put = (type, q) => { (type === 'reed' ? reeds : res).push(Object.assign({ res: type }, q)); };
  return { run, plan, note, put, clear: (mem) => { res.length = 0; reeds.length = 0; if (!mem) run("if (typeof onbHutReed !== 'undefined') onbHutReed = null"); } };
}
const G0 = (o) => { const G = Object.assign({ me: P(0, -60), bag: { wood: 3, stone: 1 }, tools: ['crude_axe', 'pickaxe'], stage: null, rest: 5 }, o); if (!('held' in G)) G.held = G.tools[0]; return G; };
//   곁 = 선 자리에서 나무 t걸음 · 바위 r걸음 · 갈대 w걸음
const around = (C, me, t, r, w, mem) => { C.clear(mem); if (t != null) C.put('tree', { x: me.x + t * S32, y: me.y }); if (r != null) C.put('rock', { x: me.x - r * S32, y: me.y }); if (w != null) C.put('reed', { x: me.x, y: me.y - w * S32 }); };

// ② 하네스가 따로 센 초 — 재료마다 앞의 몇 단계 몫까지 여기서 모을지 전부 걸어 본다. 할 일 넷(도끼 · 기둥 · 서까래와 풀 · 이엉)을 차례로: 모자란 것을 가까운 데서(나무는 벤 그루를 뒤로 · 여섯 개씩), 재료가 차면 그 자리에서 만든다.
const RF = Math.ceil(SM[2].need.rafter / 2), JOB = [{ s: 0, n: { wood: 5, stone: 2 }, kg: W.axe }, { s: 0, n: { wood: 3 * SM[1].need.pillar }, kg: SM[1].need.pillar * W.pillar }, { s: 1, n: { wood: RF }, kg: 2 * RF * W.rafter }, { s: 1, n: { fiber: SM[2].need.fiber }, kg: SM[2].need.fiber * W.fiber, raw: true }, { s: 2, n: { fiber: 4 * SM[3].need.thatch }, kg: SM[3].need.thatch * W.thatch }];
const USED = [SM[1].need.pillar * W.pillar, SM[2].need.rafter * W.rafter + SM[2].need.fiber * W.fiber, SM[3].need.thatch * W.thatch];   // 단계를 올리면 가방에서 빠지는 몫
function tour(G, c, here, all) {
  const R = { t: 0, low: 1, got: 0 }, cut = [], left = Object.assign({ wood: 0, stone: 0, fiber: 0 }, G.bag); let kg = G.rest + bagKg(G.bag), p = G.me; const ready = JOB.map(() => false);
  const step = (q) => { const d = dist(p, q), v = mulOf(kg); if (d > 0) R.low = Math.min(R.low, v); R.t += d / v; p = q; };
  const fill = (k, want, L) => { while (left[k] < want) { const f = L[k].filter((q) => !cut.includes(q)), q = (f.length ? f : L[k]).slice().sort((a, b) => dist(p, a) - dist(p, b))[0]; step(q); const n = k === 'fiber' ? want - left[k] : DIG; if (k === 'wood') cut.push(q); left[k] += n; kg += n * W[k]; R.got++; } };
  const craft = (J, i) => { for (const k of Object.keys(J.n)) { left[k] -= J.n[k]; kg -= J.n[k] * W[k]; } kg += J.kg; ready[i] = true; };
  //   못 만드는 할 일의 원재료는 잡아 두고(book) 다음 것을 본다
  const book = { wood: 0, stone: 0, fiber: 0 };
  JOB.forEach((J, i) => { for (const k of Object.keys(J.n)) if (c[k] > J.s) fill(k, J.n[k] + book[k], here); if (Object.keys(J.n).every((k) => left[k] >= J.n[k] + book[k])) craft(J, i); else for (const k of Object.keys(J.n)) book[k] += J.n[k]; });
  step(SITE); R.first = R.got;
  for (let s = 0; s < 3; s++) { JOB.forEach((J, i) => { if (J.s !== s || ready[i]) return; for (const k of Object.keys(J.n)) fill(k, J.n[k], all); craft(J, i); }); step(SITE); kg -= USED[s]; }
  return R;
}
function best(G, here, all) {
  const out = []; for (let a = 0; a <= 2; a++) for (let b = 0; b <= 1; b++) for (const f of [0, 2, 3]) { const q = tour(G, { wood: a, stone: b, fiber: f }, here, all); if (f) q.low = tour(G, { wood: a, stone: b, fiber: 0 }, here, all).low; out.push(q); }   // ★[T2454] 0.6 규칙은 나무 · 돌 묶음에만(풀 열두 개 3.6 kg 은 안 센다)
  const z = out[0], m = Math.min(...out.filter((q) => q.first > 0 && q.low >= Math.min(0.6, z.low) - 1e-9).map((q) => q.t));
  return { ahead: m < z.t - 1e-9, gap: Math.abs(z.t - m) };
}
//   터 곁에서 본 것 [나무, 바위, 갈대] 걸음(null = 본 적 없음)
const SEEN = [null, [6, 10, 5], [15, 40, 5], [30, 30, null]];
function spot(C, o, d, tt, tr, tw, sn) {
  const G = G0(o), at = { wood: P(tt, -d), stone: P(-tr, -d), fiber: P(0, -d - tw) }, S = sn ? { wood: P(sn[0], 0), stone: P(0, sn[1]), fiber: sn[2] == null ? null : P(sn[2], 0) } : {}, fa = {};
  C.clear(); if (S.fiber) { C.put('reed', S.fiber); C.note(G0({ me: P(1, 0) })); }
  around(C, G.me, tt, tr, tw, true); G.seen = sn ? { at: { tree: S.wood, rock: S.stone } } : null;
  const here = {}; for (const k of Object.keys(at)) { here[k] = [at[k]]; fa[k] = S[k] ? [at[k], S[k]] : [at[k]]; }
  return { G, b: best(G, here, fa) };
}
function sweep(src) {
  const C = client(src), bad = []; let n = 0, on = 0;
  for (const rest of [0, 5, 15, 30, 60]) for (const bag of [{ wood: 3, stone: 1 }, {}, { wood: 9 }, { stone: 5 }, { wood: 14 }]) for (const [tt, tr, tw] of [[3, 8, 12], [25, 4, 40], [8, 60, 5], [50, 50, 50]]) for (const d of [6, 20, 45, 90, 200]) for (const sn of SEEN) {
    const { G, b } = spot(C, { me: P(0, -d), rest, bag }, d, tt, tr, tw, sn), g = C.plan(G); n++; if (g.ahead) on++;
    if (g.ahead !== b.ahead && b.gap > 0.01) bad.push([rest, J(bag), tt, tr, tw, d, sn, g.ahead, +b.gap.toFixed(1)]); }
  return { n, on, bad };
}
// ③ 걸음 배수 — 기둥 둘을 지고 움집터로 돌아가는 손님(풀은 터 곁). 서까래 나무(6개)까지 지면 0.6 밑이 되고 따로 오면 안 되는 짐에서는 안 말함 · 지고도 0.6 이상이면 말함
function slow(src) {
  const C = client(src), hit = [], free = [], P2 = SM[1].need.pillar * W.pillar, T6 = DIG * W.wood;
  C.put('reed', P(5, 0)); C.note(G0({ me: P(1, 0) }));
  for (let rest = 0; rest <= 40; rest++) { const G = G0({ stage: 1, tools: ['axe', 'pickaxe'], bag: { pillar: SM[1].need.pillar }, rest }); around(C, G.me, 3, null, null, true); const both = mulOf(rest + P2 + T6), one = mulOf(rest + T6 + 1); if (both >= 0.6) free.push(C.plan(G).ahead); else if (one >= 0.6) hit.push(C.plan(G).ahead); }
  return { n: hit.length, on: hit.filter(Boolean).length, free: free.length, freeOn: free.filter(Boolean).length };
}
// ④ 허기 — 같은 자리에서 허기만 낮춤
function hungry(src) { const C = client(src), at = (hunger) => { const G = G0({ hunger, drain: 0.05 }); around(C, G.me, 3, 8, 12); return C.plan(G); }; return { full: at(80), low: at(20), mid: [80, 60, 45, 35, 30, 27, 24, 21, 20].map((h) => at(h).ahead) }; }
// ① ⑤
function say(src) {
  const C = client(src), at = (o, t, r, w, x) => { const G = G0(o); around(C, G.me, t, r, w); return C.plan(G, x); };
  const a = at({}, 3, 8, 12), stone = at({ bag: { wood: 5 }, held: 'pickaxe' }, null, 8, 12), make = at({ bag: { wood: 11, stone: 2 } }, 3, 8, 12), done = at({ bag: { pillar: 2, rafter: 6, fiber: 3, thatch: 3 }, tools: ['crude_axe', 'pickaxe', 'axe'] }, 3, 8, 12);
  const keep = at({ stage: 1, tools: ['axe', 'pickaxe'], bag: { pillar: 2 } }, 3, 8, 12), none = at({}, null, null, null), noTool = at({ tools: ['pickaxe'], bag: {} }, 3, null, null);
  const grass = at({ stage: 2, tools: ['axe', 'pickaxe'], bag: { rafter: 6, fiber: 3 } }, 3, 8, 12);
  C.clear(); C.put('reed', P(5, 0)); C.note(G0({ me: P(1, 1) })); C.put('reed', P(0, -72)); C.put('tree', P(3, -60)); C.put('rock', P(-8, -60)); const near = C.plan(G0({ stage: 2, tools: ['axe', 'pickaxe'], bag: { rafter: 6, fiber: 3 } }));
  return { a, stone, make, done, keep, none, noTool, grass, near };
}
// ⑦ 움집터를 판 손님이 곁에 내려놓은 나무 아홉 개
function floor(src) {
  const C = client(src), at = (o, t) => { const G = G0(Object.assign({ stage: 1, tools: ['axe', 'pickaxe'], bag: {}, me: P(8, 0) }, o)); around(C, G.me, t, 9, null); return C.plan(G); };
  return { pile: at({ floor: { wood: 9 } }, 40), close: at({ floor: { wood: 9 } }, 2), none: at({}, 40), far: at({ me: P(0, -60), bag: { pillar: 2 }, floor: { wood: 3 } }, 3) };
}
// ⑥ 칸대로만 하는 손님 — 곡괭이를 만든 자리에서 다 지을 때까지. 나무 6 · 바위 6 · 갈대 1개씩.
function walk(src, o) {
  const C = client(src), G = G0(o); let t = 0, trips = 0, out = false, i = 0, turns = 0, last = null;
  for (const [k, x, y] of o.map) C.put(k, P(x, y));
  for (; i < 200 && !(G.stage >= 4); i++) {
    if (dist(G.me, SITE) <= 12) C.note(G); const q = C.plan(G); if (!q) break; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const k = OK[mk[1]], r = HR[k], c = r ? r.from : RCP[k].cost; if (Object.keys(c).some((z) => (G.bag[z] || 0) < c[z])) return { bad: `재료 없이 ${k}`, i }; for (const z of Object.keys(c)) G.bag[z] -= c[z]; if (r) G.bag[k] = (G.bag[k] || 0) + Object.values(r.to)[0]; else G.tools.push(k); continue; }
    if (/손에 들어야/.test(q.t)) { const k = G.tools.find((z) => q.t.includes(`${KO[z]}를 손에`) || q.t.includes(`${KO[z]}을 손에`)); if (!k || G.held === k) return { bad: `손 ${q.t}`, i }; G.held = k; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = SM[G.stage].need; if (Object.keys(n).some((z) => (G.bag[z] || 0) < n[z])) return { bad: `단계 ${G.stage} 모자람`, i }; for (const z of Object.keys(n)) G.bag[z] -= n[z]; G.stage++; continue; }
    if (!q.at) return { bad: `목표 없음 ${q.item}`, i }; const home = q.at.x === SITE.x && q.at.y === SITE.y, d = dist(G.me, q.at), s = home ? Math.min(d, 5) : d, kind = home ? 'home' : 'get';
    if (last === 'home' && kind === 'get' && dist(G.me, SITE) > 3) turns++; last = kind;
    if (d > 0) { t += s / mulOf(G.rest + bagKg(G.bag)) / 2; G.me = { x: G.me.x + (q.at.x - G.me.x) * s / d, y: G.me.y + (q.at.y - G.me.y) * s / d }; }
    if (!home) { const k = { '나무': 'wood', '바위': 'stone', '갈대 물가': 'fiber' }[q.noun]; if (!k) return { bad: `모르는 곳 ${q.noun}`, i }; G.bag[k] = (G.bag[k] || 0) + (k === 'fiber' ? 1 : DIG); }
    const far = dist(G.me, SITE) > 12; if (far && !out) trips++; out = far;
  }
  return { done: G.stage >= 4, trips, t: Math.round(t), turns, i };
}
const LAND = [ ['숲 60걸음', { map: [['tree', 3, -60], ['rock', -8, -60], ['reed', 0, -72]] }], ['바위만 멀리', { map: [['tree', 20, 0], ['tree', 4, -80], ['rock', 0, -84], ['reed', 5, 0]], me: P(0, -80) }], ['짐 진 손님', { map: [['tree', 3, -60], ['rock', -8, -60], ['reed', 0, -72]], rest: 15 }], ['터 곁에 다 있음', { map: [['tree', 6, 0], ['rock', -7, 0], ['reed', 0, 5]], me: P(0, -8) }], ['200걸음', { map: [['tree', 5, -200], ['rock', -30, -190], ['reed', 9, 0]], me: P(0, -200) }] ];
const walks = (src) => LAND.map(([n, o]) => [n, walk(src, JSON.parse(J(o)))]);

const A = say(LSRC);
ok(A.a.ahead && A.a.noun === '나무' && /움집터로 돌아가기 전에 다음 재료도 모으십시오/.test(A.a.t) && A.a.t.includes(SM[1].label) && /나무 2개가 더 있어야 합니다/.test(A.a.t), '① 곡괭이를 만든 자리 — 다음 단계 재료부터', A.a.t);
ok(A.stone.ahead && A.stone.noun === '바위' && /돌 2개가 더 있어야/.test(A.stone.t) && A.make.ahead && /짐이 가벼워집니다/.test(A.make.t) && /제작 창에서 도끼를 만드십시오/.test(A.make.t), '① 모자란 돌 → 재료가 되면 그 자리에서 도끼', A.make.t);
ok(!A.done.ahead && A.done.item === '내 집터로 가기', '① 다 모였으면 종전 돌아가기', A.done.t);
const B = sweep(LSRC); ok(B.bad.length === 0 && B.on > 60 && B.on < B.n - 60, `② ${B.n}자리 — 걷는 초가 짧은 쪽과 같음(마저 모으기 ${B.on})`, J(B.bad.slice(0, 5)));
const S = slow(LSRC); ok(S.n > 0 && S.on === 0 && S.free > 0 && S.freeOn === S.free, '③ 0.6배 밑으로 떨어지는 묶음은 안 말함', J(S));
const H = hungry(LSRC); ok(H.full.ahead && !H.low.ahead && H.mid.filter((v, i) => i && v !== H.mid[i - 1]).length === 1, '④ 허기가 낮으면 종전대로 돌아감 · 한 번만 바뀜', J(H.mid));
ok(A.keep.ahead && A.keep.noun === '나무' && /나무 3개가 더 있어야/.test(A.keep.t) && A.keep.p.use && A.keep.p.use.pillar === SM[1].need.pillar, '⑤ 지금 단계 몫은 두고 다음 단계의 모자란 수만', J([A.keep.t, A.keep.p.use]));
ok(A.grass.ahead && A.grass.noun === '갈대 물가' && /풀 12개가 더 있어야/.test(A.grass.t) && !A.near.ahead && A.near.noun === '움집터', '⑤ 터 곁에서 본 갈대가 있으면 풀은 거기서', J([A.grass.t, A.near.t]));
ok(!A.none.ahead && !A.noTool.ahead && A.none.item === '내 집터로 가기', '⑤ 자연물이 안 보이거나 벨 연장이 없으면 종전 칸');
const FQ = floor(LSRC); ok(FQ.pile.item === '집터에 둔 재료 줍기' && FQ.pile.at.x === SITE.x && FQ.close.noun === '나무' && FQ.none.noun === '나무' && !FQ.far.ahead, '⑦ 집터 바닥의 재료부터 · 더 가까운 나무가 있으면 나무 · 바닥에 있는 것은 더 안 모음', J([FQ.pile.t, FQ.close.item, FQ.none.item, FQ.far.item]));
const old = LB.swap(LSRC, 'if (p && p.homeStep) p = p.target && ONB_HUT_SITE[p.noun] ? onbHutGo(p, I, K) : onbHutPile(p, I);', ''), w1 = walks(LSRC), w0 = walks(old.src);
ok(w1.every(([, q], i) => q.done && q.turns === 0 && q.trips <= w0[i][1].trips && q.t <= w0[i][1].t) && w1.filter(([, q], i) => q.trips < w0[i][1].trips && q.t < w0[i][1].t).length >= 3, '⑥ 칸대로만 걸어 움집을 다 지음 · 나간 번과 걸은 초가 종전보다 적음 · 안 뒤집힘', '\n      ' + w1.map(([n, q], i) => `${n}: 종전 ${J(w0[i][1])} → ${J(q)}`).join('\n      '));

console.log('\n미끼');
const b2 = LB.swap(LSRC, 'const v = onbLoadMul(kg / C.cap), d = st(p, q);', 'const v = 1, d = st(p, q);'), b3 = LB.swap(LSRC, 'lowOf(c, r) < Math.min(ONB_HUT_SLOW, zero.low) - 1e-9 || ', ''), b4 = LB.swap(LSRC, ' || !fed(r, can.filter((k) => c[k] > 0).length)', ''), b5 = LB.swap(LSRC, 'n = want[q] - (bag[q] || 0) - (fl[q] | 0), g1 =', 'n = want[q], g1 ='), b6 = LB.swap(LSRC, 'if (r && !r.cut && !r.land) onbHutReed = {', 'if (false) onbHutReed = {');
const q2 = sweep(b2.src), q3 = slow(b3.src), q4 = hungry(b4.src), q5 = say(b5.src), q6 = say(b6.src);
ok(old.n === 1 && w0.some(([, q], i) => q.trips > w1[i][1].trips), '미끼 ㉠ 늘 종전 칸 → ⑥ 빨강 — 바꾼 자리 1곳', J(w0.map(([, q]) => q.trips)));
ok(b2.n === 1 && q2.bad.length > 0, '미끼 ㉡ 짐을 안 셈 → ② 빨강 — 바꾼 자리 1곳', q2.bad.length);
ok(b3.n === 1 && q3.on > 0, '미끼 ㉢ 0.6 규칙 없음 → ③ 빨강 — 바꾼 자리 1곳', J(q3));
ok(b4.n === 1 && q4.low.ahead, '미끼 ㉣ 허기를 안 봄 → ④ 빨강 — 바꾼 자리 1곳');
ok(b5.n === 1 && !/나무 2개가 더/.test(q5.a.t), '미끼 ㉤ 가진 것을 안 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', q5.a.t);
ok(b6.n === 1 && q6.near.ahead, '미끼 ㉥ 갈대를 안 기억 → ⑤ 빨강 — 바꾼 자리 1곳', q6.near.t);
const b7 = LB.swap(LSRC, 'function onbHutPile(p, I) {', 'function onbHutPile(p, I) { return p;'), q7 = floor(b7.src); ok(b7.n === 1 && q7.pile.noun === '나무', '미끼 ㉦ 바닥 더미를 안 봄 → ⑦ 빨강 — 바꾼 자리 1곳', q7.pile.item);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
