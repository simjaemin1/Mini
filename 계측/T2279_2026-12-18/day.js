// T2279 — 한 마을 날 줄(끔 · 켬) 칸 몇 개 · node day.js <끔> <켬> <마을> <날0> <날1> [칸,…]
'use strict';
const fs = require('fs'), path = require('path');
const [OFF, ON, V, d0, d1, CS] = process.argv.slice(2);
const load = (dir) => { const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); const days = {}; let cols; for (const j of fl) { cols = j.cols; for (const [k, r] of Object.entries(j.days)) if (!days[k] || days[k]._seg0) days[k] = r; } return { days, cols }; };
const A = load(OFF), B = load(ON), I = {}; A.cols.forEach((c, i) => (I[c] = i));
const cs = (CS || 'N,dead,K,dP,hungerT,healthT,happyT,foodDays,health,coldS,wood,hearthF').split(',');
console.log('날 | ' + cs.map((c) => c + ' 끔·켬').join(' | '));
for (let d = +d0; d <= +d1; d++) { const a = A.days[d] && A.days[d][V], b = B.days[d] && B.days[d][V]; if (!a || !b) continue;
  console.log(d + ' | ' + cs.map((c) => `${typeof a[I[c]] === 'object' ? JSON.stringify(a[I[c]]) : a[I[c]]}·${typeof b[I[c]] === 'object' ? JSON.stringify(b[I[c]]) : b[I[c]]}`).join(' | ')); }
