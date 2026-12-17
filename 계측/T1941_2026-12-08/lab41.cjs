// T1941 랩 훅(제품 0 · 메모리 안 글자 덧붙임): node -r <이 파일> scripts/t17-metrics.js 800 <시드>
//   LAB41_OUT=<json> 연장 장부(51 마을 · 날마다) · T1931_FLOOR=<지력>(㉳ · 첫 틱 앞 '농촌' 바닥)
//   T1941_TB=<석기 쥔 몫>(㉴ · 여섯 마을 농부만 도구 배수를 그 몫으로: share × 석기 품질 + (1 − share) × 0.25)
'use strict';
const OUT = process.env.LAB41_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ESF = path.join(process.cwd(), 'sim', 'economy-sim.js'), V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js');
  const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
  const TB = process.env.T1941_TB ? +process.env.T1941_TB : null, FLOOR = +process.env.T1931_FLOOR || 0;
  const A1 = 'const toolBoost = jdef.toolDependent ? toolBoostShared : 1.0;';
  const A2 = "if (globalThis.__t37 && npc.currentJob === 'farmer' && r === 'food')";
  const ANCH = 'amt *= _hpm * _hwm * _prodMul * sm * (v._laborMul || 1) * _capM;';
  let hit = [0, 0];
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    if (filename === ESF) {
      if (TB != null && src.indexOf(A1) >= 0) { hit[0]++; src = src.replace(A1, "const toolBoost = (globalThis.__t41tb && npc.currentJob === 'farmer') ? globalThis.__t41tb(v, jdef.toolDependent ? toolBoostShared : 1.0) : (jdef.toolDependent ? toolBoostShared : 1.0);"); }
      if (src.indexOf(ANCH) >= 0) { hit[1]++; src = src.replace(ANCH, ANCH + " if (globalThis.__t41f && npc.currentJob === 'farmer' && r === 'food') globalThis.__t41f(v, amt);"); }
    }
    return _c.call(this, src, filename); };
  if (TB != null) globalThis.__t41tb = (v, x) => SIX.includes(v.name) ? TB * ((v._toolQ != null) ? v._toolQ : 1.4) + (1 - TB) * 0.25 : x;
  const food = new Map(); globalThis.__t41f = (v, a) => { food.set(v.name, (food.get(v.name) || 0) + a); };
  let E = null, did = false, names = null; const changed = []; const D = []; const seen = new WeakSet(); const FLOW = [];
  const wrap = (m) => { if (m.__l41 || typeof m.tickWorldV2 !== 'function') return; m.__l41 = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!E) E = require(ESF);
      if (!did) { did = true; names = w.villages.map((v) => v.name); for (const v of w.villages) { const f = v.land && v.land.fertility; if (FLOOR && /^농촌/.test(v.name) && f < FLOOR) { v.land.fertility = FLOOR; changed.push([v.name, f, FLOOR]); } } }
      const pre = w.villages.map((v) => { let td = 0, fa = 0, ma = 0, fo = 0; for (const p of v.npcs) { const j = p.currentJob; if (E.JOBS[j] && E.JOBS[j].toolDependent) td++; if (j === 'farmer') fa++; if (j === 'mason') ma++; if (j === 'forager') fo++; }
        const s = v.storage; const ni = Math.min(td, s.iron_tool || 0), nb = Math.min(td - ni, s.bronze_tool || 0), ns = Math.min(td - ni - nb, s.tool || 0);
        return [v.npcs.length, fa, td, td ? +((ni + nb + ns) / td).toFixed(3) : null, +(s.tool || 0).toFixed(2), +(s.stone || 0).toFixed(2), ma, fo, v._toolQ != null ? +(+v._toolQ).toFixed(3) : null]; });
      food.clear();
      const x = t0.apply(this, arguments);
      try { const TL = w.tradeLog || []; const nw = []; for (let k = TL.length - 1; k >= 0; k--) { const r = TL[k]; if (seen.has(r)) break; seen.add(r); nw.push(r); }
        const fl = {}; const add = (vn, key, res, amt) => { if (!(amt > 0)) return; const o = fl[vn] || (fl[vn] = {}); const kk = key + ':' + res; o[kk] = +((o[kk] || 0) + amt).toFixed(2); };
        const TG = process.env.LAB41_TAG === '1'; const tg = (vn, key, res, amt, m) => { if (TG && (res === 'tool' || res === 'stone')) add(vn, key + '@' + m, res, amt); };
        for (const r of nw) { if (r.sent) { add(r.from, 'out', r.sent.res, r.sent.amt); add(r.to, 'in', r.sent.res, r.sent.amt); tg(r.from, 'out', r.sent.res, r.sent.amt, 'sent'); tg(r.to, 'in', r.sent.res, r.sent.amt, 'sent'); }
          for (const b of (r.basket || [])) { add(r.to, 'in', b.res, b.amt); add(r.from, 'out', b.res, b.amt); tg(r.to, 'in', b.res, b.amt, 'bask'); tg(r.from, 'out', b.res, b.amt, 'bask'); }
          const rets = (r.retBasket && r.retBasket.length) ? r.retBasket : (r.bought ? [r.bought] : []); for (const b of rets) { add(r.from, 'in', b.res, b.amt); add(r.to, 'out', b.res, b.amt); tg(r.from, 'in', b.res, b.amt, 'ret'); tg(r.to, 'out', b.res, b.amt, 'ret'); } }
        const pr = w.villages.map((v) => (v._priceCache && v._priceCache.tool) || 0); const ps = pr.filter((p) => p > 0).sort((a, b) => a - b); const pm = ps.length ? ps[ps.length >> 1] : 0;
        D.push([w.day, w.villages.map((v, i) => { const P = v.dailyProductionBuf || {}; return pre[i].concat([+(P.tool || 0).toFixed(3), pm ? +(((v._priceCache && v._priceCache.tool) || 0) / pm).toFixed(3) : null, +(food.get(v.name) || 0).toFixed(3), +(P.food || 0).toFixed(3), +(((P.wheat || 0) + (P.rice || 0) + (P.barley || 0))).toFixed(3), v._fdDeadTot || 0]); }), fl]);
      } catch (e) { if (!globalThis.__e41) { globalThis.__e41 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } }
      return x; }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ hit, TB, FLOOR, changed, names, cols: ['N', 'farmer', 'toolDeps', 'toolShare', 'tool', 'stone', 'mason', 'forager', 'toolQ', 'toolMade', 'toolPrice/med', 'farmerFood', 'foodProd', 'grainProd', 'fdTot'], D })); } catch (e) { } });
}
