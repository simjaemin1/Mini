// ⑧ 불일치 쌍마다 — 캐시를 마지막에 적은 자리 · 그때 날 · 지금 규칙 문 · 날 문 견줌
const Module = require('module'), _c = Module.prototype._compile;
const LOG = '/tmp/t1952/rp3.log';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) if (lines[i].includes('state.routeCache.set(')) lines[i] = lines[i].split('state.routeCache.set(').join(`__RS('L${i + 1}', `);
    content = lines.join('\n');
    content = "const __LS = new Map(); function __RS(tag, k, v) { __LS.set(String(k), tag + ' day=' + (state.world && state.world.day) + ' rv=' + RoadRule._S.ver + ' cg=' + (state.roads && state.roads.coarseGen ? state.roads.coarseGen() : '-') + ' ' + new Error().stack.split('\\n').slice(2, 5).map((s) => s.trim().replace(/\\(.*villages\\.js:/, '(:').replace(/^at /, '')).join(' < ')); return state.routeCache.set(k, v); }\n" + content;
    const b = "      if (!same) { bad++; if (!first) first = key; }";
    if (content.indexOf(b) < 0) throw new Error('hook b');
    content = content.replace(b, "      if (!same && bad < 60) { let alt = null; try { alt = computeRoutePts(a.ccx * SZ + SZ / 2, a.ccy * SZ + SZ / 2, b.ccx * SZ + SZ / 2, b.ccy * SZ + SZ / 2); } catch (e) {} const J = (x) => JSON.stringify(x || null); require('fs').appendFileSync('" + LOG + "', 'MIS ' + key + ' rule==cache ' + (J(alt) === J(pts)) + ' rule==res ' + (J(alt) === J(re)) + ' step1ok(cache) ' + _t1440Step1Ok(key, pts) + ' plen c ' + (pts ? Math.round(RoadRule.plen(pts)) : '-') + ' r ' + (re ? Math.round(RoadRule.plen(re)) : '-') + ' | now rv=' + RoadRule._S.ver + ' cg=' + (state.roads && state.roads.coarseGen ? state.roads.coarseGen() : '-') + ' | ' + (__LS.get(key) || 'primed/none') + '\\n'); }\n" + b);
  }
  return _c.call(this, content, filename);
};
