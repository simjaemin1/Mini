#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t1958-cold-house.js — T1958 불 꺼진 집의 곱 · 땔감 없는 마을의 미기후 몫(끔 기본 수 손잡이 둘 · `T1518_FUEL_COLD` 켬 길 안 · 판정 121) ===
//   `Body.coldTarget` 정본 한 함수를 판마다 자식 프로세스에서 부른다(손잡이는 모듈 적재 때 읽는 상수). 폴백 경로(`day` 없음 · 날씨 표 무관)로 겨울밤 · 마을 한복판 · 집 안.
//   ① 끔 — `T1518_FUEL_COLD=0`(T2100 뒤 미설정 = 켬) 이면 두 손잡이를 줘도 값이 다 같다(켬 길 밖에선 안 읽음) · 손잡이 값 null.
//   ② 켬 길 · 손잡이 미설정 = 끔과 같은 값(식 그대로).
//   ③ 켬 길 · 곱 0.30 · 몫 0.65 를 env 로 줘도 값이 다 같다(잇는 식 기울기 0).
//   ④ 곱 1.0 — 불 꺼진 집(f 0)은 0.30 의 3.33 배 · f 1 은 종전 · f 0.5 는 둘 사이 가운데(문턱 0).
//   ⑤ 몫 0 — 땔감 0 인 마을(`villageFuelF` 0)은 완충 없음 · 1 이면 종전 · 칸 없으면(플레이어) 종전.
//   ⑥ 플레이어가 마을 밖(완충 0)에 지은 불 없는 집도 같은 곱을 받는다(칸 없음 = f 0).
//   미끼 둘(제품 한 곳씩):
//     noease  곱 잇기를 뺀 사본(f 를 안 봄)          → ④ "f 0.5 = 곱 0.65" 빨강
//     offread 켬 길 밖에서도 손잡이를 읽는 사본       → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  noease: { file: 'server/body.js', from: "(CFG.COLD_INDOOR_MULT - T1958_COLD_HOUSE) * _t1958Cl(c.fireF)", to: "(CFG.COLD_INDOOR_MULT - T1958_COLD_HOUSE) * 0" },
  offread: { file: 'server/body.js', from: "const _T1958_ON = _T2100_ENV !== '0';", to: "const _T1958_ON = true;" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T1958_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1958_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const Body = require('../server/body');
  const base = { night: true, seasonCold: 1, warmth: 0 };
  const T = (o) => Body.coldTarget(Object.assign({}, base, o));
  const out = {
    house: Body.T1958_COLD_HOUSE, shelter: Body.T1958_COLD_SHELTER,
    outVil: T({ villageShelter: 1 }),
    in0: T({ villageShelter: 1, indoor: true, villageFuelF: 0 }),
    in5: T({ villageShelter: 1, indoor: true, fireF: 0.5, villageFuelF: 0.5 }),
    in1: T({ villageShelter: 1, indoor: true, fireF: 1, villageFuelF: 1 }),
    inNoV: T({ villageShelter: 1, indoor: true }),
    in1NoV: T({ villageShelter: 1, indoor: true, fireF: 1 }),
    wild0: T({ villageShelter: 0, indoor: true }),
    wildOut: T({ villageShelter: 0 }),
    outV0: T({ villageShelter: 1, villageFuelF: 0 }),
    outV1: T({ villageShelter: 1, villageFuelF: 1 }),
  };
  process.stdout.write('\n@@T1958@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env0, bait) {
  const env = Object.assign({}, process.env);
  for (const k of ['T1518_FUEL_COLD', 'T1958_COLD_HOUSE', 'T1958_COLD_SHELTER', 'T1958_BAIT']) delete env[k];
  Object.assign(env, env0 || {}); if (bait) env.T1958_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 24 });
  const i = (r.stdout || '').indexOf('@@T1958@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const vals = (o) => { const x = Object.assign({}, o); delete x.house; delete x.shelter; return x; };
const A = {
  off: (o, base) => { assert.strictEqual(o.house, null); assert.strictEqual(o.shelter, null); assert.deepStrictEqual(vals(o), vals(base), '켬 길 밖 = 손잡이 안 읽음'); },
  house: (o, base) => {
    assert(Math.abs(o.in0 / base.inNoV - 1 / 0.30) < 0.01, `f 0 = 0.30 의 3.33 배 (${o.in0} ÷ ${base.inNoV})`);
    assert.strictEqual(o.in1NoV, base.in1NoV, 'f 1 은 종전');
    const im = 1 + (0.30 - 1) * 0.5, t = base.outVil * im, want = t + 0.5 * (Math.min(t, 0.05) - t);   // f 0.5 = 곱 0.65 위에 T1518 불 곁 줄 반
    assert(Math.abs(o.in5 - want) < 1e-3, `f 0.5 = 곱 사이 (${o.in5} ≈ ${want.toFixed(4)})`);
  },
};
console.log('=== test-t1958-cold-house ===');
const R0 = run({ T1518_FUEL_COLD: '0' }), Rk = run({ T1518_FUEL_COLD: '0', T1958_COLD_HOUSE: '1.0', T1958_COLD_SHELTER: '0' });   // ★[T2100] 끔 팔 = '0'(미설정은 이제 켬)
const Ru = run({}), Rhs = run({ T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0', T1958_COLD_SHELTER: '0' });
const R1 = run({ T1518_FUEL_COLD: '1' }), Rid = run({ T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '0.30', T1958_COLD_SHELTER: '0.65' });
const Rh = run({ T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0' }), Rs = run({ T1518_FUEL_COLD: '1', T1958_COLD_SHELTER: '0' });
console.log('  끔', JSON.stringify(R0.o), '\n  곱 1.0', JSON.stringify(Rh.o), '\n  몫 0', JSON.stringify(Rs.o));
check('[자명 통과 금지] 겨울밤 마을 한복판 바깥 목표 > 0 · 집 안 < 바깥', () => { assert(R0.o.outVil > 0); assert(R0.o.in0 < R0.o.outVil); });
check('① 끔 — `T1518_FUEL_COLD=0` 이면 두 손잡이를 줘도 값 같음 · 손잡이 null', () => A.off(Rk.o, R0.o));
check('② 켬 길 · 손잡이 미설정 = 끔과 같은 값', () => A.off(R1.o, R0.o));
check('③ 켬 길 · 곱 0.30 · 몫 0.65 = 바이트 같음', () => assert.deepStrictEqual(vals(Rid.o), vals(R0.o)));
check('④ 곱 1.0 — f 0 = 0.30 의 3.33 배 · f 0.5 = 곱 0.65 · f 1 = 종전', () => A.house(Rh.o, R0.o));
check('④ 곱 1.0 — f 0.5 는 둘 사이(문턱 0)', () => { assert(Rh.o.in5 < Rh.o.in0 && Rh.o.in5 > R0.o.in5, `${R0.o.in5} < ${Rh.o.in5} < ${Rh.o.in0}`); });
check('⑤ 몫 0 — 땔감 0 마을 바깥 = 완충 없음(들판 값) · 1 = 종전 · 칸 없음 = 종전', () => {
  assert.strictEqual(Rs.o.outV0, R0.o.wildOut, '땔감 0 = 완충 없음'); assert.strictEqual(Rs.o.outV1, R0.o.outVil); assert.strictEqual(Rs.o.outVil, R0.o.outVil); });
check('⑦ [T2100] 미설정 = 켬 기본(곱 1.0 · 몫 0) = 옛 켬 길 + 두 손잡이와 값 같음', () => { assert.strictEqual(Ru.o.house, 1); assert.strictEqual(Ru.o.shelter, 0); assert.deepStrictEqual(vals(Ru.o), vals(Rhs.o)); assert.notDeepStrictEqual(vals(Ru.o), vals(R0.o), '미설정 ≠ 끔'); });
check('⑥ 마을 밖 불 없는 집(플레이어)도 같은 곱', () => assert(Math.abs(Rh.o.wild0 / R0.o.wild0 - 1 / 0.30) < 0.01, `${Rh.o.wild0} ÷ ${R0.o.wild0}`));
function baitRed(b, fn) {
  let red = false; try { fn(); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다');
}
check('미끼 noease — 바꾼 자리 1곳(f 를 안 봄): ④ "f 0.5 = 곱 0.65" 빨강', () => {
  const r = run({ T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0' }, 'noease'); assert(r.stderr.includes('T1958_BAIT_SITES=1'));
  baitRed('noease', () => A.house(r.o, R0.o)); });
check('미끼 offread — 바꾼 자리 1곳(켬 길 밖에서도 읽음): ① 빨강', () => {
  const r = run({ T1518_FUEL_COLD: '0', T1958_COLD_HOUSE: '1.0', T1958_COLD_SHELTER: '0' }, 'offread'); assert(r.stderr.includes('T1958_BAIT_SITES=1'));
  baitRed('offread', () => A.off(r.o, R0.o)); });
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
