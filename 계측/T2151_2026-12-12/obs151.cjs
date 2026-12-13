// T2151 덧 관찰기 — 전사 문이 읽는 값(마을별 · 100날 마디) + 싸움 죽음 친 쪽 · 막은 쪽(제품 무변 · 메모리 안 글자 덧붙임만)
if (!require('worker_threads').isMainThread) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const OUT = process.env.T2151_OUT; if (OUT) {
const R = { M: {}, rm: { atkDraft: 0, defDraft: 0, atkHome: 0, defHome: 0, other: 0 }, rmDay: {} };
let last = -1; const w = () => { if (last < 0) return; try { fs.writeFileSync(OUT, JSON.stringify(R)); } catch (e) {} };
global.__t2151Rm = (e, npc) => { const W = global.__t2151W; let k = 'other';
  if (npc && npc._warDraft && W && W.get(npc._warDraft)) { const x = W.get(npc._warDraft); k = (x.atk && x.atk.econ === e) ? 'atkDraft' : 'defDraft'; }
  else if (W) { for (const x of W.values()) { if (x.phase === 'done') continue; if (x.def && x.def.econ === e) { k = 'defHome'; break; } if (x.atk && x.atk.econ === e) { k = 'atkHome'; } } }
  R.rm[k]++; const d = last; (R.rmDay[d] = R.rmDay[d] || {})[k] = ((R.rmDay[d] || {})[k] || 0) + 1; };
global.__t2151Day = (V, d) => { last = d; if (d % 50 !== 0 && d !== 399 && d !== 400) return; const E = global.__t2151E || {}; const o = {};
  for (const v of V) { const ts = v.tradeStats || {}; const N = (v.npcs || []).length; let wt = null, wl = null, at = null; try { wt = E.warriorTarget(v); } catch (e) {} try { wl = E._warlikeMult(v); } catch (e) {} try { at = E.armorsmithTarget(v); } catch (e) {}
    const s = v.storage || {}; const C = v.counts || {};
    o[v.name] = { N, w: C.warrior || 0, wt, peace: Math.max(1, Math.round((N || 1) * 0.03)), sent: ts.caravansSent || 0, raided: ts.caravansRaided || 0, tk: ts.tradersKilled || 0, wl,
      we: +(+s.weapon || 0).toFixed(1), ar: +(+s.armor || 0).toFixed(1), sf: v._swordFrac, at, as: C.armorsmith || 0, draft: (v.npcs || []).filter(n => n && n._warDraft).length, wd: v._warDeadTot || 0 }; }
  R.M[d] = o; w(); };
Module.prototype._compile = function (content, filename) {
  if (/sim\/economy-sim\.js$/.test(filename)) content += `\n;global.__t2151E = { warriorTarget, _warlikeMult, armorsmithTarget };\n`;
  if (/sim\/war-core\.js$/.test(filename)) {
    content = content.replace('function _warRemoveNpc(e, npc) {', 'function _warRemoveNpc(e, npc) { try { if (global.__t2151Rm && e && npc && e.npcs && e.npcs.indexOf(npc) >= 0) global.__t2151Rm(e, npc); } catch (_e) {}');
    content = content.replace('    WARS.push(_war);', '    WARS.push(_war); (global.__t2151W = global.__t2151W || new Map()).set(_war.id, _war);');
  }
  if (/server\/villages\.js$/.test(filename)) content += `
;{ let __l = -1; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); try { const d = state.world ? state.world.day | 0 : -1; if (d !== __l) { __l = d; global.__t2151Day(state.world.villages, d); } } catch (e) {} return r; }; }
`;
  return _c.call(this, content, filename);
};
process.on('exit', w); }
