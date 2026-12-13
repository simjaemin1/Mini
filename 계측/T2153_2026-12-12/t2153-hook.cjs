'use strict';
// T2153 관찰 훅(값 무변) — NODE_OPTIONS 맨 앞에 `--require` 로.
//   econ 두 파일(sim/economy-sim.js · sim/economy-sim-v2.js)을 컴파일할 때 기록 줄만 끼운다(제품 산수 0 · 기록 함수는 값을 안 돌려줌).
//   T2153_VIL = 마을 이름(쉼표로 여럿) · T2153_OUT = 결과 머리(OUT.<pid>.json · 20날마다 + 끝날 때).
//   기록: ① 농부 한 사람-날마다 소출 식 배수(밭 · 숙련 · 도구 · 논 · 개간 · 건강 · 행복 · 생산 · 부상 · 포로 · 남는 시간) + addProduce 뒤 실제 양 · 포만 배수
//         ② 농부가 생산 고리에서 빠진 까닭(원정 중 · 징발) ③ 도구 섞임(철 · 청동 · 석기 · 맨손 수) · 마을 머리(사람 · 건강 · 행복 · 직업 · 도구 곳간)
//         ④ 직업 바꿈(누가 · 어디서 어디로 · 부른 함수) ⑤ 원정 고르기: 그 마을로 가는 다리 값(다른 마을이 본 이익) · 그 마을 원정이 멈춘 문 · 떠난 원정.
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2153_OUT; if (!OUT) return;
const VIL = new Set((process.env.T2153_VIL || '').split(',').filter(Boolean));
const fs = require('fs'), M = require('module');
const R = { vil: [...VIL], patched: {}, days: {} };
const D = (d) => R.days[d] || (R.days[d] = {});
const V = (v, d) => { const o = D(d); return o[v.name] || (o[v.name] = { fm: {}, fmN: 0, out: 0, outByRes: {}, sm: 0, smN: 0, off: 0, skip: {}, legIn: {}, legOut: [], stop: {}, go: [], sw: [] }); };
const has = (v) => v && VIL.has(v.name);
const T = {
  tool(v, d, tb, ni, nb, ns, nn, deps) {
    if (!has(v)) return; const o = V(v, d); const st = v.lastStats || {};
    const toolStock = {}; for (const k of ['tool', 'tool_iron', 'tool_bronze', 'tool_stone', 'stone_tool', 'iron_tool', 'bronze_tool']) if (v.storage && v.storage[k]) toolStock[k] = +v.storage[k].toFixed(2);
    o.head = { N: v.npcs.length, tb, mix: [ni, nb, ns, nn], deps, toolQ: v._toolQ, health: st.health, happy: st.happiness, prodStat: st.production, fert: v.land && v.land.fertility, clr: v._clearedFrac, paddy: v._paddyShare, labor: v._laborMul, counts: Object.assign({}, v.counts), toolStock };
  },
  fm(v, d, npc, m) {
    if (!has(v)) return; const o = V(v, d); o.fmN++;
    for (const k in m) o.fm[k] = (o.fm[k] || 0) + m[k];
  },
  ap(v, d, r, amt, sm) { if (!has(v)) return; const o = V(v, d); o.out += amt; o.outByRes[r] = (o.outByRes[r] || 0) + amt; o.sm += sm; o.smN++; },
  off(v, d) { if (!has(v)) return; V(v, d).off++; },
  skip(v, d, why) { if (!has(v)) return; const o = V(v, d); o.skip[why] = (o.skip[why] || 0) + 1; },
  sw(npc, job, d, v) {
    if (!has(v)) return; const st = (new Error().stack || '').split('\n').slice(2, 5).map((s) => (s.match(/at ([^ ]+)/) || [])[1] || '?').join('<');
    V(v, d).sw.push([npc.currentJob, job, st]);
  },
  // 원정 고르기(economy-sim-v2 tickTradeV2Steps)
  leg(d, av, bv, res, profit) {
    if (has(bv)) { const o = V(bv, d); const k = av.name; const x = o.legIn[k] || (o.legIn[k] = { n: 0, pos: 0, best: -Infinity, bestRes: null }); x.n++; if (profit > 0) x.pos++; if (profit > x.best) { x.best = +profit.toFixed(2); x.bestRes = res; } }
    if (has(av)) { const o = V(av, d); if (o.legOut.length < 400) o.legOut.push([bv.name, res, +profit.toFixed(2)]); }
  },
  stop(d, av, why, info) { if (!has(av)) return; const o = V(av, d); o.stop[why] = (o.stop[why] || 0) + 1; if (info) o.stopInfo = info; },
  go(d, av, best) { const b = best && best.b && best.b.v; if (has(av) || has(b)) { const o = V(has(av) ? av : b, d); o.go.push([av.name, b && b.name, best.cand.res, +best.N_units.toFixed(2), +best.profit.toFixed(2)]); } },
  cand(d, av, cands) { if (!has(av)) return; V(av, d).cand = cands.map((c) => [c.res, +(+c.surplus).toFixed(2)]); },
};
globalThis.__t2153 = T;
const P = {
  'sim/economy-sim.js': [
    ['    toolBoostShared = _tb;', '    toolBoostShared = _tb; if (globalThis.__t2153) globalThis.__t2153.tool(v, day, _tb, ni, nb, ns, nn, toolDeps);'],
    ['    const _capM = npc.captive ? CAPTIVE_WORK_MUL : 1;', "    const _capM = npc.captive ? CAPTIVE_WORK_MUL : 1; if (globalThis.__t2153 && npc.currentJob === 'farmer') globalThis.__t2153.fm(v, day, npc, { lb: landBoost, sk: skillMul, tb: toolBoost, inp: inputMult, pad: _paddyMul, clr: (v._clearedFrac != null ? v._clearedFrac : 1), base: baseAmt, hpm: _hpm, hwm: _hwm, prod: _prodMul, lab: (v._laborMul || 1), cap: _capM, t1422: (npc._t1422F || 1) });"],
    ['      amt *= _hpm * _hwm * _prodMul * sm * (v._laborMul || 1) * _capM;', "      amt *= _hpm * _hwm * _prodMul * sm * (v._laborMul || 1) * _capM; if (globalThis.__t2153 && npc.currentJob === 'farmer') globalThis.__t2153.ap(v, day, r, amt, sm);"],
    ['      if (productionFormulaOff(v, npc.currentJob)) return;', "      if (productionFormulaOff(v, npc.currentJob)) { if (globalThis.__t2153 && npc.currentJob === 'farmer') globalThis.__t2153.off(v, day); return; }"],
    ['    if (npc._tradingUntil && npc._tradingUntil > day) continue;', "    if (npc._tradingUntil && npc._tradingUntil > day) { if (globalThis.__t2153 && npc.currentJob === 'farmer') globalThis.__t2153.skip(v, day, 'trade'); continue; }"],
    ['    if (npc._warDraft) continue;', "    if (npc._warDraft) { if (globalThis.__t2153 && npc.currentJob === 'farmer') globalThis.__t2153.skip(v, day, 'draft'); continue; }"],
    ['function switchNPCJob(npc, newJob, day, v) {', 'function switchNPCJob(npc, newJob, day, v) { if (globalThis.__t2153) globalThis.__t2153.sw(npc, newJob, day, v);'],
  ],
  'sim/economy-sim-v2.js': [
    ['      if (!candidates.length) break;', "      if (globalThis.__t2153) globalThis.__t2153.cand(day, a.v, candidates); if (!candidates.length) { if (globalThis.__t2153) globalThis.__t2153.stop(day, a.v, 'nocand'); break; }"],
    ['          if (totalProfit <= 0) continue;', '          if (globalThis.__t2153) globalThis.__t2153.leg(day, a.v, b.v, cand.res, totalProfit); if (totalProfit <= 0) continue;'],
    ['      if (!best) break;', "      if (!best) { if (globalThis.__t2153) globalThis.__t2153.stop(day, a.v, 'nobest'); break; }"],
    ['      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', "      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) { if (globalThis.__t2153) globalThis.__t2153.stop(day, a.v, 'opp', [best.b.v.name, best.cand.res, +best.profit.toFixed(2), +(lp.mv * tripDays * (1 - 0.5 * slack)).toFixed(2)]); break; }"],
    ['      alreadySent.add(best.key);', '      if (globalThis.__t2153) globalThis.__t2153.go(day, a.v, best); alreadySent.add(best.key);'],
  ],
};
const _c = M.prototype._compile;
M.prototype._compile = function (content, filename) {
  const f = String(filename).replace(/\\/g, '/');
  for (const key in P) if (f.endsWith('/' + key)) {
    for (const [a, b] of P[key]) { const n = content.split(a).length - 1; R.patched[key + ' ' + a.trim().slice(0, 40)] = n; if (n === 1) content = content.replace(a, () => b); }
  }
  return _c.call(this, content, filename);
};
let last = 0;
const dump = () => { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify(R)); } catch (e) {} };
setInterval(() => { const ds = Object.keys(R.days).length; if (ds - last >= 20) { last = ds; dump(); } }, 2000).unref();
process.on('exit', dump);
