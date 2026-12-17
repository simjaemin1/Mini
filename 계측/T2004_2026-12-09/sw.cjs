// T1999 — 일 바꾸기(autoSwitchJob) 진단 칸 `v._dbgSwitch` 를 날마다 모은다(읽기만) + 출생 피커 표지 없음
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1999_SW_OUT || '/tmp/t2004/sw';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) content += `
;{ const fs = require('fs'); let __ld = -1; const H = {}; const seenSw = new WeakMap();
  const __snap = (d) => { for (const v of ((state.world && state.world.villages) || [])) { const s = v._dbgSwitch; if (!s || seenSw.get(v) === s) continue; seenSw.set(v, s); const k = (s.need || 'null') + ' > ' + (s.did == null ? '-' : String(s.did).replace(/[0-9.]+/g, '#')); const B = d <= 80 ? 'a' : 'b'; const X = H[v.name] || (H[v.name] = { a: {}, b: {}, lj: [] }); X[B][k] = (X[B][k] | 0) + 1; if (d % 50 === 0) X.lj.push([d, (v.counts || {}).lumberjack || 0]); } };
  const __w = () => { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify(H)); } catch (e) {} };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; __snap(d); if (d !== __ld) { __ld = d; for (const v of ((state.world && state.world.villages) || [])) { const X = H[v.name] || (H[v.name] = { a: {}, b: {}, lj: [] }); X.ljd = (X.ljd | 0) + (((v.counts || {}).lumberjack) | 0); } if (d % 50 === 0) __w(); } } catch (e) {} return r; };
  process.on('exit', () => { __w(); }); }
`;
  return _c.call(this, content, filename);
};
