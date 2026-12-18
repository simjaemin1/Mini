// T2278 마을 표 — node vil.js <시드>  : 끔 ↔ 켬 날 400 마을별 사람 차가 큰 마을 10 과 그 마을 직업 차(어부 · 사냥꾼 · 채집꾼 · 농부 · 나무꾼 · 석공)
const fs = require('fs'); const D = process.env.T2278_DIR || '/tmp/t2278/'; const s = process.argv[2] || '7';
const rd = (f) => JSON.parse(fs.readFileSync(D + f, 'utf8'));
const A = rd(`obs-off.s${s}.json`).snaps['400'], B = rd(`obs-on.s${s}.json`).snaps['400'];
const J = ['fisher', 'hunter', 'forager', 'farmer', 'lumberjack', 'mason'], K = ['어', '사', '채', '농', '나', '석'];
const R = Object.keys(A).filter((n) => B[n]).map((n) => ({ n, a: A[n].N, b: B[n].N, d: B[n].N - A[n].N, j: J.map((k) => ((B[n].jobs || {})[k] || 0) - ((A[n].jobs || {})[k] || 0)) }));
R.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
const kind = {}; for (const r of R) { const k = r.n.replace(/[0-9]+$/, ''); const X = kind[k] || (kind[k] = { d: 0, j: J.map(() => 0) }); X.d += r.d; r.j.forEach((x, i) => { X.j[i] += x; }); }
console.log(`시드 ${s} 마을 종류별 사람 차(켬 − 끔) · 직업 차 ${K.join(' ')}`); for (const [k, X] of Object.entries(kind)) console.log(`  ${k} ${X.d >= 0 ? '+' : ''}${X.d} · ${X.j.join(' ')}`);
console.log('사람 차 큰 마을 10:'); for (const r of R.slice(0, 10)) console.log(`  ${r.n} ${r.a} → ${r.b} (${r.d >= 0 ? '+' : ''}${r.d}) · ${r.j.join(' ')}`);
