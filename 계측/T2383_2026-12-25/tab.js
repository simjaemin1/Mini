#!/usr/bin/env node
// T2383 표 — node tab.js <이름=run.json> … : 손님 판(guest46) 마을마다 이정표 · 허기 · 칸별 머문 분 · 3분 넘는 토막
'use strict';
const fs = require('fs'), M = (s) => +(s / 60).toFixed(1);
for (const a of process.argv.slice(2)) {
  const [n, f] = a.split('='); console.log('#', n);
  for (const r of JSON.parse(fs.readFileSync(f)).guests) {
    const by = {}, lk = {}, hu = (r.sick || []).map((q) => q[1] && q[1].hu).filter((x) => typeof x === 'number'), L = r.segs.filter((s) => s.dur >= 180);
    for (const s of r.segs) by[s.item || '칸 없음'] = (by[s.item || '칸 없음'] || 0) + (s.dur || 0);
    for (const s of L) lk[s.item] = (lk[s.item] || 0) + 1;
    console.log(r.vname, JSON.stringify(Object.fromEntries(Object.entries(r.ms).map(([k, v]) => [k, M(v)]))));
    console.log(`  낮은 허기 ${Math.min(...hu)} · 끝 허기 ${r.end.hunger} · 먹은 번 ${r.notices.filter((x) => /먹었습니다/.test(x[1])).length} · 쓰러짐 ${r.downs.length} · 3분 넘는 토막 ${L.length}(합 ${M(L.reduce((q, s) => q + s.dur, 0))}분) ${JSON.stringify(lk)}`);
    console.log('  ' + Object.entries(by).sort((p, q) => q[1] - p[1]).slice(0, 9).map(([k, v]) => `${k} ${M(v)}`).join(' | '));
  }
}
