'use strict';
// (@regress 없음 — 러너 밖 · 하네스 공용 · 제품 무변)
// === scripts/lib-aim-rig.js — [E] 한 번을 화면 글자 → 존까지 그대로 도는 판 (T2460 하네스에서 뗌 · T2463) ======================
//
// 서버는 실제 존의 `tryGather`(`__testBind`), 화면은 70-lobby.js 통째 + 99-main 의 [E] 덩이 + 46-h-verbs 의 반복 · 우클릭 반복 + 20-r2 의 문 찾기를 vm 에 올린다.
// 쓰는 곳: test-t2460-aim-e.js · test-t2463-pick-aim.js. `o.cfg(도구표)` 로 손잡이 끔(표에 없는 칸)을 흉내낸다.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
require('./lib-port').noCentral();
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38460)), DB_PATH: require('./lib-tmp').file('t2460', '.db'), ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
const L0 = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => {};
const H = require('../server/zone.js').__testBind();
[console.log, console.warn, console.error] = L0;
const CH = require('../server/chunk'), CELL = 32;

const LOB = rd('public/client/70-lobby.js'), MAIN = rd('public/client/99-main.js'), VERB = rd('public/client/46-h-verbs.js'), VIS = rd('public/client/20-r2-visibility.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음: ' + a.slice(0, 40)); return s.slice(i, j); };
const E_BLOCK = cut(MAIN, "    if (k === 'e') {", '    // 14.53: 1키'), LOOP = cut(VERB, '  function startGatherLoop(', '  // ★★[T126]'), DOOR = cut(VIS, '  function findNearestDoor(', '  function clHasFenceAt(');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

const SHORE = { x: 38928, y: 98896 };   // 동쪽 이웃 칸이 갈대 호수(T2181 · T2208 의 그 자리)
const DRY = (() => { const wet = (x, y) => H.isWaterTileLocal(x, y) || H._wellCellAt(x, y) || H._streamDrinkAt(x, y) || H.isSeaTileLocal(x, y);   // 둘레 다섯 칸이 다 뭍
  for (let k = 8; k < 300; k++) for (const [ux, uy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const x = SHORE.x + ux * k * CELL, y = SHORE.y + uy * k * CELL; let ok = true; for (let a = -5; a <= 5 && ok; a++) for (let b = -5; b <= 5 && ok; b++) ok = !wet(x + a * CELL, y + b * CELL); if (ok) return { x, y }; }
  return null; })();
let rid = 0, pid = 0;

// 한 판 — o: { at, tool, step: [품목, 갈래(1 맨손 · 2 도구)] | null, res: { 이름: [종류, dx, dy] }, door | corpse: [dx, dy], menu: 이름(우클릭 반복), secs, once: 첫 타 뒤 칸이 넘어감 }
function run(o, lob) {
  const at = o.at || DRY, notes = [], sent = [];
  H.resources.clear(); H.Forage.reset();
  const ws = { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } };
  const p = { playerId: `t2460_${++pid}`, pid: `p${pid}`, name: '손', ws, x: at.x, y: at.y, floor: 0, inventory: {}, toolItems: [], equipment: [], equipSlots: {}, equipped: null, hunger: 100, thirst: 100, oreCarry: {}, oreLedger: {}, craftSkill: {}, lots: {}, persistent: false, vp: 0, isDown: false,
    body: { cold: 0, fatigue: 0, injury: 0, morale: 0, herbUntil: 0, stages: { thirst: 0, hunger: 0 } } };
  if (o.tool) { for (const [k, v] of Object.entries(H.RECIPES[o.tool].cost)) p.inventory[k] = v; H.doCraft(p, o.tool); H.doEquip(p, p.toolItems[0].id); p.inventory = {}; }
  const R = {}; for (const [n, [type, dx, dy]] of Object.entries(o.res || {})) { const hp = CH.RESOURCE_HP_TABLE[type], r = { id: `t2460r${++rid}`, type, x: at.x + dx, y: at.y + dy, hp, maxHp: hp, r: 8, isSeed: false }; H.resources.set(r.id, r); R[n] = r; }
  const mk = () => ({ id: '', style: {}, dataset: {}, children: [], textContent: '', innerHTML: '', _c: new Set(), classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild(c) { this.children.push(c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ height: 0, width: 0 }), setAttribute() {} });
  const els = {}, doc = { getElementById: (id) => (id === 'minimap' || id === 'moodles' ? null : els[id] || (els[id] = mk())), createElement: mk, body: mk(), addEventListener() {}, querySelectorAll: () => [], querySelector: () => null };
  const c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, ws: { readyState: 1 }, simVillages: [], buildings: new Map(), corpses: new Map(), claims: new Map(), groundItems: new Map(), others: new Map(), resources: new Map() };
  if (o.door) c.buildings.set('door', { id: 'door', type: 'door', x: at.x + o.door[0], y: at.y + o.door[1] });
  if (o.corpse) c.corpses.set('co', { cid: 'co', x: at.x + o.corpse[0], y: at.y + o.corpse[1] });
  let loop = null;
  const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, URLSearchParams, location: { search: '' }, document: doc, innerWidth: 1440, innerHeight: 900, localStorage: { getItem: () => null, setItem() {} }, setTimeout: () => 0, clearTimeout() {},
    setInterval: (f) => { loop = f; return 1; }, clearInterval: () => { loop = null; }, conns: new Map([['z', c]]), primaryZoneId: 'z', myAbsPredicted: { x: at.x, y: at.y }, CL_BUILDING_SIZE: CELL, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: (x, y) => H.isWaterTileLocal(x, y),
    keys: new Set(['e']), chatActive: false, myIsDown: false, myFloor: 0, showNotice: (t) => notes.push(t), resourceVerbs: {}, itemKo: (k) => ({ tree: '나무', rock: '바위', berry_bush: '덤불', wood: '나무', stone: '돌', fiber: '풀', pebble: '자갈', twig: '잔가지' })[k] || k,
    uiCfg: { nextStep: true, nowWords: { cell: CELL, near: 10 }, nextTool: o.cfg ? o.cfg(H._t1120Cfg()) : H._t1120Cfg() }, toolItems: p.toolItems.map((t) => ({ id: t.id, type: t.type, d: 50 })), equipped: p.equipped, inventory: p.inventory });
  X.window = X;
  const sync = () => { c.resources = new Map([...H.resources].map(([id, r]) => [id, Object.assign({}, r)])); X.inventory = p.inventory; };
  X.sendPrimary = (m) => { sent.push(m.type + (m.resId !== undefined ? ':' + (Object.keys(R).find((n) => R[n].id === m.resId) || '?') : '') + (m.pick !== undefined ? ':pick' : '')); p._forageAt = 0; if (m.type === 'gather') H.tryGather(p, m.resId, m.water, m.pick); };
  vm.runInContext(rd('public/dir-word.js') + '\n' + rd('public/water-e.js'), X); vm.runInContext(VVJ + '\n' + DOOR + '\n' + LOOP, X); vm.runInContext(lob || LOB, X, { filename: '70-lobby.js' });
  X.__step = o.step || null;
  vm.runInContext(`onbNextPlan = (I) => { if (!__step) return null; const K = (k) => ({ k }), p = onbGetStep(I, K, __step[0], __step[1], '', [], { stage: 'quest', place: '', item: __step[0], target: null }); return p ? onbWordsApply(I, p, null, null, '', I.off) : null; };
    function __press() { const k = 'e'; ${E_BLOCK} }
    function __menu(id) { toggleGatherLoop(id); }`, X);
  sync(); vm.runInContext('onbNextRender()', X);
  const guide = vm.runInContext("(onbNextLast && onbNextLast.guide) || ''", X), note = els.onbNextLand ? els.onbNextLand.textContent : '';
  const at0 = Object.fromEntries(Object.entries(R).map(([n, r]) => [n, r.hp]));
  if (o.menu) X.__menu(R[o.menu].id); else X.__press();
  for (let s = 1; s < (o.secs || 6); s++) { sync(); if (o.once) X.__step = null; vm.runInContext('onbNextRender()', X); if (loop) loop(); }   // 1초마다 한 타(칸은 그 사이 다시 그려진다)
  const hit = {}; for (const [n, r] of Object.entries(R)) hit[n] = !H.resources.has(r.id) ? 'gone' : r.hp < at0[n] || r._t1616 || r.cut ? 'hit' : 'whole';
  for (const n of Object.keys(R)) if (hit[n] === 'whole' && JSON.stringify(R[n]) !== JSON.stringify(Object.assign({}, R[n], { hp: at0[n] }))) hit[n] = 'hit';
  const held = vm.runInContext("(() => { const I = onbNextInputs(), t = (r) => onbHeldHit(I, { item: r === 'rock' ? 'pebble' : 'fiber', res: r, at: I.nearRes([r]) }, (k) => ({ k })); return { bush: !!t('berry_bush'), rock: !!t('rock') }; })()", X);
  return { p, R, hit, inv: Object.assign({}, p.inventory), sent, guide, note, held, notes };
}
module.exports = { H, run, LOB, MAIN, DRY, SHORE, CELL };
