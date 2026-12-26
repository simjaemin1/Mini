#!/usr/bin/env node
// T2392 — node reqdiff.js <처음 세계.db | none> <판 뒤 세계.db> : 세 마을 부탁이 판 앞뒤로 어떻게 달라졌나(사라짐 · 채움 · 새로 섬)
'use strict';
const D = require('better-sqlite3'), V = { 4: '광산4', 5: '어촌1', 10: '임업1' };
const q = (f) => f === 'none' ? [] : new D(f, { readonly: true }).prepare('select vid,item,qty,filled,rew_item r,rew_qty rq,day from village_requests where vid in (4,5,10)').all();
const [a, b] = process.argv.slice(2).map(q), k = (r) => r.vid + r.item + r.day, B = new Map(b.map((r) => [k(r), r])), A = new Set(a.map(k));
const t = (r) => `${V[r.vid]} ${r.item} ${r.filled}/${r.qty} → ${r.r} ${r.rq} (날 ${r.day})`;
for (const r of a) { const c = B.get(k(r)); console.log(c ? (c.filled > r.filled ? '더 참  ' : '그대로 ') : '사라짐 ', t(c || r)); }
for (const r of b) if (!A.has(k(r))) console.log('새로 섬', t(r));
