// T2140 덧 — 한 마을(T2140_VIL) 날마다 곳간 · 일꾼 · 들고 난 짐 · 굶어 죽은 몸 나이(읽기만 · obs124 뒤에 실음)
const fs = require('fs');
const VIL = process.env.T2140_VIL || '농촌12', D0 = +(process.env.T2140_D0 || 290), D1 = +(process.env.T2140_D1 || 365);
const OUT = process.env.T2140_OUT || '/tmp/t2140.json';
const R = { vil: VIL, days: {}, deaths: [], trade: [] }; let prev = null, tl = 0;
const inner = global.__t64Day;
global.__t64Day = (V, d) => {
  try {
    const w = require.cache[require.resolve('/home/user/Mini/server/villages.js')];
    const world = V && V.__world; const v = V.find(x => x.name === VIL);
    if (v && d >= D0 && d <= D1) {
      const E = global.__t64E || {}; let fe = null; try { fe = E.totalFoodEquivalent(v); } catch (e) {}
      const st = {}; for (const [k, x] of Object.entries(v.storage || {})) if (+x > 0.05) st[k] = +(+x).toFixed(1);
      const pb = {}; for (const [k, x] of Object.entries(v.dailyProductionBuf || {})) if (+x) pb[k] = +(+x).toFixed(1);
      const ages = (v.npcs || []).map(p => p.age | 0);
      R.days[d] = { N: v.npcs.length, fe: fe == null ? null : +fe.toFixed(1), fd: v._fdDeadTot || 0, counts: Object.fromEntries(Object.entries(v.counts || {}).filter(([, n]) => n)), st, pb,
        ageMin: Math.min(...ages), ageMed: ages.sort((a, b) => a - b)[ages.length >> 1], ageMax: ages[ages.length - 1], shield: v._fdShield || 0, emig: v._emigTot || 0 };
      const ids = new Map((v.npcs || []).map(p => [p.id, p]));
      if (prev && (v._fdDeadTot || 0) > prev.fd) for (const [id, p] of prev.ids) if (!ids.has(id)) R.deaths.push({ d, id, age: p.age | 0, job: p.currentJob, fdNow: v._fdDeadTot });
      prev = { fd: v._fdDeadTot || 0, ids: new Map([...ids].map(([id, p]) => [id, { age: p.age, currentJob: p.currentJob }])) };
    }
    const g = global.__t140World && global.__t140World();
    if (g && g.tradeLog && d >= D0 && d <= D1) { for (let i = tl; i < g.tradeLog.length; i++) { const s = JSON.stringify(g.tradeLog[i]); if (s.includes(VIL)) R.trade.push(Object.assign({ d }, JSON.parse(s))); } }
    if (g && g.tradeLog) tl = g.tradeLog.length;
    if (d >= D0 && d <= D1 + 1) fs.writeFileSync(OUT, JSON.stringify(R));
  } catch (e) { try { fs.writeFileSync(OUT + '.err', String(e && e.stack)); } catch (e2) {} }
  return inner(V, d);
};
const Module = require('module'), _c = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) content += `\n;global.__t140World = () => state.world;\n`;
  return _c.call(this, content, filename);
};
