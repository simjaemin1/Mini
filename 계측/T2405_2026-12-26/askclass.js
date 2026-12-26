#!/usr/bin/env node
// T2405 — 저장 세계의 마을마다 "첫 부탁으로 가장 쉬운 것"이 무엇인가. node askclass.js <이름=세계.db> …
'use strict';
const D = require('better-sqlite3'), K = [['나무 · 돌 · 맨손', /^(wood|stone|twig|fiber|pebble|reed|herb)$/], ['물고기', /fish/], ['가죽 · 고기 · 소금', /^(hide|meat|salt)$/], ['광석뿐', /^ore/]];
console.log('| 세계 | 마을 | ' + K.map((k) => k[0]).join(' | ') + ' | 부탁 없음 |\n| --- | --- | ' + K.map(() => '---').join(' | ') + ' | --- |');
for (const a of process.argv.slice(2)) { const i = a.indexOf('='), d = new D(a.slice(i + 1), { readonly: true }), V = d.prepare('select id from villages').all().map((v) => v.id), by = {}; for (const r of d.prepare('select vid,item from village_requests where filled<qty').all()) (by[r.vid] = by[r.vid] || []).push(r.item);
  const c = K.map(() => 0); let none = 0; for (const v of V) { const L = by[v] || [], k = K.findIndex((q) => L.some((x) => q[1].test(x))); if (k < 0) none++; else c[k]++; } console.log(`| ${a.slice(0, i)} | ${V.length} | ${c.join(' | ')} | ${none} |`); }
