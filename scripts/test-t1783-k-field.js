#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1783-k-field.js — 묶음 ⓚ₂: 출생 K 식량 칸의 밭 몫 채움(`T1783_K_FIELD_FULL`) [T1783 2026-12-07 · S5] ==
//
// ★사건(T1777 · T1780 · T1782): marg 식량 칸의 밭 몫이 실제의 0.47 — 숙련 · 도구 · 부산물을 안 곱했다. 계측 값 `T1753_K_NOW=margx` 가 채운 줄을
//   끔 기본 손잡이로 굳힘(식 그대로 · 새 수 0 · 셈은 순수 함수 `t1783FieldMul` 하나 · margx 도 같은 함수를 부른다). marg 가 켜져 있을 때만 탄다.
//
// ★재는 것(아이 프로세스 · 손잡이는 실을 때 읽힌다 · 날값은 `T1748_K_LAG=1` 관측의 `t1748Last()`):
//   ⓐ 끔(미설정 · '0') = 종전: 손잡이 거짓 · 같은 날 식량 칸 · 30날 뒤 사람 같음(marg 켬 위에서도 미설정 = '0')
//   ⓑ 채움 곱 손 셈 세 꼴: 농부 0 → 숙련 1 × 도구 × (1 + 부산물) · 기술 0 · 도구 없음(배수 1) → 옛 칸 × (1 + 부산물) · 기술 4 · 10 둘 + 도구 1.4 → 1.35 × 1.4 × 1.25
//      (+ 도구 안 쓰는 일은 도구 배수를 안 곱함) + 켬(marg 위) = 계측 값 `T1753_K_NOW=margx` 와 같은 날 식량 칸 · MOD 까지 = margx + MOD 30날 뒤 사람 같음
//   ⓒ marg 끔이면 무동작: 손잡이만 켬 = 끔과 같은 날 식량 칸 · 같은 사람
//   ⓓ 손잡이 부르는 자리 수(주석 밖): 정의 줄 2(이름 + env) + 쓰임 1 + 내보냄 1
//   미끼 둘(바꾼 자리 1곳 세기 · 빨강 줄 단언): ① 채움 곱을 안 곱함 → ⓑ 빨강 ② marg 문을 뺌 → ⓒ 빨강
//
// 실행: node scripts/test-t1783-k-field.js  ·  미끼: --bait
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

if (process.env.T1783_CHILD) {
  const MUT = process.env.T1783_MUT ? JSON.parse(process.env.T1783_MUT) : null;
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim.js')) && MUT) {
      const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); }
      content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n;
    }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const E = require(SIM);
  console.log = log;
  const out = { mut: globalThis.__mutN || 0, on: !!E.T1783_K_FIELD_FULL };
  if (typeof E.t1783FieldMul === 'function') {
    const F = E.t1783FieldMul, fa = (s) => ({ currentJob: 'farmer', skills: { farming: s } });
    out.fm = [F([], 'farmer', 'farming', 1.3, true, 0.2).mul, F([fa(0)], 'farmer', 'farming', 1, true, 0.2).mul, F([fa(4), fa(10), { currentJob: 'fisher', skills: { farming: 10 } }], 'farmer', 'farming', 1.4, true, 0.25).mul, F([fa(10)], 'farmer', 'farming', 1.4, false, 0).mul];
  }
  const v = E.createVillage({ name: '시험', initialPop: 20, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
  const l = console.log; console.log = () => {};
  try {
    E.tickVillage(v, 100);
    const L = E.t1748Last ? E.t1748Last() : null; out.prodRaw = L && L.prodRaw;
    for (let d = 101; d < 130; d++) E.tickVillage(v, d);
  } finally { console.log = l; }
  out.pop = v.npcs.length;
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

function child(env, mut, raw) {
  const e = Object.assign({}, process.env, { T1783_CHILD: '1', T1748_K_LAG: '1' });
  for (const k of ['T1783_K_FIELD_FULL', 'T1769_K_FOOD_MARG', 'T1769_BIRTH_IN_K', 'T1753_K_NOW', 'T1760_MOD_IN_K', 'T1149_WINTER', 'T1783_MUT']) delete e[k];
  if (!raw) {
    for (const k of ['T1769_K_FOOD_MARG', 'T1769_BIRTH_IN_K', 'T1783_K_FIELD_FULL']) e[k] = '0';   // ★[T2034] 머리 env — ⓚ₂ 켬 기본 뒤에도 이 하네스의 "미설정" 은 끈 세계(셋 '0') · 진짜 미설정은 raw
  }
  Object.assign(e, env);
  if (mut) e.T1783_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-400) }; }
}
const good = (x) => !!x && !x.err && x.mutErr == null && Number.isFinite(x.prodRaw);
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
const M = { T1769_K_FOOD_MARG: '1' };
function runAll(mut) {
  return {
    un: child({}, mut, true), on3: child({ T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1', T1783_K_FIELD_FULL: '1' }, mut),
    off: child({}, mut), off0: child({ T1783_K_FIELD_FULL: '0' }, mut), mOff: child(M, mut), mOff0: child(Object.assign({ T1783_K_FIELD_FULL: '0' }, M), mut),
    on: child(Object.assign({ T1783_K_FIELD_FULL: '1' }, M), mut), onM: child({ T1753_K_NOW: 'margx' }, mut),
    k2: child({ T1783_K_FIELD_FULL: '1', T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1' }, mut), k2M: child({ T1753_K_NOW: 'margx', T1760_MOD_IN_K: '1' }, mut),
    solo: child({ T1783_K_FIELD_FULL: '1' }, mut),
  };
}
function check(S) {
  const R = {}, all = Object.values(S).every(good);
  R.a = all && !S.off.on && !S.off0.on && S.off.prodRaw === S.off0.prodRaw && S.off.pop === S.off0.pop && S.mOff.prodRaw === S.mOff0.prodRaw && S.mOff.pop === S.mOff0.pop
    && S.un.on && S.un.prodRaw === S.on3.prodRaw && S.un.pop === S.on3.pop;   // ★[T2034] 진짜 미설정 = 셋 켬
  // 손 셈: 농부 0 → 1 × 1.3 × 1.2 = 1.56 · 기술 0 · 도구 1 → 1 × 1 × 1.2 = 1.2(옛 칸 × (1 + 부산물)) · (1.2 + 1.5) ÷ 2 × 1.4 × 1.25 = 2.3625(어부는 안 셈) · 도구 안 씀 → 1.5 × 1 × 1 = 1.5
  const fm = S.on.fm;
  R.b = all && !!fm && near(fm[0], 1.56) && near(fm[1], 1.2) && near(fm[2], 2.3625) && near(fm[3], 1.5)
    && S.on.on && S.on.prodRaw === S.onM.prodRaw && S.on.prodRaw !== S.mOff.prodRaw && S.k2.prodRaw === S.k2M.prodRaw && S.k2.pop === S.k2M.pop;
  R.c = all && S.solo.on && S.solo.prodRaw === S.off.prodRaw && S.solo.pop === S.off.pop;
  return R;
}
function sites() {
  const src = fs.readFileSync(SIM, 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, ''));
  return src.reduce((n, l) => n + (l.match(/\bT1783_K_FIELD_FULL\b/g) || []).length, 0);
}
const BAIT = [
  ['if (_MX || _t1783) _farmC *= _t1777Mul;', 'if (_MX) _farmC *= _t1777Mul;'],   // ★[T1846] margx-n0 걷음 — 줄 글자만 따라감(미끼 뜻 그대로)
  ['const _t1783 = T1783_K_FIELD_FULL && T1769_K_FOOD_MARG;', 'const _t1783 = T1783_K_FIELD_FULL;'],
];
if (process.argv.includes('--bait')) {
  console.log('[T1783 미끼]');
  const B = BAIT.map(([a, b]) => { const S = runAll([a, b]); return { S, R: Object.values(S).some((x) => x.mutErr != null) ? null : check(S) }; });
  ok(!!B[0].R && B[0].S.off.mut === 1 && B[0].R.b === false, '미끼 (1) 채움 곱을 안 곱함 → ⓑ 빨강 · 바꾼 자리 ' + (B[0].S.off.mut || B[0].S.off.mutErr), JSON.stringify(B[0].R));
  ok(!!B[1].R && B[1].S.off.mut === 1 && B[1].R.c === false, '미끼 (2) marg 문을 뺌 → ⓒ 빨강 · 바꾼 자리 ' + (B[1].S.off.mut || B[1].S.off.mutErr), JSON.stringify(B[1].R));
} else {
  console.log('[T1783] 묶음 ⓚ₂ — 식량 칸 밭 몫 채움');
  const S = runAll(null);
  for (const [k, x] of Object.entries(S)) if (!good(x)) console.log('   ' + k + ' ' + JSON.stringify(x));
  const R = check(S);
  const p = (x) => x && JSON.stringify({ prod: x.prodRaw, pop: x.pop });
  ok(R.a, 'ⓐ 끔(머리 env · \'0\') = 종전(marg 켬 위에서도) · 진짜 미설정 = 셋 켬(T2034)', `미설정 ${p(S.un)} · 셋 켬 ${p(S.on3)} · 머리 env ${p(S.off)} · '0' ${p(S.off0)} · marg ${p(S.mOff)} · marg + '0' ${p(S.mOff0)}`);
  ok(R.b, 'ⓑ 채움 곱 손 셈 + 켬(marg 위) = 계측 값 margx 같은 날 식량 칸 · ⓚ₂ = margx + MOD 30날 뒤 같음', `손 셈 ${JSON.stringify(S.on && S.on.fm)} · marg ${p(S.mOff)} · 켬 ${p(S.on)} · margx ${p(S.onM)} · ⓚ₂ ${p(S.k2)} · margx + MOD ${p(S.k2M)}`);
  ok(R.c, 'ⓒ marg 끔이면 무동작(손잡이만 켬 = 끔)', `손잡이만 ${p(S.solo)} · 끔 ${p(S.off)}`);
  const n = sites();
  ok(n === 4, 'ⓓ 손잡이 부르는 자리(주석 밖) — 정의 줄 2 + 쓰임 1 + 내보냄 1', String(n));
}
console.log(`\n${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
