// (제품 무변 · 읽기만) T1632 판 계측 — T1588 farm-probe 를 이어받아 마을별 · 30날 창 칸을 더한다. --require 로만 싣는다(존 아이에서만).
//   날마다(fh.jsonl) : 사냥 고기(huntToGranary 'meat') · 밭 거둠(마을 econ `_t368FoodTot` 합) — T1588 과 같은 칸
//   마을별(<OUT>.vil.json · 창마다 덮어씀 · 끝날 = 마지막) : 인구 · 서 있는 몸 · 농부 몸 · 거둠 누계 · 밭 칸 · 굶어죽음 누계 · 몸-날 누계
//   창(<OUT>.win.jsonl) : T1632_WIN 날(기본 30)마다 + 마지막 날(T1632_LAST 기본 199) — 창 안 거둠 · 사냥 · 곳간 식량등가 · fd · CPU
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1632_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.join(__dirname, '..', '..', '..'), VF = path.join(ROOT, 'server', 'villages.js'), EF = path.join(ROOT, 'sim', 'economy-sim.js');
const OUT = process.env.T1632_OUT, WIN = parseInt(process.env.T1632_WIN || '30', 10) || 30, LAST = parseInt(process.env.T1632_LAST || '199', 10);
const FH = OUT + '.fh.jsonl', VJ = OUT + '.vil.json', WJ = OUT + '.win.jsonl';
for (const f of [FH, VJ, WJ]) { try { fs.unlinkSync(f); } catch (e) {} }
const C = { huntMeat: 0, huntOther: 0, farmAbs: 0, farmHarvests: 0 };
let curDay = -1, EC = null;
const cum = new Map();   // 마을 → {bodyDays, farmerDays, popDays, days}
const prev = { harv: 0, hunt: 0, fd: 0, cpu: null, day: -1 }; let cpu0 = null;
const cpuS = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6; };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) { const _c = m._compile; m._compile = function (src, fn) { if (src.indexOf('__t1632v') < 0) src += '\n;module.exports.__t1632v = function () { return state; };\n'; return _c.call(this, src, fn); }; }
  const r = _p(m, filename);
  if (filename === EF) {
    const E = m.exports; EC = E;
    if (typeof E.huntToGranary === 'function') { const h0 = E.huntToGranary; E.huntToGranary = function (v, item, units) { const g = h0.apply(this, arguments); if (g > 0) { if (item === 'meat') C.huntMeat += g; else C.huntOther += g; } return g; }; }
    if (typeof E.harvestToGranary === 'function') { const f0 = E.harvestToGranary; E.harvestToGranary = function (v, n, mul, crop, ev) { const g = f0.apply(this, arguments); C.farmHarvests += (ev > 0 ? ev : 1); if (!(typeof crop === 'string' && crop)) C.farmAbs += g || 0; return g; }; }
  }
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { const st = m.exports.__t1632v(), d = (st.world && st.world.day) | 0; if (st.ready && d !== curDay) { if (curDay >= 0) emit(st, curDay); curDay = d; } } catch (e) { try { fs.appendFileSync(OUT + '.err', String(e && e.stack || e) + '\n'); } catch (e2) {} }
      return out;
    };
    function emit(st, day) {
      const P = st.deps && st.deps.players, rows = []; let farmCred = 0, cred = 0, hv = 0, harvAll = 0, fdAll = 0, foodAll = 0;
      for (const vil of (st.villages || [])) {
        const e = vil.econ; if (!e) continue;
        farmCred += e._t368FoodTot || 0; cred += e._t368CredTot || 0; hv += e._t100HarvestN || 0;
        let bodies = 0, farmers = 0;
        if (P) for (const pid of (vil.npcPids || [])) { const p = P.get(pid); if (!p) continue; bodies++; if (p.simJob === 'farmer') farmers++; }
        const pop = (e.npcs && e.npcs.length) || 0, harv = e._t368FoodTot || 0, fd = e._fdDeadTot || 0;
        let fe = null; try { fe = EC && EC.storageFoodEquivalent ? EC.storageFoodEquivalent(e) : null; } catch (x) {}
        let c = cum.get(vil); if (!c) cum.set(vil, c = { bodyDays: 0, farmerDays: 0, popDays: 0, days: 0 });
        c.bodyDays += bodies; c.farmerDays += farmers; c.popDays += pop; c.days++;
        harvAll += harv; fdAll += fd; foodAll += fe || 0;
        rows.push({ id: vil.dbId, name: vil.name, pop, bodies, farmerBodies: farmers, econFarmers: (e.counts && e.counts.farmer) | 0, harvest: +harv.toFixed(1), fieldCrop: vil._crop ? vil._crop.size : null, fieldSet: vil._farmSet ? vil._farmSet.size : null, clearedByBody: vil._t1243Cl ? vil._t1243Cl.size : null,
          fd, granaryFE: fe == null ? null : +fe.toFixed(1), bodyDays: c.bodyDays, farmerBodyDays: c.farmerDays, popDays: c.popDays });
      }
      const cpu = cpuS(); if (cpu0 == null) cpu0 = { cpu, day };
      fs.appendFileSync(FH, JSON.stringify({ d: day, huntMeat: +C.huntMeat.toFixed(2), huntOther: +C.huntOther.toFixed(2), farmCred: +farmCred.toFixed(2), farmAbs: +C.farmAbs.toFixed(2), farmUnits: +cred.toFixed(2), farmN: hv, harvestCalls: C.farmHarvests, cpu: +cpu.toFixed(2) }) + '\n');
      if ((day > 0 && day % WIN === 0) || day === LAST) {
        const w = { d: day, harvestWin: +(harvAll - prev.harv).toFixed(1), huntWin: +(C.huntMeat - prev.hunt).toFixed(1), granaryFE: +foodAll.toFixed(1), fdWin: fdAll - prev.fd, fdCum: fdAll, pop: rows.reduce((a, r) => a + r.pop, 0), cpuSec: +cpu.toFixed(1), cpuPerDay: (day > cpu0.day) ? +((cpu - cpu0.cpu) / (day - cpu0.day)).toFixed(3) : null, winFrom: prev.day };
        prev.harv = harvAll; prev.hunt = C.huntMeat; prev.fd = fdAll; prev.day = day;
        fs.appendFileSync(WJ, JSON.stringify(w) + '\n');
        fs.writeFileSync(VJ, JSON.stringify({ day, capEnvSeenByZone: process.env.VILLAGE_NPC_CAP == null ? null : process.env.VILLAGE_NPC_CAP, maxBodies: rows.reduce((a, r) => Math.max(a, r.bodies), 0), cpuPerDay: w.cpuPerDay, cpuSec: w.cpuSec, villages: rows }));
      }
    }
  }
  return r;
};
