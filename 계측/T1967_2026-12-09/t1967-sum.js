#!/usr/bin/env node
// [T1967] runs/*.jsonl 판마다 한 줄 — 첫 그림 · 철 잎으로 바뀐 초(이 클라가 고른 철 판이 다 끝난 초 · CDP) · 침엽 끝(tree01~05 가운데 마지막) · 다 받은 초 · 앞에 선 철 판 수/바이트.
'use strict';
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, 'runs'); const SEASON = new Set(); const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../../public/assets/trees/tree_species.json'), 'utf8')).species;
for (const e of Object.values(T)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) SEASON.add(n);
const rows = [];
for (const f of fs.readdirSync(D).filter((x) => x.endsWith('.jsonl')).sort()) {
  for (const l of fs.readFileSync(path.join(D, f), 'utf8').split('\n').filter(Boolean)) {
    const r = JSON.parse(l), click = r.tblEp != null ? r.tblEp + r.tClick : null; let swap = null, conif = null, nPick = null, pickKB = null, hiN = null;
    if (r.trq && r.tbl && click != null) {
      const pick = new Set(Object.keys(r.tbl.all || {}).filter((n) => SEASON.has(n))); nPick = pick.size;
      const fin = r.trq.filter((q) => pick.has(q[1]) && q[4]).map((q) => (q[4] - click) / 1000); swap = fin.length === pick.size ? +Math.max(...fin).toFixed(1) : null;
      const cf = r.trq.filter((q) => /^tree0[1-5]$/.test(q[1]) && q[4]).map((q) => (q[4] - click) / 1000); if (cf.length === 5) conif = +Math.max(...cf).toFixed(1);
      pickKB = Math.round(r.trq.filter((q) => pick.has(q[1])).reduce((a, q) => a + (q[5] || 0), 0) / 1024);
      hiN = r.trq.filter((q) => /high/i.test(q[6] || '')).length;
    }
    rows.push({ f: f.replace('.jsonl', ''), date: r.date, first: r.first, today: r.today, frame1: r.frame1Sec, swap, conif, allDone: r.allDoneSec ?? null, nPick, pickKB, hiN, miss: r.missFrames, err: r.err ? 'ERR' : '', cfg: r.leafTodayCfg, t1967: r.t1967 ? `앞 ${r.t1967.front} · 뒤 ${r.t1967.tail} · 미룬 여름 잎 ${r.t1967.late} · 나무 ${r.t1967.trees}` : '' });
  }
}
console.log('| 판 | 날 | first | today | 첫 그림 s | 철 잎으로 바뀐 s | 침엽 끝 s | 다 받은 s | 고른 철 판 수 · KB | 높은 차례 요청 | 덜 그린 프레임 | 판 안 앞/뒤 | 비고 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const o of rows) console.log(`| ${o.f} | ${o.date} | ${o.first} | ${o.today} | ${o.frame1} | ${o.swap} | ${o.conif} | ${o.allDone} | ${o.nPick} · ${o.pickKB} | ${o.hiN} | ${o.miss} | ${o.t1967} | ${o.err} |`);
