// T2238 표 — node t238.js [dir=/dev/shm/t2238/out] > 표_나무수요_정본.md
//   팔: off = 정본(wood.json) 그대로 · on = `T1283_WOOD_DEMAND=1`. 끔 팔을 안 돌린 시드는 정본 수(사람 · 굶어 0 · 빈 0)만.
//   관찰기: k = T2177 나무 장부(마을-날) · g = T2238 마을 날(사람 · 굶어 누계 · 식량 등가 · 침상 막힘 · 침상 상한 · 나무꾼 · 농부 · 떠남 누계)
'use strict';
const fs = require('fs');
const A = process.argv[2] || '/dev/shm/t2238/out';
const W0 = 275, W1 = 364;   // 겨울(T2191 과 같은 창)
const CANON = { 1020: 7481, 7: 7352, 42: 7514 };
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const ix = (X) => { const o = {}; X.cols.forEach((c, i) => (o[c] = i)); return o; };
const dk = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const f1 = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 10) / 10).toLocaleString('en-US');
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
const med = (a) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
function stat(arm, s) {
  const k = ld(`${A}/k-${arm}-${s}.json`), g = ld(`${A}/g-${arm}-${s}.json`), sbc = ld(`${A}/sbc-${arm}-${s}.json`), fd = ld(`${A}/fd-${arm}-${s}.json`);
  if (!sbc) return arm === 'off' ? { pop: CANON[s], fd: 0, empty: 0, canon: true } : null;
  const o = { pop: sbc.eight.pop, empty: sbc.empty, fd: fd ? fd.fdDeadTot : null, vil: {} };
  if (g) { const I = ix(g), ds = dk(g), last = ds[ds.length - 1], r = g.days[last]; let gN = 0, gD = 0, g5 = 0, vd = 0, emig = 0, lj = 0, fa = 0, N = 0; const per = [];
    for (const d of ds) { const row = g.days[d]; for (const v in row) { const q = row[v]; if (q[I.gated] >= 0) { gD++; if (q[I.gated]) gN++; } if (q[I.N] > 0) { vd++; if (q[I.food] / q[I.N] < 5) g5++; } } }
    for (const v in r) { const q = r[v]; emig += q[I.emig]; lj += q[I.lj]; fa += q[I.fa]; N += q[I.N]; if (q[I.N] > 0) per.push(q[I.food] / q[I.N]); o.vil[v] = { N: q[I.N], lj: q[I.lj], fa: q[I.fa], fpp: q[I.N] > 0 ? q[I.food] / q[I.N] : 0, emig: q[I.emig], hcap: q[I.hcap] }; }
    for (const d of ds) { const row = g.days[d]; for (const v in row) if (o.vil[v] && row[v][I.gated] === 1) o.vil[v].gd = (o.vil[v].gd || 0) + 1; }
    Object.assign(o, { last, gate: gD ? gN / gD : null, g5: vd ? g5 / vd : null, emig, lj, fa: N ? fa / N : null, fppMed: med(per), fppMin: per.length ? Math.min(...per) : null }); }
  if (k) { const I = ix(k); let prod = 0, low = 0; for (const d of dk(k)) { const row = k.days[d]; for (const v in row) { if (v[0] === '_') continue; const q = row[v]; prod += q[I.prod]; if (d >= W0 && d <= W1 && q[I.fuelCov] < 1) low++; if (o.vil[v]) o.vil[v].prod = (o.vil[v].prod || 0) + q[I.prod]; } } o.prod = prod; o.low = low; }
  return o;
}
const out = []; const P = (s) => out.push(s);
P('# T2238 표 — `T1283_WOOD_DEMAND=1` · 지금 정본 판틀(`계측/서버기준선_2026-12-13_wood.json` · 가상 시계 · 400날)');
P('끔 = 정본(1020 은 관찰기 실은 끔 판 · 7 · 42 끔은 정본 사람 수만 · 안 돌림) · 켬 = 손잡이 하나. 나무 생산 = econ `dailyProductionBuf.wood` 400날 합 · 침상 막힘 = 출생 식의 `_gated`(econ 사람 ≥ 침상 상한) 마을-날 몫 · 곳간 날치 = 식량 등가 ÷ 사람(마지막 날) · 겨울 = 날 275 ~ 364 땔감 채움 `_fuelCov` < 1 마을-날.\n');
P('| 시드 | 팔 | 사람 | 굶어 | 빈 | 떠남 | 침상 막힘 마을-날 | econ 나무 생산 | 나무꾼 | 농부 몫 | 곳간 날치 가운데 · 가장 낮음 | 5날치 밑 마을-날 | 겨울 화덕 < 1 마을-날 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const S = {};
for (const s of [1020, 7, 42]) for (const arm of ['off', 'on']) { const o = stat(arm, s); (S[s] = S[s] || {})[arm] = o; if (!o) { P(`| ${s} | ${arm === 'off' ? '끔' : '켬'} | (판 없음) |||||||||||`); continue; }
  if (o.canon) { P(`| ${s} | 끔(정본) | ${f0(o.pop)} | 0 | 0 | — | — | — | — | — | — | — | — |`); continue; }
  P(`| ${s} | ${arm === 'off' ? '끔' : '켬'} | ${f0(o.pop)} | ${f0(o.fd)} | ${f0(o.empty)} | ${f0(o.emig)} | ${pc(o.gate)} | ${f0(o.prod)} | ${f0(o.lj)} | ${pc(o.fa)} | ${f1(o.fppMed)} · ${f1(o.fppMin)} | ${pc(o.g5)} | ${f0(o.low)} |`); }
for (const s of [1020, 7, 42]) { const a = S[s].off, b = S[s].on; if (!a || !b || a.canon || !a.vil || !b.vil) continue;
  const ch = Object.keys(b.vil).filter((v) => a.vil[v]).map((v) => [v, b.vil[v].N - a.vil[v].N]).sort((x, y) => x[1] - y[1]);
  P(`\n## 시드 ${s} — 사람이 가장 많이 준 · 는 마을(끔 → 켬 · 마지막 날)`);
  P('| 마을 | 사람 | 나무꾼 | 농부 | 곳간 날치 | 침상 막힌 날 | 침상 상한 | 400날 나무 생산 | 떠남 누계 |'); P('|---|---|---|---|---|---|---|---|---|');
  for (const [v] of [...ch.slice(0, 3), ...ch.slice(-3).reverse()]) { const x = a.vil[v], y = b.vil[v];
    P(`| ${v} | ${x.N} → ${y.N} | ${x.lj} → ${y.lj} | ${x.fa} → ${y.fa} | ${f1(x.fpp)} → ${f1(y.fpp)} | ${x.gd || 0} → ${y.gd || 0} | ${x.hcap} → ${y.hcap} | ${f0(x.prod)} → ${f0(y.prod)} | ${x.emig} → ${y.emig} |`); } }
process.stdout.write(out.join('\n') + '\n');
