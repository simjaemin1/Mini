#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
// === scripts/test-t2015-pick-nocap.js — T2271(T2015 다시) 직업 고름이 읽는 값의 위 상한 200 을 걷는 손잡이 `T2015_PICK_NOCAP`(끔 기본) ===
//   제품: sim/economy-sim.js `t2015Pick(x, r)` — 세 자리(나무 S* 값 몫 `pf` · 새 직업 고름 · 빠질 사람 고름)가 이 함수 하나로 값을 읽는다.
//   ① 미설정 = 종전: 값 500 → 200 · 값 150 → 150 · 값 0.01 → 0.05(바닥 그대로).
//   ② `T2015_PICK_NOCAP=1`: 값 500 → 500 · 150 → 150 · 0.01 → 0.05(바닥은 안 만짐) · `=0` · 빈 글자 = 미설정.
//   ③ 세 자리가 다 이 함수를 부르고 `Math.min(200` 고름 줄이 남지 않았다(함수 안 한 곳만).
//   ④ 계측 `T2015_STAT`(읽기만) — 위 상한 · 바닥에 걸린 수를 품목별로 센다(끔 · 켬 같은 수).
//   ⑤ [T2278] `T2278_PICK_NOFLOOR=1`: 값 0.01 → 0.01(끔 = 0.05) · 값 1 → 1(둘 다 같음) · 500 → 200(위 상한은 따로) · 두 손잡이 다 켬 = 500 → 500 · 0.01 → 0.01.
//   미끼 셋(제품 한 곳씩 · 바꾼 자리 1곳):
//     knob  손잡이를 안 읽는 사본(늘 min 200)       → ② 빨강
//     site  빠질 사람 고름 줄이 옛 min(200) 으로 돌아감 → ③ 빨강
//     floor 바닥 손잡이를 안 읽는 사본(늘 max 0.05)    → ⑤ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const FILE = 'sim/economy-sim.js';
const BAITS = {
  knob: { from: 'const y = T2015_PICK_NOCAP ? x : Math.min(200, x);', to: 'const y = Math.min(200, x);' },
  floor: { from: 'return T2278_PICK_NOFLOOR ? y : Math.max(0.05, y);', to: 'return Math.max(0.05, y);' },
  site: { from: "  const w = oreWeights(v,priceTbl ? (r => t2015Pick((T1188_ORE_SPLIT&&OreGoods.isOre(r)?(priceTbl[r]??1):(priceTbl[r]||1)) / 1.0, r)) : (_ => 1.0));\n  let bestIdx",
          to: "  const w = oreWeights(v,priceTbl ? (r => Math.max(0.05, Math.min(200, (T1188_ORE_SPLIT&&OreGoods.isOre(r)?(priceTbl[r]??1):(priceTbl[r]||1)) / 1.0))) : (_ => 1.0));\n  let bestIdx" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T2015_BAIT;
  let src = fs.readFileSync(path.join(ROOT, FILE), 'utf8');
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
    process.stderr.write('T2015_BAIT_SITES=1\n');
    src = src.replace(B.from, B.to);
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, FILE)) return original(m, file);
      m._compile(src, file);
    };
  }
  const E = require('../sim/economy-sim');
  const out = { on: E.T2015_PICK_NOCAP, v500: E.t2015Pick(500, 'wood'), v150: E.t2015Pick(150, 'wood'), v001: E.t2015Pick(0.01, 'hide'), v200: E.t2015Pick(200, 'fur'), v1: E.t2015Pick(1, 'fish'), nf: E.T2278_PICK_NOFLOOR,
    stat: JSON.parse(JSON.stringify(E.T2015_STAT)),
    calls: src.split('t2015Pick(').length - 1,   // 정의 1 + 세 자리
    caps: (src.match(/Math\.min\(200,/g) || []).length };
  process.stdout.write('\n@@T2015@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env0, bait) {
  const env = Object.assign({}, process.env);
  delete env.T2015_PICK_NOCAP; delete env.T2278_PICK_NOFLOOR; delete env.T2015_BAIT;
  Object.assign(env, env0 || {}); if (bait) env.T2015_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 24 });
  const i = (r.stdout || '').indexOf('@@T2015@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const OFF = { on: false, nf: false, v500: 200, v150: 150, v001: 0.05, v200: 200, v1: 1 };
const ON = { on: true, nf: false, v500: 500, v150: 150, v001: 0.05, v200: 200, v1: 1 };
const NF = { on: false, nf: true, v500: 200, v150: 150, v001: 0.01, v200: 200, v1: 1 };
const BOTH = { on: true, nf: true, v500: 500, v150: 150, v001: 0.01, v200: 200, v1: 1 };
const want = (o, w) => { for (const k of Object.keys(w)) assert.strictEqual(o[k], w[k], k + ' = ' + o[k] + ' (바람 ' + w[k] + ')'); };
const sites = (o) => { assert.strictEqual(o.calls, 4, 't2015Pick( 글자 ' + o.calls + ' (바람 정의 1 + 세 자리)'); assert.strictEqual(o.caps, 1, 'Math.min(200, 글자 ' + o.caps + ' (바람 함수 안 1)'); };
const Ru = run({}), R1 = run({ T2015_PICK_NOCAP: '1' }), Rf = run({ T2278_PICK_NOFLOOR: '1' }), Rb = run({ T2015_PICK_NOCAP: '1', T2278_PICK_NOFLOOR: '1' }), R0 = run({ T2015_PICK_NOCAP: '0' }), Re = run({ T2015_PICK_NOCAP: '' });
console.log('  미설정', JSON.stringify(Ru.o), '\n  =1', JSON.stringify(R1.o));
check('[자명 통과 금지] 미설정 ≠ =1(값 500 을 다르게 읽음)', () => assert.notStrictEqual(Ru.o.v500, R1.o.v500));
check('① 미설정 = 종전(500 → 200 · 150 → 150 · 바닥 0.05)', () => want(Ru.o, OFF));
check('② `=1` = 상한 걷음(500 → 500 · 150 → 150 · 바닥 0.05 그대로)', () => want(R1.o, ON));
check('② `=0` · 빈 글자 = 미설정과 같음', () => { want(R0.o, OFF); want(Re.o, OFF); });
check('③ 세 자리가 t2015Pick 을 부르고 min(200 고름 줄이 안 남음', () => sites(Ru.o));
check('④ 계측: 끔 · 켬 같은 수(500 = 위 1 · 0.01 = 바닥 1 · 부른 수 4)', () => {
  for (const o of [Ru.o, R1.o, Rf.o]) { assert.strictEqual(o.stat.hi.wood, 1); assert.strictEqual(o.stat.lo.hide, 1); assert.strictEqual(o.stat.n.wood + o.stat.n.hide + o.stat.n.fur, 4); assert.strictEqual(o.stat.hi.fur, undefined); } });
check('⑤ [T2278] 자명 통과 금지 — 미설정 ≠ 바닥 켬(값 0.01 을 다르게 읽음)', () => assert.notStrictEqual(Ru.o.v001, Rf.o.v001));
check('⑤ [T2278] `T2278_PICK_NOFLOOR=1` = 바닥 걷음(0.01 → 0.01 · 1 → 1 · 위 200 그대로)', () => want(Rf.o, NF));
check('⑤ [T2278] 두 손잡이 다 켬 = 위 · 바닥 다 걷음(500 → 500 · 0.01 → 0.01)', () => want(Rb.o, BOTH));
check('⑤ [T2278] `=0` · 빈 글자 = 미설정과 같음', () => { want(run({ T2278_PICK_NOFLOOR: '0' }).o, OFF); want(run({ T2278_PICK_NOFLOOR: '' }).o, OFF); });
function baitRed(fn) { let red = false; try { fn(); } catch (e) { red = true; } assert(red, '그 단언이 빨강이어야 한다'); }
check('미끼 knob — 바꾼 자리 1곳(손잡이를 안 읽음): ② 빨강', () => {
  const r = run({ T2015_PICK_NOCAP: '1' }, 'knob'); assert(r.stderr.includes('T2015_BAIT_SITES=1')); baitRed(() => want(r.o, ON)); });
check('미끼 site — 바꾼 자리 1곳(빠질 사람 고름이 옛 min(200)): ③ 빨강', () => {
  const r = run({}, 'site'); assert(r.stderr.includes('T2015_BAIT_SITES=1')); baitRed(() => sites(r.o)); });
check('미끼 floor — 바꾼 자리 1곳(바닥 손잡이를 안 읽음): ⑤ 빨강', () => {
  const r = run({ T2278_PICK_NOFLOOR: '1' }, 'floor'); assert(r.stderr.includes('T2015_BAIT_SITES=1')); baitRed(() => want(r.o, NF)); });
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
