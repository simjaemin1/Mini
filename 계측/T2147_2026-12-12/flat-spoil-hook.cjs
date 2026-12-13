// T2147 갈래 판(계측 · 제품 0): 상함 노출 `spoil.dayExposure` 를 기온과 무관한 하루 1 로(종전 "날씨를 못 물으면 1.0/일" 그 값).
//   NODE_OPTIONS 맨 앞에. 켬 ↔ 끔 두 팔 다 이 훅으로 돌려, 굶음이 상함 기온 사슬인지 가른다.
'use strict';
const Module = require('module'), path = require('path'), _c = Module.prototype._compile;
const F = path.join(__dirname, '..', '..', 'server', 'spoil.js'), A = 'function dayExposure(day, elevKm, damp) {';
let n = 0;
Module.prototype._compile = function (content, filename) {
  if (filename === F && content.includes(A)) { content = content.replace(A, A + ' return 1;'); n++; if (process.env.T2147_OBS) try { require('fs').writeFileSync(process.env.T2147_OBS + '.flat.' + process.pid, 'patched ' + n); } catch (e) {} }
  return _c.call(this, content, filename);
};
