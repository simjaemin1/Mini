// T2279 덧 — 켬 세계에서 5 % 넘게 준 마을 ↔ 안 준 마을을 가르는 칸 하나 · node dz.js <시드>:<끔 폴더[,덧 폴더]>:<켬 폴더[,덧 폴더]> …
//   덧 폴더(같은 판틀 · 날 340 까지 다시 돈 판 · 칸이 더 많은 관찰기)는 날 줄을 앞 폴더 뒤에 채운다(앞 폴더가 이김 · 칸은 덧 폴더 것)
//   칸: 마을 꼴 · 숲 나무(l.wood) · 물가(l.water · 고기 l._fishBase) · 땅 기름(l.fertility) · 낮 기온(날 339 켬 = 해발 몫) · 이웃 수(600 칸 안) · 나무꾼 몫(끔 날 250) · 사 온 나무(끔 날 339 누계 ÷ 사람) · 1월 땔감 K ÷ 사람(끔)
'use strict';
const fs = require('fs'), path = require('path');
const load1 = (dir) => { const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); const days = {}; let cols, st = {}; for (const j of fl) { if (Object.keys(j.days).length < 2) continue; if (!cols || j.cols.length > cols.length) cols = j.cols; for (const [v, o] of Object.entries(j.st || {})) if (!st[v] || Object.keys(o).length > Object.keys(st[v]).length) st[v] = o; for (const [k, r] of Object.entries(j.days)) if (/^\d+$/.test(k) && (!days[k] || days[k]._seg0)) days[k] = r; } return { days, cols, st }; };
const load = (ds) => { const L = ds.split(',').map(load1), M = L[0];
  for (const X of L.slice(1)) { const miss = X.cols.filter((c) => !M.cols.includes(c)), base = M.cols.length, I1 = {}; X.cols.forEach((c, k) => (I1[c] = k));
    for (const [k, r] of Object.entries(X.days)) { const m = M.days[k]; if (!m) continue; for (const v of Object.keys(r)) { if (v[0] === '_' || !m[v]) continue; miss.forEach((c, q) => { m[v][base + q] = r[v][I1[c]]; }); } }
    for (const [v, o] of Object.entries(X.st)) { const l = Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith('l.'))); M.st[v] = Object.assign({}, o, M.st[v] || {}, l); }
    M.cols = M.cols.concat(miss); }
  return M; };
const A = process.argv.slice(2).flatMap((a) => { const [sd, o, n] = a.split(':'); return [o, n, sd]; }), all = [];
for (let i = 0; i < A.length; i += 3) {
  const X = load(A[i]), Y = load(A[i + 1]), I = {}; X.cols.forEach((c, k) => (I[c] = k));
  const ds = Object.keys(X.days).map(Number).filter((d) => Y.days[d]).sort((a, b) => a - b), E = ds[ds.length - 1];
  const near = (d) => ds.reduce((b, x) => (Math.abs(x - d) < Math.abs(b - d) ? x : b), ds[0]);
  const d250 = near(250), d339 = near(339), seed = A[i + 2];
  const vs = Object.keys(X.days[E]).filter((v) => v[0] !== '_');
  for (const v of vs) { const s = X.st[v] || {}, a = X.days[E][v], b = Y.days[E][v], r250 = X.days[d250][v], r339 = X.days[d339][v], q339 = Y.days[d339][v];
    const nb = vs.filter((u) => u !== v && X.st[u] && Math.hypot(X.st[u]['s.ccx'] - s['s.ccx'], X.st[u]['s.ccy'] - s['s.ccy']) < 600).length;
    const c250 = r250[I.counts] || {}, tot = Object.values(c250).reduce((p, q) => p + q, 0) || 1;
    all.push({ seed, v, drop: (b[0] - a[0]) / a[0] < -0.05, d: (b[0] - a[0]) / a[0], kind: s['s._kindKo'], f: {
      '숲 나무(l.wood)': s['l.wood'], '물가(l.water)': s['l.water'], '고기 밑(l._fishBase)': s['l._fishBase'], '땅 기름(l.fertility)': s['l.fertility'], '땅 크기(l.size)': s['l.size'],
      '1월 낮 기온(켬 날 339)': q339[I.tDay], '이웃 수(600 칸)': nb, '나무꾼 몫(끔 날 250)': (c250.lumberjack || 0) / tot,
      '사 온 나무 ÷ 사람(끔 날 339)': I.woodImpCum != null ? (r339[I.woodImpCum] || 0) / Math.max(1, r339[0]) : null,
      '땔감 K ÷ 사람(끔 날 339)': I.kFuel != null && r339[I.kFuel] != null ? r339[I.kFuel] / Math.max(1, r339[0]) : null,
      '땔감 K ÷ 사람(켬 날 339)': I.kFuel != null && q339[I.kFuel] != null ? q339[I.kFuel] / Math.max(1, q339[0]) : null } }); }
}
const P = all.filter((x) => x.drop), N = all.filter((x) => !x.drop);
console.log(`마을 ${all.length}(시드 ${[...new Set(all.map((x) => x.seed))].join(' · ')}) · 5 % 넘게 준 ${P.length} · 안 준 ${N.length}`);
const kinds = {}; for (const x of all) { const k = kinds[x.kind] = kinds[x.kind] || [0, 0]; k[x.drop ? 0 : 1]++; }
console.log('마을 꼴(준 · 안 준): ' + Object.entries(kinds).map(([k, [p, n]]) => `${k} ${p} · ${n}`).join(' / '));
console.log('| 칸 | 준 마을 가운데값 | 안 준 마을 가운데값 | 가장 잘 가르는 선 | 그 선으로 맞힘(준 · 안 준) | 고른 맞힘 |'); console.log('|---|---|---|---|---|---|');
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const R = (x) => (x == null ? '—' : Math.round(x * 1000) / 1000);
for (const k of Object.keys(all[0].f)) {
  const p = P.map((x) => x.f[k]).filter((x) => x != null), n = N.map((x) => x.f[k]).filter((x) => x != null); if (!p.length || !n.length) { console.log(`| ${k} | — | — | — | — | — |`); continue; }
  const cand = [...new Set(p.concat(n))].sort((a, b) => a - b); let best = null;
  for (const t of cand) for (const dir of [1, -1]) { const tp = p.filter((x) => dir > 0 ? x <= t : x >= t).length, tn = n.filter((x) => dir > 0 ? x > t : x < t).length; const ba = (tp / p.length + tn / n.length) / 2; if (!best || ba > best.ba) best = { t, dir, tp, tn, ba }; }
  console.log(`| ${k} | ${R(med(p))} | ${R(med(n))} | ${best.dir > 0 ? '≤' : '≥'} ${R(best.t)} | ${best.tp}/${p.length} · ${best.tn}/${n.length} | ${Math.round(best.ba * 100)} % |`);
}
console.log('\n준 마을: ' + P.sort((a, b) => a.d - b.d).map((x) => `${x.seed} ${x.v} ${Math.round(x.d * 1000) / 10} %`).join(' · '));
