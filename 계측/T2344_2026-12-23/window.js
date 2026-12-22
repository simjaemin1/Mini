#!/usr/bin/env node
// (T2344) 놓침이 정해진 때 → 늦은 누름이 서버에 닿은 때(ms)의 분포와 값 0.8 · 1.5 · 2.5초가 덮는 몫. 쓰는 법: node window.js <casts.jsonl …>
//   닿은 때 = 누른 때 + 왕복 ÷ 2(어림 — 화면이 보내기까지의 늦음은 빠져 조금 짧게 나온다) · 놓침이 정해진 때 = biteAt + 창 + 150
'use strict';
const fs = require('fs'), G = new Map();
for (const f of process.argv.slice(2)) for (const l of fs.readFileSync(f, 'utf8').trim().split('\n')) {
  const x = JSON.parse(l); if (!x.got || !x.press || x.mode !== 'human' || x.shown < x.bite) continue;
  const d = x.press + x.net / 2 - x.bite - x.win - 150; if (d <= 0) continue;
  for (const k of [`${x.cpu}배 · 왕복 ${x.net}`, '모두']) { if (!G.has(k)) G.set(k, []); G.get(k).push(d); }
}
console.log('| 화면 | 늦은 누름 | 가운데 ms | 가장 늦음 ms | 0.8초 % | 1.5초 % | 2.5초 % |\n|---|---|---|---|---|---|---|');
for (const [k, a] of [...G].sort()) { a.sort((p, q) => p - q); const c = (w) => Math.round(100 * a.filter((v) => v <= w).length / a.length); console.log(`| ${k} | ${a.length} | ${Math.round(a[a.length >> 1])} | ${Math.round(a[a.length - 1])} | ${c(800)} | ${c(1500)} | ${c(2500)} |`); }
