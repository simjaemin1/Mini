#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2469-pay-cap.js — 부탁 하나가 주는 삯은 농사꾼 열흘치(곡식 26) · 25 kg 까지다 (T2469 · 재민 판정 141) ===
// ★왜 [지시 T2469] 나무 10개에 곡식 1,524개(1,067 kg)를 주는 마을이 있었다. 재민 12-30: "곡식 26개, 25kg까지. 흔한 부탁은 그대로고 튀는 삯만 잘려."
//   ① 새로 서는 부탁(진짜 장부 `scanDay`): 곡식 삯은 26 · 무거운 삯은 25 kg 안 · 싼 부탁은 끔과 같은 줄 · 삯감 차례와 개수도 끔과 같음
//   ② 값 사다리(귀할수록 오르는 삯): 상한까지는 끔과 같고 그 위로는 평평 — 한 칸 오를 때 튀거나 줄지 않음 · 두 한도 가운데 작은 쪽
//   ③ 게시판이 말한 삯 = 받은 삯 · 한 번에 내든 나눠 내든 같음(개수대로 갚는 부탁 · 열량대로 갚는 부탁) · 큰 물고기를 내도 상한을 안 넘음
//   ④ 저장하고 되읽어도 같음 · 상한이 서기 앞에 저장된 부탁은 약속대로(1,524)
//   ⑤ 상한 안에서 낱개 하나도 못 주는 삯감은 건너뜀(0개 부탁 없음) · 되돌림 `T2469_PAY_CAP=0` = 종전
// 미끼: ㉠ 짐 한도를 안 봄 → ① · ㉡ 준 만큼 안 줄임 → ③ · ㉢ 되읽을 때 상한을 버림 → ④
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server/events.js'), J = JSON.stringify;
process.env.DB_PATH = path.join(require('./lib-tmp').dir('t2469'), `w-${process.pid}.db`); process.env.ZONE_ID = 'hanbando';
delete process.env.T2469_PAY_CAP;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const _l = console.log; console.log = () => {};
const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), W = require(path.join(ROOT, 'server/weights.js')), CAP = require(path.join(ROOT, 'server/carry.js')).CFG.CAP_KG;
const SV = require(path.join(ROOT, 'server/villages.js')), DB = require(path.join(ROOT, 'server/zone-local-db.js')), M = SV.playerVillageDepositMap();
console.log = _l;
const ESRC = fs.readFileSync(EF, 'utf8'), VSRC = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const off = (f) => { process.env.T2469_PAY_CAP = '0'; try { return f(); } finally { delete process.env.T2469_PAY_CAP; } };
const backOf = (src) => { const m = /state\.ledger\.loadRequest\(r\.vid, (\{[^}]*\})\)/.exec(src); if (!m) throw new Error('되읽는 줄 없음'); return new Function('r', `return (${m[1]});`); }, back = backOf(VSRC);
const D = Ev.buildDeliverable(M), DAY10 = Math.floor(Ev.CFG.FARMER_DAY * Ev.CFG.PAY_CAP_DAYS), kgOf = (r, n) => n * W.kgOfOrDefault(D.toEcon.get(r)), got = (r, u) => IC.got(u, D.toEcon.get(r), K);

// 마을 하나 — 하루 쓰임(use) · 곳간(sto) · 값(px)을 주고 진짜 장부가 부탁을 세우게 한다(값만 못 박음)
const V2 = require(path.join(ROOT, 'sim/economy-sim-v2.js'));
function hang(E, sto, use, px) {
  const v = { id: 'x', name: '시험', npcs: Array.from({ length: 100 }, (_, i) => ({ id: i })), houses: [], storage: Object.assign({}, sto), _consEMA: Object.assign({}, use), _prodEMA: {}, _price: {} };
  const led = E.createLedger({ vidOf: () => 1, depositMap: M, econV2: Object.assign({}, V2, { computeShadowPrices: () => px }) }), w = { day: 100, villages: [v], caravans: [] };
  led.prime(w); for (let d = 101; d < 104; d++) { w.day = d; led.scanDay(w, d, {}); }
  return { led, v, row: (it) => led.board(1).find((r) => r.item === it) };
}
const bag = (r) => (r ? got(r.rewItem, r.rewQty) : 0), sh = (r) => (r ? [r.qty, r.rewItem, bag(r)] : null);
const FOOD = { food: 1e6 }, ask = (E, sto, use, px, it) => hang(E, sto, use, px).row(it || Object.keys(use)[0]);

// ①
const G = [['곡식', FOOD, { wood: 10 }, { wood: 127, food: 1 }], ['돌', { stone: 1e6 }, { wood: 3 }, { wood: 38, stone: 1, food: 40 }], ['약초', { herb: 1e6 }, { wood: 12 }, { wood: 600, herb: 1, food: 1000 }], ['가죽', { hide: 1e5 }, { wood: 9 }, { wood: 5, hide: 1, food: 1 }]];
const g1 = (E) => G.map(([n, s, u, p]) => { const a = off(() => ask(E, s, u, p)), b = ask(E, s, u, p); return { n, a: sh(a), b: sh(b), kg: +kgOf(b.rewItem, bag(b)).toFixed(2), g: +(b.rewItem === 'food' ? bag(b) : bag(b) * p[b.rewItem] / p.food).toFixed(2), same: a.qty === b.qty && a.rewItem === b.rewItem }; });
const okG = (R) => R.every((x) => x.same && x.kg <= CAP + 1e-9 && x.g <= DAY10 + 1e-9 && x.b[2] >= 1 && x.b[2] < x.a[2]), R1 = g1(Ev);
ok(okG(R1) && DAY10 === 26 && R1[0].b[2] === 26 && R1[0].a[2] === 1524, '① 곡식 1,524 → 26 · 돌 · 약초 · 가죽도 26 과 25 kg 안 · 개수와 삯감은 그대로', J(R1.map((x) => [x.n, x.a[2], x.b[2], x.kg])));
const cheap = [[FOOD, { wood: 5 }, { wood: 3, food: 1 }], [{ stone: 1e6 }, { wood: 2 }, { wood: 2, stone: 1, food: 5 }], [{ herb: 1e6 }, { hide: 1 }, { hide: 1, herb: 5, food: 4 }]];
ok(cheap.every(([s, u, p]) => { const a = off(() => ask(Ev, s, u, p)), b = ask(Ev, s, u, p); return a && J(a) === J(b); }), '① 흔한 부탁은 끔과 줄이 똑같음', J(cheap.map(([s, u, p]) => sh(ask(Ev, s, u, p)))));

// ②
const lad = (sto, px, r) => { const o = []; for (let i = 1; i <= 60; i++) { const p = Object.assign({}, px, { wood: i * 0.25 }), a = off(() => ask(Ev, sto, { wood: 4 }, p)), b = ask(Ev, sto, { wood: 4 }, p); o.push([bag(a), bag(b)]); } return o; };
const L1 = lad(FOOD, { food: 1 }), L2 = lad({ stone: 1e6 }, { stone: 1, food: 3 }), top = (L) => Math.max(...L.map((x) => x[1]));
ok([L1, L2].every((L) => L.every(([a, b]) => b === Math.min(a, top(L)))) && top(L1) === 26 && top(L2) === Math.floor(CAP / 4), '② 값이 오르는 사다리 60칸 — 상한까지 끔과 같고 그 위는 평평(곡식 26 · 돌 6)', J([top(L1), top(L2)]));

// ③
const dep = (_v, inv, give, unitsOf) => { for (const k of Object.keys(give)) inv[k] -= give[k]; return { ok: true, taken: give, moved: {} }; };
function deal(E, h, item, packs, save) {   // 묶음대로 낸다 → { said: 처음 게시판 삯, got, kg, bad, steps: 낼 때마다 게시판이 말한 남은 삯 + 받은 삯 }
  let led = h.led; const r0 = led.board(1).find((r) => r.item === item), it = D.toEcon.get(r0.rewItem), inv = {}, steps = []; let bad = '';
  for (const p of packs) { for (const k of Object.keys(p)) inv[k] = (inv[k] || 0) + p[k];
    const x = E.deliverToVillage({ ledger: led, vid: 1, vil: { econ: h.v }, inventory: inv, item, deposit: dep, unitsOf: (a, q) => K.econUnitsOf(a, q), t2276: { per: () => 1 } }); if (!x.ok) { bad = x.err; break; }
    const r = led.board(1).find((z) => z.item === item); if (r && r.remain > 0) steps.push((inv[it] || 0) + got(r.rewItem, E.t2389Left(r) + 1e-4));
    if (save && !x.done) led = save(x.req); }
  return { said: bag(r0), got: inv[it] || 0, kg: +kgOf(r0.rewItem, inv[it] || 0).toFixed(2), bad, steps };
}
const ones = (it, n) => Array.from({ length: n }, () => ({ [it]: 1 }));
const wood = () => hang(Ev, FOOD, { wood: 10 }, { wood: 127, food: 1 }), cw = [deal(Ev, wood(), 'wood', [{ wood: 10 }]), deal(Ev, wood(), 'wood', ones('wood', 10)), deal(Ev, wood(), 'wood', [{ wood: 3 }, { wood: 7 }])];
ok(cw.every((x) => !x.bad && x.said === 26 && x.got === 26 && x.steps.every((s) => s === 26)), '③ 개수대로 갚는 부탁 — 게시판 26 = 받은 26 · 한 번에 · 하나씩 · 셋 일곱 · 도중에 말하는 남은 삯도 맞음', J(cw.map((x) => x.got)));
const FISH = ['minnow', 'crucian', 'carp', 'salmon'].filter((x) => M[x] === 'fish'), PX = { fish: 3000, wood: 1, food: 20 }, fh = (E) => hang(E, { wood: 1e7 }, { fish: 6 }, PX);
const g3 = (E) => FISH.map((f) => { const a = deal(E, fh(E), 'fish', [{ [f]: 6 }]), b = deal(E, fh(E), 'fish', ones(f, 6)); return { f, a: a.got, b: b.got, kg: Math.max(a.kg, b.kg), said: a.said, bad: a.bad || b.bad }; });
const okF = (R) => R.every((x) => !x.bad && x.a === x.b && x.kg <= CAP), R3 = g3(Ev), R3o = off(() => g3(Ev));
ok(FISH.length >= 2 && okF(R3) && R3.some((x) => x.a === 8) && R3o.some((x) => x.kg > CAP), '③ 물고기 부탁(낸 만큼 갚음) — 큰 것을 내도 나무 8개(24 kg)까지 · 하나씩 내도 같음 · 끔은 넘음', J([R3.map((x) => [x.f, x.a, x.b]), R3o.map((x) => x.a)]));

// ④
const Z = 't2469', saved = (bk) => (req) => { DB.upsertVillageRequest(Z, Object.assign({}, req, { vid: 1 })); const w = DB.getVillageRequests(Z)[0]; DB.deleteVillageRequest(Z, 1, w.item); const l = Ev.createLedger({ vidOf: () => 1, depositMap: M }); l.loadRequest(1, bk(w)); return l; };
const big = FISH.slice().sort((a, b) => K.kcalOf(b) - K.kcalOf(a))[0], g4 = (bk) => deal(Ev, fh(Ev), 'fish', ones(big, 6), saved(bk));
const r4 = g4(back), w4 = deal(Ev, wood(), 'wood', ones('wood', 10), saved(back));
ok(!r4.bad && r4.got === 8 && w4.got === 26, '④ 낼 때마다 DB 에 적고 되읽어도 같음(물고기 → 나무 8 · 나무 → 곡식 26)', J([r4.got, w4.got]));
const oldLed = Ev.createLedger({ vidOf: () => 1, depositMap: M }); DB.upsertVillageRequest(Z, { vid: 1, item: 'wood', qty: 10, filled: 0, rewItem: 'food', rewQty: 1524, day: 1 }); const ow = DB.getVillageRequests(Z)[0]; oldLed.loadRequest(1, back(ow));
const od = deal(Ev, { led: oldLed, v: { storage: { food: 1e6 } } }, 'wood', [{ wood: 10 }]);
ok(ow.rew_cap === null && od.said === 1524 && od.got === 1524, '④ 상한 앞에 저장된 부탁은 약속대로 1,524', J([ow.rew_cap, od.got]));

// ⑤
const dear = [{ hide: 1e5, food: 1e5 }, { wood: 9 }, { wood: 50, hide: 40, food: 1 }], sk = ask(Ev, ...dear), so = off(() => ask(Ev, ...dear)), none = ask(Ev, { hide: 1e5 }, { wood: 9 }, { wood: 50, hide: 40, food: 1 });
ok(so.rewItem === 'hide' && sk && sk.rewItem === 'food' && bag(sk) === 26 && !none, '⑤ 가죽 하나가 곡식 40 어치면 다음 삯감(곡식 26)으로 · 다른 삯감이 없으면 안 섬(0개 부탁 없음)', J([sh(so), sh(sk), sh(none)]));
ok(off(() => { const h = fh(Ev); return !('cap' in h.row('fish')); }) && R1.every((x) => x.a[2] > x.b[2]), '⑤ 되돌림 = 종전 삯 · 새 칸 없음');

console.log('\n미끼');
const b1 = LB.swap(ESRC, 'const n = Math.min(nV, nW); return', 'const n = nV; return'), r1 = g1(loadEvents(b1.src));
ok(b1.n === 1 && !okG(r1) && r1[0].b[2] === 26, '미끼 ㉠ 짐 한도를 안 봄 → ① 빨강 — 바꾼 자리 1곳', J(r1.map((x) => x.kg)));
const b2 = LB.swap(ESRC, 'c.req.cap = +Math.max(0, cap - rewPaid).toFixed(6);', 'c.req.cap = cap;'), r2 = g3(loadEvents(b2.src));
ok(b2.n === 1 && !okF(r2) && r2.every((x) => !x.bad), '미끼 ㉡ 준 만큼 안 줄임 → ③ 빨강 — 바꾼 자리 1곳', J(r2.map((x) => [x.a, x.b])));
const b3 = LB.swap(VSRC, ' cap: r.rew_cap,', ''), r3 = g4(backOf(b3.src));
ok(b3.n === 1 && !r3.bad && r3.got > 8, '미끼 ㉢ 되읽을 때 상한을 버림 → ④ 빨강 — 바꾼 자리 1곳', J(r3.got));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(process.env.DB_PATH + s); } catch (e) {} }
process.exit(fail ? 1 : 0);
