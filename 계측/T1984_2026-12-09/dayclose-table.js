// T1984 덧 — 날 마감 저장 한 번의 걷는 봇 틈(t1979-probe T1979_MODE=dayclose 판 결과를 읽는다)
// 쓰기: node 계측/T1984_2026-12-09/dayclose-table.js <판 폴더>
'use strict';
const fs = require('fs'), path = require('path');
const D = process.argv[2] || '/home/user/t1979/dc';
const R = JSON.parse(fs.readFileSync(path.join(D, 'result.json'), 'utf8'));
const T = R.ticks.slice().sort((a, b) => a - b), gaps = [];
for (let i = 1; i < T.length; i++) gaps.push([T[i] - T[i - 1], T[i]]);
const gs = gaps.map((g) => g[0]).sort((a, b) => a - b), q = (p) => gs[Math.min(gs.length - 1, Math.floor(p * gs.length))];
const big = gaps.filter((g) => g[0] > 100).sort((a, b) => b[0] - a[0]);
const sv = R.obs.filter((x) => x.k === 'sv'), lag = R.obs.filter((x) => x.k === 'lag');
console.log(`판 ${D} · 날 ${R.day0} → 바뀐 때 ${R.dayAt ? new Date(R.dayAt).toISOString() : '없음'} · 틱 쪽지 ${T.length} · 판 ${((T[T.length - 1] - T[0]) / 60000).toFixed(1)}분`);
console.log(`걷는 봇 틈: 가운데 ${q(0.5)} · p99 ${q(0.99)} · 최대 ${gs[gs.length - 1]} ms · 100 ms 넘는 틈 ${big.length}번: ${big.slice(0, 8).map((g) => `${g[0]}ms@${R.dayAt ? ((g[1] - R.dayAt) / 1000).toFixed(1) + 's' : '?'}`).join(' · ')}`);
console.log(`원자 저장 ${sv.length}번: ${sv.map((x) => `${Math.round(x.ms)}ms·${((x.rows + x.meta) / 1e6).toFixed(1)}MB·[${(x.st || []).join("<")}]`).join(' | ')}`);
console.log(`고리 멈춤 100ms+ ${lag.length}번: ${lag.map((x) => x.ms).sort((a, b) => b - a).slice(0, 10).join(' ')}`);
