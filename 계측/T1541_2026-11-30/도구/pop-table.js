'use strict';
// (@regress 없음 — 러너 밖 · T1541 사람 판 400날 표 · 판 자료만 읽는다)
// node 계측/T1541_2026-11-30/도구/pop-table.js <RAW 폴더> — P_OFF_<시드> · P_ON_<시드> · P_OFFE3_<시드>(끔 흔들림 자 — 날 1 첫 마을 곳간 한 단위 · T1495 끔E 꼴)
//   (P_OFFE_<시드> — 쌍 사이 쉼 280 ms — 는 흔들림 0 이라 안 쓴다: 판 자 빠른 시계에선 데우기 · 다시 파기가 부팅 유예 안이라 안 돈다)
const fs = require('fs'), path = require('path');
const RAW = process.argv[2];
const rd = (t) => { const p = path.join(RAW, 'raw', t, 'ap.days.jsonl'); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : null; };
const S = (A, lo, hi, k) => A.filter((o) => o.d >= lo && o.d <= hi).reduce((s, o) => s + (+o[k] || 0), 0);
const sum = (A) => ({ days: A.length, pop60: (A.find((o) => o.d === 60) || {}).pop, popEnd: A[A.length - 1].pop, popMean: Math.round(A.reduce((s, o) => s + o.pop, 0) / A.length), pop60m: Math.round(S(A, 0, 60, 'pop') / Math.max(1, A.filter((o) => o.d <= 60).length)),
  car: S(A, 0, 1e9, 'newCar'), kg: Math.round(S(A, 0, 1e9, 'kg')), legs: S(A, 0, 1e9, 'legs'), eff: S(A, 0, 1e9, 'effort'), wall: +(S(A, 1, 1e9, 'wall') / Math.max(1, A.length - 1)).toFixed(2), cpu: Math.round(S(A, 1, 1e9, 'cpu')), rss: Math.max(...A.map((o) => o.rss || 0)), heap: Math.max(...A.map((o) => o.heap || 0)), age: A[A.length - 1].age });
const out = {};
for (const seed of ['1020', '7', '42']) {
  const off = rd('P_OFF_' + seed), on = rd('P_ON_' + seed), offe = rd('P_OFFE3_' + seed);
  if (!off) continue;
  const o = sum(off), n = on ? sum(on) : null, e = offe ? sum(offe) : null; out[seed] = { off: o, on: n, offe: e };
  const r = (a, b, k) => (a && b && b[k] ? (a[k] / b[k]).toFixed(3) : '—');
  console.log(`시드 ${seed} · 끔 날 ${o.days} 끝 인구 ${o.popEnd} · 평균 ${o.popMean} · 60날 평균 ${o.pop60m} · 캐러밴 ${o.car} · 짐 ${o.kg} · 다리 ${o.legs} · 품 ${o.eff} · 하루 ${o.wall}초 · RSS ${o.rss}` +
    (n ? ` ‖ 켬 끝 ${n.popEnd} · 평균 ${n.popMean} · 60날 ${n.pop60m} · 캐러밴 ${n.car} · 짐 ${n.kg} · 품 ${n.eff} · 하루 ${n.wall}초 · RSS ${n.rss} — 끔비 끝 ${r(n, o, 'popEnd')} · 평균 ${r(n, o, 'popMean')} · 60날 ${r(n, o, 'pop60m')} · 캐러밴 ${r(n, o, 'car')} · 짐 ${r(n, o, 'kg')} · 하루 초 ${r(n, o, 'wall')}` : '') +
    (e ? ` ‖ 끔E 끝 ${e.popEnd} · 평균 ${e.popMean} · 60날 ${e.pop60m} — 끔E/끔 끝 ${r(e, o, 'popEnd')} · 평균 ${r(e, o, 'popMean')} · 60날 ${r(e, o, 'pop60m')} · 캐러밴 ${r(e, o, 'car')}` : ''));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
