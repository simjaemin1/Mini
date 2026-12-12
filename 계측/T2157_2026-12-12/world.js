'use strict';
// T2157 표 ㉮: node world.js <obs json> [이름] — 날 100 / 200 / 300 / 마지막 날 마디(앞 마디 끝부터 그 날까지 센 마을-날)
const J = require(require('path').resolve(process.argv[2])), tag = process.argv[3] || '';
const C = J.cols, ix = (n) => C.indexOf(n);
const iN = ix('N'), iF = ix('food'), iFd = ix('fdTot'), iT = ix('tool'), iH = ix('hearthF'), iW = ix('warDead');
const days = Object.keys(J.days).filter((k) => !isNaN(k)).map(Number).sort((a, b) => a - b);
const last = days[days.length - 1], cuts = [100, 200, 300, last];
const first = J.days[days[0]];
let p0 = days[0], out = [];
for (const c of cuts) {
  let vd = 0, u5 = 0, t0 = 0, fireOff = 0, fireLow = 0, wn = 0;
  for (const d of days) { if (d < p0 || d > c) continue; const row = J.days[d], mo = row._mo, win = mo === 12 || mo === 1 || mo === 2;
    for (const [v, r] of Object.entries(row)) { if (v[0] === '_' || !Array.isArray(r)) continue; const N = r[iN]; if (!(N > 0)) continue; vd++;
      if (r[iF] / N < 5) u5++; if (!(r[iT] > 0.5)) t0++;
      if (win) { wn++; if (r[iH] != null && r[iH] <= 0) fireOff++; else if (r[iH] != null && r[iH] < 1) fireLow++; } } }
  const R = J.days[c] || J.days[last]; let N = 0, fd = 0, war = 0, empty = 0, shrunk = 0;
  for (const [v, r] of Object.entries(R)) { if (v[0] === '_' || !Array.isArray(r)) continue; N += r[iN]; fd += r[iFd]; war += r[iW] || 0; if (!(r[iN] > 0)) empty++; const f = first[v]; if (f && r[iN] < f[iN]) shrunk++; }
  out.push({ tag, day: c, N, fd, empty, shrunk, war, vd, u5: +(100 * u5 / vd).toFixed(2), tool0: t0, winNights: wn, fireOff, fireLow });
  p0 = c + 1;
}
for (const o of out) console.log(`| ${o.tag} | ${o.day} | ${o.N.toLocaleString('en-US')} | ${o.fd} | ${o.empty} | ${o.shrunk} | ${o.war} | ${o.u5} % | ${o.tool0} | ${o.fireOff} · ${o.fireLow} / ${o.winNights} |`);
