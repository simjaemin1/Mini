#!/usr/bin/env node
// @regress unit
// @bait 3
'use strict';
// T1848 — 요양 문 하나(`_restGate`): 손잡이 `T1848_REST_ANY`(끔 기본 · '1' 만 켬) 켬 = 스폰 안 된(몸 걸음이 안 도는) 마을 몸도 날 경계에서 같은 문으로 요양.
//   ⓐ 켬 · 같은 HP 30 몸: 스폰 ↔ 헤드리스가 같은 날 수 · 같은 hp 줄로 가득(손 셈 — 요양 18 × 약초 × 배수) · 요양 날 일 몫 0(`econ._laborMul` = (n − 1) ÷ n)
//   ⓑ 끔 = 헤드리스는 요양 없이 일하며(6 × 배수) · 끔 = 미설정 = 'banana' = 옛 코드(HEAD) 바이트(스폰 · 헤드리스 둘 다)
//   ⓒ 전쟁 장부 낱 줄 500줄 순환 — 501번째 줄이 들어가고 첫 줄이 빠짐(길이 500)
//   미끼 셋: 끔 기본을 켬으로 바꾼 사본 → ⓑ 빨강 · 날 경계의 문 부름을 지운 사본 → ⓐ 빨강 · 순환을 지운 war-core 사본 → ⓒ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(mode, flag, ref = '', bait = '') {
  const env = { ...process.env, T1848_MODE: mode, T1848_SOURCE_REF: ref, T1848_BAIT: bait, T1517_WAR_SNAP: '0' };
  delete env.T1843_RELEASE_HP; if (flag === undefined) delete env.T1848_REST_ANY; else env.T1848_REST_ANY = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1848-rest-child.cjs')], { env, encoding: 'utf8', timeout: 60000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
const hpLine = (a) => a.days.map((x) => x.after).join(',');
function same(sp, hl) {
  assert.strictEqual(hpLine(hl), hpLine(sp), 'same: 헤드리스 hp 줄 = 스폰'); assert.strictEqual(hl.days.length, sp.days.length, 'same: 날 수');
  for (const x of hl.days) if (x.after < 100 || x.d === 0) assert(Math.abs(x.lab - (x.n - 1) / x.n) < 1e-5, 'same: 요양 날 일 몫 0');
}
const spOn = run('sp', '1').answer, hlOn = run('hl', '1').answer, hlOff = run('hl', '0'), spOff = run('sp', '0');
check('ⓐ 켬 · HP 30: 헤드리스 = 스폰(같은 날 수 · 같은 hp 줄) · 요양 날 일 몫 0', () => same(spOn, hlOn));
console.log('  hp 줄 스폰 ' + hpLine(spOn) + ' · 헤드리스 켬 ' + hpLine(hlOn) + ' · 헤드리스 끔 ' + hpLine(hlOff.answer) + ' · 배수 ' + spOn.days[0].mul.toFixed(3) + ' · 약초 ' + spOn.days[0].herb);
check('ⓐ 손 셈: 30 + 18 × 1.6 × 배수 → 가득', () => { const x = spOn.days[0], want = Math.min(100, 30 + spOn.rest * 1.6 * x.mul); assert(Math.abs(x.after - want) < 1e-6 && x.rest === 1); });
check('ⓑ 끔 = 헤드리스는 요양 없이 일하며 6 × 배수', () => { for (const x of hlOff.answer.days) { assert.strictEqual(x.rest, 0, 'OFF rest'); assert(Math.abs(x.after - Math.min(100, x.hp + hlOff.answer.work * x.mul)) < 1e-6, 'OFF work'); } });
check('ⓑ 끔 = 미설정 = banana = 옛 코드(HEAD) 바이트', () => { for (const fl of [undefined, 'banana']) { assert.strictEqual(run('hl', fl).bytes, hlOff.bytes); assert.strictEqual(run('sp', fl).bytes, spOff.bytes); } assert.strictEqual(run('hl', '0', 'HEAD').bytes, hlOff.bytes); assert.strictEqual(run('sp', '0', 'HEAD').bytes, spOff.bytes); });
check('ⓑ 켬도 스폰 몸 = 끔 스폰 몸(몸 걸음 문은 그대로)', () => assert.strictEqual(hpLine(spOn), hpLine(spOff.answer)));
const lg = run('log', '0').answer;
check('ⓒ 장부 낱 줄 501번째 → 길이 500 · 첫 줄 빠짐 · 끝 줄 = 501번째', () => { assert.strictEqual(lg.n, 500, 'ring n'); assert.strictEqual(lg.last, 'D2000 L500', 'ring last'); assert.notStrictEqual(lg.first, 'D2000 L0', 'ring first'); });
check('미끼 · 바꾼 자리: 끔 기본을 켬으로 바꾼 제품 사본 = ⓑ 빨강', () => assert.throws(() => { const r = run('hl', undefined, '', 'default'); assert.strictEqual(r.bytes, hlOff.bytes, 'OFF bytes'); }, (e) => e instanceof assert.AssertionError && /OFF/.test(e.message)));
check('미끼 · 바꾼 자리: 날 경계의 문 부름을 지운 사본 = ⓐ 빨강', () => assert.throws(() => same(spOn, run('hl', '1', '', 'nogate').answer), (e) => e instanceof assert.AssertionError && /same/.test(e.message)));
check('미끼 · 바꾼 자리: 순환을 지운 war-core 사본 = ⓒ 빨강', () => assert.throws(() => { const r = run('log', '0', '', 'nolog').answer; assert.strictEqual(r.last, 'D2000 L500', 'ring last'); }, (e) => e instanceof assert.AssertionError && /ring/.test(e.message)));
console.log('T1848 rest-any: 통과');
