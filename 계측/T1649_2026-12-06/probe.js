'use strict';
// T1649 할 일 1 탐침(읽기만 · 디스크 무변) — 150~199날 마을마다 날마다 tickDecay 머리(먹기 뒤 · 썩기 앞)에서
//   품목별 값표 꼴(_targetV2: base · e · target · sEff · physical · maxAdj · 값) · 곳간 · 그날 든 양(dailyProductionBuf) · 인구.
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.PR_OUT || '/tmp/t1649_raw.json', FROM = +(process.env.PR_FROM || 150), TO = +(process.env.PR_TO || 200);
const ITEMS = ['food', 'wheat', 'rice', 'barley', 'fish', 'meat', 'fruit', 'vegetable', 'mushroom', 'wood', 'salt', 'tool'];
const rows = []; const cargo = {}; let cargoN = 0;
globalThis.__co = function (r, n) { cargo[r] = (cargo[r] || 0) + n; cargoN++; };
const SIM2 = path.join('sim', 'economy-sim-v2.js'); const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('PROBE 자리 ' + n + '개: ' + tag); return c; } return c.replace(a, () => b); }
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM2)) {
    c = rep(c, 'function tickDecay(v) {\n', 'function tickDecay(v) {\n  globalThis.__td && globalThis.__td(v);\n', 'td');
    c = rep(c, '      a.v.storage[cand.res] -= N_units;', '      a.v.storage[cand.res] -= N_units; globalThis.__co && globalThis.__co(cand.res, N_units);', 'co1');
    c = rep(c, '        a.v.storage[_res2] -= _n2;', '        a.v.storage[_res2] -= _n2; globalThis.__co && globalThis.__co(_res2, _n2);', 'co2');
    c += '\nglobalThis.__V2={ctx:_targetCtxV2,target:_targetV2,price:_priceFromV2};\n';
  }
  return _c.call(this, c, f);
};
globalThis.__td = function (v) {
  const d = Math.floor((v._world && v._world.day) || 0); if (d < FROM || d >= TO) return;
  const X = globalThis.__V2; if (!X) return;
  try {
    const c2 = X.ctx(v); const it = {};
    for (const r of ITEMS) { const T = X.target(v, r, c2); if (!T) continue; it[r] = [T.base, T.e, T.target, T.sEff, T.physical, T.maxAdj, X.price(T), (v.dailyProductionBuf && v.dailyProductionBuf[r]) || 0, (v.storage && v.storage[r]) || 0]; }
    rows.push({ v: v.name, d, N: v.npcs.length, sf: v.surplusEMA ? v.surplusEMA.food : null, it });
  } catch (e) { rows.push({ v: v.name, d, err: String(e) }); }
};
process.on('exit', () => { fs.writeFileSync(OUT, JSON.stringify({ items: ITEMS, cols: ['base', 'e', 'target', 'sEff', 'physical', 'maxAdj', 'price', 'prod', 'storage'], rows, cargo, cargoN })); });
