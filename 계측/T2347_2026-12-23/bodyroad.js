'use strict';
// 길 도장을 종류 × 길의 날로 센다(읽기) · CUT=1 이면 마을 몸(주민 · 사냥꾼) 도장을 안 찍는다
if (process.env.T577_OUT && require('worker_threads').isMainThread) {
  const fs = require('fs'), R = require('/home/user/Mini/server/roads'), base = R.stampEntityPx, S = R._S, C = {}; let d0 = null;
  R.stampEntityPx = function (e, x, y) {
    if (S.ready && e) { const k = ((y / 32) | 0) * S.cellsW + ((x / 32) | 0), kd = !e.isNpc ? 'nonnpc' : e.simVillageId != null ? 'vil' : 'other';
      if (e._rdK !== k) { if (d0 === null) d0 = S.lastDay; const d = S.lastDay - d0; (C[d] || (C[d] = {}))[kd] = (C[d][kd] || 0) + 1; if (kd === 'vil' && process.env.CUT === '1') { e._rdK = k; return; } } }
    return base.apply(this, arguments); };
  process.on('exit', () => fs.writeFileSync(process.env.T577_OUT + '.stamp.json', JSON.stringify(C)));
}
