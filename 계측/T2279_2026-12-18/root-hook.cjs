// T2279 — 마을 날 사슬 관찰기(값 무변 · 읽기만). NODE_OPTIONS --require 로 존 아이에(서버 기준선 판 · t1308 마디 둘 다).
//   econ 날이 바뀔 때마다 마을마다 한 줄 → `T2279_OUT`.<pid>.json(25날마다 · exit)
//   출생 = 처음 보는 사람 객체(어느 마을에서도 본 적 없음) · 들어옴 = 다른 마을에서 본 객체 · 죽음 까닭 = 누계 칸 차 · 떠남 = `_emigTot` 차.
//   마디마다 존이 새로 떠 객체를 처음 본다 → 마디 첫 날(`seg0`)의 출생 · 들어옴은 쓰지 않는다(표가 거른다).
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2279_OUT; if (!OUT) return;
let V = null, ES = null, CR = null, last = -1, first = true;
const D = {}, ST = {}; const SEEN = new WeakMap();   // 사람 객체 → 마지막 본 마을 이름
const r3 = (x) => Math.round((+x || 0) * 1000) / 1000;
const COLS = ['N', 'born', 'arr', 'gone', 'dead', 'fd', 'nat', 'cold', 'war', 'wild', 'emig', 'food', 'foodDays', 'wood', 'firewood', 'hearthF', 'fuelCov', 'coldS', 'health', 'happy', 'housing', 'beds', 'b1641', 'q1641', 'K', 'dP', 'hungerT', 'healthT', 'happyT', 'gated', 'tDay', 'grain', 'tool', 'clothes', 'counts', 'kSlot', 'kProd', 'kFuel', 'woodImpEma', 'lj', 'woodImpCum', 'foodImpCum', 'woodExp'];
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!CR) { const k = path.join(ROOT, 'server', 'crops.js'); if (require.cache[k]) CR = require.cache[k].exports; }
    if (!V || !V.__t1551) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return;
    const row = {}; const DFC = (ES && ES.DAILY_FOOD_CONSUMPTION) || 1;
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue;
      const s = v.storage || {}, npcs = v.npcs || [];
      let born = 0, arr = 0; const prev = new Set();
      for (const p of npcs) { const w = SEEN.get(p); if (w === undefined) born++; else if (w !== vil.name) arr++; SEEN.set(p, vil.name); }
      const F = ES && ES.totalFoodEquivalent ? ES.totalFoodEquivalent(v) : 0, dd = v._dpDebug || {};
      row[vil.name] = [npcs.length, born, arr, 0, v._deadTot || 0, v._fdDeadTot || 0, v._natDeadTot || 0, v._coldDeadTot || 0, v._warDeadTot || 0, v._wildDeadTot || 0, v._emigTot || 0,
        r3(F), r3(npcs.length ? F / (npcs.length * DFC) : 0), r3(s.wood), r3(s.firewood), V.t1518HearthF ? r3(V.t1518HearthF({ simVillageId: vil.dbId })) : null, r3(v._fuelCov == null ? 1 : v._fuelCov), r3(v._coldStress),
        r3(v.lastStats && v.lastStats.health), r3(v.lastStats && v.lastStats.happiness), r3(v.housing), v._mapBeds === undefined ? null : r3(v._mapBeds), r3(v._t1641B), r3(v._t1641Q),
        dd.K == null ? null : dd.K, dd.dP == null ? null : dd.dP, dd.hunger == null ? null : dd.hunger, dd.health == null ? null : dd.health, dd.happy == null ? null : dd.happy, dd.gated ? 1 : 0,
        r3(v._tempDay), r3(s.grain), r3(s.tool), r3(s.clothes), Object.assign({}, v.counts || {}), v._kDbg ? v._kDbg.slot : null, v._kDbg ? v._kDbg.prod : null, v._kDbg ? v._kDbg.fuel : null, r3(v._woodImportEMA), (v.counts || {}).lumberjack || 0, r3(v.tradeStats && v.tradeStats.woodImported), r3(v.tradeStats && v.tradeStats.foodImported), r3(v.tradeStats && v.tradeStats.exportBy && v.tradeStats.exportBy.wood)];
      if (!ST[vil.name]) { const o = { dbId: vil.dbId }; for (const [k, x] of Object.entries(vil)) if (typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean') o['s.' + k] = x;
        for (const [k, x] of Object.entries(v)) if ((typeof x === 'number' || typeof x === 'string' || typeof x === 'boolean') && !/^_t\d/.test(k)) o['e.' + k] = x; if (v.land) for (const [k, x] of Object.entries(v.land)) if (typeof x === 'number') o['l.' + k] = x; o.day = ed; ST[vil.name] = o; }
    }
    row._mo = CR && CR.monthOf ? CR.monthOf(ed) : null; if (first) { row._seg0 = 1; first = false; }
    D[ed] = row; last = ed;
    if (ed % 25 === 0) dump();
  } catch (e) { D._err = String(e && e.stack || e).slice(0, 400); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ cols: COLS, st: ST, days: D })); } catch (e) {} }
setInterval(step, 250).unref(); process.on('exit', () => { step(); dump(); });
