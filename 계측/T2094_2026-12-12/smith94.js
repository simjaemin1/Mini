// smith94.js <o94 파일> — 덧: 대장장이 · 갑옷장이 식 닳는 몫(재고 × 0.0004) ↔ 실제 닳음(v2 쓰는 닳음 + 썩음) · 구간별 · 온 세계
const fs = require('fs'); const j = JSON.parse(fs.readFileSync(process.argv[2])); const c = j.cols; const ix = (n) => c.indexOf(n);
const W = [[1, 100], [101, 250], [251, 400], [401, 600], [601, 800]];
console.log('| 구간 | 무기 곳간(평균) | 검 몫(평균) | 식 검 닳음 ÷ 날 | 실제 무기 쓰는 닳음 ÷ 날 | 실제 무기 썩음 ÷ 날 | 식 ÷ 실제 | 전사 몫 쓰는 닳음(전사 × 0.01) | 식 ÷ 전사 몫 | 갑옷 곳간 | 식 갑옷 닳음 | 실제 갑옷 쓰는 닳음 | 실제 갑옷 썩음 | 식 ÷ 실제 | 전사 · 사냥꾼(평균) | 대장장이 · 갑옷장이(평균) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [a, b] of W) { const R = j.D.filter((r) => r[0] >= a && r[0] <= b); if (!R.length) continue; const n = R.length;
  const S = (k) => R.reduce((s, r) => s + r[1].reduce((t, v) => t + (v && v[ix(k)] != null ? +v[ix(k)] : 0), 0), 0) / n;
  const fs_ = S('fSwWear'), wu = S('wUse'), wr = S('wRot'), fa = S('fArWear'), au = S('aUse'), ar = S('aRot');
  const f = (x, d = 2) => (+x).toFixed(d);
  console.log(`| ${a}–${b} | ${f(S('weapon'), 0)} | ${f(S('swordStock'), 0)} | ${f(fs_, 3)} | ${f(wu, 3)} | ${f(wr, 3)} | ${f(fs_ / Math.max(1e-9, wu + wr))} | ${f(S('warrior') * 0.01, 3)} | ${f(fs_ / Math.max(1e-9, S('warrior') * 0.01))} | ${f(S('armor'), 0)} | ${f(fa, 3)} | ${f(au, 3)} | ${f(ar, 3)} | ${f(fa / Math.max(1e-9, au + ar))} | ${f(S('warrior'), 0)} · ${f(S('hunter'), 0)} | ${f(S('smithN'), 1)} · ${f(S('armorsmithN'), 1)} |`); }
