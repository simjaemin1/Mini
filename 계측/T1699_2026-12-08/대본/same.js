// T1699: 날 줄이 T1662 anone 과 같은가(cpu · capEnvSeenByZone 뺌) — node same.js <이번 win.jsonl> <T1662 win.jsonl>
'use strict';
const fs = require('fs');
const rd = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const A = rd(process.argv[2]), B = new Map(rd(process.argv[3]).map((r) => [r.d, r]));
const strip = (o) => JSON.stringify(o, (k, v) => (k === 'cpu' || k === 'cpuMs' || k === 'capEnvSeenByZone') ? undefined : v);
let same = 0, diff = 0, miss = 0; const bad = [];
for (const r of A) { const b = B.get(r.d); if (!b) { miss++; continue; } if (strip(r) === strip(b)) same++; else { diff++; bad.push(r.d); } }
const cap = A.map((r) => r.capEnvSeenByZone).filter((x) => x != null);
console.log(JSON.stringify({ same, diff, miss, bad, capSeen: cap.length ? cap[cap.length - 1] : null }));
