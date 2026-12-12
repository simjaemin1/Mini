const { DatabaseSync } = require('node:sqlite'); const RG = require('/home/user/dist/server/road-grid');
const db = new DatabaseSync(process.argv[2], { readOnly: true }); const T1 = +process.argv[3], T2 = +process.argv[4], DK = +process.argv[5];
const C = []; let mx = -Infinity; for (const r of db.prepare('SELECT data FROM road_chunks').all()) { const p = RG.decodeChunk(r.data); for (let j = 0; j < p.n; j++) { C.push([p.v[j], p.d[j]]); mx = Math.max(mx, p.d[j]); } }
const lv = (v) => v >= T2 ? 2 : v >= T1 ? 1 : 0;
for (const g of [0, 1, 2, 20, 25, 60, 20600]) { const t = mx + g; let n1 = 0, n2 = 0; for (const [v, d] of C) { const x = t > d ? v * Math.pow(DK, t - d) : v; const l = lv(x); if (l === 2) n2++; else if (l === 1) n1++; } console.log(`꺼진 날 ${g}: 등급2 ${n2} · 등급1 ${n1} · 등급 합 ${n1 + n2}`); }
