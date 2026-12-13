#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1725-wood-need.js — 나무 목표의 생존 몫 항 = 그날 바란 땔감 통나무 × 같은 날 수 · v2 생존 몫 당김에서 나무를 뺀다 [T1725 2026-12-06 · S5] ==
//
// ★사건(T1720 회부 1): 나무 값은 모든 나무꾼 고름에서 생존 몫 항(0.05 × N × 30)이 만들었고, 그 항을 v2 `tickSubsistence` 가 효과 없이 당겨 벤 나무의 30 % 를 먹었다.
//   고침(손잡이 `T1725_WOOD_NEED='1'` · 끔 기본): 연료 단계가 그날 바란 땔감 통나무(바람 − 짚 − 잔가지)를 `v._t1725Want` 에 적고 v2 `_t1725Subs` 가 그 × 날 수를 쓴다.
//
// ★재는 것(아이 프로세스 · 손잡이는 실을 때 읽힌다 · 미끼는 실을 때 v2 글자를 바꾼다):
//   ⓞ 끔 = 종전: 생존 몫 항 = 0.05 × N × 30 그대로(같은 수) · `tickSubsistence` 가 나무를 0.05 × N 당긴다
//   ① 켬 · 춥지 않고 짚 · 잔가지가 땔감을 다 대는 날: 나무 목표의 그 항 = 0(바란 만큼)
//   ② 켬 · 나무가 0 인 추운 마을: 그 항 > 0(실적 0 이어도 바란 양)
//   ③ 켬 · 사람을 두 배: 그 항은 바란 양의 비만큼만 는다(바란 양도 ≈ 두 배)
//   ④ 켬 · `tickSubsistence` 뒤 나무 곳간 그대로
//   미끼 둘(바꾼 자리 1곳 세기 · 빨강 줄 단언): (1) 당김 건너뛰기 줄을 뺀 사본 → ④ 빨강 (2) 켬 갈래가 바란 양을 안 읽는 사본(종전 식) → ① 빨강
//
// 실행: node scripts/test-t1725-wood-need.js
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

if (process.env.T1725_CHILD) {
  const MUT = process.env.T1725_MUT ? JSON.parse(process.env.T1725_MUT) : null;
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim-v2.js'))) {
      if (MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      content += '\nmodule.exports.__t1725 = { subs: _t1725Subs, sub: _t1419Sub, target: _targetV2, ctx: _targetCtxV2, tickSub: tickSubsistence, SUB: SUBSISTENCE_PER_NPC };';
    }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js'));
  console.log = log;
  const X = V2.__t1725;
  const out = { mut: globalThis.__mutN || 0, on: !!E.T1725_WOOD_NEED };
  const mk = (pop) => E.createVillage({ name: '시험', initialPop: pop, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
  const day = (v, d, st) => { Object.assign(v.storage, st); const l = console.log; console.log = () => {}; try { E.tickVillage(v, d); } finally { console.log = l; } };
  const term = (v) => X.subs(v, 'wood', (X.SUB.wood || 0) * v.npcs.length);
  // ⓞ · ④ 당김
  { const v = mk(20); v.storage.wood = 100; const N = v.npcs.length; X.tickSub(v, 10); out.draw = 100 - v.storage.wood; out.drawWant = (X.SUB.wood || 0) * N; out.term0 = term(v); out.term0Old = (X.SUB.wood || 0) * N * X.sub(v, 'wood', 'ref'); }
  // ① 춥지 않고 짚 · 잔가지가 다 대는 날
  { const v = mk(20); day(v, 120, { wood: 0, twig: 5000, bark: 5000 }); v._grainToday = 5000; day(v, 121, { wood: 0, twig: 5000, bark: 5000 }); out.warm = { want: v._t1725Want, cov: v._fuelCov, term: term(v), old: (X.SUB.wood || 0) * v.npcs.length * 30 }; }
  // ② 나무 0 · 추운 마을(한겨울 날 · 짚 · 잔가지 0)
  { const v = mk(20); day(v, 10, { wood: 0, twig: 0, bark: 0 }); v._coldStress = 1; day(v, 11, { wood: 0, twig: 0, bark: 0 }); const T = X.target(v, 'wood', X.ctx(v)); out.cold = { want: v._t1725Want, cov: v._fuelCov, term: term(v), target: T.target, wood: v.storage.wood }; }
  // ③ 사람 두 배(같은 날 · 같은 곳간 0)
  { const a = mk(20), b = mk(40); day(a, 11, { wood: 0, twig: 0, bark: 0 }); day(b, 11, { wood: 0, twig: 0, bark: 0 }); out.dbl = { na: a.npcs.length, nb: b.npcs.length, wa: a._t1725Want, wb: b._t1725Want, ta: term(a), tb: term(b) }; }
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

function child(env, mut) {
  const e = Object.assign({}, process.env, { T1725_CHILD: '1' }, env);
  e.T1725_WOOD_NEED = '0'; Object.assign(e, env);   // ★[T2203] T1725 켬 기본 — 종전 팔은 `'0'`(끔 기본 때와 같은 판)
  if (mut) e.T1725_MUT = JSON.stringify(mut); else delete e.T1725_MUT;
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-400) }; }
}
function check(off, on, tag) {
  const R = {};
  R.o = !!off && !off.err && off.on === false && off.term0 === off.term0Old && Math.abs(off.draw - off.drawWant) < 1e-12;
  R.w = !!on && !on.err && on.on === true && on.warm && on.warm.cov >= 1 && on.warm.want === 0 && on.warm.term === 0;
  R.c = !!on && !on.err && on.cold && on.cold.wood === 0 && on.cold.want > 0 && on.cold.term > 0 && on.cold.target >= on.cold.term;
  R.d = !!on && !on.err && on.dbl && on.dbl.wa > 0 && Math.abs(on.dbl.tb / on.dbl.ta - on.dbl.wb / on.dbl.wa) < 1e-9 && on.dbl.wb / on.dbl.wa > 1.6 && on.dbl.wb / on.dbl.wa < 2.4;
  R.k = !!on && !on.err && on.draw === 0;
  return R;
}
const BAIT = [
  ['    if (r === \'wood\' && v1.T1725_WOOD_NEED) continue;   // ★[T1725 ⓐ] 켬 = 나무는 안 당긴다(효과 0 당김 · 끔 = 무동작)\n', '', 'k', '당김 건너뛰기 줄을 뺀 사본 → ④ 빨강'],
  ['(v1.T1725_WOOD_NEED && r === \'wood\') ? (v._t1725Want || 0) * _t1419Sub(v, r, \'ref\')', '(v1.T1725_WOOD_NEED && r === \'wood\') ? subs * _t1419Sub(v, r, \'ref\')', 'w', '켬 갈래가 바란 양을 안 읽는 사본 → ① 빨강'],
];
if (process.argv.includes('--bait')) {
  console.log('[T1725 미끼]');
  const B = BAIT.map(([a, b, line]) => { const off = child({}, [a, b]), on = child({ T1725_WOOD_NEED: '1' }, [a, b]); return { on, line, R: (on.mutErr != null || off.mutErr != null) ? null : check(off, on) }; });
  ok(!!B[0].R && B[0].on.mut === 1 && B[0].R.k === false, '미끼 (1) 당김 건너뛰기 줄을 뺀 사본 → ④ 빨강 · 바꾼 자리 ' + B[0].on.mut, JSON.stringify(B[0].R));
  ok(!!B[1].R && B[1].on.mut === 1 && B[1].R.w === false, '미끼 (2) 켬 갈래가 바란 양을 안 읽는 사본 → ① 빨강 · 바꾼 자리 ' + B[1].on.mut, JSON.stringify(B[1].R));
} else {
  console.log('[T1725] 나무 목표 = 그날 바란 땔감 통나무 × 같은 날 수 · 나무 당김 걷기');
  const off = child({}), on = child({ T1725_WOOD_NEED: '1' });
  if (off.err || on.err) console.log(off.err || on.err);
  const R = check(off, on);
  ok(R.o, 'ⓞ 끔 = 종전 — 생존 몫 항 = 0.05 × N × 30 · 나무 당김 0.05 × N', off && JSON.stringify({ term: off.term0, draw: off.draw }));
  ok(R.w, '① 켬 · 춥지 않고 짚 · 잔가지가 다 대는 날 — 그 항 = 0', on && JSON.stringify(on.warm));
  ok(R.c, '② 켬 · 나무 0 인 추운 마을 — 그 항 > 0(바란 양)', on && JSON.stringify(on.cold));
  ok(R.d, '③ 켬 · 사람 두 배 — 그 항은 바란 양의 비만큼', on && JSON.stringify(on.dbl));
  ok(R.k, '④ 켬 · tickSubsistence 뒤 나무 곳간 그대로', on && JSON.stringify({ draw: on.draw }));
}
console.log(`\n${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
