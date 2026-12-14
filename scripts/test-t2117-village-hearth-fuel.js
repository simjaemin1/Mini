#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2117-village-hearth-fuel.js — 마을 집 · 쉼터 화덕은 그 마을 땔감만큼만 플레이어를 데운다 (T2117 · `T2117_VILLAGE_HEARTH_FUEL` · T2136 부터 켬 기본) ==========
// ★왜 [지시 T2117 · PM 결정 "마을 집 · 쉼터 화덕은 그 마을 땔감으로 타는 불 — 플레이어도 같은 값"] 움집 화덕(T1066)은 100 px 안이면 땔감과 무관하게
//   `isNearCampfire` 참이었다 — 같은 움집의 마을 사람은 `nearFire` 거짓 + 마을 땔감 몫 f(`t1518HearthF`)만 읽는데(T2105 덧 표), 플레이어는 늘 따뜻했다.
//   켬 = 마을 화덕(플레이어 완공 앵커 'hut' 행이 없는 캐리어)은 그 마을 f: f ≥ 1 → 종전 "불 곁" · f < 1 → 불 곁 아님 + 몸 칸 `fireF` · `villageFuelF` = f · f 0 = 요리 시설도 아님.
// 판(운영 함수 그대로 — 존 아이 · 임시 DB · 굴착 · 세 단계 `tryHutStart` · `tryHutAdvance` 로 내 움집 · 마을 집 캐리어 셋(주인 `npc_simvil_1 · 2 · 3`)):
//   마을 땔감 세기는 villages 모듈의 `t2117HearthFAt` 를 주인별 표로 갈아 끼운다(1 · 0 · 0.4 · 내 움집 주인 = 0 — 불리면 빨강이 보이게).
//   ⓐ 끔('0' · T2136 뒤 · 그 전엔 미설정) = 종전 — 세 마을 화덕 다 "불 곁" · 곁 f 칸 없음 · 땔감 0 마을 화덕도 요리 시설
//   ⓑ 켬 f 1 = 종전 값 — 불 곁 참 · f 칸 없음 · 요리 시설
//   ⓒ 켬 f 0 — 불 곁 거짓 · 곁 f = 0(몸 칸 fireF 0 = 불 없음) · 요리 시설 아님
//   ⓓ 켬 f 0.4 — 불 곁 거짓 · 곁 f = 0.4(마을 몸과 같은 칸) · 요리 시설은 그대로
//   ⓔ 켬 · 끔 — 내 움집(앵커 있음) 화덕은 무변(불 곁 참 · 마을 f 를 안 읽음) · 반경 밖은 칸 없음
//   ⓕ 손잡이 — env 읽는 자리 하나 · `=== '1'`(끔 기본)
// 미끼: ㉠ 불 곁 문(`_t2117Warm`)에서 f 문을 뺀 사본 → ⓒ 빨강 ㉡ 마을 화덕 술어에서 앵커 문을 뺀 사본 → ⓔ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone' + '.js');
const BAITS = {
  b1: [['function _t2117Warm(b) { return !T2117_VILLAGE_HEARTH_FUEL || _t2117F(b) >= 1; }', 'function _t2117Warm(b) { return true; }']],
  b2: [['function _t2117Vil(b) { return !!(b && b.hearth && b.carrier && !_t1438AnchorOf(b.carrier.data && b.carrier.data.hut)); }', 'function _t2117Vil(b) { return !!(b && b.hearth && b.carrier); }']],
};
const FBY = { npc_simvil_1: 1, npc_simvil_2: 0, npc_simvil_3: 0.4, test_A: 0 };
function child(dbFile, arm) {
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39990)), DB_PATH: dbFile, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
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
  const V = require(path.join(ROOT, 'server', 'villages'));
  const asked = [];
  V.t2117HearthFAt = (c) => { asked.push(c && c.ownerId); return FBY[c && c.ownerId]; };   // 마을 땔감 세기 = 주인별 표(villages 상태 없이 — 존은 부를 때마다 exports 에서 읽는다)
  const Zone = require(ZFILE);
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const HH = require(path.join(ROOT, 'server', 'hut-hearth'));
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const A = { pid: 'pT2117', playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'pk1', type: 'pickaxe', d: 999 }], equipped: null };
  const out = { on: !!H.T2117_VILLAGE_HEARTH_FUEL };
  try {
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 8 && ok; dy++) for (let dx = -2; dx < 20 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x0, y0] = P, ck = [Math.floor(x0 / cs), Math.floor(y0 / cs)];
    for (const d of [0, 1]) { B.activateChunk(ck[0] + d, ck[1]); B.active().add(CM.keyOf(ck[0] + d, ck[1])); } B.rebuildIdx();
    // 내 움집 — 운영 굴착 · 세 단계(완공 앵커 'hut' 행)
    Object.assign(A.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    const hx = x0 + 4, hy = y0 + 3; A.x = hx * S + S / 2; A.y = hy * S + S / 2;
    H.tryHutStart(A, A.x, A.y);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === 'test_A').pop();
    for (let i = 0; i < 4 && site() && site().type === 'hut_site'; i++) H.tryHutAdvance(A, site().id);
    B.rebuildIdx();
    out.hut = site() && site().type;
    const car = Array.from(B.buildings.values()).find((b) => b.type === 'floor' && b.ownerId === 'test_A' && b.data && Array.isArray(b.data.hut) && HH.isCarrier(b, S));
    // 마을 집 캐리어 셋(앵커 없음 · 서로 400 px 넘게 떨어짐 · 지도 먼 곳 — 화덕 술어는 시설 목록만 본다)
    const mk = (id, x1, y1, owner) => { const hut = [x1 - 5, y1 - 3, x1, y1];
      const b = { id, dbId: null, type: 'floor', ownerId: owner, ownerName: owner, x: x1 * S + S / 2, y: y1 * S + S / 2, floor: 0, data: { floor: 0, hut } };
      H.buildings.set(id, b); return b; };
    const vils = { f1: mk('t2117v1', x0 + 200, y0 + 200, 'npc_simvil_1'), f0: mk('t2117v2', x0 + 240, y0 + 200, 'npc_simvil_2'), f04: mk('t2117v3', x0 + 280, y0 + 200, 'npc_simvil_3') };
    const at = (carrier) => { const hs = HH.hearthsOf(carrier.data.hut, S, !!carrier.data.small); return hs.find((e) => e.key === 'in') || hs[0]; };
    const probe = (x, y) => { const p = { pid: 'pq', playerId: 'tc_q', name: 'q', ws: { readyState: 1, send: () => {} }, x, y, floor: 0, inventory: {}, equipment: [], equipSlots: {} };
      const fc = H.facilityFor(p, 'cook'); return { near: !!H.isNearCampfire(p), phi: H._t2117Phi ? H._t2117Phi(p) : 'none', cook: fc ? (fc.b.hearth ? 'hearth' : fc.b.type) : null }; };
    for (const [k, c] of Object.entries(vils)) { const h = at(c); out[k] = probe(h.x + 20, h.y); }
    if (car) { const h = at(car); out.own = probe(h.x + 20, h.y); const f = at(vils.f0); out.far = probe(f.x + 150, f.y + 150); }
    out.askedOwn = asked.includes('test_A');
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 600) }); }
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2117');
function run(arm, env1) {
  const db = path.join(TMPD, `w-${arm}-${process.pid}.db`); const rm = () => { for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } }; rm();
  const env = Object.assign({}, process.env); for (const k of ['T2117_VILLAGE_HEARTH_FUEL', 'T1565_FIRE_FUEL', 'T1066_VILLAGE_FIRE', 'T2071_FIRE_ON_FLOOR']) delete env[k]; Object.assign(env, env1);
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  rm();
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
const ON = {};   // ★[T2136] 미설정 = 켬
console.log('\n=== 마을 집 · 쉼터 화덕은 그 마을 땔감만큼 (T2117) ===');
const N = run('on', ON), O = run('off', { T2117_VILLAGE_HEARTH_FUEL: '0' });   // ★[T2136] 끔 팔 = '0'
const J = (o) => JSON.stringify(o);
ok(!N.err && !O.err, '[전제] 아이 둘이 다 돌았다', [N.err, O.err].filter(Boolean).join(' | '));
ok(N.on === true && O.on === false, '[전제] 손잡이 — 미설정 켬 · `=0` 끔(T2136)');
ok(N.hut === 'hut' && O.hut === 'hut', '[전제] 운영 굴착 · 세 단계로 내 움집이 섰다');
const OLD = (x) => x && x.near === true && x.cook === 'hearth' && (x.phi == null || x.phi === 'none');
ok(O.f1 && OLD(O.f1) && OLD(O.f0) && OLD(O.f04), 'ⓐ 끔 = 종전 — 세 마을 화덕 다 불 곁 · f 칸 없음 · 땔감 0 마을 화덕도 요리 시설', `${J(O.f1)} ${J(O.f0)} ${J(O.f04)}`);
ok(OLD(N.f1), 'ⓑ 켬 f 1 = 종전 값 — 불 곁 · f 칸 없음 · 요리 시설', J(N.f1));
const F0 = (x) => x && x.near === false && x.phi === 0 && x.cook === null;
ok(F0(N.f0), 'ⓒ ★★켬 f 0 — 불 곁 아님 · 곁 f 0(불 없음 = 마을 몸 칸) · 요리 시설 아님', J(N.f0));
ok(N.f04 && N.f04.near === false && N.f04.phi === 0.4 && N.f04.cook === 'hearth', 'ⓓ 켬 f 0.4 — 불 곁 아님 · 곁 f 0.4(마을 몸과 같은 칸) · 요리 시설 그대로', J(N.f04));
const OWN = (o) => o && o.own && o.own.near === true && (o.own.phi == null || o.own.phi === 'none') && o.askedOwn === false;
ok(OWN(N) && OWN(O), 'ⓔ ★켬 · 끔 — 내 움집(앵커 있음) 화덕은 무변 · 마을 f 를 안 읽는다', `${J(N.own)} · ${N.askedOwn} / ${J(O.own)}`);
ok(N.far && N.far.near === false && N.far.phi == null, 'ⓔ 켬 — 반경 밖은 f 칸 없음(종전)', J(N.far));
const zsrc = fs.readFileSync(ZFILE, 'utf8');
ok((zsrc.match(/process\.env\.T2117_VILLAGE_HEARTH_FUEL/g) || []).length === 1 && /const T2117_VILLAGE_HEARTH_FUEL = process\.env\.T2117_VILLAGE_HEARTH_FUEL !== '0';/.test(zsrc), 'ⓕ 손잡이 — env 읽는 자리 하나 · `=== \'1\'`(끔 기본)');
console.log('\n미끼');
const k1 = LB.count(zsrc, BAITS.b1[0][0]), k2 = LB.count(zsrc, BAITS.b2[0][0]);
const M1 = run('b1', ON), M2 = run('b2', ON);
ok(k1 === 1 && !M1.err && !M1.baitErr && !F0(M1.f0), '미끼 ㉠ — 바꾼 자리 1곳(불 곁 문의 f 문 뺌) → ⓒ 빨강', `${k1} · ${J(M1.f0)}`);
ok(k2 === 1 && !M2.err && !M2.baitErr && !OWN(M2), '미끼 ㉡ — 바꾼 자리 1곳(마을 화덕 술어의 앵커 문 뺌) → ⓔ 빨강', `${k2} · ${J(M2.own)} · ${M2.askedOwn}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
