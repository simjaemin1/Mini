#!/usr/bin/env node
// T2365 — 글이 번갈아 바뀌어도 한자리(300 px 안)에 3분 넘게 머문 토막 — 판틀 표(같은 글 3분)가 못 보는 멈춤.  node pingpong.js <run.json | part.json> …
'use strict';
const fs = require('fs');
for (const f of process.argv.slice(2)) { const j = JSON.parse(fs.readFileSync(f)); for (const r of j.guests || [j]) {
  const S = (r.segs || []).filter((s) => s.me); let i = 0;
  while (i < S.length) { let k = i, x0 = S[i].me.x, x1 = x0, y0 = S[i].me.y, y1 = y0;
    while (k + 1 < S.length) { const m = S[k + 1].me, a = Math.min(x0, m.x), b = Math.max(x1, m.x), c = Math.min(y0, m.y), d = Math.max(y1, m.y); if (b - a > 300 || d - c > 300) break; x0 = a; x1 = b; y0 = c; y1 = d; k++; }
    const T = S[k].start + S[k].dur - S[i].start;
    if (T >= 180) { const C = new Map(); for (const s of S.slice(i, k + 1)) { const g = s.guide.replace(/\d+/g, 'n').replace(/^.*?부탁입니다\. /, '').slice(0, 60); C.set(g, (C.get(g) || 0) + s.dur); }
      console.log(r.vname, (S[i].start / 60).toFixed(1), '분부터', (T / 60).toFixed(1), '분 · 허기', S[i].body.hunger, '→', S[k].body.hunger, '·', [...C].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g, t]) => `${Math.round(t)}초 「${g}」`).join(' / ')); }
    i = k + 1; } } }
