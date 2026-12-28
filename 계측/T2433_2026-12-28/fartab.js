#!/usr/bin/env node
// [T2433] node fartab.js [-v] 여름=<far.json> …  — far-hook 이 낸 것의 표(문이 열릴 수 있는 자리 = 제 마을 + 게시판에 실린 이웃)
//   DOOR="마을←마을,…" 이면 그 짝만(문이 실제로 열리는 자리 · `계측/T2432_2026-12-28/door.js`)
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), DOOR = (process.env.DOOR || '').split(',').filter(Boolean).map((x) => x.split('←'));
for (const a of process.argv.slice(2).filter((x) => x.includes('='))) { const [nm, f] = a.split('='), L = JSON.parse(fs.readFileSync(f)).filter((v) => v.P);
  const cnt = (T, P) => { const n = {}; for (const p of P) { const k = p.now + (p.con ? (p.d != null && p.d <= 650 ? ' · 650 안' : ' · 너머지만 이어짐') : ' · 안 이어짐'); n[k] = (n[k] || 0) + 1; } console.log(`   ${T}: 자리 ${P.length} · ` + Object.entries(n).map((x) => x.join(' ')).join(' · ')); };
  const vl = (g) => L.flatMap((v) => v.P.filter((p) => p.name !== 'probe' && g(p, v)).map((p) => Object.assign({ of: v.name }, p)));
  console.log(`== ${nm}: 마을 ${L.length}`); cnt('제 마을', vl((p) => p.own)); cnt('이웃', vl((p) => p.nbr)); if (DOOR.length) cnt('문이 실제로 열리는 이웃', vl((p, v) => DOOR.some(([h, w]) => h === v.name && w === p.name)));
  for (const R of [155, 310, 650]) { const s = [0, 0, 0, 0]; for (const v of L) v.C[R].forEach((x, i) => { s[i] += x; }); console.log(`   곧게 ${R}걸음 안의 마른 칸(6칸 걸러) ${s[0]}: 걸어서도 안 ${s[1]} · 걸어서는 너머지만 이어짐 ${s[2]} (${(100 * s[2] / s[0]).toFixed(1)} %) · 안 이어짐 ${s[3]} (${(100 * s[3] / s[0]).toFixed(1)} %)`); }
  if (V) for (const p of [...vl((q) => (q.nbr || q.own) && (q.now === 'none' || !q.con)), ...L.flatMap((v) => v.P.filter((p) => p.name === 'probe').map((p) => Object.assign({ of: v.name }, p))), ...vl((p, v) => DOOR.some(([h, w]) => h === v.name && w === p.name))]) console.log(`     ${p.of} ← ${p.name} (${p.s}) 곧게 ${p.h} · 걸어서 ${p.d} · ${p.con ? '이어짐' : '안 이어짐'} · 지금 ${p.now} · 상한 없으면 ${p.full}`); }
