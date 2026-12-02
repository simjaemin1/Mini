#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 9   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1533-loot-tools.js — 도적이 빼앗은 도구는 쓴다 · 떠돌이는 석기를 쥐고 온다 · 길목 ↔ 사냥은 한 저울(T1533 · 손잡이 `T1533_LOOT_TOOLS` 끔 기본) ====
//
// ★왜 [지시 T1533 · T1496 회부 2 · 3 · 4 · 5 · ★재민 11-29 판정 93 "그래 나"]
//   약탈 짐에 든 도구가 장물로 식량이 되고 단은 두 해 내내 맨손이었다. 4 ~ 6명 단이 한 번에 수백 개를 받는 것은 몸으로 못 진다.
// 판(운영 함수 그대로 · 사본 0): 더미 싣기 `_t1459Load` → `_t1533Load`(한 kg 의 값 차례 · 싣기 문 `t1104Load` = `_warLootLoad`) · 남은 몫 `t1459Ground` ·
//   닳음 · 사냥 `_t1533Work`(호스트 `t1533Hunt` → `huntTakeAt`) · 떠돌이 `_t1533Wander` · 길목 ↔ 사냥 `_t1533Q` · `_t1533Split` · 약탈 문 `world.onBanditLoot`.
//   꾸민 세계(아이 프로세스 · `test-t1460-den-land` 그 틀): 목촌(200,200 · 사냥터 장부 칸) · 이웃(500,200) · 셋째(650,450) · 깊은 숲(x 300 ~ 480 · y 380 ~ 620).
//   ① 몸이 질 만큼만 — 몸마다 25 kg 이하 · 진 것 + 땅 꾸러미 + 부스러기 = 더미(사라짐 0) · 쓸 도구 → 먹을 것 → 잡화 → 남는 도구 차례 · 굶는 단은 먹을 것을 더 진다(부호)
//      · 비축이 조금 바뀌면 값도 조금(연속)
//   ② 닳음 — 사냥꾼 × econ `DAILY_TOOL_WEAR_PER_OTHER` · 0 에서 멈춘다(새 도구 0) · 0 이면 맨손 등급과 같은 몫
//   ③ 곁 마을 사냥터를 같이 깎는다 — 장부 칸 개체가 준다 · 단 땅 짐승 = 남은 몫 비만큼
//   ④ 떠돌이 석기 — 세계 가운데 값 × 사람(박은 수 0 · 세계가 반이면 반) · 한 사람 한 자루 · 청동 · 철 0
//   ⑤ 길목 ↔ 사냥 — 털어 본 적 없는 단 = 다 길목 · 지난 털이 값이 크면 덜 남는다(부호) · 값이 조금 바뀌면 조금(연속) · 날마다 쌓아 몸 하나치 — 평균 남은 사람 = q · 하루 한 사람씩
//   ⑥ 끔 — 손잡이 끔 · 도구 약탈은 종전 장물(식량 몫) · T1533 셈 칸 0
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): 카드 본문 다섯 ⓐ 다 진다 ⓑ 둔 것이 사라진다 ⓒ 안 닳는다 ⓓ 새로 만들어 준다 ⓔ 끔에서 다르다 ·
//     덧붙임 넷 ⓕ 석기 수를 박는다 ⓖ 청동을 쥐고 온다 ⓗ 사냥이 마을 사냥터를 안 깎는다 ⓘ 길목 · 사냥을 날 수로 가른다(계단).
// 실행: node scripts/test-t1533-loot-tools.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BFILE = path.join(ROOT, 'server', 'bandits.js');
const R = (p) => require(path.join(ROOT, p));
const BAITS = {
  all: { at: ['    const one = { [L.r]: L.q }; S.host.t1104Load(bodies, one);', "    const one = { [L.r]: 0 }; { const p = bodies[0], inv = p.inventory || (p.inventory = {}); inv[L.r] = (+inv[L.r] || 0) + L.q; }   /* 미끼 ⓐ — 몸이 못 질 무게를 다 가져간다 */"] },
  vanish: { at: ['      if (n >= 1 && H.t1459Ground) {', '      if (n >= 1 && H.t1459Ground && !n) {   /* 미끼 ⓑ — 두고 간 것이 사라진다 */'] },
  noWear: { at: ['a.tool = t1; st.wear += t0 - t1;', 'a.tool = t0; st.wear += t0 - t1;   /* 미끼 ⓒ — 도구가 안 닳는다 */'] },
  mint: { at: ['const t0 = +a.tool, t1 = Math.max(0, t0 - h * _t1533Wear());', 'const t0 = +a.tool, t1 = Math.max(1, t0 - h * _t1533Wear());   /* 미끼 ⓓ — 닳아도 하나를 새로 만들어 준다 */'] },
  offDiff: { at: ["String(process.env.T1533_LOOT_TOOLS || '') : '';", "String(process.env.T1533_LOOT_TOOLS || '1') : '';   /* 미끼 ⓔ — 끔에서도 켠 갈래 */"] },
  fixed: { at: ['const W = _t1533Per(), q = sz * W.per, st = _t1533St();', 'const W = _t1533Per(), q = sz * 1, st = _t1533St();   /* 미끼 ⓕ — 석기 수를 박는다 */'] },
  bronze: { at: ['const a = g.arms || (g.arms = {}); a.tool = (+a.tool || 0) + q;', 'const a = g.arms || (g.arms = {}); a.tool = (+a.tool || 0) + q; a.bronze_tool = (+a.bronze_tool || 0) + sz;   /* 미끼 ⓖ — 청동을 쥐고 온다 */'] },
  noTake: { at: ['  const R = H.t1533Hunt(g.camp.cx, g.camp.cy, acc);', '  const R = { vid: 0, took: 0, kills: 0 };   /* 미끼 ⓗ — 사냥이 마을 사냥터를 안 깎는다 */'] },
  step: { at: ['    const q = _t1533Q(g, n, T);', '    const q = (day % 7 === 0) ? n : 0;   /* 미끼 ⓘ — 길목 · 사냥을 날 수로 가른다(계단) */'] },
};
const SZ = 32, DAY_MS = 30000;
const inD = (x, y) => x >= 300 && x <= 480 && y >= 380 && y <= 620;

if (process.argv[2] === '--child') {   // ── 아이 판 ───────────────────────────────────────────────────────────────
  process.env.ENABLE_VILLAGES = '0';
  const Module = require('module');
  const bait = process.argv[3] && process.argv[3] !== '-' ? BAITS[process.argv[3]] : null;
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === BFILE && bait) {
      const n = content.split(bait.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(bait.at[0], bait.at[1]);
    }
    return _c.call(this, content, filename);
  };
  const _log = console.log; console.log = () => {};
  const econ = R('sim/economy-sim'), V = R('server/villages'), B = R('server/bandits'), Wt = R('server/weights'), CAP = R('server/carry').CFG.CAP_KG;
  const players = new Map(), npcs = new Set(), buildings = new Map(), ground = new Map();
  let gid = 1;
  const deps = {
    players, npcs, broadcast: () => {}, buildings, isTerrainBlockedLocal: () => false, moveSpeed: 64, corpseMs: 30 * DAY_MS, deathDrop: () => 0, worldPhase: () => 0.3, dayPhaseRatio: 0.7,
    t1459Ground: (x, y, item, n, kg) => { const id = 'gi' + (gid++); ground.set(id, { x, y, item, n, kg }); return [{ id, kg }]; }, t1459GroundHas: (id) => ground.has(id), t1459GroundLife: 600000,
  };
  const mk = (k, name) => econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: k, name });
  const SPEC = [['목촌', 200, 200, 30], ['이웃', 500, 200, 25], ['셋째', 650, 450, 20]];
  const vils = SPEC.map(([name, cx, cy, k], i) => ({ dbId: i + 1, name, ccx: cx, ccy: cy, econ: mk(k, name), npcPids: [], housesPx: [], _maxRPx: 40 * SZ }));
  const TA = { isBlocked: () => false, forestMult: (x, y) => (inD(x, y) ? 1.5 : 1), isRock: () => false, isWater: () => false, nearestWaterDist: () => 140, isOre: () => false };
  const W = { day: 400, seed: 7, infoRange: 2000, caravans: [] };
  const H = V.__p3Bind({ ready: true, zoneId: 'test', deps, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])),
    world: W, routeCache: new Map(), _route: null, _distCtx: { ta: TA, ZONE: null }, roads: null, epoch: 0, dayMs: DAY_MS, lastGameDay: W.day, bodyExits: new Map(), _bxTickAt: 0, db: { updateBuildingData: () => {} } });
  const host = Object.assign(H.banditHost(), { ta: TA, cellsW: 1000, cellsH: 1000 });
  B._t765Probe.setHost(host, { upsertBanditState: () => {} });
  B._t1039Probe.reset();
  B._t1079Probe.install();
  const P3 = B._t1533Probe, P4 = B._t1404Probe;
  const kgOf = (inv) => { let s = 0; for (const k of Object.keys(inv || {})) s += (+inv[k] || 0) * Wt.kgOfOrDefault(k); return s; };
  const out = { on: P3.ON };
  const DEEP = { cx: 390, cy: 500 };   // 깊은 숲 · 마을 생활권 밖
  // ① 더미 싣기 — 두 사람 · 도구 40 · 먹을 것 30 · 천 20(≈ 96 kg) · 배부른 단(비축 가득) ↔ 굶는 단(비축 0)
  const pile = (gidN, food, n, camp, items) => {
    const g = { id: gidN, camp: Object.assign({}, camp || DEEP), n: n || 2, food, arms: {}, npc1079: [] };
    const bodies = []; for (let i = 0; i < (n || 2); i++) bodies.push({ inventory: {} });
    const P = { id: 9000 + gidN, gid: gidN, cid: 1, x: 100 * SZ, y: 100 * SZ, day: W.day, items: Object.assign({}, items || { tool: 40, food: 30, cloth: 20 }), kg: 0, pick: 0, st: 'walk' };
    const lots = P3.lots(g, Object.assign({}, P.items)).map((L) => ({ r: L.r, q: +L.q.toFixed(4), v: +L.v.toFixed(6) }));
    const g0 = ground.size;
    P3.loadPile(g, P, bodies, W.day);
    const gi = [...ground.values()].slice(g0);
    const carried = {}; for (const b of bodies) for (const k of Object.keys(b.inventory)) carried[k] = (carried[k] || 0) + (+b.inventory[k] || 0);
    const grd = {}; for (const x of gi) grd[x.item] = (grd[x.item] || 0) + x.n;
    return { lots, bodyKg: bodies.map((b) => +kgOf(b.inventory).toFixed(4)), carried, grd, V: g.t1533 ? g.t1533.V : null, lam: P3.lam(g) };
  };
  if (P3.ON) {
    out.fed = pile(51, 120); out.hungry = pile(52, 0);
    const OPEN = { cx: 900, cy: 900 };   // 트인 땅(마을 · 숲 밖) — 도구 쓸 값이 작다 · 한 사람 · 도구 40 · 먹을 것 60
    out.sFed = pile(55, 60, 1, OPEN, { tool: 40, food: 60 }); out.sHungry = pile(56, 0, 1, OPEN, { tool: 40, food: 60 });
    const gA = { id: 53, camp: Object.assign({}, DEEP), n: 2, food: 60, arms: {}, npc1079: [] }, gB = Object.assign({}, gA, { id: 54, food: 60.01 });
    out.cont = { a: P3.lots(gA, { tool: 40, food: 30, cloth: 20 }).map((L) => L.v), b: P3.lots(gB, { tool: 40, food: 30, cloth: 20 }).map((L) => L.v) };
    out.cap = CAP;
  }
  // ② 닳음 — 사냥꾼 셋 · 석기 0.05 · 사흘(마을 사냥터 밖 · 깊은 숲)
  if (P3.ON) {
    const g = { id: 61, camp: Object.assign({}, DEEP), n: 3, food: 50, arms: { tool: 0.05 }, npc1079: [] }, land = P4.land(g);
    const tl = [g.arms.tool];
    for (let d = 0; d < 3; d++) { P3.work(g, { h: 3 }, 3); tl.push(+g.arms.tool.toFixed(6)); }
    const bare = P4.plan({ id: 62, n: 3, npc1079: [], arms: {} }, 3, land), now = P4.plan(g, 3, land);
    out.wear = { tl, rate: P3.wear(), econRate: econ.DAILY_TOOL_WEAR_PER_OTHER, hyNow: now.hy, hyBare: bare.hy };
  }
  // ③ 곁 마을 사냥터 — 목촌 장부 칸(짝수 자리 · 100 마리 열둘) · 부존 비 0.5 · 단(330,200 — 목촌 띠 안) 사냥꾼 둘 · 하루
  if (P3.ON) {
    const vA = vils[0], m = new Map(); for (let i = 0; i < 12; i++) m.set((260 + 2 * i) + ',200', 100);
    vA._gameRich = m; vA._baseGame = 2; vA._gameTot0 = 1200; vA.econ.land.game = 1;
    const sum = () => { let s = 0; for (const x of m.values()) s += x; return s; };
    const g = { id: 71, camp: { cx: 330, cy: 200 }, n: 2, food: 50, arms: {}, npc1079: [] };
    const s0 = sum(); P3.work(g, { h: 2 }, 2); const s1 = sum();
    const L = P3.land(g, { game: 2, wood: 1, fertility: 1, stone: 1, size: 30 });
    out.hunt = { s0, s1, took: vA._t1533Took || 0, gameAfter: L ? L.game : null };
  }
  // ④ 떠돌이 — 세 마을 석기 ÷ 일꾼 0.2 · 0.5 · 0.9 → 반 세계 · 넉넉한 세계(2.0)
  if (P3.ON) {
    const set = (ts) => vils.forEach((v, i) => { v.econ.storage.tool = ts[i]; v.econ._toolDeps = 10; });
    const one = (ts, id) => { set(ts); const g = { id, camp: { cx: 900, cy: 900 }, n: 5, food: 0 }; P3.wander(g, 5, W.day); return { tool: g.arms ? +g.arms.tool || 0 : 0, bronze: g.arms ? +g.arms.bronze_tool || 0 : 0, iron: g.arms ? +g.arms.iron_tool || 0 : 0, per: P3.per() }; };
    out.wander = { base: one([2, 5, 9], 81), half: one([1, 2.5, 4.5], 82), rich: one([20, 20, 20], 83) };
  }
  // ⑤ 길목 ↔ 사냥 — 깊은 숲 단 6명 · 본 통행 5 · 지난 털이 값 V
  if (P3.ON) {
    const g = { id: 91, camp: Object.assign({}, DEEP), n: 6, food: 100, arms: { tool: 6 }, npc1079: [], t1104: { st: 'lurk', key: 'a|b' } };
    Object.defineProperty(g, '_t1404M', { value: new Map([['a|b', 5]]), writable: true, configurable: true, enumerable: false });
    const q = (V) => P3.q(g, 6, { V });
    const Vs = [0, 1, 2, 5, 10, 20, 50, 100, 200, 400];
    out.q = { none: q(null), row: Vs.map((V) => [V, +q(V).toFixed(6)]), eps: [q(20), q(20.001)] };
    const qs = q(20);
    B._t1039Probe.gangs().push(g); g.t1533 = { k: 0, acc: 0, V: 20 };
    const ks = []; for (let d = 1; d <= 210; d++) { P3.split(W.day + d); ks.push(g.t1533.k); }
    out.split = { q: qs, ks };
    B._t1039Probe.gangs().length = 0;
  }
  // ⑥ 약탈 문 — 몸 없는 길목 단(장부)이 도구 8 을 받는다
  {
    const g = { id: 99, camp: { cx: 900, cy: 900 }, n: 3, food: 10, zero: 0, lootN: 0, lastLoot: 0, t1104: { st: 'lurk', carry: null } };
    W.onBanditLoot({ name: '가' }, { name: '나' }, 'tool', 8, W.day, g);
    out.loot = { carry: g.t1104.carry, st: B.stats().t1533 || null, save: !!(B.t1533 && B.t1533().st) };
  }
  console.log = _log;
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모 판 ─────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KN = ['T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1404_RAID_LURK', 'T1460_DEN_LAND', 'T1469_DEN_MOVE', 'T1533_LOOT_TOOLS', 'T521_GANG_ARMS', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND', 'T1459_LIVE',
  'T1078_BANDIT_ALL', 'T1079_BANDIT_CAMP', 'T1104_BANDIT_WALK', 'T1331_BEAST_BODY', 'T1393_HUNT_CHASE', 'BANDIT_FIXTURE', 'VILLAGE_NPC_CAP'];
const child = (knobs, bait) => {
  const env = Object.assign({}, process.env);
  for (const k of KN) delete env[k];
  Object.assign(env, knobs || {});
  const r = spawnSync(process.execPath, [__filename, '--child', bait || '-'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc ${r.status} · ${(r.stderr || '').slice(-400)}` }; }
};
const short = (x) => String(JSON.stringify(x)).slice(0, 520);
const BASE = { T1404_DEN_ROUTE: '1', T1404_GANG_FORAGE: '1', T1404_GANG_SIZE: '1', T1404_RAID_LURK: '1', T1460_DEN_LAND: '1' };
const ON = Object.assign({ T1533_LOOT_TOOLS: '1' }, BASE);
const near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-9 : e);
function rows(bait) {
  const K = { on: child(ON, bait), off: child(BASE, bait) };
  const L = [];
  const err = Object.entries(K).filter(([, o]) => !o || o.err || o.baitErr).map(([k, o]) => k + ':' + ((o && (o.err || o.baitErr)) || 'null'));
  L.push(['0', err.length === 0 && K.on.on === true, '[전제] 두 판이 다 돌았다(켬 · 끔) · 켬 판에서 손잡이가 섰다', err.join(' | ') || short({ on: K.on.on })]);
  const O = K.on || {}, F = O.fed || {}, U = O.hungry || {};
  const sumR = (o, r) => (o && +o[r]) || 0;
  const cons = (X) => ['tool', 'food', 'cloth'].every((r) => { const pile = { tool: 40, food: 30, cloth: 20 }[r]; const c = sumR(X.carried, r), g = sumR(X.grd, r); return c + g <= pile + 1e-6 && pile - c - g < 1 - 1e-9; });
  L.push(['①a', !!F.bodyKg && [F, U].every((X) => X.bodyKg && X.bodyKg.every((k) => k <= O.cap + 1e-6) && X.bodyKg.some((k) => k > O.cap - 1)),
    '①a 몸이 질 만큼만 — 몸마다 `CAP_KG`(25 kg) 이하로 다 찼다(배부른 단 · 굶는 단)', short({ fed: F.bodyKg, hungry: U.bodyKg, cap: O.cap })]);
  L.push(['①b', !!F.carried && cons(F) && cons(U) && sumR(F.grd, 'tool') >= 20,
    '①b 못 진 것은 그 자리 땅에 — 진 것 + 땅 꾸러미 + 부스러기(1 아래) = 더미(사라짐 0) · 도구 스물 넘게 땅에', short({ carried: F.carried, ground: F.grd })]);
  const fl = (F.lots || []).map((x) => x.r), firstTool = F.lots && F.lots[0] && F.lots[0].r === 'tool';
  const idx = (X, r) => (X.lots || []).findIndex((x) => x.r === r);
  L.push(['①c', !!F.lots && firstTool && idx(F, 'food') < idx(F, 'cloth') && F.lots[F.lots.length - 1].r === 'tool' && sumR(F.carried, 'tool') >= 2 - 1e-9,
    '①c 한 kg 의 값 차례 — 배부른 단: 쓸 도구(사냥꾼 자리) → 먹을 것 → 천 → 남는 도구(장물 값)', short({ order: fl, lots: F.lots })]);
  const sF = O.sFed || {}, sU = O.sHungry || {};
  L.push(['①d', !!U.lots && U.lam > F.lam && idx(U, 'food') <= idx(F, 'food') && sumR(U.carried, 'food') >= sumR(F.carried, 'food') - 1e-9 && !!sU.lots && idx(sU, 'food') < idx(sF, 'food') && sumR(sU.carried, 'food') > sumR(sF.carried, 'food') + 1e-6 && sumR(sU.carried, 'tool') < sumR(sF.carried, 'tool'),
    '①d 부호 — 굶는 단은 먹을 것 값이 오른다(λ 굶음 > 배부름) · 먹을 것 차례가 안 내려가고 · 트인 땅 한 사람: 굶으면 먹을 것을 먼저 더 지고 도구를 덜 진다', short({ lamF: F.lam, lamU: U.lam, open: { fed: { order: (sF.lots || []).map((x) => x.r), c: sF.carried }, hungry: { order: (sU.lots || []).map((x) => x.r), c: sU.carried } } })]);
  const C = O.cont || { a: [], b: [] };
  L.push(['①e', C.a.length > 0 && C.a.length === C.b.length && C.a.every((v, i) => Math.abs(v - C.b[i]) <= 1e-3 * Math.max(1, Math.abs(v))),
    '①e 연속 — 비축 60 → 60.01 이면 한 kg 의 값도 천분의 하나 안에서만 바뀐다', short(C)]);
  const Wr = O.wear || {};
  L.push(['②a', !!Wr.tl && near(Wr.rate, Wr.econRate) && Wr.rate > 0 && near(Wr.tl[1], 0.05 - 3 * Wr.econRate, 1e-6) && Wr.tl[2] === 0 && Wr.tl[3] === 0,
    '②a 닳음 = econ 마을 도구 그 규칙 — 사냥꾼 셋 × `DAILY_TOOL_WEAR_PER_OTHER` · 0 에서 멈춘다(새 도구 0)', short(Wr)]);
  L.push(['②b', !!Wr.tl && Wr.hyBare > 0 && near(Wr.hyNow, Wr.hyBare, 1e-12),
    '②b 닳아 없어지면 다시 맨손 — 그날 사냥꾼 몫 = 도구 없는 단의 몫', short({ hyNow: Wr.hyNow, hyBare: Wr.hyBare })]);
  const Hn = O.hunt || {};
  L.push(['③a', Hn.s0 > 0 && Hn.s1 < Hn.s0 && near(Hn.s0 - Hn.s1, Hn.took, 1e-6) && Hn.took > 0 && near(Hn.gameAfter, 1, 1e-9),
    '③a 곁 마을 사냥터를 같이 깎는다 — 목촌 장부 칸 개체가 단 사냥꾼 몫만큼 준다 · 단 땅 짐승 = 남은 몫 비(0.5)만큼', short(Hn)]);
  const Wd = O.wander || {}, b = Wd.base || {}, h = Wd.half || {}, r = Wd.rich || {};
  L.push(['④a', near(b.tool, 2.5, 1e-9) && near(h.tool, 1.25, 1e-9) && near(r.tool, 5, 1e-9),
    '④a 떠돌이 석기 = 세계 가운데 값 × 사람 — 0.5 × 5 = 2.5 · 세계가 반이면 1.25 · 넉넉해도 한 사람 한 자루(5)', short({ base: b.tool, half: h.tool, rich: r.tool, med: b.per && b.per.med })]);
  L.push(['④b', [b, h, r].every((x) => x && x.bronze === 0 && x.iron === 0),
    '④b 떠돌이는 청동 · 철을 안 쥔다', short({ bronze: [b.bronze, h.bronze, r.bronze], iron: [b.iron, h.iron, r.iron] })]);
  const Q = O.q || {}, row = Q.row || [];
  const mono = row.length > 2 && row.every((x, i) => i === 0 || x[1] <= row[i - 1][1] + 1e-9);
  L.push(['⑤a', Q.none === 0 && mono && row[0][1] > row[row.length - 1][1] && row[row.length - 1][1] < 6,
    '⑤a 부호 — 털어 본 적 없는 단 = 다 길목(0) · 지난 털이 값이 클수록 덜 남는다(줄지 않는 곳 없음)', short({ none: Q.none, row })]);
  L.push(['⑤b', !!Q.eps && Math.abs(Q.eps[0] - Q.eps[1]) < 1e-2 && Q.eps[0] > 0 && Q.eps[0] < 6,
    '⑤b 연속 — 지난 털이 값 20 → 20.001 이면 남을 사람 수도 조금만(계단 0)', short(Q.eps)]);
  const S = O.split || {}, ks = S.ks || [];
  const mean = ks.length ? ks.slice(10).reduce((a, x) => a + x, 0) / Math.max(1, ks.length - 10) : NaN;
  L.push(['⑤c', ks.length > 0 && Math.abs(mean - S.q) < 0.05 && ks.every((k, i) => i === 0 || Math.abs(k - ks[i - 1]) <= 1),
    '⑤c 날마다 쌓아 몸 하나치 — 평균 남은 사람 = q(±0.05) · 하루에 한 사람씩만 바뀐다', short({ q: S.q, mean, head: ks.slice(0, 20) })]);
  const Lo = O.loot || {}, Lf = (K.off && K.off.loot) || {};
  L.push(['⑥a', !!Lo.carry && near(Lo.carry.tool, 8) && !Lo.carry.food,
    '⑥a 켬 — 도구는 품목 그대로 단의 짐(몸 없는 단 = 장부 짐 · T521 그 줄)', short(Lo)]);
  L.push(['⑥b', !!K.off && K.off.on === false && !!Lf.carry && near(Lf.carry.food, 8 * 0.25) && !Lf.carry.tool && !Lf.st && !Lf.save,
    '⑥b 끔 — 손잡이 끔 · 도구 약탈은 종전 장물(식량 몫 25 %) · T1533 셈 칸 0', short({ on: K.off && K.off.on, loot: Lf })]);
  return L;
}
console.log('\n=== T1533 — 도적이 빼앗은 도구는 쓴다 · 떠돌이 석기 · 길목 ↔ 사냥(`T1533_LOOT_TOOLS` 끔 기본) ===');
{
  const src = fs.readFileSync(BFILE, 'utf8');
  const code = src.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  const a = code.indexOf('function _t1533St()'), z = code.indexOf('function t1533()');
  const blk = a > 0 && z > a ? code.slice(a, z).replace(/'[^']*'|`[^`]*`/g, '').replace(/\{ k: 0, acc: 0, V: null \}/g, '') : '';
  const num = /[^\w.'"`](?:[2-9]|\d{2,})(?:\.\d+)?(?![\w])|[^\w.]0\.\d+/;
  ok(a > 0 && z > a && !num.test(blk.replace(/1e-9/g, '').replace('i < 50', '').replace('(lo + hi) / 2', '')), '⓪ 정적 · T1533 덩이에 새 수 0(0 · 1 · 이분 반복 수 말고 수 글자 없음 — 닳음 · 장물 · 몫 · 상한은 econ · 도적 층 이름으로만)', a > 0 && z > a ? (blk.replace(/1e-9/g, '').replace('i < 50', '').replace('(lo + hi) / 2', '').match(num) || [''])[0] : '덩이 없음');
}
const MAIN = rows();
for (const [, c, m, d] of MAIN) ok(c, m, d);
console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
const SRC = fs.readFileSync(BFILE, 'utf8');
const RED = { all: ['①a', '①b', '①d'], vanish: ['①b'], noWear: ['②a', '②b'], mint: ['②a', '②b'], offDiff: ['⑥b'], fixed: ['④a'], bronze: ['④b'], noTake: ['③a'], step: ['⑤c'] };
const BR = {};
for (const [name, Bt] of Object.entries(BAITS)) {
  const n = SRC.split(Bt.at[0]).length - 1;
  const red = n === 1 ? rows(name).filter((x) => !x[1]).map((x) => x[0]).sort() : null;
  BR[name] = { n, red, same: !!red && JSON.stringify(red) === JSON.stringify(RED[name].slice().sort()) };
}
const red = (k) => `{${(BR[k].red || []).join(', ')}}`, okB = (k) => BR[k].n === 1 && BR[k].same;
ok(okB('all'), '미끼 ⓐ — 몸이 못 질 무게를 다 가져가는 사본 → 빨강 줄이 꼭 {①a, ①b, ①d}', `바꾼 자리 ${BR.all.n} · 빨강 ${red('all')}`);
ok(okB('vanish'), '미끼 ⓑ — 두고 간 것이 사라지는 사본 → 빨강 줄이 꼭 {①b}', `바꾼 자리 ${BR.vanish.n} · 빨강 ${red('vanish')}`);
ok(okB('noWear'), '미끼 ⓒ — 도구가 안 닳는 사본 → 빨강 줄이 꼭 {②a, ②b}', `바꾼 자리 ${BR.noWear.n} · 빨강 ${red('noWear')}`);
ok(okB('mint'), '미끼 ⓓ — 도구를 새로 만들어 주는 사본 → 빨강 줄이 꼭 {②a, ②b}', `바꾼 자리 ${BR.mint.n} · 빨강 ${red('mint')}`);
ok(okB('offDiff'), '미끼 ⓔ — 끔에서 한 칸이라도 다른 사본(끔에서도 켠 갈래) → 빨강 줄이 꼭 {⑥b}', `바꾼 자리 ${BR.offDiff.n} · 빨강 ${red('offDiff')}`);
ok(okB('fixed'), '미끼 ⓕ — 떠돌이 석기 수를 박은 사본 → 빨강 줄이 꼭 {④a}', `바꾼 자리 ${BR.fixed.n} · 빨강 ${red('fixed')}`);
ok(okB('bronze'), '미끼 ⓖ — 단이 설 때마다 청동을 쥐고 오는 사본 → 빨강 줄이 꼭 {④b}', `바꾼 자리 ${BR.bronze.n} · 빨강 ${red('bronze')}`);
ok(okB('noTake'), '미끼 ⓗ — 사냥이 마을 사냥터를 안 깎는 사본 → 빨강 줄이 꼭 {③a}', `바꾼 자리 ${BR.noTake.n} · 빨강 ${red('noTake')}`);
ok(okB('step'), '미끼 ⓘ — 길목 · 사냥을 날 수로 가르는 사본(계단) → 빨강 줄이 꼭 {⑤c}', `바꾼 자리 ${BR.step.n} · 빨강 ${red('step')}`);
console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
process.exit(fail ? 1 : 0);
