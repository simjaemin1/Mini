#!/usr/bin/env node
// @regress unit
// @bait 2
'use strict';
// T1805 — 막힌 슬롯(호수 안)의 표적: 끔 = 종전 나선(가장 가까운 설 칸 · 건너편 뭍 → 길 없음 → 못 모임) · 켬 `T1805_MUSTER_REACH=1` = 원점에서 곧게 닿는 앞 점(모임).
//   ⓐ 끔 못 모임 재현(먼 몸 표적이 건너편 · 길 없음 기억) ⓑ 켬 모임 ⓒ 끔 = 미설정 = 'banana' = 옛 코드(origin/main) 바이트 같음 ⓓ 옛 코드 + 켬 env = 못 모임(빨강)
//   미끼 둘: 제품에서 켬 줄을 지운 사본 → ⓑ 빨강 · 끔 기본을 켬으로 바꾼 사본 → ⓒ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, ref = '', bait = '') {
  const env = { ...process.env, T1805_SOURCE_REF: ref, T1805_BAIT: bait, T1517_WAR_SNAP: '0' };
  if (flag === undefined) delete env.T1805_MUSTER_REACH; else env.T1805_MUSTER_REACH = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1805-muster-child.cjs')], { env, encoding: 'utf8', timeout: 60000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
function mustered(r) { assert(r.answer.ready >= 0, 'group must muster'); assert(r.answer.tg.far.tgt[0] > 40, 'far slot target on the near shore'); assert.strictEqual(r.answer.tg.far.f, null, 'no remembered no-path'); }
const off = run('0'), on = run('1');
check('ⓐ 끔 = 못 모임(먼 몸 표적이 건너편 뭍 · 길 없음 기억)', () => { assert.strictEqual(off.answer.ready, -1); assert(off.answer.tg.far.tgt[0] < 20); assert.deepStrictEqual(off.answer.tg.far.f, [19, 41]); });
check('ⓑ 켬 = 모임', () => mustered(on));
check('ⓒ 끔 = 미설정 = banana = 옛 코드 바이트', () => { for (const fl of [undefined, 'banana']) assert.strictEqual(run(fl).bytes, off.bytes); assert.strictEqual(run('0', 'origin/main').bytes, off.bytes); });
check('ⓓ 옛 코드 + 켬 env = 빨강', () => assert.throws(() => mustered(run('1', 'origin/main')), (e) => e instanceof assert.AssertionError && /muster/.test(e.message)));
check('미끼 · 바꾼 자리: 켬 줄 지운 제품 사본 = 빨강', () => assert.throws(() => mustered(run('1', '', 'noray')), (e) => e instanceof assert.AssertionError && /muster/.test(e.message)));
check('미끼 · 바꾼 자리: 끔 기본을 켬으로 바꾼 제품 사본 = 빨강', () => assert.throws(() => assert.strictEqual(run(undefined, '', 'default').bytes, off.bytes, 'OFF bytes'), (e) => e instanceof assert.AssertionError && /OFF bytes/.test(e.message)));
console.log('T1805 muster-reach 6/6 PASS');
