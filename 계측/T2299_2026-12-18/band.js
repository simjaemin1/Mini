// 흔들림 띠 — 두 판의 마을별 사람(날 D)을 견줘 5 % 넘게 다른 마을 수 · node band.js <날> <판 A> <판 B> [...쌍]
const L = require('./ld.js'); const D = +process.argv[2]; const a = process.argv.slice(3);
for (let i = 0; i < a.length; i += 2) {
  const A = L.obs(a[i]), B = L.obs(a[i + 1]), ci = A.cols.indexOf('N'); const ra = A.days[D], rb = B.days[D];
  let lo = 0, hi = 0, n = 0, sa = 0, sb = 0, worst = []; const vs = Object.keys(ra).filter((k) => !k.startsWith('_'));
  for (const v of vs) { const x = ra[v][ci], y = rb[v] ? rb[v][ci] : 0; n++; sa += x; sb += y; const f = x ? (y - x) / x : 0; if (f < -0.05) lo++; if (f > 0.05) hi++; worst.push([f, v]); }
  worst.sort((p, q) => p[0] - q[0]);
  console.log(`${a[i]} → ${a[i + 1]} 날 ${D}: 마을 ${n} · 5 % 넘게 준 ${lo} · 5 % 넘게 는 ${hi} · 사람 ${sa} → ${sb} · 가장 준 ${worst.slice(0, 3).map((w) => w[1] + ' ' + Math.round(w[0] * 1000) / 10 + '%').join(' · ')}`);
}
