// (@regress 없음 — 계측 · T1919 §5) t1919-seed7.js <끔 JSON> <seen JSON> — 둘째 해(날 365 ~ 729) 출생 모자람을 막은 문으로 가름
//   마을-날마다 출생 b · 침상 문 gated(집 사람 ≥ 침상 상한) · 기근 문 famine · K 칸(있으면) — 마을마다 두 팔 차를 문 갈래로 더한다
const fs = require('fs'); const [A, S] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const ix = (r, c) => r.cols.indexOf(c);
const agg = (R) => { const m = {}, I = { d: ix(R, 'd'), vi: ix(R, 'vi'), N: ix(R, 'N'), born: ix(R, 'born'), g: ix(R, 'gated'), f: ix(R, 'famine'), hc: ix(R, 'hcap'), hn: ix(R, 'homeN'), lumb: ix(R, 'lumb') };
  for (const x of R.rows) { if (x[I.d] < 365 || x[I.d] > 729) continue; const k = R.names[x[I.vi]]; const o = m[k] = m[k] || { born: 0, gd: 0, gdB: 0, ngB: 0, days: 0, ngDays: 0, fam: 0, hcEnd: 0, lumb: 0, Nsum: 0 };
    o.days++; o.born += x[I.born]; o.Nsum += x[I.N]; o.lumb += x[I.lumb]; if (x[I.g] === 1) { o.gd++; o.gdB += x[I.born]; } else { o.ngDays++; o.ngB += x[I.born]; } if (x[I.f] === 1) o.fam++; if (x[I.d] === 729) o.hcEnd = x[I.hc]; }
  return m; };
const a = agg(A), s = agg(S); let tot = { dBorn: 0, dGd: 0 }; const rows = [];
for (const k of Object.keys(a)) { const x = a[k], y = s[k] || { born: 0, gd: 0, ngDays: 0, ngB: 0, fam: 0, hcEnd: 0, days: 0, Nsum: 0, lumb: 0 };
  const rate = x.ngDays ? x.ngB / x.ngDays : 0;   // 끔 팔에서 문 안 닫힌 날 하루 출생
  rows.push({ k, dBorn: y.born - x.born, dGated: y.gd - x.gd, lostAtGate: -(y.gd - x.gd) * rate, dFam: y.fam - x.fam, hcA: x.hcEnd, hcS: y.hcEnd, dLumbShare: +((y.lumb / Math.max(1, y.Nsum)) - (x.lumb / Math.max(1, x.Nsum))).toFixed(4) });
  tot.dBorn += y.born - x.born; tot.dGd += y.gd - x.gd; }
rows.sort((p, q) => p.dBorn - q.dBorn);
const sum = (f) => rows.reduce((t, r) => t + f(r), 0);
const ex = { dBorn: tot.dBorn, dGatedDays: tot.dGd, gateExplained: Math.round(sum((r) => r.lostAtGate)), villagesLosing: rows.filter((r) => r.dBorn < 0).length,
  ofLossInGatedMore: Math.round(sum((r) => r.dBorn < 0 && r.dGated > 0 ? r.dBorn : 0)), ofLossNoGatedMore: Math.round(sum((r) => r.dBorn < 0 && r.dGated <= 0 ? r.dBorn : 0)), top: rows.slice(0, 8) };
console.log(JSON.stringify(ex, null, 1));
