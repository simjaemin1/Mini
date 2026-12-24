'use strict';
// T2375 덧 — test-tick-slicer 를 T665_DUMP 로 돌린 파일들(팔마다 [마을, 날, 사람, 식량])에 종전 규칙(head 하나 · 바닥 다섯 팔)과
//   새 규칙(head · aa 둘 다 벗어날 때만 · 바닥 네 팔)을 나란히 대 본다.  쓰기: node 두팔보기.js <dump.json> ...
const fs = require('fs');
const sum = (a, i) => a.reduce((s, r) => s + r[i], 0);
function cmp(A, B) {
  const b = new Map(B.map((r) => [r[0], r])); const p = A.filter((r) => b.has(r[0]) && b.get(r[0])[1] === r[1]).map((r) => [r, b.get(r[0])]);
  const x = p.map((q) => q[0]), y = p.map((q) => q[1]);
  return { f: Math.abs(sum(x, 3) - sum(y, 3)), p: Math.abs(sum(x, 2) - sum(y, 2)), v: Math.max(0, ...p.map(([m, n]) => Math.abs(m[2] - n[2]))) };
}
const floor = (m, arms) => { const B = { f: 0, p: 0, v: 0 }; arms.forEach((a, i) => arms.slice(i + 1).forEach((c) => { const d = cmp(m[a], m[c]); for (const k in B) B[k] = Math.max(B[k], d[k]); })); return B; };
const inB = (d, B) => ['f', 'p', 'v'].every((k) => d[k] <= 2 * B[k] + 1e-9);
const say = (d) => `${d.f.toFixed(0)}/${d.p}/${d.v}`;
const T = { n: 0, old: 0, neu: 0 };
for (const f of process.argv.slice(2)) {
  const m = JSON.parse(fs.readFileSync(f)).mass;
  const B5 = floor(m, ['base', 'base2', 'aa', 'day0', 'life0']), B4 = floor(m, ['base', 'base2', 'day0', 'life0']);
  const old = [], neu = [], det = [];
  for (const [n, r] of [['⑧', 'base'], ['⑨', 'day0'], ['⑩', 'life0']]) {
    const h = cmp(m[r], m.head), a = cmp(m[r], m.aa);
    if (!inB(h, B5)) old.push(n);
    if (!inB(h, B4) && !inB(a, B4)) neu.push(n);
    det.push(`${n} head ${say(h)} aa ${say(a)}`);
  }
  T.n++; T.old += old.length > 0; T.neu += neu.length > 0;
  console.log(`${f.split('/').pop()}\t종전 ${old.join('') || '초록'}\t새 ${neu.join('') || '초록'}\t바닥 다섯 ${say(B5)} 넷 ${say(B4)}\t${det.join(' · ')}`);
}
console.log(`판 ${T.n} · 종전 규칙 빨강 ${T.old} · 새 규칙 빨강 ${T.neu}   (값 = 식량 차 / 인구 차 / 마을 최대 차)`);
