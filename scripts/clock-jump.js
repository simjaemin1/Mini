'use strict';
// (@regress 없음 — 러너 밖 · T2104 프리로드 · 제품 무변)
// === scripts/clock-jump.js — 도는 프로세스의 벽시계를 판 도중에 뛰게 한다(노트북을 덮었다 연 꼴 중 "벽시계만 뜀") ============
//   정본은 `lib-phase.jump` 한 자리(이 파일은 env 를 읽어 부르기만 — 사본 0 · lint ⑯b).
//   `T2104_JUMP_FILE=<파일>` 을 주면 0.25초마다 그 파일을 읽어(안의 수 = 지금까지 뛴 ms 합) 모자란 만큼 `add` 한다 — 하네스가 파일에 수를 쓰면 뛴다.
//   가상 시계 판(`T745_VCLOCK=1`)은 안 건다.
const F = process.env.T2104_JUMP_FILE;
if (F && process.env.T745_VCLOCK !== '1') {
  const J = require('./lib-phase').jump(), fs = require('fs');
  const chk = () => { let v = NaN; try { v = parseFloat(fs.readFileSync(F, 'utf8')); } catch (e) {} if (Number.isFinite(v) && v !== J.off()) { const d = v - J.off(); J.add(d); console.log(`T2104J jump ${d} ms · 합 ${J.off()}`); } };
  const t = setInterval(chk, 250);
  if (t.unref) t.unref();
  // ★[T2120] 멈춘(SIGSTOP) 사이에 쓴 뜀은 깬 첫 `Date.now()` 에서 읽는다 — 깬 첫 틱이 "멈춤 + 뜀"을 한 번에 보게(맥을 덮고 잔 밤 꼴 ㉢).
  //   단조 시계(`performance.now`)로 앞 부름과 1초 넘게 떨어졌을 때만 파일을 읽는다(평시 부름은 그대로).
  const { performance: P } = require('perf_hooks'), n0 = Date.now; let lp = P.now();
  Date.now = () => { const p = P.now(); if (p - lp > 1000) { lp = p; chk(); } else lp = p; return n0(); };
}
