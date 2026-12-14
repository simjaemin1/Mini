'use strict';
// (@regress 없음 — T2091 · 계측 프리로드 · 제품 글자 0) econ 모듈 글자를 메모리 안에서만 바꾼다(★NODE_OPTIONS 맨 앞에 실을 것 — 뒤에 두면 econ 이 먼저 실려 안 걸림).
//   T2091_ECON_OFF=1  — `sim/economy-sim.js` 의 `const T1518_FUEL_COLD = (… === '1');` 를 `false` 로 = econ 줄 넷(5585 · 8769 · 9108 · 9367) 끔 · 존 · body · villages 쪽 손잡이는 env 그대로
//   T2091_HEALTH_OFF=1 — 133 줄 땔감 건강 항(`stats.health += (v._fuelCov - 1) * FUEL_HEALTH_W`)을 안 세움
//   바꾼 자리 수는 stderr `T2091_HOOK <파일> econ=<n> health=<n>` · T2091_HOOK_LOG 파일에도
const Module = require('module'), fs = require('fs');
const EOFF = process.env.T2091_ECON_OFF === '1', HOFF = process.env.T2091_HEALTH_OFF === '1';
if (!EOFF && !HOFF) return;
const A = "const T1518_FUEL_COLD = (typeof process !== 'undefined' && process.env && process.env.T1518_FUEL_COLD === '1');";
const H = "if (v._fuelCov !== undefined && v._fuelCov < 1) stats.health += (v._fuelCov - 1) * FUEL_HEALTH_W;";
const orig = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/[\/\\]sim[\/\\]economy-sim\.js$/.test(filename)) {
    let e = 0, h = 0;
    if (EOFF) { const n = content.split(A).length - 1; if (n) { content = content.split(A).join('const T1518_FUEL_COLD = false;'); e = n; } }
    if (HOFF) { const n = content.split(H).length - 1; if (n) { content = content.split(H).join('if (false) stats.health += 0;'); h = n; } }
    const msg = `T2091_HOOK ${filename} econ=${e} health=${h} pid=${process.pid} argv=${process.argv[1]}\n`;
    try { process.stderr.write(msg); if (process.env.T2091_HOOK_LOG) fs.appendFileSync(process.env.T2091_HOOK_LOG, msg); } catch (x) {}
  }
  return orig.call(this, content, filename);
};
