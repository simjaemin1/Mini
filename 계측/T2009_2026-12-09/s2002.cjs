// T2009 — zone 의 _t2002S(칸 묻기 · DB 읽기 · 메모 맞음 · 빗나감)를 1초마다 적음
const fs = require('fs');
const t0 = Date.now();
const OUT = '/tmp/t2009/fj/s2002-' + process.pid + '.json';
setInterval(() => {
  let rec;
  try {
    const m = process.mainModule && process.mainModule.exports;
    if (m && m.__t2002Bind) {
      const b = m.__t2002Bind();
      rec = { s: +((Date.now() - t0) / 1000).toFixed(1), on: b.T2002_ROOF_ANYWHERE, S: b._t2002S };
    } else {
      rec = { s: +((Date.now() - t0) / 1000).toFixed(1), nomain: (process.mainModule && process.mainModule.filename) || null, keys: Object.keys((process.mainModule && process.mainModule.exports) || {}) };
    }
  } catch (e) {
    rec = { err: String(e && e.stack) };
  }
  try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {}
}, 250).unref();
