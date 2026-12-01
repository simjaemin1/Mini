'use strict';
// t1548-hs.js <안끊음 hs-*.json> <켠판 hs-*-first.json> — 벤 장부 `harvestedSeeds`(열쇠 → 벤 게임일) 원값 견줌: 열쇠 수 · 한쪽에만 · 값 다른 것 · 예.
const fs = require('fs');
const A = new Map(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))), B = new Map(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
let onlyA = 0, onlyB = 0, diff = 0; const ex = [];
for (const [k, v] of A) { if (!B.has(k)) onlyA++; else if (B.get(k) !== v) { diff++; if (ex.length < 5) ex.push([k, v, B.get(k)]); } }
for (const k of B.keys()) if (!A.has(k)) onlyB++;
const hist = {}; for (const [k, v] of A) if (B.has(k) && B.get(k) !== v) { const d = B.get(k) - v; hist[d] = (hist[d] || 0) + 1; }
console.log(JSON.stringify({ 안끊음열쇠: A.size, 켠판열쇠: B.size, 안끊음만: onlyA, 켠판만: onlyB, 값다름: diff, 예: ex, 값차분포: hist }));
