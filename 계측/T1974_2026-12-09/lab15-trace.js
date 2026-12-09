// T1974 덧 — 짧은 랩 판(1020 × 400날 · t1642 ⑪ 과 같은 env)에서 농촌15 해 0 · 1 의 나무 품 · 사람 · 숲 (값 무변 · 읽기만)
const path = require('path'), fs = require('fs'), ROOT = process.env.ROOT;
const V2 = require(path.join(ROOT, 'sim/economy-sim-v2')), orig = V2.tickWorldV2, S = {}; let day = 0;
V2.tickWorldV2 = function (w) {
  const r = orig.apply(this, arguments), y = Math.floor(day / 365);
  for (const v of w.villages) {
    const s = S[v.name] || (S[v.name] = []), Y = s[y] || (s[y] = { n: 0, d: 0, L: 0, Lp: 0, lj: 0, pop: 0, stand: 0, wood: 0, need: 0, cut: 0 });
    Y.n++; Y.d += v._t1642D || 0; Y.L += v._t1642L || 0; Y.Lp += (v._t1642L || 0) * (v._t1642Per || 0); Y.lj += (v.counts && v.counts.lumberjack) || 0;
    Y.pop += (v.npcs ? v.npcs.length : (v.population || 0)); Y.stand += v._t1650Stand || 0; Y.wood += (v.storage && v.storage.wood) || 0;
    Y.need += v._t1642NeedLast ? v._t1642NeedLast.need / Math.max(1, v._t1642NeedLast.days) : 0; Y.cut = v._t1642CutCum || 0; if (v.name === "농촌15") (global.__tr || (global.__tr = [])).push([day, +(v._t1642D || 0).toFixed(2), +(v._t1642L || 0).toFixed(4), +(v._t1642Per || 0).toFixed(3), v.npcs ? v.npcs.length : 0]);
  }
  day++; return r;
};
process.on('exit', () => { fs.writeFileSync(process.env.OUT, JSON.stringify({ days: day, S, tr: global.__tr })); });
process.argv = [process.argv[0], path.join(ROOT, 'scripts/t17-metrics.js'), '400', '1020'];
require(path.join(ROOT, 'scripts/t17-metrics.js'));
