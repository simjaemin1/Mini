// (@regress 없음 · T2222 · 값 무변) 존 preload — 5초마다 철 훑기 기록(`_t2222Z` · 개체 수)을 HOOK22_OUT 에 쓴다.
'use strict';
const fs = require('fs');
const OUT = process.env.HOOK22_OUT || '/tmp/hook22.json';
const rows = []; let last = null;
setInterval(() => {
  try {
    const k = Object.keys(require.cache).find((f) => /[\\/]server[\\/]zone\.js$/.test(f)); if (!k) return;
    const ex = require.cache[k].exports; if (!ex || !ex.__testBind) return;
    const B = ex.__testBind(); const z = B._t2222Z; if (!z) return;
    const s = JSON.stringify(z); if (s === last) return; last = s;
    rows.push(Object.assign({ t: Math.round(process.uptime()) }, z));
    fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  } catch (e) {}
}, 5000).unref();
