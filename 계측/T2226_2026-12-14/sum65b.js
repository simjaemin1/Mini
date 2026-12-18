// sum65.js <T2154 켬.jsonl> <T2165 켬.jsonl> — 로컬 꼴 날 100 → 129 견줌 + 마디 누계(t2154Stat · t1422ms) + 고리 나무 · 집 크루
const fs = require('fs');
const all = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter((r) => r && r.idleBodies != null);
const rd = (L) => L.filter((o) => o.closedDay != null && o.closedDay >= 100 && o.closedDay < 130);
const segs = (L) => { const out = []; let prev = null; for (const r of L) { if (r.up == null) continue; if (prev && r.up < prev.up) out.push(prev); prev = r; } if (prev) out.push(prev); return out; };
const DL = 24 * 60 * 1000 * 0.7;
const S = (L0) => { const rows = rd(L0); const o = { n: rows.length, idle: 0, pop: 0, out: {}, fuel0: 0, fd30: 0, vd: 0, stall: 0, adv: 0, crew: 0, hv: 0 };
  const seen = new Set();
  for (const r of rows) { if (seen.has(r.closedDay)) continue; seen.add(r.closedDay); o.idle += r.idleBodies; o.pop += r.pop; for (const k in r.out) o.out[k] = (o.out[k] || 0) + r.out[k];
    for (const v in r.vrow) { const x = r.vrow[v]; if (!x.N) continue; o.vd++; if (x.fuelCov != null && x.fuelCov < 1) o.fuel0++; if (x.fdays < 30) o.fd30++; }
    for (const v in (r.house || {})) { const h = r.house[v]; if (!('t4c' in h)) continue; o.hv++; if (h.t4c > 0) o.crew++; if (h.t4 && h.t4.st > 0) o.stall++; if (h.t4 && h.t4.adv > 0) o.adv++; } }
  const l = rows[rows.length - 1], f = rows[0]; let fe = 0, w = 0; for (const v in l.vrow) { fe += l.vrow[v].fdays * l.vrow[v].N; w += l.vrow[v].wood; }
  o.last = { d: l.d, pop: l.pop, fd: l.fd, fe: Math.round(fe), w: Math.round(w) };
  const sg = segs(L0); o.t = { take: {}, empty: {}, walk: {}, none: 0, ms: {}, claimed: 0 };
  for (const r of sg) { const t = r.t2154 || {}; for (const k of ['take', 'empty', 'walk']) for (const j in (t[k] || {})) o.t[k][j] = (o.t[k][j] || 0) + t[k][j]; o.t.none += t.none | 0; o.t.claimed += t.claimed | 0; for (const j in (r.t1422ms || {})) o.t.ms[j] = (o.t.ms[j] || 0) + r.t1422ms[j]; }
  const rr = L0.filter((r) => r.ringT); if (rr.length) { const a = rr[0], b = rr[rr.length - 1]; o.ring = { d0: a.d, d1: b.d, sum0: 0, sum1: 0, drop: [] };
    for (const v in a.ringT) { const x0 = a.ringT[v], x1 = b.ringT[v] | 0; o.ring.sum0 += x0; o.ring.sum1 += x1; if (x0 > 0) o.ring.drop.push({ v, x0, x1, r: 1 - x1 / x0 }); }
    o.ring.drop.sort((p, q) => p.r - q.r); }
  return o; };
const A = S(all(process.argv[2])), B = S(all(process.argv[3]));
const p = (a, b) => (100 * a / b).toFixed(1) + ' %', pd = (ms) => (ms / DL).toFixed(1);
console.log(`| | T2154 켬(영토 안만) | T2165 켬(+ 숲 고리 · 한 칸 한 몸) |\n|---|---|---|`);
console.log(`| 닫힌 날 | ${A.n} | ${B.n} |`);
console.log(`| 고른 곁일(갈래별) | ${JSON.stringify(A.out)} | ${JSON.stringify(B.out)} |`);
for (const j of ['lumberjack', 'forager']) console.log(`| ${j} 현장 몸 시간(사람-날) · 걸음 나섬 · 뺀 개체 · 닿아 보니 빈 칸 | ${pd(A.t.ms[j] || 0)} · ${A.t.walk[j] | 0} · ${A.t.take[j] | 0} · ${A.t.empty[j] | 0} | ${pd(B.t.ms[j] || 0)} · ${B.t.walk[j] | 0} · ${B.t.take[j] | 0} · ${B.t.empty[j] | 0} |`);
console.log(`| 남은 칸 없어 쉼(틱) · 맡은 칸 | ${A.t.none} · — | ${B.t.none} · ${B.t.claimed} |`);
console.log(`| 쉬는 몸-날(사람-날 몫) | ${A.idle}(${p(A.idle, A.pop)}) | ${B.idle}(${p(B.idle, B.pop)}) |`);
console.log(`| 땔감 덮음 < 1 마을-날 | ${A.fuel0} / ${A.vd} | ${B.fuel0} / ${B.vd} |`);
console.log(`| 먹을 날 < 30 마을-날 | ${A.fd30} | ${B.fd30} |`);
console.log(`| 집 크루 붙은 마을-날 · 곳간 빔 멈춤 · 단계 오름(t4 칸 있는 날) | ${A.crew} · ${A.stall} · ${A.adv} (${A.hv}) | ${B.crew} · ${B.stall} · ${B.adv} (${B.hv}) |`);
console.log(`| 사람 날 ${B.last.d}(굶어 누계) | ${A.last.pop}(${A.last.fd}) | ${B.last.pop}(${B.last.fd}) |`);
console.log(`| 곳간 식량 등가 · 나무 | ${A.last.fe} · ${A.last.w} | ${B.last.fe} · ${B.last.w} |`);
if (B.ring) { const d = B.ring.drop, med = d.length ? d[d.length >> 1] : null, over = d.filter((x) => x.r > 0.3).length;
  console.log(`\n고리 나무(T2165 판) 날 ${B.ring.d0} → ${B.ring.d1}: 합 ${B.ring.sum0} → ${B.ring.sum1} · 나무 있던 마을 ${d.length} · 3할 넘게 준 마을 ${over} · 가운데 마을 ${med ? med.v + ' ' + med.x0 + ' → ' + med.x1 + ' (' + (100 * med.r).toFixed(0) + ' %)' : '-'} · 가장 준 마을 ${d.length ? d[d.length - 1].v + ' ' + d[d.length - 1].x0 + ' → ' + d[d.length - 1].x1 : '-'}`);
  console.log('마을별 ' + d.map((x) => `${x.v} ${x.x0}→${x.x1}`).join(' · ')); }
