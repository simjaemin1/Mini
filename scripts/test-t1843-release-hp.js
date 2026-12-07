#!/usr/bin/env node
// @regress unit
// @bait 2
'use strict';
// T1843 — 출정이 풀릴 때 HP 가득(`_warReleasePid` 의 'release' 문) 걷기 · 손잡이 `T1843_RELEASE_HP`(끔 기본 · '1' 만 켬).
//   ⓐ 끔 = 미설정 = 'banana' = 옛 코드(HEAD 의 villages.js) 바이트 같음 · 풀린 몸 HP 100
//   ⓑ 켬 · HP 30 으로 풀림 → 다친 채 마을 몸 → 요양(일 0)에 들고 날마다 `NPC_HP_DAY.rest` × `npcRegenMul` 로 차서(손 셈과 같음) 가득에 요양을 나와 일로 돌아옴
//   ⓒ 켬 · HP 80 으로 풀림 → 요양 안 듦(60 % 위) · 일하며 `NPC_HP_DAY.work` × `npcRegenMul` 로 차서 가득
//   미끼 둘: 끔 기본을 켬으로 바꾼 사본 → ⓐ 빨강 · 켬 줄을 지운 사본(늘 가득) → ⓑ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, hp, ref = '', bait = '') {
  const env = { ...process.env, T1843_HP: String(hp), T1843_SOURCE_REF: ref, T1843_BAIT: bait, T1517_WAR_SNAP: '0' };
  if (flag === undefined) delete env.T1843_RELEASE_HP; else env.T1843_RELEASE_HP = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1843-release-child.cjs')], { env, encoding: 'utf8', timeout: 60000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr); return JSON.parse(r.stdout);
}
// 손 셈: 그날 요양이면 rest(18) × 약초 배수(요양자 한 명 0.5 몫 · 있으면 1 + 0.6 × 채운 몫) · 아니면 work(6) — × 그날 `npcRegenMul` · 가득에서 멈춤
function hand(a) { for (const x of a.days) { const hm = x.restN > 0 ? 1 + 0.6 * Math.min(x.restN * 0.5, x.herb) / (x.restN * 0.5) : 1; const want = Math.min(100, x.hp + (x.rest ? a.rest * hm : a.work) * x.mul); assert(Math.abs(x.after - want) < 1e-6, `hand: 날 ${x.d} ${x.after} ≠ ${want}`); } }
function healed(a, hp0, restWant) {
  assert.strictEqual(a.hp0, hp0, 'hurt: 다친 채 풀림'); assert(a.inNpcs, 'hurt: 마을 몸 명부');
  hand(a); const last = a.days[a.days.length - 1]; assert.strictEqual(last.after, 100, 'hurt: 가득까지'); assert.strictEqual(last.rest, 0, 'hurt: 요양을 나와 일');
  assert.strictEqual(a.days.some((x) => x.rest), restWant, 'hurt: 요양 ' + restWant);
}
const off = run('0', 30);
check('ⓐ 끔 = 풀린 몸 HP 가득(종전)', () => assert.strictEqual(off.answer.hp0, 100));
check('ⓐ 끔 = 미설정 = banana = 옛 코드(HEAD) 바이트', () => { for (const fl of [undefined, 'banana']) assert.strictEqual(run(fl, 30).bytes, off.bytes); assert.strictEqual(run('0', 30, 'HEAD').bytes, off.bytes); });
const on30 = run('1', 30), on80 = run('1', 80);
check('ⓑ 켬 · HP 30 → 요양 · 손 셈대로 차서 가득 · 일로 돌아옴', () => healed(on30.answer, 30, true));
check('ⓒ 켬 · HP 80 → 요양 없이 일하며 손 셈대로 차서 가득', () => healed(on80.answer, 80, false));
console.log('  날(요양 · hp) 30: ' + on30.answer.days.map((x) => `${x.d}:${x.rest ? '요양' : '일'}·${Math.round(x.hp)}→${Math.round(x.after)}`).join(' ') + ' · 80: ' + on80.answer.days.map((x) => `${x.d}:${x.rest ? '요양' : '일'}·${Math.round(x.hp)}→${Math.round(x.after)}`).join(' ') + ' · 배수 ' + on30.answer.days[0].mul.toFixed(3) + ' · 약초 ' + on30.answer.days[0].herb);
check('미끼 · 바꾼 자리: 끔 기본을 켬으로 바꾼 제품 사본 = ⓐ 빨강', () => assert.throws(() => assert.strictEqual(run(undefined, 30, '', 'default').answer.hp0, 100, 'OFF'), (e) => e instanceof assert.AssertionError && /OFF/.test(e.message)));
check('미끼 · 바꾼 자리: 켬 줄을 지운 제품 사본 = ⓑ 빨강', () => assert.throws(() => healed(run('1', 30, '', 'noknob').answer, 30, true), (e) => e instanceof assert.AssertionError && /hurt/.test(e.message)));
console.log('T1843 release-hp: 통과');
