// [T2486] node lump86.js <판 폴더…> — 날 바뀜 앞뒤 60초의 100 ms 넘는 멈춤을 가름: 하루 한 번인 덩이(마감 조각 + 메타 저장 + 마을 줄)가 절반 넘게 만든 것 ↔ 그 밖
'use strict';
const fs = require('fs'), path = require('path');
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), D = K.M.filter((m) => m[1] === 'day' && m[0] > K.t0), H = D.filter((m) => m[2] === 'head'), E = D.filter((m) => m[2] === 'end');
  H.forEach((h, i) => { if (!E[i]) return; const lo = h[0] - 6e7, hi = E[i][0] + 6e7, A = [], B = [];
    for (let j = 0; j + 1 < K.T.length; j++) { const a = K.T[j][0], b = K.T[j + 1][0], ms = (b - a) / 1e3; if (a < lo || a > hi || ms <= 100) continue;
      const w = K.J.filter((q) => q[0] >= a && q[0] < b).reduce((s, q) => s + q[1] / 1e3, 0) + K.M.filter((m) => m[1] === 'fn' && /^(meta|t1005) /.test(m[2]) && m[0] >= a && m[0] < b).reduce((s, m) => s + +m[2].split(' ')[1], 0); (w > ms / 2 ? A : B).push(Math.round(ms)); }
    const s = (x) => x.sort((p, q) => q - p).slice(0, 5).join(' '); console.log(`${path.basename(d)} 날 바뀜 ${i + 1}: 덩이 탓 ${A.length}번(${s(A)}) · 그 밖 ${B.length}번(${s(B)})`); });
}
