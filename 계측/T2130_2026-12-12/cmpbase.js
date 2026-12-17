// cmpbase.js <a.json> <b.json> — 시드마다: 여덟 수(사람 · 죽음) · 빈 · 소멸 · runHash · econ 날 지문(days[i][2]) 같은 날 수 · 생활층(side) 같은 날 수
const [A, B] = process.argv.slice(2).map((f) => require(require('path').resolve(f)));
for (const s of Object.keys(A.byseed)) { const a = A.byseed[s], b = B.byseed[s]; if (!b) { console.log(s, '없음'); continue; }
  let eq = 0, n = Math.min(a.days.length, b.days.length), first = null; for (let i = 0; i < n; i++) { if (a.days[i][2] === b.days[i][2]) eq++; else if (first == null) first = a.days[i][0]; }
  let se = 0, sn = 0, sf = null; const ad = a.side && a.side.days, bd = b.side && b.side.days; if (ad && bd) { sn = Math.min(ad.length, bd.length); for (let i = 0; i < sn; i++) { if (JSON.stringify(ad[i]) === JSON.stringify(bd[i])) se++; else if (sf == null) sf = ad[i][0]; } }
  console.log(`시드 ${s}: 사람 ${a.eight.pop} ↔ ${b.eight.pop} · 죽음 ${a.eight.dead} ↔ ${b.eight.dead} · 빈 ${a.empty} ↔ ${b.empty} · 소멸 ${a.dissolved} ↔ ${b.dissolved} · runHash ${a.runHash === b.runHash ? '같음' : '다름'} · econ 날 지문 ${eq}/${n}${first != null ? ' 첫 갈림 ' + first : ''} · 생활층 ${se}/${sn}${sf != null ? ' 첫 갈림 ' + sf : ''}`); }
