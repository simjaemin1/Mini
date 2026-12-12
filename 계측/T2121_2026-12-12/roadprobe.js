const { DatabaseSync } = require('node:sqlite'); const RG = require('/home/user/dist/server/road-grid');
const db = new DatabaseSync(process.argv[2], { readOnly: true });
const rows = db.prepare('SELECT * FROM road_chunks').all();
const ds = new Map(); let n = 0, vmax = 0; const vs = [];
for (const r of rows) { const p = RG.decodeChunk(r.data); for (let j = 0; j < p.n; j++) { n++; ds.set(p.d[j], (ds.get(p.d[j]) || 0) + 1); vs.push(p.v[j]); } }
vs.sort((a, b) => b - a);
console.log('chunks', rows.length, 'cells', n, 'd top', [...ds].sort((a, b) => b[1] - a[1]).slice(0, 6), 'v p50/p90/p99/max', vs[n >> 1], vs[(n * 0.1) | 0], vs[(n * 0.01) | 0], vs[0]);
console.log('cols', Object.keys(rows[0]));
