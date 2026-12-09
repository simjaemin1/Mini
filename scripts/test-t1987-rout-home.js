#!/usr/bin/env node
// @regress unit
// @bait 2
'use strict';
// T1987 — 안 끝나는 교전(W7 임업2→광산5 · 날 384 ~): 대치 뒤 다시 붙은 돌격의 "모였나" 문(`_warGroupReady`)이 궤주 몸의 슬롯을 기다려
//   그 줄이 틱마다 대치 시계를 되감고(`f.gapT = f.t`) · 대형에 남은 몸은 싸우는 몸이라 궤주 정산도 안 열린다.
//   손잡이 `T1987_ROUT_HOME`(끔 기본) = 궤주 몸을 "모임"에서 뺀다(죽은 몸처럼). 판 = `t1987-rout-child.cjs`(두 마을 · 공격 마을 중심이 벽 우리 안 · 궤주 몸 8 이 우리 벽에 붙음).
//   ⓐ 끔(미설정 · 0 · banana) = 맞물림 재현(10분 안 끝 0 · 대치 시계 0 · 궤주 8 그대로 · 대형 못 모임) ⓑ 켬 = 모임 → 끝남(궤주 정산) → 귀환이 끝나 궤주 8 이 다 집(전쟁 몸 풀림)
//   ⓑ' 켬 · 첫 교전(대치 전) 판도 끝남 ⓒ 끔 = 옛 코드(T1987 앞 5423aab29) 바이트 ⓓ 궤주 없는 판 = 켬 · 끔 · 옛 코드 같은 바이트(사상 · 승패 무변)
//   미끼(바꾼 자리): 켬 줄(모임에서 궤주 몸 빼기)을 지운 제품 사본 → ⓑ 빨강.
// T1992 — 같은 손잡이 안 달아나는 걸음: 집 점이 막힌 칸(건물 안)이면 `_warStandNear` 설 칸 · 곧은 줄이 막혔으면 `_warPathNext` 걸음 길(새 수 0).
//   판: 집 = fixture 마을 건물(8×8) 안 · 건물 동쪽 벽(x 106 · y 97 ~ 103) 이 궤주 몸과 집 사이.
//   ⓔ 끔 = 궤주 8 이 벽에 붙어 떪(미끼 구실) · 켬 = 붙음 0 · 다 건물 둘레(집 중심 6 m 안)에 닿음
//   ⓕ 켬 궤주 판의 승패 · 사상(산 · 죽음 칸) = T1987 한 줄 코드(bdd556acc) 켬과 같음(끝 틱 · 남은 hp 는 조금 다를 수 있음 — 보고에 적음)
//   미끼(바꾼 자리): 달아나는 걸음 켬 갈래를 지운 제품 사본 → ⓔ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, o = {}) {
  const env = { ...process.env, T1517_WAR_SNAP: '0', T1987_RE: o.re === false ? '0' : '1', T1987_CASE: o.cs || 'rout', T1987_SOURCE_REF: o.ref || '', T1987_BAIT: o.bait || '' };
  if (flag === undefined) delete env.T1987_ROUT_HOME; else env.T1987_ROUT_HOME = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1987-rout-child.cjs')], { env, encoding: 'utf8', timeout: 120000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr);
  const line = r.stdout.split('\n').find((l) => l.startsWith('T1987JSON ')); assert(line, 'child output'); return JSON.parse(line.slice(10));
}
const OLD_REF = '5423aab29';   // 이 가지의 T1987 앞(main dfb818ad9 합친 자리)
function deadlock(r) { const a = r.answer;
  assert.strictEqual(a.end, null, 'deadlock: no end in 10 min'); assert.strictEqual(a.formedAt, -1, 'deadlock: never formed');
  assert(a.maxStill < a.standoffSec, 'deadlock: standoff clock rewound'); assert.deepStrictEqual([a.stat.standoff, a.stat.rout], [0, 0]);
  assert.strictEqual(a.routers.filter((u) => u[0]).length, 8, 'deadlock: routers still routing'); }
function ends(r) { const a = r.answer;
  assert(a.formedAt >= 0, 'ends: formed'); assert(a.end && (a.end.why === 'rout' || a.end.why === 'standoff' || a.end.why === 'withdraw'), 'ends: battle ended');
  assert(a.bodyGone > 0, 'ends: return finished'); assert.strictEqual(a.homeN, 8, 'ends: all 8 routed bodies home'); }
const off = run(undefined), on = run('1');
check('ⓐ 끔(미설정 · 0 · banana) = 맞물림(10분 끝 0 · 대치 시계 되감김 · 못 모임 · 궤주 8)', () => { deadlock(off); for (const f of ['0', 'banana']) assert.strictEqual(run(f).bytes, off.bytes); });
check('ⓑ 켬 = 모임 → 교전 끝 → 귀환 끝 · 궤주 8/8 집', () => ends(on));
check("ⓑ' 켬 · 첫 교전(대치 전) 판도 끝남", () => ends(run('1', { re: false })));
check('ⓒ 끔 = 옛 코드(T1987 앞) 바이트', () => assert.strictEqual(run(undefined, { ref: OLD_REF }).bytes, off.bytes));
check('ⓓ 궤주 없는 판 = 켬 · 끔 · 옛 코드 같은 바이트(사상 · 승패 무변)', () => {
  const n0 = run(undefined, { cs: 'none' }); assert(n0.answer.end, 'no-rout fixture ends');
  assert.strictEqual(run('1', { cs: 'none' }).bytes, n0.bytes); assert.strictEqual(run(undefined, { cs: 'none', ref: OLD_REF }).bytes, n0.bytes); });
check('미끼 · 바꾼 자리: 켬 줄(모임에서 궤주 몸 빼기)을 지운 제품 사본 = ⓑ 빨강', () => assert.throws(() => ends(run('1', { bait: 'nogate' })), (e) => e instanceof assert.AssertionError && /ends: /.test(e.message)));
function homeward(r) { const F = r.answer.fleeAt; assert.strictEqual(F.stuck, 0, 'flee: no router stuck on the wall'); assert(F.minD.every((d) => d <= 6), 'flee: every router reached the building ring'); }
check('ⓔ [T1992] 끔 = 궤주 8 이 벽에 붙어 떪 · 켬 = 붙음 0 · 다 건물 둘레에 닿음', () => { assert.strictEqual(off.answer.fleeAt.stuck, 8); assert(off.answer.fleeAt.minD.every((d) => d > 6)); homeward(on); });
check('ⓕ [T1992] 켬 궤주 판 승패 · 사상 = T1987 한 줄 코드(bdd556acc) 켬과 같음', () => {
  const old = run('1', { ref: 'bdd556acc' }).answer, a = on.answer, live = (x) => x.map((u) => u[0]);
  assert.deepStrictEqual([a.end.why, a.end.winner], [old.end.why, old.end.winner]); assert.deepStrictEqual(live(a.A), live(old.A)); assert.deepStrictEqual(live(a.B), live(old.B)); });
check('미끼 · 바꾼 자리: 달아나는 걸음 켬 갈래를 지운 제품 사본 = ⓔ 빨강', () => assert.throws(() => homeward(run('1', { bait: 'noflee' })), (e) => e instanceof assert.AssertionError && /flee: /.test(e.message)));
console.log('T1987 rout-home 9/9 PASS');
