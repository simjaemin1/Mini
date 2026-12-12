#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
// === scripts/test-t2055-roof-near.js — T2055: 켬(T1565_FIRE_FUEL)에서 "지붕 아래 타는 불 = 불 곁"(PM 결정) ===
//   지붕 아래(ρ > 0)에선 s = P·g/D 가 식의 꼴로 1 에 못 닿는다(ρ 1 → s = P/(P+D_지붕) < 1) — 그래서 `_ffNear`(s ≥ 1)가 늘 거짓이었다.
//   손잡이 `T2055_ROOF_NEAR`(T1565 켬 안에서만 · 기본 켬 · `=0` 되돌림).
//   ① ρ 1 · 땔감 적은 불(s < 1): 99.8 px(φ 가 1 밑인 띠)에서 불 곁 참(켬) · 거짓(`T2055_ROOF_NEAR=0` = 종전 T1565 켬) · 추위 목표 = 불 곁 값
//   ② 한데(ρ 0) s < 1 은 그대로 — 불 곁 거짓(φ 가 잇는다) · 꺼진 지붕 아래 불은 불 곁 아님
//   ③ 끔(T1565 없음) = 바이트 같음 — 99 px 참 · 101 px 거짓 · 건물 칸 불변
//   미끼 하나(제품 한 곳 · 바꾼 자리 1곳): `_ffNear` 의 지붕 몫 갈래를 뺀 사본 → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = { A: { file: 'server/zone.js', from: '(b._ffSv >= 1 || (T2055_ROOF_NEAR && b._ffRho > 0))', to: '(b._ffSv >= 1)' } };

if (process.argv.includes('--worker')) {
  const bait = process.env.T2055_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T2055_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const TMP = `/tmp/test-t2055-${process.pid}.db`;
  const rmTmp = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
  rmTmp(); process.on('exit', rmTmp);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38660)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Body = require('../server/body');
  const Zone = require(path.join(ROOT, 'server', 'zone.js'));
  const H = Object.assign({}, Zone.__testBind(), Zone.__t1565Bind());
  const out = { on: H.T1565_FIRE_FUEL };
  let GT = 320.25, NOW = 1000000, RHO = 1, PLAYERS = [];
  H._ffSetT(() => GT); H._ffSetNow(() => NOW); H._ffSetRoof(() => RHO); H._ffSetPlayers(() => PLAYERS);
  let PAD = 0;
  const mkFire = (id, x, y, data) => { H.buildings.set('pad' + (++PAD), { id: 'pad' + PAD, dbId: null, type: 'wall', ownerId: 'tc_own', x: 1000 + PAD * 40, y: 100, floor: 0, data: {} }); const b = { id, dbId: null, type: 'campfire', ownerId: 'tc_own', ownerName: 'tc_own', x, y, floor: 0, data: data || {} }; H.buildings.set(id, b); return b; };
  const mkP = (x, y) => ({ pid: 'p_own', playerId: 'tc_own', x, y, floor: 0 });
  const base = { day: 320, night: true, warmth: 0 };
  if (!H.T1565_FIRE_FUEL) {
    const f = mkFire('ffo', 6400, 6400);
    out.off = { near99: H.isNearCampfire(mkP(6499, 6400)), near101: H.isNearCampfire(mkP(6501, 6400)), data: JSON.stringify(f.data) };
    process.stdout.write('\n@@T2055@@' + JSON.stringify(out)); process.exit(0);
  }
  // ① 지붕 아래(ρ 1) · 잔가지 하나뿐인 불 — s < 1
  const f1 = mkFire('ff1', 6400, 6400, { fire: { v: 2, lumps: [['twig', 0.5]], at: GT, lit: true } });
  H._ffTouch(f1, NOW); H._ffSweep();
  const p80 = mkP(6499.8, 6400); PLAYERS = [p80];
  out.roof = { s: f1._ffSv, rho: f1._ffRho, lit: f1.data.fire.lit, near80: H.isNearCampfire(p80), phi80: H._t1565Phi(p80, NOW), knob: H.T2055_ROOF_NEAR };
  const near = out.roof.near80, phi = near ? 0 : out.roof.phi80;
  out.roof.cold = Body.coldTarget(Object.assign({}, base, { indoor: true, nearFire: near }, phi > 0 ? { fireF: phi } : null));
  out.roof.hot = Body.coldTarget(Object.assign({}, base, { indoor: true, nearFire: true }));
  // ② 같은 불을 한데로(ρ 0) — s < 1 이면 불 곁 아님
  RHO = 0; NOW += 2000; GT += 1e-6; H._ffSweep();
  out.open = { s: f1._ffSv, rho: f1._ffRho, near80: H.isNearCampfire(p80) };
  // ② 꺼진 지붕 아래 불
  RHO = 1; GT += 1; NOW += 2000; H._ffSweep();
  out.dead = { lit: f1.data.fire.lit, near80: H.isNearCampfire(p80) };
  process.stdout.write('\n@@T2055@@' + JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env1, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1565_FIRE_FUEL; delete env.T2055_ROOF_NEAR; delete env.T2055_BAIT;
  Object.assign(env, env1 || {}); if (bait) env.T2055_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 24, timeout: 120000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T2055@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) {}
  return { o, stderr: r.stderr || '' };
}
const A = {
  '① 지붕 아래 타는 불(s < 1) = 불 곁 — 99.8 px 참 · 추위 목표 = 불 곁 값': (on, old) => {
    assert.strictEqual(on.roof.rho, 1); assert.strictEqual(on.roof.lit, true); assert(on.roof.s > 0 && on.roof.s < 1, `s ${on.roof.s}`);
    assert.strictEqual(on.roof.near80, true, '켬: 불 곁'); assert.strictEqual(on.roof.cold, on.roof.hot, '추위 목표 = 불 곁 값');
    assert.strictEqual(old.roof.near80, false, '`T2055_ROOF_NEAR=0`(종전 T1565 켬): 불 곁 아님'); assert(old.roof.cold > old.roof.hot, `종전은 더 춥다 ${old.roof.cold} > ${old.roof.hot}`);
  },
  '② 한데 s < 1 은 그대로 불 곁 아님(φ 가 잇는다) · 꺼진 지붕 아래 불도 아님': (on) => {
    assert.strictEqual(on.open.rho, 0); assert(on.open.s < 1, `한데 s ${on.open.s}`); assert.strictEqual(on.open.near80, false);
    assert.strictEqual(on.dead.lit, false); assert.strictEqual(on.dead.near80, false);
  },
};
const ON = run({ T1565_FIRE_FUEL: '1' }), OLD = run({ T1565_FIRE_FUEL: '1', T2055_ROOF_NEAR: '0' }), OFF = run({ T1565_FIRE_FUEL: '0' }), OFF0 = run({ T1565_FIRE_FUEL: '0', T2055_ROOF_NEAR: '0' });   // ★[T2113] 켬 기본 — 끔 팔은 '0'
check('일꾼 넷 rc 0', () => { assert(ON.o && OLD.o && OFF.o && OFF0.o, (ON.stderr + OLD.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); assert.strictEqual(OFF.o.on, false); });
if (ON.o && OLD.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OLD.o));
check('③ 끔 = 바이트 같음 — 99 px 참 · 101 px 거짓 · 건물 칸 불변 · `T2055_ROOF_NEAR` 를 줘도 같음', () => {
  for (const o of [OFF.o, OFF0.o]) assert.deepStrictEqual(o.off, { near99: true, near101: false, data: '{}' });
});
check('미끼 A — 바꾼 자리 1곳(`_ffNear` 지붕 갈래 뺌): "①" 빨강', () => {
  const r = run({ T1565_FIRE_FUEL: '1' }, 'A');
  assert(r.stderr.includes('T2055_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다'); assert(r.o, '미끼 일꾼 출력');
  let red = false; try { A[Object.keys(A)[0]](r.o, OLD.o); } catch (e) { red = true; }
  assert(red, '① 이 빨강이어야 한다');
});
console.log(`\n=== test-t2055-roof-near: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
