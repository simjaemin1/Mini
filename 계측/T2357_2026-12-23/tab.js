// T2357 — 관찰 줄(obs.jsonl) → 광산 마을 표. node tab.js <이름=폴더> … [--days 30,100,200]
'use strict';
const fs = require('fs'); const A = process.argv.slice(2); const di = A.indexOf('--days'); const DS = (di >= 0 ? A.splice(di, 2)[1] : '30,100,200').split(',').map(Number);
const R = {}; for (const a of A) { const [n, p] = a.split('='); const m = R[n] = {}; for (const l of fs.readFileSync(p + '/obs.jsonl', 'utf8').trim().split('\n')) { const o = JSON.parse(l); if (o.err) throw new Error(o.err); if (o.v) (m[o.d] || (m[o.d] = {}))[o.v] = o; } }
const names = Object.keys(R), f = (x, k = 0) => (x == null ? '—' : (+x).toFixed(k));
const metal = (o, k) => (o.cum && o.cum[k]) || 0, sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const mv = Object.keys(R[names[0]][DS[0]]).filter((v) => /^광산/.test(v)).sort();
const avg = (n, v, a, b) => { let s = 0, c = 0; for (let d = a; d <= b; d++) { const o = R[n][d] && R[n][d][v]; if (o) { s += o.jobs.miner || 0; c++; } } return c ? s / c : 0; };
for (const d of DS) {
  console.log(`\n### 날 ${d}\n\n| 마을 | 판 | 사람 | 광부 | 광부 평균(처음 ~) | 캔 원석 합 | 구리 · 주석 · 철 원석 캠 | 곳간 원석 합 | 곳간 구리 · 주석 · 철 원석 | 곳간 구리 · 주석 · 철 | 청동 도구 | 무기 | 무기 값 | 도구 값 | 곳간 식량 날 | 굶어 죽음 |\n|${'---|'.repeat(16)}`);
  const T = {};
  for (const v of mv) for (const n of names) { const o = R[n][d] && R[n][d][v]; if (!o) { console.log(`| ${v} | ${n} | 없음 |`); continue; }
    const os = Object.entries(o.st).filter(([k]) => /^ore_/.test(k)).reduce((a, [, x]) => a + x, 0), t = T[n] || (T[n] = [0, 0, 0, 0]); t[0] += o.N; t[1] += o.jobs.miner || 0; t[2] += sum(o.cum); t[3] += os;
    console.log(`| ${v} | ${n} | ${o.N} | ${o.jobs.miner || 0} | ${f(avg(n, v, 1, d), 1)} | ${f(sum(o.cum))} | ${['copper', 'tin', 'iron'].map((k) => f(metal(o, k), 1)).join(' · ')} | ${f(os)} | ${['copper', 'tin', 'iron'].map((k) => f(o.st['ore_' + k] || 0, 1)).join(' · ')} | ${['copper', 'tin', 'iron'].map((k) => f(o.st[k] || 0, 1)).join(' · ')} | ${f(o.st.bronze_tool || 0, 1)} | ${f(o.st.weapon || 0, 1)} | ${f(o.px.weapon, 2)} | ${f(o.px.tool, 2)} | ${f(o.fe / Math.max(1, o.N))} | ${o.dead} |`); }
  for (const n of names) console.log(`| **합** | ${n} | ${T[n][0]} | ${T[n][1]} | | ${f(T[n][2])} | | ${f(T[n][3])} |`);
  for (const n of names) { let N = 0, m = 0, dd = 0; for (const o of Object.values(R[n][d] || {})) { N += o.N; m += o.jobs.miner || 0; dd += o.dead; } console.log(`온 세계 ${n}: 사람 ${N} · 광부 ${m} · 굶어 죽음 ${dd}`); }
}
