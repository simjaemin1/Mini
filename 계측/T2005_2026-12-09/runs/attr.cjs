'use strict';
// T2005 읽는 자리 가르기(계측 · 제품 0): 자란 반경을 `_maxRPxG` 에만 두고, T2005_ATTR 이 고른 읽는 자리만 그 값을 읽게 글자를 바꾼다.
//   T2005_ATTR=jobs — 일터 반경 둘(돌 일 `_physicalStoneWork` · `_lifeJobSites`)
if (!process.env.T2005_ATTR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const Module = require('module'), fs = require('fs');
const c0 = Module.prototype._compile;
const REP = [
  ['if (r > (vil._maxRPx || 0)) { vil._maxRPx = r; _t2005Stat.grow++; }', 'if (r > (vil._maxRPxG || vil._maxRPx || 0)) { vil._maxRPxG = r; _t2005Stat.grow++; }'],
];
if (process.env.T2005_ATTR === 'jobs') REP.push(
  ['R = Math.max(vil._maxRPx || 800,800)+400;', 'R = Math.max((vil._maxRPxG || vil._maxRPx) || 800,800)+400;'],
  ['R = Math.max(vil._maxRPx || 800, 800) + 400;', 'R = Math.max((vil._maxRPxG || vil._maxRPx) || 800, 800) + 400;']);
Module.prototype._compile = function (src, file) {
  if (/[\\/]server[\\/]villages\.js$/.test(file)) {
    const hit = [];
    for (const [a, b] of REP) { const n = src.split(a).length - 1; hit.push(n); src = src.split(a).join(b); }
    fs.appendFileSync('/home/user/t2005/attr-' + process.env.T2005_ATTR + '.txt', file + ' ' + JSON.stringify(hit) + '\n');
  }
  return c0.call(this, src, file);
};
