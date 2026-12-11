#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2046-decay-far.js — 꺼진 칸의 플레이어 집도 낡음 답이 곁과 같다(T2046 · `T1438_DECAY` · `T1536_DECAY_REST` 안쪽 · 끔 기본) ==========
//
// ★왜 [지시 T2046 · T2041 3절] 방 기억(`T2023_ROOM_STAY`) 위에서 낡음 손잡이를 켜면 두 칸이 곁과 갈렸다:
//   ① 비운 사이 0 에 닿은 벽이 꺼진 칸에서 방을 안 풀었다(표 갈래가 내릴 때 `data` 만 읽음) ② 꺼진 칸 바닥 걸음 배율이 1(표 항목에 `_born` 이 없어 "방금 지음").
//   고침 = ② 표 항목에 태어난 시각(메모리 `_born` · 부팅 행 `created_at`) ① 표 갈래가 `damaged` 곁에 지금 낡음을 읽고 · 하루 조각이 표 항목도 돌아 0 에 닿은 둘레를 다시 판정.
// 판(운영 함수 그대로 · 사본 0 — 존 아이 · 한반도 존을 임시 DB 로 · 마을 층 끔 · 짓기는 운영 짓기 문 `_tryBuildAt` · 시계 주입 `_t1332SetClock`):
//   판 a: 5 × 5 집(바닥 25 · 벽 19 · 문 1) · 동쪽 가운데 벽은 수명 몫 0.25 만 남게 적음 → 청크 끔 → 시계를 벽 수명의 0.5 만큼(벽시계도 같이) →
//     하루 조각 한 바퀴(표 항목) → ⓐ 약한 벽 참 hp 0 이고 방이 풀림 ⓑ 방 안 바닥 걸음 배율 = 참값(그 행을 새로 읽은 값)
//   판 b(같은 DB 로 다시 뜸 · 청크 안 켬 · 같은 시각): ⓒ ⓐ ⓑ 와 같은 답
//   끔 판(손잡이 미설정): ⓓ 표 항목에 `_born` 칸 없음 · 방은 그대로(낡음 없음 = 종전)
// 미끼: ㉠ ① 표 갈래 낡음 읽기 · 표 하루 조각을 끈 사본 → ⓐ 가 빨강(방 남음) ㉡ ② 태어난 시각 싣기를 끈 사본 → ⓑ 가 빨강(걸음 1)
// 숫자 하나 박지 않음(벽 수명 · 걸음 배율은 제품 `decay.js` 에서 읽음)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');   // [T1383] 미끼 사본의 바꾼 자리를 센다
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [['      if (T1438_DECAY && _t2046Out(b)) continue;', '      // 미끼 ㉠'], ['  _t2046TabSlice();   // ★[T2046 ①]', '  // 미끼 ㉠']],
  b2: [['...((T1438_DECAY && Number.isFinite(b._born)) ? { _born: b._born } : null)', '...null'], ['  if (T1438_DECAY && Number.isFinite(b._born)) e._born = b._born;', '  // 미끼 ㉡'],
    [', _born: r.created_at })) n++;', ' })) n++;']   /* 부팅 둘(벽 · 바닥 표) = 2 자리 */, ['b._born = (buildings.get(b.id) !== b && b.dbId) ? _t2046Created(b.dbId) : Date.now();', 'b._born = Date.now();   // 미끼 ㉡']],
};
function baitHook(arm) {
  const pairs = BAITS[arm]; if (!pairs) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === ZFILE) {
      for (const [a, b] of pairs) {
        const n = LB.count(content, a);
        if (n < 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
        content = content.split(a).join(b);
      }
    }
    return _c.call(this, content, filename);
  };
}

// ── 존 아이 ─────────────────────────────────────────────────────────
function zoneChild(phase, dbFile, arm) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39790)), DB_PATH: dbFile,
    ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  baitHook(arm);
  const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 600) }));
  const Zone = require(ZFILE);
  console.log = _log;
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const on = !!H.T1438_DECAY;
  const out = { on, rest: !!H.T1536_REST, phase };
  const meta = on ? H._t1438Meta() : null, EP = meta ? meta.epoch : 0, DAYMS = on ? H._t1438DayMs() : 1;
  let T = EP + 1000; if (on) H._t1332SetClock(() => T);
  const _realNow = Date.now; let shift = 0; Date.now = () => _realNow() + shift;   // 벽시계도 사유지 시계와 같이 민다(운영처럼)
  const jump = (life) => { if (on) { T = EP + 1000 + 0.5 * life * DAYMS; shift = T - EP - 1000; } };
  const rowOf = (id) => B.db.db.prepare('SELECT id, type, owner_id, x, y, data, created_at FROM buildings WHERE id = ?').get(id);
  const truthOf = (id) => { const r = rowOf(id); const d = JSON.parse(r.data || '{}'); return { id: 'b' + r.id, dbId: r.id, type: r.type, ownerId: r.owner_id, x: r.x, y: r.y, data: d, floor: d.floor | 0, _born: r.created_at }; };
  const read = (W) => {
    const r = B.Rooms.roomAt(W.x0 + 1, W.y0 + 1, 0), o = { room: r ? r.id : null, n: r ? r.cells.size : 0, mem: B.buildings.has(W.weak) };
    const e = B._t1989.byId.get(W.weak), f = B._t2023.byId.get(W.floor);
    o.weakBorn = !!(e && Object.prototype.hasOwnProperty.call(e, '_born')); o.floorBorn = !!(f && Object.prototype.hasOwnProperty.call(f, '_born'));
    if (on) {
      const now = H._t1438Now(), tw = H._t1438Hp(truthOf(+W.weak.slice(1)), now), tf = H._t1438Hp(truthOf(+W.floor.slice(1)), now);
      o.weakHp = tw && tw.hp; o.floorX = tf && tf.hp / tf.max;
      if (H.T1536_REST) { o.walk = H._t1536FloorWalk(W.x0 + 1, W.y0 + 1, 0); o.walkTrue = H.Decay.t1536Walk(o.floorX); }
    }
    return o;
  };
  try {
    if (phase === 'b') {
      const W = JSON.parse(process.env.T2046_W);
      jump(W.life);
      B.roomsFlush(); B.roomsFlush();
      if (on) out.lap = B._t2046Lap();
      B.roomsFlush();
      out.b = read(W); out.act = B.activeKeys().has(W.K);
      return done(out);
    }
    const A = { playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1' };
    const bld = (t, x, y, side) => { A.x = x * S + S / 2; A.y = y * S + S / 2; return !!B._tryBuildAt(A, t, 0, side || null, null, { skipCost: true, atX: A.x, atY: A.y }) ? 1 : 0; };
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 8 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)], K = CM.keyOf(ck[0], ck[1]);
    let n = 0;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) n += bld('floor', x0 + dx, y0 + dy);
    for (let dx = 0; dx < 5; dx++) { n += bld('wall', x0 + dx, y0, 'N'); if (dx !== 2) n += bld('wall', x0 + dx, y0 + 5, 'N'); }
    for (let dy = 0; dy < 5; dy++) { n += bld('wall', x0 - 1, y0 + dy, 'E'); n += bld('wall', x0 + 4, y0 + dy, 'E'); }
    n += bld('door', x0 + 2, y0 + 5, 'N');
    out.built = n;
    const mine = (pred) => Array.from(B.buildings.values()).find((b) => b.ownerId === 'test_A' && pred(b));
    const wk = mine((b) => b.type === 'wall' && b.data.side === 'E' && b.x === (x0 + 4) * S && b.y === (y0 + 2) * S);
    const fl = mine((b) => b.type === 'floor' && b.x === (x0 + 1) * S + S / 2 && b.y === (y0 + 1) * S + S / 2);
    let life = 1;
    if (on) {
      const k = H.Decay.kindOf('wall', wk.data); life = 1 / H.Decay.partRate(k.parts[0]);
      wk.data.hp = k.maxHp * 0.25; wk.data.dkT = H._t1438Now(); B.db.updateBuildingData(wk.dbId, JSON.stringify(wk.data));
    }
    const W = { x0, y0, K, weak: wk.id, floor: fl.id, life };
    B.deactivateChunk(ck[0], ck[1], new Set()); B.activateChunk(ck[0], ck[1]); B.roomsFlush(); B.roomsFlush();
    out.near = read(W);
    B.deactivateChunk(ck[0], ck[1], new Set()); B.roomsFlush();
    jump(life);
    if (on) out.lap = B._t2046Lap();
    B.roomsFlush();
    out.a = read(W); out.W = W;
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { zoneChild(process.argv[3], process.argv[4], process.argv[5]); return; }

// ── 어미 ─────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2046');
const KNOBS = ['T1438_DECAY', 'T1454_SLOW', 'T1536_DECAY_REST'];
function run(arm, phase, db, extra) {
  const env = Object.assign({}, process.env, extra || {}); for (const k of KNOBS) delete env[k]; delete env.T2023_ROOM_STAY;
  if (arm !== 'off') Object.assign(env, { T1438_DECAY: '1', T1454_SLOW: '1', T1536_DECAY_REST: '1' });
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', phase, db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
  return JSON.parse(line.slice(2));
}
const rm = (db) => { for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
function arm(name) {
  const db = path.join(TMPD, `w-${name}-${process.pid}.db`); rm(db);
  const a = run(name, 'a', db), b = a.W ? run(name, 'b', db, { T2046_W: JSON.stringify(a.W) }) : { err: 'a 실패' };
  rm(db);
  return { a, b };
}
const near = (x, y) => Math.abs(x - y) < 1e-9;
console.log('\n=== 꺼진 칸의 플레이어 집도 낡음 답이 곁과 같다 (T2046) ===');
const ON = arm('on'), OFF = arm('off');
const a = ON.a, b = ON.b, oa = OFF.a, ob = OFF.b;
ok(!a.err && !b.err && !oa.err && !ob.err, '[전제] 네 아이가 다 돌았다', [a.err, b.err, oa.err, ob.err].filter(Boolean).join(' | '));
ok(a.on === true && a.rest === true && oa.on === false, '[전제] 손잡이 — 켬 판은 낡음 · 나머지 켬 · 끔 판은 끔', `${a.on} · ${a.rest} · ${oa.on}`);
ok(a.built === 45 && a.near && a.near.n === 25 && a.near.mem === true && a.a && a.a.mem === false && a.lap === 1, '[전제] 운영 짓기 문으로 집(45) · 곁 방 25칸 · 청크를 끄니 메모리에서 내려감 · 표 하루 조각 한 바퀴', `${a.built} · ${a.near && a.near.n} · 바퀴 ${a.lap}`);

console.log('\n판 a — 꺼진 칸(켬)');
ok(a.a && a.a.weakHp === 0 && a.a.room === null, 'ⓐ ★★비운 사이 0 에 닿은 벽 → 꺼진 칸에서도 방이 풀린다(곁과 같은 답)', `참 hp ${a.a && a.a.weakHp} · 방 ${a.a && a.a.room}`);
ok(a.a && a.a.walkTrue < 1 && near(a.a.walk, a.a.walkTrue) && a.a.floorBorn === true && a.a.weakBorn === true, 'ⓑ ★★꺼진 칸 바닥 걸음 배율 = 참값(표 항목이 태어난 시각을 싣는다)', `걸음 ${a.a && a.a.walk} · 참 ${a.a && a.a.walkTrue}`);

console.log('\n판 b — 같은 DB 로 다시 뜸(청크 안 켬 · 켬)');
ok(b.act === false && b.b && b.b.mem === false && b.b.weakBorn === true && b.b.floorBorn === true, '[전제] 청크는 안 켰고 · 부팅이 표 항목에 created_at 을 실었다', `켬 ${b.act} · ${b.b && b.b.weakBorn} ${b.b && b.b.floorBorn}`);
ok(b.b && b.b.room === null && b.b.weakHp === 0 && near(b.b.walk, a.a.walk) && near(b.b.walkTrue, a.a.walkTrue), 'ⓒ ★다시 띄운 뒤에도 ⓐ ⓑ 와 같은 답', `방 ${b.b && b.b.room} · 걸음 ${b.b && b.b.walk} ↔ ${a.a && a.a.walk}`);

console.log('\n끔 = 종전');
ok(oa.a && oa.a.room !== null && oa.a.room === oa.near.room && oa.a.weakBorn === false && oa.a.floorBorn === false && ob.b && ob.b.room === oa.near.room && ob.b.weakBorn === false && ob.b.floorBorn === false,
  'ⓓ 손잡이 미설정 — 표 항목에 태어난 시각 칸 없음 · 방은 곁 · 꺼짐 · 다시 띄움 그대로(낡음 없음)', `${oa.near && oa.near.room} · ${oa.a && oa.a.room} · ${ob.b && ob.b.room} · 칸 ${oa.a && oa.a.weakBorn}`);

console.log('\n미끼');
const zsrc = fs.readFileSync(ZFILE, 'utf8');
const n1 = BAITS.b1.map(([x]) => LB.count(zsrc, x)), n2 = BAITS.b2.map(([x]) => LB.count(zsrc, x));
const B1 = arm('b1'), B2 = arm('b2');
ok(n1.every((k) => k === 1) && B1.a.a && B1.a.a.room !== null && near(B1.a.a.walk, B1.a.a.walkTrue), '미끼 ㉠ — ① 표 갈래 낡음 읽기 · 표 하루 조각을 끄면 ⓐ 가 빨강(방 남음 · 걸음은 맞음)', `바꾼 자리 ${n1.join('/')} · 방 ${B1.a.a && B1.a.a.room} ${B1.a.err || B1.a.baitErr || ''}`);
ok(n2.join('/') === '1/1/2/1' && B2.a.a && B2.a.a.walk > 0.99 && B2.a.a.walkTrue < 0.9, '미끼 ㉡ — ② 태어난 시각 싣기를 끄면 ⓑ 가 빨강(걸음 1 · "방금 지음")', `바꾼 자리 ${n2.join('/')} · 걸음 ${B2.a.a && B2.a.a.walk} · 참 ${B2.a.a && B2.a.a.walkTrue} ${B2.a.err || B2.a.baitErr || ''}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
