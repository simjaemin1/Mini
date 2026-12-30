#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2416-heavy-pay.js — 무거운 부탁 삯: 내기 전에 무게를 말하고 · 받은 뒤 쓸 만큼만 지고 내려놓게 한다 · 열량 없는 삯의 단위(손잡이 · 켬 기본) (T2416 · T2420) ===
// ★왜 [지시 T2416 · 보고/T2412 6절] 가을 어촌1 손님이 피라미 1개를 내고 돌 640개(2,560 kg)를 받아 60분 끝까지 걸음 0.4배로 걸었다. 칸은 돌을 내려놓으라 하지 않았다.
// 서버(진짜 장부 · 정산 함수 — 존 없음):
//   ① 끔(`T2416_PAY_UNIT=0`) = 종전: 피라미 한 마리 → 돌 640 · 켬(기본 · T2420) = 곳간에 든 단위만큼(피라미 4 · 붕어 38) · 게시판에 보이는 삯도 같은 자 · 삯이 곡식이면 켬 끔이 같음
//   ② 켬에서도 삯이 0개인 부탁은 안 섬(T2382 의 그 문)
//   ⑥ [T2420] 마을 창 「갚는 것」 = 가방 낱개 수
// 클라(vm · 제품 글자):
//   ③ 내기 전 — 삯이 한도보다 무거우면 · 짐 여유를 넘으면 · 넉넉하면 없음 · 게시판 줄(제 마을 · 이웃)과 칸 밑 줄이 같은 글
//   ④ 받은 뒤 — 집터 없음: 돌은 그 자리에(터 값 돌 8개는 남김) · 먹을 것 · 가죽은 버리라 안 하고 짐 줄로 · 집터: 가는 길 · 닿으면 단추 · 배고픔 걸음 · 선 자리에서 짓는 걸음은 안 끊음
//   ⑤ 안 무거움 · 더미가 혼자 한도를 안 넘음 · 내는 걸음 · 단추 걸음 = 종전 칸 그대로(같은 객체)
// 미끼: ㉠ 단위를 안 곱함(서버) → ① · ㉡ 걸음에 쓸 몫을 안 남김(칸) → ④ · ㉢ 마을 창이 단위 수를 그대로 적음 → ⑥
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify, EF = path.join(ROOT, 'server/events.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
delete process.env.T2416_PAY_UNIT;
const _l = console.log; console.log = () => {};
const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), M = require(path.join(ROOT, 'server/villages.js')).playerVillageDepositMap();
console.log = _l;
const on = (f) => f(), offArm = (f) => { process.env.T2416_PAY_UNIT = '0'; try { return f(); } finally { delete process.env.T2416_PAY_UNIT; } };
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
// 부탁 하나를 걸고 낸다 → { stone: 받은 낱개, shown: 게시판에 보인 삯, left: 곳간 삯 재고가 준 양 }
function deal(EE, item, n, rewItem, rewQty, qty) {
  const v = { storage: { stone: 1e5, food: 1e5, hide: 1e5 } }, led = EE.createLedger({ vidOf: () => 1, depositMap: M }), bag = { [item]: n }, w = { day: 10, villages: [{ id: 'x', name: '시험', npcs: [], houses: [], storage: v.storage, _consEMA: {}, _prodEMA: {}, _price: {} }], caravans: [] };
  led.prime(w); led.loadRequest(1, { item: 'fish', qty: qty || 1, filled: 0, rewItem, rewQty, day: 9, due: 0 });
  const row = led.board(1).find((r) => r.item === 'fish'), it = led.deliverable.toEcon.get(rewItem), b0 = v.storage[rewItem];
  const deposit = (_v, inv, give) => { for (const k of Object.keys(give)) inv[k] -= give[k]; return { ok: true, taken: give, moved: {} }; };
  const r = EE.deliverToVillage({ ledger: led, vid: 1, vil: { econ: v }, v, econ: v, inventory: bag, item: 'fish', depositMap: M, deposit, unitsOf: (x, q) => K.econUnitsOf(x, q), t2276: { per: () => 1 } });
  return { got: bag[it] || 0, shown: IC.got(row.rewQty, it, K), paid: +(b0 - v.storage[rewItem]).toFixed(3), err: r.ok ? null : r.err, done: r.done };
}
const unit = (EE) => on(() => [deal(EE, 'minnow', 1, 'stone', 640).got, deal(EE, 'crucian', 1, 'stone', 640).got]);
const off = offArm(() => [deal(Ev, 'minnow', 1, 'stone', 640), deal(Ev, 'crucian', 1, 'stone', 640)]);
ok(off.every((d) => !d.err && d.done && d.got === 640 && d.shown === 640), '① 끔(`=0`) = 종전 — 피라미도 붕어도 한 마리에 돌 640개', J(off));
const u = (it) => Math.floor(640 * K.econUnitsOf(it, 1) + 1e-4), dn = on(() => deal(Ev, 'minnow', 1, 'stone', 640));
ok(J(unit(Ev)) === J([u('minnow'), u('crucian')]) && u('minnow') === 4 && u('crucian') === 38 && dn.shown === Math.floor(640 * K.econUnitsOf(Ev.buildDeliverable(M).items.get('fish')[0], 1)) && dn.paid === dn.got, '① 켬 = 곳간에 든 단위만큼 — 피라미 4 · 붕어 38 · 게시판도 같은 자 · 곳간에서 준 만큼만 덞', J([unit(Ev), dn]));
const fd = () => [deal(Ev, 'crucian', 40, 'food', 9, 40), deal(Ev, 'minnow', 1, 'food', 77)];
ok(J(offArm(fd)) === J(on(fd)) && fd()[0].got >= 1, '① 삯이 곡식이면 켬과 끔이 같음(이미 열량으로 셈)', J(fd()));
const post = () => { const E = { id: 'x', name: '시험', npcs: Array.from({ length: 100 }, (_, i) => ({ id: i })), houses: [], storage: { stone: 400 }, _consEMA: { fish: 0.05, herb: 0.05, stone: 1 }, _prodEMA: {}, _price: {} }, led = Ev.createLedger({ vidOf: () => 1, depositMap: M }), w = { day: 100, villages: [E], caravans: [] };
  led.prime(w); for (let d = 101; d < 108; d++) { w.day = d; led.scanDay(w, d, {}); } return led.board(1).map((r) => [r.item, r.qty, r.rewItem, IC.got(r.rewQty, led.deliverable.toEcon.get(r.rewItem), K)]); };
process.env.T2469_PAY_CAP = '0';   // 단위만 본다 — 삯 상한(판정 141 · 돌 6개 = 24 kg)은 test-t2469-pay-cap 몫
const p0 = offArm(post), p1 = on(post); delete process.env.T2469_PAY_CAP;
ok(J(p0) === '[["fish",1,"stone",68],["herb",1,"stone",97]]' && J(p1) === '[["fish",1,"stone",12],["herb",2,"stone",1]]', '② 새로 여는 부탁 — 끔 = 종전 · 켬 = 물고기 1개에 돌 12 · 약초는 삯이 1개가 되는 2개로 섬(0개 부탁 없음)', J([p0, p1]));

// ⑥ [T2420] 마을 창 「갚는 것」도 게시판과 같은 낱개 수 — 단위 수(돌 116.36)를 그대로 적지 않는다
const cutF = (s, a) => { const i = s.indexOf(a); return s.slice(i, s.indexOf('\n}\n', i) + 3); };
const viewRows = (src) => { const Q = { require: (m) => require(path.join(ROOT, 'server', m)), Math, Object, isLumped: (k) => k === 'food', ko: (k) => k, B: { rows: [{ item: 'fish', qty: 1, filled: 0, remain: 1, rewItem: 'stone', rewQty: 116.363636, take: 'stone' }, { item: 'hide', qty: 4, filled: 1, remain: 3, rewItem: 'wood', rewQty: 9, rewLeft: 6.75, take: 'wood' }], nbr: [{ item: 'fish', qty: 1, rewItem: 'stone', rewQty: 38.78, take: 'stone' }, { item: 'hide', qty: 2, rewItem: 'wood', rewQty: 9 }] } };
  vm.createContext(Q); vm.runInContext(cutF(src, 'function _requests('), Q); const r = vm.runInContext('_requests(B)', Q); return [r.rows[0].rewQty, r.rows[1].rewQty, r.rows[1].rewLeft, r.nbr[0].rewQty, r.nbr[1].rewQty]; };
const VSRC = rd('server/village-view.js'), VWANT = '[116,9,6,38,9]';
ok(J(viewRows(VSRC)) === VWANT, '⑥ 마을 창 부탁 줄 · 이웃 줄의 삯 = 가방 낱개(내림) · 온 수는 그대로', J(viewRows(VSRC)));

// ── 클라 ──
const cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const LSRC = rd('public/client/70-lobby.js'), BSRC = rd('public/client/47-s-board.js'), VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const KO = { stone: '돌', wood: '나무', hide: '가죽', food: '곡식', minnow: '피라미' }, W = { stone: 4, wood: 3, hide: 6, food: 0.7, minnow: 0.035 }, me = { x: 32016, y: 32016 };
function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, itemWeights: W, myCarry: null, itemPic: () => '', itemKo: (k) => KO[k] || k };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X);
  for (const [a, b] of [['function boardPayNote(', '\n}\n'], ['function boardRowHtml(', '\n}\n'], ['const boardAgo =', '\n'], ['function boardNbrHtml(', '\n}\n']]) vm.runInContext(cut(BSRC, a, b), X);
  const I = (bag, o) => { const kg = Object.keys(bag).reduce((s, k) => s + bag[k] * W[k], 0), r = kg / 25; return Object.assign({ me, words: DW.dirWord, wordsCell: 32, wordsNear: 10, itemKo: (k) => KO[k] || k, weights: W, bag, carry: { kg, cap: 25, mv: r <= 1 ? 1 : r < 1.5 ? 0.9 : r < 3 ? 0.6 : 0.4 }, lotFloor: { half: 2.5 }, foodFx: { food: { hunger: 30 } }, toolCfg: { bare: {}, via: { stone: { verb: 'quarry' }, wood: { verb: 'chop' } } } }, o); };
  const call = (f, ...a) => { a.forEach((x, i) => { X[`__${i}`] = x; }); return vm.runInContext(`${f}(${a.map((_, i) => `__${i}`).join(',')})`, X); };
  return { X, I, call, txt: (p) => (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') };
}
const COST = { wood: 12, stone: 8 }, claim = () => ({ stage: 'claim', item: '터에 쓸 나무 모으기', place: '어촌1', claimStep: true, use: COST, guide: ['지금 나무 1개와 돌 641개가 있습니다.'], target: null });
const keepUse = (C) => { const p = C.call('onbPayPack', C.I({ stone: 641, wood: 1 }), claim()); return p.btn === 'drop' && J(p.dropLot) === J({ item: 'stone', n: 633 }); };
const C = client(LSRC), row = { item: 'fish', give: ['minnow'], remain: 1, filled: 0, qty: 1, rewItem: 'stone', take: 'stone', rewQty: 640, rewN: 640 };
{ const t = (n, k, c) => C.call('onbPayTxt', { rewItem: k, rewN: n }, W, c, (x) => KO[x]), A = '삯 돌 640개(2560 kg)는 한 번에 다 지고 다니기 어렵습니다.';
  const r = [t(640, 'stone', { kg: 5, cap: 25 }), t(4, 'stone', { kg: 15, cap: 25 }), t(4, 'stone', { kg: 5, cap: 25 }), t(4, 'stone', { kg: 60, cap: 25 }), t(10, 'stone', { kg: 0, cap: 45 })];
  ok(r[0] === A && r[1] === '삯 돌 4개(16 kg)까지 지면 짐이 25 kg을 넘어 걸음이 느려집니다.' && !r[2] && !r[3] && !r[4], '③ 한도보다 무거운 삯 · 짐 여유를 넘는 삯 · 넉넉하면(지게 포함) 없음 · 이미 넘은 짐에 가벼운 삯은 없음', J(r));
  C.X.myCarry = { kg: 5, cap: 25 }; const h = C.call('boardRowHtml', row, 0), nb = C.call('boardNbrHtml', [Object.assign({ vid: 2, name: '나', min: 3, ago: 0 }, row)]), lt = C.call('boardRowHtml', Object.assign({}, row, { rewN: 2 }), 0);
  const pl = C.call('onbCarryLine', C.I({ minnow: 5 }, { boards: (v) => (v === 1 ? { rows: [row] } : null) }), { deliver: true, qVid: 1, qItem: 'minnow', guide: [] });
  ok(h.indexOf(A) > 0 && nb.indexOf(A) > 0 && lt.indexOf('bp-heavy') < 0 && pl === `${A} 받으면 쓸 만큼만 지고 나머지는 내려놓으십시오.`, '③ 게시판 줄(제 마을 · 이웃) · 칸 밑 줄이 같은 글 · 가벼운 삯은 줄 없음', pl); }
{ const p = C.call('onbPayPack', C.I({ stone: 641, wood: 1 }), claim());
  ok(keepUse(C) && /짐 2567 kg · 가벼울 때 25 kg\)\. 쓸 만큼만 지고 나머지 돌 633개는 여기 내려놓으십시오/.test(C.txt(p)) && p.place === '어촌1' && C.call('onbCarryLine', C.I({ stone: 641, wood: 1 }), p) === '', '④ 집터 없음 — 터 값 돌 8개만 남기고 그 자리에 · 단추 · 밑줄은 겹쳐 말하지 않음', C.txt(p));
  const rest = { stage: 'rest', item: '쉬어 가기', guide: [''], target: null }, hI = C.I({ hide: 20 }), hp = C.call('onbPayPack', hI, rest), fI = C.I({ food: 100 }), fp = C.call('onbPayPack', fI, rest), hl = C.call('onbCarryLine', hI, hp), fl = C.call('onbCarryLine', fI, fp);
  ok(hp === rest && fp === rest && /나머지 가죽 16개는 집터나 상자에 내려놓으십시오\. 집터를 잡으면 거기 둘 수 있습니다/.test(hl) && /나머지 곡식 65개는/.test(fl) && !/버리/.test(hl + fl), '④ 가죽 · 곡식 삯은 버리라 하지 않고 짐 줄이 말함', `${hl} / ${fl}`);
  const lot = (d, on1) => ({ packLot: { x: me.x + d * 32, y: me.y, on: on1 } }), go = C.call('onbPayPack', C.I({ stone: 641 }, lot(100, false)), rest), at = C.call('onbPayPack', C.I({ food: 100 }, lot(0, true)), rest), eat = { stage: 'eat', body: 'hunger', item: '물가로 가기', guide: [''] }, ea = C.call('onbPayPack', C.I({ stone: 641 }, lot(100, false)), eat), bd = { stage: 'build', item: '내 집 짓기', guide: [''], target: null }, bo = C.call('onbPayPack', C.I({ stone: 641 }, lot(100, false)), bd);
  ok(!go.btn && go.target.x === me.x + 3200 && /^내 집터는 \S.*으로 100걸음입니다\. 짐이 무거워/.test(C.txt(go)) && /집터에 내려놓으십시오/.test(C.txt(go)) && at.btn === 'drop' && at.dropLot.item === 'food' && at.dropLot.n === 65 && /여기 내 집터에/.test(C.txt(at)) && ea === eat && bo === bd, '④ 집터가 있으면 집터로 · 닿으면 단추 · 배고픔 걸음 · 선 자리에서 짓는 걸음은 안 끊음', `${C.txt(go)} / ${C.txt(at)}`); }
{ const rest = { stage: 'rest', item: '쉬어 가기', guide: [''] }, same = (bag, p, o) => C.call('onbPayPack', C.I(bag, o), p) === p;
  ok([same({ stone: 6 }, rest), same({ stone: 6, wood: 8 }, rest), same({ stone: 641 }, { stage: 'quest', deliver: true, guide: [] }), same({ stone: 641 }, { stage: 'eat', btn: 'eat', guide: [] }), same({ stone: 641 }, { stage: 'quest', qItem: 'stone', guide: [] }), same({ stone: 641 }, null)].every(Boolean), '⑤ 가볍거나 한 더미가 혼자 한도를 안 넘거나 · 내는 걸음 · 단추 걸음 · 그 물건을 모으는 부탁 = 종전 칸 그대로'); }

console.log('\n미끼');
const s1 = LB.swap(rd('server/events.js'), 'rew: +(gU * rate + c.rew', 'rew: +(gU + c.rew'), s2 = LB.swap(LSRC, 'const keep = Math.max(use ? Math.ceil(+use[top.k] || 0) : 0,', 'const keep = Math.max(0,');
const r1 = unit(loadEvents(s1.src)); ok(s1.n === 1 && J(r1) === '[0,0]', '미끼 ㉠ 약속한 값을 안 곱함 → ① 빨강 — 바꾼 자리 1곳', J(r1));
ok(s2.n === 1 && !keepUse(client(s2.src)), '미끼 ㉡ 걸음에 쓸 몫을 안 남김 → ④ 빨강 — 바꾼 자리 1곳', String(s2.n));
const s3 = LB.swap(VSRC, 'rewQty: _rewN(r, r.rewQty), line', 'rewQty: r.rewQty, line'); ok(s3.n === 1 && J(viewRows(s3.src)) === '[116.363636,9,6,38,9]', '미끼 ㉢ 단위 수를 그대로 적음 → ⑥ 빨강 — 바꾼 자리 1곳', String(s3.n));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
