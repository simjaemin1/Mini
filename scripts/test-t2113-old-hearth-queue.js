#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2113-old-hearth-queue.js — 땔감 켜기 전 내 움집 화덕에 걸어 둔 요리를 켠 뒤에도 잃지 않는다 (T2113 · `T1565_FIRE_FUEL` 안) ==========
// ★왜 [지시 T2113 · T2096 회부 2] 땔감 켬이면 내 움집 화덕 둘이 시설 목록에서 빠진다(T2096). 그 전에(끔 세계) 걸어 둔 요리 대기열은
//   캐리어 바닥 행 `data.t1066[key].queue` 에 남는데, 시설이 사라져 받을 길이 없었다. 고침 = 대기열이 남은 화덕만 "받기만 하는 시설"로 남긴다
//   (`_t2113Old` — 데움 0 · 새 요리 0 · 대기열 창 · 받기 길만 · 다 받으면 다음 바퀴에 빠진다). 저장 꼴 그대로(캐리어 행 칸).
// 판(운영 함수 그대로 — 존 아이 둘이 같은 DB 를 차례로 띄운다):
//   put(끔): 운영 굴착 · 세 단계로 움집 → 실내 화덕 곁에서 `doCook` 두 번(익힌 곡식 · 요리 시간 1.5초) → 행에 적힘(운영 `markBuildingDirty`)
//   take(켬 · 다시 뜸): ⓐ 그 화덕은 데우지도 · 새 요리도 안 받는다 ⓑ 대기열 창에 두 그릇 ⓒ `craft_collect` 로 두 그릇 다 받음
//                       ⓓ 두 번째 받기 = "받을 것이 없습니다" ⓔ 다 받은 뒤 그 화덕은 시설 목록에서 빠진다
// 미끼: ㉠ 대기열 남은 화덕도 그냥 빼는 사본(= T2096 그대로) → ⓒ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = { b1: [['          if (_own && !_t2113Left(e)) continue;', '          if (_own) continue;']] };
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function child(dbFile, arm, stage) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39990)), DB_PATH: dbFile, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CRAFT_COOK_MS: '1500' });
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
  const HH = require(path.join(ROOT, 'server', 'hut-hearth'));
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const notes = [];
  const A = { pid: 'pT2113', playerId: 'test_A', name: 'A', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } catch (e) {} } }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'pk1', type: 'pickaxe', d: 999 }], equipped: null, dishes: [], equipment: [], craftSkill: {} };
  const out = { ff: !!F.T1565_FIRE_FUEL, stage };
  try {
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 12 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
    for (const d of [0, 1]) { B.activateChunk(ck[0] + d, ck[1]); B.active().add(CM.keyOf(ck[0] + d, ck[1])); } B.rebuildIdx();
    const carOf = () => Array.from(B.buildings.values()).find((b) => b.type === 'floor' && b.ownerId === 'test_A' && b.data && Array.isArray(b.data.hut) && HH.isCarrier(b, S));
    if (stage === 'put') {
      Object.assign(A.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8, food: 2 });
      A.x = (x0 + 4) * S + S / 2; A.y = (y0 + 3) * S + S / 2;
      H.tryHutStart(A, A.x, A.y);
      const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === 'test_A').pop();
      for (let i = 0; i < 4 && site() && site().type === 'hut_site'; i++) H.tryHutAdvance(A, site().id);
      B.rebuildIdx();
      const car = carOf(), hin = HH.hearthsOf(car.data.hut, S, !!car.data.small).find((e) => e.key === 'in');
      A.x = hin.x + 20; A.y = hin.y;
      H.doCook(A, 'food_cooked'); H.doCook(A, 'food_cooked');
      out.queued = ((car.data.t1066 || {}).in || {}).queue ? car.data.t1066.in.queue.length : 0;
      out.row = JSON.parse(B.db.db.prepare('SELECT data FROM buildings WHERE id = ?').get(car.dbId).data).t1066.in.queue.length;
      out.hin = [hin.x, hin.y]; out.notes = notes.slice(-2);
      return done(out);
    }
    // take — 같은 DB 를 다시 띄움
    B.roomsFlush();
    const car = carOf(); out.car = !!car;
    const hin = HH.hearthsOf(car.data.hut, S, !!car.data.small).find((e) => e.key === 'in');
    sleepSync(3300);   // 두 그릇의 요리 시간(1.5초 × 2 · 차례로)이 다 지나게
    A.x = hin.x + 20; A.y = hin.y; A.dishes = [];
    const hid = `hearth_${car.id}_in`;
    const fac = () => F._facilities().filter((b) => b.carrier === car).map((b) => b.hearth + (b._t2113Old ? '(받기만)' : '')).sort().join(',');
    out.a = { facs: fac(), warm: !!F.isNearCampfire(A), cook: !!F.facilityFor(A, 'cook') };
    A.inventory.food = 1; const k0 = notes.length; H.doCook(A, 'food_cooked'); out.a.cookNote = notes.slice(k0).join(' | '); out.a.foodLeft = A.inventory.food;
    const q = F.craftQueuePayload(A); out.b = q.filter((e) => e.bid === hid).map((e) => e.jobs.length)[0] || 0;
    const k1 = notes.length; F.doCraftCollect(A, hid); out.c = { dishes: A.dishes.length, note: notes.slice(k1).join(' | ') };
    const k2 = notes.length; F.doCraftCollect(A, hid); out.d = notes.slice(k2).join(' | ');
    sleepSync(5200);   // 시설 목록 캐시(5초)
    out.e = fac();
    const rowQ = JSON.parse(B.db.db.prepare('SELECT data FROM buildings WHERE id = ?').get(car.dbId).data).t1066.in.queue.length;
    out.rowQ = rowQ;
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4], process.argv[5]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2113');
const dbs = [];
function run(db, arm, stage, env1) {
  const env = Object.assign({}, process.env); delete env.T2071_FIRE_ON_FLOOR; delete env.T1565_FIRE_FUEL; delete env.T1066_VILLAGE_FIRE; Object.assign(env, env1);
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', db, arm, stage], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
const cp = (a, b) => { for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(a + s, b + s); } catch (e) {} } dbs.push(b); };
const db0 = path.join(TMPD, `w-put-${process.pid}.db`); dbs.push(db0);
const OFF = { T1565_FIRE_FUEL: '0', T2071_FIRE_ON_FLOOR: '0' }, ON = { T1565_FIRE_FUEL: '1' };
console.log('\n=== 땔감 켜기 전 화덕 요리 대기열 (T2113) ===');
const PUT = run(db0, 'put', 'put', OFF);
const dbA = path.join(TMPD, `w-take-${process.pid}.db`), dbM = path.join(TMPD, `w-bait-${process.pid}.db`); cp(db0, dbA); cp(db0, dbM);
const T = run(dbA, 'take', 'take', ON), M = run(dbM, 'b1', 'take', ON);
for (const d of dbs) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(d + s); } catch (e) {} }
ok(!PUT.err && !T.err && !M.err, '[전제] 아이 셋이 다 돌았다', [PUT.err, T.err, M.err].filter(Boolean).join(' | '));
ok(PUT.ff === false && T.ff === true, '[전제] 손잡이 — 건 판 끔 · 받는 판 켬(T1565)');
ok(PUT.queued === 2 && PUT.row === 2, '[전제] 끔 세계에서 내 움집 실내 화덕에 두 그릇을 걸었고 행에 적혔다(운영 `doCook` · `markBuildingDirty`)', `${PUT.queued} · 행 ${PUT.row} · ${JSON.stringify(PUT.notes)}`);
ok(T.a && T.a.facs === 'in(받기만)' && T.a.warm === false && T.a.cook === false && T.a.foodLeft === 1, 'ⓐ 켬 — 그 화덕은 받기만: 데움 0 · 새 요리 0(재료 그대로)', JSON.stringify(T.a));
ok(T.b === 2, 'ⓑ 대기열 창에 두 그릇', T.b);
const C_ = (o) => o && o.c && o.c.dishes === 2 && /받았습니다/.test(o.c.note);
ok(C_(T), 'ⓒ ★★켬으로 다시 뜬 뒤에도 두 그릇 다 받음(운영 받기 길)', JSON.stringify(T.c));
ok(T.d === '시설이 없습니다.' || /받을 것이 없습니다/.test(T.d), 'ⓓ 두 번째 받기 = 받을 것 없음(두 번 안 받음)', T.d);
ok(T.e === '' && T.rowQ === 0, 'ⓔ 다 받은 뒤 그 화덕은 시설 목록에서 빠지고 행의 대기열도 0', `${JSON.stringify(T.e)} · 행 ${T.rowQ}`);
console.log('\n미끼');
const k1 = LB.count(fs.readFileSync(ZFILE, 'utf8'), BAITS.b1[0][0]);
ok(k1 === 1 && !M.err && !C_(M), '미끼 ㉠ — 바꾼 자리 1곳(대기열 남은 화덕도 뺌 = T2096 그대로) → ⓒ 빨강', `${k1} · ${JSON.stringify(M.c)}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
