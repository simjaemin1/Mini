#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1874-slack-line.js — [T1874] 집 짓는 여유노동 몫(slack)의 계단을 곧은 선으로(`T1874_SLACK_LINE=1` · 끔 기본) ===
//
// ★카드(지시/지시_T1874.md 할 일 3):
//   ㉠ 끔 = 종전 계단: 곳간 식량 일치 r = fe ÷ N 이 25 이하 0.15 · 25 초과 0.5 · 40 초과 1.0(손 셈 — 그날 올릴 집 = N × 0.06 × slack)
//   ㉡ 켬 = 문턱 바로 밑 ↔ 바로 위(25 ± 0.01 · 40 ± 0.01)에서 그날 올릴 집이 조금만 바뀐다(튀는 자리 0 — 차 ≤ 하루 상한의 0.1 %)
//   ㉢ 켬 · 양 끝(아주 빈 곳간 r 0 · 10 · 아주 찬 곳간 r 60 · 500)은 종전 값 그대로
//   ㉣ 켬 · 사이는 곧은 선(r 32.5 → 0.575 · 늘 오름)
//   ㉤ 켬 · 주거가 목표에 닿은 마을은 0(목표 줄 그대로)
// ★미끼 하나(이 파일 안 · 바꾼 자리 정확히 1곳): 켬 기본 갈래의 곧은 선을 종전 계단으로 되돌린 사본 → ㉡ 빨강
// ★옛 코드(T1874 앞)는 `t1874Line` 이 없어 ㉡ ㉣ 빨강.
// ★날짜 · 벽시계 0.
// 실행: node scripts/test-t1874-slack-line.js
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');
const BAIT_FROM = '    : T1874_SLACK_LINE ? t1874Line(fe, N, 25, 40)   // ★[T1874] 켬 = 곧은 선(끔 = 아래 종전 계단)';
const BAIT_TO = '    : T1874_SLACK_LINE ? (fe > N * 40 ? 1.0 : (fe > N * 25 ? 0.5 : 0.15))   // 미끼';

// ── 아이 — r 마다 그날 올릴 집 ──
if (process.argv[2] === '--unit') {
  const E = require(path.resolve(process.argv[3]));
  const N = 100, R = [0, 10, 24.99, 25, 25.01, 32.5, 39.99, 40, 40.01, 60, 500];
  const build = (r, housing) => E.houseDayBuild({ housing }, N, r * N);
  const out = { on: E.T1874_SLACK_LINE === true, line: typeof E.t1874Line === 'function', rows: R.map((r) => [r, build(r, 0)]), full: build(32.5, N * 1.15) };
  process.stdout.write('\n' + JSON.stringify(out)); process.exit(0);
}

const run = (file, on) => {
  const env = Object.assign({}, process.env); delete env.T1874_SLACK_LINE; delete env.T1437_READS; delete env.T1452_READS;
  if (on) env.T1874_SLACK_LINE = '1';
  const r = spawnSync(process.execPath, [__filename, '--unit', file], { env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const last = String(r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(last); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};
let fail = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) fail++; };
const MAX = 100 * 0.06;   // N × HOUSE_BUILD_MAX
const step = (r) => MAX * (r > 40 ? 1.0 : (r > 25 ? 0.5 : 0.15));
const near = (a, b) => Math.abs(a - b) < 1e-9;
const get = (o, r) => { const x = (o.rows || []).find((q) => q[0] === r); return x ? x[1] : NaN; };

function check(file, tag) {
  const off = run(file, false), on = run(file, true);
  if (off.err || on.err) { ok(false, `${tag} 아이 실패 ${off.err || on.err}`); return; }
  ok(off.on === false && off.rows.every(([r, b]) => near(b, step(r))), `${tag} ㉠ 끔 = 종전 계단(r ${off.rows.map((q) => q[0]).join(' · ')} → ${off.rows.map((q) => q[1].toFixed(3)).join(' · ')})`);
  const j25 = Math.abs(get(on, 25.01) - get(on, 24.99)), j40 = Math.abs(get(on, 40.01) - get(on, 39.99));
  ok(on.on === true && on.line && j25 <= MAX * 1e-3 && j40 <= MAX * 1e-3, `${tag} ㉡ 켬 · 문턱 ± 0.01 차 25: ${j25.toFixed(4)} · 40: ${j40.toFixed(4)}(끔 ${(Math.abs(step(25.01) - step(24.99))).toFixed(2)} · ${(Math.abs(step(40.01) - step(39.99))).toFixed(2)} · 한도 ${(MAX * 1e-3).toFixed(4)})`);
  ok([0, 10, 60, 500].every((r) => near(get(on, r), step(r))), `${tag} ㉢ 켬 · 양 끝 = 종전(r 0 · 10 · 60 · 500)`);
  const ys = on.rows.map((q) => q[1]); const mono = ys.every((y, i) => i === 0 || y >= ys[i - 1] - 1e-12);
  ok(on.line && near(get(on, 32.5), MAX * 0.575) && mono, `${tag} ㉣ 켬 · 사이 곧은 선(r 32.5 → ${(get(on, 32.5) / MAX).toFixed(4)} · 늘 오름 ${mono})`);
  ok(on.full === 0 && off.full === 0, `${tag} ㉤ 주거가 목표에 닿으면 0(켬 ${on.full} · 끔 ${off.full})`);
}

check(F_E, '정본');

// ── 미끼 — 바꾼 자리 정확히 1곳 ──
{
  const src = fs.readFileSync(F_E, 'utf8');
  const n = src.split(BAIT_FROM).length - 1;
  if (n !== 1) ok(false, `되돌림 사본을 못 만듦 — 고칠 줄이 ${n}곳(1이어야)`);
  else {
    const bait = path.join(ROOT, 'sim', `.t1874-bait-${process.pid}.js`);
    try {
      fs.writeFileSync(bait, src.replace(BAIT_FROM, BAIT_TO));
      const on = run(bait, true);
      const j25 = Math.abs(get(on, 25.01) - get(on, 24.99));
      ok(!(j25 <= MAX * 1e-3), `미끼 · 바꾼 자리 1곳(곧은 선 → 계단) → ㉡ 빨강(25 차 ${isFinite(j25) ? j25.toFixed(3) : j25})`);
    } finally { try { fs.unlinkSync(bait); } catch (e) {} }
  }
}

console.log(fail ? `✗ ${fail}` : '✓ 다 초록');
process.exit(fail ? 1 : 0);
