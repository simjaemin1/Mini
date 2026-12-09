#!/usr/bin/env node
// @regress unit
// @bait 4
'use strict';
// T1805 — 막힌 슬롯(호수 안)의 표적: 끔 = 종전 나선(가장 가까운 설 칸 · 건너편 뭍 → 길 없음 → 못 모임) · 켬 `T1805_MUSTER_REACH=1` = 원점에서 곧게 닿는 앞 점(모임).
//   ⓐ 끔 못 모임 재현(먼 몸 표적이 건너편 · 길 없음 기억) ⓑ 켬 모임 ⓒ 끔 = 미설정 = 'banana' = 옛 코드(land1117 앞 main 3f1945097) 바이트 같음 ⓓ 옛 코드 + 켬 env = 못 모임(빨강)
//   미끼 둘: 제품에서 켬 줄을 지운 사본 → ⓑ 빨강 · 끔 기본을 켬으로 바꾼 사본 → ⓒ 빨강.
// T1825 — 켬의 막힌 슬롯 표적을 대형이 나눔(ⓐ 원점과 이어진 열린 칸 ⓑ 같은 대형 다른 표적과 슬롯 간격 밖 ⓒ 슬롯에서 나선 차례).
//   ㉠ = 위 호수 판 그대로 ㉡ W49 꼴(원점 곁 건물이 슬롯 42 를 막음 · `t1825-muster-child.cjs`): 표적 다 다름 · 옮긴 표적끼리 · 다른 표적과 슬롯 간격 안 쌍 0 ·
//   다 원점 덩이와 이어짐 · 못 얻은 몸 0 · 3,000틱 안에 모임 ㉡' T1805 켬(곧은 줄 앞 점 · bb866b2e5) = ㉡ 빨강 ㉢ 막힘 0 대형 = 켬 · 끔 · T1805 켬 같은 바이트 ·
//   W49 꼴 끔 = T1805 끔 바이트 ㉣ 미끼: 겹침 검사(`near`)를 뺀 제품 사본 = ㉡ 빨강.
// T1830 덧붙임 — ㉤ 원점 칸이 건물 안(w49o): 덩이 씨 = 원점에서 가장 가까운 열린 칸 → ㉡ 와 같은 조건 ㉥ 미끼: 씨 옮김을 뺀 사본 = ㉤ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, ref = '', bait = '') {
  const env = { ...process.env, T1805_SOURCE_REF: ref, T1805_BAIT: bait, T1517_WAR_SNAP: '0' };
  if (flag === undefined) delete env.T1805_MUSTER_REACH; else env.T1805_MUSTER_REACH = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1805-muster-child.cjs')], { env, encoding: 'utf8', timeout: 60000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
function mustered(r) { assert(r.answer.ready >= 0, 'group must muster'); assert(r.answer.tg.far.tgt[0] > 40, 'far slot target on the near shore'); assert.strictEqual(r.answer.tg.far.f, null, 'no remembered no-path'); }
// ★[T1805 하네스 · 족보 1299] 옛 코드 = land1117 앞 main(`T1805` 없음) 못 박음 — `origin/main` 은 land1117 뒤 켬 코드라 ⓓ 가 빨강이 됐다(T1805_REF 와 같은 꼴).
const OLD_REF = '3f1945097';
const off = run('0'), on = run('1');
check('ⓐ 끔 = 못 모임(먼 몸 표적이 건너편 뭍 · 길 없음 기억)', () => { assert.strictEqual(off.answer.ready, -1); assert(off.answer.tg.far.tgt[0] < 20); assert.deepStrictEqual(off.answer.tg.far.f, [19, 41]); });
check('ⓑ 켬 = 모임', () => mustered(on));
check('ⓒ [T1883 켬 기본] `=0` = 옛 코드 바이트 · 미설정 = banana = 켬 바이트', () => { assert.strictEqual(run('0', OLD_REF).bytes, off.bytes); for (const fl of [undefined, 'banana']) assert.strictEqual(run(fl).bytes, on.bytes); assert.notStrictEqual(on.bytes, off.bytes); });
check('ⓓ 옛 코드 + 켬 env = 빨강', () => assert.throws(() => mustered(run('1', OLD_REF)), (e) => e instanceof assert.AssertionError && /muster/.test(e.message)));
check('미끼 · 바꾼 자리: 켬 줄 지운 제품 사본 = 빨강', () => assert.throws(() => mustered(run('1', '', 'noray')), (e) => e instanceof assert.AssertionError && /muster/.test(e.message)));
check('미끼 · 바꾼 자리: 켬 기본을 끔 기본(`=== \'1\'`)으로 되돌린 제품 사본 = 빨강', () => assert.throws(() => assert.strictEqual(run(undefined, '', 'default').bytes, on.bytes, 'ON default bytes'), (e) => e instanceof assert.AssertionError && /ON default bytes/.test(e.message)));
function run25(cs, flag, ref = '', bait = '') {
  const env = { ...process.env, T1825_CASE: cs, T1805_SOURCE_REF: ref, T1825_BAIT: bait, T1805_BAIT: '', T1517_WAR_SNAP: '0', T1805_MUSTER_REACH: flag };
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1825-muster-child.cjs')], { env, encoding: 'utf8', timeout: 120000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
const T1805_REF = 'bb866b2e5';   // T1805 켬 = 곧은 줄 앞 점(T1825 앞)
function spread(r) { const s = r.stat; assert(s.blocked >= 40, 'W49 꼴 막힌 슬롯 ≥ 40');
  assert.strictEqual(s.distinct, s.units, 'spread: 표적 다 다름'); assert.deepStrictEqual([s.movedPairs.sep, s.movedPairs.gap, s.movedVsRest.sep, s.movedVsRest.gap], [0, 0, 0, 0], 'spread: 슬롯 간격 안 쌍 0');
  assert.strictEqual(s.unconn, 0, 'spread: 원점 덩이와 이어짐'); assert.strictEqual(s.miss, 0, 'spread: 못 얻은 몸 0'); assert(r.answer.ready >= 0 && r.answer.ready < 3000, 'spread: 3,000틱 안에 모임'); }
const w49 = run25('w49', '1');
check('㉡ W49 꼴 켬 = 표적 다 다름 · 간격 안 쌍 0 · 이어짐 · 못 얻음 0 · 모임', () => spread(w49));
check("㉡' T1805 켬(곧은 줄 앞 점) = ㉡ 빨강", () => assert.throws(() => spread(run25('w49', '1', T1805_REF)), (e) => e instanceof assert.AssertionError && /spread/.test(e.message)));
check('㉢ 막힘 0 대형 = 켬 · 끔 · T1805 켬 같은 바이트 · W49 꼴 끔 = T1805 끔 바이트', () => { const o = run25('open', '1'); assert.strictEqual(o.stat.blocked, 0);
  assert.strictEqual(run25('open', '0').bytes, o.bytes); assert.strictEqual(run25('open', '1', T1805_REF).bytes, o.bytes); assert.strictEqual(run25('w49', '0').bytes, run25('w49', '0', T1805_REF).bytes); });
check('㉣ 미끼 · 바꾼 자리: 겹침 검사(near)를 뺀 제품 사본 = ㉡ 빨강', () => assert.throws(() => spread(run25('w49', '1', '', 'nogap')), (e) => e instanceof assert.AssertionError && /spread/.test(e.message)));
check('㉤ [T1830] 원점 칸이 건물 안인 대형 = 표적 다 다름 · 간격 안 쌍 0 · 이어짐 · 못 얻음 0 · 모임', () => spread(run25('w49o', '1')));
check('㉥ 미끼 · 바꾼 자리: 덩이 씨 옮김(원점 → 가장 가까운 열린 칸)을 뺀 제품 사본 = ㉤ 빨강', () => assert.throws(() => spread(run25('w49o', '1', '', 'noseed')), (e) => e instanceof assert.AssertionError && /spread/.test(e.message)));
console.log('T1805 muster-reach 12/12 PASS');
