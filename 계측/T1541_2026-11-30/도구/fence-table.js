'use strict';
// (@regress 없음 — 러너 밖 · T1541 시간 판 표 · 판 자료만 읽는다)
// node 계측/T1541_2026-11-30/도구/fence-table.js <판 폴더>…  — 날 줄(ap.days · fp.days)로: 울타리 날 · 이튿날 더 걸림 · 하루 초 · 걸은 품 · 교역 · 메모리
const fs = require('fs'), path = require('path');
const rd = (D, f) => { const p = path.join(D, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; };
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; };
const res = {};
for (const D of process.argv.slice(2)) {
  const A = rd(D, 'ap.days.jsonl'), F = rd(D, 'fp.days.jsonl'), tag = path.basename(D);
  const inv = new Map(F.map((o) => [o.d, (o.invXY | 0) + (o.inv0 | 0)]));
  const fenceDays = [...inv].filter(([, n]) => n > 0).map(([d]) => d);
  const after = new Set(fenceDays.map((d) => d + 1));
  const normal = A.filter((o) => o.d >= 2 && !after.has(o.d) && !inv.get(o.d)).map((o) => o.wall);
  const m = med(normal);
  const next = fenceDays.map((d) => { const o = A.find((x) => x.d === d + 1); return o ? { d: d + 1, inv: inv.get(d), wall: o.wall, extra: +(o.wall - m).toFixed(1) } : null; }).filter(Boolean);
  const sum = (k) => A.filter((o) => o.d >= 1).reduce((s, o) => s + (+o[k] || 0), 0);
  const last = A[A.length - 1] || {};
  const r = { days: A.length, fenceDays, wallMed: m, next, wallMax: Math.max(...A.filter((o) => o.d >= 1).map((o) => o.wall)), legs: sum('legs'), effort: sum('effort'), effPerLeg: sum('legs') ? Math.round(sum('effort') / sum('legs')) : null,
    newCar: sum('newCar'), kg: Math.round(sum('kg')), rssMax: Math.max(...A.map((o) => o.rss || 0)), rssEnd: last.rss, cacheEnd: last.cache, popEnd: last.pop, popMean: Math.round(A.reduce((s, o) => s + (o.pop || 0), 0) / Math.max(1, A.length)),
    clear: last.routeClear, redig: last.redig, redigChg: last.redigChg, age: last.age, syncMax: Math.max(...A.map((o) => (o.sync && o.sync.max) || 0)), finMax: Math.max(...A.map((o) => (o.fin && o.fin.max) || 0)),
    lossLegs: sum('lossLegs'), legsFresh: sum('legsFresh'), effortFresh: sum('effortFresh') };
  res[tag] = r;
  console.log(`${tag} · 날 ${r.days} · 울타리 날 ${JSON.stringify(fenceDays)} · 하루 가운데 ${m}초 · 이튿날 ${JSON.stringify(next)} · 가장 긴 날 ${r.wallMax}초 · 다리 ${r.legs} · 품 ${r.effort}(다리당 ${r.effPerLeg}) · 새 캐러밴 ${r.newCar} · 짐 ${r.kg}kg · RSS 가장 큼 ${r.rssMax}MB · 끝 ${r.rssEnd} · 캐시 ${r.cacheEnd} · 인구 끝 ${r.popEnd} 평균 ${r.popMean} · 비움 ${r.clear} · 다시 파기 ${r.redig}/${r.redigChg}` + (r.legsFresh ? ` · (진단) 손해 ${r.lossLegs}/${r.effortFresh} = ${(r.lossLegs / r.effortFresh * 100).toFixed(3)}%` : '') + (r.age && r.age.on ? ` · 켬 ${JSON.stringify(r.age)}` : ''));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
