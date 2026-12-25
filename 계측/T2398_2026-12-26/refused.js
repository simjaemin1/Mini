#!/usr/bin/env node
// T2398 — 옛 상자가 안 받던 품목(무게표 가운데)을 묶음으로 · 손에 드는 길 · 고친 뒤 답(계측 전용 · 제품 0줄)
//   node refused.js > 안받던품목.tsv     표준오류에 묶음 요약
'use strict';
const path = require('path'), M = require('module'), R = path.join(__dirname, '..', '..'), q = (f) => require(path.join(R, 'server', f));
require(path.join(R, 'scripts/lib-port')).noCentral();
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39311', DB_PATH: require(path.join(R, 'scripts/lib-tmp')).file('t2398_list', '.db'), ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const L = console.log; console.log = console.warn = () => {};
let old = null; const c0 = M.prototype._compile;   // 새 줄이 돌기 앞에 옛 목록을 떠 둔다
let NAME = {}; global.__t2398 = (s, l) => { old = new Set(s); NAME = l; };
M.prototype._compile = function (s, f) { if (f.endsWith('server/zone.js')) s = s.replace('for (const k of new Set([...Weights.allIds()', 'global.__t2398(CHEST_ALLOWED_ITEMS, ITEM_LABEL_SERVER);\n$&'); return c0.call(this, s, f); };
const H = require(path.join(R, 'server/zone.js')).__testBind();
const W = q('weights.js'), Lots = q('lots.js'), S = q('specialty.js').RESOURCES, An = q('animals.js'), Fi = q('fishing.js'), Ti = q('tidal.js'), Tr = q('trees.js'), Ore = q('ore-goods.js'), Gr = q('fish-grill.js'), Ch = q('chunk.js'), V = q('villages.js');
const way = {}, add = (k, w) => { if (k) (way[k] = way[k] || new Set()).add(w); };
for (const a of Object.keys(An.ANIMALS)) { const d = An.dropsOf(a) || {}; for (const k of Object.keys(d)) add(k, '사냥 · 도살'); for (const k of Object.keys(An.ANIMALS[a].produces || {})) add(k, '가축 산출'); }
for (const k of Ore.minerals) add(k === 'iron' ? 'iron_ore' : k, '캐서 가림'); add('iron', '노');
for (const k of Fi.FISH_ITEMS) add(k, '낚시'); for (const s of q('freshfish.js').SPECIES) add(s.id, '낚시'); for (const k of Object.keys(Ti.CATCH)) add(Ti.CATCH[k].item || k, '갯벌'); add(Ti.FRESH, '물 뜨기');
for (const k of Tr.fruitItems()) add(k, '나무 열매'); for (const g of Object.values(Ch.GROVE_KINDS || {})) add(g.item, '따기'); for (const k of ['twig', 'pebble', 'acorn', 'mushroom', 'vegetable', 'honey']) add(k, '줍기 · 따기');
for (const k of Object.keys(H.BUILDING_RECIPES || {})) add(k, '제작 창'); for (const k of ['item_wall', 'item_floor', 'item_door', 'item_fence', 'item_stair', 'item_chest', 'item_campfire', 'item_workbench', 'item_farmland', 'item_drying_rack', 'item_salt_kiln']) add(k, '제작 창');
add('charcoal', '숯 굽기'); add('food_cooked', '모닥불'); for (const k of Gr.lotItems()) add(k, '모닥불');
try { for (const k of Object.keys(V.playerVillageDepositMap() || {})) add(k, '거래소 · 부탁'); } catch (e) {}
add('food', '부탁 삯 · 거래소'); add('meteoric_iron', '운석'); add('grain_sheaf', '마을 사람 주검');
const inst = (k) => (k in H.TOOL_MAX_DURABILITY) || (k in H.EQUIPMENT_RECIPES), G = {};
const grp = (k) => inst(k) ? '개체 도구 · 장비' : /^item_/.test(k) ? '가구 · 건축 부재' : /^ore_/.test(k) ? '광석 이름 붙은 칸(ore_*)' : Gr.lotItems().includes(k) ? '구운 물고기' : (Fi.FISH_ITEMS.has ? Fi.FISH_ITEMS.has(k) : Fi.FISH_ITEMS.includes(k)) || q('freshfish.js').SPECIES.some((s) => s.id === k) || (S[k] || {}).category === 'marine' ? '물고기 · 해산물'
  : !S[k] ? '곡식 · 코어 · 줍는 것' : { mineral: '광물 · 금속', agri: '작물 카탈로그 밖 작물 · 과일', forest: '임산물', livestock: '축산물', spice: '향신료', goods: '가공품', jewel: '보석 · 위세품', gem: '보석 · 위세품' }[S[k].category] || S[k].category;
L(['품목', '이름', '묶음', '손에 드는 길', '로트', 'kg', '고친 뒤'].join('\t'));
const all = new Set([...W.allIds(), ...Gr.lotItems()]);
for (const k of all) { if (old.has(k)) continue; const g = grp(k), now = H.CHEST_ALLOWED_ITEMS.has(k), r = G[g] = G[g] || { n: 0, way: 0, lot: 0, now: 0 };
  r.n++; if (way[k]) r.way++; if (Lots.isLot(k)) r.lot++; if (now) r.now++;
  L([k, NAME[k] || '', g, way[k] ? [...way[k]].join(' · ') : '못 찾음', Lots.isLot(k) ? '상함' : '-', W.kgOf(k), now ? '받음' : '안 받음'].join('\t')); }
console.error(['옛 목록', old.size, '새 목록', H.CHEST_ALLOWED_ITEMS.size, '무게표', W.allIds().length].join(' ')); console.table && process.stderr.write(Object.entries(G).map(([g, r]) => [g, r.n, r.way, r.lot, r.now].join(' | ')).join('\n') + '\n');
process.exit(0);
