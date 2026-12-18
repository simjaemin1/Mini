#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 1
// === scripts/test-t2224-lot-floor-keep.js — 제 집터 바닥 짐은 안 사라진다 (T2224 · 켬 기본(T2229) `T2224_LOT_FLOOR_KEEP` · `=0` 끔) · 실제 존 ==========
//
// ★왜: T2219 — 새 손님이 첫 30분에 짐을 두고 다시 찾을 곳이 없었다(바닥 10분 뒤 사라짐 · 상자 못 만듦 · 곳간은 기부 · 움집 칸 없음).
//   PM 결정: 임자 있는 사유지(kind 'personal') 칸 위 바닥 짐은 10분 쓸기에서 뺀다(땅 기준 · 줍기는 종전 그대로 누구나).
// ★이 하네스가 지키는 계약(`server/zone.js` `_groundSweep` · `_t2224Keep` · `_t2224Flush` · `_t2224Restore` · 정본 `tryDropItem`):
//   켬 ① 터 안에 내려놓은 돌 30 은 11분 뒤 쓸기에도 남는다 · 터 밖은 11분 뒤 사라진다(종전 10분)
//      ② 놓은 뒤 선 터도 10분이 찬 쓸기에서 붙잡는다(땅 기준)
//      ③ 터를 포기하면 그 순간부터 10분 — 9분 뒤 남고 10분 넘으면 사라진다
//      ④ 껐다 켜도 남는다 — 앞 존이 표에 쓰고 내린 뒤 같은 DB 로 뜬 존에 그 짐이 되살아나고, 11분 쓸기에도 남는다
//   끔(`=0`) ⑤ 터 안 짐도 11분 뒤 사라진다 · 표 `lot_floor_items` 를 만들지 않는다(종전 그대로)
//   미끼 하나 — 쓸기의 켬 한 줄을 걷으면 ①이 빨강
// 실행: node scripts/test-t2224-lot-floor-keep.js
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const ZP = path.join(ROOT, 'server', 'zone.js');
const ARM = process.argv[2] === '--arm' ? process.argv[3] : null;
const KEEP_LINE = '    if (T2224_LOT_FLOOR_KEEP && _t2224Keep(gi, now)) continue;   // ★[T2224] 켬 — 제 터 바닥 짐';
const SPOT = { x: 41120, y: 42400 };   // 광산4 둘레 땅(물 · 벽 없음 — 자리만 쓰고 지형은 안 본다)
const MIN = 60 * 1000;

if (ARM) {
  require('./lib-port').noCentral();
  const LB = require('./lib-bait');
  let swapN = 0;
  if (ARM === 'bait') {
    const M = require('module');
    const orig = M.prototype._compile;
    M.prototype._compile = function (content, filename) {
      if (filename === ZP) { const B = LB.chain(content, [[KEEP_LINE, '    // (T2224 뺌)']]); swapN = B.one ? 1 : B.n * 10; content = B.src; }
      return orig.call(this, content, filename);
    };
  }
  const LT = require('./lib-tmp');
  const on = ARM !== 'off';
  if (on) process.env.T2224_LOT_FLOOR_KEEP = '1'; else process.env.T2224_LOT_FLOOR_KEEP = '0';   // [T2229] 켬 기본 — 끔 팔은 '0'
  if (!on) process.env.T2255_DEATH_KEEP = '0';   // [T2255] 죽음 꾸러미도 같은 표를 연다(켬 기본) — ⑤ "표를 안 만든다"는 둘 다 끈 종전 꼴(꾸러미 몫은 test-t2255-death-keep)
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(38470 + ({ on: 0, off: 1, bait: 2, save: 3, load: 4, ksave: 5, kload: 6 }[ARM] | 0)));
  process.env.DB_PATH = (ARM === 'save' || ARM === 'load') ? process.env.T2224_DBR : (ARM === 'ksave' || ARM === 'kload') ? process.env.T2224_DBK : LT.file('t2224_' + ARM, '.db');   // [T2260 덧] kill -9 두 판도 한 DB   // 껐다 켬 두 판은 부모가 지은 한 DB(부모 판 끝에 지움)
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  const _l = console.log, _w = console.warn, _e = console.error;
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZP);
  const H = Zone.__testBind();
  console.log = _l; console.warn = _w; console.error = _e;
  const ZDB = require(path.join(ROOT, 'server', 'zone-local-db.js'));
  const G = H.groundItems, C = H.claims;
  let pid = 0;
  function mkPlayer(at, inv) {
    const ws = { readyState: 1, send: () => {} };
    return { playerId: `t2224_${++pid}`, pid: `p2224_${pid}`, name: `손${pid}`, ws, x: at.x, y: at.y, floor: 0, inventory: Object.assign({}, inv || {}), toolItems: [], equipment: [], equipSlots: {},
      equipped: null, hotkey1: null, tribeId: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, persistent: false,
      vp: 0, isDown: false, body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } } };
  }
  const S = 32;
  function lot(x, y, owner, toDb) {   // 사유지 한 칸 — 메모리(정본 Map) + 원하면 DB 행(다시 뜬 존이 부팅 때 싣는 그 길)
    const cx = Math.floor(x / S) * S - S, cy = Math.floor(y / S) * S - S;
    const id = 'c2224_' + (++pid);
    const c = { id, ownerPid: owner, ownerName: owner, x: cx, y: cy, w: S * 3, h: S * 3, kind: 'personal', state: 'active' };
    if (toDb) c.dbId = ZDB.insertClaim({ owner_id: owner, owner_name: owner, x: cx, y: cy, w: S * 3, h: S * 3, kind: 'personal' });
    C.set(id, c); return c;
  }
  const drop = (at, n) => { const p = mkPlayer(at, { stone: n }); const before = new Set(G.keys()); H.tryDropItem(p, 'stone', n); return [...G.keys()].filter((k) => !before.has(k)); };
  const has = (ids) => ids.filter((k) => G.has(k)).length;
  const cnt = (ids) => ids.reduce((a, k) => a + (G.has(k) ? G.get(k).count : 0), 0);
  const table = () => { try { return ZDB.db.prepare("SELECT name FROM sqlite_master WHERE name = 'lot_floor_items'").all().length ? ZDB.db.prepare('SELECT COUNT(*) n FROM lot_floor_items').get().n : -1; } catch (e) { return -2; } };
  const out = { arm: ARM, swapN, on: H.t2224().on, half: H.t2224().half };
  const _now = Date.now;
  const sweepAt = (t) => { Date.now = () => t; try { H._groundSweep(); } finally { Date.now = _now; } };   // 정본 쓸기를 그 시각으로(벽시계만 밂)
  const T0 = Date.now();
  if (ARM === 'ksave') {   // ★[T2260 덧] 터 안 돌 → 5초 쓸기(행 씀) → 쓸기 없이 다 주움 → kill -9
    const L1 = lot(SPOT.x, SPOT.y, 'owner_k', true);
    const inIds = drop(SPOT, 30);
    sweepAt(T0 + 5000);
    out.rowsBefore = table();
    const q = mkPlayer(SPOT); for (const k of inIds) { const g = G.get(k); if (g) { q.x = g.x; q.y = g.y; H.tryPickupItem(q, k); } }
    out.picked = q.inventory.stone || 0; out.rowsAfterPick = table(); out.tagged = inIds.length; out.lot = L1.id;
    process.stdout.write('@@T2224@@' + JSON.stringify(out) + '\n'); process.kill(process.pid, 'SIGKILL');
  }
  if (ARM === 'kload') {
    const ids = [...G.keys()].filter((k) => G.get(k).item === 'stone');
    out.restored = { n: ids.length, count: cnt(ids), rows: table() };
    process.stdout.write('@@T2224@@' + JSON.stringify(out) + '\n'); process.exit(0);
  }
  if (ARM === 'load') {
    const ids = [...G.keys()].filter((k) => G.get(k).item === 'stone');
    out.restored = { n: ids.length, count: cnt(ids), stat: Object.assign({}, H.t2224().stat), rows: table() };
    sweepAt(T0 + 11 * MIN);
    out.load11 = { left: has(ids), count: cnt(ids) };
  } else {
    // ① 터 안 · 터 밖
    const L1 = lot(SPOT.x, SPOT.y, 'owner_a', ARM === 'save');
    const inIds = drop(SPOT, 30);
    const outIds = drop({ x: SPOT.x + 400, y: SPOT.y }, 30);
    out.drop = { inN: inIds.length, inCount: cnt(inIds), outN: outIds.length, tagged: inIds.filter((k) => G.get(k)._t2224C === L1.id).length };
    sweepAt(T0 + 5000);
    out.rows5s = table();
    sweepAt(T0 + 11 * MIN);
    out.s11 = { inLeft: has(inIds), inCount: cnt(inIds), outLeft: has(outIds) };
    if (ARM === 'save') {
      const t0 = process.hrtime.bigint(); H.t2224().flush(); out.flushMs = Number(process.hrtime.bigint() - t0) / 1e6;
      out.rows = table(); out.stat = Object.assign({}, H.t2224().stat);
      process.stdout.write('@@T2224@@' + JSON.stringify(out) + '\n'); process.exit(0);
    }
    // ② 놓은 뒤 선 터
    const lateAt = { x: SPOT.x + 800, y: SPOT.y };
    const lateIds = drop(lateAt, 5);
    lot(lateAt.x, lateAt.y, 'owner_b');
    sweepAt(T0 + 11 * MIN);
    out.late = { left: has(lateIds) };
    // ③ 터 포기 → 그때부터 10분
    const abAt = { x: SPOT.x + 1200, y: SPOT.y };
    const L3 = lot(abAt.x, abAt.y, 'owner_c');
    const abIds = drop(abAt, 7);
    sweepAt(T0 + 20 * MIN);
    const a20 = has(abIds);
    C.delete(L3.id);
    const tU = T0 + 30 * MIN;
    sweepAt(tU);   // 이 쓸기가 꼬리표를 떼고 droppedAt = tU
    const aU = has(abIds);
    sweepAt(tU + 9 * MIN);
    const a9 = has(abIds);
    sweepAt(tU + 10 * MIN + 6000);
    out.aband = { a20, aU, a9, a10: has(abIds), droppedAtReset: aU ? null : null };
    out.rowsEnd = table();
    out.stat = Object.assign({}, H.t2224().stat);
  }
  process.stdout.write('@@T2224@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}

// ── 부모: 판 다섯(켬 · 끔 · 미끼 · 껐다 켬 둘)을 자식으로 돌려 견준다 ─────────────────────────────────────────
const { execFileSync } = require('child_process');
const LB = require('./lib-bait');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DBR = path.join(require('./lib-tmp').dir('t2224'), 'restart.db');
const DBK = path.join(require('./lib-tmp').dir('t2224k'), 'kill.db');   // [T2260 덧]
function run(arm) {
  const env = Object.assign({}, process.env, { T2224_DBR: DBR, T2224_DBK: DBK }); delete env.T2224_LOT_FLOOR_KEEP; delete env.T2255_DEATH_KEEP;
  let o = ''; try { o = execFileSync(process.execPath, [__filename, '--arm', arm], { stdio: 'pipe', maxBuffer: 64 << 20, timeout: 600000, env }).toString(); } catch (e) { o = String(e.stdout || ''); }   // [T2260 덧] kill -9 팔은 0 아닌 끝
  const i = o.lastIndexOf('@@T2224@@'); return JSON.parse(o.slice(i + 9).split('\n')[0]);
}
const ON = run('on'), OFF = run('off'), BA = run('bait'), SV = run('save'), LD = run('load'), KS = run('ksave'), KL = run('kload');
const SRC = fs.readFileSync(ZP, 'utf8');
console.log('\n=== T2224 제 집터 바닥 짐 ===');
console.log('\n켬(`T2224_LOT_FLOOR_KEEP=1`)');
ok(ON.on && ON.drop.inCount === 30 && ON.drop.tagged === ON.drop.inN && ON.drop.inN >= 1, '켬 — 정본 `tryDropItem` 으로 터 안에 돌 30 · 놓는 순간 꼬리표', `꾸러미 ${ON.drop.inN} · 돌 ${ON.drop.inCount} · 꼬리표 ${ON.drop.tagged}`);
ok(ON.s11.inLeft === ON.drop.inN && ON.s11.inCount === 30, '★① 터 안 돌 30 — 11분 뒤 쓸기에도 남음', `남은 꾸러미 ${ON.s11.inLeft} · 돌 ${ON.s11.inCount}`);
ok(ON.s11.outLeft === 0 && ON.drop.outN >= 1, '★① 터 밖 돌 30 — 11분 뒤 사라짐(종전 10분)', `남은 ${ON.s11.outLeft}/${ON.drop.outN}`);
ok(ON.late.left >= 1, '★② 놓은 뒤 선 터 — 10분 찬 쓸기에서 붙잡음(땅 기준)', `남은 ${ON.late.left}`);
ok(ON.aband.a20 >= 1 && ON.aband.aU >= 1 && ON.aband.a9 >= 1 && ON.aband.a10 === 0, '★③ 터 포기 — 그 순간부터 10분(9분 뒤 남음 · 10분 넘으면 사라짐)', `20분 ${ON.aband.a20} · 포기 순간 ${ON.aband.aU} · +9분 ${ON.aband.a9} · +10분 ${ON.aband.a10}`);
ok(ON.half === 2.5, '[T2229] welcome `uiCfg.lotFloor.half` — 걸음 0.5 가 되는 짐 비율을 무게 곡선에서 거꾸로 셈(2.0 → 0.6 · 3.0 → 0.4 사이 = 2.5)', `half ${ON.half}`);
ok(ON.rows5s === ON.drop.inN && ON.rowsEnd >= 0, '켬 — 쓸기 끝에 꼬리표 짐만 표에 씀(터 밖 짐은 안 씀)', `5초 쓸기 뒤 행 ${ON.rows5s} · 끝 ${ON.rowsEnd}`);
console.log('\n껐다 켬(같은 DB · 앞 존 내림 → 새 존 부팅)');
ok(SV.rows === SV.drop.inN && SV.s11.inCount === 30, '④ 앞 존 — 터 안 돌 30 을 표에 씀', `행 ${SV.rows} · 쓴 바이트 ${SV.stat.bytes} · 맞춤 ${SV.flushMs.toFixed(3)} ms`);
ok(LD.restored.n === SV.drop.inN && LD.restored.count === 30 && LD.restored.stat.restored === SV.drop.inN && LD.restored.stat.tagged >= LD.restored.n, '★④ 새 존 — 부팅 때 돌 30 이 되살아나고 터 꼬리표를 다시 닮', `꾸러미 ${LD.restored.n} · 돌 ${LD.restored.count} · 되살림 ${LD.restored.stat.restored} · 꼬리표 ${LD.restored.stat.tagged}`);
ok(LD.load11.left === LD.restored.n && LD.load11.count === 30, '★④ 되살아난 짐 — 11분 쓸기에도 남음', `돌 ${LD.load11.count}`);
ok(KS.rowsBefore >= 1 && KS.picked === 30 && KS.rowsAfterPick === 0 && KL.restored.n === 0, '★[T2260 덧] kill -9 틈 — 쓸기 뒤 다 주우면 그 자리에서 행 0 · 죽였다 켜도 되살아나는 돌 0(틈 복제 0)', `쓸기 뒤 행 ${KS.rowsBefore} · 주운 돌 ${KS.picked} · 줍고 난 행 ${KS.rowsAfterPick} · 되살림 ${KL.restored.n}`);
console.log('\n끔(`=0`)');
ok(!OFF.on && OFF.s11.inLeft === 0 && OFF.s11.outLeft === 0, '★⑤ 끔 — 터 안 짐도 11분 뒤 사라짐(종전 그대로)', `터 안 남은 ${OFF.s11.inLeft} · 밖 ${OFF.s11.outLeft}`);
ok(OFF.rows5s === -1 && OFF.drop.tagged === 0, '⑤ 끔(+ T2255 끔) — 표 `lot_floor_items` 를 안 만들고 꼬리표 0', `표 ${OFF.rows5s} · 꼬리표 ${OFF.drop.tagged}`);
console.log('\n미끼');
ok(BA.swapN === 1 && BA.on && BA.s11.inLeft === 0, '★미끼 — 쓸기의 켬 한 줄을 걷으면(바꾼 자리 1) 터 안 돌이 11분 뒤 사라져 빨강', `바꾼 자리 ${LB.count(SRC, KEEP_LINE)} · 남은 ${BA.s11.inLeft}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
