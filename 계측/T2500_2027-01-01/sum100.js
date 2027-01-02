#!/usr/bin/env node
// [T2498] sum98.js <sim98 결과.jsonl> [이름 둘] — 철 × 손님 꼴마다: 첫 부탁까지 분(가운데값) · 먹는 데 쓴 분 · 되돈 걸음 · 급한 단계 · 늦어진 마을. DIFF=1 이면 늦어진 줄
'use strict';
const R = require('fs').readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse).filter((r) => r.len && Object.values(r).every((x) => !x || !x.why || x.T)), N = Object.keys(R[0]).filter((k) => R[0][k] && R[0][k].why), A = N[0];
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; }, sum = (a) => a.reduce((x, y) => x + y, 0), SEC = +process.env.TOL || 1;
console.log('철 꼴 수 | 이름: 첫 부탁 가운데값/평균 · 먹는 분 평균 · 물 · 되돈 걸음 평균 · 급한 단계 · 못 채움 · (빨라짐/늦어짐 ' + SEC + '분 넘게)');
const bad = [];
for (const s of ['봄', '여름', '가을', '겨울', '모두']) for (const k of [null]) {
  if (s === '모두' && k) continue; const L = R.filter((r) => (s === '모두' || r.season === s) && (!k || (r.axe === k[0] && r.H === k[1]))); if (!L.length) continue;
  console.log(`${s} ${k ? (k[0] ? '도끼' : '맨손') + k[1] : '합'} ${L.length}`); for (const n of N) { const q = L.map((r) => r[n]), up = L.filter((r) => r[A].min - r[n].min > SEC).length, dn = L.filter((r) => r[n].min - r[A].min > SEC); if (!k && s !== '모두' || s === '모두') dn.forEach((r) => { if (s === '모두') bad.push([n, r]); });
    console.log(`   ${n}: ${med(q.map((x) => x.min))}/${(sum(q.map((x) => x.min)) / q.length).toFixed(1)} · ${(sum(q.map((x) => x.eat)) / q.length).toFixed(1)} · ${(sum(q.map((x) => x.T.물)) / q.length).toFixed(1)} · ${Math.round(sum(q.map((x) => x.back)) / q.length)} · ${sum(q.map((x) => x.stage2))} · ${q.filter((x) => x.why !== '채움').length} · (${up}/${dn.length})`); } }
// 마을마다(네 손님 꼴 평균) — 날것 분 · 끝의 배를 80 으로 맞춘 분(모자란 허기 1 에 10초 — 셈에서 본 끼니 빠르기 약 6/분)
const KV = [...new Set(R.map((r) => r.season + r.v))], adj = (x) => x.min + (80 - x.H1) / 6, mean = (k, n, f) => { const q = R.filter((r) => r.season + r.v === k).map((r) => f(r[n])); return sum(q) / q.length; };
for (const n of N.slice(1)) for (const [t, f] of [['날것', (x) => x.min], ['배 맞춤', adj], ['닿은 분', (x) => x.arr]]) { const q = KV.map((k) => [k, mean(k, A, f), mean(k, n, f)]), d = q.filter((x) => x[2] - x[1] > SEC).map((x) => `${x[0]} ${x[1].toFixed(1)}→${x[2].toFixed(1)}`); console.log(`마을 ${KV.length} ${n} ${t}: 평균 ${(sum(q.map((x) => x[1])) / q.length).toFixed(1)}→${(sum(q.map((x) => x[2])) / q.length).toFixed(1)} 빨라짐 ${q.filter((x) => x[1] - x[2] > SEC).length} 늦어짐 ${d.length} ${d.join(' · ')}`); }
if (process.env.DIFF) for (const [n, r] of bad) console.log(n, r.season, r.v, r.len, r.axe ? '도끼' : '맨손', r.H, r[A].min, '→', r[n].min, '먹', r[A].eat, '→', r[n].eat, '급', r[A].stage2, '→', r[n].stage2, '되돎', r[A].back, '→', r[n].back, r[n].why);
