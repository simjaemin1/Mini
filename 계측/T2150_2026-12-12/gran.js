'use strict';
// T2150 덧: 정본(끔) 곳간 날치 분포 — node gran.js <obs json> [시드 이름]
//   날치 = 곳간 식량 환산 ÷ 사람(한 사람 하루 1 · 장부 "먹음" 과 같은 단위). 날 1 ~ 마지막.
const J = require(require('path').resolve(process.argv[2])), tag = process.argv[3] || '';
const ci = (n) => J.cols.indexOf(n), iN = ci('N'), iF = ci('food'), iFd = ci('fdTot');
const days = Object.keys(J.days).map(Number).sort((a, b) => a - b);
let vd = 0, u5 = 0, u10 = 0, u30 = 0; const per = {};
for (const d of days) for (const [v, r] of Object.entries(J.days[d])) {
  const N = r[iN]; if (!(N > 0)) continue; const x = r[iF] / N; vd++;
  if (x < 5) u5++; if (x < 10) u10++; if (x < 30) u30++;
  const p = per[v] || (per[v] = { min: Infinity, at: 0, u5: 0, runs: [], cur: null, fd0: r[iFd], fd1: r[iFd] });
  p.fd1 = r[iFd];
  if (x < p.min) { p.min = x; p.at = d; }
  if (x < 5) { p.u5++; if (!p.cur) p.cur = { a: d, b: d }; else p.cur.b = d; } else if (p.cur) { p.cur.back = d; p.cur.backX = x; p.runs.push(p.cur); p.cur = null; }
}
for (const p of Object.values(per)) if (p.cur) { p.runs.push(p.cur); p.cur = null; }
const pc = (k) => (100 * k / vd).toFixed(1) + ' %';
console.log(`## 시드 ${tag} · 마을-날 ${vd} · 5날 밑 ${u5} (${pc(u5)}) · 10날 밑 ${u10} (${pc(u10)}) · 30날 밑 ${u30} (${pc(u30)})`);
const low = Object.entries(per).sort((a, b) => a[1].min - b[1].min).slice(0, 3);
for (const [v, p] of low) console.log(`- ${v}: 가장 낮음 ${p.min.toFixed(1)}날(날 ${p.at}) · 5날 밑 ${p.u5}날 · 마디 ${p.runs.map((r) => `${r.a}~${r.b}${r.back ? ` → 날 ${r.back} ${r.backX.toFixed(1)}날로` : ' (끝까지)'}`).join(', ') || '없음'} · 굶어 죽음 ${p.fd1 - p.fd0}`);
