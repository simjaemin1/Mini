#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1769-k-marg.js — 묶음 ⓚ: 출생 K 식량 칸 marg(`T1769_K_FOOD_MARG`) · 세 항 K 여유(`T1769_BIRTH_IN_K`) [T1769 2026-12-07 · S5] ==
//
// ★사건(T1759 ~ T1768): 일곱 읽기 가운데 marg + MOD 가 해 1 굶어 죽음 15 · 0 · 0 · K 밑 날 출생 0.2 % — 계측 값 둘을 끔 기본 손잡이 둘로 굳힘(식 그대로 · 새 수 0).
//
// ★재는 것(아이 프로세스 · 손잡이는 실을 때 읽힌다 · 날값은 `T1748_K_LAG=1` 관측의 `t1748Last()`):
//   ⓐ 둘 다 끔(미설정 · '0') = 종전: 손잡이 거짓 · 같은 날 식량 칸 · 30날 뒤 사람 같음
//   ⓑ marg 식 손 셈 세 꼴(fl 직선): 지금 값 < 사람 → 지금 값 · 다 메우고도 남음 → 다 메운 값 · 그 사이 → 흐름 = n 인 자리
//      + 켬 = 계측 값 `T1753_K_NOW=marg` 와 같은 날 식량 칸(같은 줄) · 시험 마을(20명)은 그 사이 꼴이라 지금 < marg < 만충 · `T1753_K_NOW=food`(★[T1839] 옛 `T1759_K_FOOD_NOW` 걷음 · 같은 줄) 와 같이 켜면 marg 가 이김
//   ⓒ MOD: 합 양수 · 사람 ≥ K → 0 · 합 음수 · 0 → 1(손대지 않음) · 사람 < K → 1 − (N ÷ K)^θ
//      + 켬 = 계측 값 `T1760_MOD_IN_K=1` 과 30날 뒤 사람 같음
//   ⓓ 손잡이 부르는 자리 수(주석 밖): `T1769_K_FOOD_MARG` 정의 줄 2(이름 + env) + 쓰임 3 + T1783 밭 채움 문 1(★T1783) + 내보냄 1 · `T1769_BIRTH_IN_K` 정의 줄 2 + 쓰임 1 + 내보냄 1
//   미끼 둘(바꾼 자리 1곳 세기 · 빨강 줄 단언): ① 켬 갈래가 marg 값을 안 덮음 → ⓑ 빨강 ② MOD 가 합 0 인 날에도 깎음 → ⓒ 빨강
//
// 실행: node scripts/test-t1769-k-marg.js  ·  미끼: --bait
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

if (process.env.T1769_CHILD) {
  const MUT = process.env.T1769_MUT ? JSON.parse(process.env.T1769_MUT) : null;
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim.js'))) {
      if (MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      content += '\nmodule.exports.__t1769 = { TH: LOGISTIC_THETA };';
    }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const E = require(SIM);
  console.log = log;
  const out = { mut: globalThis.__mutN || 0, marg: !!E.T1769_K_FOOD_MARG, mod: !!E.T1769_BIRTH_IN_K, TH: E.__t1769.TH };
  // 순수 함수(손 셈 꼴) — 없으면 null(옛 코드)
  if (typeof E.t1769MargK === 'function') {
    const lin = (f0, u) => (m) => f0 + u * m;
    out.mk = [E.t1769MargK(lin(8, 0.5), 10, 6), E.t1769MargK(lin(20, 1.5), 10, 6), E.t1769MargK(lin(12, 0.5), 10, 6), E.t1769MargK(lin(12, 0.5), 10, 0)];
  }
  if (typeof E.t1769ModF === 'function') out.mf = [E.t1769ModF(0.3, 50, 40), E.t1769ModF(-0.3, 50, 40), E.t1769ModF(0, 50, 40), E.t1769ModF(0.3, 30, 40), E.t1769ModF(-0.3, 30, 40)];
  const v = E.createVillage({ name: '시험', initialPop: 20, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
  const l = console.log; console.log = () => {};
  try {
    E.tickVillage(v, 100);
    const L = E.t1748Last ? E.t1748Last() : null; out.prodRaw = L && L.prodRaw; out.K1 = v.K;
    for (let d = 101; d < 130; d++) E.tickVillage(v, d);
  } finally { console.log = l; }
  out.pop = v.npcs.length;
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

function child(env, mut, raw) {
  const e = Object.assign({}, process.env, { T1769_CHILD: '1', T1748_K_LAG: '1' });
  for (const k of ['T1769_K_FOOD_MARG', 'T1769_BIRTH_IN_K', 'T1783_K_FIELD_FULL', 'T1753_K_NOW', 'T1760_MOD_IN_K', 'T1149_WINTER', 'T1769_MUT']) delete e[k];
  if (!raw) {
    for (const k of ['T1769_K_FOOD_MARG', 'T1769_BIRTH_IN_K', 'T1783_K_FIELD_FULL']) e[k] = '0';   // ★[T2034] 머리 env — ⓚ₂ 켬 기본 뒤에도 이 하네스의 "미설정" 은 끈 세계(셋 '0') · 진짜 미설정은 raw
  }
  Object.assign(e, env);
  if (mut) e.T1769_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-400) }; }
}
const good = (x) => !!x && !x.err && x.mutErr == null && Number.isFinite(x.prodRaw);
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-6;
function runAll(mut) {
  return {
    un: child({}, mut, true), on3: child({ T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1', T1783_K_FIELD_FULL: '1' }, mut),
    off: child({}, mut), off0: child({ T1769_K_FOOD_MARG: '0', T1769_BIRTH_IN_K: '0' }, mut),
    marg: child({ T1769_K_FOOD_MARG: '1' }, mut), margM: child({ T1753_K_NOW: 'marg' }, mut), now: child({ T1753_K_NOW: 'food' }, mut), both: child({ T1753_K_NOW: 'food', T1769_K_FOOD_MARG: '1' }, mut),
    mod: child({ T1769_BIRTH_IN_K: '1' }, mut), modM: child({ T1760_MOD_IN_K: '1' }, mut),
    k: child({ T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1' }, mut), kM: child({ T1753_K_NOW: 'marg', T1760_MOD_IN_K: '1' }, mut),
  };
}
function check(S) {
  const R = {};
  const all = Object.values(S).every(good);
  R.a = all && !S.off.marg && !S.off.mod && !S.off0.marg && !S.off0.mod && S.off.prodRaw === S.off0.prodRaw && S.off.pop === S.off0.pop
    && S.un.marg && S.un.mod && S.un.prodRaw === S.on3.prodRaw && S.un.pop === S.on3.pop;   // ★[T2034] 진짜 미설정 = 셋 켬
  // 손 셈: fl = 8 + 0.5m · N 10 → 지금 8 < 10 → 8 / fl = 20 + 1.5m · Fr 6 → 29 ≥ 16 → 29 / fl = 12 + 0.5m → 12 + 0.5m = 10 + m → m = 4 → 14 / 빈 자리 0 → 지금 12
  const mk = S.marg && S.marg.mk;
  R.b = all && !!mk && near(mk[0], 8) && near(mk[1], 29) && Math.abs(mk[2] - 14) < 1e-9 && near(mk[3], 12)
    && S.marg.marg && S.marg.prodRaw === S.margM.prodRaw && S.marg.prodRaw > S.now.prodRaw && S.marg.prodRaw < S.off.prodRaw && S.both.prodRaw === S.marg.prodRaw && S.k.prodRaw === S.kM.prodRaw;
  const mf = S.mod && S.mod.mf, TH = S.mod && S.mod.TH;
  R.c = all && !!mf && mf[0] === 0 && mf[1] === 1 && mf[2] === 1 && near(mf[3], 1 - Math.pow(30 / 40, TH)) && mf[4] === 1
    && S.mod.mod && S.mod.pop === S.modM.pop && S.k.pop === S.kM.pop;
  return R;
}
function sites() {
  const src = fs.readFileSync(SIM, 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, ''));
  const cnt = (re) => src.reduce((n, l) => n + (l.match(re) || []).length, 0);
  return { marg: cnt(/\bT1769_K_FOOD_MARG\b/g), mod: cnt(/\bT1769_BIRTH_IN_K\b/g) };
}
const BAIT = [
  ['if (T1753_K_NOW === 4 || T1769_K_FOOD_MARG) _prodKraw', 'if (T1753_K_NOW === 4) _prodKraw', 'b', '켬 갈래가 marg 값을 안 덮음 → ⓑ 빨강'],
  ['return s > 0 ? Math.max(0, 1 - Math.pow(N / Math.max(1, K), LOGISTIC_THETA)) : 1;', 'return s >= 0 ? Math.max(0, 1 - Math.pow(N / Math.max(1, K), LOGISTIC_THETA)) : 1;', 'c', 'MOD 가 합 0 인 날에도 깎음 → ⓒ 빨강'],
];
if (process.argv.includes('--bait')) {
  console.log('[T1769 미끼]');
  const B = BAIT.map(([a, b, line]) => { const S = runAll([a, b]); return { S, line, R: Object.values(S).some((x) => x.mutErr != null) ? null : check(S) }; });
  ok(!!B[0].R && B[0].S.off.mut === 1 && B[0].R.b === false, '미끼 (1) 켬 갈래가 marg 값을 안 덮음 → ⓑ 빨강 · 바꾼 자리 ' + (B[0].S.off.mut || B[0].S.off.mutErr), JSON.stringify(B[0].R));
  ok(!!B[1].R && B[1].S.off.mut === 1 && B[1].R.c === false, '미끼 (2) MOD 가 합 0 인 날에도 깎음 → ⓒ 빨강 · 바꾼 자리 ' + (B[1].S.off.mut || B[1].S.off.mutErr), JSON.stringify(B[1].R));
} else {
  console.log('[T1769] 묶음 ⓚ — marg 식량 칸 · 세 항 K 여유');
  const S = runAll(null);
  for (const [k, x] of Object.entries(S)) if (!good(x)) console.log('   ' + k + ' ' + JSON.stringify(x));
  const R = check(S);
  const p = (x) => x && JSON.stringify({ prod: x.prodRaw, pop: x.pop });
  ok(R.a, 'ⓐ 둘 다 \'0\' = 종전 · 진짜 미설정 = 셋 켬(T2034)', `머리 env ${p(S.off)} · '0' ${p(S.off0)} · 미설정 ${p(S.un)} · 셋 켬 ${p(S.on3)}`);
  ok(R.b, 'ⓑ marg 손 셈 세 꼴 + 켬 = 계측 값 T1753_K_NOW=marg 같은 날 식량 칸', `손 셈 ${JSON.stringify(S.marg && S.marg.mk)} · 지금 ${p(S.now)} · 끔(만충) ${p(S.off)} · 켬 ${p(S.marg)} · 둘 다 ${p(S.both)} · 계측 ${p(S.margM)} · ⓚ ${p(S.k)} · 계측 둘 ${p(S.kM)}`);
  ok(R.c, 'ⓒ MOD 꼴(사람 ≥ K → 0 · 합 ≤ 0 → 1 · 사람 < K → 여유) + 켬 = 계측 값 T1760_MOD_IN_K 30날 뒤 같음', `비 ${JSON.stringify(S.mod && S.mod.mf)} · 켬 ${p(S.mod)} · 계측 ${p(S.modM)}`);
  const N = sites();
  ok(N.marg === 7 && N.mod === 4, 'ⓓ 손잡이 부르는 자리(주석 밖) — marg 정의 줄 2 + 쓰임 3 + T1783 문 1 + 내보냄 1 · MOD 정의 줄 2 + 쓰임 1 + 내보냄 1', JSON.stringify(N));
}
console.log(`\n${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
