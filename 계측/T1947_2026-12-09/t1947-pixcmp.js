#!/usr/bin/env node
// [T1947] 맨 끝 화면 화소 견줌 — pix/<a> 와 pix/<b> 의 `_raw-잎-<날>.png`(다 받은 뒤 찍은 그림) 쪽마다 다른 화소 수. 쓰는 법: node t1947-pixcmp.js off1 on1 [off2]
'use strict';
const fs = require('fs'), path = require('path');
const L = require('../../scripts/t1629-lib');
const [a, b] = process.argv.slice(2);
const rd = (arm, d) => L.PNG.sync.read(fs.readFileSync(path.join(__dirname, 'pix', arm, `_raw-잎-${d}.png`)));
for (const d of ['0901', '1031', '1120', '0115']) {
  const A = rd(a, d), B = rd(b, d); if (A.width !== B.width || A.height !== B.height) { console.log(d, '크기 다름'); continue; }
  let n = 0, buf = Buffer.compare(fs.readFileSync(path.join(__dirname, 'pix', a, `_raw-잎-${d}.png`)), fs.readFileSync(path.join(__dirname, 'pix', b, `_raw-잎-${d}.png`))) === 0;
  for (let i = 0; i < A.width * A.height; i++) if (L.differs(A, B, i)) n++;
  console.log(`${d}  ${a} ↔ ${b}  다른 화소 ${n} / ${A.width * A.height}  파일 바이트 같음 ${buf}`);
}
