// run800.js <tag> — 끊지 않은 800날 판: 날 400 · 800 사람 · 굶어 죽음 · 빈 마을 · 떠남 · 농촌 석기 몫 · 밭 곱 · 석공(구간 평균)
const fs = require('fs'); const t = process.argv[2]; const dir = 'out';
const f = fs.readdirSync(dir).find((x) => x.startsWith(t + '.o94.')); const j = JSON.parse(fs.readFileSync(dir + '/' + f)); const c = j.cols; const ix = (n) => c.indexOf(n);
const sd = dir + '/sbc/' + t; const sf = fs.existsSync(sd) ? fs.readdirSync(sd).find((x) => /^sbc-\d+\.json$/.test(x)) : null; const S = sf ? JSON.parse(fs.readFileSync(sd + '/' + sf)) : null;
const K = j.names.map((n, i) => /^농촌/.test(n) ? i : -1).filter((i) => i >= 0);
const row = (d) => j.D.find((x) => x[0] === d);
const at = (d) => { const r = row(d); if (!r) return null; const R = r[1]; let N = 0, fd = 0, em = 0, empty = 0, mas = 0; R.forEach((v) => { if (!v) return; N += v[ix('N')]; fd += v[ix('fdDeadTot')] || 0; em += v[ix('emigTot')] || 0; if (!(v[ix('N')] > 0)) empty++; }); for (const k of K) if (R[k]) mas += R[k][ix('mason')]; const sp = S && S.rows ? (S.rows.find((x) => x[0] === d) || [0, null])[1] : null; return { d, N, sbc: sp ? sp.reduce((s, x) => s + x, 0) : null, fd, em, empty, mas }; };
const agg = (a0, b0) => { let sh = 0, dp = 0, fm = 0, mas = 0, n = 0; for (const [d, R] of j.D) { if (d < a0 || d > b0) continue; for (const k of K) { const r = R[k]; if (!r || r.length < 5) continue; const td = r[ix('toolDeps')], s = r[ix('toolShare')]; mas += r[ix('mason')]; n++; if (td > 0 && s != null) { sh += s * td; dp += td; fm += (s * (r[ix('toolQ')] || 1.4) + (1 - s) * 0.25) * td; } } } return [sh / dp, fm / dp, mas / Math.max(1, n) ]; };
console.log('last day', j.D[j.D.length - 1][0], 'sbc', S ? 'yes' : 'no');
for (const d of [100, 365, 400, 600, 700, 800]) console.log(JSON.stringify(at(d)));
for (const [a, b] of [[1, 100], [101, 400], [401, 600], [601, 800]]) { const A = agg(a, b); console.log(`${a}–${b} 농촌 석기 몫 ${(100 * A[0]).toFixed(0)} % · 밭 곱 ${A[1].toFixed(2)} · 농촌 마을당 석공 ${A[2].toFixed(2)}`); }
