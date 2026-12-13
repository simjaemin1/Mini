#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
// === scripts/test-t2228-enc-typed.js — T2228 원자 저장 `_t1340Enc` 의 타입 배열 옮기기가 `Array.from` 과 같은 배열 · 같은 JSON 글자 ===
//   날 마감 원자 저장 틱(T2228 실제 시계 판 1,462 ms)의 가장 큰 제 몫이 `_t1340Enc` 였고, 그 대부분이 닿음 집합 `seen`(Uint8Array 16,641 칸 × 785)을
//   `Array.from` 으로 옮기는 데 들었다. 고침 = 미리 잡은 배열에 줄로 옮김(`_t2228Arr` · server/villages.js) — 저장 글자 바이트 같음 · 손잡이 없음.
//   ㉠ 타입 배열 열 가지(정수 · 실수 · NaN · ±Infinity · −0 · BigInt · Buffer · 오프셋 걸린 보기 · 길이 0)에서 `_t2228Arr(x)` 와 `Array.from(x)` 이
//      같은 배열(assert.deepStrictEqual)이고 `JSON.stringify` 글자가 같다(BigInt 는 둘 다 같은 오류로 던짐).
//   ㉡ DataView 는 종전처럼 `Array.from` 길(이터러블이 아님 — 같은 TypeError).
//   ㉢ 글자 — `_t1340Enc` 의 타입 배열 줄이 `_t2228Arr` 를 부르고 `Array.from(x)` 줄은 남지 않음(옮기기 자리 한 곳).
//   ㉣ 실제 크기(Uint8Array 16,641 × 200)에서 같은 글자 · 새 길이 종전보다 느리지 않음(합 시간 ≤ 종전 × 1.2 — 느슨한 하한 · 흔들림 막이).
//   미끼 하나(제품 한 곳 · 바꾼 자리 villages.js `_t2228Arr` 한 줄):
//     trunc  줄로 옮길 때 `| 0` 을 붙임(실수 칸이 잘림) → ㉠ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const LINE = '  for (let i = 0; i < n; i++) v[i] = x[i];';
const BAITS = { trunc: { from: LINE, to: '  for (let i = 0; i < n; i++) v[i] = x[i] | 0;' } };

function load(bait) {
  let src = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  if (bait) { const B = BAITS[bait]; assert.strictEqual(src.split(B.from).length - 1, 1, '미끼 자리 하나'); src = src.replace(B.from, B.to); }
  const m = src.match(/\nfunction _t2228Arr\(x\) \{\n[\s\S]*?\n\}\n/);
  if (!m) throw new Error('_t2228Arr 없음');
  return { fn: new Function(m[0] + '\nreturn _t2228Arr;')(), src };
}
function cases() {
  const f64 = new Float64Array([1.5, -0, NaN, Infinity, -Infinity, 1e300, 2 ** -1074, 0.1 + 0.2]);
  const buf = new ArrayBuffer(64); new Uint8Array(buf).forEach((_, i, a) => { a[i] = (i * 37) & 255; });
  return [
    ['Uint8Array', Uint8Array.from([0, 1, 2, 255, 1, 0])], ['Int8Array', Int8Array.from([-128, 0, 127])], ['Uint8ClampedArray', Uint8ClampedArray.from([0, 300, -5])],
    ['Int16Array', Int16Array.from([-32768, 7, 32767])], ['Uint16Array', Uint16Array.from([0, 65535])], ['Int32Array', Int32Array.from([-(2 ** 31), 5, 2 ** 31 - 1])],
    ['Uint32Array', Uint32Array.from([0, 2 ** 32 - 1])], ['Float32Array', Float32Array.from([0.1, -0, NaN, 3.4e38])], ['Float64Array', f64],
    ['Buffer', Buffer.from([9, 8, 7])], ['offset view', new Int16Array(buf, 8, 12)], ['empty', new Uint8Array(0)],
    ['BigInt64Array', BigInt64Array.from([1n, -2n])],
  ];
}
function same(fn, x) {
  let a, b, ea = null, eb = null;
  try { a = JSON.stringify(Array.from(x)); } catch (e) { ea = e.constructor.name + ':' + e.message; }
  try { b = JSON.stringify(fn(x)); } catch (e) { eb = e.constructor.name + ':' + e.message; }
  if (ea || eb) return ea === eb && Array.from(x).length === fn(x).length;
  assert.deepStrictEqual(fn(x), Array.from(x));
  return a === b;
}

let pass = 0, fail = 0;
function check(name, f) { try { f(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
console.log('\n=== T2228 원자 저장 타입 배열 옮기기 — Array.from 과 같은 글자 ===');
const { fn, src } = load(null);
check('㉠ 타입 배열 열세 꼴 — 같은 배열 · 같은 JSON 글자(BigInt 는 같은 던짐)', () => { const bad = cases().filter(([, x]) => { try { return !same(fn, x); } catch (e) { return true; } }).map(([k]) => k); assert.deepStrictEqual(bad, []); });
check('㉡ DataView — 종전 `Array.from` 길(같은 TypeError)', () => {
  const dv = new DataView(new ArrayBuffer(8)); let ea = null, eb = null;
  try { Array.from(dv); } catch (e) { ea = e.constructor.name; } try { fn(dv); } catch (e) { eb = e.constructor.name; }
  const ra = ea ? null : JSON.stringify(Array.from(dv)), rb = eb ? null : JSON.stringify(fn(dv));
  assert(ea === eb && ra === rb, JSON.stringify({ ea, eb, ra, rb }));
});
check('㉢ 글자 — `_t1340Enc` 타입 배열 줄이 `_t2228Arr` 를 부름 · `v: Array.from(x)` 0', () => {
  assert.strictEqual(src.split("if (ArrayBuffer.isView(x)) return { $A: x.constructor.name, v: _t2228Arr(x) };").length - 1, 1);
  assert.strictEqual(src.split('v: Array.from(x) }').length - 1, 0);
});
check('㉣ 실제 크기 Uint8Array 16,641 × 200 — 같은 글자 · 합 시간 ≤ 종전 × 1.2', () => {
  const A = []; let r = 12345; for (let k = 0; k < 200; k++) { const a = new Uint8Array(16641); for (let i = 0; i < a.length; i++) { r = (r * 1103515245 + 12345) >>> 0; a[i] = r % 3; } A.push(a); }
  for (const a of A.slice(0, 5)) assert.strictEqual(JSON.stringify(fn(a)), JSON.stringify(Array.from(a)));
  const t = (g) => { const t0 = process.hrtime.bigint(); for (let rep = 0; rep < 3; rep++) for (const a of A) g(a); return Number(process.hrtime.bigint() - t0) / 1e6; };
  t(fn); t(Array.from.bind(Array)); const tn = t(fn), to = t((a) => Array.from(a));
  console.log(`    (재기) 새 ${tn.toFixed(0)} ms · 종전 ${to.toFixed(0)} ms`);
  assert(tn <= to * 1.2, `새 ${tn.toFixed(0)} · 종전 ${to.toFixed(0)}`);
});
console.log('\n미끼');
{ const b = load('trunc'); let red = false, why = '';
  try { const bad = cases().filter(([, x]) => { try { return !same(b.fn, x); } catch (e) { return true; } }).map(([k]) => k); why = bad.join(','); red = bad.length > 0; } catch (e) { red = true; why = e.message; }
  check(`미끼 trunc(줄로 옮길 때 \`| 0\` · 바꾼 자리 villages.js _t2228Arr 한 곳) ⇒ ㉠ 빨강 — ${why}`, () => assert(red)); }
console.log(`\n=== T2228: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
