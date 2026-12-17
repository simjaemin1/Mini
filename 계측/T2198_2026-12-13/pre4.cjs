// pre4.cjs — T2198 예비 판: villages.js 를 메모리 안 글자로 ④ 앞(3809f1a8e) 꼴로 되돌림(채움 문에서 `_t1422J` 를 안 비움) · 존만
const fs = require('fs'); const Module = require('module'); const OUT = process.env.DOOR_OUT;
if (/zone\.js$/.test(String(process.argv[1] || '')) && require('worker_threads').isMainThread) {
  const A = 'S.site = null; npc._t1422J = null; _lifeGoHome(npc, \'휴식\');', B = 'S.site = null; _lifeGoHome(npc, \'휴식\');';
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (src, fn) { if (/[\\/]server[\\/]villages\.js$/.test(fn)) { const n = src.split(A).length - 1; src = src.split(A).join(B); fs.appendFileSync(OUT, JSON.stringify({ pre4: fn, n }) + '\n'); } return oc.call(this, src, fn); };
}
