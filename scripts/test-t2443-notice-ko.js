#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t2443-notice-ko.js — T2443: 서버 알림에 영어 물건 이름이 안 나온다 ==========
// ★왜: 곡괭이가 깨지면 "pickaxe이(가) 깨졌습니다"로 떴다. 거절 글(먹기 · 요리 · 말리기 · 짓기 · 장비 · 사고팔기 · 길들이기 …) 여러 자리가 id 를 그대로 적었다.
//   ① 진짜 존의 진짜 문에 온 품목 · 도구 · 건물 · 짐승 id 를 넣어 나온 글에 영어 낱말 0(두 이름표에 다 없는 NAMELESS 만 예외)
//   ② NAMELESS 는 정확히 그 목록 — 이름표에 이름이 생기거나 새 이름 없는 품목이 서면 빨강
//   ③ 조사는 받침에 맞게(끝 괄호는 떼고) ④ 거래소(central · marketplace) · 곳간 꺼내기 글은 id 를 바로 적지 않는다(글자)
// 실행: node scripts/test-t2443-notice-ko.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
const NAMELESS = ['bronze', 'grain_sheaf', 'grass'];   // 서버 이름표 · 마을 말 · 화면 이름표(= 서버 이름표) 어디에도 이름이 없다(보고 T2443 — 이름은 PM 이 정한다)
const BAITS = {   // 존 글자에서 한 곳만
  id: ["return ITEM_LABEL_SERVER[k] || require('./events').koRes(k);", 'return k;'],
  mob: ['return (ANIMALS[t] && ANIMALS[t].ko) || t;', 'return t;'],
  josa: ["t.replace(/\\s*\\([^)]*\\)$/, '')", "'가'"],
};

if (process.env.T2443_CHILD) {   // 아이 — 진짜 존 하나
  const mode = process.env.T2443_CHILD, TMP = path.join(require('./lib-tmp').dir('t2443'), `w-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46300)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');
  // 존 글자 끝에 문을 내는 줄만 더한다(제품 0줄) — 시설 · 가게는 "곁에 있다"로 세운다
  const TAIL = `
module.exports.__t2443 = { RECIPES, ITEM_RECIPES, BUILDING_RECIPES, BUILDING_COST, BUILDING_MAX_HP, COOK_RECIPES, EQUIPMENT_RECIPES, TOOL_MAX_DURABILITY, FOOD_EFFECTS, MOB_DEFS, Weights, Spoil, Salt, PlayerItems, Specialty, Crops, ITEM_LABEL_SERVER, BUILDING_HEIGHT, players, mobs, buildings,
  doEat, doCook, doPreserve, doBoilSalt, doCraftItem, doCraftBuilding, doPlaceBuilding, doCraftEquipment, doRepairEquipment, doShopBuy, doShopSell, doCraft, doPlant, tryFeed, tryRepairBuilding, doDismantleBuilding, tryAttack, damagePlayer, wearEquipment, consumeEquippedDurability, consumeToolByType, _t1438Name,
  near: (b) => { facilityFor = (p, kind) => ({ b, kind, ko: '화덕' }); _facilityMine = () => true; nearestVillageQ = () => ({ name: '가마을', toolQ: 0.6 }); }, noIdx: () => { qtMobs = null; qtBuildings = null; },
  J: typeof _t2443J === 'function' ? _t2443J : null };
`;
  M.prototype._compile = function (src, f) { if (f === zf) { if (BAITS[mode]) { baitN = src.split(BAITS[mode][0]).length - 1; if (baitN === 1) src = src.replace(BAITS[mode][0], () => BAITS[mode][1]); } src += TAIL; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  require(zf); const X = module.children.map((c) => c.exports.__t2443).find(Boolean), keys = (o) => Object.keys(o || {});
  const said = [];   // [길, 글]
  let pid = 0, road = '';
  const mk = (inv) => { const p = { pid: `t2443${++pid}`, playerId: `anon_t2443_${pid}`, name: '손', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') said.push([road, m.text]); } catch (e) {} } }, x: 5000, y: 5000, floor: 0,
    inventory: Object.assign({}, inv), equipment: [], equipSlots: {}, toolItems: [], dishes: [], hp: 100, maxHp: 100, tribeId: null, hunger: 50, thirst: 50, oreCarry: {}, oreLedger: {}, craftSkill: {}, vp: 0, isDown: false, persistent: false }; X.players.set(p.pid, p); return p; };
  const errs = {}; const go = (r, f) => { road = r; const n = said.length; try { f(); } catch (e) { errs[r] = errs[r] || String(e.message).slice(0, 120); } return said.length - n; };
  const flat = (rs, f) => rs.flatMap(f);
  const ids = [...new Set([].concat(keys(X.RECIPES), flat(Object.values(X.RECIPES), (r) => keys(r.cost)), keys(X.ITEM_RECIPES), flat(Object.values(X.ITEM_RECIPES), (r) => [...keys(r.from), ...keys(r.to)]), keys(X.BUILDING_RECIPES),
    flat(Object.values(X.COOK_RECIPES), (r) => [...keys(r.cost), ...keys(r.produces)]), flat(Object.values(X.Spoil.PRESERVE), (r) => [].concat(r.from, r.out, keys(r.needs))), keys(X.EQUIPMENT_RECIPES), flat(Object.values(X.EQUIPMENT_RECIPES), (r) => [...r.accepts, ...keys(r.extra)]),
    keys(X.TOOL_MAX_DURABILITY), keys(X.FOOD_EFFECTS), X.Weights.allIds(), keys(X.Specialty.RESOURCES), keys(X.Crops.labelMap()), Object.values(X.MOB_DEFS).map((m) => m.tameFood)))].filter((k) => typeof k === 'string' && k && k[0] !== '_');
  X.noIdx(); const full = {}; for (const k of ids) full[k] = 99;
  const fb = () => { const b = { id: 'b-t2443', type: 'campfire', x: 5000, y: 5000, data: {} }; X.near(b); return b; };
  // 이 길마다 온 id — 모르는 것이면 "모르는 …" · 아는 것이면 재료 · 도구 거절
  for (const k of ids) {
    fb(); const p = mk();
    go('먹기', () => X.doEat(p, k, 1)); go('요리 이름', () => X.doCook(p, k)); go('말리기 이름', () => X.doPreserve(p, k, 1)); go('소금 이름', () => X.doBoilSalt(p, k, 1)); go('가공 이름', () => X.doCraftItem(p, k));
    go('짓기 이름', () => X.doCraftBuilding(p, k)); go('놓기 이름', () => X.doPlaceBuilding(p, k, 5000, 5000, 0)); go('장비 이름', () => X.doCraftEquipment(p, k, 'wood')); go('가게 이름', () => X.doShopBuy(p, k, 'wood')); go('만들기 이름', () => X.doCraft(p, k)); go('심기 이름', () => X.doPlant(p, k));
    go('장비 재료', () => X.doCraftEquipment(p, 'tool', k)); go('주조 재료', () => X.doCraftEquipment(p, 'tool', null, { [k]: 1 })); go('가게 재료', () => X.doShopBuy(p, 'tool', k));
  }
  for (const [n, r] of Object.entries(X.COOK_RECIPES)) for (const k of keys(r.cost)) { fb(); const inv = Object.assign({}, full); delete inv[k]; go('요리 재료', () => X.doCook(mk(inv), n)); }
  for (const [n, r] of Object.entries(X.Spoil.PRESERVE)) for (const k of [].concat(r.from)) { fb(); go('말리기 재료', () => X.doPreserve(mk(), n, 1)); go('말리기 부재료', () => X.doPreserve(mk({ [k]: 3 }), n, 1)); go('말리기 걸기', () => X.doPreserve(mk(Object.assign({ [k]: 3 }, Object.fromEntries(keys(r.needs).map((q) => [q, 99])))), n, 3)); }
  for (const n of keys(X.Salt.RECIPES)) { fb(); go('소금 재료', () => X.doBoilSalt(mk(), n, 1)); }
  const tools = keys(X.TOOL_MAX_DURABILITY).map((t) => ({ id: 'h-' + t, type: t, d: 50, max: 50 }));
  for (const [n, r] of Object.entries(X.ITEM_RECIPES)) { go('가공 도구', () => X.doCraftItem(mk(full), n)); for (const k of keys(r.from)) { const inv = Object.assign({}, full); delete inv[k]; const p = mk(inv); p.toolItems = tools.map((t) => Object.assign({}, t)); go('가공 재료', () => X.doCraftItem(p, n)); } }
  for (const [n, r] of Object.entries(X.BUILDING_RECIPES)) for (const k of keys(r).filter((q) => q[0] !== '_' && q !== 'label')) { const inv = Object.assign({}, full); delete inv[k]; const p = mk(inv); p.toolItems = tools.concat([{ id: 'h-hammer', type: 'hammer', d: 50, max: 50 }]).map((t) => Object.assign({}, t)); go('짓기 재료', () => X.doCraftBuilding(p, n)); }
  for (const n of keys(X.BUILDING_RECIPES)) go('지어서 짐에', () => { const p = mk(full); p.toolItems = [{ id: 'h', type: 'hammer', d: 50, max: 50 }]; X.doCraftBuilding(p, n); });
  for (const [n, r] of Object.entries(X.EQUIPMENT_RECIPES)) for (const k of r.accepts) {
    const inst = () => ({ id: 'e1', type: n, q: 0.5, dura: 3, durMax: 10, mat: k, attrs: {}, craftedSkill: 0 });
    go('장비 만들기', () => { fb(); X.doCraftEquipment(mk(full), n, k); }); go('수선 재료', () => { const p = mk(); p.equipment = [inst()]; X.doRepairEquipment(p, 'e1'); });
    go('녹이기', () => { const p = mk(); p.equipment = [inst()]; X.doShopSell(p, 'e1'); }); go('부서짐', () => { const p = mk(); p.equipment = [inst()]; p.equipSlots = { [r.slot || n]: 'e1' }; X.wearEquipment(p, r.slot || n, 999); });
  }
  const cast = X.PlayerItems.castKinds();
  for (const k of cast) { const o = cast.find((q) => q !== k), mix = { [k]: 60, [o]: 40 }; fb(); const n = keys(X.EQUIPMENT_RECIPES).find((q) => X.EQUIPMENT_RECIPES[q].cast);
    go('주조 모자람', () => X.doCraftEquipment(mk(), n, null, { [k]: 1 })); go('주조 걸기', () => X.doCraftEquipment(mk(full), n, null, mix));
    go('주조품 녹이기', () => { const p = mk(); p.equipment = [{ id: 'e1', type: n, q: 0.5, dura: 3, durMax: 10, mat: k, mix, attrs: {}, craftedSkill: 0 }]; X.doShopSell(p, 'e1'); }); }
  for (const t of keys(X.TOOL_MAX_DURABILITY)) { const h = () => { const p = mk(); p.toolItems = [{ id: 'h', type: t, d: 0.5, max: 50 }]; p.equipped = 'h'; return p; }; go('손에 든 것 깨짐', () => X.consumeEquippedDurability(h(), 1)); go('쓰던 도구 깨짐', () => X.consumeToolByType(h(), t, 1)); }
  for (const t of keys(X.MOB_DEFS)) { const def = X.MOB_DEFS[t], put = (own) => { X.mobs.clear(); X.mobs.set('m1', { mid: 'm1', type: t, x: 5010, y: 5000, hp: 1, maxHp: def.maxHp, tameOwner: null, tameProgress: 0 }); };
    put(); go('길들이기', () => X.tryFeed(mk())); go('길들임 · 먹이', () => { const p = mk({ [def.tameFood]: 9 }); for (let i = 0; i < 5; i++) X.tryFeed(p); }); go('다침', () => X.damagePlayer(mk(), 60, `mob:${t}`)); }
  X.mobs.clear();
  for (const s of ['player:재민', 'arrow:p12', 'wild:습격', 'extreme:cold', 'fall', 'food:meat_raw']) go('다침', () => X.damagePlayer(mk(), 60, s));
  const types = [...new Set([...keys(X.BUILDING_HEIGHT), ...keys(X.BUILDING_COST), 'well_site', 'well'])].filter((t) => t !== 'vtile');   // vtile = 마을 바닥 타일(손님이 치거나 고치는 것이 아님)
  for (const t of types) { road = '건물 이름'; said.push([road, String(X._t1438Name(t))]);
    const near = (p, hp, dmg) => { X.buildings.clear(); X.buildings.set('b1', { id: 'b1', dbId: -1, type: t, x: p.x + 4, y: p.y, floor: 0, ownerId: p.playerId, data: { hp, damaged: dmg, side: 'N' } }); };
    go('고치기', () => { const p = mk({ wood: 99, stone: 99 }); near(p, 1, true); X.tryRepairBuilding(p); });
    go('허물기', () => { const p = mk(); near(p, 99, false); X.doDismantleBuilding(p, 'b1'); });
    if (['wall', 'fence', 'door', 'chest'].includes(t)) for (const hp of [70, 1]) go('치기', () => { const p = mk(); p.toolItems = [{ id: 'h', type: 'sword', d: 50, max: 50 }]; p.equipped = 'h'; near(p, hp, false); X.tryAttack(p); }); }
  const eng = (s) => (String(s).replace(/HP|Lv(?=\d)/g, '').match(/[A-Za-z_]{2,}/g) || []);
  const bad = {}, roads = {}; for (const [r, t] of said) { roads[r] = (roads[r] || 0) + 1; for (const w of eng(t)) if (!NAMELESS.includes(w)) { (bad[r] = bad[r] || { n: 0, eg: t }).n++; break; } }
  const noName = [...new Set(said.filter(([r]) => r === '먹기').flatMap(([, t]) => eng(t)))].sort();
  const o = { baitN, ids: ids.length, said: said.length, roads, bad, noName, errs, pick: (said.find(([r, t]) => r === '손에 든 것 깨짐' && /곡괭이|pickaxe/.test(t)) || [])[1],
    paren: ids.map((k) => X.ITEM_LABEL_SERVER[k]).filter((l) => /[가-힣]\s*\([^)]*\)$/.test(l || '')).slice(0, 1).map((l) => [l, X.J && X.J(l, '이', '가')])[0],
    eat: said.filter(([r, t]) => r === '먹기' && /\(는\)|\(가\)/.test(t)).length };
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + JSON.stringify(o) + '\n', () => process.exit(0));
} else {
  let pass = 0, fail = 0; const J = JSON.stringify;
  const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
  const run = (mode) => new Promise((res) => { const c = spawn(process.execPath, [__filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2443_CHILD: mode }) }); let o = '', e = '';
    c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
    c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { roads: {}, bad: { '판이 안 섬': { n: 1, eg: e.slice(-300) } }, noName: [], errs: {} }); }); });
  const ROADS = ['먹기', '요리 이름', '요리 재료', '말리기 이름', '말리기 재료', '말리기 부재료', '말리기 걸기', '소금 이름', '소금 재료', '가공 이름', '가공 도구', '가공 재료', '짓기 이름', '짓기 재료', '지어서 짐에', '허물기', '놓기 이름', '장비 이름', '장비 재료', '장비 만들기', '주조 재료', '주조 모자람', '주조 걸기', '주조품 녹이기', '수선 재료', '녹이기', '부서짐', '가게 이름', '가게 재료', '만들기 이름', '심기 이름', '손에 든 것 깨짐', '쓰던 도구 깨짐', '길들이기', '길들임 · 먹이', '다침', '고치기', '치기', '건물 이름'];
  const batchim = (w) => (w.replace(/\s*\([^)]*\)$/, '').slice(-1).charCodeAt(0) - 0xac00) % 28 > 0;
  const josaOk = (R) => R.pick === '곡괭이가 깨졌습니다.' && R.eat === 0 && !!R.paren && R.paren[1] === R.paren[0] + (batchim(R.paren[0]) ? '이' : '가');
  (async () => {
    const [A, B1, B2, B3] = await Promise.all(['now', 'id', 'mob', 'josa'].map(run));
    if (process.env.T2443_SHOW) console.log(J(A, null, 1));
    const quiet = ROADS.filter((r) => !(A.roads[r] > 0));
    ok(A.ids > 400 && quiet.length === 0 && Object.keys(A.errs).length === 0, `전제 — 길 ${ROADS.length} 이 다 글을 냄 · id ${A.ids} · 글 ${A.said}`, quiet.length || Object.keys(A.errs).length ? J([quiet, A.errs]) : '');
    const n = Object.keys(A.bad).length;
    ok(n === 0, '① 영어 낱말이 나온 길 0', n ? `${n}길 · ${Object.entries(A.bad).slice(0, 40).map(([r, b]) => `${r} ${b.n}("${b.eg}")`).join(' · ')}` : '');
    ok(J(A.noName) === J(NAMELESS), `② 두 이름표에 다 없는 품목은 정확히 ${NAMELESS.length}개`, J(A.noName).slice(0, 200));
    ok(josaOk(A), '③ 조사 — "곡괭이가 깨졌습니다." · 끝 괄호는 떼고', J([A.pick, A.paren]));
    const src = (f) => fs.readFileSync(path.join(ROOT, 'server', f), 'utf8');
    ok(['central.js', 'marketplace.js', 'villages.js'].every((f) => !/\$\{(item|priceItem)\}(이\(가\)| 부족)/.test(src(f))), '④ 거래소 · 곳간 꺼내기 거절 글이 id 를 바로 안 적음');
    ok(B1.baitN === 1 && Object.keys(B1.bad).includes('먹기') && Object.keys(B1.bad).includes('손에 든 것 깨짐'), '미끼 ㉠ 이름표를 안 봄 → ① 빨강 — 바꾼 자리 1곳', `${Object.keys(B1.bad).length}길`);
    ok(B2.baitN === 1 && J(Object.keys(B2.bad).sort()) === J(['길들이기', '길들임 · 먹이', '다침'].sort()), '미끼 ㉡ 짐승 이름을 안 봄 → 짐승 길 셋만 빨강 — 바꾼 자리 1곳', J(Object.keys(B2.bad)));
    ok(B3.baitN === 1 && Object.keys(B3.bad).length === 0 && !josaOk(B3), '미끼 ㉢ 받침을 안 봄 → ③ 만 빨강 — 바꾼 자리 1곳', J(B3.paren));
    console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
  })();
}
