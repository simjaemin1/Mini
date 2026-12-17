'use strict';
// T1948 메모리 안 글자 훅(제품 0 · NODE_OPTIONS 앞쪽 · 존 아이만 · 읽기만): 종전 교역 고리(tickTradeV2Steps · T1136 끔 갈래)에서
//   마을 하루 발주가 어느 문에서 멈췄나를 센다 — npc(보낼 생산자 없음) · cand(내보낼 후보 없음) · none(이익 나는 다리 없음) · opp(기회비용 문) · 그 밖 = cap(여유 노동 spareCap).
//   none · opp 는 "도적 훅(banditGang · banditRouteRisk)을 뺀 기대 손실"로 같은 다리 이익을 다시 셈(_legRiskV2 를 훅 없이 한 번 더 부름 — 순수 읽기)해
//   그것이면 떠났을 때 b-none · b-opp 로 가른다. 다리마다 도적 훅이 손실을 올린 수(legB)와 그 가운데 이익이 0 밑으로 간 수(legBkill)도 센다.
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs'), Module = require('module');
const LOG = (process.env.T577_OUT || '/tmp/t1948') + '.t1948c.json';
const R = { compiled: [] };
globalThis.__t1948On = true;
globalThis.__t1948G = { end: new Map(), legB: 0, legBkill: 0, legAll: 0 };
// [T1948 둘째] 집에 닿은 짐(`_homeDepositV2` 부름마다): 먹을 것인가 · 버린/안 판 짐인가 · 칸(ret 등) — 날마다 관찰기가 비움
const FOODR = { food: 1, cooked_food: 1, fish: 1, meat: 1 };
globalThis.__t1948G.home = new Map();
globalThis.__t1948Home = (c, res, received, slot, unsold) => { const H = globalThis.__t1948G.home; const k = (c.from && c.from.name) + '|' + (FOODR[res] ? 'F' : 'N') + ((c._abandoned || unsold) ? 'x' : '') + '|' + slot; const a = H.get(k) || [0, 0]; a[0]++; a[1] += +received || 0; H.set(k, a); };
globalThis.__t1948End = (v, day, why) => { const G = globalThis.__t1948G; const k = v.name + '|' + why; G.end.set(k, (G.end.get(k) || 0) + 1); };
process.on('exit', () => { try { fs.writeFileSync(LOG, JSON.stringify(R)); } catch (_) {} });
const _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  const rep = (a, b) => { const n = content.split(a).length - 1; R.compiled.push([filename.split('/').slice(-2).join('/'), a.slice(0, 50), n]); if (n === 1) content = content.replace(a, b); };
  if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) {
    rep('      if (!lp.npc) break;   // 보낼 생산자가 없으면 중단',
        '      if (!lp.npc) { if (globalThis.__t1948On) globalThis.__t1948End(a.v, day, "npc"); break; }   // 보낼 생산자가 없으면 중단');
    rep('      if (!candidates.length) break;\n\n      // 최고 이익',
        '      if (!candidates.length) { if (globalThis.__t1948On) globalThis.__t1948End(a.v, day, "cand"); break; }\n\n      // 최고 이익');
    rep('      let bestO = null;   // ★[T1347 ⓐ ①]', '      let _cfBest = null; let bestO = null;   // ★[T1347 ⓐ ①]');
    rep('          const totalProfit = profitPerUnit * N_units + _ret94;   // ★[T1794]',
        '          const totalProfit = profitPerUnit * N_units + _ret94; if (globalThis.__t1948On) { const _G = globalThis.__t1948G; _G.legAll++; const _g0 = world.banditGang, _r0 = world.banditRouteRisk; world.banditGang = null; world.banditRouteRisk = null; let _l0; try { _l0 = _legRiskV2(world, a, b, dist).expectedLossRatio; } finally { world.banditGang = _g0; world.banditRouteRisk = _r0; } const _cp = (_l0 === expectedLossRatio) ? totalProfit : _legProfitPerUnit(pFrom, T784_CARGO_AGE ? _pTo31 * _t784F(cand.res, travelDaysForDistance(dist), day, _elevKmOf(b.v)) : _pTo31, transportCostPerUnit, _l0) * N_units + _ret94; if (_l0 !== expectedLossRatio) { _G.legB++; if (_cp > 0 && !(totalProfit > 0)) _G.legBkill++; } if (_cp > 0 && (!_cfBest || _cp > _cfBest.p)) _cfBest = { p: _cp, dist }; }   // ★[T1794]');
    rep('      if (!best) break;\n      if (bestArms) best = bestArms;',
        '      if (!best) { if (globalThis.__t1948On) { const _s = Math.max(0, Math.min(1, a.v._slack || 0)); globalThis.__t1948End(a.v, day, (_cfBest && _cfBest.p > lp.mv * travelDaysForDistance(_cfBest.dist) * 2 * (1 - 0.5 * _s)) ? "b-none" : "none"); } break; }\n      if (bestArms) best = bestArms;');
    rep('      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;',
        '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) { if (globalThis.__t1948On) globalThis.__t1948End(a.v, day, (_cfBest && _cfBest.p > lp.mv * travelDaysForDistance(_cfBest.dist) * 2 * (1 - 0.5 * slack)) ? "b-opp" : "opp"); break; }');
    rep('function _homeDepositV2(c, res, received, slot, unsold) {',
        'function _homeDepositV2(c, res, received, slot, unsold) { if (globalThis.__t1948Home) globalThis.__t1948Home(c, res, received, slot, unsold);');
  }
  return _c.call(this, content, filename);
};
