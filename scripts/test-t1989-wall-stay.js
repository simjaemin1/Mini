#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1989-wall-stay.js — 플레이어가 세운 벽은 보는 사람이 없어도 벽(T1989 · 손잡이 `T1989_WALL_STAY` 켬 기본(T2013) · 되돌림 `=0`) ==========
//
// ★왜 [지시 T1989 · S4 T1983 회부 2 · PM 결정(족보 1380)] T1983 판: 청크가 꺼지면 `deactivateChunk` 가 플레이어 벽을 메모리에서 내리고, 꺼진 청크에서도
//   걷는 몸의 걸음 술어(`_edgeScan`)는 메모리 건물만 봐서 플레이어가 떠난 사이 · 서버가 다시 뜬 뒤 마을 사람이 그 벽을 지났다(9명 10번 · 곁에 있으면 0).
//   켬 = 머무는 표(벽 · 문 — `_edgeScan` 의 그 둘 · 플레이어 것만): 부팅 때 DB 에서 먼저 올리고 · 청크 끌 때 넘겨받고 · DB 문으로 빠진다.
// 판(운영 함수 그대로 · 사본 0 — 존 아이 · 한반도 존을 임시 DB 로 · 마을 층 끔):
//   ㉮ 첫 부팅: 플레이어 벽(운영 짓기 문 `_tryBuildAt`) · 마을 벽(DB 행 `npc_` — 메모리에 없음) → 걸음 술어 `isBlockedByWall`(변을 넘는 한 걸음)
//     ① 깨어 있음 = 막힘 ② 청크 끔(`deactivateChunk` — 메모리에서 내림) = 켬 막힘 · 끔 지나감(종전) · 마을 벽(DB 만)은 둘 다 지나감(마을 것은 이 고침 밖)
//     ③ 청크 켬(`activateChunk` — 다시 올림) = 막힘 · 표 한 줄(두 번 안 실림) ④ 잠든 채 부서짐(`db.updateBuildingData` damaged) = 지나감 · 고침 = 다시 막힘
//     ⑤ 잠든 채 부숨(`_t1423BreakE` — 캐러밴 · 몸이 치는 그 몸통 · DB 행 지움) = 지나감 · 표에서 빠짐
//   ㉯ 죽였다 뜸(같은 DB · 새 아이 · 청크 안 켬): ⑥ 켬 = 부팅이 올린 벽이 막음 · 끔 = 지나감 ⑦ 그 뒤 청크 켬 = 막힘 · 헐기(`doDismantleBuilding` — 주인 손짓) = 지나감 · 표에서 빠짐
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언): ㉠ 끔 판 자체(종전 = 잠든 벽을 지나감 — ② ⑥ 이 갈려야) · ㉡ 걸음 술어가 머무는 표를 안 보는 사본 → 켬인데 ② ⑥ 빨강
// 실행: node scripts/test-t1989-wall-stay.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');   // [T1383] 미끼 사본의 바꾼 자리를 센다
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAIT_AT = ['  if (T1989_WALL_STAY && _t1989.byId.size) {   // ★[T1989] 켬', '  if (false && T1989_WALL_STAY && _t1989.byId.size) {   // 미끼 ㉡ — 걸음 술어가 머무는 표를 안 본다 · ★[T1989] 켬'];
function baitHook(on) {
  if (!on) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === ZFILE) {
      const n = LB.count(content, BAIT_AT[0]);
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(BAIT_AT[0], BAIT_AT[1]);
    }
    return _c.call(this, content, filename);
  };
}

// ── 존 아이 ─────────────────────────────────────────────────────────
function zoneChild(phase, dbFile, bait) {
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(39720));
  process.env.DB_PATH = dbFile;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  baitHook(bait === 'bait');
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE);
  console.log = _log;
  const B = Zone.__t1989Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager;
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const out = { on: B.T1989_WALL_STAY, phase };
  const ck = (cx, cy) => ({ cx: Math.floor(cx * S / CM.chunkSize), cy: Math.floor(cy * S / CM.chunkSize) });
  //   한 걸음: 칸 (x, y-1) 가운데 → (x, y) 가운데 = (x, y) 의 N 변을 넘는다
  const cross = (x, y) => !!B.isBlockedByWall(x * S + S / 2, y * S + S / 2, x * S + S / 2, (y - 1) * S + S / 2, 0);
  const off = (x, y) => { const c = ck(x, y); B.deactivateChunk(c.cx, c.cy, new Set()); return !B.buildings.size || ![...B.buildings.values()].some((b) => Math.floor(b.x / CM.chunkSize) === c.cx && Math.floor(b.y / CM.chunkSize) === c.cy); };
  const onC = (x, y) => { const c = ck(x, y); B.activateChunk(c.cx, c.cy); };
  const A = { playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: { wood: 50, stone: 50, plank: 50 }, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1', tools: {}, hp: 100, maxHp: 100 };
  const wallAt = (x, y) => [...B.buildings.values()].find((b) => b.ownerId === A.playerId && b.type === 'wall' && Math.floor(b.x / S) === x && Math.floor(b.y / S) === y);
  const T = () => ({ n: B._t1989.byId.size, st: Object.assign({}, B._t1989.st) });
  //   자리 — 둘레 칸이 다 뭍인 한 칸(같은 청크 안 · 청크 가운데 쪽)
  let P = null;
  const cs = CM.chunkSize / S;
  for (let cy = 4; cy < CM.colsY - 4 && !P; cy++) for (let cx = 4; cx < CM.colsX - 4 && !P; cx++) {
    const x = cx * cs + 8, y = cy * cs + 8; let okA = true;
    for (let dy = -2; dy <= 2 && okA; dy++) for (let dx = -2; dx <= 6 && okA; dx++) if (blk(x + dx, y + dy)) okA = false;
    if (okA) P = [x, y];
  }
  out.P = P;
  if (phase === 'a') {
    const [x, y] = P;
    A.x = x * S + S / 2; A.y = y * S + S / 2;
    const r = B._tryBuildAt(A, 'wall', 0, 'N', null, { skipCost: true }); const w = wallAt(x, y);
    out.built = { r: !!r, id: w ? w.id : null, dbId: w ? w.dbId : null };
    const vdb = B.db.insertBuilding({ type: 'wall', owner_id: 'npc_9', owner_name: '마을', x: (x + 2) * S, y: y * S, data: JSON.stringify({ side: 'N' }) });
    out.vil = { dbId: Number(vdb) };
    out.t0 = T();
    out.r1 = cross(x, y);                                     // ① 깨어 있음
    out.off1 = off(x, y);
    out.r2 = cross(x, y); out.r2v = cross(x + 2, y);          // ② 잠듦 · 마을 벽(DB 만)
    out.t2 = T();
    onC(x, y);
    out.r3 = cross(x, y); out.mem3 = !!(w && B.buildings.has(w.id)); out.t3 = T();   // ③ 다시 켬
    off(x, y);
    B.db.updateBuildingData(w.dbId, JSON.stringify({ side: 'N', hp: 0, damaged: true })); out.r4 = cross(x, y);   // ④ 잠든 채 부서짐
    B.db.updateBuildingData(w.dbId, JSON.stringify({ side: 'N' })); out.r4b = cross(x, y);                       //    고침
    const e = B._t1423Ent({ id: w.id, dbId: w.dbId, type: 'wall', ownerId: A.playerId, ownerName: 'A', x: w.x, y: w.y, data: { side: 'N' }, floor: 0 });
    try { out.brk = !!B._t1423BreakE(e, null); } catch (x2) { out.brkErr = String(x2.message); }
    out.r5 = cross(x, y); out.t5 = T(); out.in5 = B._t1989.byId.has(w.id);   // ⑤ 잠든 채 부숨
    //   ㉯ 에 넘길 벽 하나(두 칸 옆) — DB 에 남긴다
    onC(x + 4, y); A.x = (x + 4) * S + S / 2; A.y = y * S + S / 2;
    B._tryBuildAt(A, 'wall', 0, 'N', null, { skipCost: true }); const w2 = wallAt(x + 4, y); out.w2 = w2 ? { id: w2.id, dbId: w2.dbId } : null;
  } else {
    const x = P[0] + 4, y = P[1];
    out.mem6 = [...B.buildings.values()].some((b) => b.ownerId === A.playerId);
    out.t6 = T();
    out.r6 = cross(x, y);                                     // ⑥ 다시 뜬 뒤(청크 안 켬)
    onC(x, y); const w2 = wallAt(x, y); out.r7 = cross(x, y); out.t7 = T();
    A.x = x * S + S / 2; A.y = y * S + S / 2;
    try { B.doDismantleBuilding(A, w2 && w2.id); } catch (x2) { out.disErr = String(x2.message); }
    out.r7d = cross(x, y); out.in7 = !!(w2 && B._t1989.byId.has(w2.id)); out.dis = !(w2 && B.buildings.has(w2.id));
  }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}
if (process.argv[2] === 'child') { zoneChild(process.argv[3], process.argv[4], process.argv[5]); return; }

// ── 어미 ─────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t1989');
function run(arm, phase, db) {
  const env = Object.assign({}, process.env); delete env.T1989_WALL_STAY;
  if (arm === 'off') env.T1989_WALL_STAY = '0';   // ★[T2013] 켬 기본 — 켬 · 미끼 팔은 미설정(= 켬), 끔 팔은 되돌림 `=0`
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', phase, db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
  return JSON.parse(line.slice(2));
}
function arm(name) {
  const db = path.join(TMPD, `w-${name}-${process.pid}.db`);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  const a = run(name, 'a', db), b = a.err ? { err: 'a 실패' } : run(name, 'b', db);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  return { a, b };
}
console.log('\n=== 플레이어가 세운 벽은 보는 사람이 없어도 벽 (T1989) ===');
const ON = arm('on'), OFF = arm('off');
const a = ON.a, b = ON.b, oa = OFF.a, ob = OFF.b;
ok(!a.err && !b.err && !oa.err && !ob.err, '[전제] 네 아이가 다 돌았다', [a.err, b.err, oa.err, ob.err].filter(Boolean).join(' | '));
ok(a.on === true && oa.on === false, '[전제] 손잡이 — 켬 판 켬 · 끔 판 끔', `${a.on} · ${oa.on}`);
ok(a.built && a.built.r && a.built.id && a.off1 === true, '[전제] 운영 짓기 문으로 플레이어 벽이 섰고 · 청크를 끄니 메모리에서 내려갔다', JSON.stringify(a.built) + ` 내림 ${a.off1}`);

console.log('\n㉮ 첫 부팅 — 켬');
ok(a.r1 === true, '① 깨어 있는 벽 — 막힘', a.r1);
ok(a.r2 === true, '② ★★청크가 꺼져도(메모리에서 내려가도) 막힘', `${a.r2} · 표 ${a.t2 && a.t2.n} · 넘겨받음 ${a.t2 && a.t2.st.kept}`);
ok(a.r2v === false && a.t0 && a.t0.n === 1, '② 마을 벽(`npc_` · DB 만)은 표 밖 — 지나감(이 고침은 플레이어 것만)', `${a.r2v} · 표 ${a.t0 && a.t0.n}`);
ok(a.r3 === true && a.mem3 === true && a.t3 && a.t3.n === 1, '③ 청크 다시 켬 — 막힘 · 메모리에 올라옴 · 표는 한 줄(두 번 안 실림)', `${a.r3} · 메모리 ${a.mem3} · 표 ${a.t3 && a.t3.n}`);
ok(a.r4 === false && a.r4b === true, '④ 잠든 채 부서짐(DB data damaged) = 지나감 · 고치면 다시 막힘', `${a.r4} · ${a.r4b}`);
ok(a.brk === true && a.r5 === false && a.in5 === false && a.t5 && a.t5.st.del >= 1, '⑤ 잠든 채 부숨(`_t1423BreakE` · DB 행 지움) = 지나감 · 표에서 빠짐', `${a.r5} · 표에 ${a.in5} · 지움 ${a.t5 && a.t5.st.del} ${a.brkErr || ''}`);

console.log('\n㉯ 죽였다 뜸(같은 DB · 청크 안 켬) — 켬');
ok(b.mem6 === false && b.t6 && b.t6.st.boot === 1, '[전제] 다시 뜬 판 — 플레이어 벽은 메모리에 없고(청크 꺼짐) · 부팅이 표에 하나 올렸다', `메모리 ${b.mem6} · 부팅 ${b.t6 && b.t6.st.boot}`);
ok(b.r6 === true, '⑥ ★★다시 뜬 뒤 봇이 오기 전에도 막힘', b.r6);
ok(b.r7 === true && b.t7 && b.t7.n === 1, '⑦ 청크 켬 — 막힘 · 표 한 줄', `${b.r7} · 표 ${b.t7 && b.t7.n}`);
ok(b.dis === true && b.r7d === false && b.in7 === false, '⑦ 주인이 헐기(`doDismantleBuilding`) = 지나감 · 표에서 빠짐', `헐림 ${b.dis} · ${b.r7d} · 표에 ${b.in7} ${b.disErr || ''}`);

console.log('\n끔 = 종전');
ok(oa.r1 === true && oa.r3 === true && oa.r4 === false && oa.r5 === false && oa.t2 && oa.t2.n === 0 && ob.t6 && ob.t6.n === 0, '끔 — 깨어 있으면 막힘 · 표 0(한 줄도 안 닿음)', `① ${oa.r1} ③ ${oa.r3} · 표 ${oa.t2 && oa.t2.n} · ${ob.t6 && ob.t6.n}`);
ok(oa.r2 === false && ob.r6 === false && a.r2 === true && b.r6 === true, '미끼 ㉠ — 끔 판(종전)은 잠든 벽 · 다시 뜬 뒤 벽을 지나간다(② ⑥ 이 켬과 갈림 = 판이 그 차이를 잡는다)', `바꾼 자리 1(손잡이) · 끔 ② ${oa.r2} ⑥ ${ob.r6} ↔ 켬 ${a.r2} · ${b.r6}`);

console.log('\n미끼 ㉡ — 걸음 술어가 머무는 표를 안 보는 사본(켬)');
const zsrc = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), nb = LB.count(zsrc, BAIT_AT[0]);
const BT = arm('bait');
ok(nb === 1 && !BT.a.err && BT.a.on === true && BT.a.r2 === false && BT.b.r6 === false, '미끼 ㉡ — 켬인데 ② ⑥ 이 빨강(지나감)이 된다', `바꾼 자리 ${nb} · ② ${BT.a.r2} · ⑥ ${BT.b.r6} ${BT.a.err || BT.a.baitErr || ''}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
