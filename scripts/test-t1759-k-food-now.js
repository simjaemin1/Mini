#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 1   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1759-k-food-now.js — 출생 K 의 식량 칸 = 지금 식량 일꾼(`v.counts`) · 땔감 칸은 그대로 [T1759 2026-12-07 · S5] ==
//
// ★사건(T1748 · T1753 · T1756): 출생 K 의 식량 칸(prodK)이 일자리 만충 용량(`jobCapacity`)을 읽어 실제 흐름의 1.5 ~ 4.5배(중앙 3.4).
//   고침(손잡이 `T1759_K_FOOD_NOW='1'` · 끔 기본): prodK 의 자리 표 `_cf` 만 `v.counts`(지금 그 일을 하는 사람)로 — 계측 값 `T1753_K_NOW=food` 와 같은 줄.
//
// ★재는 것(아이 프로세스 · 손잡이는 실을 때 읽힌다 · 날값은 `T1748_K_LAG=1`(종전 글자 그대로 도는 관측) 의 `t1748Last()` 에서):
//   ① 끔(미설정 · '0') = 종전: 두 값이 같고 · 자리 표를 키우면(빈 자리 더하기) 식량 칸이 는다(만충 용량을 읽음)
//   ② 켬: 빈 자리를 더해도 식량 칸 그대로 · 지금 사냥꾼을 k 명 더 읽히면 식량 칸이 정확히 k × 사냥 base × 짐승 ÷ 하루 먹음 만큼 는다
//   ③ 켬 ↔ 끔 같은 날 땔감 칸(fuelRaw) 같음 · 켬에서 식량 칸을 움직여도 땔감 칸 그대로(땔감 줄은 손잡이를 안 읽음)
//   미끼 하나(바꾼 자리 1곳 세기 · 빨강 줄 단언): 켬 갈래가 자리 용량을 읽는 사본 → ② 빨강
//
// 실행: node scripts/test-t1759-k-food-now.js  ·  미끼: --bait
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// 아이가 sim 글자에 거는 관측 고리 둘(값을 바꾸지 않는 한 종전 그대로): 자리 용량 갈래 · 지금 사람 갈래
const HOOK_CAP = [': jobCapacity(v);   // ★[T1759]', ': globalThis.__t1759Cap(jobCapacity(v));   // ★[T1759]'];
const HOOK_CNT = ['|| T1759_K_FOOD_NOW) ? (v.counts || {}) :', '|| T1759_K_FOOD_NOW) ? globalThis.__t1759Cnt(v.counts || {}) :'];

if (process.env.T1759_CHILD) {
  const MUT = process.env.T1759_MUT ? JSON.parse(process.env.T1759_MUT) : null;
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim.js'))) {
      for (const [a, b] of [HOOK_CAP, HOOK_CNT]) { const n = content.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ hookErr: a, n })); process.exit(0); } content = content.replace(a, b); }
      if (MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }   // 미끼는 고리를 건 글자에
      content += '\nmodule.exports.__t1759 = { JOBS, DFC: DAILY_FOOD_CONSUMPTION };';
    }
    return _c.call(this, content, filename);
  };
  // 고리: 자리 표에 빈 자리 +ADD(모든 식량 · 나무 자리) · 지금 사냥꾼 +HUNT
  const ADD = +(process.env.T1759_ADD || 0), HUNT = +(process.env.T1759_HUNT || 0);
  // 하루만 돈다(켬 ↔ 끔 · 고리 유무가 같은 세계 같은 날 — K 가 사람 수를 바꾸기 전 그 날 칸만 비교)
  globalThis.__t1759Cap = (c) => { if (!ADD || !globalThis.__t1759Lastday) return c; const o = Object.assign({}, c); for (const j of ['farmer', 'fisher', 'hunter', 'forager', 'lumberjack']) o[j] = (o[j] || 0) + ADD; return o; };
  globalThis.__t1759Cnt = (c) => { if (!HUNT || !globalThis.__t1759Lastday) return c; const o = Object.assign({}, c); o.hunter = (o.hunter || 0) + HUNT; return o; };
  const log = console.log; console.log = () => {};
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  console.log = log;
  const X = E.__t1759;
  const v = E.createVillage({ name: '시험', initialPop: 30, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
  const l = console.log; console.log = () => {};
  try { for (let d = 100; d < 101; d++) { globalThis.__t1759Lastday = d === 100; E.tickVillage(v, d); } } finally { console.log = l; }
  const L = E.t1748Last ? E.t1748Last() : null;
  process.stdout.write(JSON.stringify({ mut: globalThis.__mutN || 0, on: !!E.T1759_K_FOOD_NOW, prodRaw: L && L.prodRaw, fuelRaw: L && L.fuelRaw, slotRaw: L && L.slotRaw,
    huntUnit: X.JOBS.hunter.base * (v.land.game || 0) / X.DFC, hunters: (v.counts || {}).hunter || 0 }));
  process.exit(0);
}

function child(env, mut) {
  const e = Object.assign({}, process.env, { T1759_CHILD: '1', T1748_K_LAG: '1' });
  for (const k of ['T1759_K_FOOD_NOW', 'T1753_K_NOW', 'T1149_WINTER', 'T1759_ADD', 'T1759_HUNT', 'T1759_MUT']) delete e[k];
  Object.assign(e, env);
  if (mut) e.T1759_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-400) }; }
}
const good = (x) => !!x && !x.err && x.mutErr == null && x.hookErr == null && Number.isFinite(x.prodRaw) && Number.isFinite(x.fuelRaw);
function runAll(mut) {
  const ON = { T1759_K_FOOD_NOW: '1' };
  return {
    off: child({}, mut), off0: child({ T1759_K_FOOD_NOW: '0' }, mut), offAdd: child({ T1759_ADD: '5' }, mut),
    on: child(ON, mut), onAdd: child(Object.assign({ T1759_ADD: '5' }, ON), mut), onHunt: child(Object.assign({ T1759_HUNT: '3' }, ON), mut),
  };
}
function check(S) {
  const R = {};
  const all = Object.values(S).every(good);
  R.a = all && S.off.on === false && S.off0.on === false && S.off.prodRaw === S.off0.prodRaw && S.off.fuelRaw === S.off0.fuelRaw && S.offAdd.prodRaw > S.off.prodRaw;
  R.b = all && S.on.on === true && S.onAdd.prodRaw === S.on.prodRaw && Math.abs((S.onHunt.prodRaw - S.on.prodRaw) - 3 * S.on.huntUnit) < 1e-9 && S.on.huntUnit > 0 && S.on.prodRaw < S.off.prodRaw;
  R.c = all && S.on.fuelRaw === S.off.fuelRaw && S.onHunt.fuelRaw === S.off.fuelRaw && S.on.fuelRaw > 0;
  return R;
}
const BAIT = [
  ['|| T1759_K_FOOD_NOW) ? globalThis.__t1759Cnt', '|| false) ? globalThis.__t1759Cnt', 'b', '켬 갈래가 자리 용량을 읽는 사본 → ② 빨강'],
];
if (process.argv.includes('--bait')) {
  console.log('[T1759 미끼]');
  // 미끼는 고리를 건 뒤의 글자에 건다(아이가 고리 다음에 바꾼다 · 고리 글자 HOOK_CNT[1] 안의 한 곳)
  const B = BAIT.map(([a, b, line]) => { const S = runAll([a, b]); return { S, line, R: Object.values(S).some((x) => x.mutErr != null) ? null : check(S) }; });
  ok(!!B[0].R && B[0].S.on.mut === 1 && B[0].R.b === false, '미끼 (1) 켬 갈래가 자리 용량을 읽는 사본 → ② 빨강 · 바꾼 자리 ' + (B[0].S.on.mut || B[0].S.on.mutErr), JSON.stringify(B[0].R));
} else {
  console.log('[T1759] 출생 K 식량 칸 = 지금 식량 일꾼 · 땔감 칸 그대로');
  const S = runAll(null);
  for (const [k, x] of Object.entries(S)) if (!good(x)) console.log('   ' + k + ' ' + JSON.stringify(x));
  const R = check(S);
  const p = (x) => x && JSON.stringify({ prod: x.prodRaw, fuel: x.fuelRaw });
  ok(R.a, '① 끔(미설정 · \'0\') = 종전 — 같은 값 · 빈 자리를 더하면 식량 칸이 는다', `미설정 ${p(S.off)} · '0' ${p(S.off0)} · +빈 자리 ${p(S.offAdd)}`);
  ok(R.b, '② 켬 — 빈 자리를 더해도 식량 칸 그대로 · 사냥꾼 +3 = +3 × base × 짐승', `켬 ${p(S.on)} · +빈 자리 ${p(S.onAdd)} · +사냥꾼 3 ${p(S.onHunt)} · 한 명 몫 ${S.on && S.on.huntUnit}`);
  ok(R.c, '③ 땔감 칸 켬 = 끔(같은 날 · 식량 칸을 움직여도 그대로)', `켬 ${S.on && S.on.fuelRaw} · 끔 ${S.off && S.off.fuelRaw} · 켬 +사냥꾼 3 ${S.onHunt && S.onHunt.fuelRaw}`);
}
console.log(`\n${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
