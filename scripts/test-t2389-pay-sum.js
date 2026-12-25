#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2389-pay-sum.js — 부탁을 한 번에 내든 나눠 내든 삯의 합이 같다 (T2389) ===
// ★왜 [지시 T2389] 삯을 납품마다 반올림해, 열 개에 삯 5 인 부탁을 하나씩 내면 10 을 받고(두 배) 여섯 개에 삯 1 이면 0 을 받았다.
//   ① 정산 함수 + 진짜 장부: 한 번에 = 하나씩 = 아무렇게나 쪼개서(삯 · 곳간 · 가방 · 다 채운 삯 = 약속한 삯) — 열량 없는 삯 · 곡식 · 낱개가 1 단위가 아닌 삯 · 열량대로 치는 부탁 · 몫이 있는 부탁
//   ② 도중에 받은 삯은 늘 그때까지 몫의 내림(먼저 더 주지 않음)
//   ③ 납품마다 DB 에 적고 제품이 되읽는 줄로 다시 걸어도 같음 · 옛 DB(끝수 칸 없음)를 열면 칸이 생기고, 일부 찬 옛 부탁의 남은 몫은 종전대로 round(남은 삯)
//   ④ 받은 만큼으로 닫힌 부탁은 끝수를 버림 · 마을이 못 갚아 거절하면 부탁 · 끝수 · 가방이 그대로 · 낱개가 안 차 줄 것이 없으면 빈 곳간이어도 받음
//   ⑤ 진짜 존: 납품 글의 받은 삯 · 쌓인 삯 · 게시판 줄의 남은 삯이 실제로 받는 것과 같음
//   ⑥ 칸(vm · 제품 글자): 「지금 낼 수 있고 먹을 것으로 갚는 부탁」의 삯 = 서버가 줄 삯
//   ⑦ 되돌림 `T2389_PAY_SUM=0` = 종전(납품마다 반올림)
// 미끼: ㉠ 끝수를 안 기억 → ① 빨강 · ㉡ 되읽을 때 끝수를 버림 → ③ 빨강 · ㉢ 닫힐 때 끝수를 안 버림 → ④ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2389'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39989)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });   // 마을 둘이면 넉넉하다(쉰하나면 거리 셈으로 띄우기만 더 오래)
delete process.env.T2389_PAY_SUM;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), VSRC = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify;
// 제품이 DB 줄을 장부 부탁으로 되읽는 식 그대로(`villages.js` 게시판 의뢰 복구)
const readBack = (src) => { const m = /state\.ledger\.loadRequest\(r\.vid, (\{[^}]*\})\)/.exec(src); if (!m) throw new Error('되읽는 줄 없음'); return new Function('r', `return (${m[1]});`); };

(async () => {
  { // 옛 DB — 끝수 칸이 없는 표에 줄 하나
    const old = new (require('node:sqlite').DatabaseSync)(TMP);
    old.exec("CREATE TABLE village_requests (zone TEXT NOT NULL, vid INTEGER NOT NULL, item TEXT NOT NULL, qty REAL NOT NULL, filled REAL NOT NULL DEFAULT 0, rew_item TEXT NOT NULL, rew_qty REAL NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (zone, vid, item)); INSERT INTO village_requests VALUES ('t2389old', 1, 'wood', 10, 3, 'stone', 5, 0)");
    old.close();
  }
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages, DB = require(path.join(ROOT, 'server/zone-local-db.js'));
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const M = SV.playerVillageDepositMap(), Z = 't2389', back = readBack(VSRC);

  // 한 부탁을 묶음(packs)대로 낸다
  const run = (E, s, packs, o = {}) => {
    let lg = E.createLedger({ depositMap: M }), rew = 0, bad = ''; const vil = { econ: { storage: { stone: 9e4, food: 9e4, rice: 9e4, salmon: 9e4, meat: 0 } } }, inv = {}, steps = [];
    lg.loadRequest(1, { item: s.item, qty: s.qty, filled: 0, rewItem: s.rew, rewQty: s.rq, day: 0 });
    for (const p of packs) {
      for (const k of Object.keys(p)) inv[k] = (inv[k] || 0) + p[k];
      const x = E.deliverToVillage({ ledger: lg, vil, vid: 1, inventory: inv, item: s.item, deposit: SV.playerVillageDeposit, t2276: { per: SV.t2081Per } });
      if (!x.ok) { bad = x.err; break; }
      rew += x.rewN; steps.push(rew);
      if (o.back && !x.done) { DB.upsertVillageRequest(Z, x.req); const w = DB.getVillageRequests(Z)[0]; DB.deleteVillageRequest(Z, 1, s.item); lg = E.createLedger({ depositMap: M }); lg.loadRequest(1, o.back(w)); }
    }
    const st = {}; for (const k of Object.keys(vil.econ.storage)) st[k] = +vil.econ.storage[k].toFixed(1);
    return { rew, bad, st, inv, steps };
  };
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const ones = (l) => l.flatMap(([it, n]) => Array.from({ length: n }, () => ({ [it]: 1 })));
  const chunks = (l) => { const u = l.flatMap(([it, n]) => Array(n).fill(it)), out = []; for (let i = 0; i < u.length;) { const n = 1 + Math.floor(rnd() * 4), p = {}; for (const it of u.slice(i, i + n)) p[it] = (p[it] || 0) + 1; out.push(p); i += n; } return out; };
  const S = [
    { item: 'wood', qty: 10, rew: 'stone', rq: 5, l: [['wood', 10]], full: 5 },
    { item: 'wood', qty: 6, rew: 'stone', rq: 1, l: [['wood', 6]], full: 1 },
    { item: 'wood', qty: 7, rew: 'stone', rq: 5, l: [['wood', 7]], full: 5 },
    { item: 'stone', qty: 3, rew: 'food', rq: 22, l: [['stone', 3]], full: 22 },
    { item: 'wood', qty: 12, rew: 'food', rq: 367, l: [['wood', 12]], full: 367 },
    { item: 'wood', qty: 10, rew: 'rice', rq: 7, l: [['wood', 10]], full: Math.floor(7 * K.DAY_KCAL / K.kcalOf('rice')) },
    { item: 'wood', qty: 9, rew: 'stone', rq: 5, l: [['wood', 5]] },
    { item: 'meat', qty: 20, rew: 'food', rq: 20, l: [['meat_raw', 11]] },
    { item: 'meat', qty: 3, rew: 'food', rq: 1, l: [['meat_game', 3]], full: 1 },   // 올려 세운 부탁(T2382) — 종전엔 하나씩이면 안 받았다
    { item: 'meat', qty: 20, rew: 'food', rq: 20, l: [['meat_game', 13]] },
    { item: 'cooked_food', qty: 40, rew: 'stone', rq: 130, l: [['grilled_anchovy', 54]] },
    { item: 'cooked_food', qty: 40, rew: 'food', rq: 40, l: [['grilled_crucian', 7], ['grilled_carp', 2]] },
  ];
  const name = (s) => `${s.l.map((x) => x.join(' ')).join('+')}/${s.qty}→${s.rew} ${s.rq}`;
  const same = (E, o) => S.map((s) => { const a = run(E, s, [Object.fromEntries(s.l)], o), rest = [run(E, s, ones(s.l), o), run(E, s, chunks(s.l), o), run(E, s, chunks(s.l), o)], key = (x) => J([x.rew, x.bad, x.st, x.inv]);
    return { s, a, b: rest[0], ok: !a.bad && a.rew > 0 && (s.full == null || a.rew === s.full) && rest.every((x) => key(x) === key(a)) }; });
  const show = (R) => (R.filter((x) => !x.ok).length ? R.filter((x) => !x.ok) : R).map((x) => `${name(x.s)}: ${x.a.rew}/${x.b.rew}${x.a.bad || x.b.bad}`).join(' · ');

  const R1 = same(Ev); ok(R1.every((x) => x.ok), `① 한 번에 = 하나씩 = 쪼개서 — 부탁 ${S.length}가지 · 다 채우면 약속한 삯`, show(R1));
  const p = run(Ev, S[0], ones(S[0].l)).steps, q = run(Ev, S[5], ones(S[5].l)).steps, one = K.kcalOf('rice') / K.DAY_KCAL;
  ok(J(p) === J([0, 1, 1, 2, 2, 3, 3, 4, 4, 5]) && q.every((x, i) => x === Math.floor(0.7 * (i + 1) / one + 1e-4)), '② 도중에 받은 삯 = 그때까지 몫의 내림', J(p));

  const R3 = same(Ev, { back }); ok(R3.every((x) => x.ok), '③ 납품마다 적고 되읽어도 같음', show(R3));
  const o0 = DB.getVillageRequests('t2389old')[0];
  const old = (packs) => { const lg = Ev.createLedger({ depositMap: M }), vl = { econ: { storage: { stone: 100 } } }, inv = {}; lg.loadRequest(1, back(o0)); let r = 0; for (const n of packs) { inv.wood = n; r += Ev.deliverToVillage({ ledger: lg, vil: vl, vid: 1, inventory: inv, item: 'wood', deposit: SV.playerVillageDeposit }).rewN; } return r; };
  const oa = [old([7]), old([1, 1, 1, 1, 1, 1, 1]), old([2, 5])];
  ok(o0 && o0.rew_due === null && o0.filled === 3 && oa.every((x) => x === Math.round(3.5)), '③ 옛 DB 를 열면 끝수 칸이 생기고, 일부 찬 옛 부탁(10 가운데 3)의 남은 삯은 종전대로 4 — 나눠 내도', J([o0, oa]));

  // ④ 닫힘 — 진짜 장부의 하루 재검증(갚을 것이 곳간에서 사라진 날)
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, src = SV.villageViewSrc(v.id);
  const got = []; let seq = 0;
  const man = (inv) => { const id = `t2389_${seq++}`; return { pid: id, playerId: id, id, name: '나무꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };
  const hang = (item, qty, rew, rq) => { clear(); sto.stone = 5000; sto.food = 5000; L.loadRequest(v.id, { item, qty, filled: 0, rewItem: rew, rewQty: rq, day: 0 }); };
  const rowOf = (item) => L.board(v.id).find((r) => r.item === item);
  const give = (p2, item, n) => { const n0 = got.length; p2.inventory[item] = (p2.inventory[item] || 0) + n; quiet(() => H.tryVillageDeliver(p2, v.id, item, n)); const g = got.slice(n0), b = g.filter((m) => m.type === 'village_board').pop(); return { txt: g.filter((m) => m.type === 'notice').map((m) => m.text).join(' | '), row: b && b.board.rows.find((r) => r.item === item) }; };
  const m0 = man({}); hang('wood', 10, 'stone', 5); give(m0, 'wood', 1); const due1 = rowOf('wood').due; sto.stone = 0;
  const no = give(m0, 'wood', 3), r4 = rowOf('wood');   // 몫 2 를 못 갚음
  ok(due1 === 0.5 && /갚을 것이 없습니다/.test(no.txt) && r4.filled === 1 && r4.due === 0.5 && m0.inventory.wood === 3, '④ 못 갚아 거절하면 부탁 · 끝수 · 가방 그대로', no.txt);
  hang('wood', 10, 'stone', 4); sto.stone = 0; m0.inventory.wood = 0; const z = give(m0, 'wood', 1);
  ok(rowOf('wood').filled === 1 && m0.inventory.wood === 0 && /쌓인 삯 0\.4/.test(z.txt), '④ 줄 낱개가 아직 없으면 빈 곳간이어도 받고 쌓음', z.txt);
  const closeIt = (E) => { const lg = E.createLedger({ depositMap: M, vidOf: (x) => (x === vil.econ ? 1 : null) }), inv = { wood: 1 }; sto.stone = 50; lg.loadRequest(1, { item: 'wood', qty: 10, filled: 0, rewItem: 'stone', rewQty: 4, day: 0 });
    const x = E.deliverToVillage({ ledger: lg, vil, vid: 1, inventory: inv, item: 'wood', deposit: SV.playerVillageDeposit }), d0 = x.req.due; x.req.fit = 'daily'; sto.stone = 0;   // 'daily' = 부족 래치와 상관없이 걸려 있는 부탁
    quiet(() => lg.scanDay(src.world, src.day + 1)); return { d0, qty: x.req.qty, filled: x.req.filled, due: x.req.due }; };
  const c5 = closeIt(Ev), closed = (c) => c.d0 === 0.4 && c.qty === 1 && c.filled === 1;
  ok(closed(c5) && c5.due == null, '④ 받은 만큼으로 닫힌 부탁은 끝수를 버림', J(c5));

  // ⑤
  const m1 = man({}); hang('wood', 10, 'stone', 5);
  const a1 = give(m1, 'wood', 1), a2 = give(m1, 'wood', 1), a3 = give(m1, 'wood', 1), left = a3.row, s0 = m1.inventory.stone, a4 = give(m1, 'wood', 7);
  ok(!/삯으로/.test(a1.txt) && /쌓인 삯 0\.5 — 1이 되면 받습니다/.test(a1.txt) && /삯으로 \S+ 1을/.test(a2.txt) && !/쌓인 삯/.test(a2.txt), '⑤ 납품 글: 받은 삯 · 쌓인 삯', `${a1.txt} / ${a2.txt}`);
  ok(a1.row.rewN === 5 && a2.row.rewN === 4 && left.rewN === 4 && /7개를 가져오면 \S+ 4개로/.test(left.line) && m1.inventory.stone - s0 === left.rewN && m1.inventory.stone === 5 && !(a4.row && a4.row.remain > 0), '⑤ 게시판 줄의 삯 = 남은 몫을 다 채우고 실제로 받은 삯', `${left.line} → ${m1.inventory.stone - s0}`);

  // ⑥
  const X = {}; vm.createContext(X); { const i = LSRC.indexOf('function onbBoardFoodPick('); vm.runInContext(LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3), X); }
  const bad6 = []; for (const [qty, rq] of [[10, 5], [6, 1], [3, 22], [12, 7]]) for (let n = 1; n < qty; n++) { const m2 = man({}); hang('wood', qty, 'food', rq); let row = give(m2, 'wood', 1).row; const f0 = m2.inventory.food || 0; X.B = { vid: 1, rows: [Object.assign({}, row, { give: ['wood'] })] }; X.G = { wood: n };
    const say = vm.runInContext('onbBoardFoodPick(B, { food: { hunger: 30 } }, G)', X); give(m2, 'wood', n); const real = (m2.inventory.food || 0) - f0; if ((say ? say.rewN : 0) !== real) bad6.push([qty, rq, n, say && say.rewN, real]); }
  ok(!bad6.length, '⑥ 칸이 셈한 삯 = 서버가 준 삯(하나 낸 뒤 1 ~ 나머지 전부)', J(bad6.slice(0, 4)));

  // ⑦
  process.env.T2389_PAY_SUM = '0'; const o1 = run(Ev, S[0], ones(S[0].l)), o2 = run(Ev, S[1], ones(S[1].l)), o3 = run(Ev, S[0], [{ wood: 10 }]); hang('wood', 10, 'stone', 5); const o4 = give(man({}), 'wood', 1); delete process.env.T2389_PAY_SUM;
  ok(o1.rew === 10 && o2.rew === 0 && o3.rew === 5 && !('due' in o4.row) && !('rewLeft' in o4.row) && !/쌓인 삯/.test(o4.txt), '⑦ 되돌림 = 종전(하나씩 10 · 0 · 한 번에 5 · 새 칸 없음)', J([o1.rew, o2.rew, o3.rew]));

  console.log('\n미끼');
  const b1 = LB.swap(ESRC, 'if (pay && c.req) _dueSet(c.req, pay.due);', ''), b1r = same(loadEvents(b1.src));
  ok(b1.n === 1 && b1r.some((x) => !x.ok) && b1r.every((x) => !x.a.bad && x.a.rew > 0), '미끼 ㉠ 끝수를 안 기억 → ① 빨강 — 바꾼 자리 1곳', show(b1r).slice(0, 90));
  const b2 = LB.swap(VSRC, ', due: r.rew_due })', ' })'), b2r = same(Ev, { back: readBack(b2.src) });
  ok(b2.n === 1 && b2r.some((x) => !x.ok) && b2r.every((x) => !x.a.bad && x.a.rew > 0), '미끼 ㉡ 되읽을 때 끝수를 버림 → ③ 빨강 — 바꾼 자리 1곳', show(b2r).slice(0, 90));
  const b3 = LB.swap(ESRC, 'req.qty = req.filled; delete req.due;', 'req.qty = req.filled;'), b3r = closeIt(loadEvents(b3.src));
  ok(b3.n === 1 && closed(b3r) && b3r.due === 0.4, '미끼 ㉢ 닫힐 때 끝수를 안 버림 → ④ 빨강 — 바꾼 자리 1곳', J(b3r));
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
