#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t2460-aim-e.js — 「지금 할 일」이 가리키는 자연물 = [E] 가 집는 자연물 (T2460) ===========================
//
// ★왜: 여름 임업1 손님이 "풀은 덤불 곁에서 [E] 키로 얻습니다"를 따라 눌렀는데 도끼를 들고 있어 더 가까운 나무를 벴다(나무 22개 · 66 kg · 보고/T2454 5절).
// ★길: 제품 글자 그대로 — 서버는 실제 존의 `tryGather`(`__testBind`), 화면은 70-lobby.js 통째 + 99-main 의 [E] 덩이 + 46-h-verbs 의 반복 · 우클릭 반복 + 20-r2 의 문 찾기를 vm 에 올린다.
//     화면이 보낸 메시지를 그 자리에서 존에 넣고, 없어진 자연물 · 가방을 화면에 되돌린다. 칸 하나는 제품 `onbGetStep` · `onbWordsApply` 가 짓는다(어느 재료를 구하는 칸인가만 하네스가 정한다).
// 실행: node scripts/test-t2460-aim-e.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LB = require('./lib-bait');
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

// 한 판 — o: { at, tool, step: [품목, 갈래(1 맨손 · 2 도구)] | null, res: { 이름: [종류, dx, dy] }, door | corpse: [dx, dy], menu: 이름(우클릭 반복), secs, step2(ms 뒤 칸) }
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
    uiCfg: { nextStep: true, nowWords: { cell: CELL, near: 10 }, nextTool: H._t1120Cfg() }, toolItems: p.toolItems.map((t) => ({ id: t.id, type: t.type, d: 50 })), equipped: p.equipped, inventory: p.inventory });
  X.window = X;
  const sync = () => { c.resources = new Map([...H.resources].map(([id, r]) => [id, Object.assign({}, r)])); X.inventory = p.inventory; };
  X.sendPrimary = (m) => { sent.push(m.type + (m.resId !== undefined ? ':' + (Object.keys(R).find((n) => R[n].id === m.resId) || '?') : '')); p._forageAt = 0; if (m.type === 'gather') H.tryGather(p, m.resId, m.water); };
  vm.runInContext(rd('public/dir-word.js') + '\n' + rd('public/water-e.js'), X); vm.runInContext(VVJ + '\n' + DOOR + '\n' + LOOP, X); vm.runInContext(lob || LOB, X, { filename: '70-lobby.js' });
  X.__step = o.step || null;
  vm.runInContext(`onbNextPlan = (I) => { if (!__step) return null; const K = (k) => ({ k }), p = onbGetStep(I, K, __step[0], __step[1], '', [], { stage: 'quest', place: '', item: __step[0], target: null }); return p ? onbWordsApply(I, p, null, null, '', I.off) : null; };
    function __press() { const k = 'e'; ${E_BLOCK} }
    function __menu(id) { toggleGatherLoop(id); }`, X);
  sync(); vm.runInContext('onbNextRender()', X);
  const guide = vm.runInContext("(onbNextLast && onbNextLast.guide) || ''", X), note = els.onbNextLand ? els.onbNextLand.textContent : '';
  const at0 = Object.fromEntries(Object.entries(R).map(([n, r]) => [n, r.hp]));
  if (o.menu) X.__menu(R[o.menu].id); else X.__press();
  for (let s = 1; s < (o.secs || 6); s++) { sync(); vm.runInContext('onbNextRender()', X); if (loop) loop(); }   // 1초마다 한 타(칸은 그 사이 다시 그려진다)
  const hit = {}; for (const [n, r] of Object.entries(R)) hit[n] = !H.resources.has(r.id) ? 'gone' : r.hp < at0[n] || r._t1616 || r.cut ? 'hit' : 'whole';
  for (const n of Object.keys(R)) if (hit[n] === 'whole' && JSON.stringify(R[n]) !== JSON.stringify(Object.assign({}, R[n], { hp: at0[n] }))) hit[n] = 'hit';
  const held = vm.runInContext("(() => { const I = onbNextInputs(), t = (r) => onbHeldHit(I, { item: r === 'rock' ? 'pebble' : 'fiber', res: r, at: I.nearRes([r]) }, (k) => ({ k })); return { bush: !!t('berry_bush'), rock: !!t('rock') }; })()", X);
  return { hit, inv: Object.assign({}, p.inventory), sent, guide, note, held, notes };
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
const show = (r) => `${JSON.stringify(r.hit)} · 가방 ${JSON.stringify(r.inv)} · 보냄 ${r.sent.join(' ')}`;
const BUSH = { bush: ['berry_bush', 30, 0], tree: ['tree', -14, 0] };   // 판에서 난 꼴 — 덤불 30 px · 나무가 더 가까움
console.log('\n=== T2460 — 칸이 가리키는 것 = [E] 가 집는 것 ===');
const S = { axe: { tool: 'crude_axe', step: ['fiber', 1], res: BUSH } };
const a = run(S.axe);
ok(/덤불 곁에서 \[E\]/.test(a.guide) && a.hit.bush === 'gone' && a.inv.fiber >= 1, '① 도끼를 들고 덤불 곁 [E] — 덤불을 거둠(칸 글 그대로)', show(a));
ok(a.hit.tree === 'whole' && !a.inv.wood, '① [E] 를 여섯 번 칠 동안 쥐고 있어도 더 가까운 나무는 그대로(덤불을 다 거둔 뒤 타가 나무로 안 넘어감)', show(a));
const b = run({ tool: 'crude_pick', step: ['fiber', 1], res: { bush: BUSH.bush, rock: ['rock', -14, 0] } });
ok(b.hit.bush === 'gone' && b.hit.rock === 'whole', '② 돌괭이 · 덤불 ↔ 더 가까운 바위 — 덤불', show(b));
const c = run({ tool: 'crude_axe', step: ['wood', 2], res: { tree: ['tree', 30, 0], bush: ['berry_bush', -14, 0] }, secs: 3 });
ok(c.hit.tree !== 'whole' && c.hit.bush === 'whole', '② 나무를 베라는 칸 · 더 가까운 덤불 — 나무', show(c));
const w = run({ at: SHORE, step: ['twig', 1], res: { bush: ['berry_bush', -44, 0] }, secs: 2 });
ok(/덤불 곁/.test(w.guide) && w.hit.bush === 'gone', '② 물가 — 칸이 덤불을 가리키면 갈대보다 덤불(갈대가 더 가까운 자리)', show(w));
console.log('\n③ 종전 그대로인 것');
const d = run({ tool: 'crude_axe', step: null, res: BUSH, secs: 2 });
ok(d.hit.tree !== 'whole' && d.hit.bush === 'whole' && d.sent.every((s) => s === 'gather'), '③ 칸이 아무것도 안 가리키면 지목 없이 가장 가까운 것(나무)', show(d));
const e = run({ tool: 'crude_axe', step: ['twig', 1], res: { bush: ['berry_bush', 200, 0], tree: BUSH.tree }, secs: 3 });
ok(e.hit.tree !== 'whole' && e.sent.every((s) => s === 'gather'), '③ 덤불에 손이 안 닿는 자리에서 누르면 곁의 나무를 벰(일부러 베는 손)', show(e));
ok(/덤불은 아직 손이 닿지 않습니다\. 지금 누르면 곁의 나무에 손이 갑니다\./.test(e.note) && !a.note, '③ 그 자리에서는 화면이 그렇게 말함 · 손이 닿으면 그 줄 없음', JSON.stringify([e.note, a.note, e.guide.slice(0, 40)]));
const m = run(Object.assign({ menu: 'tree' }, S.axe, { secs: 3 }));
ok(m.hit.tree !== 'whole' && m.hit.bush === 'whole', '③ 덤불을 가리키는 칸이 있어도 나무를 우클릭하면 나무', show(m));
const g = run({ step: ['pebble', 1], res: { rock: ['rock', 30, 0] } });
ok(g.inv.pebble >= 1 && g.hit.rock === 'whole' && g.sent.every((s) => s === 'gather'), '③ 바위 곁 맨손 자갈 줍기 — 바위를 지목하지 않음(거절 0)', show(g));
ok(!a.held.bush && b.held.rock, '③ 손 비우라는 말 — 덤불에서는 사라지고 바위 곁 자갈에는 그대로', JSON.stringify([a.held, b.held]));
console.log('\n④ 문 · 사체 — 가리킨 것보다 가까울 때만 먼저');
const D = (k, dx) => run(Object.assign({ [k]: [0, dx] }, S.axe, { secs: 1 })).sent[0];
ok(D('door', 60) === 'gather:bush' && D('door', 10) === 'door_toggle' && D('corpse', 60) === 'gather:bush' && D('corpse', 10) === 'butcher', '④ 60 px 문 · 사체보다 덤불 · 10 px 면 문 · 사체', [D('door', 60), D('door', 10), D('corpse', 60), D('corpse', 10)].join(' · '));
console.log('\n⑤ 미끼 — 바꾼 자리 하나씩');
const B1 = LB.swap(LOB, "  return best && onbResOpen(I, best.type) ? best : null;", '  return null;'), r1 = B1.n === 1 ? run(S.axe, B1.src) : null;
ok(r1 && r1.hit.tree !== 'whole', '⑤ ★미끼 — 지목을 안 하면 나무를 벰', `바꾼 자리 ${B1.n} · ${r1 && show(r1)}`);
const B2 = LB.swap(LOB, '  return n ? n.id : null;', '  return n ? n.id : undefined;'), r2 = B2.n === 1 ? run(S.axe, B2.src) : null;
ok(r2 && r2.hit.bush === 'gone' && r2.hit.tree !== 'whole', '⑤ ★미끼 — 덤불이 없어진 뒤 타를 종전으로 두면 쥐고 있던 손이 나무로', `바꾼 자리 ${B2.n} · ${r2 && show(r2)}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
