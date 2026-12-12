#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2071-fire-on-floor.js — 집 안 바닥 칸 위에 모닥불(노지)을 놓는다 (T2071 · `T2071_FIRE_ON_FLOOR` 끔 기본) ==========
// ★왜 [지시 T2071 · T2055 §0] 방(rooms.js)은 칸 전부에 바닥이 깔려야 서는데, 짓기 문의 같은 칸 충돌("이미 0F에 건축물이 있습니다")이
//   바닥 칸 위 모닥불을 막아 플레이어 지붕 아래 불(ρ > 0)이 실제 길로 안 생겼다. 고침 = 켬에서 1층의 바닥 ↔ 모닥불 짝만 충돌에서 뺀다(한 줄).
// 판(운영 함수 그대로 — 존 아이 · 임시 DB · 짓기는 운영 짓기 문 `_tryBuildAt` · 색인은 운영 `rebuildSpatialIndex` 로 세운 뒤에 놓는다):
//   5 × 5 집(바닥 25 · 벽 19 · 문 1) → 가운데 칸에 모닥불 → ⓐ 놓임 · 바닥 그대로 · 방 그대로(25칸) · 불 자리 실내 · 지붕 몫 1
//   → 청크 끄고 다시 켬(DB 에서 다시 읽음) → ⓑ 불 · 바닥 둘 다 다시 섬 · 방 그대로 · ⓒ 빈 칸에 먼저 놓은 불 위에 바닥도 깔린다(차례 무관)
//   ⓓ (T1565 켬) 불이 다 타면 곁(100 px 안) 플레이어에게 "🔥 불이 꺼졌습니다" 한 줄 · 먼 사람은 없음
//   끔 판: ⓔ 종전 — 바닥 칸 위 모닥불 거절 "이미 0F에 건축물이 있습니다" · 놓인 불 0
// 미끼: ㉠ 충돌 문 한 줄을 뺀 사본 → ⓐ 빨강(거절) ㉡ 꺼짐 알림 부름을 뺀 사본 → ⓓ 빨강(글 0)
// [T2083] ⓗ 움집 가운데 칸(화덕 자리)에 불 · ⓘ 낡음 끔에서 지은 지 0 · 30 · 180날 움집의 불 지붕 몫이 같다(1) · ⓙ 끔 = 가운데 칸 거절
//   미끼 ㉢ 불 길을 `_t1438Roof`(나이 읽음)로 되돌린 사본 → ⓘ 빨강 ㉣ '움집' 행 짝을 뺀 사본 → ⓗ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [["    if (T2071_FIRE_ON_FLOOR && floor === 0 && ((type === 'campfire' && (b.type === 'floor' || b.type === 'hut')) || (type === 'floor' && b.type === 'campfire'))) continue;", '    // 미끼 ㉠']],
  b2: [['_ffSave(b, true); _ffOutSay(b); }', '_ffSave(b, true); }']],
  b3: [['let _ffRoofFn = (b) => _t2083Roof(b, ', 'let _ffRoofFn = (b) => _t1438Roof(b, ']],   // ★[T2083] 불 길이 다시 이엉 나이를 읽는 사본
  b4: [["(type === 'campfire' && (b.type === 'floor' || b.type === 'hut'))", "(type === 'campfire' && b.type === 'floor')"]],   // ★[T2083] 움집 가운데 칸을 다시 막는 사본
};
function child(dbFile, arm) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39870)), DB_PATH: dbFile, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === ZFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 600) }));
  const Zone = require(ZFILE);
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const notes = [];
  const A = { pid: 'pT2071', playerId: 'test_A', name: 'A', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } catch (e) {} } }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1' };
  const bld = (t, x, y, side) => { A.x = x * S + S / 2; A.y = y * S + S / 2; return !!B._tryBuildAt(A, t, 0, side || null, null, { skipCost: true, atX: A.x, atY: A.y }) ? 1 : 0; };
  const out = { on: !!F.T2071_FIRE_ON_FLOOR, ff: !!F.T1565_FIRE_FUEL };
  try {
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -10; dx < 17 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
    B.activateChunk(ck[0] + 1, ck[1]); B.active().add(CM.keyOf(ck[0] + 1, ck[1]));   // ★[T2083] 움집(동쪽 칸)이 청크를 넘어도 색인에 든다
    B.activateChunk(ck[0], ck[1]); B.active().add(CM.keyOf(ck[0], ck[1])); B.rebuildIdx();   // 활성 칸(플레이어가 선 칸과 같은 셈) · 색인이 서 있어야 짓기 문의 충돌 칸이 운영과 같다(T2055 — 색인 없는 판은 충돌을 못 봄)
    let n = 0;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) n += bld('floor', x0 + dx, y0 + dy);
    for (let dx = 0; dx < 5; dx++) { n += bld('wall', x0 + dx, y0, 'N'); if (dx !== 2) n += bld('wall', x0 + dx, y0 + 5, 'N'); }
    for (let dy = 0; dy < 5; dy++) { n += bld('wall', x0 - 1, y0 + dy, 'E'); n += bld('wall', x0 + 4, y0 + dy, 'E'); }
    n += bld('door', x0 + 2, y0 + 5, 'N');
    out.built = n;
    B.rebuildIdx(); B.roomsFlush(); B.roomsFlush();
    const room0 = B.Rooms.roomAt(x0 + 2, y0 + 2, 0); out.room0 = room0 ? room0.cells.size : 0;
    const n0 = notes.length;
    out.placed = bld('campfire', x0 + 2, y0 + 2);
    out.note = notes.slice(n0).join(' | ');
    const fires = () => Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === 'test_A');
    out.fires = fires().length;
    B.rebuildIdx(); B.roomsFlush(); B.roomsFlush();
    const look = () => {
      const r = B.Rooms.roomAt(x0 + 2, y0 + 2, 0), f = fires().find((b) => Math.floor(b.x / S) === x0 + 2 && Math.floor(b.y / S) === y0 + 2);
      return { room: r ? r.cells.size : 0, floor: !!B.findFloorTile(x0 + 2, y0 + 2, 0), fire: !!f, indoor: f ? !!B.isIndoorAt(f) : null, roof: f ? B._t1438Roof(f, B.isIndoorAt(f)) : null };
    };
    out.a = look();
    B.deactivateChunk(ck[0], ck[1], new Set()); B.activateChunk(ck[0], ck[1]); B.active().add(CM.keyOf(ck[0], ck[1])); B.rebuildIdx(); B.roomsFlush(); B.roomsFlush();
    out.b = look();
    out.dbRows = B.db.db.prepare("SELECT type, COUNT(*) n FROM buildings WHERE owner_id = 'test_A' AND type IN ('campfire','floor') GROUP BY type").all().map((r) => r.type + ':' + r.n).sort().join(' ');
    // ⓒ 차례 무관 — 집 서쪽 빈 칸에 불 먼저, 그 위에 바닥
    out.c = { fire: bld('campfire', x0 - 6, y0 + 2) }; B.rebuildIdx(); out.c.floor = bld('floor', x0 - 6, y0 + 2);
    // ⓓ 꺼짐 알림(T1565 켬) — 곁 A(40 px) · 먼 사람 C(300 px)
    if (out.ff && out.a.fire) {
      const f = fires().find((b) => Math.floor(b.x / S) === x0 + 2 && Math.floor(b.y / S) === y0 + 2);
      const cn = []; const C = { pid: 'pT2071c', playerId: 'test_C', name: 'C', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') cn.push(m.text); } catch (e) {} } }, x: f.x + 300, y: f.y, floor: 0 };
      A.x = f.x + 40; A.y = f.y; B.players.set(A.pid, A); B.players.set(C.pid, C);
      F._ffTouch(f, Date.now()); const k0 = notes.length;
      f._ffS.lumps = []; F._ffSweep();
      out.d = { near: notes.slice(k0), far: cn, lit: f.data.fire.lit };
      B.players.delete(A.pid); B.players.delete(C.pid);
    }
    // ⓗ [T2083] 움집 — 운영 굴착 · 세 단계(`tryHutStart` · `tryHutAdvance`) → 가운데 칸(화덕 자리 · '움집' 행 칸)에 불 → 지은 지 0 · 30 · 180날의 불 지붕 몫
    {
      Object.assign(A.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 }); A.toolItems.push({ id: 'pk1', type: 'pickaxe', d: 999 });
      const hx = x0 + 12, hy = y0 + 3; A.x = hx * S + S / 2; A.y = hy * S + S / 2;
      H.tryHutStart(A, A.x, A.y);
      const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === 'test_A').pop();
      for (let i = 0; i < 4 && site() && site().type === 'hut_site'; i++) H.tryHutAdvance(A, site().id);
      const h = site(); B.rebuildIdx(); B.roomsFlush(); B.roomsFlush();
      const fc = h ? [Math.floor(h.x / S), Math.floor(h.y / S)] : null;
      const hn = notes.length;
      const placed = h && h.type === 'hut' ? bld('campfire', fc[0], fc[1]) : 0; B.rebuildIdx();
      const f = Array.from(B.buildings.values()).find((b) => b.type === 'campfire' && b.ownerId === 'test_A' && Math.floor(b.x / S) === (fc || [])[0] && Math.floor(b.y / S) === (fc || [])[1]);
      out.h = { hut: h && h.type, floors: Array.from(B.buildings.values()).filter((b) => b.type === 'floor' && b.ownerId === 'test_A' && b.data && Array.isArray(b.data.hut)).length, placed, note: notes.slice(hn).join(' | '),
        hutRow: !!(h && B.buildings.get(h.id)), indoor: f ? !!B.isIndoorAt(f) : null, ages: [] };
      if (f && h) {
        const R2 = Zone.__t2002Bind();
        for (const age of [0, 30, 180]) { h.data.dkT = H._t1438Now() - age; out.h.ages.push({ age, ff: +(+R2.ffRoof(f)).toFixed(6), raw: +(+B._t1438Roof(f, true)).toFixed(6), env: +(+F._ffEnv(f, 320).rho).toFixed(6) }); }
      }
    }
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2071');
function run(arm, env1) {
  const db = path.join(TMPD, `w-${arm}-${process.pid}.db`); const rm = () => { for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } }; rm();
  const env = Object.assign({}, process.env); delete env.T2071_FIRE_ON_FLOOR; delete env.T1565_FIRE_FUEL; Object.assign(env, env1);
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  rm();
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
const BOTH = { T2071_FIRE_ON_FLOOR: '1', T1565_FIRE_FUEL: '1' };
console.log('\n=== 집 안 바닥 칸 위에 모닥불 (T2071) ===');
const ON = run('on', BOTH), OFF = run('off', { T2071_FIRE_ON_FLOOR: '0', T1565_FIRE_FUEL: '0' }), OFF1 = run('off1', { T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '0' });   // ★[T2113] T2071 켬 기본 — 끔 팔은 '0'
ok(!ON.err && !OFF.err && !OFF1.err, '[전제] 아이 셋이 다 돌았다', [ON.err, OFF.err, OFF1.err].filter(Boolean).join(' | '));
ok(ON.on === true && ON.ff === true && OFF.on === false && OFF1.on === false, '[전제] 손잡이 — 켬 판만 T2071 켬');
ok(ON.built === 45 && ON.room0 === 25, '[전제] 운영 짓기 문으로 집 45 · 방 25칸(색인을 세운 뒤 놓는다)', `${ON.built} · ${ON.room0}`);
const A_ = (o) => o && o.placed === 1 && o.fires === 1 && o.a && o.a.room === 25 && o.a.floor && o.a.fire && o.a.indoor === true && o.a.roof === 1;
ok(A_(ON), 'ⓐ ★★바닥 칸 위에 불이 놓이고 · 바닥 그대로 · 방 그대로 25칸 · 불 자리 실내 · 지붕 몫 1', JSON.stringify(ON.a));
ok(ON.b && ON.b.room === 25 && ON.b.floor && ON.b.fire && ON.b.roof === 1 && ON.dbRows === 'campfire:1 floor:25', 'ⓑ 청크를 끄고 다시 켜도(DB 에서 다시 읽음) 불 · 바닥 · 방 그대로', `${JSON.stringify(ON.b)} · ${ON.dbRows}`);
ok(ON.c && ON.c.fire === 1 && ON.c.floor === 1, 'ⓒ 차례 무관 — 먼저 놓은 불 위에도 바닥이 깔린다', JSON.stringify(ON.c));
const D_ = (o) => o && o.d && o.d.lit === false && o.d.near.some((t) => /불이 꺼졌습니다$/.test(t)) && o.d.far.length === 0;
ok(D_(ON), 'ⓓ (T1565 켬) 불이 다 타면 곁 플레이어에게 "🔥 불이 꺼졌습니다" · 300 px 사람은 없음', JSON.stringify(ON.d));
for (const [nm, o] of [['끔', OFF], ['T1565 만 켬', OFF1]]) ok(o.placed === 0 && o.fires === 0 && /이미 0F에 건축물이 있습니다/.test(o.note) && o.a.room === 25 && o.c.fire === 1 && o.c.floor === 0,
  `ⓔ ${nm} = 종전 — 바닥 칸 위 불 거절("이미 0F에 건축물이 있습니다") · 불 위 바닥도 거절`, `${o.placed} · ${o.note} · ${JSON.stringify(o.c)}`);
// ⓗ [T2083] 움집 가운데 칸 · 낡음 끔에서 나이 안 읽음
const HUT = (o) => o && o.h && o.h.hut === 'hut' && o.h.floors === 24 && o.h.placed === 1 && o.h.hutRow === true && o.h.indoor === true;
ok(HUT(ON), 'ⓗ ★움집(운영 굴착 · 세 단계 · 바닥 24) 가운데 칸(화덕 자리 · \'움집\' 행 칸)에 불이 놓이고 · 움집 행 그대로 · 불 자리 실내', JSON.stringify(ON.h && Object.assign({}, ON.h, { ages: undefined })));
const AGE = (o) => o && o.h && o.h.ages.length === 3 && o.h.ages.every((a) => a.ff === 1 && a.env === 1);
const RAWLOW = (o) => o && o.h && o.h.ages.length === 3 && o.h.ages[1].raw < 1 && o.h.ages[2].raw < o.h.ages[1].raw;
ok(RAWLOW(ON), '[전제] ★자명 통과 금지 — 나이를 실제로 바꿨다(낡음 셈 `_t1438Roof` 는 30 · 180날에 1 밑으로 내려간다)', JSON.stringify(ON.h && ON.h.ages.map((a) => [a.age, a.raw])));
ok(AGE(ON), 'ⓘ ★★낡음 끔 — 지은 지 0 · 30 · 180날 움집의 불 지붕 몫이 같다(1 · 땔감 식 ρ 도 1)', JSON.stringify(ON.h && ON.h.ages));
ok(OFF.h && OFF.h.hut === 'hut' && OFF.h.placed === 0 && /이미 0F에 건축물이 있습니다/.test(OFF.h.note), 'ⓙ 끔 = 종전 — 움집 가운데 칸 불 거절', `${OFF.h && OFF.h.placed} · ${OFF.h && OFF.h.note}`);
console.log('\n미끼');
const zsrc = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(zsrc, BAITS.b1[0][0]), k2 = LB.count(zsrc, BAITS.b2[0][0]);
const k3 = LB.count(zsrc, BAITS.b3[0][0]), k4 = LB.count(zsrc, BAITS.b4[0][0]);
const M1 = run('b1', BOTH), M2 = run('b2', BOTH), M3 = run('b3', BOTH), M4 = run('b4', { T2071_FIRE_ON_FLOOR: '1', T1565_FIRE_FUEL: '0' });   // ★[T2096] ㉣ 은 T1565 끔으로 — 켬이면 T2096 화덕 칸 문이 같은 칸을 따로 연다
ok(k1 === 1 && !M1.err && !A_(M1), '미끼 ㉠ — 바꾼 자리 1곳(충돌 문 한 줄 뺌) → ⓐ 빨강', `${k1} · ${M1.placed}`);
ok(k2 === 1 && !M2.err && A_(M2) && !D_(M2), '미끼 ㉡ — 바꾼 자리 1곳(꺼짐 알림 부름 뺌) → ⓓ 빨강', `${k2} · ${JSON.stringify(M2.d)}`);
ok(k3 === 1 && !M3.err && HUT(M3) && !AGE(M3), '미끼 ㉢ — 바꾼 자리 1곳(불 길을 낡음 셈으로 되돌림) → ⓘ 빨강', `${k3} · ${JSON.stringify(M3.h && M3.h.ages)}`);
ok(k4 === 1 && !M4.err && A_(M4) && !HUT(M4), '미끼 ㉣ — 바꾼 자리 1곳(움집 행 짝 뺌) → ⓗ 빨강', `${k4} · ${M4.h && M4.h.placed}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
