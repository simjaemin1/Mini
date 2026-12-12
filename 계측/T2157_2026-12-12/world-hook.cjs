// T2157 — 서버 기준선 판 마을 날 관찰기(T2147 obs-hook + 곳간 도구 · 화덕 세기 · 전사 · 달)(값 무변 · 읽기만). NODE_OPTIONS --require 로 존 아이에.
//   econ 날이 바뀔 때마다 마을마다 [사람 · 굶어 죽음 누계 · 식량 등가 · 한랭 스트레스 · 건강 · 행복 · 낮 기온 · 땔감 · 옷] → `T2157_OBS`.<pid>.json
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2157_OBS; if (!OUT) return;
let V = null, ES = null, CR = null, last = -1; const D = {};
const r2 = (x) => Math.round((+x || 0) * 100) / 100;
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!CR) { const k = path.join(ROOT, 'server', 'crops.js'); if (require.cache[k]) CR = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    let day = null; for (const vil of st.byDbId.values()) { if (vil.econ && vil.econ._tempDay != null) { day = 1; break; } }
    const w = st.world || (st.econWorld) || null;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue;
      const s = v.storage || {};
      row[vil.name] = [v.npcs ? v.npcs.length : 0, v._fdDeadTot || 0, r2(ES && ES.totalFoodEquivalent ? ES.totalFoodEquivalent(v) : 0), r2(v._coldStress), r2(v.lastStats && v.lastStats.health), r2(v.lastStats && v.lastStats.happiness), r2(v._tempDay), r2(s.firewood), r2(s.clothes), r2(s.grain), r2(s.tool), (V.t1518HearthF ? r2(V.t1518HearthF({ simVillageId: vil.dbId })) : null), +v._warDeadTot || 0]; }
    row._mo = CR && CR.monthOf ? CR.monthOf(ed) : null;
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D.err = String(e && e.message); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: ['N', 'fdTot', 'food', 'coldS', 'health', 'happy', 'tDay', 'wood', 'clothes', 'grain', 'tool', 'hearthF', 'warDead'], days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
