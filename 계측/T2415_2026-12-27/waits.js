#!/usr/bin/env node
// T2415 — node waits.js <run.json> … : 손님마다 헛기다림을 센다(옛 · 새 판틀의 run.json 둘 다 읽는다)
//   ㉠ 사라진 단추 — 내려놓기 뒤 다음 상태 기록까지 28초 넘게 빈 번 · ㉡ 안 무는 찌 — 이어 붙은 'idle' 던짐(45초 헛봄)의 번과 가장 긴 줄의 분
'use strict';
const fs = require('fs');
for (const f of process.argv.slice(2)) for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).guests) {
  const T = (r.sick || []).map((q) => q[0]); let a = 0, aSec = 0, drops = 0;
  for (const x of r.acts || []) if (x.acts.some((y) => /^내려놓기/.test(y))) { drops++; const n = T.find((t) => t > x.sec); if (n != null && n - x.sec >= 28) { a++; aSec += n - x.sec; } }
  const C = r.casts || []; let idle = 0, run = 0, from = 0, best = 0;
  for (let i = 0; i < C.length; i++) { if (C[i][1] === 'idle' && (C[i + 1] ? C[i + 1][0] - C[i][0] : 45) >= 44) { idle++; if (!run++) from = C[i][0]; best = Math.max(best, C[i][0] + 45 - from); } else run = 0; }
  console.log(`${r.vname} | 내려놓기 ${drops} · 사라진 단추 헛기다림 ${a}번 ${aSec}초 | 던짐 ${C.length} · 안 무는 찌 45초 헛봄 ${idle}번 · 가장 긴 줄 ${(best / 60).toFixed(1)}분 | 단추 사라짐 봄 ${r.btnGone || 0} · 다시 던짐 ${(r.recast || []).length} | 낚음 ${(r.catches || []).length} · 끝 허기 ${r.end && r.end.hunger}`);
}
