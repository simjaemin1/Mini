// T2183 관찰기(T2174 obs74 + 곁일 나무 그날 장부 wb)(값 무변 · 메모리 안 글자 덧) — 마을마다 그날 나무 쓰임(econ 폴드 직전 `_consDay` 전부 · 땔감 몫 · 바람) · 고리 실제 나무(그루 · kg · 종) · 곳간 나무.
//   ① economy-sim.js: 폴드(`_consDay` → `_consEMA`) 직전 어제 쓴 것 전부를 넘김 · 땔감 줄(`v._fuelCov = …`) 뒤 그날 땔감 바람 · 짚 · 하급 · 통나무.
//   ② villages.js: 내보내기에 `__t2183x.ring` = `_t398Cells(v).xy`(본업 나무꾼 · T2165 곁일이 읽는 고리 그 함수).
const fs = require('fs'); const Module = require('module'); const OUT = process.env.LIVE_OUT;
const isZone = /zone\.js$/.test(String(process.argv[1] || ''));
if (OUT && isZone && require('worker_threads').isMainThread) {
  const F1 = '    const d = v._consDay, e = v._consEMA || (v._consEMA = {});\n    if (d) {\n';
  const F1b = '    const d = v._consDay, e = v._consEMA || (v._consEMA = {});\n    if (d && global.__t2183c) global.__t2183c(v, d);\n    if (d) {\n';
  const F2 = '  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;\n';
  const F2b = F2 + '  if (global.__t2183f) global.__t2183f(v, fuelNeed, strawFuel, _lowFuel, fuelFromWood);\n';
  const X = '  T1422_SIDE_WORK, t1422Stat, ';
  const oc = Module.prototype._compile;
  Module.prototype._compile = function (src, fn) {
    if (/[\\/]sim[\\/]economy-sim\.js$/.test(fn)) { const a = src.indexOf(F1) >= 0, b = src.indexOf(F2) >= 0; if (a) src = src.replace(F1, F1b); if (b) src = src.replace(F2, F2b); fs.appendFileSync(OUT, JSON.stringify({ hook: fn, fold: a, fuel: b }) + '\n'); }
    if (/[\\/]server[\\/]villages\.js$/.test(fn) && src.indexOf(X) >= 0) { src = src.replace(X, '  __t2183x: { ring: (v) => _t398Cells(v).xy },\n' + X); fs.appendFileSync(OUT, JSON.stringify({ hook: fn, ring: true }) + '\n'); }
    return oc.call(this, src, fn);
  };
  const C = new WeakMap(), FU = new WeakMap();
  global.__t2183c = (v, d) => { C.set(v, Object.assign({}, d)); };
  global.__t2183f = (v, need, straw, low, wood) => { FU.set(v, { need, straw, low, wood }); };
  const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
  let VV = null, E = null, FW = null, lastD = -1;
  setInterval(() => {
    try {
      if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/); if (!FW) FW = find(/[\\/]server[\\/]fell-work\.js$/) || require(require('path').join(process.cwd(), 'server/fell-work.js'));
      if (!VV || !E || !VV.__t1551) return; const st = VV.__t1551.st(); if (!st || !st.ready || !st.world) return;
      const d = st.world.day | 0; if (d === lastD) return; const prevD = lastD; lastD = d;
      const deps = st.deps || {}; const row = { d, closedDay: prevD, up: Math.round(process.uptime()), v: {} };
      const byEcon = new Map(); for (const x of (st.villages || [])) if (x.econ) byEcon.set(x.econ, x);
      for (const e of st.world.villages) { const x = byEcon.get(e); const N = (e.npcs || []).length; const s = e.storage || {};
        const c = C.get(e) || {}, f = FU.get(e) || null;
        const o = { N, wood: +(s.wood || 0).toFixed(2), cov: typeof e._fuelCov === 'number' ? +e._fuelCov.toFixed(3) : null,
          use: +(c.wood || 0).toFixed(3), fuel: f ? { need: +f.need.toFixed(3), straw: +f.straw.toFixed(3), low: +f.low.toFixed(3), wood: +f.wood.toFixed(3) } : null,
          lj: (e.counts && e.counts.lumberjack) | 0, terr: x && x._terrSet ? x._terrSet.size : 0 };
        if (x && VV.__t2183x && deps.t325TreesAtCell) { try { const xy = VV.__t2183x.ring(x); let cells = 0, tc = 0, sc = 0, kg = 0, kgM = 0, sp = {};
          for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; cells++; const a = deps.t325TreesAtCell(xy[i], xy[i + 1]); if (!a) continue;
            for (const t of a) { const m = FW.massKg(t.r, t.type, 1); kg += m; if (t.type === 'sapling') sc++; else { tc++; kgM += m; } const k = t.sp || '-'; sp[k] = (sp[k] || 0) + 1; } }
          o.ring = { cells, trees: tc, sap: sc, kg: Math.round(kg), kgM: Math.round(kgM), sp }; } catch (er) { o.ringErr = String(er && er.message).slice(0, 80); } }
        if (x && VV._t2154Probe && VV._t2154Probe.woodDay) { try { o.wb = VV._t2154Probe.woodDay(x); } catch (er) {} }
        row.v[e.name || e.id] = o; }
      try { row.st = VV.t2154Stat ? VV.t2154Stat() : null; } catch (er) {}
      fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
    } catch (er) { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.message).slice(0, 200) }) + '\n'); }
  }, 250);
}
