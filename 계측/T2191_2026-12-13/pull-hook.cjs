// T2191 덧 갈라 보기: "당김만 끈 팔" — v2 tickSubsistence 의 나무 당김만 건너뛰고(메모리 안 글자 덧) 목표 · 값은 종전 0.05 를 읽는다.
// NODE_OPTIONS 맨 앞(--require) · env T2191_PULL_ONLY=1 일 때만. 바꾼 파일 이름을 T2191_PULL_LOG 에 적는다(걸렸는지 첫 날에 확인).
if (process.env.T2191_PULL_ONLY === '1') {
  const M = require('module'), fs = require('fs'), c0 = M.prototype._compile;
  const A = "if (r === 'wood' && v1.T1725_WOOD_NEED) continue;";
  M.prototype._compile = function (src, file) {
    if (/economy-sim-v2\.js$/.test(file) && src.includes(A)) {
      src = src.replace(A, "if (r === 'wood') continue;");
      try { fs.appendFileSync(process.env.T2191_PULL_LOG || '/dev/shm/t2191/pull.log', process.pid + ' ' + file + '\n'); } catch (e) {}
    }
    return c0.call(this, src, file);
  };
}
