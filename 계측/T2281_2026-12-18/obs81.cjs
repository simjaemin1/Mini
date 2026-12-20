// T2281 마을-날 관찰기 — 제품 무변 · 날 360 부터 날마다 마을별 [N, 식량등가, 굶어누계, 늙어누계, 싸움누계, 모든죽음누계, 떠남누계, 끌려감누계] · 프로세스마다 OUT.b<첫 날>.json
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2281_OUT || '/tmp/t2281/obs';
let first = null, curDay = -1; const D = {};
const w = () => { if (first == null) return; try { fs.writeFileSync(OUT + '.b' + first + '.json', JSON.stringify({ first, last: curDay, D })); } catch (e) {} };
global.__t81Day = (V, d) => { if (d < 360) return; if (first == null) first = d; curDay = d; const E = global.__t81E || {}; const R = {};
  for (const v of V) { let fe = null; try { fe = E.totalFoodEquivalent(v); } catch (e) {}
    R[v.name] = [(v.npcs || []).length, fe == null ? null : Math.round(fe), v._fdDeadTot || 0, v._natDeadTot || 0, v._warDeadTot || 0, v._deadTot || 0, v._emigTot || 0, v._capOutTot || 0]; }
  D[d] = R; if (d % 10 === 0) w(); };
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) content += `\n;global.__t81E = { totalFoodEquivalent };\n`;
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __ld = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; global.__t81Day(state.world.villages, d); } } catch (e) { try { require('fs').writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } return r; }; }
`;
  return _c.call(this, content, filename);
};
process.on('exit', w);
