// T2301 — 막힘 하나(ms 가 가장 큰 것 · 또는 wall 범위 안 가장 큰 것) 안 CPU 표본: 포함 · 자기 함수 위 N · 사슬(--chain 이름)
//   node blk-fn.js <판 폴더> <시작wall:끝wall> [N] [--chain 함수]
'use strict';
const fs = require('fs'), path = require('path');
const [RUN, RNG, N0, ...rest] = process.argv.slice(2); const N = +N0 || 25;
const chainOf = rest[0] === '--chain' ? rest[1] : null;
const DIR = path.join(RUN, 'lag');
const B = fs.readFileSync(path.join(DIR, 'blocks.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const [a, b] = RNG.split(':').map(Number);
const blk = B.filter((x) => x.wall >= a && x.wall <= b).sort((p, q) => q.ms - p.ms)[0];
console.log('막힘', blk.ms, 'ms');
const s0 = blk.endUs - blk.ms * 1000, s1 = blk.endUs;
const inc = new Map(), own = new Map(), ch = new Map(); let S = 0;
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.cpuprofile'))) {
  const p = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  if (p.endTime < s0 || p.startTime > s1) continue;
  const by = new Map(p.nodes.map((n) => [n.id, n])); const par = new Map(); for (const n of p.nodes) for (const c of n.children || []) par.set(c, n.id);
  const k = (n) => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop() + ':' + (n.callFrame.lineNumber + 1);
  let t = p.startTime;
  p.samples.forEach((id, i) => { t += p.timeDeltas[i]; if (t < s0 || t > s1) return; S++;
    const n = by.get(id); own.set(k(n), (own.get(k(n)) || 0) + 1);
    const st = []; for (let m = n; m; m = by.get(par.get(m.id))) st.push(k(m));
    for (const x of new Set(st)) inc.set(x, (inc.get(x) || 0) + 1);
    if (chainOf) { const i0 = st.findIndex((x) => x.startsWith(chainOf + ' ')); if (i0 >= 0) { const c = st.slice(Math.max(0, i0 - 6), i0 + 1).map((x) => x.split(' ')[0]).join(' → '); ch.set(c, (ch.get(c) || 0) + 1); } }
  });
}
console.log('표본', S);
console.log('## 포함'); for (const [k, v] of [...inc].sort((p, q) => q[1] - p[1]).slice(0, N)) console.log(v, k);
console.log('## 자기'); for (const [k, v] of [...own].sort((p, q) => q[1] - p[1]).slice(0, N)) console.log(v, k);
if (chainOf) { console.log('## 사슬(잎 → ' + chainOf + ')'); for (const [k, v] of [...ch].sort((p, q) => q[1] - p[1]).slice(0, 15)) console.log(v, k); }
