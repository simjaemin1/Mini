'use strict';
// t1540-diff.js A.json B.json — 두 덤프(경로→해시)의 다른 칸을 모양(인덱스 → *)별로 접어 센다. 깊은 칸이 다르면 부모도 다르니, "가장 깊은 다른 칸"(자식이 다 같은 부모는 제외하지 않고 · 자식 중 다른 게 있으면 부모 제외)만 적는다.
const fs = require('fs');
const [A, B] = process.argv.slice(2, 4).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const diff = [];
for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[k] !== B[k]) diff.push(k);
const NOISE = /\.(playerId|packId)$/;   // 같은 판을 두 번 돌려 봐도 다른 칸(무작위 꼬리 이름) — n12c ↔ n12d 견줌으로 확인
const noiseLeaf = diff.filter((k) => NOISE.test(k)), explained = new Set();
for (const k of noiseLeaf) { let i = k.length; while ((i = Math.max(k.lastIndexOf('.', i - 1), k.lastIndexOf('[', i - 1))) > 0) explained.add(k.slice(0, i)); }
const realDiff = diff.filter((k) => !NOISE.test(k));
// 가장 깊은 것: 다른 칸 중 자기 밑에 또 다른 칸이 없는 것
const prefixes = new Set();
for (const k of realDiff) { let i = k.length; while ((i = Math.max(k.lastIndexOf('.', i - 1), k.lastIndexOf('[', i - 1))) > 0) { prefixes.add(k.slice(0, i)); if (i <= 0) break; } }
const leaf = realDiff.filter((k) => !prefixes.has(k) && !explained.has(k));
const shape = (k) => k.replace(/\[[^\]]*\]/g, '[*]');
const g = {};
for (const k of leaf) { const s = shape(k); (g[s] = g[s] || { n: 0, ex: k, only: 0, oa: 0, ob: 0 }).n++; if (!(k in B)) g[s].oa++; if (!(k in A)) g[s].ob++; if (!g[s].ev && k in A && k in B) g[s].ev = [A[k], B[k]]; if (!(k in A) || !(k in B)) g[s].only++; }
const rows = Object.entries(g).sort((a, b) => b[1].n - a[1].n);
console.log(JSON.stringify({ diffTotal: diff.length, leaf: leaf.length, shapes: rows.length }));
for (const [s, o] of rows.slice(0, +(process.argv[4] || 200))) console.log(`${o.n}\t${o.only ? '(안끊음만 ' + o.oa + ' · 켠판만 ' + o.ob + ')' : ''}\t${s}\t예 ${o.ex}${o.ev ? ' 값 ' + o.ev.join(' ↔ ') : ''}`);
