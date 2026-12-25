#!/usr/bin/env node
// [T2394] 이웃 마을 다녀오기 표 — 떠난 분 · 닿은 분 · 낸 것 · 받은 삯 · 돌아온 분. 쓰는 법: node trips.js <판 폴더>
'use strict';
const fs = require('fs'), path = require('path'), D = process.argv[2], m = (s) => (s / 60).toFixed(1);
for (const f of fs.readdirSync(D).filter((x) => /^part-.*\.json$/.test(x))) {
  const R = JSON.parse(fs.readFileSync(path.join(D, f))), out = []; let c = null, last = null;
  for (const [sec, , , tr, mat, near, mv, inv] of R.tr || []) {
    if (!tr) { continue; }
    if (!c || c.t !== tr.t) { c = { t: tr.t, name: tr.name, item: `${tr.item} ${tr.n}`, go: sec, inv0: inv, minMv: 1 }; out.push(c); }
    if (near === tr.vid && c.at == null) c.at = sec; if (tr.back && c.turn == null) { c.turn = sec; c.why = tr.why || ''; } c.end = sec; c.inv = inv; c.minMv = Math.min(c.minMv, mv || 1); c.near = near;
  }
  const end = R.segs[R.segs.length - 1].end, rest = R.segs.filter((s) => s.item === '쉬어 가기').reduce((a, s) => a + s.end - s.start, 0);
  console.log(`== ${f.slice(5, -5)} 집 ${m(R.ms['움집'] || 0)} 끝 ${m(end)} 쉬어 가기 ${m(rest)}분`);
  for (const q of out) { const d = {}; for (const k of new Set([...Object.keys(q.inv0), ...Object.keys(q.inv)])) { const x = (q.inv[k] || 0) - (q.inv0[k] || 0); if (x) d[k] = x; }
    console.log(`  ${q.name}(${q.item}) 떠남 ${m(q.go)} 닿음 ${q.at ? m(q.at) : '-'} 돌아섬 ${q.turn ? m(q.turn) : '-'} 끝 ${m(q.end)}(다음 자취까지) 가장 느린 걸음 ${q.minMv} 가방 ${JSON.stringify(d)}`); }
  for (const [s, n] of R.notices || []) if (/갚|납품|냈습니다|들였|받았습니다/.test(n) && !/텔레/.test(n)) console.log(`   @${m(s)} ${String(n).slice(0, 120)}`);
}
