// (@regress 없음 — 계측 · T1938) t1938-table.js <판 JSON…> — 랩 부팅 800날 칸: 날 800 사람 · 굶어 죽음(해 1 · 해 2) · 빈 마을 · 둘째 해 출생 · 침상 문 닫힌 마을-날 %(해 2) ·
//   지은 주거(해 1 · 해 2 — 마을마다 주거 증가의 합) · 광부 마을-날(해 1 · 해 2) · 곳간 청동(날 800 합) · 나무꾼 0 마을-날 %
const fs = require('fs'); const out = {};
for (const f of process.argv.slice(2)) { const R = JSON.parse(fs.readFileSync(f, 'utf8')), c = (k) => R.cols.indexOf(k); const D1 = R.rows.reduce((m, x) => Math.max(m, x[0]), 0);
  const o = { N: 0, fd1: 0, fd2: 0, born2: 0, g2: 0, vd2: 0, mine1: 0, mine2: 0, bronze: 0, lz: 0, vd: 0, empty: [] }; const H = {}, first = {}, last = {};
  for (const x of R.rows) { const d = x[0], k = R.names[x[1]], N = x[2];
    if (!(k in first)) first[k] = N; last[k] = N;
    if (d === D1) { o.N += N; o.bronze += x[c('bronze10')] / 10; }
    if (d < 365) o.fd1 += x[c('fdDead')]; else if (d <= 729) o.fd2 += x[c('fdDead')];
    const h = H[k] = H[k] || { prev: null, b1: 0, b2: 0 }; const hs = x[c('housing')]; if (h.prev != null && hs > h.prev) { if (d < 365) h.b1 += hs - h.prev; else if (d <= 729) h.b2 += hs - h.prev; } h.prev = hs;
    if (N > 0) { o.vd++; if (x[c('lumb')] === 0) o.lz++; if (x[c('mine')] > 0) { if (d < 365) o.mine1++; else if (d <= 729) o.mine2++; } }
    if (d >= 365 && d <= 729) { o.born2 += x[c('born')]; if (N > 0) { o.vd2++; if (x[c('gated')] === 1) o.g2++; } } }
  for (const k in last) if (!(last[k] > 0)) o.empty.push(k);
  let b1 = 0, b2 = 0; for (const k in H) { b1 += H[k].b1; b2 += H[k].b2; }
  out[f.replace(/.*\//, '').replace('.json', '')] = { day: D1, N: o.N, fd1: o.fd1, fd2: o.fd2, empty: o.empty.length, emptyNames: o.empty, born2: o.born2, gated2: +(o.g2 / o.vd2 * 100).toFixed(1), built1: Math.round(b1), built2: Math.round(b2), mine1: o.mine1, mine2: o.mine2, bronze: +o.bronze.toFixed(1), lumb0: +(o.lz / o.vd * 100).toFixed(1) };
}
console.log(JSON.stringify(out));
