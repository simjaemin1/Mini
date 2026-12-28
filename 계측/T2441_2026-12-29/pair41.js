'use strict';
// T2441 — 저장 세계 한 판의 끔 · 켬 장부 견주기. node pair41.js 이름=<door.jsonl>,<shadow.jsonl> …   (door = 켬 · shadow = 끔 · 날마다)
const fs = require('fs'), rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => { try { return JSON.parse(x); } catch (e) { return {}; } });
console.log('| 세계 | 날 | 부탁 선 마을 끔 → 켬 | 부탁 끔 → 켬 | 켬에만 | 끔에만 | 같은 품목인데 개수 · 삯이 다름 |\n|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, fs2] = a.split('='), [A, B] = fs2.split(',').map(rd), on = A.filter((r) => r.k), off = B.filter((r) => r.k), S = new Set();
  on.forEach((r, i) => { const m = (x) => { const o = new Map(); for (const v of x.v) for (const q of v.q) o.set(v.n + ' ' + q[0], q.slice(1, 5).join(',')); return o; }, p = m(r), z = m(off[i]), vn = (x) => x.v.filter((v) => v.q.length).length;
    const tag = (k) => { const [vv, it] = k.split(' '), c = (r.v.find((v) => v.n === vv).i || {})[it]; return c ? `${k}(${(c[1] / c[0]).toFixed(2)}일치)` : k; };
    const o1 = [...p.keys()].filter((k) => !z.has(k)), o2 = [...z.keys()].filter((k) => !p.has(k)), d = [...p.keys()].filter((k) => z.has(k) && z.get(k) !== p.get(k)); for (const k of o1) S.add(k);
    console.log(`| ${n} | ${r.d}${r.k === 'prime' ? ' 뜬 때' : ''} | ${vn(off[i])} → ${vn(r)} | ${z.size} → ${p.size} | ${o1.map(tag).join(' · ') || '-'} | ${o2.map(tag).join(' · ') || '-'} | ${d.map((k) => `${k} ${z.get(k)} → ${p.get(k)}`).join(' · ') || '-'} |`); }); }
