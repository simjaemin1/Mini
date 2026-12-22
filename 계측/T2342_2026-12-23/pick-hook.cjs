'use strict';
// @harness-only  T2342 그림용(읽기만): 마을 몸이 따는 문을 불러 빈손인 칸을 줄로 적는다(PICK42=<파일>) — 어디에 손님을 세울지 고르는 데 씀
const fs = require('fs'), Module = require('module'), OUT = process.env.PICK42;
if (!OUT || !/server[\\/]zone\.js$/.test(String(process.argv[1] || '')) || !require('worker_threads').isMainThread) return;
let done = false; const L = Module._load;
Module._load = function (req, parent) {
  const X = L.apply(this, arguments);
  if (!done && /villages(\.js)?$/.test(String(req)) && X && typeof X.init === 'function') { done = true; const i0 = X.init;
    X.init = function (deps) { const f = deps.t347PickAt; deps.t347PickAt = function (cx, cy) { const r = f.apply(this, arguments); fs.appendFileSync(OUT, `${r ? 1 : 0} ${cx} ${cy}\n`); return r; }; return i0.apply(this, arguments); }; }
  return X;
};
