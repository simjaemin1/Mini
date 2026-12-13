#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
// === scripts/test-t2213-cold-spread.js — T2213 집 안 추위 쓸기가 몸마다 제 박자 자리에서 밟는다(몰림 → 고르게 · 규칙 무변) ===
//   ★[T2221] 켬 기본 `T2213_COLD_SPREAD`('0' 만 끔 · 하네스는 손잡이 안 준 켬 팔 + '0' 끔 팔) — 실제 시계 끔 셋 ↔ 켬 둘 깎인 체력이 흔들림 띠 안.
//   T2205 실제 시계 첫 20분: 50 ms 넘는 막힘 127 가운데 93 이 `_t1861Sweep` — 몸들이 같은 틱에 처음 도장을 받으면 "지난번 뒤 1초" 문이 늘 같은 틱에 열려
//   1초에 한 틱이 몸 전부를 밟았다. 고침 = 운영 판(배율 1) 몸은 몸 id 로 정한 0 ~ 1초 자리 φ 를 시계가 지난 틱에 밟는다(`_t1861Cold` · `_t2213Ph`).
//   ㉠ 몸 300 을 같은 틱에 도장 → 그 뒤 2초(30 Hz) 동안 틱마다 밟은 몸 수의 최대 < 30(몸 수 ÷ 10)
//   ㉡ 1.6초 긴 틱 하나(다 몰림 — 허용) 뒤 1초 안에 다시 틱마다 < 30
//   ㉢ 몸마다 2분 동안 밟은 수 = 종전 규칙(지난번 뒤 1초)을 같은 틱 줄로 셈한 수 ±1 · 몸 추위 합 · 깎인 체력 합(깊은 겨울 밤 집 안 · 화덕 0.3)은 종전 셈 ±2 %
//   ㉣ 판 시계 배율 몸(`t1295S` > 1)은 종전처럼 틱마다 밟음 · 자리는 다시 떠도 같음(같은 id = 같은 φ · 난수 0)
//   미끼 하나(제품 한 곳 · 바꾼 자리 zone.js `_t1861Cold` 한 줄):
//     zero  자리를 다 0 으로(= 종전 몰림과 같은 꼴) → ㉠ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const GATE = "    else { const ph = _t2213Ph(p); if (Math.floor((now - ph) / T1861_COLD_MS) <= Math.floor((p._t1518At - ph) / T1861_COLD_MS)) return; }";
const BAITS = { zero: { file: 'server/zone.js', from: GATE, to: GATE.replace('const ph = _t2213Ph(p);', 'const ph = 0;') } };

if (process.argv.includes('--worker')) {
  const bait = process.env.T2213_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const TMP = require('./lib-tmp').dir('t2213') + '/w.db';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38790)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(path.join(ROOT, 'server', 'zone.js'));
  const H = Zone.__t1861Bind(), V = H.SimVillages, Ev = require('../server/events');
  const out = { knob: H.T2213_COLD_SPREAD, gate: fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8').split(GATE).length - 1 };
  let wd = 0; for (let d = 0; d < 400; d++) if (Ev.seasonOf(d) === 'winter') { wd = d; break; }
  V.__labProbe._t1238Probe.setup({ villages: [{ dbId: 901, econ: { _fuelCov: 0.3 } }] });
  H.setClock({ day: wd, night: true });
  H.setIndoor((p) => !!p._in);
  const sc0 = V.t1295S; V.t1295S = (p) => (p && p._sc) || (sc0 ? sc0(p) : 1);
  const S = V.t1518Stat;
  const mk = (i, tag, extra) => { const pid = 't2213' + tag + i; const p = Object.assign({ pid, playerId: 'npc_simvil_901_' + tag + i, isNpc: true, simVillageId: 901, hp: 1e9, maxHp: 1e9, x: 64000, y: 64000, floor: 0, _in: true, inventory: {} }, extra || {}); H.players.set(pid, p); return p; };
  const TICK = [33, 33, 34];
  // ㉠ ㉡
  { const ps = []; for (let i = 0; i < 300; i++) ps.push(mk(i, 'a'));
    let now = 7e6 + 517; const c0 = S.calls; H._t1861Sweep(now); out.stamp = S.calls - c0;
    const per = (n) => { const a = []; for (let k = 0; k < n; k++) { now += TICK[k % 3]; const c = S.calls; H._t1861Sweep(now); a.push(S.calls - c); } return a; };
    const a1 = per(60); out.maxA = Math.max(...a1); out.sumA = a1.reduce((s, x) => s + x, 0);
    now += 1600; { const c = S.calls; H._t1861Sweep(now); out.longTick = S.calls - c; }
    const a2 = per(30); out.maxB = Math.max(...a2); out.sumB = a2.reduce((s, x) => s + x, 0);
    for (const p of ps) H.players.delete(p.pid); }
  // ㉢ 몸마다 2분 — 새 규칙 실제 부름 ↔ 종전 규칙(같은 틱 줄 · 순수 셈)
  { const ps = []; for (let i = 0; i < 40; i++) ps.push(mk(i, 'c'));
    let now = 9e6 + 211; const ticks = []; H._t1861Sweep(now); ticks.push(now);
    const hp0 = ps.map((p) => p.hp), n0 = new Map(ps.map((p) => [p, 0])), cnt = new Map(ps.map((p) => [p, 0]));
    const orig = H._t1518NpcCold;   // 셈은 `_t1518At` 이 바뀐 것으로
    for (let k = 0; k < 3600; k++) { now += TICK[k % 3]; ticks.push(now); const before = ps.map((p) => p._t1518At); H._t1861Sweep(now); ps.forEach((p, j) => { if (p._t1518At !== before[j]) cnt.set(p, cnt.get(p) + 1); }); }
    let worst = 0; const oldN = [];
    for (const p of ps) { let at = ticks[0], n = 0; for (let k = 1; k < ticks.length; k++) if (ticks[k] - at >= 1000) { at = ticks[k]; n++; } oldN.push(n); worst = Math.max(worst, Math.abs(cnt.get(p) - n)); }
    out.stepsNew = [...cnt.values()].reduce((s, x) => s + x, 0); out.stepsOld = oldN.reduce((s, x) => s + x, 0); out.worstDiff = worst;
    out.hpLost = ps.reduce((s, p, j) => s + (hp0[j] - p.hp), 0); out.cold = ps.reduce((s, p) => s + ((p.body && p.body.cold) || 0), 0);
    for (const p of ps) H.players.delete(p.pid);
    // 같은 몸 · 같은 틱 줄을 종전 규칙으로(`_t1518NpcCold` 를 종전 문으로 직접 부름)
    const qs = []; for (let i = 0; i < 40; i++) { const q = mk(i, 'o'); H.players.delete(q.pid); qs.push(q); }
    const hq0 = qs.map((q) => q.hp);
    for (const t of ticks) for (const q of qs) { if (q._t1518At > 0 && (t - q._t1518At) < H.T1861_COLD_MS) continue; H._t1518NpcCold(q, t); }
    out.hpLostOld = qs.reduce((s, q, j) => s + (hq0[j] - q.hp), 0); out.coldOld = qs.reduce((s, q) => s + ((q.body && q.body.cold) || 0), 0); }
  // ㉣
  { const p = mk(0, 's', { _sc: 5760 }); let now = 11e6; H._t1861Sweep(now); const c0 = S.calls; for (let k = 0; k < 30; k++) { now += TICK[k % 3]; H._t1861Sweep(now); } out.scaled = S.calls - c0; H.players.delete(p.pid);
    const a = { pid: 'x1', playerId: 'npc_simvil_7_3' }, b = { pid: 'x2', playerId: 'npc_simvil_7_3' }, c = { pid: 'x3', playerId: 'npc_simvil_7_4' };
    out.phSame = H._t2213Ph(a) === H._t2213Ph(b); out.phRange = [H._t2213Ph(a), H._t2213Ph(c)].every((x) => x >= 0 && x < 1000); }
  console.log = _l; console.log('@@T2213@@' + JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(extra) {
  const env = Object.assign({}, process.env, extra || {}); if (!extra || !extra.T2213_BAIT) delete env.T2213_BAIT; if (!extra || extra.T2213_COLD_SPREAD == null) delete env.T2213_COLD_SPREAD;   // ★[T2221] 손잡이 안 줌 = 켬 기본
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T2213@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return o || { err: (r.stderr || '').slice(-600) + ' rc ' + r.status };
}
const T = {
  '㉠ 같은 틱에 도장한 몸 300 — 그 뒤 2초 틱마다 밟은 수 최대 < 30': (o) => { assert(o.stamp === 300 && o.maxA < 30 && o.sumA >= 540 && o.sumA <= 660, `도장 ${o.stamp} · 최대 ${o.maxA} · 2초 합 ${o.sumA}`); },
  '㉡ 1.6초 긴 틱 뒤(그 틱은 다 몰림) 1초 안에 다시 < 30': (o) => { assert(o.longTick === 300 && o.maxB < 30 && o.sumB >= 270, `긴 틱 ${o.longTick} · 최대 ${o.maxB} · 1초 합 ${o.sumB}`); },
  '㉢ 2분 몸마다 밟은 수 = 종전 ±1 · 몸 추위 합 · 깎인 체력 합 종전 ±2 %': (o) => { const rel = (a, b) => b > 0 ? Math.abs(a - b) / b : (a === b ? 0 : 1); const rc = rel(o.cold, o.coldOld), rh = rel(o.hpLost, o.hpLostOld); assert(o.worstDiff <= 1 && o.coldOld > 0 && rc <= 0.02 && rh <= 0.02, `걸음 새 ${o.stepsNew} ↔ 종전 ${o.stepsOld} · 몸 최대 차 ${o.worstDiff} · 추위 ${o.cold.toFixed(3)} ↔ ${o.coldOld.toFixed(3)} (${(rc * 100).toFixed(2)} %) · 체력 ${o.hpLost} ↔ ${o.hpLostOld}`); },
  '㉣ 판 시계 배율 몸은 틱마다(종전) · 같은 id = 같은 자리 · 0 ~ 1초': (o) => { assert(o.scaled === 30 && o.phSame && o.phRange, `배율 몸 30틱 ${o.scaled} · 같은 자리 ${o.phSame} · 범위 ${o.phRange}`); },
};
console.log('\n=== T2213 집 안 추위 쓸기 — 몸마다 제 박자 자리 ===');
const on = run();
if (on.err) { console.log('  ✗ 일꾼 — ' + on.err); fail++; }
else {
  check('글자 — 박자 문 한 자리(미끼 자리) · 손잡이 안 준 팔 = 켬(기본)', () => { assert.strictEqual(on.gate, 1); assert.strictEqual(on.knob, true); });
  const off = run({ T2213_COLD_SPREAD: '0' });
  check('끔(`=0` 되돌림) — 같은 틱 도장 몸 300 은 종전처럼 한 틱에 다 몰림(종전 바이트 길)', () => assert(!off.err && off.knob === false && off.maxA === 300, JSON.stringify({ err: off.err, knob: off.knob, maxA: off.maxA })));
  for (const [k, f] of Object.entries(T)) check(k, () => f(on));
  console.log('  (재기) ' + JSON.stringify(on));
}
console.log('\n미끼');
{ const b = run({ T2213_BAIT: 'zero' }); let red = false, why = '';
  if (b.err) why = '일꾼 죽음'; else { try { T['㉠ 같은 틱에 도장한 몸 300 — 그 뒤 2초 틱마다 밟은 수 최대 < 30'](b); why = `최대 ${b.maxA}`; } catch (e) { red = true; why = e.message; } }
  check(`미끼 zero(자리를 다 0 으로 · 바꾼 자리 zone.js _t1861Cold 한 곳) ⇒ ㉠ 빨강 — ${why}`, () => assert(red)); }
console.log(`\n=== T2213: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
