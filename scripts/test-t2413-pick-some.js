#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2413-pick-some.js — 땅의 더미에서 몇 개만 줍는다 (T2413) ===
// ★왜 [지시 T2413 · 보고/T2411 5절] 줍기가 더미째뿐이라, 집터의 곡식 25개에서 한 끼를 꺼내려면 40 kg 을 들었다가 21개를 도로 내려놓았다.
// 진짜 존(아이 · 마을 없는 새 세계 · 진짜 쪽지 처리 `handlePlayerInput`):
//   ① 25개에서 3개 — 오래된 묶음부터 셋 · 남은 22개는 자리 · 놓은 때 · 꼬리표 · 묵은 정도 그대로 · 무게 합 그대로 · 남은 더미째를 이어 주우면 25개
//   ② 낱개 무게가 다른 더미(물고기) — 주운 것의 무게가 제 무게 그대로 · 남은 것도 그대로
//   ③ 0 · 음수 · 0.5 · 글자 · null = 안 줍고 말함 · 더미보다 많이 = 더미째 · 멀면 안 됨 · 남의 집터 더미도 더미째와 같은 규칙
//   ④ 저장 행이 줍는 그 자리에서 22 로 바뀐다(다음 쓸기 앞에 꺼져도 주운 몫이 바닥에 또 안 뜸)
//   ⑤ 여러 더미 — 앞에서부터 그 수만큼 · 수가 없으면 종전대로 다
// 클라(vm · 제품 글자):
//   ⑥ 칸 — 한 끼 몫만(허기 32 → 둘 · 80 → 하나 · 10 → 셋) · 짐 한도까지 · 적어도 하나 · 앞의 안 성한 것은 건너뛸 만큼 더 · 단추가 그 수를 보냄
//   ⑦ 도로 내려놓으라는 줄은 손으로 더미째 주운 손님에게만 · 단추로 몇 개만 주웠으면 없음
//   ⑧ 가방 창 바닥 칸 — 1 · 10 · 전부 · 끌기 = 종전 쪽지 바이트 그대로 · Shift 끌기 = 10개 · 바닥 → 상자도 그 수
// 미끼: ㉠ 저장 행을 안 고침 → ④ · ㉡ 한 끼 몫에서 짐 한도를 안 봄 → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), { spawn } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
const ZB = { norow: ['if (rest) _t2413Row(rest);', 'if (rest) ;'] };

if (process.env.T2413_CHILD) {
  const mode = process.env.T2413_CHILD, TMP = path.join(require('./lib-tmp').dir('t2413'), `w-${mode}-${process.pid}.db`);
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(46131)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', LATENCY_MS: '0', FISH_TICK_MS: '999000' });
  let baitN = 0;
  const M = require('module'), c0 = M.prototype._compile, zf = path.join(ROOT, 'server', 'zone.js');   // 존 글자 끝에 함수를 내는 줄만 더한다(제품 0줄)
  M.prototype._compile = function (src, f) { if (f === zf) { if (ZB[mode]) { const r = LB.swap(src, ZB[mode][0], ZB[mode][1]); baitN = r.n; src = r.src; }
    src += '\nmodule.exports.__t2413 = { msg: handlePlayerInput, claims, groundItems, flush: _t2224Flush, restore: _t2224Restore, table: _t2224Table, tag: _t2224Tag, day: zoneGameDay, kg: (k) => Weights.kgOfOrDefault(k) };\n'; } return c0.call(this, src, f); };
  console.log = console.warn = console.error = () => {};
  const T = require(zf).__t2413, G = T.groundItems, at = { x: 32016, y: 32016 }, day = T.day(), say = [];
  const man = (id, x, y) => ({ pid: id, playerId: id, name: id, ws: { readyState: 1, send: (s) => { const m = JSON.parse(s); if (m.type === 'notice') say.push(m.text); } }, x, y, floor: 0, inventory: {}, lots: {}, equipment: [], equipSlots: {}, toolItems: [], oreCarry: {}, oreLedger: {}, craftSkill: {}, hunger: 40, thirst: 100, hp: 60, maxHp: 100, persistent: false });
  const claim = (id, who, x, y) => T.claims.set(id, { id, kind: 'personal', ownerPid: who, ownerName: who, x: x - 48, y: y - 48, w: 96, h: 96, state: 'active' });
  let gn = 0; const W = T.kg('food');
  const pile = (o) => { const id = `t${++gn}`, g = Object.assign({ id, x: at.x, y: at.y, item: 'food', count: 25, droppedAt: 12345 }, o); if (g.item === 'food' && g.kg == null) g.kg = +(W * g.count).toFixed(3); G.set(id, g); T.tag(g); return g; };
  const lot = (n, e, d) => ({ d: day - (d || 0), n, e, t: day, m: 1, w: 0 }), LOTS = () => [lot(5, 2, 4), lot(20, 0, 0)];
  const go = (p, m) => T.msg(p, J(Object.assign({ type: 'pickup_item' }, m))), lotsOf = (p, k) => (p.lots[k] || []).map((l) => [day - l.d, l.n]);
  const o = { baitN }; claim('c1', 'anon_me', at.x, at.y); claim('c2', 'anon_other', at.x + 960, at.y);
  try {
    { const p = man('anon_me', at.x, at.y), g = pile({ lots: LOTS() }), kg = g.kg; say.length = 0; go(p, { giId: g.id, amount: 3 });
      const r = G.get(g.id); o.a = { inv: p.inventory.food, lots: lotsOf(p, 'food'), say: say.join('|'), left: r && [r.count, r.x === at.x && r.y === at.y, r.droppedAt, r._t2224C, r.lots.map((l) => [day - l.d, l.n, l.e, l.t === day]), Math.abs(r.kg - (kg - 3 * W)) < 1e-3], led: !!(p.kgLedger && p.kgLedger.food) };
      go(p, { giId: g.id }); o.a.all = [p.inventory.food, G.has(g.id), lotsOf(p, 'food').reduce((s, l) => s + l[1], 0), !!(p.kgLedger && p.kgLedger.food)]; }
    { const p = man('anon_me', at.x, at.y), g = pile({ item: 'fish', count: 3, kg: 6.2, led: [{ kg: 2.5 }, { kg: 0.7 }, { kg: 3 }] }); go(p, { giId: g.id, amount: 2 });
      const r = G.get(g.id); o.b = [p.inventory.fish, ((p.kgLedger || {}).fish || []).map((e) => e.kg), r && r.count, r && r.led, r && r.kg]; }
    { const g = pile({ lots: LOTS() }), p = man('anon_me', at.x, at.y); say.length = 0; for (const v of [0, -3, 0.5, 'x', null]) go(p, { giId: g.id, amount: v }); o.c = { none: [p.inventory.food || 0, (G.get(g.id) || {}).count, say.length] };
      p.x = at.x + 200; go(p, { giId: g.id, amount: 2 }); o.c.far = [p.inventory.food || 0, (G.get(g.id) || {}).count]; p.x = at.x; go(p, { giId: g.id, amount: 99 }); o.c.over = [p.inventory.food, G.has(g.id)];
      const q = man('anon_me', at.x + 960, at.y), h = pile({ x: at.x + 960, lots: LOTS() }); go(q, { giId: h.id, amount: 2 }); o.c.other = [q.inventory.food, (G.get(h.id) || {}).count]; G.clear(); }
    { const p = man('anon_me', at.x, at.y), g = pile({ lots: LOTS() }); T.flush(); const row = () => T.table().all.all().map((r) => JSON.parse(r.j).count); const r0 = row(); go(p, { giId: g.id, amount: 3 }); o.d = [r0, row()];
      G.clear(); T.restore(); o.d.push([...G.values()].map((x) => [x.count, x.lots.map((l) => l.n)])); G.clear(); }
    { const p = man('anon_me', at.x, at.y), a = pile({ count: 5 }), b = pile({ count: 5 }); go(p, { giIds: [a.id, b.id], amount: 7 }); o.e = [p.inventory.food, G.has(a.id), (G.get(b.id) || {}).count];
      const c = pile({ count: 4 }); go(p, { giIds: [b.id, c.id] }); o.e.push(p.inventory.food, G.size); }
  } catch (e) { o.err = String(e && e.stack).slice(0, 500); }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.stdout.write('@@' + J(o) + '\n'); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const run = (mode) => new Promise((res) => {
  const c = spawn(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: Object.assign({}, process.env, { T2413_CHILD: mode }) }); let o = '', e = '';
  c.stdout.on('data', (b) => { o += b; }); c.stderr.on('data', (b) => { e += b; });
  c.on('close', () => { const l = o.split('\n').find((x) => x.startsWith('@@')); res(l ? JSON.parse(l.slice(2)) : { err: e.slice(-400) || '답 없음' }); });
});
const LSRC = rd('public/client/70-lobby.js'), SIDE = rd('public/client/51-s-side.js'), cut = (s, a, b) => { const i = s.indexOf(a); return i < 0 ? '' : s.slice(i, s.indexOf(b, i) + b.length); };
const VVJ = cut(rd('public/client/52-v-village-view.js'), 'function vvJosa(', '\n}\n'), DW = require(path.join(ROOT, 'public/dir-word.js'));

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, sent = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: me,
    setTimeout: (f) => f(), showNotice() {}, localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(JSON.parse(J(m))), myPlayerId: 'me', foodEffects: { food: { hunger: 50 } }, CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X);
  vm.runInContext(cut(SIDE, 'function groundPickNs(', '\n') + cut(SIDE, 'function ulDragAmount(', '\n  }\n') + cut(SIDE, 'function ulSend(', '\n  }\n'), X);
  const A = (o) => Object.assign({ kind: 'stash', ok: true, place: 'lot', res: 'food', n: 25, f: 0.9, skip: 0, gid: 'g1', r: 80, x: me.x, y: me.y, gx: me.x + 16, gy: me.y, steps: 1, dir: '동쪽', around: false }, o);
  const go = (o) => { const st = o.st === undefined ? 2 : o.st;
    X.__I = Object.assign({ state: { vid: 1, contrib: 0, need: 3 }, greet: { vid: 1, lines: ['', '', ''], quest: null }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ({ food: '곡식' }[k] || k), words: DW.dirWord, wordsCell: 32, wordsNear: 10, toolCfg: { bare: {} }, recipes: {}, bldRecipes: {}, cookRecipes: {},
      foodFx: { food: { hunger: 50 } }, weights: { food: 1.6 }, bodyNeed: { thirst: 0, hunger: st, cold: 0 }, hunger: o.H, fed: true, bag: o.bag || {}, nearRes: () => null, boardFood: () => null, tools: [], day: true, homeOwn: true, vvOpenFor: 1, lineCut: () => false, reach: () => null, carry: o.carry || { kg: 5, cap: 25, mv: 1 }, stash: () => o.a || A() }, o.I || {});
    CLK.t += 1000; return vm.runInContext('onbNextPlan(__I)', X) || {}; };
  const B = (o) => { const p = go(o); return { i: p.item, btn: p.btn || null, lab: p.btnLabel, lot: p.stashLot || p.dropLot || null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; }, n = (o) => (B(o).lot || {}).n;
  const press = (p) => { sent.length = 0; X.__p = p; vm.runInContext('onbNextPress(__p.btn, __p.lot)', X); return J(sent); }, r = {};
  r.meal = B({ H: 32 }); r.press = press(r.meal);
  r.ns = [n({ H: 32 }), n({ H: 80, st: 0 }), n({ H: 10 }), n({ H: 32, a: A({ n: 1 }) }), n({ H: 32, a: A({ skip: 5 }) })];
  r.cap = [n({ H: 10, carry: { kg: 21.7, cap: 25, mv: 1 } }), n({ H: 10, carry: { kg: 40, cap: 25, mv: 0.6 } })];
  // ⑦ 손으로 주움 ↔ 단추
  const c = { claims: new Map([['c', { ownerPid: 'me', kind: 'personal', x: 32000, y: 32000, w: 96, h: 96 }], ['o', { ownerPid: 'you', kind: 'personal', x: 33000, y: 32000, w: 96, h: 96 }]]), groundItems: new Map([['g1', { id: 'g1', x: 32016, y: 32016, item: 'food', count: 25 }], ['g2', { id: 'g2', x: 33016, y: 32016, item: 'food', count: 25 }]]), buildings: new Map(), meta: {} };
  X.conns.set('z', c); const took = () => vm.runInContext('onbStashTook', X), set0 = () => vm.runInContext('onbStashTook = null', X);
  const back = (k) => B({ st: 0, H: 80, bag: { food: 24 }, I: { stashTook: k, packLot: { x: me.x, y: me.y, on: true } }, carry: { kg: 40, cap: 25, mv: 0.6 } });
  const UL = (d, tgt, n) => { sent.length = 0; set0(); X.__d = d; X.__a = [tgt, n]; vm.runInContext('ulSend(__d, __a[0], __a[1])', X); return [J(sent), took()]; };
  set0(); press(r.meal); r.btnTook = took(); const D = { kind: 'ground', item: 'food', giIds: ['g1'], n: 25 };
  r.all = UL(D, 'mine', null); r.ten = UL(D, 'mine', vm.runInContext('ulDragAmount({ shiftKey: true })', X)); r.over = UL(D, 'mine', 99)[0]; r.otherLot = UL(Object.assign({}, D, { giIds: ['g2'] }), 'mine', null)[1];
  r.box = [UL(D, 'b9', null)[0], UL(D, 'b9', 10)[0]]; r.pick = J([1, 2, 10, 25].map((k) => vm.runInContext(`groundPickNs(${k})`, X)));
  r.back = [back(r.all[1]), back(r.btnTook).i];
  return r;
}
const T = {
  d: (o) => J(o.d) === '[[25],[22],[[22,[2,20]]]]',
  meal: (r) => J(r.ns) === '[2,1,3,1,7]' && J(r.cap) === '[2,1]',
};
const safe = (src) => { try { return client(src); } catch (e) { return { err: String(e && e.message) }; } };
(async () => {
  const [Z, Z1] = await Promise.all(['on', 'norow'].map(run)), R = safe(LSRC), a = Z.a || {}, c = Z.c || {}, g = (R.meal || {}).t || '';
  ok(!Z.err && a.inv === 3 && J(a.lots) === '[[4,3]]' && J(a.left) === '[22,true,12345,"c1",[[4,2,2,true],[0,20,0,true]],true]' && /곡식 3개를 주웠습니다\(바닥에 22개 남음\)/.test(a.say) && !a.led, '① 25개에서 셋 — 오래된 묶음부터 · 남은 22개의 자리 · 놓은 때 · 꼬리표 · 묵은 정도 · 무게 그대로', Z.err || J(a));
  ok(J(a.all) === '[25,false,25,false]', '① 남은 더미째를 이어 주우면 25개 · 더미 없음', J(a.all));
  ok(J(Z.b) === '[2,[2.5,0.7],1,[{"kg":3}],3]', '② 낱개 무게가 다른 더미 — 주운 둘도 남은 하나도 제 무게', J(Z.b));
  ok(J(c.none) === '[0,25,5]' && J(c.far) === '[0,25]' && J(c.over) === '[25,false]' && J(c.other) === '[2,23]', '③ 0 · 음수 · 0.5 · 글자 · null = 안 주움 · 멀면 안 됨 · 더 많이 = 더미째 · 남의 집터 더미는 종전 규칙', J(c));
  ok(T.d(Z), '④ 저장 행이 그 자리에서 22 로 · 되살려도 22', J(Z.d));
  ok(J(Z.e) === '[7,false,3,14,0]', '⑤ 두 더미(5 · 5)에서 일곱 = 앞 다섯 + 뒤 둘 · 수가 없으면 다', J(Z.e));
  ok(!R.err && /먹을 만큼 2개만 주우십시오\. 아래 「곡식 2개 줍기」 단추/.test(g) && !/더미째|도로/.test(g) && R.meal.lab === '곡식 2개 줍기' && R.press === J([{ type: 'pickup_item', giId: 'g1', amount: 2 }]), '⑥ 칸 — 한 끼 몫만 · 단추가 그 수를 보냄', R.err || g);
  ok(!R.err && T.meal(R), '⑥ 허기 32 → 둘 · 80 → 하나 · 10 → 셋 · 더미에 하나뿐 → 하나 · 안 성한 다섯이 앞이면 일곱 · 짐 자리 3.3 kg → 둘 · 넘쳤으면 하나', J([R.ns, R.cap]));
  ok(!R.err && R.btnTook === null && R.all[1] === 'food' && R.ten[1] === null && R.otherLot === null && R.back[0].i === '남은 것 내려놓기' && R.back[0].lot.n === 21 && R.back[1] !== '남은 것 내려놓기', '⑦ 도로 내려놓기 줄은 제 집터 더미째를 손으로 주웠을 때만', J([R.btnTook, R.all && R.all[1], R.back]));
  ok(!R.err && R.all[0] === J([{ type: 'pickup_item', giIds: ['g1'] }]) && R.over === R.all[0] && R.ten[0] === J([{ type: 'pickup_item', giIds: ['g1'], amount: 10 }]) && R.pick === '[[],[1],[1],[1,10]]'
    && R.box[0] === J([{ type: 'pickup_item', giIds: ['g1'] }, { type: 'chest_put', buildingId: 'b9', item: 'food', amount: 25 }]) && R.box[1] === J([{ type: 'pickup_item', giIds: ['g1'], amount: 10 }, { type: 'chest_put', buildingId: 'b9', item: 'food', amount: 10 }]), '⑧ 끌기 = 종전 쪽지 그대로 · Shift 끌기 = 10개 · 메뉴 1 · 10 · 바닥 → 상자도 그 수', J([R.ten, R.box, R.pick]));

  console.log('\n미끼');
  ok(Z1.baitN === 1 && !Z1.err && !T.d(Z1) && Z1.d && Z1.d[1][0] === 25, '미끼 ㉠ 저장 행을 안 고침 → ④ 빨강 — 바꾼 자리 1곳', Z1.err || J(Z1.d));
  const s = LB.swap(LSRC, 'if (C && C.cap > 0 && C.kg >= 0 && w > 0) n = Math.min(', 'if (false) n = Math.min('), b2 = s.n === 1 ? safe(s.src) : {};
  ok(s.n === 1 && !b2.err && !T.meal(b2) && J(b2.ns) === J(R.ns), '미끼 ㉡ 짐 한도를 안 봄 → ⑥ 빨강 — 바꾼 자리 1곳', J(b2.cap));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
