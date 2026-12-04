'use strict';
// vdiff.js A.json B.json [개수] — 두 전수 덤프(경로 → 해시)에서 **마을(V[...])·세계(W)·econ 난수** 쪽만, 자식이 더 다른 게 없는 가장 깊은 다른 칸을 (마을 · 필드)로 푼다.
//   제외: V[*]._t719N 류(세계에 안 닿는 칸 — T1552) · 접힌 부모 칸. 값은 해시라 같음/다름만(원값 아님).
const fs = require('fs');
const [A, B] = process.argv.slice(2, 4).map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const SCOPE = /^(V|W|econG)/, EXCL = /\._t719N(\[|\.|$)/;
const diff = []; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[k] !== B[k] && SCOPE.test(k) && !EXCL.test(k)) diff.push(k);
const parents = new Set(); for (const k of diff) { let i = k.length; while ((i = Math.max(k.lastIndexOf('.', i - 1), k.lastIndexOf('[', i - 1))) > 0) parents.add(k.slice(0, i)); }
const leaf = diff.filter((k) => !parents.has(k));
const by = {}; for (const k of leaf) { const m = k.match(/^V\[([^\]]*)\](.*)$/); const vil = m ? m[1] : '-', fld = m ? m[2] : k; const f = fld.replace(/\[[^\]]*\]/g, '[*]'); const e = (by[f] = by[f] || { vils: new Set(), n: 0, ex: k, side: [0, 0] }); e.vils.add(vil); e.n++; if (!(k in A)) e.side[1]++; else if (!(k in B)) e.side[0]++; }
console.log(`다른 칸(범위 안) ${diff.length} · 가장 깊은 잎 ${leaf.length}`);
for (const [f, e] of Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, +(process.argv[4] || 30))) console.log(`${e.n}\t마을 ${e.vils.size}곳(${[...e.vils].slice(0, 6).join(',')})\t${f}\t(안끊음만 ${e.side[0]} · 켠판만 ${e.side[1]})\t예 ${e.ex}`);
