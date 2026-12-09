'use strict';
// T1975 메모리 안 글자 훅(제품 0 · 존 아이만 · 읽기만): economy-sim-v2 끝에 `_legRiskV2` 를 globalThis 로 내놓는 한 줄을 덧붙인다(부름 0 · 값 무변).
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const Module = require('module');
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) content = content + '\n;globalThis.__t1975Leg = _legRiskV2; globalThis.__t1975Esc = _escortOfV2; globalThis.__t1975Dist = (a, b) => v1.villageDist(a, b);\n';
  return _c.call(this, content, filename);
};
