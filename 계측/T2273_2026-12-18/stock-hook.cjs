// T2273 — 밭 세계 판(존 아이) 마을 곳간 작물 · 씨 날 관찰기(읽기만 · 값 무변). NODE_OPTIONS --require.
//   econ 날이 바뀔 때마다 마을마다: [사람, 먹을 것 합(fe), {작물: 낱개}, {씨: 단위}, 거둔 식량 누계 _t368FoodTot(fe), 씨로 꺼낸 kg 누계 _t2273Kg, kProd, 하루 먹는 양]
//   → `T2273_OBS`.<pid>.json(25날마다 · 끝날 때)
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const OUT = process.env.T2273_OBS; if (!OUT) return;
const ROOT = path.join(__dirname, '..', '..');
let V = null, ES = null, CR = null, last = -1; const D = {};
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!CR) { const k = path.join(ROOT, 'server', 'crops.js'); if (require.cache[k]) CR = require.cache[k].exports; }
    if (!V || !V.__t1551 || !ES || !CR) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const s = v.storage || {};
      const crop = {}, seed = {};
      for (const id of CR.T1201_BRONZE_SET) { if (s[id] > 0) crop[id] = r2(s[id]); const q = s[CR.seedOf(id)]; if (q > 0) seed[id] = r2(q); }
      row[vil.name] = [(v.npcs || []).length, r2(ES.totalFoodEquivalent(v)), crop, seed, r2(v._t368FoodTot), r2(vil._t2273Kg), v._kDbg ? v._kDbg.prod : null, ES.DAILY_FOOD_CONSUMPTION]; }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
