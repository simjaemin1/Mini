const o = require(process.argv[2]); const RK = o.rk, ri = (k) => RK.indexOf(k); const D = o.days, names = o.names;
const Kof = (c) => Math.min(c[6], c[7], c[8]);
const out = { grudge: { pN: 0, land: 0, note: 0, firstDay: null, where: [] }, vill: {} };
for (let vi = 0; vi < names.length; vi++) {
  let gated = 0, brk = {}, finNeg = 0, modNeg = 0, baseNeg = 0, days = 0, lastBirth = -1, run = 0, bestRun = { len: 0 }, cur = null; let pb = 0, firstGatedRun = null, gRun = 0, gStart = null;
  for (const row of D) { const d = row[0]; const c = row[vi + 1]; if (!c) continue; const R = c[14] || c[12]; const g = c[15] || c[13];
    if (g && (g[0] > 0 || g[4] > 0 || g[5] > 0)) { out.grudge.pN += g[0] > 0 ? 1 : 0; out.grudge.land += g[4] > 0 ? 1 : 0; out.grudge.note += g[5] > 0 ? 1 : 0; if (out.grudge.firstDay == null) out.grudge.firstDay = d; if (out.grudge.where.length < 10) out.grudge.where.push([d, names[vi], g]); }
    if (d < 1 || R[ri('N')] == null) { pb = c[1]; continue; } days++;
    if (R[ri('gated')]) gated++; const b = R[ri('brk')]; if (b) brk[b] = (brk[b] | 0) + 1; if (R[ri('fin')] <= 0 && !R[ri('gated')]) finNeg++; if (R[ri('mod')] <= 0) modNeg++; if (R[ri('base')] <= 0) baseNeg++;
    const born = c[1] - pb; pb = c[1];
    if (born > 0) { lastBirth = d; run = 0; cur = null; } else { if (!cur) cur = { start: d, food: [], nk: [], gated: 0, len: 0 }; cur.len++; cur.food.push(c[5] / Math.max(1, c[0])); cur.nk.push(c[0] / Kof(c)); if (R[ri('gated')]) cur.gated++; cur.brk = cur.brk || {}; if (b) cur.brk[b] = (cur.brk[b] | 0) + 1; if (cur.len > bestRun.len) bestRun = cur; }
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
  out.vill[names[vi]] = { days, gated, brk, finNeg, modNeg, baseNeg, lastBirth, n: D[D.length - 1][vi + 1][0], born: D[D.length - 1][vi + 1][1], run: { start: bestRun.start, len: bestRun.len, foodMed: bestRun.food ? +med(bestRun.food).toFixed(1) : null, nkMed: bestRun.nk ? +med(bestRun.nk).toFixed(2) : null, gatedDays: bestRun.gated, brk: bestRun.brk } };
}
// 같은 꼴: 100날 넘게 출생 0 · 그 동안 곳간 날 수 가운데 값 > 20 · N/K 가운데 값 < 0.5
const same = Object.entries(out.vill).filter(([n, x]) => x.run.len > 100 && x.run.foodMed > 20 && x.run.nkMed < 0.5).map(([n, x]) => n + `(날 ${x.run.start}~ ${x.run.len}날 · 곳간 ${x.run.foodMed} · N/K ${x.run.nkMed} · 집문 ${x.run.gatedDays})`);
const any100 = Object.entries(out.vill).filter(([n, x]) => x.run.len > 100).map(([n, x]) => n + `(날 ${x.run.start}~ ${x.run.len}날 · 곳간 ${x.run.foodMed} · N/K ${x.run.nkMed} · 집문 ${x.run.gatedDays}/${x.run.len} · ${JSON.stringify(x.run.brk)})`);
console.log('원한', JSON.stringify(out.grudge));
console.log('같은 꼴', same.length, same.join(' / '));
console.log('100날 넘게 출생 0(곳간 · N/K 조건 없이)', any100.length, any100.join(' / '));
let tg = 0, td = 0, tb = {}; for (const x of Object.values(out.vill)) { tg += x.gated; td += x.days; for (const k in x.brk) tb[k] = (tb[k] | 0) + x.brk[k]; }
console.log('세계 마을-날', td, '집 문 닫힘', tg, (100 * tg / td).toFixed(1) + '%', '그 밖 끊김', JSON.stringify(tb));
for (const n of (process.argv[3] || '농촌7,농촌6,임업4').split(',')) console.log(n, JSON.stringify(out.vill[n]));
