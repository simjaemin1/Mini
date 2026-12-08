// (@regress 없음 — 계측 · T1919) t1919-same.js <새 판 JSON> <T1912 판 JSON> — 마을-날 줄이 T1912 칸(앞 23칸)에서 같은지 · 처음 다른 줄
const fs = require('fs'); const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const n = Math.min(a.rows.length, b.rows.length), W = b.cols.length; let same = 0, first = null;
for (let i = 0; i < n; i++) { const x = a.rows[i], y = b.rows[i]; let ok = a.names[x[1]] === b.names[y[1]]; for (let k = 0; ok && k < W; k++) if (k !== 1 && x[k] !== y[k]) ok = false; if (ok) same++; else if (!first) first = { i, a: x.slice(0, W), b: y }; }
const last = (r) => { const d = r.rows[r.rows.length - 1][0]; let N = 0; for (const x of r.rows) if (x[0] === d) N += x[2]; return { d, N }; };
console.log(JSON.stringify({ rowsA: a.rows.length, rowsB: b.rows.length, same, first, endA: last(a), endB: last(b) }));
