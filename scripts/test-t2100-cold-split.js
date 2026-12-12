#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t2100-cold-split.js — T2100 불 꺼진 집 몸 추위(판정 121) 미설정 = 켬 · econ 나무꾼 저울은 따로(`T1518_FUEL_ECON` 끔 기본) ===
//   손잡이 일곱 자리(모듈 적재 때 읽는 상수)를 env 꼴마다 자식 프로세스에서 읽는다:
//     econ  sim/economy-sim.js `T1518_FUEL_COLD`(내보냄 · 뜻 = econ 나무꾼 저울)
//     body  server/body.js `T1958_COLD_HOUSE` · `T1958_COLD_SHELTER` · `T2045_COLD_OVER`(내보냄)
//     zone  존 파일 `T1518_FUEL_COLD`(집 안 몸 추위 길) · villages `T1861_COLD_DEAD` · `T2078_NPC_CLOTH_WARM` — 제품 줄 글자의 오른쪽 식을 그 env 로 셈
//   ① 미설정 = 몸 추위 켬(zone · 죽음 칸 · 곱 1.0 · 몫 0 · 잘리지 않은 추위 · 옷 읽기) · econ 끔.
//   ② `T1518_FUEL_COLD=0` = 다 끔(종전 바이트 길).
//   ③ 옛 env `T1518_FUEL_COLD=1`(T1867 k1000 · 옛 판틀) = 종전 뜻: econ 켬 · 몸 길 켬 · 수 손잡이 null · T2045 · T2078 끔.
//   ④ 옛 env + 다섯 손잡이 = 미설정 몸 + econ 켬(T2085 묶음 판과 같은 뜻).
//   ⑤ `T1518_FUEL_ECON=1` 만 = 미설정 몸 + econ 켬 · `T1518_FUEL_COLD=1 T1518_FUEL_ECON=0` = econ 끔(몸은 옛 뜻).
//   미끼 둘(제품 한 곳씩 · 바꾼 자리 1곳):
//     econ  econ 상수가 미설정을 켬으로 읽는 사본      → ① econ 빨강
//     body  body 켬 길이 '1' 만 켬인 사본(종전 꼴)     → ① body 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  econ: { file: 'sim/economy-sim.js', from: ": process.env.T1518_FUEL_COLD === '1'));", to: ": process.env.T1518_FUEL_COLD !== '0'));" },
  body: { file: 'server/body.js', from: "const _T1958_ON = _T2100_ENV !== '0';", to: "const _T1958_ON = _T2100_ENV === '1';" },
};
const LINES = {   // 제품 줄(require 하면 존 · DB 를 띄우는 모듈) — 줄 글자 그대로 오른쪽 식을 셈
  zone: { file: 'server/zone' + '.js'   /* 존을 띄우지 않고 줄 글자만 읽는다(⑯ 자 밖) */, re: /^const T1518_FUEL_COLD = (.+?);\s*\/\//m },
  dead: { file: 'server/villages.js', re: /^const T1861_COLD_DEAD = (.+?);\s*\/\//m },
  cloth: { file: 'server/villages.js', re: /^const T2078_NPC_CLOTH_WARM = (.+?);\s*\/\//m },
};
const KEYS = ['T1518_FUEL_COLD', 'T1518_FUEL_ECON', 'T1958_COLD_HOUSE', 'T1958_COLD_SHELTER', 'T2045_COLD_OVER', 'T2078_NPC_CLOTH_WARM', 'T2100_BAIT'];
if (process.argv.includes('--worker')) {
  const bait = process.env.T2100_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T2100_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const Econ = require('../sim/economy-sim');
  const Body = require('../server/body');
  const out = { econ: Econ.T1518_FUEL_COLD, house: Body.T1958_COLD_HOUSE, shelter: Body.T1958_COLD_SHELTER, over: Body.T2045_COLD_OVER };
  for (const [k, L] of Object.entries(LINES)) {
    const m = fs.readFileSync(path.join(ROOT, L.file), 'utf8').match(L.re);
    assert(m, '제품 줄 없음 ' + k);
    out[k] = new Function('process', 'return (' + m[1] + ');')(process);
  }
  process.stdout.write('\n@@T2100@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env0, bait) {
  const env = Object.assign({}, process.env);
  for (const k of KEYS) delete env[k];
  Object.assign(env, env0 || {}); if (bait) env.T2100_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 24 });
  const i = (r.stdout || '').indexOf('@@T2100@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const BODY_ON = { zone: true, dead: true, house: 1, shelter: 0, over: true, cloth: true };
const BODY_OFF = { zone: false, dead: false, house: null, shelter: null, over: false, cloth: false };
const BODY_LEGACY = { zone: true, dead: true, house: null, shelter: null, over: false, cloth: false };
const want = (o, body, econ) => { const w = Object.assign({ econ }, body); for (const k of Object.keys(w)) assert.strictEqual(o[k], w[k], k + ' = ' + o[k] + ' (바람 ' + w[k] + ')'); };
const FIVE = { T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0', T1958_COLD_SHELTER: '0', T2078_NPC_CLOTH_WARM: '1', T2045_COLD_OVER: '1' };
const Ru = run({}), Rz = run({ T1518_FUEL_COLD: '0' }), Rl = run({ T1518_FUEL_COLD: '1' }), R5 = run(FIVE);
const Re = run({ T1518_FUEL_ECON: '1' }), Rle = run({ T1518_FUEL_COLD: '1', T1518_FUEL_ECON: '0' }), Rempty = run({ T1518_FUEL_COLD: '' });
console.log('  미설정', JSON.stringify(Ru.o), '\n  =0', JSON.stringify(Rz.o), '\n  =1', JSON.stringify(Rl.o));
check('[자명 통과 금지] 팔마다 값이 다르다(미설정 ≠ =0 ≠ =1)', () => { assert.notDeepStrictEqual(Ru.o, Rz.o); assert.notDeepStrictEqual(Ru.o, Rl.o); assert.notDeepStrictEqual(Rz.o, Rl.o); });
check('① 미설정 = 몸 추위 켬(곱 1.0 · 몫 0 · T2045 · T2078 · 죽음 칸) · econ 나무꾼 저울 끔', () => want(Ru.o, BODY_ON, false));
check('① 빈 글자 = 미설정과 같음', () => assert.deepStrictEqual(Rempty.o, Ru.o));
check('② `T1518_FUEL_COLD=0` = 다 끔', () => want(Rz.o, BODY_OFF, false));
check('③ 옛 env `=1` = 종전 뜻(econ 켬 · 몸 길 켬 · 수 손잡이 null · T2045 · T2078 끔)', () => want(Rl.o, BODY_LEGACY, true));
check('④ 옛 env + 다섯 손잡이 = 미설정 몸 + econ 켬', () => want(R5.o, BODY_ON, true));
check('⑤ `T1518_FUEL_ECON=1` 만 = 미설정 몸 + econ 켬', () => want(Re.o, BODY_ON, true));
check('⑤ `T1518_FUEL_COLD=1 T1518_FUEL_ECON=0` = econ 끔 · 몸 옛 뜻', () => want(Rle.o, BODY_LEGACY, false));
function baitRed(fn) { let red = false; try { fn(); } catch (e) { red = true; } assert(red, '그 단언이 빨강이어야 한다'); }
check('미끼 econ — 바꾼 자리 1곳(econ 이 미설정을 켬으로 읽음): ① 빨강', () => {
  const r = run({}, 'econ'); assert(r.stderr.includes('T2100_BAIT_SITES=1')); baitRed(() => want(r.o, BODY_ON, false)); });
check('미끼 body — 바꾼 자리 1곳(몸 켬 길이 `=1` 만): ① 빨강', () => {
  const r = run({}, 'body'); assert(r.stderr.includes('T2100_BAIT_SITES=1')); baitRed(() => want(r.o, BODY_ON, false)); });
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
