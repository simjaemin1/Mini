'use strict';
// T2162 관찰 훅(값 무변 · 읽기만) — NODE_OPTIONS 맨 앞에 `--require` 로. S16 T2153 훅(t2153-hook.cjs)의 원정 고르기 자리를 바탕으로 온 마을을 적는다.
//   sim/economy-sim-v2.js 를 컴파일할 때 기록 줄만 끼운다(제품 산수 0 · 기록 함수는 값을 안 돌려줌 · 부르는 함수는 순수 읽기).
//   T2162_OUT = 결과 머리(OUT.<pid>.json · 20날마다 + 끝날 때).
//   기록: ① 날 머리 — 마을마다 [사람 · 곳간 먹을 날(totalFoodEquivalent ÷ 하루 먹는 양 × 사람) · food 값]
//         ② 5날치 밑 마을마다 하루 길 안 30날치 넘는 이웃 — [이웃 · 거리 · 길 날 · near20 안 · infoRange 안 · 막힘]
//         ③ 원정 한 번 고를 때마다(마을 a) — 일손 상한 · 나가 있는 수 · 떠난 수 · 먹을 것 후보[품목 · 남는 양] · 후보 수 · 멈춘 문
//         ④ 5날치 밑 마을로 가는 다리(이익 문 앞) — [a · b · 품목 · 이익 · 값 a · 값 b]
//         ⑤ 떠난 원정 — [a · b · 품목 · 양 · 이익 · 그 고르기의 다리 최고]
//         ⑥ 닿은 원정 — [보낸 · 받은 · 판 품목 · 양 · 되사 온 품목 · 양]
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2162_OUT; if (!OUT) return;
const fs = require('fs'), M = require('module');
const R = { patched: {}, days: {}, near: {}, it: [], leg: [], go: [], arr: [] };
let POOR = new Set(), RICH = new Set(); const LEG = new Map();
const r2 = (x) => Math.round(x * 100) / 100;
const T = {
  day(day, data, h) {
    const o = {}; POOR = new Set(); RICH = new Set();
    for (const d of data) {
      const N = d.v.npcs.length; if (!N) { o[d.v.name] = [0, null, null]; continue; }
      const fd = h.tfe(d.v) / Math.max(1e-9, (h.subs.food || 0) * N);
      o[d.v.name] = [N, r2(fd), d.prices ? r2(d.prices.food || 0) : null];
      if (fd < 5) POOR.add(d.v.name); else if (fd > 30) RICH.add(d.v.name);
    }
    R.days[day] = o; LEG.clear();
    if (POOR.size) {
      const nr = {};
      for (const b of data) if (POOR.has(b.v.name)) {
        const rows = [];
        for (const a of data) if (RICH.has(a.v.name)) {
          const dist = h.dist(a.v, b.v), td = h.td(dist);
          if (!(td <= 1)) continue;
          rows.push([a.v.name, Math.round(dist), r2(td), a.v._near20 ? (a.v._near20.indexOf(b.v) >= 0 ? 1 : 0) : -1, dist <= h.infoR ? 1 : 0, h.blocked(a, b) ? 1 : 0]);
        }
        nr[b.v.name] = rows;
      }
      R.near[day] = nr;
    }
  },
  cand(day, a, cands, sc, ct, cl) {
    const F = { food: 1, fish: 1, meat: 1, cooked_food: 1 };
    R.it.push([day, a.v.name, sc, ct, cl, cands.filter((c) => F[c.res]).map((c) => [c.res, r2(+c.surplus)]), cands.length, cands.slice(0, 6).map((c) => c.res)]);
  },
  stop(day, a, why, info) { R.it.push([day, a.v.name, 'stop', why, info || null]); },
  // ④ 다리는 (날 · a · b)로 모은다 — [날 · a · b · 다리 수 · 이익>0 수 · 최고 이익 · 그 품목 · 먹을 것 최고 이익 · 그 품목 · 그때 값 a · 값 b]
  leg(day, a, b, res, profit, pFrom, pTo) {
    if (!POOR.has(b.v.name)) return;
    const k = day + '|' + a.v.name + '|' + b.v.name; let x = LEG.get(k);
    if (!x) { x = [day, a.v.name, b.v.name, 0, 0, -Infinity, null, -Infinity, null, null, null]; LEG.set(k, x); R.leg.push(x); }
    x[3]++; if (profit > 0) x[4]++;
    if (profit > x[5]) { x[5] = r2(profit); x[6] = res; }
    if ({ food: 1, fish: 1, meat: 1, cooked_food: 1 }[res] && profit > x[7]) { x[7] = r2(profit); x[8] = res; x[9] = r2(pFrom); x[10] = r2(pTo); }
  },
  go(day, a, best) { R.go.push([day, a.v.name, best.b.v.name, best.cand.res, r2(best.N_units), r2(best.profit)]); },
  arr(day, c, delivered) { R.arr.push([day, c.from.name, c.to.name, c.giveRes, r2(+delivered || 0), c._returningRes || null, r2(+c._returningAmt || 0)]); },
};
globalThis.__t2162 = T;
const G = 'globalThis.__t2162';
const P = {
  'sim/economy-sim-v2.js': [
    ['  const evToData = new Map(data.map(d => [d.v, d]));', `  const evToData = new Map(data.map(d => [d.v, d])); if (${G}) ${G}.day(day, data, { tfe: v1.totalFoodEquivalent, subs: SUBSISTENCE_PER_NPC, td: travelDaysForDistance, dist: v1.villageDist, infoR: world.infoRange || 400, blocked: (x, y) => _destBlockedV2(x, y, day) });`],
    ['      if (!lp.npc) break;   // 보낼 생산자가 없으면 중단', `      if (!lp.npc) { if (${G}) ${G}.stop(day, a, 'nolp'); break; }`],
    ['      if (!candidates.length) break;', `      if (${G}) ${G}.cand(day, a, candidates, spareCap, currentlyTrading, caravansLaunched); if (!candidates.length) { if (${G}) ${G}.stop(day, a, 'nocand'); break; }`],
    ['          if (totalProfit <= 0) continue;', `          if (${G}) ${G}.leg(day, a, b, cand.res, totalProfit, pFrom, pTo); if (totalProfit <= 0) continue;`],
    ['      if (!best) break;\n      if (bestArms)', `      if (!best) { if (${G}) ${G}.stop(day, a, 'nobest'); break; }\n      if (bestArms)`],
    ['      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', `      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) { if (${G}) ${G}.stop(day, a, 'opp', [best.b.v.name, best.cand.res, Math.round(best.profit * 100) / 100, Math.round(lp.mv * tripDays * (1 - 0.5 * slack) * 100) / 100]); break; }`],
    ['      alreadySent.add(best.key);', `      if (${G}) ${G}.go(day, a, best); alreadySent.add(best.key);`],
    ["    c.state = 'inbound';\n\n    world.tradeLog.push({", `    c.state = 'inbound'; if (${G}) ${G}.arr(day, c, deliveredGive);\n\n    world.tradeLog.push({`],
  ],
};
const _c = M.prototype._compile;
M.prototype._compile = function (content, filename) {
  const f = String(filename).replace(/\\/g, '/');
  for (const key in P) if (f.endsWith('/' + key)) {
    for (const [a, b] of P[key]) { const n = content.split(a).length - 1; R.patched[a.trim().slice(0, 50)] = n; if (n === 1) content = content.replace(a, () => b); }
  }
  return _c.call(this, content, filename);
};
let last = 0;
const dump = () => { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify(R)); } catch (e) {} };
setInterval(() => { const ds = Object.keys(R.days).length; if (ds - last >= 20) { last = ds; dump(); } }, 2000).unref();
process.on('exit', dump);
