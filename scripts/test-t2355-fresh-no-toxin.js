#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2355-fresh-no-toxin.js — 화면이 「신선」이라 부르는 먹을 것은 배탈 독 0 [T2355 · 재민 판정 135 "신선이면 독 없음"] ===
//   제품 `server/sick.js` 를 그대로 부른다(사본 식 0). 존에서 실제로 먹는 길은 `test-food-sick` ④(문턱 · 섞어 먹기)가 본다.
//   ① 단계가 「신선」(`spoil.stageOf`) ⇔ 독 0 — 신선도 0 ~ 1 을 1/1000 눈금으로 · 문턱은 화면과 같은 값 하나(`SPOIL_FRESH_AT` 을 옮기면 독도 따라 옮음)
//   ② 튀는 자리 없음 — 신선도가 1/1000 달라지면 독도 그만큼만(어느 눈금에서도 1/500 밑) · 묵을수록 안 줄어듦
//   ③ 상함(신선도 0)은 종전 값(먹은 kg 전부) · 끔(`T2355_FRESH_NO_TOXIN=0`)은 어디서나 종전 1 − f
//   ④ 묶음 둘을 한 번에 먹으면 묶음마다 셈해 더함(신선 하나 + 시든 하나 = 시든 하나의 독)
//   미끼 셋 — 옛 규칙(1 − f) · 문턱에서 뛰는 규칙 · 평균 신선도로 뭉갬(바꾼 자리 1씩) → 노린 줄이 빨강.
// 실행: node scripts/test-t2355-fresh-no-toxin.js
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const FILE = path.join(__dirname, '..', 'server', 'sick.js');

if (process.env.T2355_SUB) {   // 하위 실행 — 손잡이 env 는 부모가 준다 · 미끼면 바꾼 글자를 그 자리 모듈로 올린다
  const Module = require('module');
  const m = new Module(FILE, null); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE));
  m._compile(fs.readFileSync(process.env.T2355_SUB, 'utf8'), FILE);
  const S = m.exports, Sp = require('../server/spoil'), g = [];
  for (let i = 0; i <= 1000; i++) g.push([i / 1000, S.doseOf(1, 1, i / 1000), Sp.stageOf(i / 1000)]);
  const lots = (a) => (S.doseOfLots ? S.doseOfLots(0.5, a) : null);
  process.stdout.write(JSON.stringify({ g, F: Sp.FRESH_AT, mix: lots([{ n: 1, f: 1 }, { n: 1, f: 0.3 }]), one: S.doseOf(0.5, 1, 0.3), freshLots: lots([{ n: 4, f: 0.9 }, { n: 4, f: 0.7 }]) }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, t, x) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${t}${x ? '  ' + x : ''}`); };
const run = (file, env) => {
  const e = Object.assign({}, process.env, { T2355_SUB: file }); delete e.T2355_FRESH_NO_TOXIN; delete e.SPOIL_FRESH_AT;
  return JSON.parse(execFileSync(process.execPath, [__filename], { env: Object.assign(e, env || {}), encoding: 'utf8' }));
};
const chk = {
  zero: (r) => r.g.every(([, d, st]) => (st === 'fresh') === (d === 0)),
  smooth: (r) => r.g.every((x, i) => i === 0 || (r.g[i - 1][1] - x[1] >= 0 && r.g[i - 1][1] - x[1] < 1 / 500)),
  lots: (r) => r.one > 0 && r.mix === r.one && r.freshLots === 0,
};
const at = (r, f) => r.g[Math.round(f * 1000)][1];
const show = (r) => [0.9, 0.6, 0.5, 0.3, 0].map((f) => `${f}→${at(r, f)}`).join(' · ');

const on = run(FILE), off = run(FILE, { T2355_FRESH_NO_TOXIN: '0' }), moved = run(FILE, { SPOIL_FRESH_AT: '0.5' });
ok(chk.zero(on), '① 「신선」 ⇔ 독 0(1/1000 눈금)', `문턱 ${on.F} · 1kg 의 독 ${show(on)}`);
ok(moved.F === 0.5 && chk.zero(moved) && at(moved, 0.55) === 0 && at(on, 0.55) > 0, '① 화면 문턱을 0.5 로 옮기면 독도 거기서 시작한다(수가 하나)', show(moved));
ok(chk.smooth(on), '② 튀는 자리 없음 · 묵을수록 안 줄어듦');
ok(at(on, 0) === 1 && at(off, 0) === 1, '③ 상함(신선도 0) = 종전 값(kg 전부)');
ok(off.g.every(([f, d]) => Math.abs(d - (1 - f)) < 1e-6), '③ 끔 = 어디서나 종전 1 − f', show(off));
ok(chk.lots(on), '④ 신선 하나 + 시든 하나 = 시든 하나의 독 · 「신선」 묶음만이면 여덟 개도 0', `${on.mix} = ${on.one} · ${on.freshLots}`);

const SRC = fs.readFileSync(FILE, 'utf8');
const bait = (from, to, key) => {
  const n = SRC.split(from).length - 1; let r = null;
  if (n === 1) {
    const tmp = path.join(require('os').tmpdir(), `t2355-bait-${process.pid}.js`);
    fs.writeFileSync(tmp, SRC.replace(from, () => to));
    try { r = run(tmp); } catch (e) { r = null; } finally { fs.unlinkSync(tmp); }
  }
  return { n, red: !!r && !chk[key](r) };
};
const LINE = 'return Math.max(0, F - f) / F;';
const b1 = bait(LINE, 'return 1 - f;', 'zero');
ok(b1.red, `★미끼 — 옛 규칙 1 − f 로 되돌리면(바꾼 자리 ${b1.n}) ① 빨강`);
const b2 = bait(LINE, 'return f >= F ? 0 : 1 - f;', 'smooth');
ok(b2.red, `★미끼 — 문턱에서 뛰는 규칙이면(바꾼 자리 ${b2.n}) ② 빨강`);
const b3 = bait('for (const l of (lots || [])) d += doseOf(kgPerUnit, l.n, l.f);', 'let n = 0, w = 0; for (const l of (lots || [])) { n += l.n; w += l.n * l.f; } d = doseOf(kgPerUnit, n, w / n);', 'lots');
ok(b3.red, `★미끼 — 평균 신선도로 뭉개면(바꾼 자리 ${b3.n}) ④ 빨강`);
console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
