#!/usr/bin/env node
// T2493 — node spare93.js <이름>=<판 폴더> … : 곡괭이 · 도끼를 다 만든 뒤(움집에 돌이 더 안 드는 때) 움집이 설 때까지 지고 다닌 남는 돌 — 가장 많이 진 개수 · 진 채 걸은 분 · 그 돌이 없었다면 덜 걸릴 분(걸은 분 × (1 − 지금 배수 ÷ 돌 뺀 배수))
'use strict';
const fs = require('fs'), Carry = require('../../server/carry.js'), W = require('../../server/weights.js').kgOfOrDefault('stone'), M = (s) => (s / 60).toFixed(1);
const mv = (kg) => Carry.effects({ inventory: { food: Math.max(0, kg) / 0.7 }, toolItems: [], equipment: [], equipSlots: {} }).moveMult;
console.log(`돌 하나 ${W} kg · 배수 맞음 보기: 69.3 kg → ${mv(69.3).toFixed(4)} · 49.7 kg → ${mv(49.7).toFixed(4)}\n\n| 판 | 마을 | 남는 돌(가장 많이) | 진 채 걸은 분 | 덜 걸릴 분 |\n|---|---|---|---|---|`);
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='); for (const r of JSON.parse(fs.readFileSync(d + '/run.json')).guests) { const S = r.segs.filter((s) => s.dur > 0), ax = S.filter((s) => s.item === '도끼 만들기').pop(), hut = r.ms['움집'] == null ? 1e9 : r.ms['움집']; if (!ax || ax.start > hut) { console.log(`| ${n} | ${r.vname} | — | — | — |`); continue; }
  let most = 0, t = 0, sv = 0; for (const s of S) { if (s.start < ax.start + ax.dur || s.start >= hut) continue; const st = Math.floor((s.inv || {}).stone || 0), k = r.sick.filter((x) => x[0] <= s.start + 4 && x[1]).pop(), kg = k && k[1].kg; if (!st || kg == null) continue; most = Math.max(most, st); if (!/가기|모으기|물|골조|기둥 세우기|지붕/.test(s.item) || /낚기/.test(s.item)) continue; t += s.dur; sv += s.dur * (1 - mv(kg) / mv(kg - st * W)); }
  console.log(`| ${n} | ${r.vname} | ${most} | ${M(t)} | ${M(sv)} |`); } }
