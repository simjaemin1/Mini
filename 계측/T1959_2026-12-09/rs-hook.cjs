// T1959 ② — 껐다 켠 세계의 교역로: 마디 끝(exit) · 다시 뜬 첫 틱에 쌍마다 길 지문 + 어디서 왔나(DB 영속 · T699 디스크 · 그 밖)
const Module = require('module'), _c = Module.prototype._compile;
const OUT = process.env.T1959_RS_DIR || '/tmp/t1959/rs';
if (process.env.T1959_CK && require('fs').existsSync(process.env.T1959_CK) && process.env.T699_ROUTE_CACHE) { for (const f of require('fs').readdirSync(process.env.T699_ROUTE_CACHE)) require('fs').unlinkSync(require('path').join(process.env.T699_ROUTE_CACHE, f)); require('fs').writeFileSync(OUT + '.rm', 'rm ' + new Date().toISOString()); }
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    const a = "for (const [k, pts] of rows) { if (state.routeCache.has(k)) continue; state.routeCache.set(k, pts); n++; }";
    if (content.indexOf(a) < 0) throw new Error('rs-hook a');
    content = content.replace(a, "for (const [k, pts] of rows) { if (state.routeCache.has(k)) continue; state.routeCache.set(k, pts); n++; (global.__t699K || (global.__t699K = new Set())).add(k); }");
    content += `
;{ const __fs = require('fs'), __cr = require('crypto'); __fs.mkdirSync(${JSON.stringify(OUT)}, { recursive: true });
  const __dump = (tag) => { try { const rows = {}; if (!state.routeCache || !state.routeCache[Symbol.iterator]) return; for (const [k, p] of state.routeCache) rows[k] = p ? __cr.createHash('sha1').update(JSON.stringify(p)).digest('hex').slice(0, 12) + ':' + p.length : null;
    const src = {}; for (const k of Object.keys(rows)) src[k] = (state._routePrimedKeys && state._routePrimedKeys.has(k)) ? 'db' : (global.__t699K && global.__t699K.has(k)) ? 't699' : 'other';
    let f1 = null; try { f1 = RoadRule ? RoadRule.firstCount() : null; } catch (e) {}
    __fs.writeFileSync(${JSON.stringify(OUT)} + '/' + tag + '.' + process.pid + '.json', JSON.stringify({ tag, day: state.world && state.world.day, n: state.routeCache.size, primed: state._routePrimed, stale: state._routeStale, t699: global.__t699K ? global.__t699K.size : 0, first: f1, rows, src })); } catch (e) { __fs.writeFileSync(${JSON.stringify(OUT)} + '/err.' + process.pid, String(e && e.stack)); } };
  let __n = 0; const __o = module.exports.onGameTick; if (__o) module.exports.onGameTick = function () { const r = __o.apply(this, arguments); __n++; if (__n === 1) __dump('boot'); if (__n === 300) __dump('boot300'); return r; };
  process.on('exit', () => __dump('exit')); }
`;
  }
  return _c.call(this, content, filename);
};
