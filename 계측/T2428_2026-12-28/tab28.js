#!/usr/bin/env node
// T2428 — node tab28.js 이름=run.json … : 카드의 앞뒤 표(집터 · 움집 · 터 쪽 안내 분 · 새 말 · 나른 번 · 걸음 0.5배 밑 · 허기 · 쓰러짐)
//   나른 번 = 「움집터는 / 내 집터는 … 걸음」 안내를 받으며 움집 단계 칸을 이어 받은 토막 수(다른 칸이 끼면 새 토막) · 선 분은 stall.js 가 잰다
'use strict';
const fs = require('fs'), M = (s) => s == null ? '없음' : (s / 60).toFixed(1);
console.log('| 판 | 첫 부탁 | 집터 | 움집 | 터 쪽 안내 분 | 그 가운데 새 말 분 | 나른 번 | 0.5배 밑 분 | 가장 낮은 허기 | 쓰러짐 |\n|---|---|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, f] = a.split('='), j = JSON.parse(fs.readFileSync(f)), r = j.guests ? j.guests[0] : j; let g = 0, w = 0, trips = 0, on = false, slow = 0;
  for (const s of r.segs) { const lot = /(움집터|내 집터|내 터)(는|은) /.test(s.guide), way = /(움집터|내 집터|내 터)(는|은) 걸어서 모두/.test(s.guide), st = /터파기|기둥 세우기|골조|이엉 지붕/.test(s.item), d = s.dur || 0; if (lot) g += d; if (way) w += d; if (lot && st && !on) trips++; on = st; }
  const k = (r.sick || []).filter((q) => q[1]); for (let i = 1; i < k.length; i++) if (k[i - 1][1].mv != null && k[i - 1][1].mv < 0.5) slow += Math.min(k[i][0] - k[i - 1][0], 20);
  console.log(`| ${n} | ${M(r.ms['부탁 채움'])} | ${M(r.ms['집터'])} | ${M(r.ms['움집'])} | ${M(g)} | ${M(w)} | ${trips} | ${M(slow)} | ${Math.round(Math.min(...k.map((q) => q[1].hu).filter((x) => typeof x === 'number')))} | ${(r.downs || []).length || 0} |`); }
