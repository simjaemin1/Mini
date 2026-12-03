#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1556-loot-split.js — `T1533_LOOT_TOOLS` 값을 셋(`tools` · `scale` · `drifter`)으로 가른다(T1556) ===
//   값: `1` = 셋 다(종전 `1` 그 글자) · 쉼표로 여럿 · 그 밖의 값 · 없음 = 끔.  갈래: tools = 빼앗은 도구 줄(약탈 문 · 더미 · 싣기 · 닳음) ·
//   scale = 길목 ↔ 사냥 저울 + 곁 마을 사냥터 깎기 · drifter = 떠돌이 석기.  운영 함수 그대로(사본 0) · 꾸민 세계는 `test-t1533-loot-tools` 그 틀을 줄여 쓴다.
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): ⓐ `tools` 만 켰는데 사냥도 깎는 사본  ⓑ 약탈 문이 `scale` 만 켜도 도구를 쥐는 사본.
// 실행: node scripts/test-t1556-loot-split.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BFILE = path.join(ROOT, 'server', 'bandits.js');
const R = (p) => require(path.join(ROOT, p));
const BAITS = {
  hunt: { at: ['!H.t1533Hunt || !T1533_P_SCALE) return;', '!H.t1533Hunt) return;   /* 미끼 ⓐ — tools 만 켜도 사냥터를 깎는다 */'] },
  door: { at: ['if (_walk && T1533_P_TOOLS) {', 'if (_walk && T1533_LOOT_TOOLS) {   /* 미끼 ⓑ — 어느 갈래든 약탈 문이 도구를 쥔다 */'] },
};
const SZ = 32, DAY_MS = 30000;

if (process.argv[2] === '--child') {   // ── 아이 판 ──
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
  const econ = R('sim/economy-sim'), V = R('server/villages'), B = R('server/bandits');
  const players = new Map(), npcs = new Set(), buildings = new Map(), ground = new Map();
  let gid = 1;
  const deps = {
    players, npcs, broadcast: () => {}, buildings, isTerrainBlockedLocal: () => false, moveSpeed: 64, corpseMs: 30 * DAY_MS, deathDrop: () => 0, worldPhase: () => 0.3, dayPhaseRatio: 0.7,
    t1459Ground: (x, y, item, n, kg) => { const id = 'gi' + (gid++); ground.set(id, { x, y, item, n, kg }); return [{ id, kg }]; }, t1459GroundHas: (id) => ground.has(id), t1459GroundLife: 600000,
  };
  const mk = (k, name) => econ.createVillage({ fertility: 1, water: 1, stone: 1, ore: 1, wood: 1, game: 1, size: 60, arable: 1, initialPop: k, name });
  const SPEC = [['목촌', 200, 200, 30], ['이웃', 500, 200, 25], ['셋째', 650, 450, 20]];
  const vils = SPEC.map(([name, cx, cy, k], i) => ({ dbId: i + 1, name, ccx: cx, ccy: cy, econ: mk(k, name), npcPids: [], housesPx: [], _maxRPx: 40 * SZ }));
  const TA = { isBlocked: () => false, forestMult: () => 1, isRock: () => false, isWater: () => false, nearestWaterDist: () => 140, isOre: () => false };
  const W = { day: 400, seed: 7, infoRange: 2000, caravans: [] };
  const H = V.__p3Bind({ ready: true, zoneId: 'test', deps, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])),
    world: W, routeCache: new Map(), _route: null, _distCtx: { ta: TA, ZONE: null }, roads: null, epoch: 0, dayMs: DAY_MS, lastGameDay: W.day, bodyExits: new Map(), _bxTickAt: 0, db: { updateBuildingData: () => {} } });
  const host = Object.assign(H.banditHost(), { ta: TA, cellsW: 1000, cellsH: 1000 });
  B._t765Probe.setHost(host, { upsertBanditState: () => {} });
  B._t1039Probe.reset();
  B._t1079Probe.install();
  const P3 = B._t1533Probe;
  const out = { on: P3.ON, parts: P3.PARTS };
  // ① 약탈 문 — 몸 없는 길목 단(장부)이 도구 8 을 받는다(tools = 도구는 품목 그대로 · 아니면 종전 장물 식량 몫)
  {
    const g = { id: 99, camp: { cx: 900, cy: 900 }, n: 3, food: 10, zero: 0, lootN: 0, lastLoot: 0, t1104: { st: 'lurk', carry: null } };
    W.onBanditLoot({ name: '가' }, { name: '나' }, 'tool', 8, W.day, g);
    out.loot = g.t1104.carry;
  }
  // ② 사냥 — 목촌 장부 칸(짝수 자리 · 100 마리 열둘) · 단 사냥꾼 둘 · 석기 0.05 · 하루(scale = 사냥터를 깎는다 · 닳음 = 어느 갈래든 석기를 쥐면)
  {
    const vA = vils[0], m = new Map(); for (let i = 0; i < 12; i++) m.set((260 + 2 * i) + ',200', 100);
    vA._gameRich = m; vA._baseGame = 2; vA._gameTot0 = 1200; vA.econ.land.game = 1;
    const sum = () => { let s = 0; for (const x of m.values()) s += x; return s; };
    const g = { id: 71, camp: { cx: 330, cy: 200 }, n: 2, food: 50, arms: { tool: 0.05 }, npc1079: [] };
    const s0 = sum(), t0 = g.arms.tool; P3.work(g, { h: 2 }, 2);
    out.hunt = { cut: +(s0 - sum()).toFixed(6), wear: +(t0 - g.arms.tool).toFixed(9) };
  }
  console.log = _log;
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모 판 ──
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KN = ['T1404_DEN_ROUTE', 'T1404_GANG_FORAGE', 'T1404_GANG_SIZE', 'T1404_RAID_LURK', 'T1460_DEN_LAND', 'T1469_DEN_MOVE', 'T1533_LOOT_TOOLS', 'T521_GANG_ARMS', 'T1431_RAID_BATTLE', 'T1459_LOOT_GROUND',
  'T1078_BANDIT_ALL', 'T1079_BANDIT_CAMP', 'T1104_BANDIT_WALK', 'T1331_BEAST_BODY', 'T1393_HUNT_CHASE', 'BANDIT_FIXTURE', 'VILLAGE_NPC_CAP'];
const BASE = { T1404_DEN_ROUTE: '1', T1404_GANG_FORAGE: '1', T1404_GANG_SIZE: '1', T1404_RAID_LURK: '1', T1460_DEN_LAND: '1' };
const child = (knob, bait, base) => {
  const env = Object.assign({}, process.env);
  for (const k of KN) delete env[k];
  Object.assign(env, base || BASE);
  if (knob != null) env.T1533_LOOT_TOOLS = knob;
  const r = spawnSync(process.execPath, [__filename, '--child', bait || '-'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 300000 });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  try { return JSON.parse(line.slice(2)); } catch (e) { return { err: `rc ${r.status} · ${(r.stderr || '').slice(-400)}` }; }
};
const short = (x) => String(JSON.stringify(x)).slice(0, 400);
const near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-9 : e);
const KNOBS = ['1', 'tools', 'scale', 'drifter', 'tools,scale', ' scale , drifter', 'bogus', null];
function rows(bait) {
  const K = {}; for (const k of KNOBS) K[String(k)] = child(k, bait);
  const L = [];
  const err = Object.entries(K).filter(([, o]) => !o || o.err || o.baitErr).map(([k, o]) => k + ':' + ((o && (o.err || o.baitErr)) || 'null'));
  L.push(['0', err.length === 0, '[전제] 여덟 판(1 · tools · scale · drifter · 둘 · 공백 낀 둘 · 모르는 값 · 끔)이 다 돌았다', err.join(' | ')]);
  const P = (k) => (K[k] && K[k].parts) || null, J = (a) => JSON.stringify(a);
  L.push(['①a', J(P('1')) === J(['drifter', 'scale', 'tools']) && K['1'].on === true,
    '①a `1` = 셋 다(종전 `1`) · 손잡이 켬', short({ parts: P('1') })]);
  L.push(['①b', J(P('tools')) === J(['tools']) && J(P('scale')) === J(['scale']) && J(P('drifter')) === J(['drifter']) && J(P('tools,scale')) === J(['scale', 'tools']) && J(P(' scale , drifter')) === J(['drifter', 'scale']),
    '①b 이름 하나는 그 갈래만 · 쉼표로 여럿(공백 허용)', short({ t: P('tools'), s: P('scale'), d: P('drifter'), ts: P('tools,scale'), sd: P(' scale , drifter') })]);
  L.push(['①c', J(P('bogus')) === '[]' && J(P('null')) === '[]' && K['bogus'].on === false && K['null'].on === false,
    '①c 모르는 값 · 없음 = 끔(갈래 0 · 손잡이 끔)', short({ bogus: P('bogus'), none: P('null') })]);
  const food = (k) => (K[k].loot || {}).food, tool = (k) => (K[k].loot || {}).tool;
  L.push(['②a', near(tool('1'), 8) && near(tool('tools'), 8) && near(tool('tools,scale'), 8) && !food('1') && !food('tools'),
    '②a tools 갈래 켬(`1` · tools · tools,scale) — 약탈 문이 도구를 품목 그대로 단의 짐에', short({ one: K['1'].loot, tools: K['tools'].loot })]);
  L.push(['②b', ['scale', 'drifter', ' scale , drifter', 'null'].every((k) => !tool(k) && near(food(k), 8 * 0.25)),
    '②b tools 갈래 끔(scale · drifter · 끔) — 약탈 문은 종전 장물(식량 몫 25 %)', short({ scale: K['scale'].loot, drifter: K['drifter'].loot, off: K['null'].loot })]);
  const cut = (k) => K[k].hunt.cut, wear = (k) => K[k].hunt.wear;
  L.push(['③a', cut('1') > 0 && cut('scale') > 0 && near(cut('1'), cut('scale'), 1e-9) && cut('tools,scale') > 0,
    '③a scale 갈래 켬 — 곁 마을 사냥터 장부 칸이 사냥꾼 몫만큼 준다', short({ one: cut('1'), scale: cut('scale'), ts: cut('tools,scale') })]);
  L.push(['③b', ['tools', 'drifter', 'bogus', 'null'].every((k) => cut(k) === 0),
    '③b scale 갈래 끔(tools · drifter · 끔) — 사냥터를 안 깎는다', short({ tools: cut('tools'), drifter: cut('drifter'), off: cut('null') })]);
  L.push(['④', wear('1') > 0 && ['tools', 'scale', 'drifter'].every((k) => near(wear(k), wear('1'), 1e-12)),
    '④ 석기 닳음은 어느 갈래든 같다(호출 자리의 손잡이 문은 갈래와 무관)', short({ one: wear('1'), tools: wear('tools'), scale: wear('scale'), drifter: wear('drifter'), off: wear('null') })]);
  return L;
}
console.log('\n=== T1556 — `T1533_LOOT_TOOLS` 값을 셋(tools · scale · drifter)으로 가른다 ===');
{
  const lines = fs.readFileSync(BFILE, 'utf8').split('\n');
  const has = (re) => lines.filter((l) => re.test(l.replace(/\/\/.*$/, ''))).length;
  ok(has(/if \(T1533_P_DRIFT\) _t1533Wander\(g, sz, day\);/) === 1, '⓪a drifter 갈래 = 떠돌이 석기 줄 하나(황야에서 단이 서는 자리)');
  ok(has(/if \(T1533_P_SCALE\) _t1533Split\(day\);/) === 1, '⓪b scale 갈래 = 길목 ↔ 사냥 저울(`_t1533Split`) 줄 하나');
  ok(has(/T1533_LOOT_TOOLS/) <= 6, '⓪c 손잡이 이름이 곳곳에 안 퍼진다 — 갈래 이름(`T1533_P_*`)이 가른다', `손잡이 이름 ${has(/T1533_LOOT_TOOLS/)}줄`);
}
const MAIN = rows();
for (const [, c, m, d] of MAIN) ok(c, m, d);
console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언)');
const SRC = fs.readFileSync(BFILE, 'utf8');
const RED = { hunt: ['③b'], door: ['②b'] };
const BR = {};
for (const [name, Bt] of Object.entries(BAITS)) {
  const n = SRC.split(Bt.at[0]).length - 1;
  const red = n === 1 ? rows(name).filter((x) => !x[1]).map((x) => x[0]).sort() : null;
  BR[name] = { n, red, same: !!red && JSON.stringify(red) === JSON.stringify(RED[name].slice().sort()) };
}
const red = (k) => `{${(BR[k].red || []).join(', ')}}`, okB = (k) => BR[k].n === 1 && BR[k].same;
ok(okB('hunt'), '미끼 ⓐ — tools 만 켜도 사냥터를 깎는 사본 → 빨강 줄이 꼭 {③b}', `바꾼 자리 ${BR.hunt.n} · 빨강 ${red('hunt')}`);
ok(okB('door'), '미끼 ⓑ — 어느 갈래든 약탈 문이 도구를 쥐는 사본 → 빨강 줄이 꼭 {②b}', `바꾼 자리 ${BR.door.n} · 빨강 ${red('door')}`);
console.log(`\n=== ${pass}/${pass + fail} 통과 ===`);
process.exit(fail ? 1 : 0);
