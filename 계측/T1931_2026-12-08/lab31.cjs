// T1931 랩 훅(제품 0 · env 로만): node -r <이 파일> scripts/t17-metrics.js 800 <시드>
//   T1931_FLOOR=<지력> — 첫 틱 앞에 한 번, 이름이 '농촌' 인 마을 가운데 land.fertility < 바닥 인 곳을 바닥으로(바꾼 마을 · 값을 적음). 없으면 세계 무변.
//   LAB31_OUT=<json> — 날마다 세계 [날, 사람, 굶어 죽음 누계, 빈 마을, 쌀 값 가운데] + 여섯 마을 [사람, 농부, 든 FE, 먹은 FE]
'use strict';
const OUT = process.env.LAB31_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const V2F = path.join(process.cwd(), 'sim', 'economy-sim-v2.js'); let EC = null;
  const FLOOR = +process.env.T1931_FLOOR || 0; const SIX = ['농촌9', '농촌10', '농촌14', '농촌15', '농촌18', '농촌20'];
  const W = [], S = [], changed = []; let did = false;
  const med = (a) => { const s = a.filter((x) => x > 0).sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };
  const fe1 = (v, r) => { const st = v.storage; const a = EC.totalFoodEquivalent(v); const o = st[r]; st[r] = (o || 0) + 1; const b = EC.totalFoodEquivalent(v); if (o === undefined) delete st[r]; else st[r] = o; return b - a; };
  const wrap = (m) => { if (m.__l31 || typeof m.tickWorldV2 !== 'function') return; m.__l31 = 1; const t0 = m.tickWorldV2;
    m.tickWorldV2 = function (w) {
      if (!did) { did = true; for (const v of w.villages || []) { const f = v.land && v.land.fertility; if (/^농촌/.test(v.name) || SIX.includes(v.name)) changed.push([v.name, f]); if (FLOOR && /^농촌/.test(v.name) && f < FLOOR) { v.land.fertility = FLOOR; changed[changed.length - 1].push(FLOOR); } } }
      const x = t0.apply(this, arguments);
      try { if (!EC) EC = require(path.join(process.cwd(), 'sim', 'economy-sim.js'));
        let N = 0, fd = 0, em = 0; for (const v of w.villages) { const n = (v.npcs || []).length; N += n; fd += v._fdDeadTot || 0; if (!n) em++; }
        W.push([w.day, N, fd, em, +med(w.villages.map((v) => (v._priceCache && v._priceCache.rice) || 0)).toFixed(3)]);
        const row = [w.day]; for (const nm of SIX) { const v = w.villages.find((u) => u.name === nm); if (!v) { row.push(null); continue; }
          let fa = 0; for (const p of v.npcs) if (p.currentJob === 'farmer') fa++; let pr = 0, ea = 0; const c = new Map(); const f = (r) => { if (!c.has(r)) c.set(r, fe1(v, r)); return c.get(r); };
          for (const r in (v.dailyProductionBuf || {})) { const q = v.dailyProductionBuf[r]; if (q > 0) { const k = f(r); if (k > 0) pr += q * k; } }
          for (const r in (v._foodEaten || {})) { const q = v._foodEaten[r]; if (q > 0) ea += q * f(r); }
          row.push([v.npcs.length, fa, +pr.toFixed(2), +ea.toFixed(2)]); }
        S.push(row); } catch (e) { if (!globalThis.__e31) { globalThis.__e31 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } }
      return x; }; };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) { const r = _p.apply(this, arguments); if (filename === V2F) wrap(m.exports); return r; };
  process.on('exit', () => { try { fs.writeFileSync(OUT, JSON.stringify({ FLOOR, changed, W, S })); } catch (e) { } });
}
