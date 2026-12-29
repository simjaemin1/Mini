#!/usr/bin/env node
// T2444 — node tail44.js <판 폴더> [시작 분] : 그 뒤 칸이 시킨 일과 걸린 초를 한 줄씩(남은 걸음은 칸이 말한 수)
const r = JSON.parse(require('fs').readFileSync(process.argv[2] + '/run.json')).guests[0], S = r.segs, a = (+process.argv[3] || 0) * 60, sum = {};
for (let i = 0; i < S.length; i++) { const s = S[i], e = i + 1 < S.length ? S[i + 1].start : 3600; if (e < a) continue; sum[s.item] = (sum[s.item] || 0) + e - s.start; console.log(`${(s.start / 60).toFixed(1)} ${e - s.start}초 [${s.item}] ${String(s.guide || '').slice(0, 130)} · 허기 ${s.body && s.body.hunger} · ${JSON.stringify(s.inv || {}).slice(0, 90)}`); }
console.log(JSON.stringify(Object.entries(sum).sort((p, q) => q[1] - p[1])));
