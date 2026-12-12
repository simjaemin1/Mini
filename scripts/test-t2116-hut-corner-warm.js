#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2116-hut-corner-warm.js — 화덕이 있는 움집 안은 구석도 불 곁이다 (T2116 덧 · PM "할 일 0" · 손잡이 없음) ==========
// ★왜 [S15 T2116 실제 시계 판 · 족보 1533] 플레이어 움집(6×4) 안인데 화덕에서 115 px 먼 북서 구석에 선 손님은 100 px 원 밖이라 불 곁 거짓 —
//   불이 3.5 칸 옆에 타는 그림 속에서 00:16 부터 깎여 06:26 에 쓰러졌다. 고침 = 화덕이 있는 움집 발자국(`data.hut` 칸) 안이면 거리와 무관하게 불 곁(발자국 밖은 100 px 줄 그대로).
// 판(운영 함수 그대로 — 존 아이 · 임시 DB · 굴착 · 세 단계 `tryHutStart` · `tryHutAdvance`):
//   ① 북서 구석 칸(화덕에서 100 px 넘음) = 침상 칸(화덕 곁)과 같은 값 — 불 곁 참
//   ② 발자국 밖 한 칸(구석 바로 북 · 100 px 넘음) = 불 곁 거짓(종전 줄 그대로)
//   ③ 구석이 정말 100 px 밖이다(이 판이 자명 통과가 아니다)
// 미끼: ㉠ 발자국 문을 끈 사본(= 종전 코드) → ① 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone' + '.js');
const BAITS = { b1: [["  if (T1066_VILLAGE_FIRE && (p.floor || 0) === 0 && _hutHearthOf(p)) return true;", "  if (false) return true;"]] };
function child(dbFile, arm) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39995)), DB_PATH: dbFile, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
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
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const HH = require(path.join(ROOT, 'server', 'hut-hearth'));
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const A = { pid: 'pT2116', playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'pk1', type: 'pickaxe', d: 999 }], equipped: null };
  const out = {};
  try {
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 20 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
    for (const d of [0, 1]) { B.activateChunk(ck[0] + d, ck[1]); B.active().add(CM.keyOf(ck[0] + d, ck[1])); } B.rebuildIdx();
    Object.assign(A.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    const hx = x0 + 4, hy = y0 + 3; A.x = hx * S + S / 2; A.y = hy * S + S / 2;
    H.tryHutStart(A, A.x, A.y);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === 'test_A').pop();
    for (let i = 0; i < 4 && site() && site().type === 'hut_site'; i++) H.tryHutAdvance(A, site().id);
    B.rebuildIdx();
    out.hut = site() && site().type;
    const car = Array.from(B.buildings.values()).find((b) => b.type === 'floor' && b.ownerId === 'test_A' && b.data && Array.isArray(b.data.hut) && HH.isCarrier(b, S));
    const R = car.data.hut, hin = HH.hearthsOf(R, S, !!car.data.small).find((e) => e.key === 'in');
    const c = (cx, cy) => ({ x: cx * S + S / 2, y: cy * S + S / 2 });
    const warm = (q) => !!H.isNearCampfire({ x: q.x, y: q.y, floor: 0 });
    const corner = c(R[0], R[1]), bed = c(hin.cx + 1, hin.cy), outN = c(R[0], R[1] - 1);
    out.cornerD = Math.round(Math.hypot(corner.x - hin.x, corner.y - hin.y));
    out.outD = Math.round(Math.hypot(outN.x - hin.x, outN.y - hin.y));
    out.corner = warm(corner); out.bed = warm(bed); out.out = warm(outN);
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2116h');
function run(arm) {
  const db = path.join(TMPD, `w-${arm}-${process.pid}.db`); const rm = () => { for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } }; rm();
  const env = Object.assign({}, process.env); for (const k of ['T1565_FIRE_FUEL', 'T1066_VILLAGE_FIRE', 'T2071_FIRE_ON_FLOOR', 'T2117_VILLAGE_HEARTH_FUEL']) delete env[k];
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  rm();
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
console.log('\n=== 화덕이 있는 움집 안은 구석도 불 곁 (T2116 덧) ===');
const N = run('main');
ok(!N.err && N.hut === 'hut', '[전제] 운영 굴착 · 세 단계로 움집이 섰다', N.err || '');
ok(N.cornerD > 100 && N.outD > 100, '③ 구석 · 발자국 밖 한 칸은 화덕에서 100 px 넘다(자명 통과 아님)', `${N.cornerD} · ${N.outD} px`);
const IN = (o) => o && o.corner === true && o.bed === true;
ok(IN(N), '① ★★북서 구석 칸 = 침상 칸과 같은 값 — 불 곁', `구석 ${N.corner} · 침상 ${N.bed}`);
ok(N.out === false, '② 발자국 밖 한 칸 = 불 곁 아님(100 px 줄 그대로)', String(N.out));
console.log('\n미끼');
const zsrc = fs.readFileSync(ZFILE, 'utf8');
const k1 = LB.count(zsrc, BAITS.b1[0][0]);
const M1 = run('b1');
ok(k1 === 1 && !M1.err && !M1.baitErr && !IN(M1) && M1.bed === true, '미끼 ㉠ — 바꾼 자리 1곳(발자국 문 끔 = 종전) → ① 빨강', `${k1} · 구석 ${M1.corner} · 침상 ${M1.bed}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
