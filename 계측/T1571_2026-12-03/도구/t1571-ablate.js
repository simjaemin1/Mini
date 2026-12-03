'use strict';
// T1571 흔들림 판 — 켜진 날(T1571_NUDGE_DAY) 한 마을 통나무 −1 (가름용 · 제품 무변 · 프리로드로만)
const Module = require('module'), path = require('path');
const DAY = parseInt(process.env.T1571_NUDGE_DAY || '', 10);
if (!(DAY >= 0)) return;
const A = '  if (T1438_DECAY) { try { _t1438VilDay(vil); }';
const B = `  if (!globalThis.__t1438Nudge && state.world && (state.world.day | 0) >= ${DAY} && vil.econ && vil.econ.storage && vil.econ.storage.wood >= 1) { vil.econ.storage.wood -= 1; globalThis.__t1438Nudge = vil.name; console.error(\`[t1438-ablate] 날 \${state.world.day} \${vil.name} 통나무 −1\`); }\n` + A;
const _c = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (path.basename(fn) === 'villages.js' && fn.indexOf('/server/') >= 0) {
    const n = src.split(A).length - 1;
    if (n !== 1) { console.error(`[t1438-ablate] villages.js 자리 ${n}번 — 멈춤`); process.exit(5); }
    src = src.replace(A, () => B); console.error('[t1438-ablate] villages.js 바꿈');
  }
  return _c.call(this, src, fn);
};
