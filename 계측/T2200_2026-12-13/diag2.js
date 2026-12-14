'use strict';
const fs = require('fs'); const OUT = process.env.T2200_OUT; if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const now = () => Number(process.hrtime.bigint()) / 1e6; let n = 0;
const t = setInterval(() => { const Vv = find(/[\\/]server[\\/]villages\.js$/); if (!Vv || !Vv.__t2200) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || st.tickJobs || st._t1340Restamp || !st.deps || !st.deps.npcReachBegin) return; if (Vv.__t2200.stat().pend) return; if (++n < 3) return; clearInterval(t);
  const dp = st.deps, r = { up: +process.uptime().toFixed(2), stat: Vv.__t2200.stat(), passes: [] };
  for (let p = 0; p < 2; p++) { let k = 0; const t0 = now(); for (const v of st.villages) for (const key of ['_t427R', '_t719N']) { const M = v[key]; if (!(M instanceof Map)) continue; for (const e of M.values()) for (const h of [e, e && e.pre]) { if (!h || !h.S || !h.S.done) continue; const S = dp.npcReachBegin(h.S.ax, h.S.ay); dp.npcReachStep(S, null); k++; } } r.passes.push({ n: k, ms: +(now() - t0).toFixed(0) }); }
  fs.writeFileSync(OUT, JSON.stringify(r)); process.kill(process.pid, 'SIGKILL'); }, 50);
