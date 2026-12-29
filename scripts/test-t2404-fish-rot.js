#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2404-fish-rot.js — 낚은 날 물고기는 다 상한다 · 뒤 묶음이 상한 짐은 성한 것까지만 삯 (T2404) ===
// ★왜 [지시 T2404] 붕어 · 메기 … 민물 아홉 종이 로트가 아니라 영영 안 상했고, 부탁 문은 앞 묶음만 봐 성한 다섯 · 상한 다섯에 열 개 삯을 다 줬다.
// ★손잡이 `T2404_FISH_LOT` 는 켬 기본(재민 판정 140 · T2446) — 이 프로세스는 손잡이 없는 제품 기본, 아이 프로세스가 끔 팔('0')을 같은 존 함수로 본다.
// 진짜 존(새 세계 · 이 프로세스 안):
//   ① 낚시 어종 전부가 로트이고 보관일이 잉어와 같은 줄(잡어 `fish` 는 제 줄) · 며칠 지나면 상하고 부탁 문이 거절
//   ② 레코드 없이 있던 옛 가방 · 옛 상자의 붕어는 처음 볼 때 갓 얻은 것(한꺼번에 안 상함)
//   ③ 앞 다섯 성함 · 뒤 다섯 상함 열 개 → 부탁은 다섯 몫만 · 상한 다섯은 가방에 그대로 · 곳간 = 성한 다섯만 냈을 때 · 그 말을 함 · 거래소 · 기부 문은 종전 답
//   ④ 한 번에 · 하나씩 · 둘씩 내도 받은 수 · 삯 · 곳간이 같음(성함 · 상함 · 성함으로 끼어 있어도)   ⑤ 남은 몫 · 달라는 수가 적으면 그만큼 · 다 성하면 종전과 같음
//   ⑥ 되돌림 `T2404_SOUND=0` · 어종 손잡이 없음 · 빈 값 · '1' = 민물 아홉도 로트 · '0' 만 종전대로 로트 아님   ⑦ 「지금 할 일」 칸도 성한 것까지만 센다(vm · 제품 글자)
//   ⑧ 끔 팔: 민물 아홉만 종전(묶음 없음 · 안 상함 · 열 마리 다 받음) · 잉어와 뒤 묶음 삯(켬 기본)은 켬 팔과 같음
// 미끼: ㉠ 어종을 로트에 싣는 줄을 뺌 → ① 빨강 · ㉡ 정산이 성한 수로 안 자름 → ③ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js'), LF = path.join(ROOT, 'server', 'lots.js');
const OFF = process.env.T2404_ARM === 'off';   // 아이 = 끔 팔
const TMP = path.join(require('./lib-tmp').dir('t2404'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39987)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
delete process.env.T2404_SOUND; if (OFF) process.env.T2404_FISH_LOT = '0'; else delete process.env.T2404_FISH_LOT;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(LF, 'utf8'), CSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const load = (file, src) => { const m = new Module(file, module); m.filename = file; m.paths = module.paths; m._compile(src, file); return m.exports; };
const J = JSON.stringify, near = (a, b) => Math.abs(a - b) < 2e-3;

(async () => {
  const offArm = OFF ? null : new Promise((done) => { let o = ''; const c = require('child_process').spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2404_ARM: 'off', T2404_FISH_LOT: '0' }), stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.on('data', (d) => { o += d; }); c.stderr.resume(); c.on('close', () => { const m = /^OFF (.+)$/m.exec(o); done(m ? JSON.parse(m[1]) : null); }); });
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), GL = require(path.join(ROOT, 'server/granary-lots.js')), Sp = require(path.join(ROOT, 'server/spoil.js')), FISH = require(path.join(ROOT, 'server/fishing.js')).FISH_ITEMS, C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, D = L.deliverable, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, M = SV.playerVillageDepositMap(), got = [], today = H.zoneGameDay();
  let seq = 0;
  const man = (inv) => { const id = `t2404_${seq++}`; return { pid: id, playerId: id, id, name: '손님', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const run = (f) => { const n = got.length; quiet(f); return got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' | '); };
  // 묶음 여럿을 든 사람 — [[개수, 신선도], …] 오래된 것부터
  const bagOf = (it, rows) => { const p = man({ [it]: rows.reduce((a, r) => a + r[0], 0) }); H.Lots.reconcile(p, it, p.inventory, today); const A = H.Lots.of(p, it), b = Object.assign({}, A[0]); A.length = 0; rows.forEach(([n, f], i) => A.push(Object.assign({}, b, { n, k: b.k - rows.length + i, e: (1 - f) * Sp.shelfOf(it) }))); return p; };
  const s0 = Object.assign({}, sto);
  const hang = (res, o) => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); for (const k of Object.keys(sto)) sto[k] = s0[k] || 0; sto[res] = 0; sto.stone = 5000; quiet(() => GL.sync([vil.econ])); if (o) L.loadRequest(v.id, Object.assign({ item: res, qty: 1000, filled: 0, rewItem: 'stone', rewQty: 4000, day: 0 }, o)); };
  const del = (p, res, want) => run(() => H.tryVillageDeliver(p, v.id, res, want));
  const bad = (p, it) => H.Lots.of(p, it).filter((r) => !(Sp.freshnessOf(it, Sp.exposureOf(r, today)) > 0)).reduce((a, r) => a + r.n, 0);

  // ⑧ 의 끔 팔(아이) — 재고 한 줄로 넘긴다
  if (OFF) {
    const p = man({ crucian: 7 }); H.Lots.reconcile(p, 'crucian', p.inventory, today);
    const deal = (it, rows) => { hang(M[it], {}); const n = rows.reduce((a, r) => a + r[0], 0), q = H.Lots.isLot(it) ? bagOf(it, rows) : man({ [it]: n }); del(q, M[it]); return [q.inventory[it], q.inventory.stone || 0]; };
    console.log('OFF ' + J({ noLot: FISH.filter((k) => !H.Lots.isLot(k)), recs: H.Lots.of(p, 'crucian').length, crucian: deal('crucian', [[5, 0.8], [5, 0]]), carp: deal('carp', [[5, 0.8], [5, 0]]), meat: deal('meat_raw', [[5, 0.8], [5, 0]]) }));
    for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
    process.exit(0);
  }

  // ①
  const RAW = FISH.filter((k) => k !== 'fish'), noLot = (X) => FISH.filter((k) => !X.isLot(k));
  ok(RAW.length > 20 && RAW.includes('crucian') && RAW.includes('catfish') && !noLot(H.Lots).length && RAW.every((k) => Sp.shelfOf(k) === Sp.shelfOf('carp')), '① 낚시 어종이 다 로트 · 보관일은 잉어와 같은 줄', `${FISH.length}종 · 빠진 것 ${J(noLot(H.Lots))} · ${Sp.shelfOf('crucian')}일`);
  const rot = RAW.filter((k) => M[k] === 'fish').filter((k) => { hang('fish', {}); const p = bagOf(k, [[4, 0]]), t = del(p, 'fish'); return !(p.inventory[k] === 4 && !p.inventory.stone && /4개가 상했습니다/.test(t)); });
  ok(!rot.length, '① 다 상한 것은 부탁 문이 안 받음', `어긋난 종 ${J(rot)}`);

  // ②
  const p2 = man({ crucian: 7, loach: 3 }); for (const k of ['crucian', 'loach']) H.Lots.reconcile(p2, k, p2.inventory, today);
  const age = (p, k, d) => H.Lots.of(p, k).map((r) => Sp.freshnessOf(k, Sp.exposureOf(r, today + d)));
  ok(['crucian', 'loach'].every((k) => age(p2, k, 0).length === 1 && age(p2, k, 0)[0] === 1 && age(p2, k, 1)[0] > 0.6), '② 옛 가방의 붕어 · 미꾸라지는 처음 볼 때 갓 얻은 것', J([age(p2, 'crucian', 0), age(p2, 'crucian', 1)]));
  const p3 = man({}), box = { id: 't2404box', dbId: -1, type: 'chest', x: p3.x, y: p3.y, floor: 0, ownerId: p3.playerId, ownerName: '손님', data: { crucian: 6 } };
  H.buildings.set(box.id, box); const cl = console.log; console.log = () => {}; try { await H.tryChestTake(p3, box.id, 'crucian', 6); } finally { console.log = cl; H.buildings.delete(box.id); }
  H.Lots.reconcile(p3, 'crucian', p3.inventory, today);
  ok(p3.inventory.crucian === 6 && age(p3, 'crucian', 0).every((f) => f === 1), '② 옛 상자(묶음 칸 없음)의 붕어를 꺼내면 갓 얻은 것', J([p3.inventory.crucian, age(p3, 'crucian', 0)]));

  // ③
  const PAIR = [['meat', 'meat_raw'], ['fruit', 'berry'], ['fish', 'carp'], ['fish', 'crucian'], ['meat_game', 'meat_game']];
  const tail = PAIR.filter(([res, it]) => {
    const o = { rewQty: 40000 };   // ★[T2420] 하나에 돌 40 — 삯이 곳간 단위만큼이라 붕어 다섯(0.24 단위)도 삯이 나오게
    hang(res, o); const g = bagOf(it, [[5, 0.8]]); del(g, res); const u = sto[res], st = g.inventory.stone;
    hang(res, o); const p = bagOf(it, [[5, 0.8], [5, 0]]), t = del(p, res);
    return !(st > 0 && u > 0 && p.inventory[it] === 5 && near(bad(p, it), 5) && p.inventory.stone === st && near(sto[res], u) && /가방의 상한 .+ 받지 않습니다/.test(t) && !/돌려받았습니다/.test(t));
  });
  ok(!tail.length, '③ 앞 다섯 성함 · 뒤 다섯 상함 → 성한 다섯만 냈을 때와 삯 · 곳간이 같고 상한 다섯은 가방에', `${PAIR.length}짝 · 어긋난 짝 ${J(tail)}`);
  hang('meat', null); const px = bagOf('meat_raw', [[5, 0.8], [5, 0]]); run(() => H.tryVillageTradeExec(px, v.id, M.meat_raw || 'meat_raw', 'stone', 10)); const pd = bagOf('meat_raw', [[5, 0.8], [5, 0]]); run(() => H.tryVillageDonate(pd, v.id, { meat_raw: 10 }));
  ok(px.inventory.meat_raw === 0 && px.inventory.stone > 0 && pd.inventory.meat_raw === 0, '③ 거래소 · 기부 문은 종전 답 그대로', J([px.inventory, pd.inventory]));

  // ④
  const split = (rows, step) => { hang('meat', { qty: 30, rewQty: 45 }); const p = bagOf('meat_raw', rows); let t = ''; for (let i = 0; i < 20; i++) { const n = p.inventory.meat_raw; t = del(p, 'meat', step && Math.min(step, n)); if (p.inventory.meat_raw === n) break; } return [p.inventory.meat_raw, p.inventory.stone || 0, +sto.meat.toFixed(3), /상했습니다/.test(t)]; };
  const ways = [[[5, 0.8], [5, 0]], [[3, 0.9], [2, 0], [4, 1]]].map((rows) => [undefined, 1, 2].map((s) => split(rows, s)));
  ok(ways.every((w) => w.every((x) => J(x) === J(w[0]))) && ways[0][0][0] === 5 && ways.every((w) => w[0][1] === Math.floor(1.5 * w[0][2] + 1e-4) && w[0][1] > 0) && ways[1][0][0] === 6, '④ 한 번에 · 하나씩 · 둘씩 — 받은 수 · 삯 · 곳간이 같음', J(ways));

  // ⑤
  const pay = (n) => Math.floor(4 * K.econUnitsOf('meat_raw', 1) * n + 1e-4);   // ★[T2420] 하나에 돌 4 · 곳간 단위(성한 만큼)만큼
  hang('meat', { qty: 3, rewQty: 12 }); const p5 = bagOf('meat_raw', [[5, 0.8], [5, 0]]); const t5 = del(p5, 'meat');
  hang('meat', {}); const p6 = bagOf('meat_raw', [[5, 0.8], [5, 0]]); const t6 = del(p6, 'meat', 4);
  hang('meat', {}); const p7 = bagOf('meat_raw', [[5, 0.8], [5, 0.4]]); const t7 = del(p7, 'meat'), t8 = del(bagOf('meat_raw', [[5, 0.8], [5, 0]]), 'meat', 11);
  ok(p5.inventory.meat_raw === 7 && p5.inventory.stone === pay(3 * 0.8) && p6.inventory.meat_raw === 6 && p6.inventory.stone === pay(4 * 0.8) && p7.inventory.meat_raw === 0 && p7.inventory.stone === pay(5 * 0.8 + 5 * 0.4) && !/상한/.test(t5 + t6 + t7) && /그만큼 갖고 있지 않습니다/.test(t8), '⑤ 남은 몫 셋 · 달라는 넷은 그만큼 · 다 성하면 열 개 삯 · 가진 것보다 많이는 거절', J([p5.inventory, p6.inventory, p7.inventory]));

  // ⑥
  process.env.T2404_SOUND = process.env.T2416_PAY_UNIT = '0'; hang('meat', {}); const p9 = bagOf('meat_raw', [[5, 0.8], [5, 0]]); del(p9, 'meat'); delete process.env.T2404_SOUND; delete process.env.T2416_PAY_UNIT;
  const lotsAt = (x) => { if (x === undefined) delete process.env.T2404_FISH_LOT; else process.env.T2404_FISH_LOT = x; try { return load(LF, LSRC); } finally { delete process.env.T2404_FISH_LOT; } }, ons = [undefined, '', '1'].map(lotsAt), off0 = lotsAt('0');
  ok(p9.inventory.meat_raw === 0 && p9.inventory.stone === 40 && ons.every((X) => !noLot(X).length) && noLot(off0).length === 9 && off0.isLot('carp'), '⑥ 삯 되돌림 둘(성한 수 · 단위) = 종전(열 개 삯) · 어종 손잡이 없음 · 빈 값 · 1 = 다 로트(켬 기본) · 0 만 민물 아홉이 로트 아님', J(noLot(off0)));

  // ⑦
  const X = {}; vm.createContext(X); { const i = CSRC.indexOf('function onbAskI('); vm.runInContext(CSRC.slice(i, CSRC.indexOf('\n}\n', i) + 3), X); }
  X.I = { bag: { meat_raw: 10, berry: 4, carp: 3 }, lots: { meat_raw: [{ n: 5, stage: 'wilt' }, { n: 5, stage: 'spoiled' }], berry: [{ n: 4, stage: 'spoiled' }], carp: [{ n: 3, stage: 'fresh' }] } };
  const c1 = vm.runInContext('onbAskI(I)', X), c2 = vm.runInContext('onbAskI({ bag: { carp: 3 }, lots: { carp: I.lots.carp } }).bag.carp', X);
  ok(c1.bag.meat_raw === 5 && c1.bag.berry === undefined && c1.bag.carp === 3 && J(c1.rot) === '["berry"]' && X.I.bag.meat_raw === 10 && c2 === 3, '⑦ 칸 — 성한 다섯만 셈 · 앞이 상한 것은 종전대로 뺌', J(c1.bag));

  // ⑧
  const o = await offArm, both = (it) => { hang(M[it], {}); const p = bagOf(it, [[5, 0.8], [5, 0]]); del(p, M[it]); return [p.inventory[it], p.inventory.stone || 0]; };
  ok(o && J(o.noLot) === J(noLot(off0)) && o.noLot.length === 9 && o.recs === 0 && J(o.crucian) === J([0, Math.floor(4 * K.econUnitsOf('crucian', 10) + 1e-4)]) && o.crucian[1] > 0 && J(o.carp) === J(both('carp')) && J(o.meat) === J(both('meat_raw')) && o.carp[0] === 5 && o.meat[1] === pay(5 * 0.8), '⑧ 끔 팔(존) — 붕어는 묶음 없이 열 마리 다 받음(종전) · 잉어 · 날고기의 뒤 묶음 삯은 켬 팔과 같음', J(o));

  console.log('\n미끼');
  const deal = (E) => { const inv = { meat_raw: 10 }; hang('meat', {}); const r = E.deliverToVillage({ ledger: L, vil, vid: v.id, inventory: inv, item: 'meat', deposit: SV.playerVillageDeposit || ((x, i, g) => { for (const k in g) i[k] -= g[k]; return { ok: true, taken: g, moved: {} }; }), unitsOf: (it, n) => n * 0.5, sound: () => 5, spoiled: () => null }); return r.ok && inv.meat_raw === 5 && inv.stone === 20; };
  const m1 = LB.swap(LSRC, "for (const k of _FG.species()) LOT_CORE.add(k);", ';'), m2 = LB.swap(ESRC, 'if (s < q) { bag[it] = s; cut.push(it); }', 'if (s < q) { void s; }');
  let r1 = false, r2 = false; try { r1 = m1.n === 1 && noLot(load(LF, m1.src)).length === 9; } catch (e) {} try { r2 = m2.n === 1 && deal(Ev) && !deal(load(EF, m2.src)); } catch (e) { console.log(e.message); }
  ok(m1.n === 1 && r1, '미끼 ㉠ 어종을 싣는 줄을 뺌 → ① 빨강 — 바꾼 자리 1곳', `${m1.n}`);
  ok(m2.n === 1 && r2, '미끼 ㉡ 정산이 성한 수로 안 자름 → ③ 의 정산 빨강 — 바꾼 자리 1곳', `${m2.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
