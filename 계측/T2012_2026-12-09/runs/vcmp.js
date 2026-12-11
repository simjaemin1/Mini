// node vcmp.js a.obs.json b.obs.json — 날 400 마을별 사람 · 굶어 죽음 누계 · 떠남 누계 차(큰 것부터)
const [A, B] = process.argv.slice(2).map((f) => require(f));
const last = (J) => { const m = new Map(); for (const r of J.rows) if (r[0] === 400) m.set(r[1], r); return m; };
const a = last(A), b = last(B), out = [];
for (const [k, ra] of a) { const rb = b.get(k) || [0, k, 0, 0, 0, 0, 0, 0, 0]; out.push([A.names[k], ra[2], rb[2], rb[2] - ra[2], ra[4], rb[4], ra[8], rb[8]]); }
out.sort((x, y) => Math.abs(y[3]) - Math.abs(x[3]) || (y[5] - x[5]));
console.log('마을 · 사람 a → b (차) · 굶어 죽음 a → b · 떠남 a → b');
for (const r of out.slice(0, +(process.argv[4] || 8))) console.log(r.join(' · '));
