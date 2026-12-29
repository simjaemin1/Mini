#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2454-build-guide.js — 집 짓기 안내 셋: 다 찬 것처럼 보이는 움집 · 풀을 두 번 나감 · 새 부탁을 못 듣고 광석 연장부터 (T2454) ===
// ★왜 [지시 T2454 · 보고/T2448 "안 고친 흠"] 여름 어촌1 은 나무 3.996/4 움집에 "보태라"는 칸이 12분 섰는데 창에는 "4/4 · 다 챙김"이라 단추가 없었다. 임업1 은 이엉 풀을 4 ~ 11분 따로 캤다. 겨울 어촌1 은 붕어를 들고도 24.7분까지 곡괭이를 만들었다.
//   ① 단추 — 서버가 센 수(`fill`)로 셈: 칸이 보태라 하면 창에 단추가 있고 · 누르면 그 수를 보내고 · 서버(`playerSiteGive` 제품 글자)가 받아 단계가 참 · 모자란 동안 "4/4" 로 안 보임 · 찼으면 단추 없음 · `fill` 이 없는 서버는 종전 셈
//   ② 풀 — 짐 47.7 kg(배수 0.636)로 갈대 앞에 선 봄 임업1 도 이엉 풀까지 모음 · 물가 없는 여름은 덤불을 센다(하나에 풀 하나 · 보이는 것만으로 모자라도 셈 · 겨울은 안 셈) · 나무 · 돌 묶음의 0.6 규칙은 종전 · 걸어도 말이 안 뒤집힘
//   ③ 새 부탁 — 빈터 없는 손님이 광석뿐인 판을 듣고 날이 바뀌면 곡괭이 재료 앞에서 다시 듣고, 물고기 부탁이 걸렸으면 그것부터 · 이미 곡괭이가 있거나 · 날이 그대로거나 · 배고프거나 · 이웃 길 위거나 · 문이 열렸으면 종전
// 미끼: ㉠ 단추를 반올림한 수로 셈 → ① · ㉡ 보일 수를 그대로 → ① · ㉢ 0.6 규칙을 풀에도 → ② · ㉣ 덤불을 안 셈 → ② · ㉤ 다시 듣기를 뺌 → ③ · ㉥ 덤불 하나에서 풀이 끝없이 나온다고 셈 → ②
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), WSRC = rd('public/client/52-v-village-view.js');

// ① ── 서버 문 · 서버 화면 칸 · 창 · 「지금 할 일」 칸을 한 줄로
const quiet = (f) => { const l = console.log, w = console.warn; console.log = console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const V = quiet(() => require(path.join(ROOT, 'server', 'villages.js'))), E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
const ST = [...Array(E.hutStageCount()).keys()].filter((i) => (E.hutEconStage(i) || {}).wood > 0).pop(), NEED = E.hutEconStage(ST), W = NEED.wood;
const PS = (() => { const s = rd('server/village-view.js'), i = s.indexOf('function _projects('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
function now(mat, noFill) {
  const X = vm.createContext({ console, Math, Number, H: { SimVillages: { T2419_SITE_LAST: V.T2419_SITE_LAST, playerVillageDepositMap: V.playerVillageDepositMap } }, HutStages: require(path.join(ROOT, 'server', 'hut-stages.js')), Events: {}, isLumped: () => false, ko: (k) => ({ wood: '나무', stone: '돌' })[k] || k, _r: (x, n) => +(+x).toFixed(n) });
  vm.runInContext(PS, X); X.__s = { E, day: 1 }; X.__v = { _site: { stage: ST, mat }, npcPids: [], econ: {} };
  const L = JSON.parse(J(vm.runInContext('_projects(__s, __v, null).now', X))); if (noFill) for (const p of L) for (const q of p.need) delete q.fill; return L;
}
function screen(wsrc, mat, noFill) {
  const N = now(mat, noFill), sent = [], C = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, CSS: { escape: (x) => x }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), localStorage: { getItem: () => null, setItem() {} }, inventory: { stone: 40, wood: 40 }, sendPrimary: (m) => sent.push(m) });
  vm.runInContext(wsrc, C); vm.runInContext(LSRC, C); C.__raw = Object.assign(JSON.parse(rd('test/fixtures/village-view.json')).view, { projects: { now: N } });
  vm.runInContext('vvData = vvAdapt(__raw); vvVid = 1; onbState = { vid: 1 }; vvSend = (m) => sendPrimary(m);', C);
  const h = vm.runInContext('vvProj(vvData)', C), I = vm.runInContext('onbSelfFoodInputs({})', C), btn = h.includes('data-vv="bring"'), q = N[0].need.find((z) => z.res === 'wood');
  if (btn) vm.runInContext("vvOnClick({ target: { closest: () => ({ dataset: { vv: 'bring', i: '0' } }) } })", C);
  const m = sent.find((z) => z.type === 'village_site_give'), vil = { _site: { stage: ST, mat: Object.assign({}, mat) }, econ: { storage: { stone: 5, wood: 5 } } };
  const g = m ? V.playerSiteGive(vil, { wood: 40, stone: 40 }, m.want, (it, n) => n) : null;
  return { have: q.have, fill: q.fill, btn, show: (h.replace(/<[^>]*>/g, '').match(/나무 [\d.]+\/[\d.]+/) || [''])[0], done: h.includes('다 챙김'), card: !!I.vvNeed, cardHave: I.vvNeed ? I.vvNeed.have : null, lack: I.vvLack.length, sent: m ? m.want.wood | 0 : 0, ok: !!(g && g.ok), full: !!(g && g.done) };
}
const rest = Object.fromEntries(Object.keys(NEED).filter((k) => k !== 'wood').map((k) => [k, NEED[k]]));
const win = (w) => ({ last: screen(w, Object.assign({}, rest, { wood: W - 0.004 })), half: screen(w, Object.assign({}, rest, { wood: W - 2.5 })), full: screen(w, Object.assign({}, rest, { wood: W })), old: screen(w, Object.assign({}, rest, { wood: W - 2 }), true), oldLast: screen(w, Object.assign({}, rest, { wood: W - 0.004 }), true) });

// ② ── `test-t2435-hut-trip` 의 vm 손님(같은 표 · 같은 자)을 빌린다
const TT = rd('scripts/test-t2435-hut-trip.js'), M = { exports: {} };
new Function('require', '__dirname', 'module', TT.slice(0, TT.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, around, P, bagKg, mulOf, slow, S32 };')((p) => (p.startsWith('./') ? require(path.join(__dirname, p)) : require(p)), __dirname, M);
const H = M.exports, S32 = H.S32;
const LAST2 = (o) => H.G0(Object.assign({ stage: 2, tools: ['axe', 'pickaxe'], bag: { rafter: 6, fiber: 3 }, hunger: 71, drain: 0.049, me: H.P(0, -224) }, o));   // 봄 임업1 갈대 앞(서까래 여섯 · 풀 셋 · 배고픔 71)
const brief = (q) => ({ ahead: q.ahead, noun: q.noun, item: q.item });
function straw(src) {
  const C = H.client(src), r = {};
  const reed = (kg, x) => { const G = LAST2(); G.rest = kg - H.bagKg(G.bag); H.around(C, G.me, null, null, 0); return C.plan(G, Object.assign({ winterOff: true }, x)); };
  r.reed = [30, 47.7, 64].map((kg) => [kg, +H.mulOf(kg).toFixed(3), reed(kg).ahead]); r.reedT = brief(reed(47.7)); r.hungry = reed(47.7, { hunger: 20 }).ahead;
  //   덤불 n 그루(물가 없음) — 칸이 자연물 여럿을 물으면 가까운 차례로 준다(종전 칸은 하나만 묻는다)
  const bushAt = (me, n) => [...Array(n).keys()].map((i) => ({ x: me.x + (2 + i) * S32, y: me.y, res: 'berry_bush', type: 'berry_bush' }));
  const bush = (n, x) => { const G = LAST2({ me: H.P(0, -90) }), B = bushAt(G.me, n); C.clear(); return brief(C.plan(G, Object.assign({ nearRes: (t, o) => { if (t.indexOf('berry_bush') < 0) return o && o.many ? [] : null; const L = B.map((q) => Object.assign({ d: Math.hypot(q.x - G.me.x, q.y - G.me.y) / S32 }, q)); return o && o.many ? L.slice(0, o.many) : L[0] || null; } }, x))); };
  r.bush = bush(12); r.few = bush(3); r.no = bush(0); r.snow = bush(12, { winterOff: true });
  //   걷기 — 덤불 하나에 풀 하나씩 베며 열다섯까지: 다 벨 때까지 한 번도 집터로 안 돌린다
  { const G = LAST2({ me: H.P(0, -90), bag: { rafter: 6, fiber: 0 } }); let B = bushAt(G.me, 22), turn = 0, i = 0; const near = (t, o) => { if (t.indexOf('berry_bush') < 0) return o && o.many ? [] : null; const L = B.map((q) => Object.assign({ d: Math.hypot(q.x - G.me.x, q.y - G.me.y) / S32 }, q)).sort((a, b) => a.d - b.d); return o && o.many ? L.slice(0, o.many) : L[0] || null; };
    C.clear(); for (; i < 40; i++) { const q = C.plan(G, { nearRes: near }); if (/제작 창에서 이엉/.test(q.t)) break; const k = near(['berry_bush']); if (q.noun === '움집터') { turn++; break; } G.me = { x: k.x, y: k.y }; B = B.filter((z) => z.x !== k.x); G.bag.fiber++; } r.walk = { turn, fiber: G.bag.fiber }; }
  //   드문드문 — 스물다섯 걸음마다 하나 · 마흔 걸음까지만 보임(여름 임업1 판: 한 번에 두셋만 보여 풀 셋에서 돌아갔다가 다시 나옴)
  { const G = LAST2({ me: H.P(0, -90), bag: { rafter: 6, fiber: 0 } }); let B = [...Array(20).keys()].map((i) => ({ x: G.me.x - (i + 1) * 25 * S32, y: G.me.y + (i % 2) * 5 * S32, res: 'berry_bush', type: 'berry_bush' })), turn = 0;
    const near = (t, o) => { if (t.indexOf('berry_bush') < 0) return o && o.many ? [] : null; const L = B.map((q) => Object.assign({ d: Math.hypot(q.x - G.me.x, q.y - G.me.y) / S32 }, q)).filter((q) => q.d <= 40).sort((a, b) => a.d - b.d); return o && o.many ? L.slice(0, o.many) : L[0] || null; };
    C.clear(); for (let i = 0; i < 40; i++) { const q = C.plan(G, { nearRes: near }); if (/제작 창에서 이엉/.test(q.t)) break; if (q.noun === '움집터') { turn++; break; } const k = near(['berry_bush']); G.me = { x: k.x, y: k.y }; B = B.filter((z) => z.x !== k.x); G.bag.fiber++; } r.thin = { turn, fiber: G.bag.fiber }; }
  //   칸이 어디로 다녀야 하나 셈이 덤불을 하나씩 세나 — 가까운 덤불 하나 뒤로 나머지가 멀면(걸음 합이 집터 곁 갈대보다 길면) 안 말한다
  { const G = LAST2({ me: H.P(0, -90) }), B = [{ x: G.me.x + S32, y: G.me.y }].concat([...Array(11).keys()].map((i) => ({ x: G.me.x + (i % 2 ? -1 : 1) * 150 * S32, y: G.me.y - i * S32 }))).map((q) => Object.assign(q, { res: 'berry_bush', type: 'berry_bush' })); C.clear(); C.put('reed', H.P(4, 0)); C.note(H.G0({ me: H.P(1, 0) })); C.clear(true);
    r.far = brief(C.plan(G, { nearRes: (t, o) => { if (t.indexOf('berry_bush') < 0) return o && o.many ? [] : null; const L = B.map((q) => Object.assign({ d: Math.hypot(q.x - G.me.x, q.y - G.me.y) / S32 }, q)).sort((a, b) => a.d - b.d); return o && o.many ? L.slice(0, o.many) : L[0]; } })); }
  r.wood = H.slow(src);
  return r;
}

// ③ ── 겨울 어촌1: 마을에서 200걸음 밖 · 앞날 들은 것은 구리뿐 · 곡괭이 없음
const VVJ = (() => { const i = WSRC.indexOf('function vvJosa('); return WSRC.slice(i, WSRC.indexOf('\n}\n', i) + 3); })();
function winter(src) {
  const me = { x: 32016, y: 32016 }, VIL = { x: me.x - 200 * 32, y: me.y, name: '어촌1' }, X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: me, localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  const KO = { wood: '나무', tree: '나무', crucian: '붕어', ore_copper: '구리 광석', twig: '잔가지', stone: '돌' }, row = (item) => ({ item, remain: 1, qty: 1, rewQty: 3, rewItem: 'food', rewN: 3, give: [item] }), ORE = row('ore_copper'), FISH = row('crucian');
  const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' }, mine: { ok: ['pickaxe'], make: 'pickaxe', act: '광석을 캘' } } }, tl = (...L) => L.map((t) => ({ id: t, type: t, d: 9 }));
  const plan = (rows, day, heard, o) => { o = o || {}; const near = !!o.near;
    X.__I = Object.assign({ state: Object.assign({ vid: 1, contrib: 0, need: 3 }, o.state), greet: { vid: 1, lines: ['', '', ''], quest: { item: rows[0].item, remain: 1 } }, nearVid: near ? 1 : null, me: near ? { x: VIL.x, y: VIL.y } : me, off: { x: 0, y: 0 }, anchor: (v) => (v === 1 ? VIL : null), itemKo: (k) => KO[k] || k, words: () => '서쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: { pickaxe: { label: '곡괭이', cost: { wood: 3 } } }, bldRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 70, fed: true, bag: { food: 3, crucian: 9 },
      nearRes: () => ({ x: me.x + 320, y: me.y, d: 320, type: 'tree' }), boardFood: () => null, fishWater: () => ({ adj: true }), winterOff: true, day: true, homeOwn: false, vvOpenFor: 1, tools: tl('axe', 'crude_rod'), held: 'axe', heard: { day, of: { 1: { day: heard, no: 0 } } }, vvLack: [], vvNeed: null, boards: (v) => (v === 1 ? { rows, nbr: [], at: 10 } : null),
      reach: (k, it) => (k === 'ores' ? { ok: true, item: it, list: { ore_copper: { steps: 60, walk: 1, one: 30, first: 30, dug: 0 } } } : k === 'vein' ? { ok: true, item: it, dir: '남쪽', steps: 60, around: false } : k === 'home' ? { ok: true, item: it, x: me.x, y: me.y, dir: '서쪽', n: 12, steps: 200 } : k === 'food' ? { ok: false } : null) }, o.I);
    const p = vm.runInContext('onbNextPlan(__I)', X) || {}; return { i: p.item, k: p.qItem || null, d: !!p.deliver, again: !!p.askAgain, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  return { same: plan([ORE], 320, 320), again: plan([ORE], 321, 320), in: plan([ORE], 321, 320, { near: true }), fish: plan([ORE, FISH], 321, 321), give: plan([ORE, FISH], 321, 321, { near: true }),
    pick: plan([ORE], 321, 320, { I: { tools: tl('axe', 'pickaxe') } }), hungry: plan([ORE], 321, 320, { I: { bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, hunger: 46 } }), trip: plan([ORE], 321, 320, { I: { trip: { vid: 2, name: '나', item: 'wood', n: 5, t: 5 } } }), open: plan([ORE], 321, 320, { state: { lotOk: true, lot: { x: 9000, y: me.y, r: 160 } } }) };
}
const T = {
  a: (r) => r.last.have === W && r.last.fill === 1 && r.last.card && r.last.btn && r.last.sent === 1 && r.last.ok && r.last.full && !r.last.done,
  a2: (r) => r.last.show === `나무 ${+(W - 0.01).toFixed(2)}/${W}` && r.last.cardHave === +(W - 0.01).toFixed(2) && r.half.show === `나무 ${+(W - 2.5).toFixed(2)}/${W}`,
  a3: (r) => !r.full.btn && r.full.done && !r.full.card && !r.full.lack && r.full.show === `나무 ${W}/${W}` && r.half.btn && r.half.ok && r.half.full && r.old.btn && !r.oldLast.btn && r.oldLast.done && !r.oldLast.card,
  b: (r) => r.reed.every((q) => q[2]) && r.reedT.noun === '갈대 물가' && !r.hungry,
  c: (r) => r.bush.ahead && r.bush.noun !== '움집터' && r.few.ahead && !r.no.ahead && !r.snow.ahead && r.walk.turn === 0 && r.walk.fiber >= 12 && r.thin.turn === 0 && r.thin.fiber >= 12,
  c2: (r) => !r.far.ahead,
  d: (r) => r.wood.n > 0 && r.wood.on === 0 && r.wood.freeOn === r.wood.free,
  e: (r) => !r.same.again && r.again.again && r.in.again && r.fish.k === 'crucian' && r.give.k === 'crucian' && r.give.d,
  f: (r) => ['pick', 'hungry', 'trip', 'open'].every((k) => r[k].i && !r[k].again),
};
const A = win(WSRC), B = straw(LSRC), C3 = winter(LSRC);
console.log('\n=== 집 짓기 안내 셋 (T2454) ===');
ok(T.a(A), `① 나무 ${W - 0.004}/${W} — 칸이 보태라 하면 창에 단추가 있고 · 하나를 보내고 · 서버가 받아 단계가 참`, J(A.last));
ok(T.a2(A), '① 아직 모자라면 다 찬 수로 안 보임(창 · 칸 같은 수)', J([A.last.show, A.last.cardHave, A.half.show]));
ok(T.a3(A), '① 찼으면 단추 없음 · 많이 모자라면 종전대로 · `fill` 이 없는 서버는 종전 셈', J([A.full, A.old.btn, A.oldLast.btn]));
ok(T.b(B), '② 봄 임업1 — 짐이 무거워도 갈대 앞에서 이엉 풀까지 · 허기가 낮으면 종전대로 돌아감', J([B.reed, B.reedT, B.hungry]));
ok(T.c(B), '② 여름 임업1 — 물가가 없으면 덤불을 센다 · 셋만 보여도 · 안 보이거나 겨울이면 종전 · 드문드문해도 걷다가 안 뒤집힘', J([B.bush.ahead, B.few.ahead, B.no.ahead, B.snow.ahead, B.walk, B.thin]));
ok(T.c2(B), '② 덤불 하나에 풀 하나 — 나머지가 멀고 터 곁에 갈대가 있으면 돌아감', J(B.far));
ok(T.d(B), '② 나무 · 돌 묶음의 0.6 규칙은 종전', J(B.wood));
ok(T.e(C3), '③ 겨울 어촌1 — 날이 바뀌면 곡괭이 재료 앞에서 다시 듣고 · 붕어 부탁이 걸렸으면 그것부터 · 마을에 서면 낸다', J([C3.same.i, C3.again.i, C3.fish.i, C3.give.i]));
ok(T.f(C3), '③ 곡괭이가 있거나 · 배고프거나 · 이웃 길 위거나 · 문이 열렸으면 종전', J(['pick', 'hungry', 'trip', 'open'].map((k) => C3[k].i)));

console.log('\n미끼');
const bait = (src, a, b, f, t) => { const s = LB.swap(src, a, b); let red = false; if (s.n === 1) red = !t(f(s.src)); return { n: s.n, red }; };
const LB0 = 'lowOf(c, r) < Math.min(ONB_HUT_SLOW, zero.low)';
const b1 = bait(WSRC, 'const vvLacks = (n) => (n.fill >= 0 ? n.fill >= 1 : n.have < n.need);', 'const vvLacks = (n) => n.have < n.need;', win, T.a), b2 = bait(WSRC, "vvHave = (n) => (vvLacks(n) && n.have >= n.need", 'vvHave = (n) => (false', win, T.a2);
const b3 = bait(LSRC, LB0, 'r.low < Math.min(ONB_HUT_SLOW, zero.low)', straw, T.b), b4 = bait(LSRC, 'if (Array.isArray(B) && B.length) {', 'if (false) {', straw, T.c), b5 = bait(LSRC, "&& !onbToolHas(I, ['pickaxe'], false)) { const aa", '&& false) { const aa', winter, T.e), b6 = bait(LSRC, 'const Z = B.map((q) => Object.assign({ one: true }, q))', 'const Z = B.map((q) => Object.assign({}, q))', straw, T.c2);
ok(b1.n === 1 && b1.red, '미끼 ㉠ 단추를 반올림한 수로 셈 → ① 빨강 — 바꾼 자리 1곳', b1.n);
ok(b2.n === 1 && b2.red, '미끼 ㉡ 보일 수를 그대로 → ① 빨강 — 바꾼 자리 1곳', b2.n);
ok(b3.n === 1 && b3.red, '미끼 ㉢ 0.6 규칙을 풀에도 → ② 빨강 — 바꾼 자리 1곳', b3.n);
ok(b4.n === 1 && b4.red, '미끼 ㉣ 덤불을 안 셈 → ② 빨강 — 바꾼 자리 1곳', b4.n);
ok(b5.n === 1 && b5.red, '미끼 ㉤ 다시 듣기를 뺌 → ③ 빨강 — 바꾼 자리 1곳', b5.n);
ok(b6.n === 1 && b6.red, '미끼 ㉥ 덤불 하나에서 풀이 끝없이 나온다고 셈 → ② 빨강 — 바꾼 자리 1곳', b6.n);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
