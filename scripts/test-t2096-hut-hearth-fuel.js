#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2096-hut-hearth-fuel.js — 땔감 켠 세계에서 내 움집 화덕은 공짜 불이 아니다 (T2096 · `T1565_FIRE_FUEL` 안 · 끔 = 종전) ==========
// ★왜 [지시 T2096 · PM 결정 "땔감을 켠 세계에서 한 집에 불은 하나"] 움집 화덕(T1066 · `hut-hearth.js`)은 땔감 문(`_ffManaged` 의 `!b.hearth`) 밖이라
//   `T1565` 를 켜도 땔감 없이 늘 데우고 요리했다. 고침 = 켬이면 플레이어가 지은 움집(완공 앵커 'hut' 행)의 화덕 둘을 시설 목록에서 빼고,
//   실내 화덕 칸에 놓는 모닥불(땔감을 먹는 불)을 그 집의 불로 삼는다(그 칸은 바닥 · '움집' 행이 있어도 놓인다).
// 판(운영 함수 그대로 — 존 아이 · 임시 DB · 굴착 · 세 단계 `tryHutStart` · `tryHutAdvance` · 짓기 `_tryBuildAt` · 시설 `facilityFor`):
//   ⓐ 끔 = 종전 — 내 움집 실내 화덕이 요리 시설 · 땔감 없이 데움 · 그 칸 모닥불 거절
//   ⓑ 켬 — 불 놓기 전: 실내 · 마당 화덕 둘 다 시설 아님 · 화덕 자리에 선 몸 안 데움 · 요리 시설 없음
//   ⓒ 켬 — 실내 화덕 칸에 모닥불(`T2071` 끔에서도) → 땔감 먹는 불 · 그 자리 요리 시설 = 그 모닥불 하나 · 데움
//   ⓓ 켬 — 청크 끄고 다시 켜도 그 불 · 남은 땔감 그대로
//   ⓔ 켬 — 다 타면 곁 사람에게 "🔥 불이 꺼졌습니다" · 요리 시설 없음(꺼진 불 곁 = 요리 거절 길)
//   ⓕ 켬 — 앵커 없는 움집 발자국(마을 NPC 집 꼴 · `npc_simvil_` 주인)의 화덕은 그대로 시설(이 카드는 마을 집을 안 건드린다)
// 미끼: ㉠ 시설 목록의 `!_t2096OwnHut(b)` 를 뺀 사본 → ⓑ 빨강 ㉡ 짓기 문 화덕 칸 건너뜀을 뺀 사본 → ⓒ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  b1: [['        const _own = _t2096OwnHut(b);', '        const _own = false;']],   // ★[T2113] 목록 문이 여러 줄로 바뀜(대기열 남은 화덕은 받기만)
  b2: [["    if (_h2096 && (b.type === 'floor' || b.type === 'hut')) continue;   // ★[T2096]", '    // 미끼 ㉡']],
};
function child(dbFile, arm) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39970)), DB_PATH: dbFile, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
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
  const A = { pid: 'pT2096', playerId: 'test_A', name: 'A', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } catch (e) {} } }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'pk1', type: 'pickaxe', d: 999 }], equipped: null };
  const out = { ff: !!F.T1565_FIRE_FUEL, fl: !!F.T2071_FIRE_ON_FLOOR };
  try {
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 20 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
    const act = () => { for (const d of [0, 1]) { B.activateChunk(ck[0] + d, ck[1]); B.active().add(CM.keyOf(ck[0] + d, ck[1])); } B.rebuildIdx(); };
    act();
    // 내 움집 — 운영 굴착 · 세 단계
    Object.assign(A.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    const hx = x0 + 4, hy = y0 + 3; A.x = hx * S + S / 2; A.y = hy * S + S / 2;
    H.tryHutStart(A, A.x, A.y);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === 'test_A').pop();
    for (let i = 0; i < 4 && site() && site().type === 'hut_site'; i++) H.tryHutAdvance(A, site().id);
    const h = site(); B.rebuildIdx(); B.roomsFlush(); B.roomsFlush();
    out.hut = h && h.type;
    const car = Array.from(B.buildings.values()).find((b) => b.type === 'floor' && b.ownerId === 'test_A' && b.data && Array.isArray(b.data.hut) && HH.isCarrier(b, S));
    const hs = car ? HH.hearthsOf(car.data.hut, S, !!car.data.small) : [];
    const hin = hs.find((e) => e.key === 'in'), hyd = hs.find((e) => e.key === 'yard');
    const facs = () => F._facilities().filter((b) => b.carrier === car).map((b) => b.hearth).sort().join(',');
    const cookAt = (x, y) => { A.x = x; A.y = y; const f = F.facilityFor(A, 'cook'); return f ? (f.b.hearth ? 'hearth:' + f.b.hearth : (f.b.type + ':' + (F._ffManaged(f.b) ? 'fuel' : 'free'))) : null; };
    const warmAt = (x, y) => { A.x = x; A.y = y; return !!F.isNearCampfire(A); };
    out.pre = { facs: facs(), cookIn: cookAt(hin.x + 20, hin.y), cookYard: cookAt(hyd.x + 20, hyd.y), warmIn: warmAt(hin.x + 20, hin.y), warmYard: warmAt(hyd.x + 20, hyd.y) };
    // 실내 화덕 칸에 모닥불(통나무 3)
    A.inventory.wood = 3; A.x = hin.x; A.y = hin.y + S; const n0 = notes.length;
    out.placed = B._tryBuildAt(A, 'campfire', 0, null, null, { atX: hin.x, atY: hin.y }) ? 1 : 0;
    out.placeNote = notes.slice(n0).join(' | ');
    B.rebuildIdx();
    const fire = () => Array.from(B.buildings.values()).find((b) => b.type === 'campfire' && b.ownerId === 'test_A');
    const f = fire();
    if (f) {
      F._ffTouch(f, Date.now()); F._ffSweep();
      out.post = { managed: !!F._ffManaged(f), hrs: f.data && f.data.fire ? +(+f.data.fire.hrs).toFixed(2) : null, cookIn: cookAt(hin.x + 20, hin.y), warmIn: warmAt(hin.x + 20, hin.y), facs: facs() };
      // ⓓ 다시 뜸
      const hrs0 = out.post.hrs;
      for (const d of [0, 1]) B.deactivateChunk(ck[0] + d, ck[1], new Set());
      act(); B.roomsFlush(); B.roomsFlush();
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5200);   // 시설 목록 캐시(`_facIdx` · 건물 수가 같으면 5초)가 다시 뜬 행으로 바뀌게 — 운영과 같은 길
      const f2 = fire(); if (f2) { F._ffTouch(f2, Date.now()); F._ffSweep(); }
      out.reload = { fire: !!f2, hrs: f2 && f2.data && f2.data.fire ? +(+f2.data.fire.hrs).toFixed(2) : null, hrs0, cookIn: cookAt(hin.x + 20, hin.y), facs: facs() };
      // ⓔ 다 탐
      if (f2) {
        A.x = f2.x + 40; A.y = f2.y; B.players.set(A.pid, A); const k0 = notes.length;
        f2._ffS.lumps = []; F._ffSweep();
        out.out = { said: notes.slice(k0).filter((t) => /불이 꺼졌습니다$/.test(t)).length, lit: f2.data.fire.lit, cookIn: cookAt(hin.x + 20, hin.y), unlitNear: (A.x = hin.x + 20, A.y = hin.y, !!F._ffUnlitNear(A)) };
        B.players.delete(A.pid);
      }
    }
    // ⓕ 앵커 없는 움집 발자국(마을 NPC 집 꼴)
    const R = [x0 + 12, y0 + 1, x0 + 17, y0 + 4], made = [];
    for (let x = R[0]; x <= R[2]; x++) for (let y = R[1]; y <= R[3]; y++) H._liveBuildRow('floor', x * S + S / 2, y * S + S / 2, { floor: 0, hut: R }, 'npc_simvil_1', 'npc', made);
    B.rebuildIdx();
    const ncar = made.find((b) => HH.isCarrier(b, S));
    out.npc = { facs: F._facilities().filter((b) => b.carrier === ncar).map((b) => b.hearth).sort().join(','), own: !!F._t2096OwnHut(ncar) };
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2096');
function run(arm, env1) {
  const db = path.join(TMPD, `w-${arm}-${process.pid}.db`); const rm = () => { for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } }; rm();
  const env = Object.assign({}, process.env); delete env.T2071_FIRE_ON_FLOOR; delete env.T1565_FIRE_FUEL; delete env.T1066_VILLAGE_FIRE; Object.assign(env, env1);
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  rm();
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
const ON = { T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '0' };   // ★[T2113] 두 손잡이 켬 기본 — 끔 팔 · 끔 쪽 손잡이는 '0'
console.log('\n=== 땔감 켠 세계의 내 움집 화덕 (T2096) ===');
const N = run('on', ON), O = run('off', { T1565_FIRE_FUEL: '0', T2071_FIRE_ON_FLOOR: '0' });
ok(!N.err && !O.err, '[전제] 아이 둘이 다 돌았다', [N.err, O.err].filter(Boolean).join(' | '));
ok(N.ff === true && N.fl === false && O.ff === false, '[전제] 손잡이 — 켬 판은 T1565 만(T2071 끔)');
ok(N.hut === 'hut' && O.hut === 'hut', '[전제] 운영 굴착 · 세 단계로 움집이 섰다');
const OFF_ = (o) => o && o.pre && o.pre.facs === 'in,yard' && o.pre.cookIn === 'hearth:in' && o.pre.warmIn === true && o.placed === 0;
ok(OFF_(O), 'ⓐ 끔 = 종전 — 화덕 둘이 시설 · 실내 화덕 자리 요리 · 땔감 없이 데움 · 그 칸 모닥불 거절', JSON.stringify(O.pre) + ' · ' + O.placed + ' · ' + O.placeNote);
const PRE = (o) => o && o.pre && o.pre.facs === '' && o.pre.cookIn === null && o.pre.cookYard === null && o.pre.warmIn === false && o.pre.warmYard === false;
ok(PRE(N), 'ⓑ ★★켬 — 불 놓기 전: 실내 · 마당 화덕 다 시설 아님 · 요리 없음 · 화덕 자리 몸 안 데움(공짜 불 0)', JSON.stringify(N.pre));
const POST = (o) => o && o.placed === 1 && o.post && o.post.managed && o.post.hrs > 500 && o.post.cookIn === 'campfire:fuel' && o.post.warmIn === true && o.post.facs === '';
ok(POST(N), 'ⓒ ★★켬 — 실내 화덕 칸에 모닥불(T2071 끔에서도) = 땔감 먹는 불 · 요리 시설 = 그 불 하나 · 데움', `${N.placed} · ${N.placeNote} · ${JSON.stringify(N.post)}`);
ok(N.reload && N.reload.fire && Math.abs(N.reload.hrs - N.reload.hrs0) < 0.5 && N.reload.cookIn === 'campfire:fuel' && N.reload.facs === '', 'ⓓ 켬 — 청크 끄고 다시 켜도 그 불 · 남은 땔감 그대로 · 화덕은 여전히 시설 아님', JSON.stringify(N.reload));
ok(N.out && N.out.said === 1 && N.out.lit === false && N.out.cookIn === null && N.out.unlitNear === true, 'ⓔ 켬 — 다 타면 "🔥 불이 꺼졌습니다" · 요리 시설 없음 · 꺼진 불 곁(요리 거절 길)', JSON.stringify(N.out));
ok(N.npc && N.npc.facs === 'in,yard' && N.npc.own === false && O.npc && O.npc.facs === 'in,yard', 'ⓕ 앵커 없는 움집 발자국(마을 NPC 집 꼴)의 화덕은 켬 · 끔 다 그대로 시설', `${JSON.stringify(N.npc)} · ${JSON.stringify(O.npc)}`);
console.log('\n미끼');
const zsrc = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(zsrc, BAITS.b1[0][0]), k2 = LB.count(zsrc, BAITS.b2[0][0]);
const M1 = run('b1', ON), M2 = run('b2', ON);
ok(k1 === 1 && !M1.err && !PRE(M1), '미끼 ㉠ — 바꾼 자리 1곳(시설 목록 문 뺌) → ⓑ 빨강', `${k1} · ${JSON.stringify(M1.pre)}`);
ok(k2 === 1 && !M2.err && PRE(M2) && !POST(M2), '미끼 ㉡ — 바꾼 자리 1곳(짓기 문 화덕 칸 건너뜀 뺌) → ⓒ 빨강', `${k2} · ${M2.placed} · ${M2.placeNote}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
