// T2416 할 일 4 — 손님 판 짝에서 최대 짐 · 걸음 0.5배 밑인 분 · 가입 → 집터 분(판 기록만 읽음)
//   node mvtab.js 앞=<run.json> 뒤=<run.json>
'use strict';
const fs = require('fs');
console.log('| 판 | 최대 짐 kg | 걸음 0.5배 밑(분) | 걸음 0.8배 밑(분) | 100 kg 넘은 뒤 0.5배 밑(분) | 삯 받은 뒤 짐 줄기(분: kg) |\n|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) {
  const [nm, f] = a.split('='), g = JSON.parse(fs.readFileSync(f)).guests[0], S = g.sick.filter((r) => r[1] && r[1].kg != null), end = 3600;
  let max = 0, half = 0, slow = 0, halfJ = 0, last = null; const tr = [];
  S.forEach(([t, s], i) => { const d = Math.min(30, (i + 1 < S.length ? S[i + 1][0] : end) - t); max = Math.max(max, s.kg); if (s.mv < 0.5) { half += d; if (last != null) halfJ += d; } if (s.mv < 0.8) slow += d; if (last == null && s.kg > 100) last = t; if (last != null && (!tr.length || Math.abs(s.kg - tr[tr.length - 1][1]) > 50)) tr.push([+(t / 60).toFixed(1), Math.round(s.kg)]); });
  console.log(`| ${nm} | ${max} | ${(half / 60).toFixed(1)} | ${(slow / 60).toFixed(1)} | ${(halfJ / 60).toFixed(1)} | ${tr.slice(0, 12).map((x) => x.join(': ')).join(' · ')} |`);
}
