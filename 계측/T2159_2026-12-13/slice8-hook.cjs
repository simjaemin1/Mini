// T2159 계측(제품 0): routedbg ⑧ 재개형 감사를 "몫 1 ms 벽시계"로 돌려 끝 줄 고치기 끊김을 실제 세계 전 쌍에 걸게 한다(메모리 안 글자 바꿈)
const Module = require('module'), fs = require('fs'), path = require('path');
const A = 'b.ccx * SZ + SZ / 2, b.ccy * SZ + SZ / 2, 0, bud);';
const B = 'b.ccx * SZ + SZ / 2, b.ccy * SZ + SZ / 2, bud, 0);';
const C = "out.resume = { n, mismatch: bad, first, budget: bud, slices, maxSlices };";
const Cn = "out.resume = { n, mismatch: bad, first, budget: bud, slices, maxSlices, t2159: Object.assign({}, _t2159S) }; try { require('fs').appendFileSync('/root/t2159/slice8.jsonl', JSON.stringify({ n, bad, first, syBad, syFirst, t2159: _t2159S }) + '\\n'); } catch (e) {}";
const orig = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file.endsWith(path.join('server', 'villages.js')) && src.includes(A)) {
    src = src.split(A).join(B).split(C).join(Cn);
    try { fs.appendFileSync('/root/t2159/slice8.jsonl', JSON.stringify({ hooked: file, pid: process.pid }) + '\n'); } catch (e) {}
  }
  return orig.call(this, src, file);
};
