#!/usr/bin/env node
// [T2394 (3)] 이웃 부탁 삯 표 — 여름 세계 db(읽기만)의 부탁 · 교역로에서 「삯 ÷ 가서 채우는 분」. 게임 코드 0줄.
// 쓰는 법: node paytable.js <세계 db> [--go 1.0] [--wood 분/개] [--stone 분/개] [--fix 분]   (캐는 분 · 고정 분은 손님 판에서 잰 값)
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '../..'), DB = require(path.join(ROOT, 'node_modules/better-sqlite3'))(process.argv[2], { readonly: true });
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const GET = { wood: arg('--wood', 0.25), stone: arg('--stone', 0.25) }, FIX = arg('--fix', 0.5), GO = arg('--go', 1), W = { food: 0.7, stone: 4, wood: 3 };
const Carry = require(path.join(ROOT, 'server/carry.js')), DAY = 2.6, FISH_H = arg('--fish', 0);
const V = DB.prepare('select id,name,population p from villages').all(), id = new Map(V.map((v) => [v.id, v]));
const rq = DB.prepare('select * from village_requests').all().filter((r) => GET[r.item] && r.qty - r.filled > 0);
const L = {}; for (const r of DB.prepare('select pair,pts from trade_routes').all()) { if (!r.pts) continue; const a = JSON.parse(r.pts); let l = 0; const X = (p) => p.x ?? p[0], Y = (p) => p.y ?? p[1]; for (let i = 1; i < a.length; i++) l += Math.hypot(X(a[i]) - X(a[i - 1]), Y(a[i]) - Y(a[i - 1])) / 32; const [x, y] = r.pair.split('_').map(Number); (L[x] = L[x] || {})[y] = l; (L[y] = L[y] || {})[x] = l; }
// 돌아오는 걸음 배수 — 삯 무게 + 몸에 늘 진 것 6 kg(도구 · 하루 먹을 것)
const mv = (kg) => { const p = { inventory: { food: kg / 0.7 }, toolItems: [], equipment: [], equipSlots: {} }; try { return Carry.effects(p).moveMult; } catch (e) { return 1; } };
const cell = (r, steps) => { const go = steps / 120 * GO, get = FIX + r.qty * GET[r.item], kg = 6 + r.rew_qty * (W[r.rew_item] || 1), back = go / mv(kg); return { go, get, back, one: r.rew_qty / (go + get), all: r.rew_qty / (go + get + back) }; };
const HOME = (process.argv.includes('--all') ? V.map((v) => v.name) : ['광산4', '어촌1', '광산5', '임업1', '임업4', '농촌1', '농촌4', '농촌15', '어촌4', '광산3']);
const f1 = (x) => x.toFixed(1), rows = [], all = [];
for (const h of HOME) {
  const v = V.find((q) => q.name === h), near = Object.entries(L[v.id] || {}).filter(([, l]) => l <= 1800).sort((a, b) => a[1] - b[1]); let n = 0; const seen = new Set();
  for (const [k, l] of near) { const as = rq.filter((r) => r.vid === +k && r.rew_item === 'food'); if (!as.length || (seen.size >= 5 && !seen.has(k))) continue; seen.add(k);
    for (const r of as) { const c = cell(r, l); all.push({ r, c, l }); if (n++ < 3) rows.push(`| ${h} | ${id.get(+k).name} | ${r.item === 'wood' ? '나무' : '돌'} ${r.qty} | ${r.rew_qty} | ${f1(c.go)} | ${f1(c.get)} | ${f1(c.back)} | **${f1(c.one)}** | ${f1(c.all)} |`); } }
}
console.log('| 집 마을 | 부탁한 마을 | 부탁 | 삯(곡식) | 가기(분) | 구하기 · 내기 | 돌아오기 | 삯 ÷ (가기 + 구하기) | 왕복까지 |\n|---|---|---|---|---|---|---|---|---|\n' + rows.join('\n'));
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; }, st = (a) => `가운데 ${f1(med(a))} · 가장 적은 ${f1(Math.min(...a))} · 가장 큰 ${f1(Math.max(...a))}`;
console.log(`\n이웃 부탁 ${all.length}줄(집 마을 ${HOME.length}): 삯 ${st(all.map((q) => q.r.rew_qty))} / 분당 ${st(all.map((q) => q.c.one))} / 왕복 분당 ${st(all.map((q) => q.c.all))}`);
const own = rq.filter((r) => r.rew_item === 'food').map((r) => ({ r, c: cell(r, 0) })), mine = own.filter((q) => HOME.includes(id.get(q.r.vid).name));
console.log(`제 마을 부탁(걷기 0 · 같은 세계 ${own.length}줄): 삯 ${st(own.map((q) => q.r.rew_qty))} / 분당 ${st(own.map((q) => q.c.one))} · 집 마을 ${mine.length}줄 분당 ${mine.length ? st(mine.map((q) => q.c.one)) : '-'}`);
// 줄인다면 — 하루 삯 상한(농사꾼 하루의 k배) · 하나에 상한
const cut = (nm, f) => { const a = all.map((q) => Math.min(q.r.rew_qty, f(q.r))); console.log(`| ${nm} | ${f1(med(a))} | ${Math.max(...a.map(Math.round))} | ${f1(med(a.map((x, i) => x / (all[i].c.go + all[i].c.get + all[i].c.back))))} | ${Math.round(100 * a.filter((x, i) => x < all[i].r.rew_qty).length / a.length)}% |`); };
console.log(`\n| 모양 | 삯 가운데 | 가장 큰 삯 | 왕복 분당 가운데 | 깎이는 부탁 |\n|---|---|---|---|---|`);
cut('그대로', () => Infinity); for (const k of [4, 2]) cut(`하나에 곡식 ${k}까지(부족 배수 상한 꼴)`, (r) => k * r.qty); for (const k of [10, 5]) cut(`부탁 하나 삯 = 농사꾼 ${k}날치(${DAY * k})까지`, () => DAY * k); cut('오간 분 × 농사꾼 하루(2.6)까지', (r) => DAY * (all.find((q) => q.r === r).c.go * 2 + all.find((q) => q.r === r).c.get));
