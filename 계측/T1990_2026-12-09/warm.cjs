// T1990 덧 — 운영 시계 판에서 분마다 교역로 캐시 · 데우기 줄 · 없는 쌍(값 무변 · 읽기만)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1990_WARM_OUT || '/tmp/t1990/warm';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    content += `
;{ const fs = require('fs'); const t0 = Date.now(); const S = [];
  const smp = () => { try { const V = (state.world && state.world.villages) || []; const ids = V.map((v) => v.dbId).filter((x) => x != null); const ks = new Set(); let nul = 0; if (state.routeCache) for (const [k, p] of state.routeCache) { if (p === undefined) continue; ks.add(k); if (!p) nul++; }
      let tot = 0, miss = 0; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { tot++; const a = Math.min(ids[i], ids[j]), b = Math.max(ids[i], ids[j]); if (!ks.has(a + '_' + b) && !ks.has(String(ids[i] <= ids[j] ? ids[i] + '_' + ids[j] : ids[j] + '_' + ids[i]))) miss++; }
      S.push({ min: +((Date.now() - t0) / 60000).toFixed(2), bootAgoS: state._routeBootAt ? Math.round((Date.now() - state._routeBootAt) / 1000) : null, day: state.world ? state.world.day : null, vil: ids.length, pairs: tot, cache: ks.size, nul, miss, warmQ: state.routeWarmQ ? state.routeWarmQ.length : -1, warmTot: state.routeWarmTotal | 0, frozen: !!state._routeFrozenOn });
      fs.writeFileSync(${JSON.stringify(OUT)} + '.' + process.pid + '.json', JSON.stringify(S)); } catch (e) { try { fs.writeFileSync(${JSON.stringify(OUT)} + '.err', String(e && e.stack)); } catch (e2) {} } };
  setTimeout(smp, 5000).unref(); setInterval(smp, 60000).unref(); }
`;
  }
  return _c.call(this, content, filename);
};
