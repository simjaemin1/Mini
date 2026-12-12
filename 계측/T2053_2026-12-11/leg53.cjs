// T2053 덧 — 나무 짐 고르기에서 길 위험 읽기(T1978)가 밀거나 뺀 짝(읽기만 · 값 무변). NODE_OPTIONS 맨 앞 · 존 안(SBC_HOOK · T577_OUT) · T2053_LEG_OUT 있을 때만.
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T2053_LEG_OUT) {
  const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
  const OUT = process.env.T2053_LEG_OUT + '.' + process.pid; const ROWS = [], AGG = {}; let BUF = [], hit = 0; const SUB = [];
  const rep = (s, a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) { SUB.push('MISS ' + a.slice(0, 50)); return s; } SUB.push('ok ' + a.slice(0, 40)); return s.replace(a, b); };
  global.__t53Cand = (day, av, bv, res, n, lOn, lOff, pOn, pOff, r) => { if (res !== 'wood') return; BUF.push([day, av.name, bv.name, +n.toFixed(1), +lOn.toFixed(3), +lOff.toFixed(3), +pOn.toFixed(1), +pOff.toFixed(1), r]); };
  global.__t53Pick = (day, av, best) => { // best = null(못 떠남) 또는 고른 다리
    const bp = best ? best.profit : 0, bk = best ? best.cand.res + '>' + best.b.v.name : null;
    for (const x of BUF) { const [d, f, t, n, lOn, lOff, pOn, pOff, r] = x; if (lOn === lOff) continue; const k = (d / 50 | 0) * 50; const A = AGG[k] || (AGG[k] = { affected: 0, up: 0, down: 0, dropped: 0, outranked: 0, gained: 0, rPos: 0 });
      A.affected++; if (lOn > lOff) A.up++; else A.down++; if (r > 0) A.rPos++;
      const isBest = bk === 'wood>' + t;
      if (pOn <= 0 && pOff > 0) { A.dropped++; ROWS.push(['빠짐', ...x, bk, +bp.toFixed(1)]); }
      else if (!isBest && pOff > bp && pOn <= bp && best) { A.outranked++; ROWS.push(['밀림', ...x, bk, +bp.toFixed(1)]); }
      else if (isBest && pOff < pOn) { A.gained++; } }
    BUF = []; hit++; };
  Module.prototype._compile = function (content, filename) {
    if (/sim\/economy-sim-v2\.js$/.test(filename)) {
      content = rep(content, 'if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);', 'const __offL = expectedLossRatio; if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);');
      content = rep(content, '  return { transportCostPerUnit, expectedLossRatio };', '  return { transportCostPerUnit, expectedLossRatio, __offL };');
      content = rep(content, 'const { transportCostPerUnit: _tc1136, expectedLossRatio } = _legRiskV2(world, a, b, dist);', 'const { transportCostPerUnit: _tc1136, expectedLossRatio, __offL: __t53Off } = _legRiskV2(world, a, b, dist);');
      content = rep(content, '          if (totalProfit <= 0) continue;', '          try { if (global.__t53Cand && cand.res === \'wood\') { const __pt = T784_CARGO_AGE ? _pTo31 * _t784F(cand.res, travelDaysForDistance(dist), day, _elevKmOf(b.v)) : _pTo31; const __po = _legProfitPerUnit(pFrom, __pt, transportCostPerUnit, __t53Off) * N_units + _ret94; global.__t53Cand(day, a.v, b.v, cand.res, N_units, expectedLossRatio, __t53Off, totalProfit, __po, world.banditPairRisk ? +world.banditPairRisk(a.v, b.v) : null); } } catch (__e) {}\n          if (totalProfit <= 0) continue;');
      content = rep(content, '      if (!best) break;', '      if (!best) { try { if (global.__t53Pick) global.__t53Pick(day, a.v, null); } catch (__e) {} break; }');
      content = rep(content, '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', '      try { if (global.__t53Pick) global.__t53Pick(day, a.v, best); } catch (__e) {}\n      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;');
    }
    return _c.call(this, content, filename); };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ SUB, hit, AGG, ROWS })); } catch (e) {} };
  setInterval(dump, 60000).unref(); process.on('exit', dump);
}
