// [T2480] node what80.js <판…> — 그 갈래만 없었다면(30초 뒤 틈 전부에서 그 몫만 뺌 · 놀던 틈은 33.3 밑으로 안 내려감) 틈 99% · 최대 · 50 넘은 수
'use strict';
const fs = require('fs'), src = fs.readFileSync(__dirname + '/cat80.js', 'utf8'), C = eval(/const C = (\[\[[\s\S]*?\]\]);/.exec(src)[1]);
for (const d of process.argv.slice(2)) { const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), P = JSON.parse(fs.readFileSync(d + '/prof.json')), N = new Map(P.nodes.map((n) => [n.id, n])); for (const n of P.nodes) for (const c of n.children || []) N.get(c).up = n;
  for (const n of P.nodes) { const S = []; for (let m = n; m && m.callFrame.functionName !== '(root)'; m = m.up) S.push(`${m.callFrame.functionName} ${m.callFrame.url.split('/').pop()}`); const s = S.reverse().join(' > '); n.L = (C.find((c) => c[1].test(s)) || ['그 밖'])[0]; }
  let t = P.startTime, k = 0; const B = P.timeDeltas.map((x) => (t += x)), L = [];
  for (let i = 0; i + 1 < K.T.length; i++) { const a = K.T[i][0], b = K.T[i + 1][0]; if (a - K.t0 < 30e6) continue; while (k < B.length && B[k] < a) k++; const by = {}; let p = a; for (let q = k; q < B.length && B[q] < b; q++) { const l = N.get(P.samples[q]).L; by[l] = (by[l] || 0) + (B[q] - p) / 1e3; p = B[q]; } L.push({ ms: (b - a) / 1e3, by }); }
  const f = (g) => { const v = L.map((x) => Math.max(Math.min(x.ms, 33.3), x.ms - g(x))).sort((a, b) => a - b); return `99% ${v[Math.floor(v.length * .99)].toFixed(0)} · 최대 ${v[v.length - 1].toFixed(0)} · 50 넘음 ${v.filter((x) => x > 50).length}`; };
  console.log(`\n${d.split('/').pop()}: 그대로 ${f(() => 0)}`); for (const [c] of C.slice(0, 11)) console.log(`  ${c}: ${f((x) => x.by[c] || 0)}`); }
