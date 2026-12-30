#!/usr/bin/env node
// [T2472] 셈 ↔ T2462 열두 손님 — node cmp.js <out 폴더> <T2462 판 폴더(철/run.json)>   걸음 빠르기는 판틀이 잰 값(손님마다 걷는 칸의 자리 차 ÷ 초)으로 늘려 견준다.
'use strict';
const fs = require('fs'), path = require('path'), TB = require('./tab.js'), [O, T62] = process.argv.slice(2);
const FILL = { spring: [14.2, 16.4, 16.5], summer: [8.9, 2.5, 2.9], autumn: [17.1, 18.2, 3.7], winter: [6.9, 14.7, 59.3] }, WHAT = { spring: ['나무 · 돌', '돌 1', '돌 1'], summer: ['농촌20 나무 1', '나무 4', '돌 1'], autumn: ['어촌13 돌 5', '구리 1', '쏘가리 1'], winter: ['붕어 1', '붕어 1(앞서 구리)', '어촌15 나무 15'] }, N = ['임업1', '어촌1', '광산4'], KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const FOOD = /굽|물고기 낚기|물가로|강가로|먹|낚싯대|모닥불|물 마|잔가지 모으기|^풀 모으기|쉬|받으러|받기/;
console.log('| 철 · 마을 | 채운 부탁 | 판 | 그 가운데 먹는 일 | 먹는 일 뺀 판 | 셈이 고른 것 | 셈(사람 걸음) | 셈(판틀 걸음) | 판틀 걸음/초 |\n|---|---|---|---|---|---|---|---|---|');
let sa = 0, sb = 0; for (const s of Object.keys(FILL)) { const G = JSON.parse(fs.readFileSync(path.join(T62, s, 'run.json'))).guests, W = [0, 1, 2].map((k) => TB.load.call(null, `${s}_${k}`)); N.forEach((n, i) => {
  const g = G.find((q) => q.vname === n), T = FILL[s][i] * 60; let food = 0, st = 0, sec = 0; for (const x of g.segs) if (x.start < T && FOOD.test(x.item)) food += Math.min(x.dur, T - x.start);
  const A = (g.acts || []).filter((a) => a.sec < T); for (let k = 1; k < A.length; k++) { const a = A[k - 1].acts.join(' ').match(/^걸음 (.+) 남은 (\d+)/), b = A[k].acts.join(' ').match(/^걸음 (.+) 남은 (\d+)/); if (a && b && a[1] === b[1] && +a[2] > +b[2] && A[k].sec > A[k - 1].sec) { st += (a[2] - b[2]) / 32; sec += A[k].sec - A[k - 1].sec; } }
  const sps = st / sec, id = Object.keys(W[0].V).find((k) => W[0].V[k].name === n), P = W.map((w) => w.V[id]); TB.SP.walk = 1; const m = TB.run(P, 'now'); TB.SP.walk = 2 / sps; const r = TB.run(P, 'now'); TB.SP.walk = 1; const fishQ = /붕어|쏘가리/.test(WHAT[s][i]); if (s !== 'spring') { sa += fishQ ? T / 60 : (T - food) / 60; sb += r.min; }
  console.log(`| ${KO[s]} ${n} | ${WHAT[s][i]} | ${FILL[s][i]} | ${(food / 60).toFixed(1)} | ${((T - food) / 60).toFixed(1)} | ${m.name} | ${m.min.toFixed(1)} | ${r.min.toFixed(1)} | ${sps.toFixed(2)} |`); }); }
