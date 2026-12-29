'use strict';
// T2450 흉내 프리로드 — 물 찾기(goal 없는 찾기)만 칸마다 0.2 ms 더 걸리게(붐빈 상자가 물 조각을 굶긴 꼴). 찾기의 차례 · 답은 그대로, 걸린 시간만 늘어난다.
//   쓰는 법: NODE_OPTIONS="--require <이 파일>" node scripts/test-t2322-ladder-take.js   (옛 하네스 ④ 빨강 · 고친 하네스 초록)
const M = require('module'), oc = M.prototype._compile, A = '    pop(); const d = _pd, tx = _px, ty = _py; S.pops++;\n', hb = process.hrtime.bigint;
global.__t2450Spin = () => { const e = hb() + 200000n; while (hb() < e); };
M.prototype._compile = function (s, f) {
  if (/[\\/]server[\\/]zone\.js$/.test(f)) { if (s.split(A).length !== 2) { process.stderr.write('T2450 앵커 없음\n'); process.exit(3); } s = s.replace(A, A + '    if (!S.goal) __t2450Spin();\n'); }
  return oc.call(this, s, f);
};
