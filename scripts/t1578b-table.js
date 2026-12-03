#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · T1578 계측) 쓰는 법: node scripts/t1578b-table.js <raw 폴더> [<raw 폴더> …]  → 계측/T1578_2026-12-03/b-table.json 과 stdout(마크다운)
const fs = require('fs'), path = require('path');
const rd = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const out = [];
for (const D of process.argv.slice(2)) {
  const P = path.join(D, 'p-hanbando');
  const L = rd(P + '.long.jsonl').filter((o) => o.k === 'L' && o.ms > 100), SH = (() => { try { return JSON.parse(fs.readFileSync(path.join(D, 'meta.json'), 'utf8')).shift.shift; } catch (e) { return 0; } })(), gc = rd(P + '.gc.jsonl').map((e) => Object.assign({}, e, { w: e.w + SH })), rr = rd(P + '.roads.jsonl');
  for (const o of L) {
    const a = o.w, b = o.w + o.ms;
    const g = gc.filter((e) => e.w >= a - 1 && e.w <= b), rs = rr.filter((e) => e.w >= a - 1 && e.w <= b);
    out.push({ run: path.basename(D), day: o.d, ms: o.ms, owner: o.o, sec: o.sec || null, jobs: o.jobs || null, gcMs: Math.round(g.reduce((s, e) => s + e.ms, 0) * 10) / 10, gcN: g.length, roads: rs });
  }
}
fs.mkdirSync('계측/T1578_2026-12-03', { recursive: true });
fs.writeFileSync('계측/T1578_2026-12-03/b-table.json', JSON.stringify(out, null, 1));
for (const r of out) console.log(`${r.run} | ${r.day} | ${r.ms} | ${r.owner} | ${r.jobs ? r.jobs.map((j) => j[0] + ' ' + j[1]).join(', ') : '-'} | gc ${r.gcMs} (${r.gcN}) | ${r.roads.map((e) => e.n.split('(')[0] + ' ' + e.ms).join(' / ')}`);
