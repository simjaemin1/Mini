// T2241 — 서버 기준선 판(존 아이) 마을 날 관찰기(읽기만 · 값 무변). NODE_OPTIONS --require.
//   ① economy-sim.js 메모리 안 글자 한 줄: 행복 떠남(T1205) 한 사람이 나갈 때 그 사람 직업 · 나이를 전역 Map(마을 칸 밖)에 적음(값 무변)
//   ② econ 날이 바뀔 때마다 마을마다 한 줄 → `T2241_OBS`.<pid>.json
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2241_OBS; if (!OUT) return;
const A = 'v._emigAccum -= 1; _t1205Out++;';
const B = '{ const __W = globalThis.__t2241W; if (__W) { let __o = __W.get(v); if (!__o) { __o = {}; __W.set(v, __o); } const __k = p.currentJob + \'@\' + Math.floor(p.age || 0); __o[__k] = (__o[__k] || 0) + 1; } } ' + A;
globalThis.__t2241W = new Map();
let hit = 0; const oc = Module.prototype._compile;
Module.prototype._compile = function (src, fn) {
  if (/sim[\/\\]economy-sim\.js$/.test(fn)) { if (src.split(A).length === 2) { src = src.replace(A, B); hit++; } else hit = -1; }
  return oc.call(this, src, fn);
};
const ROOT = path.join(__dirname, '..', '..');
let V = null, ES = null, last = -1; const D = {};
const r1 = (x) => Math.round((+x || 0) * 10) / 10, r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
const COLS = ['N', 'housing', 'mapBeds', 'wood', 'stone', 'pebble', 'food', 'h', 'hGoods', 'hEq', 'hBurden', 'terr', 'emig', 'lj', 'fa', 'fuel1283', 'house1283', 'houseShort1283', 'out', 'jobs', 'woodProd', 'cnt', 'leis', 'fg', 'idle', 'trading', 'lux', 'kSlot', 'kProd', 'kFuel', 'K', 'logi', 'gated', 'woodCapLand', 'woodImpEMA'];
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return; last = ed;
    const row = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; const s = v.storage || {}, L = v.lastStats || {}, c = v.counts || {};
      const ns = v.npcs || []; const jobs = {}; for (const n of ns) jobs[n.currentJob] = (jobs[n.currentJob] || 0) + 1;
      row[vil.name] = [ns.length, r1(v.housing), v._mapBeds == null ? null : r1(v._mapBeds), r1(s.wood), r1(s.stone), r1(s.pebble), r1(ES && ES.totalFoodEquivalent ? ES.totalFoodEquivalent(v) : 0),
        r3(L.happiness), r3(L.happinessGoods), r3(L.happinessEq), r3(L.happinessBurden), L.terrCells || 0, v._emigTot || 0, jobs.lumberjack || 0, jobs.farmer || 0,
        r1(v._t1283Fuel), r1(v._t1283House), r1(v._t1283HouseShort), globalThis.__t2241W.get(v) || null, jobs, r1(v.dailyProductionBuf && v.dailyProductionBuf.wood), c.lumberjack || 0, r3(L.leisure), L.foodGroups || 0, r3(v._idleFrac), v._tradingN || 0, r3(L.happinessLux), v._kDbg ? v._kDbg.slot : null, v._kDbg ? v._kDbg.prod : null, v._kDbg ? v._kDbg.fuel : null, v._dpDebug ? v._dpDebug.K : null, v._dpDebug ? v._dpDebug.logi : null, v._dpDebug ? (v._dpDebug.gated ? 1 : 0) : null, r3(v.land && v.land.wood), r3(v._woodImportEMA)];
      globalThis.__t2241W.delete(v); }
    D[ed] = row;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: COLS, hit, days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', dump);
