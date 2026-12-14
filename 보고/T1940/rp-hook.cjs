// T1940 route-persist 켬 — 선계산 멈춤 · ⑧ 불일치 가르기(메모리 안 글자 덧붙임 · 파일에 적음)
const Module = require('module'), _c = Module.prototype._compile;
const LOG = '/tmp/t1940/rp.log';
Module.prototype._compile = function (content, filename) {
  if (/server\/villages\.js$/.test(filename)) {
    content = "const __L = (s) => require('fs').appendFileSync('" + LOG + "', process.pid + ' ' + s + '\\n');\n" + content;
    const a = "  const pair = q[0];\n  let fin = true;";
    if (content.indexOf(a) < 0) throw new Error('hook a');
    content = content.replace(a, a + "\n  { const k0 = _routeKey(pair[0], pair[1]).key; globalThis.__wk = globalThis.__wk || {}; const w = globalThis.__wk[k0] = globalThis.__wk[k0] || { n: 0 }; w.n++; if (w.n === 50 || w.n === 500 || w.n === 5000) __L('WARMSTUCK ' + k0 + ' calls=' + w.n + ' left=' + q.length + ' job=' + (_pathJob ? _pathJob.key : '-') + ' slice=' + TB.slice(TICK_SLICE_MS) + ' cached=' + (state.routeCache.has(k0)) + ' t1527=' + T1527_ROUTE_KEEP + ' t1541=' + T1541_ROUTE_AGE); }");
    const b = "      if (!same) { bad++; if (!first) first = key; }";
    if (content.indexOf(b) < 0) throw new Error('hook b');
    content = content.replace(b, "      if (!same && bad < 40) { let alt = null, r1 = null; try { alt = computeRoutePts(a.ccx * SZ + SZ / 2, a.ccy * SZ + SZ / 2, b.ccx * SZ + SZ / 2, b.ccy * SZ + SZ / 2); r1 = _computeRoutePts1(a.ccx * SZ + SZ / 2, a.ccy * SZ + SZ / 2, b.ccx * SZ + SZ / 2, b.ccy * SZ + SZ / 2); } catch (e) { alt = 'ERR ' + e.message; } const J = (x) => JSON.stringify(x || null); const f = RoadRule.firstGet ? RoadRule.firstGet(key) : null; __L('MISMATCH ' + key + ' cacheLen=' + (pts ? pts.length : 0) + ' resLen=' + (re ? re.length : 0) + ' syncRule==cache ' + (J(alt) === J(pts)) + ' raw1==res ' + (J(r1) === J(re)) + ' plen cache ' + (pts ? Math.round(RoadRule.plen(pts)) : '-') + ' res ' + (re ? Math.round(RoadRule.plen(re)) : '-') + ' first ' + (f ? Math.round(f.len) : '-') + ' pin ' + (() => { try { return RoadRule.pinOf ? !!RoadRule.pinOf(key) : '?'; } catch (e) { return 'e'; } })()); }\n" + b);
  }
  return _c.call(this, content, filename);
};
