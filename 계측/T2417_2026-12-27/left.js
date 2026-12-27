// T2417 — 켠 판에 남은 길 하루를 겹치지 않게 가른다(표본마다 가장 안쪽에 맞는 갈래 하나).
// 실행: node left.js <cpuprofile>      dayTick 이 쌓인 표본만 센다(ms = 표본 사이 시간의 합).
'use strict';
const P = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const by = new Map(P.nodes.map((n) => [n.id, n])), up = new Map();
for (const n of P.nodes) for (const c of n.children || []) up.set(c, n.id);
const CAT = [
  ['영토 칸 표 짓기 · 묻기 (_t2103Get)', ['_t2103Get']],
  ['장부가 있을 칸인지 묻기 (_t566CellMayHaveLedger)', ['_t566CellMayHaveLedger']],
  ['둘레 나무 · 바위 표 만들기 (_ringBuild · generateChunkResources)', ['_ringBuild', 'generateChunkResources']],
  ['둘레 표 찾기 (_idxAtCell · _ringTable)', ['_idxAtCell', '_ringTable']],
  ['캔 자리 적기 (_markHarvested)', ['_markHarvested']],
  ['물 · 산 칸 묻기 (isWaterCellLocal · isMountainAtPx …)', ['isWaterCellLocal', '_isPointInRiver', 'isMountainAtPx', 'isMountainCell', 'isBlockedAtPx']],
  ['성긴 길 표 (_i688Day · _i688Set · _rebuildCoarseInc)', ['_i688Day', '_i688Set', 'pavedNear', '_rebuildCoarseInc', '_t688Rebuild']],
  ['풀린 칸 고리 자신 (_t566OnUnpaved · _t566Release · _t696Blocked · villageOfCell)', ['_t566OnUnpaved', '_t566Release', '_t696Blocked', 'villageOfCell']],
];
const memo = new Map();
function cat(id) {
  if (memo.has(id)) return memo.get(id);
  const chain = []; for (let i = id; i != null; i = up.get(i)) chain.push(by.get(i).callFrame.functionName);
  let r = null;
  if (chain.includes('dayTick')) { r = '그 밖'; for (const f of chain) { const c = CAT.find((x) => x[1].includes(f)); if (c) { r = c[0]; break; } } }
  else if (chain[0] === '(garbage collector)') r = 'GC';
  memo.set(id, r); return r;
}
let t = P.startTime; const S = [], runs = [];
for (let i = 0; i < P.samples.length; i++) {
  t += P.timeDeltas[i]; const c = cat(P.samples[i]), d = (P.timeDeltas[i + 1] || 0) / 1000; S.push([t, c, d]);
  if (c && c !== 'GC') { const r = runs[runs.length - 1]; if (r && t - r[1] < 5e5) r[1] = t; else runs.push([t, t]); }   // 0.5초 넘게 끊기면 딴 묶음(다른 길 일)
}
const [first, last] = runs.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]))[0];   // 가장 긴 묶음 = 그 날 바뀜
const sum = new Map(); let tot = 0;
for (const [at, c, d] of S) if (at >= first && at <= last) { const k = c === 'GC' ? '쓰레기 거두기 (GC)' : c || '길 하루 밖'; sum.set(k, (sum.get(k) || 0) + d); tot += d; }
for (const [k, v] of [...sum].sort((a, b) => b[1] - a[1])) console.log(`${v.toFixed(0).padStart(6)} ms  ${(100 * v / tot).toFixed(0).padStart(3)}%  ${k}`);
console.log(`${tot.toFixed(0).padStart(6)} ms  합`);
