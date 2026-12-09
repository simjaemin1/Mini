#!/usr/bin/env node
// [T1947] 화소 견줌 보강 — 끔↔끔(소음 바닥) 두 장의 다른 자리(32 px 칸)와, 끔↔켬 의 다른 자리를 견준다. 끔↔켬 의 다른 칸이 소음 칸(± 1 칸)에 다 들어 있으면 "소음뿐".
'use strict';
const fs = require('fs'), path = require('path'); const L = require('../../scripts/t1629-lib');
const rd = (arm, d) => L.PNG.sync.read(fs.readFileSync(path.join(__dirname, 'pix', arm, `_raw-잎-${d}.png`)));
const C = 32;
function cells(A, B) { const s = new Set(); const w = A.width; let n = 0; for (let i = 0; i < w * A.height; i++) if (L.differs(A, B, i)) { n++; s.add(((i % w) / C | 0) + ',' + ((i / w | 0) / C | 0)); } return { s, n }; }
const dil = (s) => { const o = new Set(); for (const k of s) { const [x, y] = k.split(',').map(Number); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.add((x + a) + ',' + (y + b)); } return o; };
for (const d of ['0901', '1031', '1120', '0115']) {
  const o1 = rd('off1', d), o2 = rd('off2', d), n1 = rd(process.argv[2] || 'on1', d);
  const noise = cells(o1, o2), noise2 = cells(o2, n1), arm = cells(o1, n1);
  const nz = dil(new Set([...noise.s, ...noise2.s])); const out = [...arm.s].filter((k) => !nz.has(k));
  console.log(`${d}  소음(끔↔끔) ${noise.n} 화소 ${noise.s.size} 칸 · 끔2↔켬 ${noise2.n} 화소 · 끔1↔켬 ${arm.n} 화소 ${arm.s.size} 칸 · 소음 칸(±1) 밖의 칸 ${out.length}`);
}
