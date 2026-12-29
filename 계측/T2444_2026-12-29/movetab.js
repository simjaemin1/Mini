#!/usr/bin/env node
// [T2444] node movetab.js [-v] 봄=<json> 여름=<json> … — move-hook.js 의 온 마을 표
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), row = (a) => console.log('| ' + a.join(' | ') + ' |'), W = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ');
row(['철', '마을', '자리 0', '자리 1 ~ 3', '자리 4 ~ 9', '옮길 자리 20걸음 안', '40 안', '80 안', '80 너머 · 없음', '옮긴 자리 움집 문', '길 칸과 겹침', '이웃 땅이 옮긴 빈터에 듦', '옮긴 빈터의 자리 수(최소 · 가운데)']); row(Array(13).fill('---'));
const D = process.argv.slice(2).filter((x) => x.includes('=')).map((a) => { const [n, f] = a.split('='); return [n, JSON.parse(fs.readFileSync(f)).filter((x) => !x.nolot)]; });
for (const [n, L] of D) { const Z = L.filter((v) => !v.n), M = Z.filter((v) => v.mv), c = (a, b) => L.filter((v) => v.n >= a && v.n <= b).length, w = (s) => M.filter((v) => v.mv.steps <= s).length, k = M.map((v) => v.mv.n).sort((a, b) => a - b);
  row([n, L.length, Z.length, c(1, 3), c(4, 9), w(20), w(40), w(80), Z.length - w(80), `${M.filter((v) => v.mv.hut).length} ÷ ${M.length}`, M.filter((v) => v.mv.road).length, M.filter((v) => v.mv.nbCells).length, k.length ? `${k[0]} · ${k[k.length >> 1]}` : '—']); }
if (V) for (const [n, L] of D) for (const v of L.filter((x) => x.n <= 3).sort((a, b) => a.n - b.n)) console.log(`${n} ${v.name} 자리 ${v.n}(잠든 밭을 못 보는 서버 셈 ${v.srv}) · 칸 ${v.cells} 막힘 ${W(v.why)} · 제 영토 ${v.terr[0]} 이웃 ${v.terr[1]} · ${v.mv ? `옮김 ${v.mv.steps}걸음 (${v.lot} → ${v.mv.at}) 자리 ${v.mv.n}(마을 밖 ${v.mv.nOut})${v.mv.road ? ' 길' + (v.mv2 ? `(길 비키면 ${v.mv2.steps}걸음)` : '') : ''}${v.mv.nbCells ? ` 이웃 땅 ${v.mv.nbCells}칸` : ''} · ${v.mv.ms} ms` : v.n ? '' : '97걸음 안 없음'}`);
