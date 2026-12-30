// [T2465] sim65.js 표 — node tab65.js <조각 json> …
'use strict';
module.exports = (P) => { const K = Object.keys(P[0]), N = Object.fromEntries(K.map((k) => [k, [].concat(...P.map((p) => p[k]))])), key = (r) => r[0] + r[1];
  console.log('| 터 | 칸 | 손님 | 지음 | 그 밖 | 둔 것을 또 캔 손님(마을 · 번) | 모으다 덜러 되돌아간 손님(마을 · 번) | 둘 중 하나 | 다 같이 지은 손님의 걷는 초 합 |\n|' + ' --- |'.repeat(9));
  for (const f of [1, 0]) { const A = (k) => N[k].filter((r) => r[6] === f); let both = A(K[0]).filter((r) => r[2] === '지음').map(key); for (const k of K) { const s = new Set(A(k).filter((r) => r[2] === '지음').map(key)); both = both.filter((z) => s.has(z)); } both = new Set(both);
    for (const k of K) { const R = A(k), o = {}; for (const r of R) if (r[2] !== '지음') o[r[2]] = (o[r[2]] | 0) + 1; const c = (i) => { const L = R.filter((r) => r[i] > 0); return `${L.length}(${new Set(L.map((r) => r[0])).size} · ${L.reduce((a, r) => a + r[i], 0)})`; };
      console.log(`| ${f ? '넓혀야 함' : '그냥 지음'} | ${k} | ${R.length} | ${R.filter((r) => r[2] === '지음').length} | ${Object.entries(o).map((z) => z.join(' ')).join(' · ')} | ${c(4)} | ${c(5)} | ${R.filter((r) => r[4] + r[5] > 0).length} | ${R.filter((r) => both.has(key(r))).reduce((a, r) => a + r[3], 0)}(${both.size}명) |`); } } };
if (require.main === module) module.exports(process.argv.slice(2).map((f) => JSON.parse(require('fs').readFileSync(f))));
