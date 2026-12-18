// T2241 덧 — 정본(끔) 세계 나무꾼 0 덫 마을 전수 · T2238 끔 관찰 원본(k = T2177 나무 장부 · g = T2238 마을 날) · node trap.js [dir=/dev/shm/t2238/out]
//   마을마다: 400날 나무 생산 ÷ 사람-날 · 나무꾼 0 인 날 · 겨울(날 275 ~ 364) 땔감 채움 < 1 날 · 날 400 사람 · 들여온 나무 누계 — 사람당 생산 하위 12 곳
const fs = require('fs'); const A = process.argv[2] || '/dev/shm/t2238/out';
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const f1 = (x) => (Math.round(x * 100) / 100).toLocaleString('en-US');
for (const s of [1020, 7, 42]) { const k = ld(`${A}/k-off-${s}.json`); if (!k) { console.log(`\n## 시드 ${s} — 끔 관찰 원본 없음(T2238 은 끔 42 를 안 돌림 · 정본 수만)`); continue; }
  const I = {}; k.cols.forEach((c, i) => (I[c] = i)); const ds = Object.keys(k.days).filter((x) => /^\d+$/.test(x)).map(Number).sort((a, b) => a - b), L = ds[ds.length - 1]; const R = {};
  for (const d of ds) { const row = k.days[d]; for (const v in row) { if (v[0] === '_') continue; const q = row[v], r = R[v] || (R[v] = { pd: 0, prod: 0, lj0: 0, win: 0, imp: 0, N: 0 }); r.pd += q[I.N]; r.prod += q[I.prod]; if (q[I.lj] === 0) r.lj0++; if (d >= 275 && d <= 364 && q[I.fuelCov] < 1) r.win++; r.imp = q[I.impCum]; if (d === L) r.N = q[I.N]; } }
  const rows = Object.entries(R).map(([v, r]) => [v, r.prod / Math.max(1, r.pd), r]).sort((a, b) => a[1] - b[1]);
  const all0 = rows.filter((x) => x[2].lj0 >= ds.length * 0.9).length, any0 = rows.filter((x) => x[2].lj0 > 0).length, winV = rows.filter((x) => x[2].win > 0).length;
  console.log(`\n## 시드 ${s} — 날 ${ds.length} · 나무꾼 0 인 날이 90 % 넘는 마을 ${all0} · 나무꾼 0 인 날이 하루라도 있는 마을 ${any0} · 겨울 땔감 < 1 날이 있는 마을 ${winV}`);
  console.log('| 마을 | 사람당 하루 나무 생산 | 나무꾼 0 인 날 | 겨울 땔감 < 1 날 | 들여온 나무 누계 | 날 400 사람 |'); console.log('|---|---|---|---|---|---|');
  for (const [v, x, r] of rows.slice(0, 12)) console.log(`| ${v} | ${f1(x)} | ${r.lj0} | ${r.win} | ${Math.round(r.imp).toLocaleString('en-US')} | ${r.N} |`); }
