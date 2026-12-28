#!/usr/bin/env node
// [T2438] node doortab.js [-v] 봄=<json> 여름=<json> … — door-hook.js 의 온 마을 표
'use strict';
const fs = require('fs'), V = process.argv.includes('-v'), row = (a) => console.log('| ' + a.join(' | ') + ' |'), sum = (L, f) => L.reduce((t, x) => t + f(x), 0);
row(['철', '마을', '터를 잡을 수 있는 자리', '움집 문이 거절할 자리', '까닭', '거절 자리가 있는 마을', '고르고 나면 자리 0인 마을', '제 마을에서 이끌리는 자리가 거절', '이웃에서 이끌리는 자리가 거절(마을)', '빈터 둘레에서 이끌리는 몫', '이미 잡았으면: 칸 더 잡기 · 다시 잡기']); row(Array(11).fill('---'));
for (const a of process.argv.slice(2).filter((x) => x.includes('='))) { const [n, f] = a.split('='), L = JSON.parse(fs.readFileSync(f)).filter((x) => !x.nolot), W = {}, G = {}; let mv = 0;
  for (const v of L) { for (const k in v.why) W[k] = (W[k] || 0) + v.why[k]; for (const k in v.way.grow) G[k] = (G[k] || 0) + v.way.grow[k]; mv += v.way.move; }
  const nb = L.flatMap((v) => v.nbr.filter((q) => q.at).map((q) => [v, q])), nbad = nb.filter(([, q]) => q.no), r0 = sum(L, (v) => v.rim[0]), r1 = sum(L, (v) => v.rim[1]);
  row([n, L.length, sum(L, (v) => v.n), sum(L, (v) => v.bad), Object.entries(W).map(([k, x]) => `${k} ${x}`).join(' · ') || '—', L.filter((v) => v.bad).length, L.filter((v) => v.n && v.bad === v.n).length, L.filter((v) => v.home && v.home.no).length, `${nbad.length} ÷ ${nb.length}(${new Set(nbad.map(([v]) => v.name)).size})`, `${r1} ÷ ${r0}`, `${Object.entries(G).map(([k, x]) => `${k}칸 ${x}`).join(' · ') || 0} · 다시 ${mv}`]);
  if (V) for (const v of L.filter((x) => (x.home && x.home.no) || x.nbr.some((q) => q.no) || x.rim[1] / x.rim[0] > 0.15).sort((x, y) => y.rim[1] / y.rim[0] - x.rim[1] / x.rim[0])) console.log(`   ${n} ${v.name} 자리 ${v.n} 거절 ${v.bad} · 제 마을 ${v.home && v.home.no ? v.home.no + ' ' + v.home.at : '됨'} · 이웃 ${v.nbr.filter((q) => q.no).length}/${v.nbr.length} · 둘레 ${v.rim[1]}/${v.rim[0]}`); }
