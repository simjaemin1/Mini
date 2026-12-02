'use strict';
// t1548-keys.js <판 폴더> <안끊음> <껐다켠> <날,날…> — 그 날들의 접은 칸 지문(h) 가운데 다른 칸 이름(잡음 거름)을 낸다. 인구가 같아도 칸이 다른 날을 찾는다.
const fs = require('fs'), path = require('path');
const [R, u, c, days] = process.argv.slice(2);
const NOISE = /^(P|P\[\*\]|CM|CM\.chunks|CM\.chunks\[\*\]|CM\.chunks\[\*\]\.mobs|CM\.chunks\[\*\]\.mobs\[\*\]|S|Z)$|\.(playerId|packId)$/;
const load = (id) => { const m = new Map(); for (const l of fs.readFileSync(path.join(R, id, 'obs', 'day-1020.jsonl'), 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.day != null) m.set(r.day, r); } catch (e) {} } return m; };
const ART = /^(V|W|B|B\[\*\](\..*)?|V\[\*\]|V\[\*\]\.econ|V\[\*\]\.econ\._near20|V\[\*\]\.econ\._weather|V\[\*\]\._bxQ|V\[\*\]\._site(\..*)?)$/;
const U = load(u), C = load(c);
for (const d of days.split(',').map(Number)) {
  const x = U.get(d), y = C.get(d); if (!x || !y || x.dump || y.dump) { console.log(d, '(없음 또는 덤프 날 — 건너뜀)'); continue; }
  const all = Object.keys(x.h).filter((k) => x.h[k] !== y.h[k] && !NOISE.test(k)), ks = all.filter((k) => !ART.test(k));
  console.log(`d${d} pop ${x.pop}/${y.pop} 다른 칸 ${all.length} · 번호/참조 몫 뺀 ${ks.length}: ${ks.slice(0, 14).join(' · ')}`);
}
