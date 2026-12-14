// T2002 덧 관찰기 — 존 아이에서 30초마다 마을 쪽 낡음 셈(`villages.t1438Stat`) · 존 쪽 T2002 DB 길 셈을 파일에 쓴다
const fs = require('fs'), path = require('path');
const OUT = process.env.T2002_OBS_DIR || '/root/t2002/obs';
let V = null, Z = null;
const t = setInterval(() => {
  try {
    if (!V) { const k = Object.keys(require.cache).find((f) => f.endsWith(path.join('server', 'villages.js'))); if (k) V = require.cache[k].exports; }
    if (!V || !V.t1438Stat) return;
    const s = V.t1438Stat(); if (!s) return;
    let day = null; try { day = V.state && V.state.day; } catch (e) {}
    fs.writeFileSync(path.join(OUT, 'stat-' + process.pid + '.json'), JSON.stringify({ at: Date.now(), day, s }));
  } catch (e) {}
}, 30000);
if (t.unref) t.unref();
