'use strict';
// T1918 덧 — 뜬 세계 FR-d1130 끔 ↔ ⓓ 표(30날 덩이 · 떠남 · 싸움 죽음 · 굶어 죽음 · 빈 마을 · 출생) — node srv18.js
const fs = require('fs');
const rd = (f) => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)).filter((x) => x.r) : [];
const A = { 'ⓐ 끔': rd('/tmp/t1918/srv-a.jsonl'), 'ⓓ': rd('/tmp/t1918/srv-d.jsonl') };
console.log('| 팔 | 날 | 사람 끝 | 출생 | 굶어 죽음 | 싸움 죽음 | 떠남 | 빈 마을 끝(이름) |'); console.log('|---|---|---|---|---|---|---|---|');
for (const [n, L] of Object.entries(A)) {
  if (!L.length) continue;
  const segs = [[1131, 1160], [1161, 1190], [1191, 1220], [1221, 1251], [1131, 1251]];
  for (const [a, b] of segs) { const X = L.filter((x) => x.d >= a && x.d <= b); if (!X.length) continue;
    let bi = 0, fd = 0, war = 0, em = 0; for (const x of X) for (const r of x.r) { bi += r[2]; fd += r[4]; war += r[6]; em += r[9]; }
    const last = X[X.length - 1], pop = last.r.reduce((s, r) => s + r[1], 0), emp = last.r.filter((r) => r[1] === 0).map((r) => r[0]);
    console.log(`| ${n} | ${X[0].d} ~ ${last.d}${a === 1131 && b === 1251 ? ' (합)' : ''} | ${pop} | ${bi} | ${fd} | ${war} | ${em} | ${emp.length}${emp.length ? ' (' + emp.join(', ') + ')' : ''} |`); }
}
