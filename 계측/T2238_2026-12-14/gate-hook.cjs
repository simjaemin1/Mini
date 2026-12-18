// T2238 — 서버 기준선 판(존 아이) 마을 날 관찰기(읽기만 · 값 무변) · T2147 obs-hook 꼴. NODE_OPTIONS --require.
//   econ 날이 바뀔 때마다 마을마다 [사람 · 굶어 죽음 누계 · 식량 등가 · 출생 침상 막힘(_dpDebug.gated) · 침상 상한 · 나무꾼 · 농부 · 떠남 누계] → `T2238_OBS`.<pid>.json
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2238_OBS; if (!OUT) return;
let V = null, ES = null, last = -1; const D = {};
const r1 = (x) => Math.round((+x || 0) * 10) / 10;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue;
      const ns = v.npcs || []; let lj = 0, fa = 0; for (const n of ns) { if (n.currentJob === 'lumberjack') lj++; else if (n.currentJob === 'farmer') fa++; }
      const g = v._dpDebug ? (v._dpDebug.gated ? 1 : 0) : -1;
      let hc = null; try { if (ES && ES.t1373Hcap) { const h = ES.t1373Hcap(v); hc = isFinite(h) ? Math.round(h) : -1; } } catch (e) {}
      row[vil.name] = [ns.length, v._fdDeadTot || 0, r1(ES && ES.totalFoodEquivalent ? ES.totalFoodEquivalent(v) : 0), g, hc, lj, fa, v._emigTot || 0]; }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D.err = String(e && e.message); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: ['N', 'fdTot', 'food', 'gated', 'hcap', 'lj', 'fa', 'emig'], days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
