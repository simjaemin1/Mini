// T2131 곳간 0 마을-날(도구 · 옷 · 소금 · 나무) · 마을별 날 200 · 400 사람 — 제품 무변 · 끊지 않은 판(srun131 T2109_HOOK)용
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2131_Z; if (OUT) {
const Z = {}; const P = {}; let last = -1, first = null;
const w = () => { if (last < 0) return; try { fs.writeFileSync(OUT + (process.env.T2131_ZSEG && first != null ? '.b' + first : ''), JSON.stringify({ last, Z, P })); } catch (e) {} };
global.__t131Z = (V, d) => { if (first == null) first = d; last = d; const z = Z[d] = [0, 0, 0, 0, 0];
  for (const v of V) { const N = (v.npcs || []).length; if (!N) continue; z[4]++; const s = v.storage || {};
    if (((s.tool || 0) + (s.bronze_tool || 0) + (s.iron_tool || 0)) < 0.5) z[0]++; if ((s.clothes || 0) < 0.5) z[1]++; if ((s.salt || 0) < 0.5) z[2]++; if ((s.wood || 0) < 0.5) z[3]++; }
  if (d % 50 === 0) { const R = {}; for (const v of V) R[v.name] = (v.npcs || []).length; P[d] = R; w(); } };
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __lz = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __lz) { __lz = d; global.__t131Z(state.world.villages, d); } } catch (e) {} return r; }; }
`;
  return _c.call(this, content, filename);
};
process.on('exit', w); }
