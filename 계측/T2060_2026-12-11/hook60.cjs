// (러너 밖 · T2060 · 메모리 안 글자 덧 — 정본 파일 무접촉) ZONE_TEST_INV 가 손님 처음 짐(통나무 · 돌 등)을 덮어쓰게 — 정본은 "없는 키만" 채운다
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs');
const NEEDLE = 'for (const k of Object.keys(_testInv)) if (!(k in inventory)) inventory[k] = _testInv[k];';
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (fn.endsWith(path.sep + 'server' + path.sep + 'zone.js')) {
    const n = src.split(NEEDLE).length - 1;
    src = src.split(NEEDLE).join('for (const k of Object.keys(_testInv)) inventory[k] = _testInv[k];');
    try { fs.appendFileSync(process.env.T2060_HOOK_LOG || '/tmp/hook60.log', `zone.js 바꾼 자리 ${n}\n`); } catch (e) {}
  }
  return orig.call(this, src, fn);
};
