'use strict';
// T1789 가상 60날 끔 ↔ 켬 표 — node sum.js <끔 폴더> <켬 폴더>  (obs.jsonl · obs.jsonl.last.json · seg-0.fd-deaths 없이 관찰기 줄만)
const fs = require('fs');
const FOOD = /^(food|cooked_food|fish|meat|wheat|rice|millet|barley|bean|soy|seaweed|salmon|shellfish|clam|sardine|mackerel|anchovy|honey|fruit|acorn|nut|berry|herb|egg|milk)$/;
const rd = (d) => fs.readFileSync(d + '/obs.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const q = (a, p) => { if (!a || !a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))].toFixed(3); };
const one = (d) => { const L = rd(d), last = L[L.length - 1], d30 = L.find((o) => o.d === 30) || null, first = L[0];
  const tr = last.tr, food = Object.keys(tr).filter((k) => !k.startsWith('b:') && FOOD.test(k)).reduce((a, k) => a + tr[k], 0);
  let X = null; try { X = JSON.parse(fs.readFileSync(d + '/obs.jsonl.last.json', 'utf8')); } catch (e) {}
  const days = last.d - first.d;
  return { d0: first.d, d: last.d, pop30: d30 && d30.pop, pop: last.pop, fd: last.fd, fdVD: L.reduce((a, o) => a + (o.fdV || 0), 0), trips: last.car - first.car, tripsPerDay: +((last.car - first.car) / days).toFixed(2),
    trade: { food: Math.round(food), wood: Math.round(tr.wood || 0), tool: Math.round((tr.tool || 0) + (tr.tools || 0)) }, settledHead: last.st7,
    s: X && X.s, doorPerDay: X && X.s ? +(X.s.door / days).toFixed(1) : null, doorMs: X && X.ms ? { p50: q(X.ms, 0.5), max: q(X.ms, 1) } : null, stay: X && X.stay ? { n: X.stay.length, p10: q(X.stay, 0.1), p50: q(X.stay, 0.5), p90: q(X.stay, 0.9) } : null };
};
const [a, b] = process.argv.slice(2); const A = one(a), B = one(b);
console.log(JSON.stringify({ off: A, on: B, tripRatio: +(B.tripsPerDay / A.tripsPerDay).toFixed(3), pop30: [A.pop30, B.pop30, A.pop30 ? +((B.pop30 / A.pop30 - 1) * 100).toFixed(2) + '%' : null] }, null, 1));
