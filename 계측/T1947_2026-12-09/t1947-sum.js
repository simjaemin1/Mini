#!/usr/bin/env node
// [T1947] runs/*.jsonl 판마다 한 줄 — 첫 그림 · 철 잎으로 바뀐 초(= 이 클라가 고른 철 판이 다 끝난 초 · CDP) · 다 받은 초 · 철 판 끝 초 범위.
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'runs'); const SEASON = new Set(); const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/assets/trees/tree_species.json'), 'utf8')).species;
for (const e of Object.values(T)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) SEASON.add(n);
const out = [];
for (const f of fs.readdirSync(D).filter((x) => x.endsWith('.jsonl')).sort()) {
  for (const l of fs.readFileSync(path.join(D, f), 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(l); const click = r.tblEp != null ? r.tblEp + r.tClick : null; let swap = null, allDone = r.allDoneSec ?? null, sMin = null, sMax = null, nPick = null, order = '';
    if (r.trq && r.tbl && click != null) {
      const pick = new Set(Object.keys(r.tbl.all || {}).filter((n) => SEASON.has(n))); nPick = pick.size;
      const fin = r.trq.filter((q) => pick.has(q[1]) && q[4]).map((q) => (q[4] - click) / 1000); swap = fin.length === pick.size ? +Math.max(...fin).toFixed(1) : null;
      const sf = r.trq.filter((q) => SEASON.has(q[1]) && q[4]).map((q) => (q[4] - click) / 1000); if (sf.length) { sMin = +Math.min(...sf).toFixed(1); sMax = +Math.max(...sf).toFixed(1); }
    }
    out.push({ f: f.replace('.jsonl', ''), first: r.first, date: r.date, kbps: r.kbps, frame1: r.frame1Sec, swap, allDone, sMin, sMax, nPick, miss: r.missFrames, summerFirst: r.summerFirst, err: r.err ? 'ERR' : '', recvTot: r.recvKBTotal });
  }
}
console.log('| 판 | 켬 | 날 | 망 KB/s | 첫 그림 s | 철 잎으로 바뀐 s | 고른 철 판 수 | 철 판 18장 끝 s(처음 ~ 마지막) | 다 받은 s | 여름 잎 먼저 뜸 | 비고 |\n|---|---|---|---|---|---|---|---|---|---|---|');
for (const o of out) console.log(`| ${o.f} | ${o.first} | ${o.date} | ${o.kbps} | ${o.frame1} | ${o.swap} | ${o.nPick} | ${o.sMin} ~ ${o.sMax} | ${o.allDone} | ${o.summerFirst} | ${o.err} |`);
