// T1751 ③ 몸마다 칸 맞대기 — node bodydiff.js <a.json> <b.json> [보일 칸 수] : 몸(마을 · 자리 i)마다 칸 값(JSON 글자)이 다른 칸을 세어 칸 이름별로.
const fs = require('fs');
const [FA, FB, NS] = process.argv.slice(2), A = JSON.parse(fs.readFileSync(FA)), B = JSON.parse(fs.readFileSync(FB));
const cnt = {}, onlyA = {}, onlyB = {}, ex = {}; let bodies = 0, same = 0, pidDiff = 0;
for (const v in A.vils) { const a = A.vils[v].bodies, b = (B.vils[v] || {}).bodies || [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i], y = b[i]; if (!x || !y || !x.o || !y.o) continue; bodies++; if (x.pid !== y.pid) pidDiff++;
    let d = 0; const ks = new Set([...Object.keys(x.o), ...Object.keys(y.o)]);
    for (const k of ks) { const p = JSON.stringify(x.o[k]), q = JSON.stringify(y.o[k]); if (p === q) continue; d++;
      if (!(k in y.o)) onlyA[k] = (onlyA[k] || 0) + 1; else if (!(k in x.o)) onlyB[k] = (onlyB[k] || 0) + 1; else cnt[k] = (cnt[k] || 0) + 1;
      if (!ex[k]) ex[k] = `마을 ${v} 몸 ${i}: ${String(p).slice(0, 90)} ↔ ${String(q).slice(0, 90)}`; }
    if (!d) same++; } }
const top = (o) => Object.entries(o).sort((p, q) => q[1] - p[1]);
console.log(`# ${FA} ↔ ${FB} · 몸 ${bodies} · 칸 다 같은 몸 ${same} · pid 다른 자리 ${pidDiff}`);
console.log('## 값이 다른 칸(몸 수):', top(cnt).slice(0, +NS || 60).map(([k, n]) => `${k} ${n}`).join(' · '));
console.log('## 앞에만 있는 칸(뒤에서 빔):', top(onlyA).map(([k, n]) => `${k} ${n}`).join(' · ') || '없음');
console.log('## 뒤에만 있는 칸:', top(onlyB).map(([k, n]) => `${k} ${n}`).join(' · ') || '없음');
console.log('## 보기'); for (const [k] of top(Object.assign({}, cnt, onlyA, onlyB)).slice(0, +NS || 60)) console.log(`- ${k}: ${ex[k]}`);
