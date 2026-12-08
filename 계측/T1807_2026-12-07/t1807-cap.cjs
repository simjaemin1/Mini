// (@regress 없음 — 계측 훅 · T1807 덧붙임 · 버릴 합친 트리의 `globalThis.__t1807Cap` 훅에만 붙는다 · 세계에 쓰지 않음)
// 표적(마을 이름 · 날)에서 그날 prodK 블록의 같은 `_capOf`(ⓚ₂ 채움 곱 든 식량 칸)를 지금 일꾼 표와, 식량 일꾼 k(1 · 5 · 20)명을 뺀 사본으로 다시 부른다.
//   빼는 몫 = 농 · 어 · 사냥 · 채집의 지금 수에 비례(소수 허용). 한 사람 더의 몫 = (칸(지금) − 칸(k 뺌)) ÷ k. 결과 → T1807_CAP_OUT.
'use strict';
const fs = require('fs');
const T = JSON.parse(fs.readFileSync(process.env.T1807_CAP, 'utf8'));   // [{ v: 이름, d: 날 }]
const out = [];
globalThis.__t1807Cap = (v, day, capOf) => {
  for (const t of T) {
    if (t.v !== v.name || t.d !== (day | 0)) continue;
    const k0 = Object.assign({}, v.counts || {}), FJ = ['farmer', 'fisher', 'hunter', 'forager'];
    const tot = FJ.reduce((s, j) => s + (k0[j] || 0), 0), c0 = capOf(k0);
    const row = { v: v.name, d: day | 0, N: v.npcs.length, counts: FJ.map((j) => k0[j] || 0), cap0: c0, drop: {} };
    for (const k of [1, 5, 20]) {
      const c = Object.assign({}, k0); for (const j of FJ) c[j] = Math.max(0, (k0[j] || 0) - (tot > 0 ? k * (k0[j] || 0) / tot : 0));
      row.drop[k] = (c0 - capOf(c)) / k;
    }
    out.push(row);
  }
};
process.on('exit', () => { try { fs.writeFileSync(process.env.T1807_CAP_OUT, JSON.stringify(out)); } catch (e) { } });
