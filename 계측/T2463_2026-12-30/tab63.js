// [T2463] sim63.js 표 — node tab63.js <조각 json> …
'use strict';
module.exports = (P) => { const K = Object.keys(P[0]), N = Object.fromEntries(K.map((k) => [k, [].concat(...P.map((p) => p[k]))])), key = (r) => r[0] + r[1], md = (L) => (L.sort((a, b) => a - b), L[L.length >> 1]);
  const both = new Set(N[K[0]].filter((r) => r[2] === '지음').map(key)); for (const k of K) { const s = new Set(N[k].filter((r) => r[2] === '지음').map(key)); for (const z of both) if (!s.has(z)) both.delete(z); }
  console.log('| 칸 | 손님 | 지음 | 그 밖 | 집 ↔ 재료 되돌이(마을) | 재료 ↔ 재료 되돌이(마을) | 되돌이 두 번 넘게 | 가장 많은 번 | 다 같이 지은 손님의 걷는 초 가운데 / 합 |\n|' + ' --- |'.repeat(9));
  for (const k of K) { const R = N[k], a = R.filter((r) => r[4] > 0), b = R.filter((r) => r[5] > 0), o = {}; for (const r of R) if (r[2] !== '지음') o[r[2]] = (o[r[2]] | 0) + 1; const S = R.filter((r) => both.has(key(r))).map((r) => r[3]), u = (L) => new Set(L.map((r) => r[0])).size;
    console.log(`| ${k} | ${R.length} | ${R.filter((r) => r[2] === '지음').length} | ${Object.entries(o).map((z) => z.join(' ')).join(' · ')} | ${a.length}(${u(a)}) | ${b.length}(${u(b)}) | ${R.filter((r) => r[4] + r[5] > 2).length} | ${Math.max(...R.map((r) => r[4] + r[5]))} | ${md(S)} / ${S.reduce((x, y) => x + y, 0)} |`); } };
if (require.main === module) module.exports(process.argv.slice(2).map((f) => JSON.parse(require('fs').readFileSync(f))));
