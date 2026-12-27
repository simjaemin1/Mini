#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2421-lot-hold.js — 배고파서 내려놓은 터 재료는 먹고 돌아가 줍는다 · 삯이 0개가 된 서 있는 부탁은 다시 뜰 때 거둔다 (T2421) ===
// ★왜 [지시 T2421 · 보고/T2420 3절] 터 재료(나무 12 · 돌 8 = 68 kg)를 지고 가다 배고파지면 낚시 걸음이 「나무 12개 내려놓기」를 띄웠다. 먹고 나면 처음부터 다시 모아 두 손님 다 60분 안에 터를 못 잡았다.
// 클라(vm · 제품 글자 · `onbPayPack` · `onbNextPlan` · `onbNextPress`):
//   ① 몸 걸음(낚시 · 물)에서만 터 재료를 내려놓게 하고 돌아올 자리라고 말함 · 그 밖의 걸음은 터 값만큼 그대로 둠 · 넘긴 몫만 내려놓음
//   ② 내려놓은 뒤 — 배고픈 동안은 먹는 걸음 그대로 · 납품도 앞 · 다 먹으면 다시 모으기 앞에 그 더미로(걸음 → 줍기 단추 = 모자란 수) · 다 주우면 끝
//   ③ 잊음 — 10분 · 가 보니 없음(4초)
//   ④ 권리가 없거나 · 터나 집이 섰거나 · 터 값 표가 없으면 종전(기억 없음)
// 서버(제품 글자 — 다시 뜰 때 부탁을 되살리는 고리 · 진짜 장부):
//   ⑤ 삯이 0개인 안 찬 부탁만 거두고 행을 지움 · 삯이 있는 것 · 일부 찬 것은 그대로 · 종전 셈(T2416_PAY_UNIT=0)에서는 돌 · 가죽 삯을 안 거둠
// 미끼: ㉠ 자리를 안 적음 → ② 빨강 · ㉡ 0개 문을 뺌 → ⑤ 빨강 · ㉢ 배고픈 동안에도 줍게 함 → ② 빨강(내려놓기 ↔ 줍기 맴돎)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
delete process.env.T2416_PAY_UNIT; delete process.env.T2382_PAY_MIN1;

// ── 클라 ──
const LSRC = rd('public/client/70-lobby.js'), KO = { stone: '돌', wood: '나무', minnow: '피라미' }, W = { stone: 4, wood: 3, minnow: 0.035 }, COST = { wood: 12, stone: 8 };
const ME = { x: 32016, y: 32016 };
function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return X.T; } }, T: 1e12, sent: [], sendPrimary: (m) => X.sent.push(m), myAbsPredicted: Object.assign({}, ME), document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const I = (bag, o) => { const kg = Object.keys(bag).reduce((s, k) => s + bag[k] * W[k], 0), r = kg / 25; return Object.assign({ me: Object.assign({}, X.myAbsPredicted), itemKo: (k) => KO[k] || k, weights: W, bag, carry: { kg, cap: 25, mv: r <= 1 ? 1 : r < 1.5 ? 0.9 : r < 2 ? 0.6 : 0.4 }, foodFx: {}, toolCfg: { bare: {}, via: { stone: { verb: 'quarry' }, wood: { verb: 'chop' } } }, firstJoin: { cost: COST }, state: { vid: 1, lotOk: true } }, o); };
  const call = (f, a, b) => { X.__a = a; X.__b = b; return vm.runInContext(`${f}(__a, __b)`, X); };
  // 종전 차례(`onbNextPlan0`)의 답을 정해 두고 제품 `onbNextPlan` 을 부른다
  const plan = (q, bag) => { X.__q = q; vm.runInContext('onbNextPlan0 = () => __q', X); return call('onbNextPlan', I(bag)); };
  return { X, I, call, plan, ground: X.conns.get('z').groundItems };
}
const eat = { stage: 'eat', body: 'hunger', item: '물가로 가기', guide: ['배가 고픕니다.'] }, drink = { stage: 'drink', body: 'thirst', item: '물 마시기', guide: ['목이 마릅니다.'] };
const cut = { stage: 'claim', item: '조잡한 돌도끼 손에 들기', place: '어촌1 어귀', use: COST, guide: ['터를 잡으려면'] }, look = { stage: 'self', item: '마을 창 열기', guide: ['마을 창을 여십시오.'] }, give = { stage: 'quest', item: '피라미 1개 내기', deliver: true, guide: [''] };
const LOAD = { wood: 12, stone: 8, minnow: 5 };
const drop = (C, bag, p, o) => { const r = C.call('onbPayPack', C.I(bag, o), p); return r.btn === 'drop' ? r.dropLot : null; };
const C = client(LSRC), said = C.call('onbPayPack', C.I(LOAD), eat).guide.join('');
ok([eat, drink].every((p) => J(drop(C, LOAD, p)) === '{"item":"wood","n":12,"back":true}') && /돌아와 도로 주우면/.test(said), '① 낚시 · 물 걸음 — 나무 12 를 내려놓고 돌아오라 함', said);
ok([cut, look].every((p) => drop(C, LOAD, p) === null) && J(drop(C, { wood: 20, stone: 8 }, look)) === '{"item":"wood","n":8}' && J(drop(C, { wood: 1, stone: 640 }, look)) === '{"item":"stone","n":632}', '① 그 밖의 걸음 — 터 값만큼 그대로 · 넘긴 몫만(나무 20 에서 8 · 삯 돌 640 에서 632)');
//   내려놓기부터 줍기까지 한 바퀴 → 걸음마다의 칸
function round(src) {
  const C = client(src), out = [], K = (p) => out.push(p.item + (p.btnLabel ? ` [${p.btnLabel}]` : ''));
  C.call('onbNextPress', 'drop', drop(C, LOAD, eat)); C.call('onbNextPress', 'drop', { item: 'stone', n: 8, back: true });
  C.ground.set('a', { item: 'wood', count: 15, x: ME.x + 20, y: ME.y }); C.ground.set('b', { item: 'stone', count: 8, x: ME.x, y: ME.y + 20 });
  K(C.plan(eat, { minnow: 5 }));                     // 더미 곁 · 아직 배고픔
  C.X.myAbsPredicted.x += 3000; K(C.plan(give, {})); const far = C.plan(cut, {}); K(far); C.X.myAbsPredicted.x -= 3000;
  for (let i = 0, bag = {}; i < 3; i++) { const p = C.plan(cut, bag); K(p); if (p.btn !== 'stash') break; C.call('onbNextPress', 'stash', p.stashLot); bag = Object.assign({}, bag, { [p.stashLot.item]: p.stashLot.n }); }
  return { out, far, msg: C.X.sent.map((m) => `${m.type} ${m.item || m.giId} ${m.amount}`) };
}
const R = round(LSRC), SEQ = '["물가로 가기","피라미 1개 내기","내려놓은 터 재료 줍기","내려놓은 터 재료 줍기 [나무 12개 줍기]","내려놓은 터 재료 줍기 [돌 8개 줍기]","조잡한 돌도끼 손에 들기"]';
ok(J(R.out) === SEQ, '② 배고픈 동안은 먹기 · 납품이 앞 → 돌아가기 → 모자란 수만 줍기 → 다 주우면 종전 칸', J(R.out));
ok(/나무 12개 · 돌 8개를 도로 주우십시오/.test(R.far.guide.join('')) && !!R.far.target && R.far.place === cut.place && J(R.msg) === '["drop_item wood 12","drop_item stone 8","pickup_item a 12","pickup_item b 8"]', '② 멀면 그 자리를 가리킴 · 서버에 간 쪽지 넷', J(R.msg));
const put = () => { const C = client(LSRC); C.call('onbNextPress', 'drop', drop(C, LOAD, eat)); return C; }, at = (C) => C.plan(cut, {}).item;
const L1 = put(), l1 = [at(L1)]; L1.X.T += 600001; l1.push(at(L1));
const L2 = put(), l2 = [at(L2)]; L2.X.T += 4001; l2.push(at(L2));
ok([l1, l2].every((l) => J(l) === '["내려놓은 터 재료 줍기","조잡한 돌도끼 손에 들기"]'), '③ 10분이 지나거나 가 보니 없으면(4초) 잊고 종전 칸', J([l1, l2]));
const old = [{ state: { vid: 1, lotOk: false } }, { myLot: { x: 1, y: 1 } }, { homeOwn: true }, { firstJoin: null }].map((o) => drop(C, LOAD, eat, o));
ok(old.every((d) => J(d) === '{"item":"wood","n":12}'), '④ 권리 없음 · 터가 섬 · 집이 섬 · 터 값 표 없음 = 종전(나무 12 내려놓기 · 기억 없음)', J(old));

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
ok(J(got) === WANT, '⑤ 삯이 0개인 부탁(고기 1 → 돌 1)만 거두고 행도 지움 · 삯이 있는 것 · 일부 찬 것은 남음', J(got));
ok(J(off) === '[["fish","herb","hide","meat"],[]]', '⑤ 종전 셈(`T2416_PAY_UNIT=0`)에서는 같은 부탁의 삯이 1개라 안 거둠', J(off));

console.log('\n미끼');
const s1 = LB.swap(LSRC, 'drop.dropLot.back = true;', ''), s2 = LB.swap(VSRC, 'if (Events.T2382_ON() && !(r.filled > 0) && r.rew_item', 'if (false && r.rew_item'), s3 = LB.swap(LSRC, 'lk = (q && !q.body && !q.deliver', 'lk = (q && !q.deliver');
const b1 = round(s1.src).out, b3 = round(s3.src).out;
ok(s1.n === 1 && J(b1) !== SEQ && !b1.some((t) => /나무 12개 줍기/.test(t)), '미끼 ㉠ 자리를 안 적음 → ② 빨강 — 바꾼 자리 1곳', J(b1));
ok(s3.n === 1 && J(b3) !== SEQ && /줍기/.test(b3[0]), '미끼 ㉢ 배고픈 동안에도 줍게 함 → ② 빨강 — 바꾼 자리 1곳', b3[0]);
const b2 = boot(s2.src); ok(s2.n === 1 && J(b2) === J(off), '미끼 ㉡ 0개 문을 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', J(b2));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
