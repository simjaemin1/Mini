// T1847 덧붙임: 같은 날 두 판 DB(끔 · 켬)의 마을별 사람 · 식량 들여옴 · 캐러밴 떠남 · 먹을 것 재고 차
// node 계측/T1847_2026-12-07/vil-diff.js <끔.db> <켬.db>
const D = require('better-sqlite3'); const [fa, fb] = process.argv.slice(2);
const EAT = ['food', 'fish', 'meat', 'rice', 'wheat', 'barley', 'cooked_food', 'vegetable', 'millet', 'bean'];
const rd = (f) => { const h = new D(f, { readonly: true }); const m = new Map(); for (const r of h.prepare('select name, population, econ_state, day from villages').all()) { const e = JSON.parse(r.econ_state), ts = e.tradeStats || {}, st = e.storage || {};
  m.set(r.name, { day: r.day, pop: (e.npcs || []).length, fi: +ts.foodImported || 0, cs: +ts.caravansSent || 0, eat: EAT.reduce((a, k) => a + (+st[k] || 0), 0), founder: !!e.founder }); } h.close(); return m; };
const A = rd(fa), B = rd(fb), rows = [];
for (const [n, a] of A) { const b = B.get(n); if (!b) continue; rows.push({ n, dp: b.pop - a.pop, p0: a.pop, dfi: b.fi - a.fi, fi0: a.fi, dcs: b.cs - a.cs, cs0: a.cs, eatPP0: a.pop ? a.eat / a.pop : 0, eatPP1: b.pop ? b.eat / b.pop : 0 }); }
rows.sort((x, y) => y.dp - x.dp);
const tot = (k) => rows.reduce((s, r) => s + r[k], 0);
const corr = (k1, k2) => { const n = rows.length, m1 = tot(k1) / n, m2 = tot(k2) / n; let a = 0, b = 0, c = 0; for (const r of rows) { a += (r[k1] - m1) * (r[k2] - m2); b += (r[k1] - m1) ** 2; c += (r[k2] - m2) ** 2; } return b && c ? a / Math.sqrt(b * c) : 0; };
console.log(`날 ${[...A.values()][0].day} · 마을 ${rows.length} · 사람 끔 ${tot('p0')} → 켬 차 ${tot('dp')} · 식량 들여옴 차 ${tot('dfi').toFixed(0)} (끔 ${tot('fi0').toFixed(0)}) · 캐러밴 떠남 차 ${tot('dcs')} (끔 ${tot('cs0')})`);
console.log(`상관(마을별): 사람 차 ↔ 식량 들여옴 차 ${corr('dp', 'dfi').toFixed(2)} · 사람 차 ↔ 캐러밴 떠남 차 ${corr('dp', 'dcs').toFixed(2)}`);
const up = rows.filter((r) => r.dp > 0), dn = rows.filter((r) => r.dp < 0), z = rows.filter((r) => r.dp === 0);
const S = (L, k) => L.reduce((s, r) => s + r[k], 0);
console.log(`사람 는 마을 ${up.length}곳(사람 +${S(up, 'dp')} · 식량 들여옴 ${S(up, 'dfi').toFixed(0)} · 캐러밴 ${S(up, 'dcs')}) · 준 마을 ${dn.length}곳(사람 ${S(dn, 'dp')} · 식량 들여옴 ${S(dn, 'dfi').toFixed(0)} · 캐러밴 ${S(dn, 'dcs')}) · 같음 ${z.length}곳`);
console.log('\n| 마을 | 사람 끔 → 차 | 식량 들여옴 끔 → 차 | 캐러밴 떠남 끔 → 차 | 먹을 것 재고 / 사람 끔 · 켬 |\n|---|---|---|---|---|');
for (const r of rows.slice(0, 8).concat(rows.slice(-5))) console.log(`| ${r.n} | ${r.p0} → ${r.dp >= 0 ? '+' : ''}${r.dp} | ${r.fi0.toFixed(0)} → ${r.dfi >= 0 ? '+' : ''}${r.dfi.toFixed(0)} | ${r.cs0} → ${r.dcs >= 0 ? '+' : ''}${r.dcs} | ${r.eatPP0.toFixed(1)} · ${r.eatPP1.toFixed(1)} |`);
