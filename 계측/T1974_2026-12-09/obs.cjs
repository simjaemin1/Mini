// T1974 관찰기 — 날마다 세계 합: 사람 · 출생 · 굶어 죽음 · 자연사 · 죽음 · 떠남 · 캐러밴 원정(교역 줄) · 들여온 먹을 것 · 마을 넷 사람. 값 무변(마을 칸에 안 적음 · WeakMap)
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T1974_OBS_OUT || '/tmp/t1974/obs';
global.__t74B = new WeakMap();
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) {
    const a = "const npc = createNPC({ job: newJob, inheritSkill: apprenticeInherit(v, newJob) });";
    if (content.indexOf(a) < 0) throw new Error('obs a');
    content = content.replace(a, "global.__t74B.set(v, (global.__t74B.get(v) | 0) + 1); " + a);
  }
  if (/server\/villages\.js$/.test(filename)) {
    content += `
;{ const fs = require('fs'); const __K = (() => { try { return require('./kcal'); } catch (e) { return null; } })(); const __seen = new WeakSet(); let __ld = -1, __trips = 0, __food = 0; const __days = [];
  const W = ['농촌9', '농촌10', '농촌18', '농촌20', '농촌15'];
  const __snap = (d) => { const V = (state.world && state.world.villages) || []; const s = { d, pop: 0, born: 0, fd: 0, nat: 0, dead: 0, emig: 0, trips: __trips, food: +__food.toFixed(1), empty: 0, w: {} };
    for (const v of V) { const n = (v.npcs || []).length; s.pop += n; if (!n) s.empty++; s.born += global.__t74B.get(v) | 0; s.fd += v._fdDeadTot | 0; s.nat += v._natDeadTot | 0; s.dead += v._deadTot | 0; s.emig += v._emigTot | 0; if (W.includes(v.name)) s.w[v.name] = n; }
    return s; };
  const __scan = () => { const L = state.world && state.world.tradeLog; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const r = L[i]; if (__seen.has(r)) break; __seen.add(r); if (r && r.to) { __trips++; for (const x of (r.retBasket || [])) if (__K && __K.isFoodRes && __K.isFoodRes(x.res)) __food += +x.amt || 0; } } };
  const __w = () => { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify(__days)); } catch (e) {} };
  const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { __scan(); const d = state.world ? state.world.day | 0 : -1; if (d !== __ld) { __ld = d; __days.push(__snap(d)); if (d % 20 === 0) __w(); } } catch (e) {} return r; };
  process.on('exit', () => { try { __scan(); __days.push(__snap(state.world ? state.world.day | 0 : -1)); } catch (e) {} __w(); }); }
`;
  }
  return _c.call(this, content, filename);
};
