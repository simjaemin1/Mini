#!/usr/bin/env node
// T2405 — 무엇을 하는 동안 허기가 1분에 얼마 깎이나(5초마다 적은 허기가 내려간 몫 ÷ 그 분). node drain.js <이름=run.json> …
'use strict';
const fs = require('fs'), T = {};
const kind = (s) => { const i = s.item || '', g = s.guide || ''; return /여기가 .*광맥/.test(g) ? '광맥에서 캐기' : /굽는 중/.test(i) ? '굽는 중 기다림' : /물고기 낚기/.test(i) ? '낚시' : /나무 벌목|나무 모으기|바위 채굴/.test(i) ? '나무 · 돌 캐기' : /물가로|들어가기|터 잡기|집터로/.test(i) ? '걷기 칸' : null; };
for (const a of process.argv.slice(2)) { const i = a.indexOf('='); for (const r of JSON.parse(fs.readFileSync(a.slice(i + 1))).guests) { const q = (r.sick || []).filter((x) => x[1] && typeof x[1].hu === 'number'); let j = 0; for (let k = 1; k < q.length; k++) { while (j + 1 < r.segs.length && r.segs[j + 1].start <= q[k - 1][0]) j++; const n = kind(r.segs[j]), dt = q[k][0] - q[k - 1][0]; if (!n || dt > 15) continue; const t = T[n] || (T[n] = [0, 0]); t[0] += Math.max(0, q[k - 1][1].hu - q[k][1].hu); t[1] += dt; } } }
console.log('| 하는 일 | 1분에 깎이는 허기 | 잰 분 |\n| --- | --- | --- |'); for (const [k, [d, s]] of Object.entries(T).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])) console.log(`| ${k} | ${(d / s * 60).toFixed(1)} | ${(s / 60).toFixed(1)} |`);
