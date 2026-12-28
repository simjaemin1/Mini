// [T2428] spot-hook 결과 표 — node spottab.js <spot*.json …> · node spottab.js nbr <nbr*.json …>
'use strict';
const fs = require('fs'), a = process.argv.slice(2), P = (x, y) => (100 * x / y).toFixed(1) + ' %';
if (a[0] === 'nbr') { for (const f of a.slice(1)) { const L = JSON.parse(fs.readFileSync(f)), w = L.filter((q) => q.route), s = (k) => w.reduce((t, q) => t + q[k], 0);
  console.log(f.split('/').pop(), '짝', L.length, '교역로 있음', w.length, '없음', L.length - w.length, '| 손님 자리', s('n'), '길까지 155걸음 밖(답 없음)', s('off'), P(s('off'), s('n')), '그 가운데 그 마을까지 650칸 안', s('off650'), '| 하나라도 있는 짝', w.filter((q) => q.off).length, '| 많은 짝', w.filter((q) => q.off).sort((x, y) => y.off / y.n - x.off / x.n).slice(0, 5).map((q) => `${q.from}→${q.to} ${P(q.off, q.n)}`).join(' · ')); } process.exit(0); }
const L = a.flatMap((f) => JSON.parse(fs.readFileSync(f)));
for (const K of ['lot', 'shelter']) { const R = L.filter((r) => r.kind.startsWith(K)), T = [0, 1, 2].map((i) => R.reduce((t, r) => t.map((v, j) => v + r.B[i][j]), [0, 0, 0, 0, 0, 0]));
  console.log(`\n${K} 목표 ${R.length}곳 · 마을 ${new Set(R.map((r) => r.id)).size}`); T.push(T.reduce((x, y) => x.map((v, i) => v + y[i])));
  T.forEach((b, i) => console.log(['10~60', '60~120', '120~180', '모두'][i], '칸', b[0], '| 막힘', b[1], P(b[1], b[0]), '| 1.5배', b[2], '| 길 없음', b[3], '| 155걸음 넘음', P(b[4], b[0]), '| 320 넘음', P(b[5], b[0])));
  const by = {}; for (const r of R) { const q = by[r.name] = by[r.name] || [0, 0]; for (const b of r.B) { q[0] += b[0]; q[1] += b[1]; } } const S = Object.entries(by).map(([n, q]) => [n, q[1] / q[0]]).sort((x, y) => y[1] - x[1]);
  console.log('많이 막히는 마을', S.slice(0, 10).map(([n, p]) => `${n} ${(p * 100).toFixed(1)}`).join(' · '), '| 안 막히는', S.filter((x) => !x[1]).map((x) => x[0]).join(' · ')); }
