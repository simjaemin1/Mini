// 나무 몰림 사건 셈 — 마을 곳간 나무가 5 밑이었다가 6날 안에 300 을 넘은 번(같은 마을은 20날에 한 번) · node glut.js <판 폴더…>
const L = require('./ld.js');
for (const d of process.argv.slice(2)) {
  const O = L.obs(d), ci = O.cols.indexOf('wood'); const days = Object.keys(O.days).map(Number).filter((x) => x <= 339).sort((a, b) => a - b);
  const vs = Object.keys(O.days[days[days.length - 1]]).filter((k) => !k.startsWith('_'));
  let n = 0; const ev = [];
  for (const v of vs) { let last = -99; for (const t of days) { const r = O.days[t][v]; if (!r || r[ci] >= 5 || t - last < 20) continue; for (let u = t + 1; u <= t + 6; u++) { const q = O.days[u] && O.days[u][v]; if (q && q[ci] > 300) { n++; ev.push(v + '@' + u + ':' + Math.round(q[ci])); last = t; break; } } } }
  console.log(d, '몰림', n);
}
