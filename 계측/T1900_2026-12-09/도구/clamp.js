// @harness-only — T1900 덧붙임: 걸린 마을(st && sl)이 일을 고른 판단(sw[0] 날 · 마을당 한 번) 가운데 그 마을 나무 값표(pw = _priceCache.wood = computeShadowPrices · ±1날)가
//   저울 clamp 200(economy-sim.js `_ratCandsOf` w = max(0.05, min(200, price)))을 넘은 몫 · 그때 실제 값 가운데. 쓰기: node clamp.js <pop.json> [이름]
const J = require(require('path').resolve(process.argv[2])), N = J.names.length;
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
const seen = new Set(); const A = { all: [0, 0, [], 0], lj: [0, 0, [], 0] };
for (const d of J.days) { if (d.d < 52 || d.d > 506) continue;
  for (let j = 0; j < N; j++) { const W = d.W[j]; if (!W || !W.sw || !(W.st && W.sl)) continue;
    const key = j + ':' + W.sw[0]; if (seen.has(key)) continue; seen.add(key);
    const ok = W.pw != null && W.pd != null && Math.abs(d.d - W.pd) <= 1;
    for (const k of (W.sw[1] === 'lumberjack' ? ['all', 'lj'] : ['all'])) { const a = A[k]; a[0]++; if (!ok) { a[3]++; continue; } if (W.pw > 200) { a[1]++; a[2].push(W.pw); } } } }
for (const k of ['all', 'lj']) { const [n, c, p, miss] = A[k]; const seenN = n - miss;
  console.log(`${process.argv[3] || ''} ${k === 'all' ? '모든 고름' : 'need=나무꾼'}: ${n}번(값 잰 것 ${seenN}) · 나무 값 > 200(잘림) ${c} = ${seenN ? Math.round(100 * c / seenN) : '—'}% · 잘린 때 실제 값 가운데 ${p.length ? Math.round(med(p)) : '—'}`); }
