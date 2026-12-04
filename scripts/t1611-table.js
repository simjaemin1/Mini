'use strict';
// @harness-only
// (@regress 없음 — 러너 밖 · T1611 표 도구 · 제품 무변) t1611-probe 판 원자료로 "100 ms 넘는 caravan_sync 틱"의 속 조각을 가른다.
//   쓰는 법: RAW=/var/tmp/t1611/a node scripts/t1611-table.js <시드> [출력 앞머리]   → <앞머리>.md · <앞머리>.json
//   틱 = 게임 틱(`L` 줄 tick=1) 가운데 ms > 100 이고 그 틱 조각 합에서 caravan_sync* 가 가장 큰 것(T1590 의 96 과 같은 고르기).
//   조각 = 그 틱 안 caravan_sync* 조각 한 번마다의 감싼 함수 속(self) ms · 감싼 함수 밖(조각 몸 − 맨 위 감싼 것) = "감싸개 밖".
const fs = require('fs');
const RAW = process.env.RAW || '/var/tmp/t1611/a';
const seed = process.argv[2] || '1020';
const out = process.argv[3] || `${RAW}/t1611-table`;
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } };
const P = `${RAW}/raw/s${seed}`;
const L = rd(`${P}.long.jsonl`).filter((o) => o.k === 'L' && o.tick === 1 && o.d > 0);
const J = rd(`${P}.job.jsonl`).filter((o) => o.d > 0);
const AGG = rd(`${P}.dayagg.jsonl`).filter((o) => o.d > 0);
const jobsByTick = new Map();
for (const j of J) { if (!jobsByTick.has(j.tick)) jobsByTick.set(j.tick, []); jobsByTick.get(j.tick).push(j); }
// 묶음(같은 일의 갈래) — 예산 있는 일(조각내기가 이미 나누는 것)은 ★
const GROUP = {
  '교역로 A*(★예산)': ['V._routeResume', 'V.computeRoutePts', 'V._t1527Get', 'V._t1527Sync', 'V._t1541LegDig', 'V.getRouteResumable', 'V.getRoute', 'V._routeStore', 'V._t1440Flush'],
  '걸음 길(★예산)': ['V._walkResume', 'V._walkNodeCell', 'V._walkFor'],
  '장부 하루(_t661Day 훑기)': ['V._t661Day'],
  '답압 찍기(_t661Stamp)': ['V._t661Stamp'],
  '몸 세우기': ['V.spawnCaravanBody', 'V._caravanNpcs', 'V.setBodyPts', 'V._t1320ChainOf', 'V._t661Anchor', 'V._t661Path', 'V._t775Place', 'V._t1034Apply', 'V._t1289Leg', 'V._t707Yard', 'V._t1441Route', 'V._t1520Pass', 'V._t1441Waste', 'V._xzSpawnBody'],
  '도착 · 귀로': ['V._t929RetWait', 'V._t661ReturnPts', 'V.startReturnLeg', 'V._t707Linger', 'V._t952XzStay', 'V._t707Open'],
  '막힘 대응': ['V.caravanBlockedResponse', 'V._clockPush'],
  '쓸기(원자)': ['V._caravanSyncSweep', 'V._t707Tally', 'V.despawnCaravanNpc'],
  '동기 몸통': ['V._caravanSyncOne', 'V._t851Sync', 'V.newJob'],
};
const g2 = new Map(); for (const [g, ns] of Object.entries(GROUP)) for (const n of ns) g2.set(n, g);
const isCar = (nm) => /^caravan_sync/.test(String(nm));
const ticks = [];
for (const t of L) {
  if (!(t.ms > 100)) continue;
  const js = jobsByTick.get(t.s) || [];
  const byNm = new Map(); for (const j of js) { const k = isCar(j.nm) ? 'caravan_sync' : j.nm; byNm.set(k, (byNm.get(k) || 0) + j.ms); }
  let top = null, topMs = -1; for (const [k, v] of byNm) if (v > topMs) { top = k; topMs = v; }
  ticks.push({ t, js, top, carMs: byNm.get('caravan_sync') || 0 });
}
const carTicks = ticks.filter((x) => x.top === 'caravan_sync');
const F = new Map();   // 함수 → { ticks:Set, sum, mx(한 조각 안 속 최대 · 한 번 최대) }
const G = new Map();
const bump = (M, k, tick, ms, mx) => { let e = M.get(k); if (!e) { e = { ticks: new Set(), sum: 0, mx: 0, calls: 0 }; M.set(k, e); } e.ticks.add(tick); e.sum += ms; if (mx > e.mx) e.mx = mx; };
let total = 0, named = 0;
const perTick = [];
for (const x of carTicks) {
  let tt = 0; const parts = new Map();
  for (const j of x.js) {
    if (!isCar(j.nm)) continue;
    tt += j.ms;
    let fxs = 0;
    for (const f of (j.fx || [])) {
      fxs += f.self;
      bump(F, f.n, x.t.s, f.self, f.mxs != null ? f.mxs : f.self); F.get(f.n).calls += f.calls;
      const g = g2.get(f.n) || '그 밖(감싼 함수)'; bump(G, g, x.t.s, f.self, f.mxs != null ? f.mxs : f.self);
      parts.set(g, (parts.get(g) || 0) + f.self);
    }
    const outside = Math.max(0, j.ms - (j.top0 || 0));
    bump(F, '(감싸개 밖)', x.t.s, outside, outside); bump(G, '(감싸개 밖)', x.t.s, outside, outside);
    parts.set('(감싸개 밖)', (parts.get('(감싸개 밖)') || 0) + outside);
    named += fxs;
  }
  total += tt;
  perTick.push({ d: x.t.d, ms: x.t.ms, car: Math.round(tt * 10) / 10, parts: Object.fromEntries([...parts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k, Math.round(v * 10) / 10])) });
}
const r1 = (v) => Math.round(v * 10) / 10;
const rows = (M) => [...M.entries()].sort((a, b) => b[1].sum - a[1].sum).map(([k, e]) => ({ k, ticks: e.ticks.size, sum: r1(e.sum), pct: total ? r1(100 * e.sum / total) : 0, mx: r1(e.mx), calls: e.calls }));
const allTicks = L.length, o100 = L.filter((t) => t.ms > 100).length, o33 = L.filter((t) => t.ms > 33).length;
const maxT = L.reduce((a, t) => (t.ms > a.ms ? t : a), { ms: 0 });
const cpu = AGG.reduce((a, o) => a + (o.sum || 0), 0);
const res = { seed, days: AGG.length, ticksOver33: o33, ticksOver100: o100, carTicks: carTicks.length, maxTick: { ms: maxT.ms, d: maxT.d }, cpuSumMs: Math.round(cpu), carTotalMs: r1(total), coveredByNamedPct: total ? r1(100 * named / total) : 0, groups: rows(G), fns: rows(F).slice(0, 40), perTick: perTick.sort((a, b) => b.ms - a.ms).slice(0, 20) };
fs.writeFileSync(out + '.json', JSON.stringify(res, null, 1));
const md = [];
md.push(`# T1611 caravan_sync 속 — 시드 ${seed} · ${res.days}날(날 0 뺌)`, '');
md.push(`- 게임 틱: 33 ms 넘음 ${o33} · 100 ms 넘음 ${o100} · 그중 caravan_sync 가 가장 큰 틱 ${carTicks.length} · 가장 긴 틱 ${maxT.ms} ms(날 ${maxT.d}) · 게임 틱 CPU 합 ${Math.round(cpu)} ms`);
md.push(`- 그 틱들 안 caravan_sync 합 ${r1(total)} ms · 감싼 함수가 덮은 몫 ${res.coveredByNamedPct} %(나머지 = 감싸개 밖)`, '');
md.push('## 묶음', '', '| 조각 | 틱 수 | 합 ms | % | 가장 큼(한 번 속) |', '|---|---|---|---|---|');
for (const r of res.groups) md.push(`| ${r.k} | ${r.ticks} | ${r.sum} | ${r.pct} | ${r.mx} |`);
md.push('', '## 함수(속 ms 큰 차례 40)', '', '| 함수 | 틱 수 | 부름 | 합 ms | % | 가장 큼(한 번 속) |', '|---|---|---|---|---|---|');
for (const r of res.fns) md.push(`| ${r.k} | ${r.ticks} | ${r.calls} | ${r.sum} | ${r.pct} | ${r.mx} |`);
md.push('', '## 가장 긴 틱 20', '', '| 날 | 틱 ms | caravan_sync ms | 큰 조각 다섯 |', '|---|---|---|---|');
for (const p of res.perTick) md.push(`| ${p.d} | ${p.ms} | ${p.car} | ${Object.entries(p.parts).map(([k, v]) => `${k} ${v}`).join(' · ')} |`);
fs.writeFileSync(out + '.md', md.join('\n') + '\n');
console.log(`T1611 표 — 100ms 넘음 ${o100} · caravan 틱 ${carTicks.length} · 가장 긴 ${maxT.ms} · 덮음 ${res.coveredByNamedPct}% → ${out}.md`);
