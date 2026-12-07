// (@regress 없음 — 러너 밖 · T1848 표: <판 폴더>/*.t1848.json(60 % 밑으로 간 까닭 · 날마다 스폰 ↔ 헤드리스 · 뒤따름) + *.t1830rel.json(풀린 몸 · 요양)
// node scripts/t1848-table.js <판 폴더>
'use strict';
const fs = require('fs'), path = require('path'), dir = process.argv[2];
const rd = (re) => fs.readdirSync(dir).filter((f) => re.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const drops = {}, days = [], fol = []; const dd = new Map(); for (const j of rd(/\.t1848\.json$/)) { for (const k in j.drops) drops[k] = (drops[k] || 0) + j.drops[k]; for (const c of j.days) dd.set(c.d, c); fol.push(...j.fol); } days.push(...[...dd.values()].sort((a, b) => a.d - b.d));
const L = [], med = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : '—';
L.push('60 % 밑으로 간 순간(까닭 | 그날 몸 걸음 sp · 헤드리스 hl): ' + JSON.stringify(drops));
const avg = (k) => (days.reduce((s, c) => s + c[k], 0) / Math.max(1, days.length)).toFixed(2);
L.push(`날마다(${days.length}날 · 날 경계 뒤): 스폰 몸 평균 ${avg('sp')} · 헤드리스 ${avg('hl')} · 60 % 밑 스폰 ${avg('spLo')} · 헤드리스 ${avg('hlLo')} · 요양 스폰 ${avg('spRest')} · 헤드리스 ${avg('hlRest')} · 마을 _herbUsed 합 차(요양 밖 쓰임 포함) ${(days[days.length - 1].herb - days[0].herb).toFixed(1)}(${days[0].d} → ${days[days.length - 1].d})`);
for (const sp of ['sp', 'hl']) { const a = fol.filter((o) => o.sp === sp), full = a.filter((o) => o.end === 'full'); L.push(`뒤따름 ${sp}: ${a.length} · 가득 ${full.length}(날 가운데 ${med(full.map((o) => o.days))} · 가장 김 ${full.length ? Math.max(...full.map((o) => o.days)) : '—'}) · 요양 든 ${a.filter((o) => o.rest > 0).length} · 사라짐(전사 등) ${a.filter((o) => o.end === 'gone').length}`); }
let rel = []; for (const j of rd(/\.t1830rel\.json$/)) rel = rel.concat(j.fol || []);
const h = rel.filter((r) => r.hp0 < r.mx), lo = h.filter((r) => r.hp0 < 0.6 * r.mx);
L.push(`풀린 몸 ${rel.length} · 다친 ${h.length} · 60 % 밑 ${lo.length} · 그 가운데 요양 든 ${lo.filter((r) => r.days.some((x) => x[2])).length} · 60 % 밑 가득까지 날 가운데 ${med(lo.map((r) => { const i = r.days.findIndex((x) => x[1] >= r.mx); return i >= 0 ? r.days[i][0] - r.d0 : 99; }))}`);
console.log(L.join('\n'));
