#!/usr/bin/env node
// [T2481] 표 — node tab81.js <철> <조각.jsonl> …
'use strict';
function tab(rows, season, [a, b]) {
  const med = (l) => { l = l.slice().sort((x, y) => x - y); return l.length ? +(l[l.length >> 1] / 60).toFixed(2) : null; }, avg = (l) => +(l.reduce((x, y) => x + y, 0) / l.length / 60).toFixed(2);
  for (const kind of ['lot', 'home', 'vill']) { const K = rows.filter((r) => r.kind === kind), P = K.filter((r) => r[a].claim != null && r[b].claim != null), why = (n) => K.reduce((m, r) => (m[r[n].why] = (m[r[n].why] || 0) + 1, m), {}), two = (f) => [a, b].map(f);
    console.log(JSON.stringify({ 철: season, 갈래: { lot: '빈터', home: '집터', vill: '촌장' }[kind], 마을: new Set(K.map((r) => r.v)).size, 손님: K.length, 닿은분평균: two((n) => avg(P.map((r) => r[n].claim))), 가운데: two((n) => med(P.map((r) => r[n].claim))), 몸까지분평균: two((n) => avg(P.map((r) => r[n].end))), 빨라짐: P.filter((r) => r[b].claim < r[a].claim - 1).length, 늦어짐: P.filter((r) => r[b].claim > r[a].claim + 1).length, 몸까지15초넘게늦음: P.filter((r) => r[b].end > r[a].end + 15).length, 되돌아섬: two((n) => K.reduce((s, r) => s + r[n].turns, 0)), 잃은짐: two((n) => K.filter((r) => r[n].lost).length), 낮은허기: two((n) => +Math.min(...K.map((r) => r[n].minH)).toFixed(1)), 낮은물: two((n) => +Math.min(...K.map((r) => r[n].minT)).toFixed(1)), 새로허기2단계: K.filter((r) => r[b].minH < 26.25 && r[a].minH >= 26.25).length, 새로물3단계: K.filter((r) => r[b].minT < 12.17 && r[a].minT >= 12.17).length, 끝: two(why) })); }
}
module.exports = { tab };
if (require.main === module) { const [s, ...f] = process.argv.slice(2); tab([].concat(...f.map((p) => require('fs').readFileSync(p, 'utf8').split('\n').filter(Boolean).map(JSON.parse))), s, ['앞', '뒤']); }
