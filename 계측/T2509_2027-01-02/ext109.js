#!/usr/bin/env node
// [T2509] 온 마을 게시판 · 마을 사이 길 · 부탁마다 그 마을 둘레에서 구하는 초를 세계 사본에서 뜬다(T2478 first78.js 의 존 · 자 그대로 · 마을 고르는 고리만 갈음)
//   FILL=1 node ext109.js <세계 db> <날> <낼 json>     → sim109.js 가 읽는다
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '..', 'T2478_2026-12-31', 'first78.js'); let s = fs.readFileSync(F, 'utf8').replace(/^#!.*/, '');
const a = s.search(/\n  for \(const v of vs\) \{\n    if \(ONLY/), b = s.indexOf("  if (process.env.STOP) process.exit();"); if (a < 0 || b < 0) throw new Error('끼울 자리');
s = s.slice(0, a) + `
  const L = {}, pair = (p, q) => { const R = SV.t2394Route(p, q); return R ? Math.round(R.len) : null; };
  for (const v of vs) { const b = boardOf.get(v.id), rows = (b.rows || []).filter((r) => (r.remain | 0) > 0);
    at(v.X, v.Y); const w = ask({ kind: 'fish' }), d = ask({ kind: 'water' });
    out.V[v.id] = { id: v.id, name: v.name, x: v.X, y: v.Y, raw: rows, nbr: b.nbr || [], fish: w && w.ok ? w.steps : null, water: d && d.ok ? d.steps : null,
      get: Object.fromEntries(rows.map((r) => [r.item, own(v, r.item, r.give, r.remain | 0)])) };
    for (const u of vs) if (u.id > v.id) { const n = pair(v.id, u.id); if (n) L[v.id + '_' + u.id] = n; } }
  out.L = L; fs.writeFileSync(OUT, JSON.stringify(out)); log(path.basename(DB), '마을', vs.length, '부탁', Object.values(out.V).reduce((n, v) => n + v.raw.length, 0), '길', Object.keys(L).length); return;
` + s.slice(b);
new Function('require', '__dirname', 'module', 'process', 'console', s)((p) => (p.startsWith('.') ? require(path.join(path.dirname(F), p)) : require(p)), path.dirname(F), module, process, console);
