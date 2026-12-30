#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2461-leg-end.js — 길 답이 낱말로 겨눈 칸을 같이 싣는다 · 되돌아 나오는 길 · 좁은 틈에서 안 맴돈다 · 광석 부탁이 걸릴 분을 말한다 (T2461) ===
// ★왜 [지시 T2461 · 보고/T2459 6절] 이웃 마을 길 · 돌아가는 길의 답은 쪽 낱말뿐이라 화면이 말한 쪽을 67° 까지 붙들었고, 말대로만 걸으면 마을 어귀(길이 되돌아 나오는 곳)에서 두 칸을 끝없이 오가는 이웃 길이 겨울에 여덟이었다.
//   광석 부탁은 걸릴 분으로 고르면서도 말은 안 해 4분짜리 구리와 55분짜리 은이 같은 글이었다.
// 존 아이(진짜 칸 물음 + 화면의 붙들기 `onbReachTake` · 손 = 말한 낱말의 한가운데로만 걷는다):
//   ① 되돌아 나오는 이웃 길 · 좁은 틈(1716, 2721)을 지나는 길 — 말대로 걸어 끝까지 간다 · 맴돌지 않는다 · 되돌림 손잡이 끔(`T2461_LEG_END=0`)은 어귀에서 맴돈다(= 옛 답)
//   ② 겨눈 칸 `leg` — 그 칸의 쪽 = 말한 낱말 · 열두 칸 안 · 곧게 보임 · 끔이면 없음 · 답은 24바이트까지만 는다
//   ③ 물 · 나무 · 물고기 답 — 돌아가거나 끝 칸(`ex`)이 없으면 `leg` · 그 밖은 끔과 글자까지 같음 · 붙든 먼 길(풀) · 붙든 화덕 길도
// 클라 칸(vm · 제품 글자):
//   ④ `leg` 가 실린 돌아가는 답은 참 쪽에서 45° 안으로만 붙든다 · 없으면 종전(낱말만)
//   ⑤ 광석 부탁 머리에 「한 개 얻는 데 보통 n분쯤」 — 분 · 시간 · 곡괭이가 없으면 "곡괭이가 있으면" · 닿는 광맥이 없거나 답 전이면 없음
//   ⑥ 15분 넘는 광석은 물고기 부탁 뒤 · 15분 안이면 앞 · 물고기 갈 길을 못 대면 광석으로
// 미끼: ㉠ 가장 가까운 길 칸에서 앞을 봄(옛 겨눔) → ① · ㉡ 화면이 겨눈 칸을 안 읽음 → ④ · ㉢ 걸릴 분을 뺌 → ⑤ · ㉣ 못 가는 물고기가 광석을 가림 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, DW = require(path.join(ROOT, 'public/dir-word.js'));
const LSRC = rd('public/client/70-lobby.js'), W8 = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => DW.dirWordScreen(Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)));
const ray = (w) => { const a = W8.indexOf(w) * Math.PI / 4, u = Math.sin(a) + Math.cos(a) / 2, v = Math.sin(a) - Math.cos(a) / 2, h = Math.hypot(u, v); return [u / h, v / h]; };
const off = (w, x, y) => { const s = DW.worldToScreen(x, y), d = Math.abs(Math.atan2(s.y, s.x) * 180 / Math.PI - W8.indexOf(w) * 45) % 360; return Math.min(d, 360 - d); };
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
function screen(src, blocked) {   // 화면 한 벌 → 서버 답을 넣으면 칸이 읽을 답
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, parseFloat, URLSearchParams, location: { search: '' }, window: {}, document: { getElementById: () => null }, localStorage: { getItem: () => null, setItem() {} }, uiCfg: { nowWords: { cell: 32, near: 10 } }, conns: new Map([['z', { meta: { worldOffsetX: 0, worldOffsetY: 0 } }]]), primaryZoneId: 'z',
    myAbsPredicted: { x: 0, y: 0 }, sendPrimary() {}, DirWord: DW, CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: blocked || (() => false), isWaterAtAbs: () => false });
  vm.runInContext(src, X); vm.runInContext(VVJ, X);
  X.say = (m) => { X.myAbsPredicted = { x: m.x, y: m.y }; X.__m = Object.assign({ type: 'reach_hint', gap: 1000 }, m); return vm.runInContext('onbReachTake(__m); onbReach[__m.kind]', X); };
  return X;
}
const BAIT_A = ['if (T2461_LEG_END) {', 'if (0) {'];

if (process.env.T2461_CHILD) {
  const arm = process.env.T2461_CHILD, TMP = path.join(require('./lib-tmp').dir('t2461'), `w-${arm}-${process.pid}.db`), out = { bait: 0 }, got = [];
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46610)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
  if (arm === 'off') process.env.T2461_LEG_END = '0'; else delete process.env.T2461_LEG_END;
  const M = require('module'), c0 = M.prototype._compile;
  M.prototype._compile = function (src, f) {
    if (f === ZFILE) { if (arm === 'bait') { const r = LB.swap(src, BAIT_A[0], BAIT_A[1]); out.bait = r.n; src = r.src; }
      src += `\nglobalThis.__z = { clear: _t2262Clear, far: (q, h) => { _t2315GoalOf = () => () => [0, 0]; _t2315Hold.set(q.pid + '|reed', h); return _t2315FromHold(Object.assign({ kind: 'reed', p: q }, q)); }, cook: (p, h) => { _t2304CookGoal = () => new Map([[h.ex * 131072 + h.ey, [0, 0, h.bx, h.by]]]); _t2315Hold.set('k', h); return _t2320CookFromHold(p, 'k'); } };\n`; }
    return c0.call(this, src, f);
  };
  console.log = console.warn = console.error = () => {};
  const H = require(ZFILE).__testBind(), SV = H.SimVillages, Z = globalThis.__z, C = (t) => t * 32 + 16, F = Math.floor, blk = (x, y) => H.isTerrainBlockedLocal(x, y);
  const g = { pid: 's1', playerId: 'q', id: 'q', name: 'q', x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } };
  H.players.set('s1', g);
  const ask = (kind, item) => { H._t2262Last.clear(); const n = got.length; H._t2262Ask(g, item ? { kind, item } : { kind }); for (let t = 0; t < 4e5 && H._t2262Q.length; t++) H._t2262Tick(50); return got.slice(n).filter((m) => m.type === 'reach_hint').pop() || null; };
  const line = (P) => { const L = [P[0]]; for (let i = 1; i < P.length; i++) while (L[L.length - 1][0] !== P[i][0] || L[L.length - 1][1] !== P[i][1]) { const [x, y] = L[L.length - 1]; L.push([x + Math.sign(P[i][0] - x), y + Math.sign(P[i][1] - y)]); } return L; };
  const walk = (item, cells, dx = 0, dy = 0) => {   // 말한 낱말로만 걷는 손 — 막히면 한 축으로 미끄러진다
    SV.t2394Route = () => ({ cells, len: cells.length }); const X = screen(LSRC, blk), end = cells[cells.length - 1], o = { n: 0, bad: 0, far: 0, none: 0, size: 0, dev: 0, legs: 0, back: 0 }, seen = []; let still = 0;
    g.x = C(cells[0][0]) + dx; g.y = C(cells[0][1]) + dy;
    for (; o.n < cells.length * 2 + 20; o.n++) {
      if (Math.max(Math.abs(F(g.x / 32) - end[0]), Math.abs(F(g.y / 32) - end[1])) <= 2) { o.ok = true; break; }
      const m = ask('trip', item); if (!m || !m.ok || !m.dir) { o.none++; break; }
      o.size = Math.max(o.size, J(m).length - J(Object.assign({}, m, { leg: undefined })).length);
      const a = X.say(m); if (m.leg) { o.legs++; const x = C(F(g.x / 32) + m.leg[0]) - m.x, y = C(F(g.y / 32) + m.leg[1]) - m.y; if (off(m.dir, x, y) > 25) o.bad++; if (Math.max(...m.leg.map(Math.abs)) > 12 || !Z.clear(g.x, g.y, C(F(g.x / 32) + m.leg[0]), C(F(g.y / 32) + m.leg[1]))) o.far++; o.dev = Math.max(o.dev, off(a.dir, x, y)); }
      const k = F(g.x / 32) + ',' + F(g.y / 32); if (seen.length > 1 && seen[seen.length - 2] === k && seen[seen.length - 1] !== k) o.back++; seen.push(k);
      const u = ray(a.dir); let mv = 0; for (let s = 0; s < 4; s++) { const nx = g.x + u[0] * 8, ny = g.y + u[1] * 8; if (!blk(nx, ny)) { g.x = nx; g.y = ny; mv++; } else if (!blk(nx, g.y)) { g.x = nx; mv++; } else if (!blk(g.x, ny)) { g.y = ny; mv++; } }
      if (!mv && ++still > 6) break;
    }
    o.at = [F(g.x / 32), F(g.y / 32)]; return o;
  };
  try {
    const v = SV.clientVillages()[0];
    out.turn = walk('1_2', line([[982, 684], [982, 688], [986, 688], [986, 679], [984, 679], [984, 678], [978, 678], [974, 674], [970, 674], [960, 670], [950, 665]]));   // 겨울 임업5 → 농촌13 교역로의 첫 토막 그대로 — 어귀에서 남으로 나갔다 네 칸 곁으로 되돌아 북으로
    const S = H._t2262Open(C(1723), C(2700), true, 200, (a, b) => (a === 1716 && b === 2736 ? [a, b] : null)); H._t2262Run(S);
    { const G = line([[1730, 2691], [1725, 2696], [1725, 2702], [1723, 2704], [1723, 2706], [1721, 2708], [1721, 2710], [1719, 2712], [1719, 2715], [1716, 2718], [1716, 2729], [1717, 2730], [1717, 2732], [1718, 2734], [1722, 2734], [1726, 2738], [1726, 2746]]), L = []; for (const dx of [-14, -7, 0, 7, 14]) for (const dy of [-12, 0, 12]) L.push(walk('1_3', G, dx, dy)); out.gap = L.reduce((a, q) => ({ ok: a.ok && !!q.ok, stop: a.stop + (q.ok ? 0 : 1), back: Math.max(a.back, q.back), n: a.n + q.n, legs: a.legs + q.legs, bad: a.bad + q.bad, far: a.far + q.far, dev: Math.max(a.dev, q.dev), size: Math.max(a.size, q.size), at: q.ok ? a.at : q.at }), { ok: true, stop: 0, back: 0, n: 0, legs: 0, bad: 0, far: 0, dev: 0, size: 0 }); }   // 겨울 임업3 → 어촌11 교역로 — 한 칸 폭의 틈(1716, 2721)
    // ③
    out.rows = []; for (let i = 0; i < 10; i++) { const a = i * 0.7, r = 10 + i * 9, px = C(F(v.cx + Math.cos(a) * r)), py = C(F(v.cy + Math.sin(a) * r)); if (blk(px, py)) continue; g.x = px; g.y = py; H._t2182Wake(px, py); for (const k of ['water', 'fish', 'tree', 'food']) { const m = ask(k); if (m && m.ok) out.rows.push(Object.assign({ x: px, y: py }, m)); } }
    const P = S.res.path.map((c) => [c[0], c[1]]), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const e = P[P.length - 1], h = { path: P, cum, ex: e[0], ey: e[1], bx: 5, by: 6, bk: '화덕' }, at = { pid: 'z', x: C(P[0][0]), y: C(P[0][1]) };
    out.far = Z.far(at, h); out.cook = Z.cook(at, h);
  } catch (e) { out.err = String((e && e.stack) || e).slice(0, 600); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(out) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (arm) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2461_CHILD: arm }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) }); });
});
function hold(src, leg) {   // ④ 꺾인 돌아가는 길 — 서버 낱말이 옆 쪽으로 바뀐 뒤 참 쪽은 말한 낱말에서 60°
  const X = screen(src), a0 = (4 * 45) * Math.PI / 180, a1 = (4 * 45 + 60) * Math.PI / 180, wv = (a) => { const u = Math.sin(a) + Math.cos(a) / 2, v = Math.sin(a) - Math.cos(a) / 2, h = Math.hypot(u, v); return [u / h, v / h]; };
  const A = (a, x) => { const u = wv(a), c = [Math.round(u[0] * 10), Math.round(u[1] * 10)]; return Object.assign({ kind: 'trip', item: '1_2', ok: true, dir: DW.dirWord(u[0], u[1]), steps: 300, around: true, x, y: 16 }, leg ? { leg: c } : {}); };
  const w0 = X.say(A(a0, 16)).dir, near = X.say(A((4 * 45 + 30) * Math.PI / 180, 16)).dir, far = X.say(A(a1, 16)).dir; return { w0, near, far, now: A(a1, 16).dir };
}
function ask(src, o) {   // ⑤ ⑥ 부탁 칸 하나
  const X = screen(src), KO = { ore_silver: '은 광석', ore_copper: '구리 광석', pickaxe: '곡괭이', fish: '물고기', wood: '나무', stone: '돌', twig: '잔가지', fiber: '풀' }, L = (m) => (m == null ? null : { steps: 40, walk: 0.4, one: m, first: m - 0.4, dug: 0 });
  X.__I = { bag: o.bag || {}, lots: {}, tools: o.pick === false ? [] : [{ id: 'p', type: 'pickaxe', d: 9 }], held: 'p', toolCfg: { bare: { twig: ['bush'], fiber: ['reed'] }, via: {}, verbs: {} }, recipes: { pickaxe: { cost: { wood: 3, stone: 5 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2 } } }, me: { x: 16, y: 16 }, nearVid: 1, anchor: () => ({ x: 16, y: 16, name: '어촌1' }), itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, nearRes: () => null,
    boards: () => ({ rows: Object.keys(o.ask).map((k) => ({ item: k, remain: o.ask[k], rewQty: 1 })) }), fishWater: () => null, foodFx: {}, bodyNeed: {}, cookRecipes: {},
    reach: (k, item) => (k === 'ores' ? (o.list ? { ok: true, item, list: Object.fromEntries(Object.keys(o.list).map((q) => [q, L(o.list[q])])) } : null) : k === 'vein' ? { ok: true, item, dir: '남쪽', steps: 40, around: true } : k === 'fish' || k === 'twig' ? { ok: o.fish !== false, dir: '남쪽', steps: 30, around: false } : null) };
  X.__c = { near: 1, greetVid: 1 }; const p = vm.runInContext('onbQuestPlan(__I, (k) => ({ k }), __c)', X) || {}; return { k: p.qItem, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), no: !!p.noWay };
}
const tm = (src) => [ask(src, { ask: { ore_copper: 1 }, list: { ore_copper: 4 } }), ask(src, { ask: { ore_silver: 1 }, list: { ore_silver: 53 }, pick: false }), ask(src, { ask: { ore_silver: 1 }, list: { ore_silver: 299 } }), ask(src, { ask: { ore_silver: 1 }, list: { ore_silver: null } })].map((q) => (/(곡괭이가 있으면 )?(한|\d+) ?개 얻는 데 보통 [^ ]+쯤/.exec(q.t) || [''])[0]);
const T5 = (a) => J(a) === J(['한 개 얻는 데 보통 4분쯤', '곡괭이가 있으면 한 개 얻는 데 보통 55분쯤', '한 개 얻는 데 보통 5시간쯤', '']);
const od = (src) => [ask(src, { ask: { ore_silver: 1, fish: 1 }, list: { ore_silver: 24 } }), ask(src, { ask: { ore_silver: 1, fish: 1 }, list: { ore_silver: 9 } }), ask(src, { ask: { ore_silver: 1, fish: 1 }, list: { ore_silver: 24 }, fish: false })].map((q) => q.k + (q.no ? '!' : ''));
const T6 = (a) => J(a) === J(['fish', 'ore_silver', 'ore_silver']);
const T1 = (o) => !!(o.turn && o.turn.ok && o.turn.back === 0 && o.gap && o.gap.ok && o.gap.back <= 1);
(async () => {
  const [A, F, B] = await Promise.all(['on', 'off', 'bait'].map(run)); const sh = (o) => J({ turn: o.turn, gap: o.gap });
  ok(!A.err && T1(A), '★① 되돌아 나오는 길 · 좁은 틈 — 말대로 걸어 끝까지 · 맴돌지 않음(틈은 열다섯 자리에서)', A.err || sh(A));
  ok(!F.err && F.turn && !F.turn.ok && F.turn.back > 10 && F.turn.legs === 0, '① 끔 = 어귀에서 맴도는 옛 답', F.err || sh(F));
  if (!A.err && !F.err) {
    ok(['turn', 'gap'].every((k) => A[k].legs === A[k].n && !A[k].bad && !A[k].far && A[k].dev <= 45.01 && A[k].size > 0 && A[k].size <= 24), '★② 겨눈 칸 — 그 쪽 = 낱말 · 열두 칸 안 · 곧게 보임 · 붙든 쪽은 45° 안 · 24바이트까지', J([A.turn.dev, A.gap.dev, A.turn.size]));
    const bare = (m) => J(Object.assign({}, m, { leg: undefined })), leg = A.rows.filter((m) => m.leg), want = (m) => m.around || m.ex == null;
    ok(A.rows.length >= 8 && leg.length > 0 && A.rows.every((m) => !!m.leg === !!(want(m) && m.dir) || (m.leg && !m.dir)) && leg.every((m) => !m.dir || off(m.dir, (Math.floor(m.x / 32) + m.leg[0]) * 32 + 16 - m.x, (Math.floor(m.y / 32) + m.leg[1]) * 32 + 16 - m.y) <= 23), '③ 물 · 나무 · 물고기 · 먹을 것 — 돌아가거나 끝 칸이 없을 때만 실음', `${leg.length}/${A.rows.length}`);
    ok(A.rows.map(bare).join() === F.rows.map(bare).join() && F.rows.every((m) => !m.leg), '③ 그 밖은 끔과 글자까지 같음', F.rows.length);
    ok([A.far, A.cook].every((m) => m && m.around && m.leg && off(m.dir, m.leg[0], m.leg[1]) <= 23) && [F.far, F.cook].every((m) => m && !m.leg), '③ 붙든 먼 길 · 붙든 화덕 길', J([A.far && A.far.leg, A.cook && A.cook.leg]));
  }
  const h = hold(LSRC, true), h0 = hold(LSRC, false);
  ok(h.near === h.w0 && h.far === h.now && h.far !== h.w0, '★④ 겨눈 칸이 실리면 30° 는 붙들고 60° 는 새 쪽', J(h)); ok(h0.near === h0.w0 && h0.far === h0.w0, '④ 없으면 종전(낱말만 — 옆 쪽을 붙듦)', J(h0));
  ok(T5(tm(LSRC)), '★⑤ 걸릴 분을 말함 — 4분 · 55분 · 5시간 · 닿는 광맥 없음', J(tm(LSRC)));
  ok(ask(LSRC, { ask: { ore_copper: 3 }, list: { ore_copper: 4 } }).t.includes('3개 얻는 데 보통 10분쯤') && !/쯤 걸립니다/.test(ask(LSRC, { ask: { ore_copper: 1 }, list: null }).t), '⑤ 여러 개면 다 구하는 분 · 답 전이면 없음');
  ok(T6(od(LSRC)), '★⑥ 24분 은 → 물고기 먼저 · 9분이면 은 · 물고기 길이 없으면 은', J(od(LSRC)));
  console.log('\n미끼');
  ok(!B.err && B.bait === 1 && !T1(B), '미끼 ㉠ 가장 가까운 길 칸에서 앞을 봄(옛 겨눔) → ① 빨강 — 바꾼 자리 1곳', B.err || sh(B));
  { const s = LB.swap(LSRC, 'const G = Array.isArray(m.leg) ?', 'const G = false ?'), b = s.n === 1 ? hold(s.src, true) : null; ok(!!b && b.far === b.w0, '미끼 ㉡ 화면이 겨눈 칸을 안 읽음 → ④ 빨강 — 바꾼 자리 1곳', J(b)); }
  { const s = LB.swap(LSRC, '${pk.t === 3 ? onbOreTime(I, pk.m, r) + onbOrePart(I, r)', '${pk.t === 3 ? onbOrePart(I, r)'), b = s.n === 1 ? tm(s.src) : null; ok(!!b && !T5(b) && b[0] === '', '미끼 ㉢ 걸릴 분을 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', J(b)); }
  { const s = LB.swap(LSRC, 'if (wp && wp.noWay && !(ctx.skip && ctx.skip[k]))', 'if (0)'), b = s.n === 1 ? od(s.src) : null; ok(!!b && !T6(b) && b[2] === 'fish!', '미끼 ㉣ 못 가는 물고기가 광석을 가림 → ⑥ 빨강 — 바꾼 자리 1곳', J(b)); }
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
