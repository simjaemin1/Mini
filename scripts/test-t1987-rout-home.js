#!/usr/bin/env node
// @regress unit
// @bait 1
'use strict';
// T1987 — [T1992] 켬 기본(미설정 = 켬 · `=0` 되돌림) · 안 끝나는 교전(W7 임업2→광산5 · 날 384 ~): 대치 뒤 다시 붙은 돌격의 "모였나" 문(`_warGroupReady`)이 궤주 몸의 슬롯을 기다려
//   그 줄이 틱마다 대치 시계를 되감고(`f.gapT = f.t`) · 대형에 남은 몸은 싸우는 몸이라 궤주 정산도 안 열린다.
//   손잡이 `T1987_ROUT_HOME`(끔 기본) = 궤주 몸을 "모임"에서 뺀다(죽은 몸처럼). 판 = `t1987-rout-child.cjs`(두 마을 · 공격 마을 중심이 벽 우리 안 · 궤주 몸 8 이 우리 벽에 붙음).
//   ⓐ 끔(미설정 · 0 · banana) = 맞물림 재현(10분 안 끝 0 · 대치 시계 0 · 궤주 8 그대로 · 대형 못 모임) ⓑ 켬 = 모임 → 끝남(궤주 정산) → 귀환이 끝나 궤주 8 이 다 집(전쟁 몸 풀림)
//   ⓑ' 켬 · 첫 교전(대치 전) 판도 끝남 ⓒ 끔 = 옛 코드(T1987 앞 5423aab29) 바이트 ⓓ 궤주 없는 판 = 켬 · 끔 · 옛 코드 같은 바이트(사상 · 승패 무변)
//   미끼(바꾼 자리): 켬 줄(모임에서 궤주 몸 빼기)을 지운 제품 사본 → ⓑ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
if (process.env.T2149_DECL_READS_ALL == null) process.env.T2149_DECL_READS_ALL = '0';   // [T2288] 판정 126 켬 기본 — 치는 쪽이 실제 방어 소집을 읽으면 이 장면(두 마을 · 벽 우리)의 결판이 바뀌어 ⓐ 맞물림이 안 선다 · 이 하네스는 종전 읽기 장면을 잰다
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
const off = run('0'), on = run(undefined);   // ★[T1992] 켬 기본 — 미설정 = 켬 · `=0` = 끔
check('ⓐ 끔(`=0`) = 맞물림(10분 끝 0 · 대치 시계 되감김 · 못 모임 · 궤주 8) · [T1992 켬 기본] 미설정 = `1` = banana = 켬 바이트', () => { deadlock(off); for (const f of ['1', 'banana']) assert.strictEqual(run(f).bytes, on.bytes); });
check('ⓑ 켬 = 모임 → 교전 끝 → 귀환 끝 · 궤주 8/8 집', () => ends(on));
check("ⓑ' 켬 · 첫 교전(대치 전) 판도 끝남", () => ends(run('1', { re: false })));
check('ⓒ 끔(`=0`) = 옛 코드(T1987 앞 · 미설정) 바이트', () => assert.strictEqual(run(undefined, { ref: OLD_REF }).bytes, off.bytes));
check('ⓓ 궤주 없는 판 = 켬 · 끔 · 옛 코드 같은 바이트(사상 · 승패 무변)', () => {
  const n0 = run('0', { cs: 'none' }); assert(n0.answer.end, 'no-rout fixture ends');
  assert.strictEqual(run(undefined, { cs: 'none' }).bytes, n0.bytes); assert.strictEqual(run(undefined, { cs: 'none', ref: OLD_REF }).bytes, n0.bytes); });
check('미끼 · 바꾼 자리: 켬 줄(모임에서 궤주 몸 빼기)을 지운 제품 사본 = ⓑ 빨강', () => assert.throws(() => ends(run('1', { bait: 'nogate' })), (e) => e instanceof assert.AssertionError && /ends: /.test(e.message)));
console.log('T1987 rout-home 6/6 PASS');
