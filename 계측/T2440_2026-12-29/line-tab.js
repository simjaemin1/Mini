#!/usr/bin/env node
// T2440 할 일 2 — line-hook 답을 세 줄로: 금을 넘는 마을 · 뒤집히는 마을(넘은 자리의 가장 가까운 나무가 금 안쪽) · 그 가운데 불 칸이 서는 마을(쉼터 0 · 첫 부탁 0).  node line-tab.js 봄=line-spring.json …
'use strict';
const fs = require('fs'); console.log('| 세계 | 마을 | 쉼터 없음 | 첫 부탁 없음 | 금을 넘음(한복판 · 물가) | 그 자리 나무가 금 안쪽 | 셋 다(= 뒤집힘) | 어디(불까지 걸음) |\n|' + ' --- |'.repeat(8));
for (const a of process.argv.slice(2)) { const [n, f] = a.split('='), L = JSON.parse(fs.readFileSync(f)), X = (o) => [o.vill, o.water].filter(Boolean), x = L.filter((o) => X(o).length), b = x.filter((o) => X(o).some((q) => q.back)), z = b.filter((o) => !o.sh && !o.q);
  console.log(`| ${n} | ${L.length} | ${L.filter((o) => !o.sh).length} | ${L.filter((o) => !o.q).length} | ${x.length} | ${b.length} | ${z.length} | ${(z.length ? z : b).map((o) => `${o.name} ${o.steps}`).join(' · ')} |`); }
