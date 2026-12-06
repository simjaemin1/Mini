'use strict';
// (@regress 없음 — 러너 밖 · T1627 표 도구 · 제품 무변) 실제 시계 판 두 팔의 날 줄(`seg-0.json` 의 rows — 날마다 마을별 칸들)을 날마다 sha1 로 견준다. 쓰는 법: node scripts/t1627-dayfp.js <끔 폴더> <켬 폴더> [시드=1020]  (폴더 = RAW)
const fs = require('fs'), crypto = require('crypto');
const [A, B, seed = '1020'] = process.argv.slice(2);
const rows = (R) => JSON.parse(fs.readFileSync(`${R}/run/s${seed}/seg-0.json`, 'utf8')).rows;
const ra = rows(A), rb = rows(B);
const h = (x) => crypto.createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 10);
let same = 0, first = null; const n = Math.min(ra.length, rb.length);
for (let i = 0; i < n; i++) { if (h(ra[i]) === h(rb[i])) same++; else if (first == null) first = ra[i][0]; }
// 어느 칸이 갈리나(첫 갈린 날의 칸 번호 · 마을 수)
let cols = null; if (first != null) { const i = ra.findIndex((r) => r[0] === first); cols = []; for (let c = 1; c < ra[i].length; c++) if (h(ra[i][c]) !== h(rb[i][c])) cols.push(c); }
const tot = ra.map((r, i) => (i < n && h(r) === h(rb[i]) ? 1 : 0)).join('');
console.log(JSON.stringify({ days: n, same, first, diffCols: cols, pattern: tot }));
