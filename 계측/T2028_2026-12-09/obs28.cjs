// T2028 덧 관찰기(제품 0 · 값 무변 · 메모리 안 글자 덧붙임): 낱 캐러밴 정산에서 되사 오는 짐(고른 품목 · 양 · 예산 · 굶음 · 도착지 먹을 것 곳간 · 글럿)과 집에 내린 짐을 적는다.
//   OBS28_OUT=<json> · OBS28_V="농촌18,..."(보낸 마을이 이 안일 때만) · 서버(SBC_HOOK=1 && T577_OUT) → OBS28_OUT.<pid>
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.OBS28_OUT) {
  const fs = require('fs'), Module = require('module');
  const OUT = process.env.OBS28_OUT + '.' + process.pid;
  const TV = new Set((process.env.OBS28_V || '농촌18,농촌10,농촌21,농촌12,어촌3').split(','));
  const hit = [0, 0, 0]; const S = [], H = [];
  const R = [
    ['c._returningAmt = _buy.qty;', 'c._returningAmt = _buy.qty; if (globalThis.__o28s) globalThis.__o28s(c, day, deliveredGive, returnRes, _buy, _budget, FOOD_CLASSES, _returnGluttedV2, v1);'],
    ["      c._returningRes = null;\n      c._returningAmt = 0;\n    }\n\n    c.state = 'inbound';", "      c._returningRes = null;\n      c._returningAmt = 0; if (globalThis.__o28s) globalThis.__o28s(c, day, deliveredGive, null, null, netCreditAfterArrival, FOOD_CLASSES, _returnGluttedV2, v1);\n    }\n\n    c.state = 'inbound';"],
    ["_homeDepositV2(c, c._returningRes, c._returningAmt * (1 - inboundLoss), 'ret');", "_homeDepositV2(c, c._returningRes, c._returningAmt * (1 - inboundLoss), 'ret'); if (globalThis.__o28h) globalThis.__o28h(c, c._returningRes, c._returningAmt * (1 - inboundLoss), day);"],
  ];
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) R.forEach(([a, b], i) => { if (src.indexOf(a) >= 0) { hit[i]++; src = src.replace(a, b); } });
    return _c.call(this, src, filename); };
  let curDay = 0;
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ hit, cols: { S: ['day', 'from', 'to', 'give', 'gaveAmt', 'depRet', 'ret', 'qty', 'cost', 'budget', 'crisis', 'fromFEdays', 'toFood{r:stock}', 'glutFood'], H: ['day', 'from', 'res', 'amt'] }, S, H })); } catch (e) {} };
  globalThis.__o28s = (c, day, dg, rr, buy, budget, FC, glut, v1) => {
    try { if (!c || !c.from || !TV.has(c.from.name)) return; curDay = day;
      const n = (c.from.npcs || []).length || 1; const fe = +v1.totalFoodEquivalent(c.from) || 0;
      const tf = {}; for (const r in FC) { const q = (c.to.storage && c.to.storage[r]) || 0; if (q > 0) tf[r] = +q.toFixed(1); }
      const gl = []; for (const r in FC) { try { if (glut(c.from, r)) gl.push(r); } catch (e) {} }
      S.push([day, c.from.name, c.to.name, c.giveRes, +(+dg || 0).toFixed(2), c.returnRes || null, rr, buy ? +buy.qty.toFixed(2) : 0, buy ? +buy.cost.toFixed(2) : 0, +(+budget || 0).toFixed(2), c.from.surplusEMA && c.from.surplusEMA.food < 0 ? 1 : 0, +(fe / n).toFixed(1), tf, gl]);
      if (S.length % 200 === 0) dump();
    } catch (e) { if (!globalThis.__e28) { globalThis.__e28 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } } };
  globalThis.__o28h = (c, res, amt, dd) => { try { if (c && c.from && TV.has(c.from.name)) H.push([dd, c.from.name, res, +(+amt || 0).toFixed(2)]); } catch (e) {} };
  process.on('exit', dump); setInterval(dump, 60000).unref();
}
