'use strict';
// T2024 관찰기(제품 0 · 읽기만) — 새 세계 첫 두 달 사냥꾼 몰림. 아이 존(T577_SEED)에서만 · NODE_OPTIONS 맨 앞(economy-sim 을 누가 싣기 전에).
//   ① 메모리 안 글자 덧(economy-sim.js `pickDeficitJob_rational` 끝 정렬 한 곳): 값 줄이 고른 직업과 후보 값(hunter · farmer · forager · fisher · 1위)을 적는다.
//   ② 날마다(events.createLedger().scanDay): 마을 × {사람 · 직업 수 · 곳간 날치(totalFoodEquivalent ÷ 사람) · 값표 food · meat · 그날 산출 품목별 식량 환산}.
//   env T2024_OUT=<jsonl>
if (!process.env.T577_SEED || !process.env.T2024_OUT) return;
const fs = require('fs'), path = require('path'), Mod = require('module');
const root = path.resolve(__dirname, '..', '..');
const OUT = process.env.T2024_OUT, EPATH = path.join(root, 'sim', 'economy-sim.js');
const G = globalThis; const inj = { pick: 0 };
const A0 = '    if (Array.isArray(_alt) && _alt.length > 0) _cands = _alt;\n  }\n  _cands.sort((a, b) => b[1] - a[1]);\n  if (_cands.length > 0) return _cands[0][0];\n  return null;\n}';
const _comp = Mod.prototype._compile;
Mod.prototype._compile = function (src, file) {
  if (file === EPATH) {
    const n = src.split(A0).length - 1; inj.pickN = n;
    if (n === 1) { src = src.replace(A0, A0.replace('  _cands.sort((a, b) => b[1] - a[1]);\n', '  _cands.sort((a, b) => b[1] - a[1]);\n  if (globalThis.__t2024P) globalThis.__t2024P(v, _cands);\n')); inj.pick = 1; }
  }
  return _comp.call(this, src, file);
};
let picks = [];   // 그날 값 줄 고름 [마을, 고른 일, 사냥 값, 농부 값, 채집 값, 어부 값, 1위 값]
G.__t2024P = (v, c) => { try { const f = (j) => { const x = c.find((q) => q[0] === j); return x ? +(+x[1]).toFixed(5) : null; }; picks.push([v.name, c.length ? c[0][0] : null, f('hunter'), f('farmer'), f('forager'), f('fisher'), c.length ? +(+c[0][1]).toFixed(5) : null]); } catch (e) {} };
let day = -1;
const S = () => { const m = require.cache[path.join(root, 'server', 'villages.js')]; return m && m.exports.__p3Bind ? m.exports.__p3Bind({}).state : null; };
const Events = require(path.join(root, 'server', 'events')), create = Events.createLedger;
Events.createLedger = function (...a) {
  const L = create.apply(this, a), scan = L.scanDay;
  L.scanDay = function (w, ...b) {
    try {
      const d = w.day | 0;
      if (d !== day) {
        const E = require(EPATH); const s = S(); const rows = [];
        for (const vil of (s && s.villages) || []) {
          const v = vil.econ; if (!v) continue; const N = (v.npcs || []).length; const c = v.counts || {};
          const pc = v._priceCache || {}; const dp = v.dailyProductionBuf || {}; const fe = {};
          for (const r in dp) { const q = dp[r] || 0; if (!(q > 0)) continue; const k = E.storageFoodPer(v, r); if (k > 0) fe[r] = +(q * k).toFixed(3); }
          rows.push([vil.name, N, c.hunter || 0, c.farmer || 0, c.forager || 0, c.fisher || 0, N ? +(E.totalFoodEquivalent(v) / N).toFixed(2) : null, pc.food != null ? +(+pc.food).toFixed(4) : null, pc.meat != null ? +(+pc.meat).toFixed(4) : null, fe, +((v.land && v.land.game) || 0).toFixed(3), +((v.land && v.land.fertility) || 0).toFixed(3)]);
        }
        fs.appendFileSync(OUT, JSON.stringify({ d, inj, rows, picks }) + '\n'); picks = [];
        day = d;
      }
    } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e && e.stack || e).slice(0, 600) }) + '\n'); } catch (e2) {} }
    return scan.call(this, w, ...b);
  };
  return L;
};
