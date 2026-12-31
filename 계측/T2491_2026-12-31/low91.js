#!/usr/bin/env node
// T2491 — node low91.js <이름>=<판 폴더> … : 손님마다 가장 낮은 허기 · 그 분 · 허기 26.25(급한 단계) 밑으로 내려간 번 · 움집 분
'use strict';
const fs = require('fs');
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), J = JSON.parse(fs.readFileSync(d + '/run.json')), G = Array.isArray(J) ? J : J.guests || J.runs || J.res;
  for (const r of G) { let lo = 999, at = 0, k = 0, p = 100; for (const [t, q] of r.sick) { if (!q || typeof q.hu !== 'number') continue; if (q.hu < lo) { lo = q.hu; at = t; } if (q.hu < 26.25 && p >= 26.25) k++; p = q.hu; }
    console.log(`${n} ${r.vname} | 가장 낮은 허기 ${lo} (${(at / 60).toFixed(1)}분) | 급한 단계로 ${k}번 | 움집 ${r.ms['움집'] ? (r.ms['움집'] / 60).toFixed(1) + '분' : '못 지음'}`); } }
