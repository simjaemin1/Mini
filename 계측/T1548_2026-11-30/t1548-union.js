'use strict';
// t1548-union.js <판 폴더> <안끊음> <껐다켠> <저장 날> — 저장 다음날부터 끝까지, (번호/참조 몫·잡음·전수 덤프 날 뺀) V·W·econG 접은 칸 가운데 한 번이라도 다른 칸 이름과 처음·마지막 날.
const fs = require('fs'), path = require('path');
const [R, u, c, cutS] = process.argv.slice(2), cut = +cutS;
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const ART = /^(V|W|B|B\[\*\](\..*)?|V\[\*\]|V\[\*\]\.econ|V\[\*\]\.econ\._near20|V\[\*\]\.econ\._weather|V\[\*\]\._bxQ|V\[\*\]\._site(\..*)?)$/;
const load = (id) => { const m = new Map(); for (const l of fs.readFileSync(path.join(R, id, 'obs', 'day-1020.jsonl'), 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const U = load(u), C = load(c), seen = new Map(); let days = 0, skipped = 0;
for (const [d, x] of U) { if (d <= cut) continue; const y = C.get(d); if (!y || !x.h || !y.h) continue; if (x.dump || y.dump) { skipped++; continue; } days++; for (const k of Object.keys(x.h)) if (/^(V|W|econG)/.test(k) && x.h[k] !== y.h[k] && !NOISE.test(k) && !ART.test(k)) { const s = seen.get(k) || { first: d, last: d, n: 0 }; s.last = d; s.n++; seen.set(k, s); } }
console.log(`${c}: 본 날 ${days} (덤프 날 ${skipped} 건너뜀) · 한 번이라도 다른 칸 ${seen.size}종`);
for (const [k, s] of [...seen].sort((a, b) => a[1].first - b[1].first)) console.log(`  ${k}\t처음 ${s.first} 마지막 ${s.last} (${s.n}날)`);
