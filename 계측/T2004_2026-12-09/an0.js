const o = require(process.argv[2]); const day = process.argv[3] || '250'; const S = o.snaps[day]; const only = process.argv[4] ? process.argv[4].split(',') : null;
console.log('day', day, '| 마을 N hcap N-h 숲 지속 자리 나무꾼 곳간나무 값 이웃값 값/이웃 목표 subs flowT derivT buildT 집바람 제것 남의것 내보냄 | 산것윗셋');
for (const [n, r] of Object.entries(S)) { if (only && !only.includes(n)) continue; const gap = r.hcap != null ? +(r.N - r.hcap).toFixed(1) : null;
  console.log(n, r.N, r.hcap, gap, r.landWood, r.woodSustain, r.capLJ, r.lj, r.wood, r.price, r.nbMed, r.nbMed ? +(r.price / r.nbMed).toFixed(2) : null, r.target, r.subs, r.flowT, r.derivT, r.buildT, r.houseWant, r.ownWood, r.inWood, r.outWood, '|', r.buyTop.join(' ')); }
