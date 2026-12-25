#!/usr/bin/env node
// T2397 — 상자 자리 · 지킴 표를 진짜 존 함수로 한 번씩(제품 0줄 · 계측 전용)
//   node guard.js main          움집 → 상자 놓을 자리 · 넣는 물건 · 남이 가져가기 · 11분 쓸기 · 상하는 빠르기
//   node guard.js save <db> / load <db>   껐다 켜기
//   node guard.js granary       마을 곳간(마을 둘만 띄움)
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ARM = process.argv[2] || 'main', DBF = process.argv[3];
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
process.env.ZONE_ID = 'hanbando';
process.env.PORT = String(39300 + ({ main: 0, save: 1, load: 2, granary: 3 }[ARM] | 0));
process.env.DB_PATH = DBF || require(path.join(ROOT, 'scripts/lib-tmp')).file('t2397_' + ARM, '.db');
if (ARM === 'granary') process.env.VILLAGE_MAX = '2'; else process.env.ENABLE_VILLAGES = '0';
process.env.ENABLE_WILDLIFE = process.env.ENABLE_BANDITS = process.env.ENABLE_ROADS = '0';
const L0 = console.log; console.log = console.warn = console.error = () => {};
const H = require(path.join(ROOT, 'server/zone.js')).__testBind();
const Spoil = require(path.join(ROOT, 'server/spoil.js')), Lots = require(path.join(ROOT, 'server/lots.js'));
const ZDB = require(path.join(ROOT, 'server/zone-local-db.js'));
const out = (k, v) => L0(k + ' | ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const S = 32, C = (t) => t * S + S / 2, MIN = 60000, SPOT = { x: 1285, y: 1325 };
let seq = 0;
function man(name, cx, cy, inv) {
  const id = 'h2397_' + name, got = [];
  const p = { pid: 'p_' + id, playerId: id, id, name, persistent: false, x: C(cx), y: C(cy), vx: 0, vy: 0, floor: 0, isNpc: false, isDown: false, hp: 100, maxHp: 100, hunger: 60, thirst: 60,
    inventory: Object.assign({}, inv || {}), toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vp: 0, lastAttackAt: 0, tribeId: null,
    body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } },
    ws: { readyState: 1, send: (s) => { try { got.push(JSON.parse(s)); } catch (e) {} } }, got };
  H.players.set(p.pid, p); return p;
}
const said = (p, f) => { const n = p.got.length; const r = f(); const t = p.got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' / '); return { r, t }; };
const tool = (p, type, d) => p.toolItems.push({ id: 't' + (++seq), type, d: d || 100, max: 100 });
const at = (p, cx, cy) => { p.x = C(cx); p.y = C(cy); };
function hut(p, cx, cy) {   // 첫 집터(C) → 간이 움집 네 단계 — 정본 문만 부른다(재료는 손에 쥐여 줌)
  at(p, cx, cy); tool(p, 'pickaxe'); p.inventory.wood = 99; p.inventory.stone = 99;
  const a = said(p, () => H.tryClaim(p, 'personal'));
  const b = said(p, () => H.tryHutStart(p, p.x, p.y, 'small'));
  Object.assign(p.inventory, { pillar: 20, rafter: 20, thatch: 20, fiber: 50 });
  const site = [...H.buildings.values()].find((x) => x.type === 'hut_site' && x.data.owner === p.playerId);
  let last = null; for (let i = 0; i < 3 && site; i++) last = said(p, () => H.tryHutAdvance(p, site.id));
  const h = [...H.buildings.values()].find((x) => x.type === 'hut' && x.ownerId === p.playerId);
  return { claim: a.t, start: b.t, done: last && last.t, hut: h, cells: [...H.claims.values()].filter((c) => c.ownerPid === p.playerId).length };
}
const place = (p, dx, dy, from) => { p.inventory.item_chest = 1; const n0 = H.buildings.size; const r = said(p, () => H._tryBuildAt(p, 'chest', 0, null, null, { skipCost: true, atX: C(SPOT.x + dx), atY: C(SPOT.y + dy) })); 
  const b = r.r === true ? [...H.buildings.values()].reverse().find((x) => x.type === 'chest' && x.ownerId === p.playerId) : null; return { ok: r.r === true, t: r.t, b, n: H.buildings.size - n0 }; };
const rm = (b) => { H.buildings.delete(b.id); H.chunkManager.removeBuilding(b); ZDB.deleteBuilding(b.dbId); };
const _now = Date.now;
const sweepAt = (t) => { Date.now = () => t; try { H._groundSweep(); } finally { Date.now = _now; } };
const drop = (p, it, n) => { const b4 = new Set(H.groundItems.keys()); p.inventory[it] = (p.inventory[it] || 0) + n; Lots.note(p, it, n, H.zoneGameDay()); H.tryDropItem(p, it, n); return [...H.groundItems.keys()].filter((k) => !b4.has(k)); };
const cnt = (ids) => ids.reduce((a, k) => a + (H.groundItems.has(k) ? H.groundItems.get(k).count : 0), 0);

(async () => {
  if (ARM === 'granary') {
    const SV = H.SimVillages;
    for (let i = 0; i < 300 && !(SV.clientVillages() || []).length; i++) await new Promise((r) => setTimeout(r, 100));
    const v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage;
    const a = man('손님', v.cx, v.cy, { food: 30, wood: 5 }); Lots.note(a, 'food', 30, H.zoneGameDay());
    const f0 = sto.food; const g = said(a, () => H.tryVillageDonate(a, v.id, { food: 20 }));
    out('곳간 넣기', { 마을: v.name, 말: g.t, 곳간: [f0, sto.food], 가방: a.inventory.food });
    const w = await H.tryVillageWithdraw(a, v.id, 'food', 5); await new Promise((r) => setTimeout(r, 300));
    out('곳간 꺼내기(넣은 사람)', { r: w && { ok: w.ok, err: w.err }, 말: a.got.filter((m) => m.type === 'notice').slice(-1).map((m) => m.text)[0], 가방: a.inventory.food });
    // 같은 마을 사람(플레이어) — 주인이 이 존에 있을 때와 나갔을 때
    const M = (id) => ({ vid: id, zone: 'hanbando', since: 0 });
    const o = man('주인', SPOT.x, SPOT.y, { item_chest: 1, wood: 9 }), q = man('이웃', SPOT.x, SPOT.y + 1); o.member = M(v.id); q.member = M(v.id);
    H._tryBuildAt(o, 'chest', 0, null, null, { skipCost: true, atX: C(SPOT.x), atY: C(SPOT.y) }); const ch = [...H.buildings.values()].find((b) => b.type === 'chest' && b.ownerId === o.playerId); H.tryChestPut(o, ch.id, 'wood', 9);
    await H.tryChestTake(q, ch.id, 'wood', 3); const inZone = q.inventory.wood || 0; H.players.delete(o.pid); await H.tryChestTake(q, ch.id, 'wood', 3);
    out('같은 마을 사람이 상자에서 꺼내기', { 주인있을때: inZone, 주인나간뒤: (q.inventory.wood || 0) - inZone, 말: q.got.filter((m) => m.type === 'notice').slice(-1).map((m) => m.text)[0] });
    { drop(o, 'food', 12); const g0 = H.groundItems.size, r = H._t1447Loot(o.playerId, [SPOT.x + ',' + SPOT.y], vil, 1e6, [q]); out('마을 토벌대가 그 땅 바닥 짐 가져가기', { items: r.items, kgCap: r.kgCap, 바닥: [g0, H.groundItems.size] }); }
    const W = require(path.join(ROOT, 'server/weights.js')).allIds(); out('상자가 받는 품목', { 받음: W.filter((k) => H.CHEST_ALLOWED_ITEMS.has(k)).length, 표품목: W.length });
    process.exit(0);
  }
  const A = man('임자', SPOT.x, SPOT.y);
  if (ARM === 'load') {
    H.chunkManager.activate && 0;
    const g = [...H.groundItems.values()].map((x) => ({ item: x.item, n: x.count, cx: Math.floor(x.x / S) - SPOT.x, cy: Math.floor(x.y / S) - SPOT.y }));
    const row = ZDB.db.prepare("SELECT type, x, y, data FROM buildings WHERE type = 'chest'").all();
    out('다시 켠 뒤 바닥', g); out('다시 켠 뒤 상자 행', row); process.exit(0);
  }
  const h = hut(A, SPOT.x, SPOT.y);
  out('움집', { 집터: h.claim, 터파기: h.start, 끝: h.done, 섬: !!h.hut, 칸: h.cells });
  // 1) 상자 놓을 자리
  if (ARM === 'main') {
    out('손님이 가진 상자 = 「놓기」 정본(_tryBuildAt · doPlaceBuilding 이 부르는 그 함수)', '');
    for (let dy = -2; dy <= 3; dy++) { const L = []; for (let dx = -2; dx <= 2; dx++) { at(A, SPOT.x, SPOT.y); const r = place(A, dx, dy); L.push(`(${dx},${dy}) ${r.ok ? '됨' : '안됨:' + r.t}`); if (r.b) rm(r.b); } out('놓기', L.join(' · ')); }
    { const fl = [...H.buildings.values()].filter((b) => b.type === 'floor' && b.ownerId === A.playerId), T = []; for (const f of fl) { const dx = Math.floor(f.x / S) - SPOT.x, dy = Math.floor(f.y / S) - SPOT.y; at(A, SPOT.x, SPOT.y); const d = said(A, () => H.doDismantleBuilding(A, f.id)); const r = place(A, dx, dy); T.push(`(${dx},${dy}) ${H.buildings.has(f.id) ? '바닥 못 뜯음' : '바닥 뜯음'} · 상자 ${r.ok ? '됨(' + H._placeKeyOfBuilding(r.b) + ')' : r.t}`); if (r.b) rm(r.b); f.dbId = null; H.buildings.set(f.id, f); H.chunkManager.insertBuilding(f); } out('움집 바닥을 뜯고 그 자리에 상자', T.join(' / ')); }
    // 열째 칸
    const ten = []; for (const [dx, dy] of [[0, 2], [1, 2], [2, 0], [0, -2], [-2, 0]]) { const w0 = A.inventory.wood, s0 = A.inventory.stone; at(A, SPOT.x + dx, SPOT.y + dy); const c = said(A, () => H.tryClaim(A, 'personal')); const n = [...H.claims.values()].filter((c) => c.ownerPid === A.playerId).length; at(A, SPOT.x, SPOT.y); const r = place(A, dx, dy); ten.push({ 칸: [dx, dy], 땅말: c.t, 땅수: n, 든것: [w0 - A.inventory.wood, s0 - A.inventory.stone], 상자: r.ok ? '됨' : r.t }); if (r.b) rm(r.b); }
    for (const t of ten) out('붙은 칸 땅 넓히고 상자', t);
  } else { at(A, SPOT.x + 2, SPOT.y); A.inventory.wood = 99; A.inventory.stone = 99; H.tryClaim(A, 'personal'); }
  // 상자 하나 = 내 땅 열째 칸(동쪽 — 벽 규칙이 받는 유일한 쪽) · 하나 = 땅 밖
  at(A, SPOT.x, SPOT.y); const inC = place(A, 2, 0).b, offC = place(A, 0, 4).b;
  at(A, SPOT.x + 3, SPOT.y);
  if (ARM === 'save') {
    A.inventory.rice = 40; Lots.note(A, 'rice', 40, H.zoneGameDay());
    H.tryChestPut(A, inC.id, 'rice', 20); at(A, SPOT.x, SPOT.y); drop(A, 'food', 11); at(A, SPOT.x + 2, SPOT.y); drop(A, 'wood', 7); at(A, SPOT.x + 9, SPOT.y); drop(A, 'stone', 5);
    H.t2224().flush(); out('끄기 앞', { 상자: inC.data, 바닥: [...H.groundItems.values()].map((g) => g.item + g.count) }); process.kill(process.pid, 'SIGKILL');
  }
  // 2) 무엇을 넣나
  const put = {}; for (const it of ['food', 'food_cooked', 'rice', 'millet', 'barley', 'fish', 'wood', 'stone', 'pebble', 'twig', 'plank', 'ore_chunk', 'copper', 'gold', 'berry', 'salmon', 'meat_raw', 'meat_bear', 'meat_game', 'clay', 'herb', 'hide', 'fiber', 'anchovy', 'crucian', 'carp', 'grilled_carp', 'acorn', 'axe', 'copper_ore']) { A.inventory[it] = 3; if (Lots.isLot(it)) Lots.note(A, it, 3, H.zoneGameDay()); const r = said(A, () => H.tryChestPut(A, inC.id, it, 2)); put[it] = (inC.data[it] || 0) === 2 ? '들어감' : r.t; }
  out('상자에 넣기(한 번에 2)', put);
  // 3) 남
  const B = man('남', SPOT.x + 3, SPOT.y);
  const n0 = B.got.length; await H.tryChestTake(B, inC.id, 'wood', 1); out('남이 내 땅 상자 꺼내기', { 가방: B.inventory.wood || 0, 말: B.got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join('/') });
  { const r = said(B, () => H.tryChestPut(B, inC.id, 'wood', 1)); out('남이 내 땅 상자에 넣기', r.t); }
  { const r = said(B, () => H.doDismantleBuilding(B, inC.id)); out('남이 내 땅 상자 허물기', { 말: r.t, 상자: H.buildings.has(inC.id), 가방: B.inventory }); }
  A.x = offC.x; A.y = offC.y + 32; A.inventory.wood = 9; A.inventory.rice = 9; H.tryChestPut(A, offC.id, 'wood', 5); H.tryChestPut(A, offC.id, 'rice', 4);
  B.x = offC.x; B.y = offC.y + 32;
  { const r = said(B, () => H.doDismantleBuilding(B, offC.id)); out('남이 땅 밖 상자 허물기(안에 나무 5 · 쌀 4)', { 말: r.t, 상자남음: H.buildings.has(offC.id), 가방: B.inventory }); }
  // 때리기 — 내 땅 상자
  { B.x = inC.x + 30; B.y = inC.y; tool(B, 'axe', 100); B.equipped = B.toolItems[0].id; let k = 0; for (; k < 60 && !inC.data.damaged; k++) { B.lastAttackAt = 0; await H.tryAttack(B); } const w0 = inC.data.wood, w1 = B.inventory.wood || 0; const g0 = H.groundItems.size; const m = B.got.length; await H.tryChestTake(B, inC.id, 'wood', 1);
    out('남이 내 땅 상자 때리기', { 번: k, 부서짐: !!inC.data.damaged, 짐그대로: inC.data.wood === w0, 맞은뒤: B.got.filter((x) => x.type === 'notice').slice(-3).map((x) => x.text), 바닥새짐: H.groundItems.size - g0, 부서진뒤꺼내기: (B.inventory.wood || 0) - w1, 말: B.got.slice(m).filter((x) => x.type === 'notice').map((x) => x.text).join('/') }); }
  // 바닥 — 움집 안 가운데 · 열째 칸 · 땅 밖
  at(A, SPOT.x, SPOT.y); const g1 = drop(A, 'food', 10); at(A, SPOT.x + 2, SPOT.y); const g2 = drop(A, 'food', 10); at(A, SPOT.x + 9, SPOT.y); const g3 = drop(A, 'food', 10);
  const T0 = _now(); sweepAt(T0 + 5000); sweepAt(T0 + 11 * MIN); out('11분 쓸기 뒤 남은 곡식', { 움집안: cnt(g1), 열째칸: cnt(g2), 땅밖: cnt(g3), 상자: inC.data.rice });
  { const gi = H.groundItems.get(g1[0]); B.inventory.food = 0; const t = []; for (const [n, dx, dy] of [['북벽 밖 2칸', 0, -2], ['서벽 밖 2칸', -2, 0]]) { at(B, SPOT.x + dx, SPOT.y + dy); if (!H.groundItems.has(gi.id)) break; const wall = H.isBlockedByWall ? H.isBlockedByWall(B.x, B.y, C(SPOT.x), C(SPOT.y), 0) : null; H.tryPickupItem(B, gi.id); t.push({ 선자리: n, 벽: wall, 주움: B.inventory.food }); } out('남이 벽 밖에서 움집 안 바닥 줍기', t); }
  { const gi = H.groundItems.get(g2[0]); B.inventory.food = 0; at(B, SPOT.x + 3, SPOT.y); H.tryPickupItem(B, gi.id); out('남이 내 열째 칸 바닥 줍기', B.inventory.food); }
  // 마을 토벌(원한) 뒤 — 정본 부수기 · 가져가기
  { inC.data.rice = 6; const cells = [...H.claims.values()].filter((c) => c.ownerPid === A.playerId).map((c) => (c.x / S) + ',' + (c.y / S)); const g0 = H.groundItems.size; const r = H._t1447Raze(A.playerId, new Set(cells), '시험마을', []); out('마을 토벌대가 내 땅을 치면', { r, 상자: H.buildings.has(inC.id), 바닥새짐: [...H.groundItems.values()].slice(g0).map((g) => g.item + g.count) }); }
  // 4) 상하는 빠르기 — 정본 자리 표로 30 · 60 · 100날(여름 100날에 놓음)
  const tab = {}; for (const key of ['ground', 'indoor', 'chest', 'chest_in', 'granary']) { const f = Spoil.placeFields(key); tab[key] = {}; for (const it of ['rice', 'food', 'fish', 'berry']) tab[key][it] = [5, 30, 100].map((n) => { const e = Spoil.exposureOf({ d: 100, n: 1, e: 0, t: 100, m: f.m, w: f.w }, 100 + n, 0); return +(Spoil.freshnessOf ? Spoil.freshnessOf(it, e) : 0).toFixed(2); }); }
  for (const k of Object.keys(tab)) out('신선도(여름 100날에 놓아 5 · 30 · 100날 뒤) ' + k, tab[k]);
  process.exit(0);
})().catch((e) => { L0('오류 ' + e.stack); process.exit(1); });
