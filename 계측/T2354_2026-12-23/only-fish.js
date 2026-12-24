// (T2354 자) 존에 싣는 갈고리 — 무는 종을 파일(`FISH_ONLY_FILE`)에 적힌 하나로 정한다. 무게 흩어짐 · 창 · 기다림은 제품 식 그대로.
'use strict';
const Module = require('module'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (process.env.FISH_ONLY_FILE && /server\/freshfish\.js$/.test(filename)) content += "\n{ const p0 = module.exports.pick; module.exports.pick = function () { let id = ''; try { id = require('fs').readFileSync(process.env.FISH_ONLY_FILE, 'utf8').trim(); } catch (e) {} return BY_ID.get(id) || p0.apply(this, arguments); }; }\n";
  return _c.call(this, content, filename);
};
