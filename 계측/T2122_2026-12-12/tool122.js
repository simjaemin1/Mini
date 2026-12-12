// tool122.js tag … — 석공 평균 · 도구 곳간 0 인 마을-날(사람 있는 마을) · 1–400
const fs = require('fs');
for (const t of process.argv.slice(2)) { const f = fs.readdirSync('out').find((x) => x.startsWith(t + '.o109.')); const o = JSON.parse(fs.readFileSync('out/' + f)); const c = o.cols, ix = (n) => c.indexOf(n);
  let n = 0, ma = 0, z = 0, vd = 0; for (const [d, R] of o.D) { n++; for (const v of R) { if (!v || !(v[ix('N')] > 0)) continue; vd++; ma += v[ix('mason')] || 0; if (!((v[ix('tool')] || 0) + (v[ix('bronze')] || 0) + (v[ix('iron')] || 0) > 0)) z++; } }
  console.log(`${t}: 석공 평균 ${(ma / n).toFixed(1)} · 도구 곳간 0 마을-날 ${z} / ${vd}`); }
