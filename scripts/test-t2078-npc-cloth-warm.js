#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();
// === scripts/test-t2078-npc-cloth-warm.js — T2078 마을 몸 집 안 추위가 그림 옷(`_simCloth`) 재질의 방한을 읽는다(손잡이 `T2078_NPC_CLOTH_WARM` · 끔 기본 · `T1518_FUEL_COLD` 길 안) ===
//   ① 켬 — 곳간 옷 1벌 · 몸 둘 마을: T125 배정(`syncVillageClothes`)이 첫 추위 걸음에 한 번 돌아 한 몸만 삼베(방한 = `clothes.warmthOf('hemp')`) · 다른 몸 0
//        · 미리 갖옷이 붙은 몸 = `warmthOf('fur')` · 옷 입은 몸이 맨몸보다 덜 춥다.
//   ② 끔 — 옷이 붙은 몸도 맨몸과 몸 추위가 같다(종전 · 배정 부름 0).
//   ③ 장비 칸에 옷이 있는 몸 — 켬 · 끔 같다(장비가 먼저 · 그림 옷 안 읽음).
//   ④ 배정은 마을마다 이 프로세스에 한 번(걸음 1,800 번에 배정 = 마을 수).
//   ⑤ 플레이어 길 — 몸 틱(`Body.tick`) 줄의 방한 글자 그대로(그림 옷 안 읽음).
//   미끼 둘(제품 한 곳씩 · 바뀐 자리 1곳):
//     line  zone 의 켬 줄을 막음(종전처럼 장비 칸만)   → ① 빨강
//     zero  방한 값을 0 으로(배정은 돎)                → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  line: { file: 'server/zone.js', from: "  if (!clothes && SimVillages.T2078_NPC_CLOTH_WARM) warmth = SimVillages.t2078Warmth(p);", to: "" },
  zero: { file: 'server/villages.js', from: "  t2078Stat.warm++;\n  return w;", to: "  t2078Stat.warm++;\n  return 0;" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T2078_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T2078_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const TMP = require('./lib-tmp').dir('t2078') + '/w.db';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38790)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T1518_FUEL_COLD: '1' });
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(path.join(ROOT, 'server', 'zone.js'));
  const H = Zone.__t1861Bind(), V = H.SimVillages, Ev = require('../server/events'), Clothes = require('../server/clothes');
  const out = { on: !!V.T2078_NPC_CLOTH_WARM, hemp: Clothes.warmthOf('hemp'), fur: Clothes.warmthOf('fur') };
  let wd = 0; for (let d = 0; d < 400; d++) if (Ev.seasonOf(d) === 'winter') { wd = d; break; }
  const mk = (pid, vid, o) => { const p = Object.assign({ pid, isNpc: true, simVillageId: vid, hp: 1e9, maxHp: 1e9, x: 64000, y: 64000, floor: 0, inventory: {} }, o || {}); H.players.set(pid, p); return p; };
  const A = mk('t2078a', 901), B = mk('t2078b', 901), C = mk('t2078c', 902, { _simCloth: 'fur' }), N = mk('t2078n', 902, { _simCloth: null });
  const E = mk('t2078e', 902, { equipment: [{ id: 'cl1', attrs: { warmth: 30 }, mat: 'hemp' }], equipSlots: { clothes: 'cl1' } });
  V.__labProbe._t1238Probe.setup({ villages: [{ dbId: 901, npcPids: [A.pid, B.pid], econ: { _fuelCov: 0, storage: { clothes: 1 } } }, { dbId: 902, npcPids: [], econ: { _fuelCov: 0, storage: { clothes: 0 } } }] });
  V.__t1438.setup({ deps: { players: H.players } });
  H.setClock({ day: wd, night: true });
  H.setIndoor(() => true);
  let now = 5e6;
  for (let i = 0; i < 1800; i++) { now += 1000; H._t1861Sweep(now); }
  out.cloth = { a: A._simCloth || null, b: B._simCloth || null, c: C._simCloth || null };
  out.cold = { a: A.body && A.body.cold, b: B.body && B.body.cold, c: C.body && C.body.cold, n: N.body && N.body.cold, e: E.body && E.body.cold };
  out.warm = V.t2078Warmth ? { a: V.t2078Warmth(A), b: V.t2078Warmth(B), c: V.t2078Warmth(C), n: V.t2078Warmth(N) } : null;
  out.stat = V.t2078Stat ? Object.assign({}, V.t2078Stat) : null;
  const z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  out.player = z.includes("    const warmth = (clothes && clothes.attrs && clothes.attrs.warmth) || 0;\n    const _night = bodyNight(now), _fire = isNearCampfire(p), _indoor = isIndoorAt(p);");
  console.log = _l;
  process.stdout.write('@@T2078@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T2078_NPC_CLOTH_WARM; delete env.T2078_BAIT;
  if (flag) env.T2078_NPC_CLOTH_WARM = flag; if (bait) env.T2078_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T2078@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
const near = (x, y) => Math.abs(x - y) < 1e-9;
const A = {
  '① 켬 — 곳간 옷 1벌에 한 몸만 삼베(방한 = warmthOf) · 다른 몸 0 · 갖옷 몸 = warmthOf(fur) · 옷 입은 몸이 덜 춥다': (on) => {
    const cl = [on.cloth.a, on.cloth.b]; assert(cl.filter((m) => m === 'hemp').length === 1 && cl.filter((m) => !m).length === 1, '배정 ' + JSON.stringify(on.cloth));
    const dressed = on.cloth.a === 'hemp' ? 'a' : 'b', bare = dressed === 'a' ? 'b' : 'a';
    assert.strictEqual(on.warm[dressed], on.hemp, '삼베 방한 ' + JSON.stringify(on.warm)); assert.strictEqual(on.warm[bare], 0); assert.strictEqual(on.warm.c, on.fur); assert.strictEqual(on.warm.n, 0);
    assert(on.cold[dressed] < on.cold[bare] - 0.01, `삼베 ${on.cold[dressed]} ↔ 맨몸 ${on.cold[bare]}`); assert(on.cold.c < on.cold[dressed], `갖옷 ${on.cold.c} ↔ 삼베 ${on.cold[dressed]}`); },
  '② 끔 — 옷 붙은 몸도 맨몸과 몸 추위 같음 · 배정 부름 0': (on, off) => {
    assert.strictEqual(off.on, false); assert(near(off.cold.c, off.cold.n) && near(off.cold.a, off.cold.b), JSON.stringify(off.cold)); assert(off.cold.n > 0.05, '맨몸이 안 추움 ' + off.cold.n);
    assert(!off.stat || off.stat.sync === 0, JSON.stringify(off.stat)); },
  '③ 장비 칸 옷 몸 — 켬 · 끔 같음': (on, off) => { assert(near(on.cold.e, off.cold.e), `${on.cold.e} ↔ ${off.cold.e}`); },
  '④ 배정은 마을마다 한 번': (on) => { assert.strictEqual(on.stat.sync, 2, JSON.stringify(on.stat)); },
  '⑤ 플레이어 몸 틱 줄 글자 그대로': (on) => { assert.strictEqual(on.player, true); },
};
const ON = run('1'), OFF = run(null);
check('일꾼 둘 출력', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o));
function baitRed(bait) {
  const B = run('1', bait); assert(/T2078_BAIT_SITES=1/.test(B.stderr), '미끼 자리 1곳 ' + B.stderr.slice(-300)); assert(B.o, '미끼 일꾼 출력');
  let red = false; try { A[Object.keys(A)[0]](B.o); } catch (e) { red = true; } assert(red, '① 이 초록');
}
check('미끼 line — 바꾼 자리 1곳(zone 켬 줄을 막음): ① 빨강', () => baitRed('line'));
check('미끼 zero — 바꾼 자리 1곳(방한 0): ① 빨강', () => baitRed('zero'));
console.log(`\n=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
