// T2061 · 집 안전망 피커 맞음 셈(_t2061Stat) — obs5 뒤에 실어 그 __t25W(50날마다 · 끝)에 얹어 씀
const fs = require('fs'); const OUT = process.env.T2061_HIT_OUT || '/tmp/t2061/hit';
const H = { by: [] };
function snap(tag) { try { const k = Object.keys(require.cache).find((x) => /sim\/economy-sim\.js$/.test(x)); if (!k) return; const m = require.cache[k].exports; if (!m || !m._t2061Stat) return;
  H.knob = m.T2061_SCALE_HOUSE_FIRST; H.last = { tag, looks: m._t2061Stat.looks, picks: m._t2061Stat.picks }; H.by.push(H.last);
  fs.writeFileSync(OUT + '.s' + (process.env.T577_SEED || process.pid) + '.json', JSON.stringify(H)); } catch (e) {} }
if (global.__t25W) { const o = global.__t25W; global.__t25W = function () { const r = o.apply(this, arguments); snap('w'); return r; }; }
process.on('exit', () => snap('exit'));
