#!/usr/bin/env node
// T2502 — node ore102.js <이름>=<판 폴더>[,…] … : 제 마을 광석 · 곡괭이 갈래에 든 분을 손님마다(움집 앞/뒤) · 광석마다 · 그 부탁을 채웠나
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1); console.log('| 판 | 마을 | 무엇 | 움집 앞 분 | 뒤 분 | 냈나(분) |\n|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, p] = a.split('='); p.split(',').forEach((d, i) => { for (const r of JSON.parse(fs.readFileSync(d + '/run.json')).guests) { const o = {}, h = r.ms['움집'] == null ? 1e9 : r.ms['움집']; for (const s of r.segs) { if (!(s.dur > 0) || /농촌|광산\d+ 부탁|어촌\d+ 부탁|임업\d+ 부탁/.test(s.item)) continue; const m = /(금|은|납|구리|주석|흑요석|철)(?: 원석| 광석)? 1개/.exec(s.item + ' ' + s.guide); if (!m || /배가 고픕|목이 마릅/.test(s.guide)) continue; const k = m[1], x = o[k] = o[k] || [0, 0]; x[s.start < h ? 0 : 1] += s.dur; }
  for (const k in o) { if (o[k][0] + o[k][1] < 60) continue; const g = r.notices.find((q) => q[1].startsWith(r.vname + '에 ' + k) && /바쳤습니다/.test(q[1])); console.log(`| ${n}${p.includes(',') ? i + 1 : ''} | ${r.vname} | ${k} | ${M(o[k][0])} | ${M(o[k][1])} | ${g ? M(g[0]) : '못 냄'} |`); } } }); }
