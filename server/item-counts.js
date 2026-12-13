'use strict';
// ★★[T2185 · PM 결정 12-13] **화면에 적힌 수 = 가방에서 내고 받는 낱개 수.** 새 수 0 — 받는 쪽 단위 → 낱개는 게시판 삯 정산
//   (`events.deliverToVillage` ③)과 같은 `Kcal.itemsOf`(열량 있는 물건) · 열량 없는 물건은 1 : 1(내림). 값 · 삯 · 곳간 셈 무접촉.
//   ⚠낼 쪽(부탁 `remain`)은 이미 낱개다 — 장부 `claim` 이 가방 낱개 수로 센다(곳간에 들어가는 것만 `unitsOf` 단위).
const EPS = 1e-6;
function got(units, item, K) {
  const u = Number(units) || 0;
  if (!(u > 0) || !item) return 0;
  try { if (K && K.kcalOf(item) > 0) return Math.floor(K.itemsOf(item, u).items + EPS); } catch (e) {}
  return Math.floor(u + EPS);
}
module.exports = { got };
