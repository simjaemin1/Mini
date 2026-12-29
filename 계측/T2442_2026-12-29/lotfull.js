#!/usr/bin/env node
// [T2442] node lotfull.js <sites.json(site-hook.js)> 철=<세계 db> … : 빈터에 아홉 칸 터 자리가 남은 마을 수 — 땅만 본 자리에서 마을이 깨면 서는 칸(밭 · 텃밭 · 마당 · 광장 · 도랑)과 집 둘레를 뺌
'use strict';
const D = require('better-sqlite3'), [SF, ...A] = process.argv.slice(2), S = JSON.parse(require('fs').readFileSync(SF)), CELL = "('farmland','dryfield','garden','ditch'" + (process.env.YARD === '0' ? '' : ",'yard','plaza'") + ')';
for (const a of A) { const [n, f] = a.split('='), d = new D(f, { readonly: true }), bad = new Set(d.prepare(`select cx,cy from village_buildings where type in ${CELL}`).all().map((r) => r.cx + ',' + r.cy));
  for (const r of d.prepare("select cx,cy from village_buildings where type in ('house','housesite','hall','granary','shelter')").all()) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) bad.add((r.cx + x) + ',' + (r.cy + y));
  const R = S.map((v) => [v.name, v.sites.length, v.sites.filter(([x, y]) => { for (let i = 0; i < 9; i++) if (bad.has((x - 1 + i % 3) + ',' + (y - 1 + Math.floor(i / 3)))) return false; return true; }).length]);
  console.log(`${n}: 자리 남은 마을 ${R.filter((x) => x[2]).length} ÷ ${R.length} · 자리 0 = ${R.filter((x) => !x[2]).map((x) => x[0]).join(' ') || '없음'} · 다섯 밑 = ${R.filter((x) => x[2] && x[2] < 5).map((x) => x[0] + x[2]).join(' ') || '없음'} · 광산4 ${R.find((x) => x[0] === '광산4').slice(1).reverse().join('/')} · 임업1 ${R.find((x) => x[0] === '임업1').slice(1).reverse().join('/')}`); }
