#!/usr/bin/env node
// T2405 — 광석이 든 덩이를 캔 손님이 바로 가려냈을 때 「나오지 않았습니다」를 보는 몫 · 광석 하나를 손에 쥐기까지 덩이 수(제품 굴림 `mineChunkRoll` 그대로 · 덩이마다 가려냄)
//   node orecarry.js : p = 그 칸에서 덩이에 광석이 들 몫. 칸이 말하는 기대 = 1/p 덩이(`_t2366One`)
'use strict';
const S = require('../../server/specialty.js'); let s = 1020; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const N = 200000; let low = 0; for (let i = 0; i < N; i++) if (S.mineChunkRoll(S.CHUNK_KG, rnd) < S.CHUNK_KG) low++;
console.log(`첫 광석 덩이가 ${S.CHUNK_KG} kg 밑이라 「광석은 나오지 않았습니다」: ${(100 * low / N).toFixed(1)}%`);
for (const p of [0.05, 0.1, 0.2, 1 / 3]) { let sum = 0, hour = 0; const T = 20000; for (let i = 0; i < T; i++) { let kg = 0, n = 0; while (kg < S.CHUNK_KG) { n++; if (rnd() < p) kg += S.mineChunkRoll(S.CHUNK_KG, rnd); } sum += n; if (n <= 20) hour++; } console.log(`p ${p.toFixed(2)} : 말하는 덩이 ${(1 / p).toFixed(1)} · 실제 ${(sum / T).toFixed(1)} · 스무 덩이 안에 하나 ${(100 * hour / T).toFixed(0)}%`); }
