#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2359-dish-stale.js — 상한 재료로 지은 요리는 화면이 그렇게 말한다 [T2359 · 판정 135 "화면 말과 규칙이 같아져"] ===
//
// ★왜: 상한 재료의 독은 불에 안 죽는다(T705 · `doCook` 의 `dish.tox`). 그런데 요리 줄은 갓 지은 것이라 "신선도 100" 이었다 — 신선해 보이는 요리를 먹고 앓았다.
// ★재는 것 — 존을 띄워 제품 `doCook` · `doCraftCollect` 로 실제로 짓고, 그 존이 보낸 쪽지(`dishes` · 가방 `lots` · `facility`)를 제품 화면 함수에 그대로 먹인다.
//   ① 요리 줄: 상한 재료 → "상한 재료로 지음"(신선도 없음) · 신선 · 시든 재료(독 0) → 종전 "신선도 N" 그대로
//   ② 요리 창 셋([R] 요리 창 · 모닥불 창 · 제작 창이 부르는 `cookSpoiledHtml`): 상한 묶음이 실제로 들어갈 때만 경고 줄
//   ③ 짓기 앞 경고 ⇔ 지은 요리의 독(`dish.tox` > 0) — 섞인 묶음(상한 것이 앞 · 모자라면 뒤)에서도 서버와 같다
//   ④ 「지금 할 일」은 상한 물고기를 구우라고 권하지 않는다 · 성한 물고기는 종전대로 권한다
//   ⑤ 끔(`T705_FOOD_SICK=0` — 독이 안 남는 규칙)이면 표지도 경고도 없다
// 실행: node scripts/test-t2359-dish-stale.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

// ══ 하위 실행 — 존에서 짓고 보낸 쪽지를 적는다 ═════════════════════════════════════════════════
if (process.env.T2359_SUB) {
  const dir = require('./lib-tmp').dir('t2359zone');
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(42700)), DB_PATH: path.join(dir, 'w.db'),
    ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CRAFT_COOK_MS: '200' });
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const ZF = path.join(ROOT, 'server', 'zone.js');
  if (process.env.T2359_SUB !== '1') {   // 미끼 — 바꾼 글자를 그 자리 모듈로
    const ext = require('module')._extensions['.js'];
    require('module')._extensions['.js'] = function (m, f) { return f === ZF ? m._compile(fs.readFileSync(process.env.T2359_SUB, 'utf8'), f) : ext(m, f); };
  }
  const H = require(ZF).__testBind();
  H.__e2eFreezeZoneDay(true);
  const today = H.zoneGameDay(), out = {};
  let off = 1;
  const cook = async (tag, recipe, piles) => {
    const got = {};
    const p = { pid: 'p_' + tag, playerId: 'anon_t2359_' + tag, name: tag, persistent: false, x: 5000 + off * 900, y: 5000, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
      lastDamagedAt: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0,
      ws: { readyState: 1, send: (s) => { try { const o = JSON.parse(s); got[o.type] = o; } catch (e) {} } } };
    const item = Object.keys(H.COOK_RECIPES[recipe].cost)[0];
    for (const [n, f] of piles) {
      p.inventory[item] = (p.inventory[item] || 0) + n;
      H.Lots.moveIn(p, item, [{ d: today - (30 - off++), n, e: H.Spoil.shelfOf(item) * (1 - f), t: today }], today, 0, 'carry');
    }
    const lots = JSON.parse(JSON.stringify(H.Lots.viewAll(p, p.inventory, today)));
    const b = { id: 'b_' + tag, dbId: null, type: 'campfire', ownerId: p.playerId, ownerName: p.name, x: p.x + 10, y: p.y, data: {} };
    H.buildings.set(b.id, b);
    H.doCook(p, recipe);
    await new Promise((r) => setTimeout(r, 500));
    H.doCraftCollect(p, b.id);
    out[tag] = { recipe, cost: H.COOK_RECIPES[recipe].cost, lots, inv: { [item]: piles.reduce((a, x) => a + x[0], 0) }, tox: p.dishes.map((d) => d.tox || 0), dishes: (got.dishes || {}).dishes || null, notice: (got.notice || {}).text };
  };
  (async () => {
    await cook('fresh', 'meat_cooked', [[1, 1]]);
    await cook('wilt', 'meat_cooked', [[1, 0.3]]);
    await cook('spoiled', 'meat_cooked', [[1, 0]]);
    await cook('front', 'meat_cooked', [[1, 0], [1, 1]]);       // 상한 것이 앞(오래됨) — 그것이 들어간다
    await cook('behind', 'meat_cooked', [[1, 1], [1, 0]]);      // 성한 것이 앞 — 상한 것은 안 들어간다
    await cook('spill', 'berry_jam', [[1, 0.8], [5, 0]]);       // 앞 묶음으로 모자라 뒤의 상한 것까지
    fs.writeFileSync(process.env.T2359_OUT, JSON.stringify(out));
    process.exit(0);
  })().catch((e) => { fs.writeFileSync(process.env.T2359_OUT, JSON.stringify({ err: String(e && e.stack) })); process.exit(1); });
  return;
}

let pass = 0, fail = 0;
const ok = (c, t, x) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${t}${x ? '  ' + x : ''}`); };
const TMP = require('./lib-tmp').dir('t2359');
let seq = 0;
function zone(env, src) {
  const o = path.join(TMP, `o${++seq}.json`);
  let f = '1';
  if (src) { f = path.join(TMP, `zone-bait${seq}.js`); fs.writeFileSync(f, src); }
  const e = Object.assign({}, process.env, { T2359_SUB: f, T2359_OUT: o }, env || {});
  if (!env) delete e.T705_FOOD_SICK;
  try { execFileSync(process.execPath, [__filename], { env: e, stdio: 'ignore', timeout: 120000 }); } catch (err) { /* 아래 파일로 가른다 */ }
  return fs.existsSync(o) ? JSON.parse(fs.readFileSync(o, 'utf8')) : { err: '나온 것 없음' };
}

// ── 제품 화면 함수(원문) ────────────────────────────────────────────────────────────────────
const PANEL = rd('public/client/50-i-panel.js'), SIDE = rd('public/client/51-s-side.js'), LOB = rd('public/client/70-lobby.js');
const fn = (src, name) => { const i = src.indexOf(`  function ${name}(`); return i < 0 ? '' : src.slice(i, src.indexOf('\n  }\n', i) + 5); };
function ui(panel, tox) {
  const mkEl = () => ({ innerHTML: '', className: '', kids: [], appendChild(c) { this.kids.push(c); }, querySelectorAll: () => [] });
  const list = mkEl();
  const C = { console, Math, Object, JSON, Number, uiCfg: tox ? { cookTox: 1 } : {}, myLots: {}, inventory: {}, dishes: [], cookRecipes: {}, myFacility: null, facilityPick: {},
    itemIconHtml: () => '', itemKo: (k) => k, PRESERVE_STAGE_COLOR: {}, PRESERVE_STAGE_KO: {}, sendPrimary() {}, wireDishHandlers() {},
    document: { getElementById: (id) => (id === 'cookList' ? list : null), createElement: mkEl } };
  vm.createContext(C);
  vm.runInContext(['cookSpoiled', 'cookSpoiledHtml', 'dishesListHtml', 'renderCookPanel', 'renderFacilityPanel'].map((n) => fn(panel, n)).join('\n'), C);
  return {
    dish: (d) => { C.dishes = d || []; return vm.runInContext('dishesListHtml()', C); },
    windows: (z) => {   // 짓기 앞 — 그 순간 가방으로 두 창을 그린다
      C.myLots = z.lots; C.inventory = z.inv; C.dishes = []; C.cookRecipes = { [z.recipe]: { label: 'X', cost: z.cost } };
      list.innerHTML = ''; list.kids = [];
      vm.runInContext('renderCookPanel()', C);
      C.myFacility = { near: { ko: '모닥불', mine: true, craftMs: 1000, bid: 'b' }, queue: [], recipes: [{ id: z.recipe, label: 'X', kind: 'cook', cost: z.cost, can: true, missing: [] }] };
      C.__el = mkEl(); vm.runInContext('renderFacilityPanel(__el)', C);
      return [list.kids.map((k) => k.innerHTML).join(''), C.__el.innerHTML];
    },
  };
}
const WARN = /상한 재료가 들어갑니다/, TAG = /상한 재료로 지음/;
const TAGS = ['fresh', 'wilt', 'spoiled', 'front', 'behind', 'spill'];
function judge(z, panel, tox) {
  const U = ui(panel, tox), r = { rows: {} };
  for (const t of TAGS) {
    const x = z[t]; if (!x || !x.dishes || x.dishes.length !== 1) { r.bad = `${t}: ${z.err || (x && x.notice)}`; return r; }
    const h = U.dish(x.dishes), w = U.windows(x);
    r.rows[t] = { tox: x.tox[0] > 0, tag: TAG.test(h), fresh: /신선도 \d+/.test(h), eatFresh: /신선할 때/.test(h), warn: w.map((s) => WARN.test(s)) };
  }
  const all = (f) => TAGS.every((t) => f(r.rows[t]));
  r.dish = all((q) => q.tag === q.tox && q.fresh === !q.tox && q.eatFresh === !q.tox);
  r.warn = all((q) => q.warn.every((v) => v === q.tox));
  r.quiet = all((q) => !q.tag && q.fresh && !q.warn.some(Boolean));
  return r;
}
const yn = (r) => r.bad || TAGS.map((t) => `${t}:독${+r.rows[t].tox}표${+r.rows[t].tag}경고${r.rows[t].warn.map(Number).join('')}`).join(' ');

// ── 「지금 할 일」 ─────────────────────────────────────────────────────────────────────────────
function lobby(lob, stage) {
  const el = () => ({ style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], setAttribute() {} });
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: el, body: el(), addEventListener() {} }, innerWidth: 1440, innerHeight: 900,
    uiCfg: { cookTox: 1 }, window: { addEventListener() {} }, conns: new Map(), primaryZoneId: 'hanbando', localStorage: { getItem: () => null, setItem() {} }, setInterval() {}, setTimeout() {}, myLots: {} };
  vm.createContext(C);
  vm.runInContext(fn(PANEL, 'cookSpoiled') + '\n' + lob, C);
  const CR = { grilled: { cost: { fish_x: 1 }, label: '구운 X', item: true, forItem: 'fish_x' } };
  C.__I = { homeOwn: true, cookJob: null, cookHere: true, foodFx: { grilled: { hunger: 9 }, food: { hunger: 40 } }, bag: { fish_x: 1 }, itemKo: (k) => k, cookRecipes: CR, me: { x: 0, y: 0 }, myFire: { x: 10, y: 0, lit: true },
    lots: { fish_x: [{ day: 1, n: 1, stage, fresh: stage === 'spoiled' ? 0 : 0.9 }] } };
  const go = (f) => { const p = vm.runInContext(f, C); return !!(p && /굽기/.test(p.item || '')); };
  return { self: go('onbSelfFoodPlan(__I, (k) => k)'), ladder: go('onbFishLadder(__I, (k) => k, () => ({ txt: "", where: null }))') };
}
const lobOk = (lob) => { const s = lobby(lob, 'spoiled'), f = lobby(lob, 'fresh'); return { ok: !s.self && !s.ladder && f.self && f.ladder, s, f }; };

const Z = zone(), J = judge(Z, PANEL, true);
ok(!J.bad && J.rows.spoiled.tox && !J.rows.wilt.tox && !J.rows.fresh.tox, '존에서 실제로 지음 — 상한 재료만 독이 남고 시든 · 신선 재료는 독 0(규칙 무변)', J.bad || JSON.stringify(TAGS.map((t) => Z[t].tox[0])));
ok(J.dish, '① 독을 품은 요리만 "상한 재료로 지음"(신선도 말 없음) · 독 0 요리는 "신선도 N" 그대로', yn(J));
ok(J.warn, '②③ [R] 요리 창 · 모닥불 창의 경고 줄 ⇔ 지은 요리의 독 — 여섯 짐 모두');
ok(/r\.msgType === 'cook' \? cookSpoiledHtml\(r\.cost\)/.test(SIDE), '② 제작 창 음식 갈래도 같은 줄을 부른다(글자)');
const L = lobOk(LOB);
ok(L.ok, '④ 「지금 할 일」 두 길(제 먹을 것 · 낚시 사다리) — 상한 물고기 굽기는 안 권함 · 성한 것은 권함', JSON.stringify({ 상함: L.s, 신선: L.f }));
const O = judge(zone({ T705_FOOD_SICK: '0' }), PANEL, false);
ok(O.quiet, '⑤ 독이 안 남는 규칙(T705 끔)이면 표지 · 경고 없음', O.bad);
const ZS = rd('server/zone.js');
ok(/\.\.\.\(T705_SICK \? \{ cookTox: 1 \} : null\)/.test(ZS), '⑤ 화면은 규칙이 켜졌는지를 접속 쪽지(`uiCfg.cookTox`)로 안다(글자)');

// ── 미끼 ──────────────────────────────────────────────────────────────────────────────────
const swap = (src, a, b) => ({ n: src.split(a).length - 1, s: src.split(a).join(b) });
const b1 = swap(ZS, '...(T705_SICK && d.tox > 0 ? { stale: 1 } : null)', '');
const r1 = b1.n === 1 ? judge(zone(null, b1.s), PANEL, true) : {};
ok(b1.n === 1 && !r1.bad && !r1.dish && r1.rows.spoiled.fresh, `★미끼 — 옛 꼴: 서버가 표지를 안 실으면(바꾼 자리 ${b1.n}) 상한 재료 요리가 신선도로 보여 ① 빨강`);
const b2 = swap(PANEL, "if (l.stage === 'spoiled' && +l.n > 0) return true;", "if (l.stage !== 'fresh' && +l.n > 0) return true;");
const r2 = b2.n === 1 ? judge(Z, b2.s, true) : {};
ok(b2.n === 1 && !r2.bad && !r2.warn && r2.rows.wilt.warn[0], `★미끼 — 시든 재료에도 경고하면(바꾼 자리 ${b2.n}) 독 0 요리에 거짓 경고라 ② 빨강`);
const b3 = swap(PANEL, 'if (left <= 1e-9) break;', '');
const r3 = b3.n === 1 ? judge(Z, b3.s, true) : {};
ok(b3.n === 1 && !r3.bad && !r3.warn && r3.rows.behind.warn[0], `★미끼 — 들어갈 만큼에서 안 멈추면(바꾼 자리 ${b3.n}) 안 들어가는 상한 묶음에 경고해 ③ 빨강`);
const b4 = swap(LOB, ' && !onbCookBad(I, r)', '');
const r4 = b4.n === 2 ? lobOk(b4.s) : {};
ok(b4.n === 2 && !r4.ok && r4.s.self && r4.s.ladder, `★미끼 — 권하지 않기 조건을 걷으면(바꾼 자리 ${b4.n}) 상한 물고기를 구우라 해 ④ 빨강`);

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
