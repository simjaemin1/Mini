// 덧: 켠 뒤 첫 50날 — 사람이 준 마을 · 직업이 한꺼번에 바뀐 마을(10날 사이 사람 25 % 넘게 다른 일)
const fs = require('fs'), D = '/tmp/t2064/';
for (const a of process.argv.slice(2)) { const o = JSON.parse(fs.readFileSync(D + a + '/obs.b400.json')); const M = o.M; const ds = [400, 410, 420, 430, 440, 450];
  let drop = 0, flip = 0, dropN = [], flipN = []; for (const n of Object.keys(M[400])) { const N0 = M[400][n].N; const mn = Math.min(...ds.slice(1).map((d) => M[d][n].N)); if (N0 > 0 && mn < N0) { drop++; dropN.push(n + ' ' + N0 + '→' + mn); }
    let mx = 0; for (let i = 1; i < ds.length; i++) { const p = M[ds[i - 1]][n], q = M[ds[i]][n]; const js = new Set([...Object.keys(p.c), ...Object.keys(q.c)]); let s = 0; for (const j of js) s += Math.abs((q.c[j] || 0) - (p.c[j] || 0)); const f = s / 2 / Math.max(1, q.N); if (f > mx) mx = f; }
    if (mx > 0.25) { flip++; flipN.push(n + ' ' + (100 * mx).toFixed(0) + '%'); } }
  const allmx = []; for (const n of Object.keys(M[400])) { let mx = 0; for (let i = 1; i < ds.length; i++) { const p = M[ds[i - 1]][n], q = M[ds[i]][n]; const js = new Set([...Object.keys(p.c), ...Object.keys(q.c)]); let s = 0; for (const j of js) s += Math.abs((q.c[j] || 0) - (p.c[j] || 0)); mx = Math.max(mx, s / 2 / Math.max(1, q.N)); } allmx.push(mx); } allmx.sort((x, y) => y - x); console.log(a, '10날 직업 바뀜 몫 큰 다섯', allmx.slice(0, 5).map((x) => (100 * x).toFixed(0) + '%').join(' '), '가운데', (100 * allmx[25]).toFixed(0) + '%');
  console.log(a, '사람 준 마을', drop, dropN.join(', '), '| 직업 25 %+ 바뀜', flip, flipN.join(', ')); }
