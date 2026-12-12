// an84e.js <lab46 .e 파일> — 남이 사 간 농촌 석기(낱 'one' · 바구니 'bask')와 그 값으로 받은 것(먹을 것 / 돌 / 그 밖) · 판 마을 곳간 날치
const fs = require('fs'); const j = JSON.parse(fs.readFileSync(process.argv[2])); const c = j.cols; const ix = (n) => c.indexOf(n);
const rows = j.EV.filter((e) => e[ix('res')] === 'tool' && /^농촌/.test(e[ix('seller')]));
const W = [[1, 100], [101, 250], [251, 400]];
console.log('| 구간 | 건 | 석기 양 | 받은 것: 먹을 것 · 돌 · 그 밖(짐 양) | 판 마을 곳간 날치 < 30 인 몫(양) | 판 마을 그때 석기 ÷ 사람 < 1 인 몫(양) | 길(낱 · 바구니) |\n|---|---|---|---|---|---|---|');
for (const [a, b] of W) { const R = rows.filter((e) => e[0] >= a && e[0] <= b); let q = 0, fo = 0, st = 0, ot = 0, low = 0, thin = 0, one = 0, bk = 0;
  for (const e of R) { const qq = e[ix('qty')]; q += qq; for (const [r, amt, isF] of (e[ix('cargo')] || [])) { if (isF) fo += amt; else if (r === 'stone') st += amt; else ot += amt; }
    if (e[ix('sellerFoodDays')] < 30) low += qq; if ((e[ix('sellerStockBefore')] || 0) / Math.max(1, e[ix('sellerN')]) < 1) thin += qq; if (e[ix('path')] === 'one') one += qq; else bk += qq; }
  console.log(`| ${a} ~ ${b} | ${R.length} | ${q.toFixed(1)} | ${fo.toFixed(0)} · ${st.toFixed(0)} · ${ot.toFixed(0)} | ${q ? (100 * low / q).toFixed(0) : '–'} % | ${q ? (100 * thin / q).toFixed(0) : '–'} % | ${one.toFixed(1)} · ${bk.toFixed(1)} |`); }
const by = {}; for (const e of rows) { const s = e[ix('seller')]; by[s] = (by[s] || 0) + e[ix('qty')]; }
console.log('\n판 마을별 석기(400날): ' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' · '));
