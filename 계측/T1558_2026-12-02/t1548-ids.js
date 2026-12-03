'use strict';
// t1548-ids.js <안 끊은 덤프> <껐다 켠 덤프(-first)> — 건물 번호(B[b<번호>]) 범위 · 겹침 · 건너뜀 · 가상 건물(vb) 수. 읽기만.
const fs = require('fs');
const ids = (f) => { const D = JSON.parse(fs.readFileSync(f, 'utf8')); const s = new Set(); let vb = 0; const vbs = new Set(); for (const k of Object.keys(D)) { let m = /^B\[b(\d+)\](\.|$)/.exec(k); if (m) s.add(+m[1]); m = /^CM\.chunks\[[^\]]*\]\.buildings\[vb(\d+)\]$/.exec(k); if (m) vbs.add(+m[1]); } return { ids: [...s].sort((a, b) => a - b), vb: vbs.size, vbs }; };
const a = ids(process.argv[2]), b = ids(process.argv[3]);
const st = (x) => x.length ? { n: x.length, min: x[0], max: x[x.length - 1], gaps: x.length - 1 ? (x[x.length - 1] - x[0] + 1 - x.length) : 0 } : { n: 0 };
const sa = new Set(a.ids); let both = 0; for (const x of b.ids) if (sa.has(x)) both++;
const minB = b.ids[0], maxA = a.ids[a.ids.length - 1];
console.log(JSON.stringify({ 안끊음: st(a.ids), 켠판: st(b.ids), 두쪽에같은번호: both, 켠판최소_안끊음최대: [minB, maxA], 켠판이_안끊음_최대_위: minB > maxA, vb안끊음: a.vb, vb켠판: b.vb }));
