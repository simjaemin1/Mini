#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-road-day-off.js — 길 하루 훅 하네스(test-road-day)의 **끔 판**을 CI 에 되돌린다 [T1553 · T1529 회부 4] ====================
//
// ★왜: T1529 가 `T1448_ROAD_GRID` 를 켬 기본으로 올리자 `test-road-day.js` 의 기본 판은 구역 행(켬) 갈래가 됐다. 끔(`T1448_ROAD_GRID=0` — 종전 칸 행)은 손으로
//   `env T1448_ROAD_GRID=0 node scripts/test-road-day.js`(34/34)만 돌았다. CI 분류표(`ci-class.js`)는 하네스 이름만 돌리고 env 줄을 못 받으므로 얇은 하네스로 대신한다.
// ★재는 것: test-road-day.js 를 **끔 env 를 건 자식 프로세스**로 돌려 ⓐ 종료 0 · 결과 줄 `N PASS / 0 FAIL`(N ≥ 30) ⓑ 자식이 실제로 끔 판이었다 —
//   자식이 제 env 를 찍은 줄(`T1448_ROAD_GRID=0`) + 본 하네스의 ② 줄이 칸 행(켬 판의 `N칸(구역 행 M)행` 글자 없음). 둘이 어긋나면 빨강 — 끔 env 가 안 가면(조용히 켬 판이 돌면)
//   이 하네스가 거짓 초록이 되기 때문이다.
// ★미끼: env 를 안 넘기는 사본(자식이 켬 판으로 돈다) → ⓑ 빨강(자식은 정상 종료 — 죽어서 빨강이 아니다).
// 실행: node scripts/test-road-day-off.js   (약 25초)
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const TARGET = path.join(__dirname, 'test-road-day.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// 자식 = test-road-day.js 를 -e 로 부르는 한 줄 — 첫 줄에 제 env 를 찍는다(`markerOnly` 면 거기서 끝 — 미끼가 빨리 끝나게)
function child(env, markerOnly) {
  const code = `console.log('[T1553 off-arm] T1448_ROAD_GRID=' + process.env.T1448_ROAD_GRID); ${markerOnly ? 'process.exit(0);' : ''} require(${JSON.stringify(TARGET)});`;
  const e = Object.assign({}, process.env); delete e.T1448_ROAD_GRID; Object.assign(e, env);
  const r = spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', timeout: 170000, maxBuffer: 64 << 20, killSignal: 'SIGKILL' });
  return { rc: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
const marker = (out) => (/\[T1553 off-arm\] T1448_ROAD_GRID=(\S*)/.exec(out) || [])[1];
const isOffArm = (R) => R.rc === 0 && marker(R.out) === '0' && !/\d+칸\(구역 행 \d+\)행/.test(R.out);   // 끔 env 가 갔고 · 켬 판 글자가 없다

(() => {
  console.log('\n=== T1553 — test-road-day 끔 판(T1448_ROAD_GRID=0) ===');
  const R = child({ T1448_ROAD_GRID: '0' }, false);
  const m = /결과: (\d+) PASS \/ (\d+) FAIL/.exec(R.out) || [];
  ok(R.rc === 0 && +m[1] >= 30 && +m[2] === 0, "ⓐ 끔 env 자식이 정상 종료 · 결과 `N PASS / 0 FAIL`(N ≥ 30 — 자명 통과 금지)", `rc ${R.rc} · ${m[1]} PASS / ${m[2]} FAIL`);
  ok(isOffArm(R) && /두 판의 `roads` 표가 같다/.test(R.out), "ⓑ ★자식이 실제로 끔 판이었다(자식 env `T1448_ROAD_GRID=0` · ② 줄에 켬 판 글자 `N칸(구역 행 M)행` 없음)", `env=${marker(R.out)}`);
  // 미끼 — env 를 안 넘기는 사본(자식이 켬 판으로 돈다)
  const B = child({}, true);
  ok(B.rc === 0 && marker(B.out) === 'undefined' && !isOffArm(B), "미끼 env 를 안 넘기는 사본(자식이 켬 판으로 돈다) → ⓑ 빨강(자식은 정상 종료)", `바꾼 자리 ${Object.keys({ T1448_ROAD_GRID: 1 }).length} · env=${marker(B.out)} · rc ${B.rc}`);
  console.log(`\n=== T1553 road-day-off: ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
