'use strict';
// T1649 할 일 6 — 코너 넷(켬 · 작은 세계 · 읽기만). node 계측/T1649_2026-12-06/corners.js  (T1649_PRICE_FLOW=1 이 안에서 선다)
process.env.T1649_PRICE_FLOW = '1';
const path = require('path'), Module = require('module'); const _c = Module.prototype._compile;
Module.prototype._compile = function (c, f) { if (f.endsWith(path.join('sim', 'economy-sim-v2.js'))) c += '\nmodule.exports.__x = { target: _targetV2, ctx: _targetCtxV2, price: _priceFromV2, sell: _impactSellV2 };'; return _c.call(this, c, f); };
const E = require('../../sim/economy-sim.js'), V2 = require('../../sim/economy-sim-v2.js'), X = V2.__x;
const mk = (pop, st, y) => { const v = E.createVillage({ name: '코너', initialPop: pop, fertility: 1, water: 1, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 }); v.storage = Object.assign({}, v.storage, { food: 0, fish: 0, meat: 0, fruit: 0, vegetable: 0, mushroom: 0, wheat: 0, rice: 0, barley: 0 }, st); v._t1649Y = Object.assign({}, y); return v; };
const px = (v, r) => X.price(X.target(v, r, X.ctx(v)));
const f = (x) => +(+x).toPrecision(4);
const N = 30, need = N;   // 하루 쓸 열량 ≈ 인구(생존 몫 1)
// ① 물고기만 먹는 어촌(곡식 0)
{ const v = mk(N, { fish: 60 }, { fish: N }); console.log('① 물고기만 먹는 어촌 — 물고기 %s · 식량(곡식 · 없음) %s · 고기(없음) %s · 비 식량 ÷ 물고기 %s', f(px(v, 'fish')), f(px(v, 'food')), f(px(v, 'meat')), f(px(v, 'food') / px(v, 'fish'))); }
// ② 한 번에 큰 짐이 닿은 날 — 물고기 하루치의 열 배가 곳간에
{ const st = { food: 200, fish: 0 }, y = { food: N * 0.6, fish: N * 0.4 }; const a = mk(N, st, y), b = mk(N, Object.assign({}, st, { fish: 10 * need }), y);
  console.log('② 큰 짐(물고기 %d) 닿은 날 — 물고기 %s → %s(%s 배) · 식량 %s → %s · 그 짐을 판 값 ÷ (낱개 × 전 값) %s', 10 * need, f(px(a, 'fish')), f(px(b, 'fish')), f(px(b, 'fish') / px(a, 'fish')), f(px(a, 'food')), f(px(b, 'food')), f(X.sell(a, 'fish', 10 * need) / (10 * need * px(a, 'fish')))); }
// ③ 겨울 — 흐름 0 인 철 · 말린 것 · 곳간만
{ const a = mk(N, { food: 600, fish: 60 }, {}), b = mk(N, { food: 600, fish: 60 }, { food: N, fish: 5 });
  console.log('③ 겨울(흐름 0 · 곳간만) — 식량 %s(흐름 있을 때 %s) · 물고기 %s(%s) · 끝이 있다 %s', f(px(a, 'food')), f(px(b, 'food')), f(px(a, 'fish')), f(px(b, 'fish')), isFinite(px(a, 'fish'))); }
// ④ 플레이어가 물고기를 사재기해 곳간 0 · 흐름도 0 — 값은 어디까지
{ const y = { food: N * 0.7, fish: N * 0.3 }; const a = mk(N, { food: 300, fish: 30 }, y), b = mk(N, { food: 300, fish: 0 }, Object.assign({}, y, { fish: 0 }));
  const ub = px(b, 'food') * (1 + 6);   // 끝 = 식량 값 × (w + s_grain) ÷ w ≤ × 7
  console.log('④ 사재기(물고기 곳간 0 · 흐름 0) — 물고기 %s → %s · 식량 %s → %s · 끝(식량 × 7) %s · 상한(식량 maxAdj) %s', f(px(a, 'fish')), f(px(b, 'fish')), f(px(a, 'food')), f(px(b, 'food')), f(ub), f(X.target(b, 'fish', X.ctx(b)).base * X.target(b, 'fish', X.ctx(b)).maxAdj)); }
