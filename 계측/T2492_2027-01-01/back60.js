#!/usr/bin/env node
// T2492 — node back60.js <이름>=<판 폴더> … : 60분 판마다 손님별 — 움집 분 · 가장 낮은 허기 · 짐에 잃은 분 · 나무 내려놓기 뒤 60초 안에 다시 선 「나무 모으기」(되돌이)
'use strict';
const fs = require('fs');
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), G = fs.existsSync(d + '/run.json') ? JSON.parse(fs.readFileSync(d + '/run.json')).guests : fs.readdirSync(d).filter((f) => /^part-/.test(f)).map((f) => JSON.parse(fs.readFileSync(d + '/' + f)));
  for (const r of G) { const S = (r.segs || []).filter((s) => s.dur > 0), at = []; let last = -1e9, back = 0, drops = 0, was = '';
    for (const s of S) { const wood = /내려놓기/.test(s.item) && /나무 \d+개는/.test(s.guide || ''), cut = /나무 모으기|모닥불 재료/.test(s.item); if (wood && was !== 'd') { drops++; } if (wood) last = s.start + s.dur; if (cut && was === 'd' && s.start - last < 60) { back++; at.push((s.start / 60).toFixed(1)); } if (wood) was = 'd'; else if (cut || s.start - last > 60) was = ''; }
    const K = r.sick || [], h = Math.min(...K.map((x) => x[1].hu)); let lost = 0; for (let i = 1; i < K.length; i++) lost += Math.min(30, K[i][0] - K[i - 1][0]) * (1 - K[i - 1][1].mv);
    console.log([n, r.vname, '집터 ' + ((r.ms['집터'] || NaN) / 60).toFixed(1), '움집 ' + ((r.ms['움집'] || NaN) / 60).toFixed(1), '허기 ' + h.toFixed(0), '짐에 잃음(위쪽 셈) ' + (lost / 60).toFixed(1), '나무 내려놓기 ' + drops, '되돌이 ' + back + (at.length ? ` (${at.join(' ')}분)` : '')].join(' · ')); } }
