// T2009 덧 관찰기 — 마을마다 "나무가 없어 못 고침" 번 수 · 곳간 나무 · 사람 − 잘 곳 · 광산1 날마다(사람 · 먹을 것 환산)
//   villages.js 를 메모리 안 글자로만 고친다(제품 파일 무변) · 30초마다 파일
const fs = require('fs'), path = require('path'), Module = require('module');
const OUT = process.env.T2009_OBS_DIR || '/root/t2009/obs';
const c0 = Module.prototype._compile;
let hit = 0;
Module.prototype._compile = function (src, file) {
  if (file.endsWith(path.join('server', 'villages.js'))) {
    const a = "function _t1438VilDay(vil) {\n  vil._t1438Used = 0;", b = "if (!(got > 0)) { _t1438V.noWood++; continue; }";
    if (src.split(a).length === 2 && src.split(b).length === 2) {
      src = src.replace(a, a + " vil._t2009d = (vil._t2009d || 0) + 1; try { global.__t2009Day && global.__t2009Day(vil); } catch (e) {}");
      src = src.replace(b, "if (!(got > 0)) { _t1438V.noWood++; vil._t2009nw = (vil._t2009nw || 0) + 1; continue; }");
      hit = 1;
    } else hit = -1;
    fs.writeFileSync(path.join(OUT, 'hook-' + process.pid + '.txt'), 'hit ' + hit + '\n');
  }
  return c0.call(this, src, file);
};
let E = null; const S = new Map(), M1 = [];
global.__t2009Day = (vil) => {
  if (!E) { const k = Object.keys(require.cache).find((f) => f.endsWith(path.join('sim', 'economy-sim.js'))); if (k) E = require.cache[k].exports; }
  const pop = (vil.econ && vil.econ.npcs && vil.econ.npcs.length) || 0, st = (vil.econ && vil.econ.storage) || {};
  const food = E && E.totalFoodEquivalent ? +E.totalFoodEquivalent(vil.econ).toFixed(1) : null;
  const beds = (vil._houseCells || []).length * 6;
  S.set(vil.name, { d: vil._t2009d, nw: vil._t2009nw || 0, wood: +(st.wood || 0).toFixed(1), pop, beds, houses: (vil._houseCells || []).length, food });
  if (vil.name === '광산1') M1.push([vil._t2009d, pop, food, +(st.wood || 0).toFixed(1), vil._t2009nw || 0]);
};
const t = setInterval(() => { try { if (S.size) fs.writeFileSync(path.join(OUT, 'vil-' + process.pid + '.json'), JSON.stringify({ at: Date.now(), vil: Object.fromEntries(S), m1: M1 })); } catch (e) {} }, 20000);
if (t.unref) t.unref();
process.on('exit', () => { try { if (S.size) fs.writeFileSync(path.join(OUT, 'vil-' + process.pid + '.json'), JSON.stringify({ at: Date.now(), end: 1, vil: Object.fromEntries(S), m1: M1 })); } catch (e) {} });
