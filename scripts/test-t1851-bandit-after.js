#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t1851-bandit-after.js — 도적 걸음 몫을 하루 조각의 `econ:caravan` 뒤로(T1851 · 손잡이 `T1851_BANDIT_AFTER`) ==========
//
// ★왜 [지시 T1851 · T1849 표]
//   현지 자정 창 하루 조각(villages `_t731Jobs`)은 `econ:head` → 도적 하루(T986) → 마을 → `econ:trade`(떠남) → `econ:caravan`(길 위 만남) 차례다.
//   1날 구간 캐러밴은 이 차례에서 도적이 "지나는 날"에야 처음 보고(고르기 `passed`), 나간 단은 그날 만남 물음 앞에 `gone` 으로 접힌다 — 약탈 0.
//   켬 = 도적 하루 가운데 걸음 몫(`_t1104Day`)만 `econ:caravan` 뒤(`t1851After('run')`) — 조각 없는 종전 마감(econ 하루 뒤 도적 하루)과 같은 차례.
//   이 하네스는 `test-bandit-walk` 의 목 세계(운영 함수 그대로 · 사본 0)를 그대로 쓰고 하루 마감 차례만 셋으로 돌린다:
//     ⓤ 조각 없는 길 = econ 캐러밴 하루 → 도적 하루(종전 · 그 하네스의 차례)
//     ⓢ 조각 길 끔  = 도적 하루 → econ 캐러밴 하루(지금 운영 꼴 · villages `:14795 → :14827`)
//     ⓝ 조각 길 켬  = `t1851After('defer')` → 도적 하루 → econ 캐러밴 하루 → `t1851After('run')`(villages 켬 두 줄 그대로)
//   캐러밴 하나 — 1날 구간(가는 길 D402 → D403 · 귀로 D403 → D404) · 단 은거지는 길목에서 하루 안.
// ★자명 통과 금지: ⓢ 끔은 같은 자로 0 이어야 한다(지금 꼴) · 미끼 둘이 같은 자로 문다 —
//   B1 `norun`(조각 길 켬에서 `run` 을 안 부른다 → 걸음 몫이 안 돈다 → 만남 0) · B2 `nodefer`(bandits 의 미룸 줄을 메모리 안 글자로 뗀다 → 끔 꼴 → 만남 0).
//
// 실행: node scripts/test-t1851-bandit-after.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 — 하네스 목 세계가 존 모듈을 싣는 판에서도 남의 central 에 붙지 않게
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const R = (p) => require(path.join(ROOT, p));

const SUB = process.env.T1851_SUB || '';
const SZ = 32;
const MOVE = 64;
const DAY_MS = 30000;
const TICK = 100;
if (SUB && process.env.T1851_BAIT === 'nodefer') {   // 미끼 B2 — bandits 의 미룸 갈래를 메모리 안 글자로 뗀다(파일 무변)
  const Module = require('module'), c0 = Module.prototype._compile;
  Module.prototype._compile = function (s, f) {
    if (/[\\/]server[\\/]bandits\.js$/.test(f)) { const a = 'if (T1851_BANDIT_AFTER && S._t1851Defer) {'; if (s.indexOf(a) < 0) throw new Error('미끼 B2 바꾼 자리 없음'); s = s.replace(a, 'if (false) {'); }
    return c0.call(this, s, f);
  };
}

if (SUB) {   // ── 아이 판 ──
  process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
  const econ = R('sim/economy-sim');
  const V2 = R('sim/economy-sim-v2');
  const V = R('server/villages');
  const B = R('server/bandits');
  const BAIT = process.env.T1104_BAIT || '';
  const players = new Map(), npcs = new Set(), bcast = [], buildings = new Map(), stored = [];
  let pidN = 1, bidN = 1;
  const deps = {
    players, npcs, broadcast: (m) => bcast.push(m), buildings,
    spawnNpc: (q) => { const id = 'n' + (pidN++); const p = { pid: id, name: q.name || '주민', x: q.x, y: q.y, vx: 0, vy: 0, hp: 100, maxHp: 100, isNpc: true, simJob: 'farmer', inventory: {},
      tribeId: q.villageId || null, tribeName: q.villageName || null, npcHomeX: q.npcHomeX, npcHomeY: q.npcHomeY, npcWorkX: q.npcWorkX, npcWorkY: q.npcWorkY, npcJob: q.npcJob || null }; players.set(id, p); npcs.add(id); return p; },
    isTerrainBlockedLocal: () => false, moveSpeed: MOVE, corpseMs: 30 * DAY_MS,
    deathDrop: () => 0,
    worldPhase: () => 0.3, dayPhaseRatio: 0.7,
    setHp: (p, v) => { p.hp = Math.max(0, Math.min(p.maxHp || 100, v)); return p.hp; },
    liveBuildRow: (type, x, y, data, ownerId, ownerName, made) => { const dbId = bidN++; const bo = { id: 'b' + dbId, dbId, type, ownerId, ownerName, x, y, data, floor: 0 }; buildings.set(bo.id, bo); if (made) made.push(bo); return bo; },
    adoptBuildRow: (type, x, y, pred) => { let best = null; for (const b of buildings.values()) if (b.type === type && b.x === x && b.y === y && (!pred || pred(b.data, b)) && (!best || b.dbId < best.dbId)) best = b; return best; },
  };
  const mk = (k, name) => econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: k, name });
  const e = mk(30, '목촌'), e2 = mk(25, '이웃');
  const vil = { dbId: 1, name: '목촌', ccx: 200, ccy: 200, econ: e, npcPids: [], housesPx: [0, 1, 2, 3].map((i) => ({ x: (194 + i * 4) * SZ + SZ / 2, y: 208 * SZ + SZ / 2 })), _maxRPx: 40 * SZ };
  const other = { dbId: 2, name: '이웃', ccx: 500, ccy: 200, econ: e2, npcPids: [], housesPx: [0, 1].map((i) => ({ x: (496 + i * 4) * SZ + SZ / 2, y: 208 * SZ + SZ / 2 })), _maxRPx: 40 * SZ };
  //   교역로 — 운영처럼 4셀 간격 정점(목촌 → 굽이 → 이웃)
  const corner = [[200, 200], [350, 260], [500, 200]], route = [];
  for (let s = 0; s < corner.length - 1; s++) { const [ax, ay] = corner[s], [bx, by] = corner[s + 1], L = Math.hypot(bx - ax, by - ay), n = Math.ceil(L / 4); for (let i = 0; i < n; i++) route.push({ x: (ax + (bx - ax) * i / n) * SZ + SZ / 2, y: (ay + (by - ay) * i / n) * SZ + SZ / 2 }); }
  route.push({ x: 500 * SZ + SZ / 2, y: 200 * SZ + SZ / 2 });
  const W = { day: 400, seed: 7, infoRange: 2000, caravans: [] };
  const war = { WARS: [], lootGive: (ev, items) => { let n = 0; for (const k of Object.keys(items)) { ev.storage[k] = (ev.storage[k] || 0) + items[k]; n += items[k]; } stored.push({ vil: ev.name, items: JSON.parse(JSON.stringify(items)), day: W.day }); return n; } };   // T423 내려놓기 문의 목(값만)
  const H = V.__p3Bind({
    ready: true, zoneId: 'test', deps, villages: [vil, other], byDbId: new Map([[1, vil], [2, other]]), byEcon: new Map([[e, vil], [e2, other]]),
    world: W, routeCache: new Map([['1_2', route]]), _route: null, _distCtx: null, roads: null, war,
    epoch: 0, dayMs: DAY_MS, lastGameDay: W.day, bodyExits: new Map(), _bxTickAt: 0,
    db: { updateBuildingData: () => {} },
  });
  H.syncVillagePop(vil, Infinity); H.syncVillagePop(other, Infinity);
  H.syncVillagePop(vil, 0); H.syncVillagePop(other, 0);
  const host = Object.assign(H.banditHost(), { ta: { isBlocked: () => false, forestMult: () => 1 }, cellsW: 800, cellsH: 600 });
  if (BAIT === 'nowalk') host.t1104Walk = (p) => null;   // 미끼: 몸 걸음 문을 뗀다(몸은 은거지에 선다 — 장부만 걷는다)
  if (BAIT === 'stuckwalk') { const walk=host.t1104Walk; host.t1104Walk=(...args)=>{const r=walk(...args);if(r)r.ppd=0;return r;}; }
  if (BAIT === 'partialdraft') { const draft=host.t1104Draft; host.t1104Draft=(...args)=>draft(...args).slice(0,6); }
  if (BAIT === 'nodraft') host.t1104Draft = () => [];    // 미끼: 원정 뽑기 문을 뗀다(원정 몸 0 — 장부만 걷는다)
  const db = { rows: [], upsertBanditState: (z, json, day) => db.rows.push({ z, json, day }) };
  B._t765Probe.setHost(host, db);
  B._t1039Probe.reset();
  B._t1079Probe.install();
  if (BAIT === 'nomeet') delete W.banditMeet;      // 미끼: econ 만남 문을 뗀다
  const V2P = V2._t1104Probe;
  const T681 = !!H.T681_ON;
  const c = { t: H.econDayToMs(W.day) + 1, dayAt: H.econDayToMs(W.day) };
  const A = { ticks: 0, newBodies: 0, jumps: 0, maxStep: 0, vanished: [], ev: {}, trail: {} };
  const pos = new Map(), known = new Set(players.keys());
  for (const [id, p] of players) pos.set(id, [p.x, p.y]);
  const gangs = () => B._t1039Probe.gangs();
  const gangOf = () => gangs()[0] || null;
  const bodiesOf = (g) => ((new Map(B.t1039().bodies)).get(g.id) || []).filter((pid) => players.has(pid));
  A._goneHow = new Map();
  { const d0 = players.delete.bind(players); players.delete = (k) => { const ex = H.state.bodyExits && H.state.bodyExits.get(k); A._goneHow.set(k, ex ? (ex.cat === 'died' ? 'rot' : 'arrive') : 'vanish'); return d0(k); }; }
  function audit() {
    A.ticks++;
    for (const id of players.keys()) if (!known.has(id)) { known.add(id); A.newBodies++; }
    for (const id of known) if (!players.has(id) && !A.vanished.some((v) => v.pid === id)) A.vanished.push({ pid: id, how: A._goneHow.get(id) || 'vanish', day: W.day });
  }
  function moveAudit(dt) {
    for (const [id, p] of players) {
      const q = pos.get(id); if (!q) { pos.set(id, [p.x, p.y]); continue; }
      const d = Math.hypot(p.x - q[0], p.y - q[1]);
      if (d > A.maxStep) A.maxStep = d;
      const walking = p._t1104W != null || q[2], scale = walking && host.t1104Ppd ? host.t1104Ppd() / (MOVE / 1000 * DAY_MS) : 1;
      if (d > MOVE / 1000 * dt * scale * 1.001 + 0.01) A.jumps++;
      q[2] = p._t1104W != null;
      q[0] = p.x; q[1] = p.y;
    }
  }
  const camp = () => { const g = gangOf(); return g ? { x: g.camp.cx * SZ + SZ / 2, y: g.camp.cy * SZ + SZ / 2 } : null; };
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const pileFood = () => { const t = B.t1079(); const g = gangOf(); const P = g ? t.piles.find((x) => x.gid === g.id) : null; return P ? +P.food.toFixed(6) : null; };
  const invFood = (pids) => +pids.reduce((a, pid) => { const p = players.get(pid); return a + ((p && p.inventory && +p.inventory.food) || 0); }, 0).toFixed(6);
  //   econ 캐러밴 하루의 틀(`tickCaravansV2` 차례 그대로 — 만남 → 가는 길 도착 → 귀로 집 도착) · 판은 econ 함수 그대로
  const raids = [];
  function econStep(d) {
    for (const k of W.caravans) {
      if (k._done) continue;
      if (W.banditMeet) { const n0 = gangOf() ? gangOf().n : null; V2P.meet(W, k, d); if (k._raidLoss || k._done) raids.push({ day: d, id: k.id, at: 'meet', leg: k.state, n0, n1: gangOf() ? gangOf().n : null, done: !!k._done }); if (k._done) continue; }
      if (k.state === 'outbound' && d >= k.arriveDay) {
        const gO = W.banditMeet ? null : (W.banditGang ? W.banditGang(k.from, k.to) : null);
        const n0 = gO ? gO.n : null;
        const loss = W.banditMeet ? V2P.taken(k, 'outbound') : V2P.raidOut(W, k, d, gO);
        if (!W.banditMeet && gO) raids.push({ day: d, id: k.id, at: 'arrive', leg: 'outbound', n0, n1: gO.n, done: !!k._done });
        k.lossOut = loss; k.arrivedOn = d;
        if (k._done) continue;
        k.state = 'inbound';
      } else if (k.state === 'inbound' && d >= k.returnArriveDay) {
        const gI = W.banditMeet ? null : (W.banditGang ? W.banditGang(k.from, k.to) : null);
        k.lossIn = W.banditMeet ? V2P.taken(k, 'inbound') : V2P.raidIn(W, k, d, gI);
        k._done = true;
      }
    }
    W.caravans = W.caravans.filter((k) => !k._done);
  }
  const ORDER = SUB.split(':')[0], BAIT2 = process.env.T1851_BAIT || '';
  const meets = [];
  { const m0 = W.banditMeet; if (typeof m0 === 'function') W.banditMeet = function (k, d) { const g = m0.apply(this, arguments); if (g) meets.push({ day: d, id: k.id, leg: k.state }); return g; }; }
  const after = (m) => { if (B.t1851After) B.t1851After(m); };
  function bandit(d) { B._t1039Probe.daily(d); B._t765Probe.save(d); B._t1039Probe.syncBodies(); }
  const plan = {};
  function dayClose(d) {
    if (ORDER === 'u') { if (plan['econ' + d]) plan['econ' + d](); econStep(d); bandit(d); }
    else if (ORDER === 's') { bandit(d); if (plan['econ' + d]) plan['econ' + d](); econStep(d); }
    else { after('defer'); bandit(d); if (plan['econ' + d]) plan['econ' + d](); econStep(d); if (BAIT2 !== 'norun') after('run'); }
    H.syncVillagePop(vil, 2); H.syncVillagePop(other, 2);
    const g = gangOf(), t = g ? B.t1104().gangs.find((x) => x.id === g.id) : null;
    A.trail[d] = { n: g ? g.n : 0, st: t && t.t ? t.t.st : null, tc: t && t.t ? t.t.tc : null };
  }
  { const v1 = R('sim/economy-sim'); if (v1.setSeed) v1.setSeed(11); }
  B._t1078Probe.dens().push({ id: 1, cx: 320, cy: 280, sc: 0, dv: 0, dr: 0, gen: 0, next: 401, cleared: 0 });
  const car = { id: 77, from: e, to: e2, state: 'outbound', departDay: 402, arriveDay: 403, returnArriveDay: 404, giveRes: 'grain', giveAmt: 40, escort: 2, _returningRes: 'wood', _returningAmt: 30 };
  plan.econ402 = () => { W.caravans.push(car); };
  const DAYS = 8;
  for (let n = 0; n < DAYS * (DAY_MS / TICK); n++) {
    c.t += TICK;
    H.tickBodyExits(c.t);
    while (c.t - c.dayAt >= DAY_MS) { c.dayAt += DAY_MS; W.day++; H.state.lastGameDay++; if (T681) H._t681Day(c.t); dayClose(W.day); }
  }
  const st = B.stats().t1104 || {};
  const out = { order: ORDER, bait: BAIT2, after: !!B.T1851_BANDIT_AFTER, meets, raids, out: st.out | 0, met: st.met | 0, miss: st.miss | 0, trail: A.trail, gangs: gangs().length,
    log: B.stats().log.filter((l) => /T1104|재결성/.test(l)) };
  process.stdout.write('\nT1851SUB ' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모 판 ──
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function sub(order, on, bait) {
  const env = Object.assign({}, process.env, { T627_TRIP_DAY: '0', T1851_SUB: order, BANDIT_MINDAY: '1', T1078_BANDIT_ALL: '1', T1079_BANDIT_CAMP: '1', T1104_BANDIT_WALK: '1' });
  delete env.T1039_BANDIT_BODY; delete env.VILLAGE_NPC_CAP; delete env.T1104_BAIT; delete env.BANDIT_FIXTURE; delete env.T476_PUNITIVE; delete env.T521_GANG_ARMS; delete env.T1851_BAIT; env.T1404_RAID_LURK = '0';
  for (const k of ['T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1460_DEN_LAND', 'T1469_DEN_MOVE', 'T1431_RAID_BATTLE', 'T1462_MORALE', 'T1549_FIGHT_LEN', 'T1978_PAIR_RISK']) if (env[k] == null) env[k] = '0';   // [T2027] 도적 묶음 켬 기본 — 이 하네스는 묶음 앞(끈) 세계를 잰다(종전 `delete` = 끔 → '0')
  if (on) env.T1851_BANDIT_AFTER = '1'; else delete env.T1851_BANDIT_AFTER;
  if (bait) env.T1851_BAIT = bait;
  const o = execFileSync(process.execPath, [__filename], { env, encoding: 'utf8', maxBuffer: 64 << 20 });
  const m = o.split('\n').find((l) => l.startsWith('T1851SUB '));
  return m ? JSON.parse(m.slice(9)) : null;
}
const raidMeet = (o) => !!o && o.meets.length === 1 && o.meets[0].id === 77 && o.meets[0].day === 403 && o.meets[0].leg === 'outbound';   // 1날 가는 길이 길목을 지나는 그날(D403) 그 단과
console.log('\n=== T1851 — 도적 걸음 몫을 econ:caravan 뒤로(손잡이 `T1851_BANDIT_AFTER`) ===');
{
  const code = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  const BD = code('server/bandits.js'), VS = code('server/villages.js'), ZN = code('server/zone.js');
  ok(BD.includes("const T1851_BANDIT_AFTER = T1104_WALK && !!process.env && process.env.T1851_BANDIT_AFTER === '1';") && (BD.match(/T1851_BANDIT_AFTER === '1'/g) || []).length === 1, "정적 · 손잡이 하나(`'1'` 만 켬 · T1104 켬 위에서만)");
  ok(/dayBanditsAfter: Bandits\.T1851_BANDIT_AFTER \? \(m\) => Bandits\.t1851After\(m\) : null,/.test(ZN), '정적 · zone deps — 끔이면 null(villages 두 줄이 안 닿는다 = 조각 목록 무변)');
  const iH = VS.indexOf("if (state.deps.dayBanditsAfter) state.deps.dayBanditsAfter('defer'); state.deps.dayBandits();"), iC = VS.indexOf("add('econ', () => mute(() => W.P.caravans()), 'econ:caravan');"), iR = VS.indexOf("if (state.deps.dayBanditsAfter) add('bandit', () => { try { state.deps.dayBanditsAfter('run'); }");
  ok(iH > 0 && iC > iH && iR > iC && VS.indexOf("state.deps.dayBanditsAfter('run')", iR + 80) < 0 && VS.indexOf('W.P.tail()', iR) > iR, '정적 · villages 하루 조각 — 미룸은 도적 하루 바로 앞 · 걸음 몫은 `econ:caravan` 바로 뒤(꼬리 앞) 한 자리');
  const a = BD.indexOf('function t1851After('), b = BD.indexOf('\n}\n', a), blk = BD.slice(a, b).replace(/'[^']*'/g, '');
  ok(a > 0 && !/[^\w.](?:[2-9]|\d{2,})(?![\w])/.test(blk), '정적 · `t1851After` 덩이에 새 수 0');
}
const U = sub('u', false), S0 = sub('s', false), N = sub('n', true), UN = sub('u', true), SN0 = sub('s', true);
ok(U && S0 && N && UN && SN0, '[전제] 다섯 판이 다 돌았다');
ok(U && U.gangs === 1 && raidMeet(U), 'ⓤ 조각 없는 길(종전 차례) — 단이 떠난 날 나가 지나는 날 길목에서 만난다', JSON.stringify(U && { meets: U.meets, out: U.out, miss: U.miss }));
ok(S0 && S0.gangs === 1 && S0.meets.length === 0 && S0.out === 0, 'ⓢ 조각 길 끔(지금 운영 꼴) — 만남 0 · 나감 0(캐러밴을 지나는 날에야 본다)', JSON.stringify(S0 && { meets: S0.meets, out: S0.out, miss: S0.miss }));
ok(N && N.after && raidMeet(N), 'ⓝ 조각 길 켬 — 지나는 날 길목에서 만난다', JSON.stringify(N && { meets: N.meets, out: N.out, miss: N.miss }));
ok(U && N && JSON.stringify(U.meets) === JSON.stringify(N.meets) && U.out === N.out && U.met === N.met && U.miss === N.miss && JSON.stringify(U.trail) === JSON.stringify(N.trail),
  'ⓤ = ⓝ — 조각 없는 길과 켬 조각 길의 만남 · 나감 · 놓침 · 단 날 줄이 같다', JSON.stringify({ u: U && [U.out, U.met, U.miss], n: N && [N.out, N.met, N.miss] }));
ok(UN && JSON.stringify(UN.meets) === JSON.stringify(U.meets) && JSON.stringify(UN.trail) === JSON.stringify(U.trail), '켬이어도 미룸을 안 부르는 길(조각 없는 길 · `defer` 없음)은 종전 그대로');
ok(SN0 && SN0.meets.length === 0, '켬이어도 `defer`·`run` 을 안 부르는 조각 길은 끔과 같다(미룸은 villages 가 부를 때만)');
const B1 = sub('n', true, 'norun'), B2 = sub('n', true, 'nodefer');
ok(B1 && !raidMeet(B1) && B1.meets.length === 0, '미끼 B1 바꾼 자리 — `run` 을 안 부르면(걸음 몫이 안 돈다) 같은 자가 문다(만남 0)', JSON.stringify(B1 && { meets: B1.meets, out: B1.out }));
ok(B2 && !raidMeet(B2) && B2.meets.length === 0, '미끼 B2 바꾼 자리 — bandits 미룸 줄을 떼면(끔 꼴) 같은 자가 문다(만남 0)', JSON.stringify(B2 && { meets: B2.meets, out: B2.out }));
console.log(`\n${fail ? '✗' : '✓'} T1851 ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
