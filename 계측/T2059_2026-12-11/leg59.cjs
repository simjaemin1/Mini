// T2059 — leg53 + 고른 다리의 갈음 전 값 · 품목(모든 후보) + 날 100 · 200 · 300 마을별 나무 값 · 목표 항(값 무변 · 읽기만)
// 옛 머리말: T2053 덧 — 나무 짐 고르기에서 길 위험 읽기(T1978)가 밀거나 뺀 짝(읽기만 · 값 무변). NODE_OPTIONS 맨 앞 · 존 안(SBC_HOOK · T577_OUT) · T2053_LEG_OUT 있을 때만.
'use strict';
if (process.env.SBC_HOOK === '1' && process.env.T577_OUT && process.env.T2059_OUT) {
  const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
  const OUT = process.env.T2059_OUT + '.' + process.pid; const ROWS = [], AGG = {}; let BUF = [], hit = 0; const SUB = [];
  const rep = (s, a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) { SUB.push('MISS ' + a.slice(0, 50)); return s; } SUB.push('ok ' + a.slice(0, 40)); return s.replace(a, b); };
  global.__t53Cand = (day, av, bv, res, n, lOn, lOff, pOn, pOff, r) => { BUF.push([day, av.name, bv.name, +n.toFixed(1), +lOn.toFixed(3), +lOff.toFixed(3), +pOn.toFixed(1), +pOff.toFixed(1), r, res, bv._dpDebug && bv._dpDebug.gated ? 1 : 0]); };
  const PK = []; const CNT = { picks: 0, nullPick: 0, woodOffBest: 0, woodOffBestLost: 0, woodOnBest: 0, woodBoth: 0 };
  global.__t53Pick = (day, av, best) => { // 갈음 없었다면(손실 = __offL) 고르기 = 후보 가운데 pOff 가장 큰 것(arms · 식량 끌기 · 받아 올 짐 관용은 안 따름 — 보고에 적음)
    CNT.picks++; if (!best) CNT.nullPick++;
    let ob = null; for (const x of BUF) if (x[7] > 0 && (!ob || x[7] > ob[7])) ob = x;
    const bres = best ? best.cand.res : null, bto = best ? best.b.v.name : null;
    const bx = best ? BUF.find((x) => x[9] === bres && x[2] === bto) : null;
    if (bres === 'wood') CNT.woodOnBest++;
    if (ob && ob[9] === 'wood') { CNT.woodOffBest++; if (bres === 'wood') CNT.woodBoth++; else { CNT.woodOffBestLost++; PK.push([day, av.name, ob[2], ob[10], +ob[7], ob[4], ob[5], bres, bto, best ? +best.profit.toFixed(1) : null, bx ? bx[7] : null, bx ? bx[4] : null, bx ? bx[5] : null]); } }
    BUF = []; hit++; };
  Module.prototype._compile = function (content, filename) {
    if (/sim\/economy-sim-v2\.js$/.test(filename)) {
      content = rep(content, 'if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);', 'const __offL = expectedLossRatio; if (world.banditPairRisk) expectedLossRatio = _t1978Loss(world, a.v, b.v, _t1978B);');
      content = rep(content, '  return { transportCostPerUnit, expectedLossRatio };', '  return { transportCostPerUnit, expectedLossRatio, __offL };');
      content = rep(content, 'const { transportCostPerUnit: _tc1136, expectedLossRatio } = _legRiskV2(world, a, b, dist);', 'const { transportCostPerUnit: _tc1136, expectedLossRatio, __offL: __t53Off } = _legRiskV2(world, a, b, dist);');
      content = rep(content, '          if (totalProfit <= 0) continue;', '          try { if (global.__t53Cand) { const __pt = T784_CARGO_AGE ? _pTo31 * _t784F(cand.res, travelDaysForDistance(dist), day, _elevKmOf(b.v)) : _pTo31; const __po = _legProfitPerUnit(pFrom, __pt, transportCostPerUnit, __t53Off) * N_units + _ret94; global.__t53Cand(day, a.v, b.v, cand.res, N_units, expectedLossRatio, __t53Off, totalProfit, __po, world.banditPairRisk ? +world.banditPairRisk(a.v, b.v) : null); } } catch (__e) {}\n          if (totalProfit <= 0) continue;');
      content += '\n;global.__t59V2 = { tg: _targetV2, ctx: _targetCtxV2, subs: _t1725Subs, sg: subsGuard, S: SUBSISTENCE_PER_NPC };\n';
      content = rep(content, '      if (!best) break;', '      if (!best) { try { if (global.__t53Pick) global.__t53Pick(day, a.v, null); } catch (__e) {} break; }');
      content = rep(content, '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', '      try { if (global.__t53Pick) global.__t53Pick(day, a.v, best); } catch (__e) {}\n      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;');
    }
    if (/sim\/economy-sim\.js$/.test(filename)) content += '\n;global.__t59V1 = { derivedInputTarget, buildInputTarget, houseBuildWant, t1373Hcap, T1213_ON };\n';
    return _c.call(this, content, filename); };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ SUB, hit, CNT, PK, SNAP: global.__t59Snap || {} })); } catch (e) {} };
  global.__t59Dump = dump; process.on('exit', dump);
}
