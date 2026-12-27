#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2421-lot-hold.js — 배고파도 터 재료는 버리라 하지 않는다 · 삯이 0개가 된 서 있는 부탁은 다시 뜰 때 거둔다 (T2421) ===
// ★왜 [지시 T2421 · 보고/T2420 3절] 터 재료(나무 12 · 돌 8 = 68 kg)를 지고 가다 배고파지면 낚시 걸음이 「나무 12개 내려놓기」를 띄웠다. 먹고 나면 처음부터 다시 모아 두 손님 다 60분 안에 터를 못 잡았다.
// 클라(vm · 제품 글자 · `onbPayPack` · `onbCarryLine`):
//   ① 빈터 권리가 섰고 터가 없으면 — 낚시 · 물 · 연장 걸음에서 터 값만큼은 안 내려놓음(칸 그대로 · 같은 객체) · 짐 줄도 버리라 하지 않음
//   ② 터 값을 넘긴 몫은 내려놓음(나무 20 → 8 · 삯 돌 640 → 632)
//   ③ 권리가 없거나 · 터나 집이 섰거나 · 터 값 표가 없으면 종전(다 내려놓음)
// 서버(제품 글자 — 다시 뜰 때 부탁을 되살리는 고리 · 진짜 장부):
//   ④ 삯이 0개인 안 찬 부탁만 거두고 행을 지움 · 삯이 있는 것 · 일부 찬 것은 그대로 · 종전 셈(T2416_PAY_UNIT=0)에서는 돌 · 가죽 삯을 안 거둠
// 미끼: ㉠ 터 값을 안 남김 → ① 빨강 · ㉡ 0개 문을 뺌 → ④ 빨강
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
delete process.env.T2416_PAY_UNIT; delete process.env.T2382_PAY_MIN1;

// ── 클라 ──
const LSRC = rd('public/client/70-lobby.js'), KO = { stone: '돌', wood: '나무', minnow: '피라미' }, W = { stone: 4, wood: 3, minnow: 0.035 }, COST = { wood: 12, stone: 8 };
function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const I = (bag, o) => { const kg = Object.keys(bag).reduce((s, k) => s + bag[k] * W[k], 0), r = kg / 25; return Object.assign({ me: { x: 32016, y: 32016 }, itemKo: (k) => KO[k] || k, weights: W, bag, carry: { kg, cap: 25, mv: r <= 1 ? 1 : r < 1.5 ? 0.9 : r < 2 ? 0.6 : 0.4 }, foodFx: {}, toolCfg: { bare: {}, via: { stone: { verb: 'quarry' }, wood: { verb: 'chop' } } }, firstJoin: { cost: COST }, state: { vid: 1, lotOk: true } }, o); };
  return { I, call: (f, a, b) => { X.__a = a; X.__b = b; return vm.runInContext(`${f}(__a, __b)`, X); } };
}
const eat = { stage: 'eat', body: 'hunger', item: '물가로 가기', guide: ['배가 고픕니다.'] }, drink = { stage: 'drink', body: 'thirst', item: '물 마시기', guide: ['목이 마릅니다.'] }, rod = { stage: 'eat', body: 'hunger', item: '막대 낚싯대 만들기', use: { twig: 1, fiber: 2 }, guide: [''] };
const LOAD = { wood: 12, stone: 8, minnow: 5 };
const holds = (C) => [eat, drink, rod].every((p) => C.call('onbPayPack', C.I(LOAD), p) === p);
const drop = (C, bag, p, o) => { const r = C.call('onbPayPack', C.I(bag, o), p); return r.btn === 'drop' ? r.dropLot : null; };
const C = client(LSRC), line = C.call('onbCarryLine', C.I(LOAD), eat);
ok(holds(C), '① 터를 못 잡은 손님 — 낚시 · 물 · 낚싯대 걸음에서 나무 12 · 돌 8 을 그대로 둠');
ok(/걸음이 절반입니다/.test(line) && /터 값은 한 번에 들고 가야 합니다\.$/.test(line) && !/버리|가장 무거운/.test(line), '① 짐 줄도 터 재료를 버리라 하지 않음', line);
ok(J([drop(C, { wood: 20, stone: 8 }, eat), drop(C, { wood: 1, stone: 640 }, eat)]) === '[{"item":"wood","n":8},{"item":"stone","n":632}]', '② 터 값을 넘긴 몫은 내려놓음 — 나무 20 에서 8 · 삯 돌 640 에서 632', J([drop(C, { wood: 20, stone: 8 }, eat), drop(C, { wood: 1, stone: 640 }, eat)]));
const old = [{ state: { vid: 1, lotOk: false } }, { myLot: { x: 1, y: 1 } }, { homeOwn: true }, { firstJoin: null }].map((o) => drop(C, LOAD, eat, o));
ok(old.every((d) => d && d.item === 'wood' && d.n === 12), '③ 권리 없음 · 터가 섬 · 집이 섬 · 터 값 표 없음 = 종전(나무 12 내려놓기)', J(old));

// ── 서버 — 다시 뜰 때 부탁을 되살리는 고리를 제품 글자 그대로 ──
const _l = console.log; console.log = () => {};
const Ev = require(path.join(ROOT, 'server/events.js')), M = require(path.join(ROOT, 'server/villages.js')).playerVillageDepositMap();
console.log = _l;
const VSRC = rd('server/villages.js');
const ROWS = [['fish', 1, 0, 'stone', 100], ['hide', 1, 0, 'stone', 9], ['meat', 1, 0, 'stone', 1], ['herb', 5, 2, 'stone', 1]].map((r) => ({ vid: 1, item: r[0], qty: r[1], filled: r[2], rew_item: r[3], rew_qty: r[4], day: 9, rew_due: null }));
function boot(src) {   // → [되살린 품목, 지운 품목]
  const a = src.indexOf('const rows = state.db.getVillageRequests(zone);'), z = src.indexOf('    if (n) console.log(', a), ledger = Ev.createLedger({ vidOf: () => 1, depositMap: M }), gone = [];
  ledger.prime({ day: 10, villages: [{ id: 'x', name: '시험', npcs: [], houses: [], storage: { stone: 1e4 }, _consEMA: {}, _prodEMA: {}, _price: {} }], caravans: [] });
  const state = { db: { getVillageRequests: () => ROWS, deleteVillageRequest: (_z, _v, item) => gone.push(item) }, byDbId: new Map([[1, {}]]), ledger };
  vm.runInNewContext(src.slice(a, z), { state, zone: 'z', Events: Ev });
  return [ledger.board(1).map((r) => r.item).sort(), gone.sort()];
}
const WANT = '[["fish","herb","hide"],["meat"]]', got = boot(VSRC);
process.env.T2416_PAY_UNIT = '0'; const off = boot(VSRC); delete process.env.T2416_PAY_UNIT;
ok(J(got) === WANT, '④ 삯이 0개인 부탁(고기 1 → 돌 1)만 거두고 행도 지움 · 삯이 있는 것 · 일부 찬 것은 남음', J(got));
ok(J(off) === '[["fish","herb","hide","meat"],[]]', '④ 종전 셈(`T2416_PAY_UNIT=0`)에서는 같은 부탁의 삯이 1개라 안 거둠', J(off));

console.log('\n미끼');
const s1 = LB.swap(LSRC, '(onbLotHold(I) || {})[top.k] | 0, Math.floor(', 'Math.floor('), s2 = LB.swap(VSRC, 'if (Events.T2382_ON() && !(r.filled > 0) && r.rew_item', 'if (false && r.rew_item');
ok(s1.n === 1 && !holds(client(s1.src)), '미끼 ㉠ 터 값을 안 남김 → ① 빨강 — 바꾼 자리 1곳', String(s1.n));
const b2 = boot(s2.src); ok(s2.n === 1 && J(b2) === J(off), '미끼 ㉡ 0개 문을 뺌 → ④ 빨강 — 바꾼 자리 1곳', J(b2));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
