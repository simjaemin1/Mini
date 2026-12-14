'use strict';
// T2205 덧(재기만 · 제품 0): 뜬 세계에서 원자 저장 메타(`_t728Meta(checkpoint)`)의 윗 칸별 ms · 바이트. 메모리에서 내보냄 한 줄만 덧붙임.
const fs = require('fs'), Module = require('module');
const OUT = process.env.T2205M_OUT; if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]villages\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8');
  s += '\nmodule.exports.__t2205M = { meta: _t728Meta, ctx: _t1340Ctx, st: () => state, fn: { t742: (C) => T742_ZONE ? _t742MetaOut(C) : null, t1167: (C) => T1167_WAR ? _t1167Pack(C) : null, t1034: (C) => T1034_KEEP ? _t1034Pack(C) : null, t1321: () => T1321_XZ_KEEP ? _t1321Pack() : null, t1340: (C) => T1340_EXACT ? _t1340EconPack(C) : null, t1517WarSnap: (C) => T1517_WAR_SNAP ? _warSnapPack(C) : null, t1324: () => T1324_XZ_MIGRATE ? _t1324Pack() : null } };\n';
  return m._compile(s, f);
};
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const now = () => Number(process.hrtime.bigint()) / 1e6; let n = 0;
const t = setInterval(() => {
  const Vv = find(/[\\/]server[\\/]villages\.js$/); if (!Vv || !Vv.__t2205M || !Vv.__t1551) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || st.tickJobs || st._t731 || st._t1340Restamp || !st.deps) return; if (++n < 200) return; clearInterval(t);
  const B = Vv.__t2205M, out = { day: st.world.day, whole: [], keys: {}, sub: {} };
  try {
    for (let r = 0; r < 3; r++) { const C = B.ctx(Date.now()); const t0 = now(); const s = B.meta(C); out.whole.push({ ms: +(now() - t0).toFixed(0), bytes: s.length }); if (r === 0) { const o = JSON.parse(s); for (const k of Object.keys(o)) out.keys[k] = { bytes: JSON.stringify(o[k]).length };
      for (const k of ['t1340', 't742', 't1517WarSnap']) if (o[k] && typeof o[k] === 'object') { out.sub[k] = {}; for (const q of Object.keys(o[k])) out.sub[k][q] = JSON.stringify(o[k][q]).length; } } }
    for (const [k, f] of Object.entries(B.fn)) { const ms = []; let bytes = 0; for (let r = 0; r < 3; r++) { const C = B.ctx(Date.now()); const t0 = now(); const P = f(C); const s = P == null ? '' : JSON.stringify(P); ms.push(+(now() - t0).toFixed(1)); bytes = s.length; } out.keys[k] = Object.assign(out.keys[k] || {}, { packMs: ms, packBytes: bytes }); }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 1200); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.kill(process.pid, 'SIGKILL');
}, 50);
