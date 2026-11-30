#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1528 표 뽑기 · 읽기만)
//   node scripts/t1528-popmean.js <runs 폴더> [첫 날=201] [끝 날=400] — <팔>.log 의 "econ day N: 인구 P" 줄 → 팔마다 그 구간 인구 평균
//   ★왜: 끝 날 하루 인구는 판마다 갈라진 길(같은 시드 · 다른 차례)의 한 표본이라 흔들린다 — 구간 평균을 같이 적는다(끔비 · 쌍 비 둘 다).
const fs = require('fs'), path = require('path');
const dir = process.argv[2], d0 = +(process.argv[3] || 201), d1 = +(process.argv[4] || 400);
const M = {};
for (const f of fs.readdirSync(dir)) {
  const m = /^(.+)\.log$/.exec(f); if (!m) continue;
  let s = 0, n = 0;
  for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    const r = /econ day (\d+): 인구 (\d+)/.exec(l); if (!r) continue;
    const d = +r[1]; if (d >= d0 && d <= d1) { s += +r[2]; n++; }
  }
  if (n) M[m[1]] = { mean: s / n, n };
}
const out = [`## 인구 평균(날 ${d0}–${d1}) — 끔비 · 쌍 비`, '| 팔 | 날 수 | 평균 인구 | 끔비 | 쌍 비 |', '|---|---|---|---|---|'];
for (const k of Object.keys(M).sort()) {
  const seed = k.split('-').at(-1), off = M['off-' + seed], pair = /-1-/.test(k) ? M[k.replace('-1-', '-0-')] : null;
  out.push(`| ${k} | ${M[k].n} | ${Math.round(M[k].mean).toLocaleString('en-US')} | ${off ? (M[k].mean / off.mean).toFixed(3) : '—'} | ${pair ? (M[k].mean / pair.mean).toFixed(3) : '—'} |`);
}
console.log(out.join('\n'));
