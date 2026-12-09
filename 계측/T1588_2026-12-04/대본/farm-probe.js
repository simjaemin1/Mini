// (제품 무변 · 읽기만) T1588 판 계측 — 사냥으로 곳간에 든 몫 · 밭에서 거둔 몫을 날마다 누계로 적는다. --require 로만 싣는다(존 아이에서만).
//   사냥 = econ.huntToGranary 'meat' 반환 합(econ 고기 단위 = 사람 하루 · 세금 앞) · 가죽 따위 낱개는 huntOther 에 따로
//   밭   = (켬 T368 갈래) 마을 econ `_t368FoodTot` 합(식량등가 · 곳간 유입 시점) + (T368 끔 · 추상 갈래) harvestToGranary 반환 합 `farmAbs`
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1588_FH_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.join(__dirname, '..', '..', '..'), VF = path.join(ROOT, 'server', 'villages.js'), EF = path.join(ROOT, 'sim', 'economy-sim.js');
const OUT = process.env.T1588_FH_OUT; try { fs.unlinkSync(OUT); } catch (e) {}
const C = { huntMeat: 0, huntOther: 0, farmAbs: 0, farmHarvests: 0 };
let curDay = -1, last = null;
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) { const _c = m._compile; m._compile = function (src, fn) { if (src.indexOf('__t1588v') < 0) src += '\n;module.exports.__t1588v = function () { return state; };\n'; return _c.call(this, src, fn); }; }
  const r = _p(m, filename);
  if (filename === EF) {
    const E = m.exports;
    if (typeof E.huntToGranary === 'function') { const h0 = E.huntToGranary; E.huntToGranary = function (v, item, units) { const g = h0.apply(this, arguments); if (g > 0) { if (item === 'meat') C.huntMeat += g; else C.huntOther += g; } return g; }; }
    if (typeof E.harvestToGranary === 'function') { const f0 = E.harvestToGranary; E.harvestToGranary = function (v, n, mul, crop, ev) { const g = f0.apply(this, arguments); C.farmHarvests += (ev > 0 ? ev : 1); if (!(typeof crop === 'string' && crop)) C.farmAbs += g || 0; return g; }; }
  }
  if (filename === VF) {
    const g = m.exports.onGameTick;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try { const st = m.exports.__t1588v(), d = (st.world && st.world.day) | 0; if (st.ready && d !== curDay) { if (curDay >= 0) emit(st, curDay); curDay = d; } } catch (e) {}
      return out;
    };
    function emit(st, day) {
      let farmCred = 0, cred = 0, hv = 0; for (const vil of (st.villages || [])) { const e = vil.econ; if (!e) continue; farmCred += e._t368FoodTot || 0; cred += e._t368CredTot || 0; hv += e._t100HarvestN || 0; }
      fs.appendFileSync(OUT, JSON.stringify({ d: day, huntMeat: +C.huntMeat.toFixed(2), huntOther: +C.huntOther.toFixed(2), farmCred: +farmCred.toFixed(2), farmAbs: +C.farmAbs.toFixed(2), farmUnits: +cred.toFixed(2), farmN: hv, harvestCalls: C.farmHarvests }) + '\n');
    }
  }
  return r;
};
