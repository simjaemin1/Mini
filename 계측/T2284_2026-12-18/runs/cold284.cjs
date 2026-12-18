// cold284.cjs — T2284 값 무변 · 존만: econ 날마다 마을별 죽음 누계 [추위 _coldDeadTot · 굶어 _fdDeadTot · 늙어 _natDeadTot · 전쟁 _warDeadTot · 모두 _deadTot] → T2284_COLD(없으면 T2272_WHO 옆 .cold.jsonl)
if (!/zone\.js$/.test(String(process.argv[1] || ''))) return;
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'); const OUT = process.env.T2284_COLD || (process.env.T2272_WHO ? process.env.T2272_WHO.replace(/\.who\.jsonl$/, '.cold.jsonl') : null); if (!OUT) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let VV = null, last = -1;
setInterval(() => { try {
  if (!VV) VV = find(/[\\/]server[\\/]villages\.js$/); if (!VV || !VV.__t1551 || !VV.econDay) return;
  const st = VV.__t1551.st(); if (!st || !st.ready) return; const d = VV.econDay(); if (d == null || d === last) return; last = d;
  const v = {}; for (const x of st.villages || []) { const e = x.econ; if (!e) continue; v[x.name] = [e._coldDeadTot || 0, e._fdDeadTot || 0, e._natDeadTot || 0, e._warDeadTot || 0, e._deadTot || 0]; }
  fs.appendFileSync(OUT, JSON.stringify({ d, v }) + '\n');
} catch (er) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(er && er.stack).slice(0, 300) }) + '\n'); } catch (e) {} } }, 250).unref();
