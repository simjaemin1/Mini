#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2365-guest-stalls2.js — 손님 남은 멈춤 넷: 나무 길 · 캐던 칸 · 움집 뒤 다음 걸음 · 먼 버섯밭 (T2365) ===
// ★왜 [지시 T2365 · T2358 · T2360 표] 보이는 나무가 물 건너면 칸이 "조금 걸어 보십시오"만 3분 · 57/60 에서 떠난 손님이 딴 칸에서 1/60 부터 다시 캠 ·
//   "간이 움집을 다 지었습니다"에서 4.8분 · 1,191걸음 밖 버섯밭이 "보이는 먹을 것".
// 클라 칸(vm · 제품 글자 그대로):
//   ① 나무 — 물 건너 · 안 보임 → 서버 길(쪽 · 걸음) · 끝 칸이면 "바로 곁" | 곧게 닿음 → 그 나무 · 답 앞 · 둘레 밖 → 종전 글
//      없다고 옴 → 나무가 안 드는 다음 부탁(앞에 한 줄) · 부탁이 그것뿐이면 "다른 부탁을 보십시오" · 터 값은 돌 먼저 · 불은 그 뒤 차례
//   ② 캐던 칸 답(`dig`) → 쪽 · 걸음 뒤에 "전에 캐던 자리"
//   ③ 움집 완공 글 — 30초 동안 · 뒤엔 다음 할 일(다시 터파기 · 빈터 말 0) · 새로 들어와도 다시 안 섬 · 딴 사람은 섬 · 멀리 가 건물이 내려져도 지은 집으로 앎 · 헐리면 잊음
//   ⑦ 물 — 가장 가까운 본 물이 절벽 너머면 서버가 답한 걸어서 닿는 물 · 곧게 닿거나 답이 없으면 종전 | 답의 끝 칸에 이미 섰으면 새 답 앞에도 "여기"
//   ④ 먹을 것 — 그리기 상자(`__resViewR`) 안 것만 "보이는 것" · 밖이면 서버 길로만 · 답이 없으면 안 이끎 · 나무 같은 딴 자연물은 종전
// 존 아이(새 세계):
//   ⑤ 나무 물음 — 마을 여덟: 답의 끝 칸에 서면 E 가 고르는 것이 나무 · 그 칸에서 다시 물으면 `here` · 마을 사람은 물음 안 듦
//      잠든 청크 — 손님 둘레 5×5 만 켠 채 물은 답 = 넓게 켠 뒤 물은 답(가을 손님이 "없습니다"라는 틀린 말로 2분 선 두 자리)
//   ⑥ 캐다 만 칸 — 가장 가까운 칸이 아니어도 그 칸 · 타 수 실림 | 딴 광물 · 타 수 0 · 딴 손님 · 길 없음 → 종전 답
// 미끼: ㉠ 나무 길 글을 뺌 → ① · ㉡ 다음 부탁으로 넘기기를 뺌 → ① 없음 · ㉢ 움집 글을 늘 냄 → ③ · ㉣ 그리기 상자 가름을 뺌 → ④ · ㉤ E 가 고르는 것을 안 봄 → ⑤ · ㉥ 캐다 만 칸을 안 봄 → ⑥ · ㉦ 못 가는 칸에서 안 물러남 → ⑥ 길 없음 · ㉧ 잠든 청크 나무를 안 봄 → ⑤ · ㉨ 절벽 가름을 뺌 → ⑦
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm');
const { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), ZFILE = path.join(ROOT, 'server', 'zone.js');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ZB = {
  e: ["if (!r || r.type !== 'tree' || _t2262Known(x, y) == null || _t2304WetAdj(x, y)) return null;", 'if (!r) return [tx, ty];'],
  f: ["const dig = kind === 'vein' ? _t2365DigCell(p, item) : null;", 'const dig = null;'],
  g: ['if (q.near && !q.S.res && !q.past) {', 'if (false) {'],   // ★[T2366] 물러나는 줄이 옮겨감
  h: ['    if (!activeChunkKeys.has(ck)) {\n      const g =', '    if (false) {\n      const g ='],
};

// ── 존 아이 ─────────────────────────────────────────────────────────────────
async function child(arm) {
  const TMP = path.join(require('./lib-tmp').dir('t2365'), `w-${arm}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39965)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  if (arm !== 'on') {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of arm.split('').map((k) => ZB[k])) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ err: 'bait ' + a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE); console.log = _l;
  const H = Zone.__testBind(), SV = H.SimVillages, T = require(path.join(ROOT, 'server/terrain.js')), C = (t) => t * 32 + 16, out = {}, got = [];
  const mk = (id) => ({ playerId: id, id, name: id, x: 0, y: 0, isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: {}, toolItems: [], ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } });
  const g = mk('t2365'), g2 = mk('t2365b'); H.players.set('s1', g); H.players.set('s2', g2);
  const hold = (p, type) => { p.toolItems = [{ id: 'q', type, d: 1000, max: 1000 }]; p.equippedTool = 'q'; p.equipped = 'q'; };
  const ask = (p, kind, item, x, y) => { p.x = x; p.y = y; H._t2262Last.delete(p.playerId + '|' + kind); const n0 = got.length; H._t2262Ask(p, item ? { kind, item } : { kind }); const inQ = H._t2262Q.length; for (let t = 0; t < 400000 && H._t2262Q.length; t++) H._t2262Tick(50); return { inQ, a: got.slice(n0).filter((m) => m.type === 'reach_hint').pop() || null }; };
  try {
    const V = SV.clientVillages() || [], pick = [V.find((v) => v.name === '어촌1'), V.find((v) => v.name === '광산4')].concat(V.slice(0, 8)).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 8);
    hold(g, 'crude_axe');
    // ⑤ 잠든 청크 — 다른 자리를 켜기 전에 먼저(광산4 · 어촌1 에서 손님이 섰던 자리)
    out.sleep = [[41161, 41847], [41514, 75511]].map(([x, y]) => {
      const at = (a) => a && [a.ok, a.ex, a.ey, a.steps];
      H._t2182Wake(x, y); const cut = [...H.resources.values()].filter((r) => r.type === 'tree' && r.hp > 0).map((r) => [r, r.hp]); for (const [r] of cut) r.hp = 0;   // 산 세계처럼 켜진 둘레의 나무를 다 벤 셈
      const a = at(ask(g, 'tree', null, x, y).a);
      for (let dx = -5120; dx <= 5120; dx += 1024) for (let dy = -5120; dy <= 5120; dy += 1024) H._t2182Wake(x + dx, y + dy);
      const b = at(ask(g, 'tree', null, x, y).a); for (const [r, h] of cut) r.hp = h;
      return [a, b];
    });
    // ⑤ 나무
    const tr = out.tree = { n: 0, ok: 0, pick: 0, here: 0, rows: [] };
    for (const v of pick) {
      H._t2182Wake(C(v.cx), C(v.cy)); tr.n++;
      const a = ask(g, 'tree', null, C(v.cx), C(v.cy)).a; tr.rows.push([v.name, a && a.ok ? a.steps : a]);
      if (!a || !a.ok) continue; tr.ok++;
      H._t2182Wake(a.ex, a.ey); const q = H._t2208Pick(g, a.ex, a.ey); if (q.best && q.best.type === 'tree') tr.pick++;
      const h = ask(g, 'tree', null, a.ex, a.ey).a; if (h && h.ok && h.here) tr.here++;
    }
    g.isNpc = true; out.npc = ask(g, 'tree', null, g.x, g.y).inQ; g.isNpc = false;
    // ⑥ 캐다 만 칸 — 어촌1 금 광맥: 가까운 칸 A 를 답받고 → 거기서 더 간 칸 B(금 · 답이 그 칸 자리에서 `here` 인 칸)를 몇 타 치고 → 다시 물음
    const gv = pick[0], x0 = C(gv.cx), y0 = C(gv.cy); H._t2182Wake(x0, y0);
    const A = ask(g, 'vein', 'ore_gold', x0, y0).a; out.near = A && { ok: A.ok, steps: A.steps, dig: A.dig || null };
    let B = null; H._t2182Wake(A.ex, A.ey);
    for (let r = 4; r <= 14 && !B; r++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const h = ask(g2, 'vein', 'ore_gold', A.ex + dx * r * 32, A.ey + dy * r * 32).a; if (h && h.ok && h.here) { B = h; break; } }
    out.far = !!B;
    if (B) {
      const key = Math.floor(B.ex / 32) + '_' + Math.floor(B.ey / 32), at = (q) => (q && q.ok ? Math.floor(q.ex / 32) + '_' + Math.floor(q.ey / 32) : null);
      hold(g, 'pickaxe'); g.x = B.ex; g.y = B.ey; for (let i = 0; i < 20; i++) { g._mineT = 0; H.mineOreCell(g); }   // ★[T2366] 다섯 타면 다시 치는 편이 빨라 가장 가까운 칸이 답(상한은 test-t2366 ⑤)
      const d = ask(g, 'vein', 'ore_gold', x0, y0).a; out.dig = { same: at(d) === key, dig: d && d.dig, steps: d && d.steps };
      g.x = B.ex + 32; g._mineT = 0; H.mineOreCell(g); g.x = B.ex; out.near1 = at(ask(g, 'vein', 'ore_gold', x0, y0).a) === key;   // 옆 칸을 한 번 쳐도 많이 캔 칸
      H._t2365Dig.set('t2365', [key]);
      out.other = at(ask(g2, 'vein', 'ore_gold', x0, y0).a) === at(A);                       // 딴 손님
      const t = ask(g, 'vein', 'ore_tin', x0, y0).a; out.mineral = !(t && t.dig);              // 딴 광물
      const rec = H.minedCells.get(key), w = rec.w; rec.w = 0; out.zero = at(ask(g, 'vein', 'ore_gold', x0, y0).a) === at(A); rec.w = w;   // 타 수 0(덩이가 나온 칸)
    }
    // 길 없음 — 부탁 광물이 나지만 디딜 수 없는 칸(바위)에 타 수가 남았다고 적음 → 못 가니 종전 답(가장 가까운 칸)
    out.no = null;
    for (const v of V) for (const m of ['ore_gold', 'ore_silver', 'ore_tin', 'ore_copper', 'iron_ore']) {
      if (out.no) break;
      const vg = H._t2358VeinGoal(m, 1), X = v.cx, Y = v.cy; let bad = null;
      for (let r = 2; r <= 100 && !bad; r += 2) for (let k = -r; k <= r && !bad; k += 2) for (const [p, q] of [[k, -r], [k, r], [-r, k], [r, k]]) if (H.isTerrainBlockedLocal(C(X + p), C(Y + q)) && vg(X + p, Y + q)) { bad = (X + p) + '_' + (Y + q); break; }
      if (!bad) continue;
      H._t2182Wake(C(X), C(Y)); H._t2365Dig.delete('t2365'); const a0 = ask(g, 'vein', m, C(X), C(Y)).a; if (!a0 || !a0.ok) continue;
      H.minedCells.set(bad, { s: 900, t: Date.now(), w: 30, kg: 10 }); H._t2365Dig.set('t2365', [bad]);
      const a1 = ask(g, 'vein', m, C(X), C(Y)).a; out.no = { v: v.name, m, bad, ok: !!(a1 && a1.ok), same: !!(a1 && a1.ex === a0.ex && a1.ey === a0.ey), dig: (a1 && a1.dig) || null };
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 700); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(out) + '\n'); process.exit(0);
}
if (process.argv[2] === '--child') { child(process.argv[3]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();

// ── 클라(vm) ────────────────────────────────────────────────────────────────
function clientRun(src) {
  const CELL = 32, me = { x: 3216, y: 3216 }, store = new Map();
  const CLK = { t: 1e6 }, FDate = class extends Date { static now() { return CLK.t; } };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date: FDate, isFinite, parseFloat, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) }, sendPrimary: () => {}, myPlayerId: 'me' };
  const fresh = () => { vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx); };
  fresh(); Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀', pebble: '자갈', stone: '돌', wood: '나무', rock: '바위', tree: '나무', herb: '약초', herb_bush: '약초밭', ore_gold: '금 광석', pickaxe: '곡괭이', crude_pick: '조잡한 돌괭이', crude_axe: '조잡한 돌도끼' };
  const TC = { bare: { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'], herb: ['herb_bush'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
    verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const RC = { pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const BR = { fire: { _buildType: 'campfire', wood: 3 } };
  const at = (dx, dy) => ({ x: me.x + dx * CELL, y: me.y + dy * CELL }), RH = (a) => (k, it) => (a[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : a[k]);
  const AX = { tools: [{ id: 'a', type: 'crude_axe', d: 9 }, { id: 'p', type: 'crude_pick', d: 9 }], held: 'a' };
  const base = (x) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10,
    foodFx: { food: { hunger: 40 }, berry: { hunger: 6 } }, toolCfg: TC, recipes: RC, bldRecipes: BR, cookRecipes: {}, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, bag: { stone: 5 }, nearRes: () => null, boardFood: () => null, fishWater: () => null, winterOff: false, reach: RH({}), day: false }, AX, x || {});
  const plan = (I) => { Cx.__I = I; const p = vm.runInContext('onbNextPlan(__I)', Cx); if (!p) return { t: '(칸 없음)', p: {} }; return { p, item: p.item, stage: p.stage, tgt: p.target, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const r = {}, TR = { ok: true, dir: '북쪽', steps: 41, around: true, here: false }, NO = { ok: false };
  const seen = (type, x) => (t) => (t.indexOf(type) >= 0 ? Object.assign({ type, d: 160 }, at(5, 0), x) : null);
  // ① 나무
  r.cut = plan(base({ nearRes: seen('tree', { cut: true }), reach: RH({ tree: TR }) }));
  r.unseen = plan(base({ reach: RH({ tree: TR }) }));
  r.here = plan(base({ nearRes: seen('tree', { cut: true }), reach: RH({ tree: Object.assign({}, TR, { here: true }) }) }));
  r.see = plan(base({ nearRes: seen('tree', {}), reach: RH({ tree: TR }) }));
  r.wait = plan(base({ nearRes: seen('tree', { cut: true }) }));
  r.out = plan(base({ nearRes: seen('tree', { cut: true }), reach: RH({ tree: { ok: false, out: true } }) }));
  r.noOnly = plan(base({ nearRes: seen('tree', { cut: true }), reach: RH({ tree: NO }) }));
  const bd = (...q) => () => ({ rows: q.map((i) => ({ item: i, remain: 2, rewQty: 1 })) });
  r.noNext = plan(base({ boards: bd('wood', 'stone'), bag: {}, tools: AX.tools, held: 'p', nearRes: seen('rock', {}), reach: RH({ tree: NO }) }));
  r.woodQ = plan(base({ boards: bd('wood'), bag: {}, reach: RH({ tree: TR }) }));
  const FJ = { state: { vid: 1, lotOk: true, lot: { x: me.x, y: me.y, r: 200 } }, join: { member: { vid: 1 } }, firstJoin: { cost: { wood: 3, stone: 5 } }, inv: { wood: 0, stone: 0 }, bag: {}, tools: AX.tools, held: 'a' };
  r.claimNo = plan(base(Object.assign({}, FJ, { nearRes: seen('rock', {}), reach: RH({ tree: NO }) }))); r.claimGo = plan(base(Object.assign({}, FJ, { reach: RH({ tree: TR }) })));
  const NQ = { greet: { vid: 1, lines: ['', ''], quest: null }, bag: {} };
  r.fireGo = plan(base(Object.assign({}, NQ, { reach: RH({ tree: TR }) }))); r.fireNo = plan(base(Object.assign({}, NQ, { reach: RH({ tree: NO }) })));
  // ② 캐던 칸
  const PK = { tools: [{ id: 'p', type: 'pickaxe', d: 9 }], held: 'p' }, VN = { ok: true, dir: '남쪽', steps: 12, around: false, item: 'ore_gold' };
  r.dig = plan(base(Object.assign({}, PK, { reach: RH({ vein: Object.assign({ dig: { w: 57, need: 60 } }, VN) }) }))); r.digNo = plan(base(Object.assign({}, PK, { reach: RH({ vein: VN }) })));
  // ③ 움집 — 입력의 `hutSaid` · `myHut` 은 제품 함수가 셈한 것
  const MB = new Map([['h1', { type: 'hut', ownerId: 'me' }]]), CN = { buildings: MB, claims: new Map(), meta: { worldOffsetX: 0, worldOffsetY: 0 } };
  const hut = (y) => { Cx.__c = CN; const h = vm.runInContext('(() => { const h = onbMyHut(__c); return { h, s: (typeof onbHutSaid === "function") ? onbHutSaid(h) : false }; })()', Cx);
    const q = plan(base(Object.assign({ firstLot: { cost: {}, stages: { small: [{ label: '①', need: {} }] }, recipes: {} }, myHut: h.h, hutSaid: h.s, homeOwn: h.h, myLot: { inside: true }, myLot9: { inside: true, x: 0, y: 0 } }, FJ, NQ, { state: { vid: 1, lotOk: true, firstDone: y !== 0, lot: { x: me.x, y: me.y, r: 200 } } })));
    Cx.__p = q.p; vm.runInContext("typeof onbHutNote === 'function' && onbHutNote(__p)", Cx); return Object.assign(q, h); };
  r.h0 = hut(); CLK.t += 29000; r.h29 = hut(); CLK.t += 1500; r.h31 = hut(); r.h31b = hut(0);
  MB.delete('h1'); r.hFar = hut(); vm.runInContext("onbHomeGone('h1')", Cx); r.hGone = vm.runInContext('onbMyHut(__c)', Cx); MB.set('h1', { type: 'hut', ownerId: 'me' });
  // 새로 들어옴(같은 브라우저) · 딴 사람
  { const Cy = clientSecond(src, Cx.localStorage, CLK); r.again = Cy('me'); r.other = Cy('you'); }
  // ⑦ 진짜 `onbWaterNear` — 열 칸 동쪽 물 · 네 칸 동쪽 절벽
  const W7 = (cliff, reach) => { vm.runInContext('onbWaterMemo = null', Cx); Cx.isWaterAtAbs = (x) => Math.floor(x / CELL) === 110; Cx.isTerrainBlockedAtAbs = (x) => cliff && Math.floor(x / CELL) === 104; Cx.__cw = { meta: { worldOffsetX: 0, worldOffsetY: 0 } };
    const w = vm.runInContext('onbWaterNear(__cw)', Cx); Cx.isWaterAtAbs = () => false; Cx.isTerrainBlockedAtAbs = () => false; return plan(base({ bodyNeed: { thirst: 2, hunger: 0, cold: 0 }, water: () => w, reach: RH(reach) })); };
  const WT = { water: { ok: true, dir: '남쪽', steps: 22, around: false } };
  r.wCut = W7(true, WT); r.wNo = W7(true, {}); r.wOk = W7(false, WT);
  Cx.sendPrimary = () => {}; Cx.__m = { type: 'reach_hint', kind: 'tree', ok: true, x: me.x - CELL, y: me.y, ex: me.x, ey: me.y, dir: '동쪽', steps: 1 };
  r.end = vm.runInContext("onbReachTake(__m); onbReachGet({ meta: {} }, 'tree')", Cx);
  // ④ 보이는 먹을 것 — 진짜 `onbNearRes`
  const RS = new Map([['m', { type: 'berry_bush', hp: 5, x: me.x + 60 * CELL, y: me.y, r: 10 }], ['t', { type: 'tree', hp: 5, x: me.x + 60 * CELL, y: me.y + 64, r: 10 }]]);
  const c4 = { resources: RS, meta: { worldOffsetX: 0, worldOffsetY: 0 }, claims: new Map(), buildings: new Map() }; Cx.__c4 = c4; Cx.window.__resViewR = 1500;
  const near = (t, o) => { Cx.__a = [t, o]; return vm.runInContext('onbNearRes(__c4, __a[0], __a[1])', Cx); };
  const F = (x, hu, rest) => plan(base(Object.assign({ nearRes: near, bodyNeed: { thirst: 0, hunger: hu, cold: 0 } }, rest ? Object.assign({}, NQ, { toolCfg: TC, bldRecipes: {} }) : {}, x)));
  const FD = { ok: true, res: 'berry_bush', dir: '서쪽', steps: 60, around: false };
  r.f60 = F({ reach: RH({ food: FD }) }, 2); r.f60no = F({ reach: RH({ food: NO }), recipes: {} }, 2); r.r60 = F({ reach: RH({ food: FD }) }, 0, true); r.r60no = F({ reach: RH({ food: NO }) }, 0, true);
  r.tree60 = near(['tree']); RS.get('m').x = me.x + 40 * CELL; r.f40 = F({ reach: RH({ food: FD }) }, 2); r.r40 = F({}, 0, true);
  return r;
}
function clientSecond(src, ls, CLK) { return (who) => { const Cx = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null }, window: {}, conns: new Map(), localStorage: ls, myPlayerId: who, uiCfg: {} }; vm.createContext(Cx); vm.runInContext(src, Cx); return vm.runInContext("typeof onbHutSaid === 'function' ? onbHutSaid(true) : null", Cx); }; }
const WALK = /조금 걸어 보십시오/, DONE = /간이 움집을 다 지었습니다/, NONE = /이 둘레에는 걸어서 닿는 나무가 없습니다\./;
const T = {
  i: (r) => /걸어서 닿는 마실 물은 남쪽으로 22걸음입니다/.test(r.wCut.t) && !r.wCut.tgt,
  a: (r) => /걸어서 닿는 나무는 북쪽으로 돌아 41걸음입니다\.$/.test(r.cut.t) && /걸어서 닿는 나무는 북쪽으로/.test(r.unseen.t) && !WALK.test(r.cut.t),
  b: (r) => /이 둘레에는 걸어서 닿는 나무가 없습니다\. 부탁입니다/.test(r.noNext.t) && r.noNext.p.qItem === 'stone' && !!r.noNext.tgt,
  c: (r) => DONE.test(r.h0.t) && DONE.test(r.h29.t) && !DONE.test(r.h31.t),
  d: (r) => !r.f60.tgt && /걸어서 닿는 덤불은 서쪽으로 60걸음/.test(r.f60.t),
};
console.log('\n=== 손님 남은 멈춤 넷 (T2365) ===');
const R = clientRun(LSRC);
ok(T.a(R), '① 나무가 물 건너 · 안 보임 → 서버가 답한 걸어서 닿는 나무', R.cut.t);
ok(/나무가 바로 곁에 있습니다\.$/.test(R.here.t) && !!R.see.tgt && !/걸어서 닿는/.test(R.see.t), '① 끝 칸이면 바로 곁 · 곧게 닿으면 그 나무', R.here.t);
ok(/곧게 걸어 닿지 않습니다/.test(R.wait.t) && R.out.t === R.wait.t, '① 답 앞 · 둘레 밖 → 종전 글', R.wait.t.slice(-60));
ok(NONE.test(R.noOnly.t) && /다른 부탁을 보십시오\.$/.test(R.noOnly.t) && !WALK.test(R.noOnly.t), '① 없다고 오고 부탁이 그것뿐 → 없다고 · 다른 부탁', R.noOnly.t);
ok(T.b(R), '① 없다고 오면 나무가 안 드는 다음 부탁으로(앞에 한 줄)', R.noNext.t);
ok(/걸어서 닿는 나무는 북쪽으로/.test(R.woodQ.t) && /걸어서 닿는 나무는 북쪽으로/.test(R.claimGo.t) && /걸어서 닿는 나무는 북쪽으로/.test(R.fireGo.t), '① 나무 부탁 · 터 값 · 모닥불도 같은 길', R.claimGo.t);
ok(R.claimNo.p.cItem === 'stone' && NONE.test(R.claimNo.t) && !!R.fireNo.item && R.fireNo.stage !== 'fire' && NONE.test(R.fireNo.t), '① 없으면 터 값은 돌 먼저 · 불은 그 뒤 차례', `${R.claimNo.item} | ${R.fireNo.t}`);
ok(/걸어서 닿는 금 광맥은 남쪽으로 12걸음입니다\. 전에 캐던 자리입니다\(57\/60\)\. 광맥 위에 서서/.test(R.dig.t) && !/캐던/.test(R.digNo.t), '② 캐다 만 칸이면 그렇다고', R.dig.t);
ok(T.c(R), '③ 완공 글은 30초 동안만', `${R.h29.item} → ${R.h31.item}`);
ok([R.h31, R.h31b, R.hFar].every((q) => !DONE.test(q.t) && !/터파기|여기가 빈터|집터/.test(q.t + q.item)), '③ 뒤엔 다음 할 일 — 다시 터파기 · 빈터 말 없음(첫 의뢰 전 · 멀리 가 건물이 내려진 때도)', `${R.h31.item} | ${R.h31b.item} | ${R.hFar.item}`);
ok(R.hGone === false && R.again === true && R.other === false, '③ 헐리면 잊음 · 새로 들어와도 다시 안 섬 · 딴 사람은 섬');
ok(T.d(R), '④ 60걸음 밖(그리기 상자 밖) 덤불 → 곧은 방향이 아니라 서버 길', R.f60.t);
ok(!R.f60no.tgt && /둘레에 보이는 먹을 것이 없습니다/.test(R.f60no.t) && !R.r60.tgt && /걸어서 닿는 덤불은 서쪽으로/.test(R.r60.t) && !R.r60no.p.restFood, '④ 서버도 없다면 안 이끎 · 쉬어 가기 줄도 같음', R.r60.t);
ok(!!R.f40.tgt && !!R.r40.tgt && !!R.tree60, '④ 상자 안은 종전 · 나무는 거리 무관 종전', R.f40.t);
ok(/window\.__resViewR = VIEW_RADIUS;/.test(rd('public/client/34-m-renderloop.js')) && /onbHutNote\(p\)/.test(LSRC) && /I\.hutSaid = onbHutSaid\(I\.myHut\)/.test(LSRC), '③ ④ [이음] 그리기 상자 값 · 움집 글 때');

function run(arm) {
  return new Promise((res) => {
    const c = spawn(process.execPath, ['--experimental-sqlite', __filename, '--child', arm], { cwd: ROOT }); let o = '', e = '';
    c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { e += d; });
    const kill = setTimeout(() => c.kill('SIGKILL'), 900000);
    c.on('close', (rc) => { clearTimeout(kill); try { res(JSON.parse(o.split('\n').filter((l) => l.startsWith('@@')).pop().slice(2))); } catch (x) { res({ err: `rc=${rc} ${e.slice(-300)}` }); } });
  });
}
(async () => {
const O = {}; await Promise.all(['on', 'ef', 'gh'].map(async (a) => { O[a] = await run(a); }));   // 'ef' = 서로 안 겹치는 두 미끼를 한 아이에('gh' 도)
const S = O.on, t = S.tree || {};
const TS = { e: (o) => { const q = o.tree || {}; return q.ok >= 5 && q.pick === q.ok; }, f: (o) => !!(o.dig && o.dig.same && o.dig.dig && o.dig.dig.w === 20), g: (o) => !!(o.no && o.no.ok && o.no.same), h: (o) => Array.isArray(o.sleep) && o.sleep.length === 2 && o.sleep.every(([a, b]) => a && a[0] === true && JSON.stringify(a) === JSON.stringify(b)) };
ok(T.i(R) && R.wNo.tgt && R.wOk.tgt && !/걸어서 닿는/.test(R.wOk.t), '⑦ 절벽 너머 물 → 서버 길 · 답이 없거나 곧게 닿으면 종전', R.wCut.t);
ok(!!(R.end && R.end.here), '⑦ 답의 끝 칸에 이미 섰으면 "여기"', JSON.stringify(R.end && R.end.here));
ok(!S.err, '[전제] 존 아이가 다 돌았다', S.err);
ok(TS.e(S) && t.here === t.ok && S.npc === 0, '⑤ 답의 끝 칸에 서면 E 가 나무를 고름 · 다시 물으면 "여기" · 마을 사람은 물음 안 듦', JSON.stringify(t));
ok(TS.h(S), '⑤ 잠든 청크의 나무도 앎 — 둘레만 켠 답 = 넓게 켠 답', JSON.stringify(S.sleep));
ok(S.near && S.near.ok && !S.near.dig && TS.f(S), '⑥ 캐다 만 칸을 먼저 답함 · 타 수', JSON.stringify([S.near, S.dig]));
ok(S.near1 === true, '⑥ 옆 칸을 한 번 쳐도 많이 캔 칸을 답함(두 칸을 안 오감)', S.near1);
ok(S.other === true && S.mineral === true && S.zero === true, '⑥ 딴 손님 · 딴 광물 · 덩이가 나온 칸 → 종전 답', JSON.stringify([S.other, S.mineral, S.zero]));
ok(TS.g(S) && !S.no.dig, '⑥ 캐다 만 칸에 못 가면 가장 가까운 칸', JSON.stringify(S.no));

console.log('\n미끼');
const CB = {
  a: ['const tt = onbReachTxt(I, ONB_REACH_TREE, noun); if (tt) return tt;', ''],
  b: ['  if (q && !q.noTree && !q.noWay) {', '  if (false) {'],
  c: ['    if (I.hutSaid) return null;', ''],
  i: ['{ r.cut = true; break; }', '{ break; }'],
  d: ['    if (vr > 0 && (Math.abs(x - me.x)', '    if (false && (Math.abs(x - me.x)'],
};
const bait = (k) => { const n = LB.count(LSRC, CB[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(CB[k][0]).join(CB[k][1]))); } catch (e) { red = false; } } return { n, red }; };
const ZSRC = rd('server/zone.js'), zb = (k) => { const n = LB.count(ZSRC, ZB[k][0]), o = n === 1 ? ((k === 'g' || k === 'h') ? O.gh : O.ef) : { err: 'n' }; return { n, red: !o.err && !TS[k](o), e: o.err || '' }; };
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = zb('e'), bf = zb('f'), bg = zb('g'), bh = zb('h'), bi = bait('i');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 나무 길 글을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 다음 부탁으로 안 넘김 → ① 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 완공 글을 늘 냄 → ③ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 그리기 상자 가름을 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ E 가 고르는 것을 안 봄 → ⑤ 빨강 — 바꾼 자리 1곳', `${be.n} ${be.e}`);
ok(bf.n === 1 && bf.red, '미끼 ㉥ 캐다 만 칸을 안 봄 → ⑥ 빨강 — 바꾼 자리 1곳', `${bf.n} ${bf.e}`);
ok(bg.n === 1 && bg.red, '미끼 ㉦ 못 가는 칸에서 안 물러남 → ⑥ 빨강 — 바꾼 자리 1곳', `${bg.n} ${bg.e}`);
ok(bh.n === 1 && bh.red, '미끼 ㉧ 잠든 청크 나무를 안 봄 → ⑤ 빨강 — 바꾼 자리 1곳', `${bh.n} ${bh.e}`);
ok(bi.n === 1 && bi.red, '미끼 ㉨ 절벽 가름을 뺌 → ⑦ 빨강 — 바꾼 자리 1곳', `${bi.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
})();
