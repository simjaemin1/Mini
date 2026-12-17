// T2179 덧 — 캐러밴 짐 장부 관찰기(읽기만 · 값 무변 · 제품 글자 0). NODE_OPTIONS 맨 앞 --require · env T2179_X=<파일 머리>.
//   economy-sim-v2.js 의 곳간 ↔ 캐러밴 자리에 메모리 안 글자로 부름 한 줄씩:
//     나감(곳간 → 짐): 바구니 출발 :1901 · 바구니 되사 옴 :2044 · 낱 출발 :2291 · 둘째 품목 :2354 · 낱 되사 옴 :2978
//     받음(짐 → 곳간): 바구니 판 몫 :2026 · 낱 도착 :2935 · 둘째 품목 :2949 · 집 내림 :3045(사 온 짐 · 안 판 짐) / 세금(짐 → 금고) :3051
//   캐러밴마다 장부(WeakMap): 처음 본 날(그날 끝 훑기)의 바구니 · 낱 짐 = 그 캐러밴 출발 나감(:1901 · :2291 · :2354 는 캐러밴 객체가 서기 전이라).
//   끝난 캐러밴(`_done` 걸러냄 :1956 · :3072)의 나감 − 받음(세금은 받은 뒤 곳간에서 금고로 — 따로 적기만) = **어디에도 없는 양**(약탈 · 길 위 썩음 · 그 밖 포함) · 살아 있는 캐러밴의 그 차 = **길 위**.
'use strict';
const OUT = process.env.T2179_X; if (!OUT) return;
const Module = require('module'), _c = Module.prototype._compile, fs = require('fs');
const RES = ['wood', 'stone', 'food', 'wheat', 'rice', 'barley', 'millet', 'fish', 'meat'];
const isR = (r) => RES.indexOf(r) >= 0;
const L = new WeakMap(); const seen = new WeakSet();
const day0 = () => ({ out: {}, inn: {}, tax: {}, gone: {}, live: {}, nDone: 0, nLive: 0, raidN: 0 });
let D = day0(); const DAYS = {}; let W = null, lastDay = -1; const hits = {};
const add = (o, r, x) => { if (isR(r) && x > 0) o[r] = (o[r] || 0) + x; };
const led = (c) => { let l = L.get(c); if (!l) { l = { out: {}, inn: {}, tax: {} }; L.set(c, l); } return l; };
global.__t2179O = (c, r, x) => { add(D.out, r, x); if (c) add(led(c).out, r, x); };   // 나감(c 있는 자리)
global.__t2179O0 = (r, x) => { add(D.out, r, x); };                                    // 나감(캐러밴 서기 전 — 처음 볼 때 장부에)
global.__t2179I = (c, r, x) => { add(D.inn, r, x); if (c) add(led(c).inn, r, x); };
global.__t2179T = (c, r, x) => { add(D.tax, r, x); if (c) add(led(c).tax, r, x); };
global.__t2179W = (w, day) => { W = w; if (day !== lastDay) { if (lastDay >= 0) close(lastDay); lastDay = day; } };
function firstSight(c) { if (seen.has(c)) return; seen.add(c); const l = led(c);
  if (Array.isArray(c.basket)) for (const it of c.basket) add(l.out, it.res, it.amt);
  else { add(l.out, c.giveRes, c.giveAmt); if (c.giveRes2) add(l.out, c.giveRes2, c.giveAmt2); } }
global.__t2179Drop = (list, xz) => { for (const c of list) { if (!c._done) continue; firstSight(c); const l = led(c); D.nDone++; if (xz) D.xz = (D.xz || 0) + 1;
  for (const r of RES) { const g = (l.out[r] || 0) - (l.inn[r] || 0); if (Math.abs(g) > 1e-9) D.gone[r] = (D.gone[r] || 0) + g; } } };
function close(d) {
  if (W && W.caravans) for (const c of W.caravans) { if (c._done) continue; firstSight(c); const l = led(c); D.nLive++;
    for (const r of RES) { const g = (l.out[r] || 0) - (l.inn[r] || 0); if (Math.abs(g) > 1e-9) D.live[r] = (D.live[r] || 0) + g; } }
  DAYS[d] = D; D = day0(); if (d % 25 === 0) dump(); }
const P = [
  ['    av.storage[r] -= q;', '    av.storage[r] -= q; if (global.__t2179O0) global.__t2179O0(r, q);'],
  ['    B.storage[r] = (B.storage[r] || 0) - n;', '    B.storage[r] = (B.storage[r] || 0) - n; if (global.__t2179O) global.__t2179O(c, r, n);'],
  ['      a.v.storage[cand.res] -= N_units;', '      a.v.storage[cand.res] -= N_units; if (global.__t2179O0) global.__t2179O0(cand.res, N_units);'],
  ['        a.v.storage[_res2] -= _n2;', '        a.v.storage[_res2] -= _n2; if (global.__t2179O0) global.__t2179O0(_res2, _n2);'],
  ['      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;', '      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty; if (global.__t2179O) global.__t2179O(c, returnRes, _buy.qty);'],
  ['      B.storage[it.res] = (B.storage[it.res] || 0) + qs;', '      B.storage[it.res] = (B.storage[it.res] || 0) + qs; if (global.__t2179I) global.__t2179I(c, it.res, qs);'],
  ['    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;', '    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive; if (global.__t2179I) global.__t2179I(c, c.giveRes, deliveredGive);'],
  ['      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;', '      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2; if (global.__t2179I) global.__t2179I(c, c.giveRes2, _delivered2);'],
  ['  c.from.storage[res] = (c.from.storage[res] || 0) + received;', '  c.from.storage[res] = (c.from.storage[res] || 0) + received; if (global.__t2179I) global.__t2179I(c, res, received);'],
  ['    c.from.storage[res] -= tradeTax;', '    c.from.storage[res] -= tradeTax; if (global.__t2179T) global.__t2179T(c, res, tradeTax);'],
  ['  if (!world.caravans || !world.caravans.length) return;\n  for (const c of world.caravans) _caravanStepV2(world,c,day);\n  world.caravans = world.caravans.filter(c => !c._done);',
   '  if (global.__t2179W) global.__t2179W(world, day);\n  if (!world.caravans || !world.caravans.length) return;\n  for (const c of world.caravans) _caravanStepV2(world,c,day);\n  if (global.__t2179Drop) global.__t2179Drop(world.caravans);\n  world.caravans = world.caravans.filter(c => !c._done);'],
  ['  if (out.length) world.caravans = world.caravans.filter((c) => !c._done);', '  if (out.length) { if (global.__t2179Drop) global.__t2179Drop(world.caravans, 1); world.caravans = world.caravans.filter((c) => !c._done); }'],
];
Module.prototype._compile = function (content, filename) {
  if (/sim[\/\\]economy-sim-v2\.js$/.test(filename)) for (const [a, b] of P) { const n = content.split(a).length - 1; hits[a.trim().slice(0, 40)] = n; if (n === 1) content = content.replace(a, b); }
  return _c.call(this, content, filename);
};
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ hits, days: DAYS })); } catch (e) {} }
process.on('exit', () => { if (lastDay >= 0) close(lastDay); dump(); });
