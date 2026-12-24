'use strict';
// T2378 계측(제품 무변) — 부탁이 될 수 있는 재화 ↔ 부탁이 받는 품목 ↔ 잡기 · 굽기가 실제로 내는 품목
//   쓰는 법: node 계측/T2378_2026-12-25/table.js   (T2378_HUNT_PAY=0 = 옛 문)
const path = require('path'), S = (f) => require(path.join(__dirname, '..', '..', 'server', f));
const E = S('events.js'), D = E.buildDeliverable(S('villages.js').playerVillageDepositMap()), K = S('kcal.js');
const taken = {};
for (const res of D.fromEcon) {
  const its = E.requestItems(D, res);
  for (const it of its) (taken[it] = taken[it] || []).push(res);
  console.log(`부탁 ${res} ← ${its.join(', ')}`);
}
const drops = {};
(function walk(o, k, d) {
  if (!o || typeof o !== 'object' || d > 4) return;
  if (o.drops) for (const it of Object.keys(o.drops)) (drops[it] = drops[it] || new Set()).add(o.ko || k);
  for (const c of Object.keys(o)) walk(o[c], c, d + 1);
})(S('animals.js'), '', 0);
const kc = (it) => { const v = K.kcalOf ? K.kcalOf(it) : null; return v ? ` ${Math.round(v)} kcal` : ''; };
console.log('\n짐승이 내는 것 → 받는 부탁');
for (const [it, who] of Object.entries(drops)) console.log(`${it}${kc(it)} (${who.size}종) → ${(taken[it] || ['없음']).join(', ')}`);
for (const it of ['meat_raw', 'hide', 'meat_bear']) console.log(`${it}${kc(it)} : 짐승 표에 ${drops[it] ? '있음' : '없음'} → ${(taken[it] || ['없음']).join(', ')}`);
console.log(`구운 물고기 ${Object.keys(S('fish-grill.js').items()).length}종 가운데 부탁이 받는 것 ${Object.keys(S('fish-grill.js').items()).filter((i) => taken[i]).length}`);
