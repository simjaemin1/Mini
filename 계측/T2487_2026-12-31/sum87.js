#!/usr/bin/env node
// [T2487] sim87.js 가 낸 줄을 철 · 일마다 한 줄로 접는다: node sum87.js <나온 파일들…>
'use strict';
const fs = require('fs'), rows = process.argv.slice(2).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const SK = new Set(['v', 'season', 'kind', 'side', 'nom', 'water', 'goal']), md = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
const names = Object.keys(rows[0]).filter((k) => !SK.has(k)).sort((a, b) => (b === '앞') - (a === '앞')), one = (R, head) => { for (const n of names) {
  const X = R.map((r) => r[n]), G = X.filter((x) => x.why === '끝'), S = (k) => G.reduce((a, x) => a + (x[k] || 0), 0), A = (k) => (S(k) / G.length).toFixed(1), W = R.filter((r) => r[n].why === '끝' && r[names[0]].why === '끝').map((r) => r[n].work - r[names[0]].work);
  console.log(`${head} | ${n} | 손님 ${G.length}/${X.length} | 일 ${A('work')} (나음 ${W.filter((d) => d > 0.5).length} · 못함 ${W.filter((d) => d < -0.5).length}) | 끼니 ${A('food')} · 기다림 ${A('wait')} | 다시 섬 ${S('quick')}/${S('gaps')} | 끊김 ${A('cuts')} | 급함 ${S('stage2')} | 바닥 ${A('minH')} 끝 ${A('H1')} | 다 한 손님 ${G.filter((x) => x.house != null).length} 가운데 ${md(G.map((x) => x.house == null ? 99 : x.house)).toFixed(1)} | 불 ${A('fires')} 다시 모음 ${A('re')}`); } };
for (const s of [...new Set(rows.map((r) => r.season))]) { for (const k of ['집', '이웃']) one(rows.filter((r) => r.season === s && r.kind === k), `${s} ${k}`); } one(rows, '모두');
const bad = {}; for (const r of rows) for (const n of names) if (r[n].why !== '끝') bad[n + ' ' + r[n].why] = (bad[n + ' ' + r[n].why] || 0) + 1; if (Object.keys(bad).length) console.log('멈춤', JSON.stringify(bad));
