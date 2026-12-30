#!/usr/bin/env node
// T2469 — cap.js 가 낸 json 넷 + 세계 db(교역로 길이)로 표: node captab.js <json 폴더> <db 폴더>
//   왕복 셈은 T2394 paytable.js 와 같은 자(교역로 × 1.25 ÷ 120걸음 · 0.7분 + 개당 0.25분 · 돌아오는 걸음 = 삯 무게 배수) — 나무 · 돌 부탁만(다른 품목은 구하는 분을 안 잰 것)
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '../..'), [J, W] = process.argv.slice(2), Carry = require(path.join(ROOT, 'server/carry.js')), SQL = require(path.join(ROOT, 'node_modules/better-sqlite3'));
const S = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' }, A = ['지금', '26만', '26 + 25 kg'], KO = { wood: '나무', stone: '돌', food: '곡식', hide: '가죽', herb: '약초', salt: '소금', fish: '물고기', meat: '고기' }, ko = (x) => KO[x] || x;
const med = (a) => (a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : NaN), f = (x) => (Number.isFinite(x) ? (x >= 10 ? Math.round(x) : +x.toFixed(2)) : '-'), mx = (a) => (a.length ? Math.max(...a) : NaN), FARM = 2.61 / 24;
const mv = (kg) => Carry.effects({ inventory: { food: kg / 0.7 }, toolItems: [], equipment: [], equipSlots: {} }).moveMult;
const ALL = [], T = [];
for (const s of Object.keys(S)) {
  const { rows } = JSON.parse(fs.readFileSync(path.join(J, `cap-${s}.json`))); rows.forEach((r) => { r.s = s; ALL.push(r); });
  const db = SQL(path.join(W, s + '.db'), { readonly: true }), L = {};
  for (const r of db.prepare('select pair,pts from trade_routes').all()) { if (!r.pts) continue; const a = JSON.parse(r.pts); let l = 0; const X = (p) => p.x ?? p[0], Y = (p) => p.y ?? p[1]; for (let i = 1; i < a.length; i++) l += Math.hypot(X(a[i]) - X(a[i - 1]), Y(a[i]) - Y(a[i - 1])) / 32; const [x, y] = r.pair.split('_').map(Number); (L[x] = L[x] || {})[y] = l; (L[y] = L[y] || {})[x] = l; }
  const vs = db.prepare('select id,name from villages').all(), nm = new Map(vs.map((x) => [x.id, x.name])), ids = vs.map((x) => x.id);
  for (const r of rows) { if (r.item !== 'wood' && r.item !== 'stone') continue;
    for (const h of ids) { const l = h === r.vid ? 0 : (L[h] || {})[r.vid]; if (l == null || l > 1800) continue;
      const cell = (z) => { if (!z) return null; const go = l * 1.25 / 120; return z.g / (go + 0.7 + z.q * 0.25 + go / mv(6 + z.kg)); };
      T.push({ s, h: nm.get(h), l, own: h === r.vid, r, m: Object.fromEntries(A.map((k) => [k, cell(r.arms[k])])), st: r.stand ? { '지금': cell(r.stand), '26만': cell(r['stand26만']), '26 + 25 kg': cell(r['stand26 + 25 kg']) } : null }); } } }
const standOf = (r, k) => (k === '지금' ? r.stand : r['stand' + k]);
function table(tt, rows, get, trips, tm) { console.log(`\n### ${tt} — 부탁 ${rows.length}\n\n| 팔 | 서는 부탁 | 삯 가운데(곡식 값) | 가장 큰 삯(곡식 값) | 가장 무거운 삯 kg | 25 kg 넘음 | 깎인 부탁 | 이웃 왕복 1분에 곡식(가운데 · 가장 작은 ~ 큰) | 농사의 몇 배 | 제 마을 1분에 |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const k of A) { const R = rows.map((r) => [get(r, k), get(r, '지금')]).filter((x) => x[0]), nb = trips.filter((t) => !t.own).map((t) => tm(t)[k]).filter((x) => x != null), ow = trips.filter((t) => t.own).map((t) => tm(t)[k]).filter((x) => x != null), g = R.map((x) => x[0].g), kg = R.map((x) => x[0].kg);
    console.log(`| ${k} | ${R.length} | ${f(med(g))} | ${f(mx(g))} | ${f(mx(kg))} | ${kg.filter((x) => x > 25 + 1e-9).length} | ${R.filter((x) => x[1] && (x[0].rew !== x[1].rew || x[0].n < x[1].n)).length} (${Math.round(100 * R.filter((x) => x[1] && (x[0].rew !== x[1].rew || x[0].n < x[1].n)).length / R.length)} %) | ${f(med(nb))} · ${f(Math.min(...nb))} ~ ${f(mx(nb))} | ${f(med(nb) / FARM)} | ${f(med(ow))} |`); } }
const food = (r) => r.stand && r.stand.rew === 'food' && (r.item === 'wood' || r.item === 'stone'), st = ALL.filter((r) => r.stand);
console.log('# 상한 셋 견줌\n\n## 서 있는 부탁(약속한 삯에 상한을 그대로 씌움)');
table('네 철 모두', st, standOf, T.filter((t) => t.st), (t) => t.st);
for (const s of Object.keys(S)) table(S[s], st.filter((r) => r.s === s), standOf, T.filter((t) => t.st && t.s === s), (t) => t.st);
table('나무 · 돌 → 곡식만(카드가 본 꼴)', st.filter(food), standOf, T.filter((t) => t.st && food(t.r)), (t) => t.st);
table('여름 나무 · 돌 → 곡식만(T2394 와 같은 세계)', st.filter((r) => food(r) && r.s === 'summer'), standOf, T.filter((t) => t.st && food(t.r) && t.s === 'summer'), (t) => t.st);
// T2394 4절과 같은 줄(여름 · 집 마을 열 곳 · 가까운 다섯 마을의 나무 · 돌 → 곡식)
{ const HOME = ['광산4', '어촌1', '광산5', '임업1', '임업4', '농촌1', '농촌4', '농촌15', '어촌4', '광산3'], P = [];
  for (const h of HOME) { const by = {}; for (const t of T) if (t.s === 'summer' && !t.own && t.st && food(t.r) && t.h === h) (by[t.r.vid] = by[t.r.vid] || []).push(t); for (const k of Object.keys(by).sort((a, b) => by[a][0].l - by[b][0].l).slice(0, 5)) P.push(...by[k]); }
  console.log(`\n### T2394 와 같은 줄 ${P.length} — 삯 가운데 · 가장 큰 삯 · 왕복 1분에 · 깎임`); for (const k of A) { const g = P.map((t) => standOf(t.r, k).g), c = P.filter((t) => standOf(t.r, k).n < t.r.stand.n).length; console.log(`- ${k}: ${f(med(g))} · ${f(mx(g))} · ${med(P.map((t) => t.st[k])).toFixed(2)}(농사의 ${(med(P.map((t) => t.st[k])) / FARM).toFixed(1)}배) · ${Math.round(100 * c / P.length)} %`); } }
console.log('\n## 오늘 재고로 새로 세움(제품 makeRequest)');
table('네 철 모두', ALL.filter((r) => r.arms['지금']), (r, k) => r.arms[k], T, (t) => t.m);
for (const s of Object.keys(S)) table(S[s], ALL.filter((r) => r.arms['지금'] && r.s === s), (r, k) => r.arms[k], T.filter((t) => t.s === s), (t) => t.m);
const sh = (z) => (z ? `${z.q}개 → ${ko(z.rew)} ${z.n}(${f(z.kg)} kg · 곡식 ${f(z.g)})` : '안 섬');
const E = A[2]; console.log('\n## 새로 세울 때 삯감 · 개수가 바뀌거나 안 서는 부탁');
for (const r of ALL) { const a = r.arms['지금'], b = r.arms[E]; if (a && (!b || b.rew !== a.rew || b.q !== a.q)) console.log(`- ${S[r.s]} ${r.v} ${ko(r.item)}: ${sh(a)} ⇒ ${sh(b)}`); }
console.log('\n## 25 kg 이 26 보다 먼저 자른 부탁(새로 세움)'); const by = {};
for (const r of ALL) { const a = r.arms['26만'], b = r.arms[E]; if (a && b && a.rew === b.rew && b.n < a.n) (by[ko(b.rew)] = by[ko(b.rew)] || []).push(`${S[r.s]} ${r.v} ${ko(r.item)} ${a.n} → ${b.n}(곡식 ${f(a.g)} → ${f(b.g)})`); }
for (const k of Object.keys(by)) console.log(`- 삯 ${k} ${by[k].length}: ${by[k].join(' · ')}`);
console.log('\n## 삯이 품보다 작은 부탁(왕복 1분에 농사 0.11 밑 · 나무 · 돌 부탁 · 마을 짝마다)'); console.log('| 팔 | 짝 | 0.11 밑 | 부탁(다름) | 삯 품목 |\n|---|---|---|---|---|');
for (const k of A) { const t = T.filter((x) => x.m[k] != null), lo = t.filter((x) => x.m[k] < FARM), c = {}; for (const x of lo) c[ko(x.r.arms[k].rew)] = (c[ko(x.r.arms[k].rew)] || 0) + 1; console.log(`| ${k} | ${t.length} | ${lo.length} | ${new Set(lo.map((x) => x.r)).size} | ${Object.entries(c).map((e) => e.join(' ')).join(' · ')} |`); }
const nw = T.filter((x) => x.m['지금'] != null && x.m['지금'] >= FARM && x.m[E] != null && x.m[E] < FARM), ns = T.filter((x) => x.st && x.st['지금'] >= FARM && x.st[E] < FARM); console.log(`\n상한 때문에 새로 0.11 밑이 된 짝: 새로 세움 ${nw.length} · 서 있는 부탁 ${ns.length}`);
for (const x of new Set([...nw, ...ns].map((x) => x.r))) console.log(`- ${S[x.s]} ${x.v} ${ko(x.item)}: ${sh(x.stand)} ⇒ ${sh(x['stand' + E])} / 새로 ${sh(x.arms['지금'])} ⇒ ${sh(x.arms[E])}`);
