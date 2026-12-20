// T2313 — 몸 판(존 아이) 전쟁 셈 관찰기(읽기만 · 값 무변). NODE_OPTIONS --require.
//   econ 날이 바뀔 때마다 world._warStats 의 수 칸(log 뺌 · 누계 · 저장되는 칸이라 마디를 넘어 이어짐) + 지금 도는 전쟁 수 → `T2313_WAR`.<pid>.json
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const OUT = process.env.T2313_WAR; if (!OUT) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, last = -1; const D = {};
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); const w = st && st.world; if (!w) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const s = w._warStats || {}, row = {};
    for (const k of Object.keys(s)) { const v = s[k]; if (typeof v === 'number') row[k] = v; else if (k === 'byCasus' && v && typeof v === 'object') row.byCasus = Object.assign({}, v); }
    row.live = Array.isArray(w._warWars) ? w._warWars.length : (w._warWars && typeof w._warWars === 'object' ? Object.keys(w._warWars).length : 0);
    D[ed] = row;
    if (ed % 10 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
