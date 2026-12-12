// (러너 밖 · T2172 · 메모리 안 글자 바꿈 — 정본 파일 무접촉) "앞" 팔: server/trade.js 를 고치기 전 글자(T2172_OLD_TRADE 파일 · origin/main 사본)로 싣는다
'use strict';
const Module = require('module'), path = require('path'), fs = require('fs');
const OLD = fs.readFileSync(process.env.T2172_OLD_TRADE, 'utf8');
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (fn.endsWith(path.sep + 'server' + path.sep + 'trade.js')) { src = OLD; try { fs.appendFileSync(process.env.T2060_HOOK_LOG || '/tmp/hook172.log', `trade.js 옛 글자 ${OLD.length}\n`); } catch (e) {} }
  return orig.call(this, src, fn);
};
