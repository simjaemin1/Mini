// T2177 ㉯ 겨울 교역이 안 차는 까닭 — 평년값 켬 팔 겨울 땔감 덮음 < 1 마을-날마다 가까운 스무 마을(server/village-trees-hanbando.json ccx · ccy)의 그날 곳간
//   node nbr.js <dir> [arm=on]
'use strict';
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '/home/user/t2177', arm = process.argv[3] || 'on';
const K = JSON.parse(fs.readFileSync(path.join(DIR, 'k-' + arm + '.json'), 'utf8')), ix = {}; K.cols.forEach((c, i) => (ix[c] = i));
const P = {}; for (const v of require('../../server/village-trees-hanbando.json').villages) P[v.name] = [v.ccx, v.ccy];
const near = {}; for (const a in P) near[a] = Object.keys(P).filter((b) => b !== a).sort((x, y) => Math.hypot(P[x][0] - P[a][0], P[x][1] - P[a][1]) - Math.hypot(P[y][0] - P[a][0], P[y][1] - P[a][1])).slice(0, 20);
let n = 0, nbLow = 0, anyRich = 0, imp = 0, richCnt = 0, lowCnt = 0, prevImp = {}; const dist = [];
const ds = Object.keys(K.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
for (const d of ds) { const row = K.days[d];
  for (const v in row) { if (v[0] === '_') continue; const q = row[v]; const di = (prevImp[v] != null) ? q[ix.impCum] - prevImp[v] : 0; prevImp[v] = q[ix.impCum];
    if (d < 275 || d > 364 || !(q[ix.fuelCov] < 1) || !near[v]) continue; n++; imp += di > 0 ? 1 : 0;
    let low = 0, rich = 0, fr = null;
    for (const b of near[v]) { const r = row[b]; if (!r) continue; const w = Math.max(1e-9, r[ix.want]); const days = r[ix.wood] / w; if (r[ix.fuelCov] < 1 || days < 5) low++; if (days >= 30) { rich++; if (fr == null) fr = Math.hypot(P[b][0] - P[v][0], P[b][1] - P[v][1]); } }
    lowCnt += low; richCnt += rich; if (rich > 0) { anyRich++; dist.push(fr); } } }
dist.sort((a, b) => a - b);
console.log(`- ${arm}: 겨울 땔감 덮음 < 1 마을-날 ${n} · 가까운 스무 마을 가운데 그날 덮음 < 1 이거나 곳간 5날치 밑 = 평균 ${(lowCnt / n).toFixed(1)}/20 · 30날치 넘게 쌓인 이웃 평균 ${(richCnt / n).toFixed(1)}/20 · 그런 이웃이 하나라도 있던 날 ${anyRich}/${n}(${Math.round(anyRich / n * 100)} %) · 가장 가까운 넉넉한 이웃 거리 가운데 ${dist.length ? Math.round(dist[dist.length >> 1]) : '—'} 칸 · 그날 나무가 들어온 날 ${imp}/${n}`);
