// 존에만 끼우는 귀(제품 글자 무변) — 쉼터 백필의 조각마다 ms · 마을마다 ms · 그 틱의 막힘(루프 빈틈)
'use strict';
if (/server[\\/]zone\.js$/.test(process.argv[1] || '') && process.env.EAR_OUT) {
  const fs = require('fs'), M = require('module'), path = require('path');
  const now = () => Number(process.hrtime.bigint()) / 1e6;
  const R = { vil: [], slice: [], gaps: [], cells: [] }; let t0 = now(), hit = false, began = false, done = false;
  const c0 = M.prototype.require;
  M.prototype.require = function (id) {
    const X = c0.apply(this, arguments);
    if (/(^|\/)villages(\.js)?$/.test(id) && X && X.ensureShelter && !X.__ear) {
      X.__ear = 1;
      const e0 = X.ensureShelter, i0 = X.init;
      X.ensureShelter = function (vid, a) { const s = now(), r = e0.call(this, vid, a); R.vil.push([vid, +(now() - s).toFixed(2)]); R.cells.push([vid, r && r.cell ? r.cell.cx : null, r && r.cell ? r.cell.cy : null]); return r; };
      X.init = function () {
        for (const o of arguments) if (o && typeof o.dayShelter === 'function') {
          const f = o.dayShelter;
          o.dayShelter = (d) => { const n = R.vil.length, s = now(), r = f(d); if (R.vil.length > n || r === 'retry') { R.slice.push(+(now() - s).toFixed(2)); hit = began = true; R.day = d; } if (began && r !== 'retry') hit = done = true; return r; };
        }
        return i0.apply(this, arguments);
      };
    }
    return X;
  };
  const tick = () => { const t = now(); if (hit) { R.gaps.push(+(t - t0).toFixed(1)); hit = false; if (done) { fs.writeFileSync(process.env.EAR_OUT, JSON.stringify(R)); process.exit(0); } } t0 = now(); setImmediate(tick); };
  setImmediate(tick);
}
