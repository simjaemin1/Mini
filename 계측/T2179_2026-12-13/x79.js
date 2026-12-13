// T2179 덧: 곳간 셈 밖 나무(T2177 잔차)를 캐러밴 짐 장부(exit-hook x) · 날마다 사람 0.05 통나무(tickSubsistence)와 달마다 맞대는 표
// 쓰기: node x79.js <k 파일> <x 파일>
const fs = require('fs'), path = require('path');
const K = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), X = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const MO = require('../T2177_2026-12-13/daymonth.json');
const ix = {}; K.cols.forEach((c, i) => (ix[c] = i));
const ds = Object.keys(K.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
const f0 = (x) => (x == null || !isFinite(x)) ? '—' : Math.round(x).toLocaleString('en-US');
const M = {}; let prev = null;
for (const d of ds) { const row = K.days[d]; const m = MO[d]; if (!M[m]) M[m] = { m, d0: d, resid: 0, subs: 0, n: 0, out: 0, inn: 0, tax: 0, gone: 0, gr: { out: 0, inn: 0, gone: 0 }, st: { out: 0, inn: 0, gone: 0 } };
  const s = M[m];
  for (const v in row) { if (v[0] === '_') continue; const q = row[v]; const p = prev && prev[v]; if (!p) continue;
    const imp = Math.max(0, q[ix.impCum] - p[ix.impCum]);
    const resid = (q[ix.wood] - p[ix.wood]) - (q[ix.prod] * 0.97 - q[ix.cons] - q[ix.dec] + imp);
    s.resid += resid; s.subs += 0.05 * q[ix.N]; }
  const x = X.days[d]; if (x) { const g = (o, r) => (o && o[r]) || 0; s.out += g(x.out, 'wood'); s.inn += g(x.inn, 'wood'); s.tax += g(x.tax, 'wood'); s.gone += g(x.gone, 'wood');
    for (const r of ['wheat', 'rice', 'barley', 'millet', 'food', 'fish', 'meat']) { s.gr.out += g(x.out, r); s.gr.inn += g(x.inn, r); s.gr.gone += g(x.gone, r); }
    s.st.out += g(x.out, 'stone'); s.st.inn += g(x.inn, 'stone'); s.st.gone += g(x.gone, 'stone'); }
  s.n++; prev = row; }
const T = { resid: 0, subs: 0, out: 0, inn: 0, tax: 0, gone: 0 };
console.log('| 달(날) | 곳간 셈 밖으로 빠진 나무 | 날마다 사람 0.05 통나무 | 빠진 것 − 0.05 몫 | 캐러밴 나무 실어 감 | 내려놓음 | 세금 | 사라짐 | 곡식 · 먹을 것 사라짐 | 돌 사라짐 |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const m of Object.keys(M).sort((a, b) => M[a].d0 - M[b].d0)) { const s = M[m];
  console.log(`| ${m}월(${s.d0}~) | ${f0(-s.resid)} | ${f0(s.subs)} | ${f0(-s.resid - s.subs)} | ${f0(s.out)} | ${f0(s.inn)} | ${f0(s.tax)} | ${f0(s.gone)} | ${f0(s.gr.gone)} / ${f0(s.gr.out)} | ${f0(s.st.gone)} / ${f0(s.st.out)} |`);
  for (const k in T) T[k] += s[k]; }
console.log(`| 모두 | ${f0(-T.resid)} | ${f0(T.subs)} | ${f0(-T.resid - T.subs)} | ${f0(T.out)} | ${f0(T.inn)} | ${f0(T.tax)} | ${f0(T.gone)} | | |`);
const last = X.days[ds.at(-1)] || {}; console.log('\n마지막 날 길 위 짐(live):', JSON.stringify(Object.fromEntries(Object.entries(last.live || {}).map(([k, v]) => [k, Math.round(v)]))));
