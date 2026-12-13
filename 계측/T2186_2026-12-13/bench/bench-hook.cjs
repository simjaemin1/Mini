'use strict';
// T2186 덧(재기만 · 제품 0): 뜬 세계(w.db 날 100)에서 원자 저장 직렬화(serializeEcon 51 + _t728Meta) ms 를 온 칸 ↔ 다시 셀 수 있는 넷 뺌으로 견주고,
// 닿음 집합 둘(_t427R · _t719N)을 처음부터 다시 넓히는 CPU 초 · _oreCells 다시 셈(같은가) · 그림자 시세 다시 셈(같은가)을 잰다. 소스는 메모리에서 내보냄 한 줄만 덧붙임.
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2186B_OUT; if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]villages\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8');
  s += '\nmodule.exports.__t2186B = { serializeEcon, _t728Meta, _t1340Ctx, st: () => state, VK: _T1340_VKEYS, KK: (typeof _T728_KEEP_KEYS !== "undefined" ? _T728_KEEP_KEYS : null), oreCells: (v) => _oreCellsOf(v) };\n';
  return m._compile(s, f);
};
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const now = () => Number(process.hrtime.bigint()) / 1e6;
let done = false;
const t = setInterval(() => {
  if (done) return;
  const Vv = find(/[\\/]server[\\/]villages\.js$/); if (!Vv || !Vv.__t2186B || !Vv.__t1551) return;
  const st = Vv.__t1551.st(); if (!st.ready || !st.world || st.tickJobs || st._t731 || !st.deps || !st.deps.npcReachBegin) return;
  if (!(st._t2186Wait = (st._t2186Wait || 0) + 1) || st._t2186Wait < 200) return;   // 첫 틱들(도장 다시 찍기 · 첫 배정)이 지난 뒤 — 약 10초
  done = true; clearInterval(t);
  const B = Vv.__t2186B, out = { day: st.world.day, vils: 0, arms: {} };
  try {
    const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)); out.vils = VS.length;
    const ser = (tag, reps) => { const r = []; for (let k = 0; k < reps; k++) { const C = B._t1340Ctx(Date.now()); const t0 = now(); let bytes = 0; for (const v of VS) bytes += B.serializeEcon(v.econ, C).length; const t1 = now(); const meta = B._t728Meta(C); const t2 = now(); r.push({ rowsMs: +(t1 - t0).toFixed(0), rowBytes: bytes, metaMs: +(t2 - t1).toFixed(0), metaBytes: meta.length }); } out.arms[tag] = r; };
    ser('full', 3);
    // 뺌 팔: _T1340_VKEYS 에서 셋 · T728 남김 칸에서 시세 캐시 둘
    const DROP = ['_t427R', '_t719N', '_oreCells'], vk0 = B.VK.slice();
    for (const k of DROP) { const i = B.VK.indexOf(k); if (i >= 0) B.VK.splice(i, 1); }
    const kk = []; if (B.KK) for (const k of ['_priceCache', '_priceCacheDay']) if (B.KK.has(k)) { B.KK.delete(k); kk.push(k); }
    out.dropKK = kk;
    ser('lean', 3);
    B.VK.length = 0; for (const k of vk0) B.VK.push(k); for (const k of kk) B.KK.add(k);
    ser('full2', 1);
    // 칸 크기(온 칸 판에서)
    const sz = {}; for (const k of DROP) { let n = 0, e = 0; for (const v of VS) { const M = v[k]; if (M instanceof Map) { e += M.size; } else if (M) n += JSON.stringify(M).length; } sz[k] = { entries: e, jsonBytes: n }; } out.sz = sz;
    // 다시 넓히기 CPU — 같은 시작 점에서 처음부터 끝까지(술어 · 상자 같음) · 같은가(집합 크기)
    const dp = st.deps; const re = {};
    for (const k of ['_t427R', '_t719N']) { let n = 0, ms = 0, same = 0, diff = 0, maxMs = 0, notDone = 0; const per = [];
      for (const v of VS) { const M = v[k]; if (!(M instanceof Map)) continue; let vm = 0;
        for (const e of M.values()) { if (!e || !e.S) continue; if (!e.S.done) { notDone++; continue; } const t0 = now(); const S = dp.npcReachBegin(e.S.ax, e.S.ay); dp.npcReachStep(S, null); const d = now() - t0; ms += d; vm += d; n++; if (d > maxMs) maxMs = d;
          const sz0 = e.S.set ? (e.S.set.size != null ? e.S.set.size : e.S.set.length) : (e.S.n != null ? e.S.n : null), sz1 = S.set ? (S.set.size != null ? S.set.size : S.set.length) : (S.n != null ? S.n : null);
          if (sz0 === sz1) same++; else diff++; }
        per.push([v.name, M.size, +vm.toFixed(0)]); }
      per.sort((a, b) => b[2] - a[2]); re[k] = { n, ms: +ms.toFixed(0), maxMs: +maxMs.toFixed(1), same, diff, notDone, top: per.slice(0, 5), sKeys: (() => { for (const v of VS) { const M = v[k]; if (M instanceof Map && M.size) { const e = M.values().next().value; return Object.keys(e.S); } } return null; })() }; }
    out.reach = re;
    // 광맥 칸 다시 셈
    { let ms = 0, same = 0, diff = 0; for (const v of VS) { const old = v._oreCells; const j0 = JSON.stringify(old === undefined ? null : old); delete v._oreCells; const t0 = now(); let r = null; try { r = B.oreCells(v); } catch (e) { r = 'err:' + e.message; } ms += now() - t0; const j1 = JSON.stringify(v._oreCells === undefined ? null : v._oreCells); if (j0 === j1) same++; else diff++; v._oreCells = old; } out.ore = { ms: +ms.toFixed(0), same, diff }; }
    // 그림자 시세 다시 셈
    { const E = require(require('path').join(process.cwd(), 'sim', 'economy-sim-v2.js')); let ms = 0, same = 0, diff = 0, none = 0; for (const v of VS) { const e = v.econ; if (!e._priceCache) { none++; continue; } const t0 = now(); const p = E.computeShadowPrices ? E.computeShadowPrices(e) : null; ms += now() - t0; if (JSON.stringify(p) === JSON.stringify(e._priceCache)) same++; else diff++; } out.price = { ms: +ms.toFixed(1), same, diff, none, fn: !!E.computeShadowPrices }; }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 1200); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.exit(0);
}, 50);
