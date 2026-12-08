// (@regress 없음 — 계측 · T1919 덧) t1919-kfuel.js <끔> <옛 seen> <새 seen> — 둘째 해(날 365 ~ 729) 식 고리 죽음(dK)을 그날 K 를 정한 칸(`_kDbg` slot · prod · fuel 의 가장 작은 것)으로 가름
//   (T1709 §3 꼴: 죽은 마을-날의 K 가 땔감 칸이면 땔감 몫) · 그날 추위 날(cs > 0) 여부도
const fs = require('fs'); const F = process.argv.slice(2), NM = ['a', 'o', 'n'];
const T = {};
F.forEach((f, j) => { const R = JSON.parse(fs.readFileSync(f, 'utf8')), c = (k) => R.cols.indexOf(k);
  const o = { dK: 0, by: { slot: 0, prod: 0, fuel: 0, none: 0 }, cold: 0, y1dK: 0, fd: 0, nat: 0, Nend: 0 };
  for (const x of R.rows) { const d = x[0];
    if (d < 365) { o.y1dK += x[c('dK')]; continue; } if (d > 729) continue;
    o.fd += x[c('fdDead')]; o.nat += x[c('dNat')];
    const k = x[c('dK')]; if (!(k > 0)) continue; o.dK += k;
    const s = x[c('kSlot10')], p = x[c('kProd10')], u = x[c('kFuel10')];
    const m = s < 0 ? 'none' : (u <= p && u <= s ? 'fuel' : p <= s ? 'prod' : 'slot'); o.by[m] += k; if (x[c('cs1000')] > 0) o.cold += k; }
  T[NM[j]] = o; });
const d = (x, y) => ({ dK: T[x].dK - T[y].dK, fuel: T[x].by.fuel - T[y].by.fuel, prod: T[x].by.prod - T[y].by.prod, slot: T[x].by.slot - T[y].by.slot, cold: T[x].cold - T[y].cold });
console.log(JSON.stringify({ T, oMinusA: d('o', 'a'), nMinusA: T.n ? d('n', 'a') : null }));
