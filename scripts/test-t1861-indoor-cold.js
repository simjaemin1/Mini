#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게
// === scripts/test-t1861-indoor-cold.js — T1861 집 안 마을 몸에 추위 한 걸음이 실제로 닿는다(손잡이 `T1518_FUEL_COLD` 안 · 끔 = 종전 바이트) ===
//   T1859 판: 종전 부름 자리(`decideNpcBehavior` 안)는 첫 거름(T1322 · T1337 잠 표)이 건너뛰는 집 안 서 있는 · 자는 몸에 한 번도 안 왔다(집 안 걸음 0).
//   고침 = 틱 머리 쓸기 `_t1861Sweep`(결정 고리 앞 · 1초마다 `players` 전부 — 결정 고리는 깬 몸만 돌아 자는 몸을 안 지난다 · dt = 지난 걸음부터 · 따라잡기 0).
//   ① 겨울 밤 · 화덕 세기 0.3 마을의 집 안 몸 — 걸음을 받고 몸 추위가 오른다(몸 온도가 내려감).
//   ② 화덕 세기 1 마을의 집 안 몸 — 불 곁 목표점 밑(①보다 덜 춥다).
//   ③ 집 밖 몸 — 종전 그대로(몸 칸이 안 선다 · 걸음 0).
//   ④ 박자 — 0.1초마다 불러도 1초에 한 걸음(따라잡기 0).
//   ⑤ 자리 — 쓸기가 틱의 결정 고리 머리(`TB.lateBegin`) 바로 앞에 한 줄 · `decideNpcBehavior` · 결정 고리(`_decOne`) 안에는 부름이 없다.
//   ⑥ 끔 — 손잡이 거짓 · 부름 줄이 손잡이로 막힘 · 추위 죽음 까닭 칸 손잡이 거짓.
//   미끼 둘(제품 한 곳씩 · 바뀐 자리 1곳):
//     after  쓸기를 막음(종전처럼 자는 몸에 안 닿음)                → ⑤ 빨강
//     catch  박자 문을 뺌(부를 때마다 한 걸음)                         → ④ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CALL = "  if (T1518_FUEL_COLD) _t1861Sweep(now);";
const SKIP = "  TB.lateBegin();   // ★[T695] 결정 문 머리";
const BAITS = {
  after: { file: 'server/zone.js', from: "  if (T1518_FUEL_COLD) _t1861Sweep(now);   // ★[T1861]", to: "  if (T1518_FUEL_COLD && false) _t1861Sweep(now);   // ★[T1861]" },
  catch: { file: 'server/zone.js', from: "  if (p._t1518At > 0 && (now - p._t1518At) * _t1861Scale(p) < T1861_COLD_MS) return;", to: "" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T1861_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T1861_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const TMP = require('./lib-tmp').dir('t1861') + '/w.db';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38750)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(path.join(ROOT, 'server', 'zone.js'));
  const H = Zone.__t1861Bind(), V = H.SimVillages, Ev = require('../server/events');
  const out = { on: H.T1518_FUEL_COLD };
  // 자리(⑤) — 제품 글자를 읽는다(미끼가 바꾼 글자는 모듈 컴파일에만 · 여기서는 고리 글자를 함수 몸에서 읽는다)
  const zsrc = bait ? null : fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  if (zsrc) { const iC = zsrc.indexOf(CALL), iS = zsrc.indexOf(SKIP), iL = zsrc.indexOf('const _decOne = (pid, _sL) =>'), d0 = zsrc.indexOf('function decideNpcBehavior('), d1 = zsrc.indexOf('\nfunction ', d0 + 10);
    out.place = { call: zsrc.split(CALL).length - 1, before: iC >= 0 && iS > iC && iS - iC < 400 && iL > iS, loopCall: zsrc.slice(iL, iL + 3000).includes('_t1861Cold('), inDecide: zsrc.slice(d0, d1).includes('_t1518NpcCold(') }; }
  out.coldDeadOn = /const T1861_COLD_DEAD = process\.env\.T1518_FUEL_COLD === '1';/.test(fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'));
  let wd = 0; for (let d = 0; d < 400; d++) if (Ev.seasonOf(d) === 'winter') { wd = d; break; }
  out.winterDay = wd;
  if (H.T1518_FUEL_COLD) {
    V.__labProbe._t1238Probe.setup({ villages: [{ dbId: 901, econ: { _fuelCov: 0.3 } }, { dbId: 902, econ: { _fuelCov: 1 } }] });
    H.setClock({ day: wd, night: true });
    H.setIndoor((p) => !!p._in);
    const mk = (pid, vid, inside) => { const p = { pid, isNpc: true, simVillageId: vid, hp: 1e9, maxHp: 1e9, x: 64000, y: 64000, floor: 0, _in: inside, inventory: {} }; H.players.set(pid, p); return p; };
    const A = mk('t1861a', 901, true), B = mk('t1861b', 902, true), C = mk('t1861c', 901, false), D = mk('t1861d', 901, true);
    let now = 5e6; const n0 = V.t1518Stat.n;
    H.players.delete(D.pid); for (let i = 0; i < 1800; i++) { now += 1000; H._t1861Sweep(now); }
    out.n = V.t1518Stat.n - n0;
    out.cold = { a: A.body ? A.body.cold : null, b: B.body ? B.body.cold : null, c: C.body ? C.body.cold : null };
    // ④ 박자 — 0.1초마다 100번(10초) 부름
    const k0 = V.t1518Stat.n; let t = 9e6; for (let i = 0; i < 100; i++) { t += 100; H._t1861Cold(D, t); }
    out.steps10s = V.t1518Stat.n - k0;
    out.fireTarget = require('../server/body').CFG ? require('../server/body').CFG.COLD_FIRE_TARGET : null;
    for (const p of [A, B, C, D]) H.players.delete(p.pid);
  }
  console.log = _l;
  process.stdout.write('@@T1861@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T1518_FUEL_COLD; delete env.T1861_BAIT;
  if (flag) env.T1518_FUEL_COLD = flag; if (bait) env.T1861_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1861@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
const A = {
  '① 겨울 밤 · 화덕 세기 0.3 집 안 몸 — 걸음을 받고 몸 추위가 오른다': (on) => { assert(on.n >= 3000, `집 안 걸음 ${on.n}`); assert(on.cold.a > 0.05, `몸 추위 ${on.cold.a}`); },
  '② 화덕 세기 1 집 안 몸 — 0.3 집보다 덜 춥고 불 곁 목표점을 안 넘는다': (on) => { assert(on.cold.b < on.cold.a, `f1 ${on.cold.b} ↔ f0.3 ${on.cold.a}`); if (on.fireTarget != null) assert(on.cold.b <= on.fireTarget + 1e-6, `f1 ${on.cold.b} > 불 곁 ${on.fireTarget}`); },
  '③ 집 밖 몸 — 종전 그대로(몸 칸 안 섬)': (on) => { assert.strictEqual(on.cold.c, null, `집 밖 몸 추위 ${on.cold.c}`); },
  '④ 박자 — 0.1초마다 10초 불러도 걸음 10 안팎(따라잡기 0)': (on) => { assert(on.steps10s >= 9 && on.steps10s <= 11, `걸음 ${on.steps10s}`); },
  '⑤ 자리 — 쓸기가 결정 고리 머리 앞 · 결정 문 · 결정 고리 안엔 부름 없음': (on, off, base) => { const P = base.place; assert(P && P.call === 1 && P.before && !P.inDecide && !P.loopCall, JSON.stringify(P)); },
  '⑥ 끔 — 손잡이 거짓 · 추위 죽음 까닭 칸도 같은 손잡이': (on, off) => { assert.strictEqual(off.on, false); assert.strictEqual(off.coldDeadOn, true); assert.strictEqual(off.n, undefined); },
};
const ON = run('1'), OFF = run(null);
check('일꾼 둘 rc 0', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o, ON.o));
function baitRed(bait) {
  const B = run('1', bait); assert(/T1861_BAIT_SITES=1/.test(B.stderr), '미끼 자리 1곳 ' + B.stderr.slice(-300)); assert(B.o, '미끼 일꾼 출력');
  if (bait === 'after') { const src = fs.readFileSync(path.join(ROOT, BAITS.after.file), 'utf8').replace(BAITS.after.from, BAITS.after.to);
    const iC = src.indexOf(CALL), iS = src.indexOf(SKIP); assert(!(src.split(CALL).length - 1 === 1 && iS > iC && iC >= 0), '자리 단언이 초록'); return; }
  let red = false; try { A['④ 박자 — 0.1초마다 10초 불러도 걸음 10 안팎(따라잡기 0)'](B.o); } catch (e) { red = true; } assert(red, '④ 가 초록');
}
check('미끼 after — 바꾼 자리 1곳(쓸기를 막음 · 종전처럼 자는 몸에 안 닿음): ⑤ 빨강', () => baitRed('after'));
check('미끼 catch — 바꾼 자리 1곳(박자 문 뺌): ④ 빨강', () => baitRed('catch'));
console.log(`\n${pass} / ${fail}`);
process.exit(fail ? 1 : 0);
