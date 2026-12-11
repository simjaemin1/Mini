#!/usr/bin/env node
// @regress unit
// @bait 1
'use strict';
// T2003 — 달아나는 몸이 벽에 붙어 떠는 것: 손잡이 `T2003_FLEE_WALK`(끔 기본 · `T1987` 와 따로).
//   판(T1987 작은 판 `T1987_FIX=wall`): 집 = fixture 마을 건물(8×8) 안 · 건물 동쪽 벽(x 106 · y 97 ~ 103)이 궤주 몸과 집 사이.
//   ⓐ 미설정 = `0` = banana = 끔 바이트(벽 판 · T1987 판 둘 다) ⓑ 끔 = 옛 코드(T2003 앞 442eb1fff) 바이트(벽 판 · T1987 판 · 궤주 없는 판)
//   ⓒ 끔 = 궤주 몸이 벽에 붙어 떪(≥ 1) · `path` · `1` = 붙음 0 · 다 건물 둘레(집 중심 6 m 안)에 닿음
//   ⓓ `path` · `1` 승패 · 사상(산 · 죽음 칸) = 끔과 같음 · 궤주 뒤 죽음 ≤ 끔 ⓔ 궤주 없는 판 = 켬 · 끔 같은 바이트
//   미끼(바꾼 자리): 켬 갈래(`if (T2003_FLEE_WALK && h)`)를 지운 제품 사본 → ⓒ 빨강.
if (process.env.T1462_MORALE == null) process.env.T1462_MORALE = '0';   // [T2027] 도적·전투 묶음 켬 기본 — 사기(T1462) 켬이면 벽 판 궤주 몸이 집 고리에 못 닿는다 · 이 하네스는 사기 끈 세계를 잰다
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, o = {}) {
  const env = { ...process.env, T1517_WAR_SNAP: '0', T1987_RE: '1', T1987_CASE: o.cs || 'rout', T1987_FIX: o.fix === undefined ? 'wall' : o.fix, T1987_SOURCE_REF: o.ref || '', T1987_BAIT: o.bait || '' };
  delete env.T1987_ROUT_HOME;
  if (flag === undefined) delete env.T2003_FLEE_WALK; else env.T2003_FLEE_WALK = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1987-rout-child.cjs')], { env, encoding: 'utf8', timeout: 120000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr);
  const line = r.stdout.split('\n').find((l) => l.startsWith('T1987JSON ')); assert(line, 'child output'); return JSON.parse(line.slice(10));
}
const OLD_REF = '442eb1fff';   // 이 가지의 T2003 앞(main 37b3f67c0 합친 자리)
const off = run(undefined), P = run('path'), W = run('1');
function homeward(r) { const F = r.answer.fleeAt; assert.strictEqual(F.stuck, 0, 'flee: no router stuck on the wall'); assert(F.minD.every((d) => d <= 6), 'flee: every router reached the building ring'); }
check('ⓐ 미설정 = `0` = banana = 끔 바이트(벽 판 · T1987 판)', () => {
  for (const f of ['0', 'banana']) assert.strictEqual(run(f).bytes, off.bytes);
  const o2 = run(undefined, { fix: '' }); for (const f of ['0', 'banana']) assert.strictEqual(run(f, { fix: '' }).bytes, o2.bytes); });
check('ⓑ 끔 = 옛 코드(T2003 앞) 바이트(벽 판 · T1987 판 · 궤주 없는 판)', () => {
  assert.strictEqual(run(undefined, { ref: OLD_REF }).bytes, off.bytes);
  assert.strictEqual(run(undefined, { fix: '', ref: OLD_REF }).bytes, run(undefined, { fix: '' }).bytes);
  assert.strictEqual(run(undefined, { cs: 'none', ref: OLD_REF }).bytes, run(undefined, { cs: 'none' }).bytes); });
check('ⓒ 끔 = 궤주 몸이 벽에 붙어 떪 · path · 1 = 붙음 0 · 다 건물 둘레에 닿음', () => {
  assert(off.answer.fleeAt.stuck >= 1, 'off: some router stuck'); assert(off.answer.fleeAt.minD.some((d) => d > 6));
  homeward(P); homeward(W); });
check('ⓓ path · 1 승패 · 사상 = 끔과 같음 · 궤주 뒤 죽음 ≤ 끔', () => {
  const live = (x) => x.map((u) => u[0]);
  for (const r of [P, W]) { const a = r.answer, o = off.answer;
    assert.deepStrictEqual([a.end.why, a.end.winner], [o.end.why, o.end.winner]); assert.deepStrictEqual(live(a.A), live(o.A)); assert.deepStrictEqual(live(a.B), live(o.B));
    assert(a.fleeAt.dead <= o.fleeAt.dead); } });
check('ⓔ 궤주 없는 판 = path · 1 · 끔 같은 바이트', () => { const n0 = run(undefined, { cs: 'none' }); assert(n0.answer.end); for (const f of ['path', '1']) assert.strictEqual(run(f, { cs: 'none' }).bytes, n0.bytes); });
check('미끼 · 바꾼 자리: 켬 갈래를 지운 제품 사본 = ⓒ 빨강', () => assert.throws(() => homeward(run('1', { bait: 'noflee' })), (e) => e instanceof assert.AssertionError && /flee: /.test(e.message)));
console.log('T2003 flee-walk 6/6 PASS');
