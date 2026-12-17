// 덧붙임: node an67b.js <out> <tag> — 날 200 ~ 400 가장 빨리 자란 농촌 셋
const fs = require('fs'); const [DIR, TAG] = process.argv.slice(2);
const f = fs.readdirSync(DIR).find((x) => x.startsWith(TAG + '.o67.')); const J = JSON.parse(fs.readFileSync(DIR + '/' + f));
const at = (d) => (J.D.find(([x]) => x === d) || [0, {}])[1]; const A = at(200), B = at(400) && Object.keys(at(400)).length ? at(400) : J.D[J.D.length - 1][1];
const g = Object.keys(A).map((n) => ({ n, a: A[n][0], b: (B[n] || [0])[0] })).filter((x) => x.a > 0).map((x) => ({ ...x, r: x.b / x.a })).sort((p, q) => q.b - q.a - (p.b - p.a)).slice(0, 3);
console.log(`## 덧붙임 — ${TAG} 날 200 ~ ${J.D[J.D.length - 1][0]} 가장 많이 자란 농촌 셋\n\n| 마을 | 사람 200 → 끝 | 사람÷K 가장 높은 날 | 곳간 날치 가장 낮은 날 | 곳간 날치 < 버틸 날인 날 수(처음 날) | 그동안 밭 곱 가장 낮음 | 굶어 죽음 |\n|---|---|---|---|---|---|---|`);
for (const x of g) { let mx = [0, 0], mn = [1e9, 0], lt = 0, ltd = null, mm = 9, fd0 = null, fd1 = 0;
  for (const [d, R] of J.D) { const r = R[x.n]; if (!r || d < 200) continue; if (fd0 == null) fd0 = r[18]; fd1 = r[18]; const nk = r[4] ? r[0] / r[4] : 0; if (nk > mx[0]) mx = [nk, d];
    if (r[15] != null && r[15] < mn[0]) mn = [r[15], d, r[16], r[0]]; if (r[15] != null && r[16] != null && r[15] < r[16]) { lt++; if (ltd == null) ltd = d; } if (r[19] && r[19][3] < mm) mm = r[19][3]; }
  console.log(`| ${x.n} | ${x.a} → ${x.b} | ${mx[0].toFixed(2)}(날 ${mx[1]}) | ${mn[0].toFixed(1)}(날 ${mn[1]} · 버틸 날 ${mn[2]} · 사람 ${mn[3]}) | ${lt}(${ltd}) | ${mm.toFixed(2)} | ${fd1 - fd0} |`); }
