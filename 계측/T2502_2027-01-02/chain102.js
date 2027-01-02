#!/usr/bin/env node
// T2502 — node chain102.js <마을 좌표가 든 세계 db> <이름>=<판 폴더>[,…] … : 이웃 A 에 내고 집 마을로 돌아온 뒤 다시 B 로 떠난 손님 — A 에서 곧장 B 로 갔다면 줄 걸음(곧은 걸음으로 친 위쪽 셈 · 길 굽이 · 짐 · B 의 부탁을 A 에서 이미 알았는지는 안 봄)
'use strict';
const fs = require('fs'), SQL = require('../../node_modules/better-sqlite3'), [DB, ...L] = process.argv.slice(2), V = new Map(SQL(DB, { readonly: true }).prepare('select id, name, cx, cy from villages').all().map((v) => [v.id, v])), N = new Map([...V.values()].map((v) => [v.name, v])), d = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);
let n = 0, sv = 0; console.log('| 판 | 집 | A → B | 지금(A → 집 → B) 걸음 | 곧장 걸음 | 줄 분(1초 2걸음) |\n|---|---|---|---|---|---|');
for (const a of L) { const [k, p] = a.split('='); for (const f of p.split(',')) for (const r of JSON.parse(fs.readFileSync(f + '/run.json')).guests) { const T = []; for (const q of r.tr || []) { const t = q[3]; if (t && (!T.length || T[T.length - 1].t !== t.t)) T.push(t); if (t && t.back) T[T.length - 1].b = 1; }
  for (let i = 1; i < T.length; i++) { const A = V.get(T[i - 1].vid), B = V.get(T[i].vid), H = N.get(r.vname); if (!T[i - 1].b || !A || !B || A === B || A === H) continue; const now = d(A, H) + d(H, B), di = d(A, B), m = (now - di) / 120; n++; sv += m; console.log(`| ${k} | ${r.vname} | ${A.name} → ${B.name} | ${now.toFixed(0)} | ${di.toFixed(0)} | ${m.toFixed(1)} |`); } } }
console.log(`\n${n}번 · 합 ${sv.toFixed(1)}분`);
