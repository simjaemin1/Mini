#!/usr/bin/env node
// T2484 — node meal84.js <이름>=<판 폴더> … : 끼니가 몇 번 서고, 다 먹었다며 놓아준 허기와 다음 끼니까지의 분(「배가 고픕니다」 토막이 이어진 것 = 끼니 하나 · 물 토막은 끼니를 안 끊음)
//   둘째 표 = 집터를 잡은 뒤 움집까지, 걸음 0.75배 밑으로 걸은 분과 그 짐에 잃은 분(걸은 분 × (1 − 걸음 배수)) · 그때 가장 무거운 짐
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1), med = (l) => { l = l.slice().sort((a, b) => a - b); return l.length ? l[l.length >> 1] : NaN; }, D = process.argv.slice(2).map((a) => { const [n, d] = a.split('='); return [n, JSON.parse(fs.readFileSync(d + '/run.json')).guests]; });
console.log('| 판 | 마을 | 끼니 | 놓아준 허기(가운데) | 다음 끼니까지 분(가운데) | 4분 안에 다시 선 끼니 | 허기 30 밑 분 |\n|---|---|---|---|---|---|---|'); const all = [];
for (const [n, G] of D) for (const r of G) { const S = r.segs.filter((s) => s.dur > 0), hu = (t) => ((r.sick.filter((x) => x[0] <= t + 1 && x[1] && typeof x[1].hu === 'number').pop() || [0, {}])[1].hu), C = []; let c = null;
  for (const s of S) { const f = /배가 고픕니다/.test(s.guide), w = /목이 마릅니다/.test(s.guide) || /먹고 마신 뒤/.test(s.guide) || /물 마시기|물 찾기/.test(s.item); if (f) { if (c) c.b = s.start + s.dur; else C.push(c = { a: s.start, b: s.start + s.dur }); } else if (!w) c = null; }
  const gap = C.slice(1).map((x, i) => x.a - C[i].b), out = C.filter((x) => x.b < r._ps - 5).map((x) => hu(x.b)); let low = 0; for (let i = 1; i < r.sick.length; i++) if (r.sick[i - 1][1].hu < 30) low += Math.min(20, r.sick[i][0] - r.sick[i - 1][0]); all.push(...gap.map((g, i) => [g, out[i]]));
  console.log(`| ${n} | ${r.vname} | ${C.length} | ${med(out).toFixed(0)} | ${M(med(gap))} | ${gap.filter((g) => g < 240).length} | ${M(low)} |`); }
console.log(`\n모두: 끼니 사이 ${all.length}번 가운데 4분 안 ${all.filter((x) => x[0] < 240).length}번 · 그때 놓아준 허기 가운데 ${med(all.filter((x) => x[0] < 240).map((x) => x[1])).toFixed(0)} · 4분 넘은 때는 ${med(all.filter((x) => x[0] >= 240).map((x) => x[1])).toFixed(0)}\n`);
console.log('| 판 | 마을 | 집터 → 움집 분 | 무겁게 걸은 분 | 짐에 잃은 분 | 큰 몫 |\n|---|---|---|---|---|---|');
for (const [n, G] of D) for (const r of G) { const a = r.ms['집터'], b = r.ms['움집'] || r._ps; if (a == null) continue; const S = r.segs.filter((s) => s.dur > 0), by = {}; let w = 0, l = 0; for (let i = 1; i < r.sick.length; i++) { const [t, q] = r.sick[i - 1]; if (t < a || t >= b || !(q.mv < 0.75)) continue; const s = S.filter((x) => x.start <= t).pop(); if (!s || !/걸음/.test(s.guide) || /바로 앞/.test(s.guide)) continue; const d = Math.min(20, r.sick[i][0] - t), z = d * (1 - q.mv); w += d; l += z; const k = by[s.item] = by[s.item] || [0, 0]; k[0] += z; k[1] = Math.max(k[1], q.kg); }
  console.log(`| ${n} | ${r.vname} | ${M(b - a)}${r.ms['움집'] ? '' : '(못 지음)'} | ${M(w)} | ${M(l)} | ${Object.entries(by).sort((x, y) => y[1][0] - x[1][0]).slice(0, 3).map(([k, v]) => `${k} ${M(v[0])}분(${v[1].toFixed(0)} kg)`).join(' · ')} |`); }
