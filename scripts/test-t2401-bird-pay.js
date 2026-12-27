#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2401-bird-pay.js — 고기 부탁이 꿩 · 메추라기 고기(닭고기)도 받는다 (T2401) ===
// ★왜 [지시 T2401] 꿩 · 메추라기를 잡으면 닭고기만 나오는데 열량 줄이 없어 고기 부탁에 못 냈다.
// 진짜 존(새 세계 · 이 프로세스 안):
//   ① 실제 길 — 꿩 · 메추라기를 `tryAttack` 으로 잡아 `butcherCorpse` 로 가름 → 그 가방 그대로 고기 부탁에 `tryVillageDeliver`
//   ② 열량 줄 133 kcal/100g(농무부 FDC 174473) · 몫 = 열량 비 · 고기 칸에만 열량만큼 · 넘치는 것은 가방에 · 사슴 · 곰의 몫은 그대로
//   ③ 한 번에 · 하나씩 · 섞어 내도 쳐 주는 합과 삯이 같음 · 곡식 삯은 낸 열량만큼(판정 131)
//   ④ 상한 것은 안 받음 · 곳간 장부에 닭고기 이름 · 나이 그대로 · 게시판 줄(`give` · `part`)
//   ⑤ 되파는 고리: 거래소는 닭고기를 안 사고, 부탁으로 든 닭고기 칸을 돌로 사서 다시 내도 날고기 칸에서 산 것보다 부탁을 더 채우지 않음 · 산 것은 먹을 수 있음
//   ⑥ 서는 부탁은 닭고기로만 채워도 삯이 1개 이상(T2382) · 되돌림 `T2401_BIRD_PAY=0` = 종전 거절 · 다른 고기는 그대로
//   ⑦ 칸(vm · 제품 글자): 받는 이름에 닭고기를 말하고 몫대로 센다
// 미끼: ㉠ 닭고기 줄을 뺌 → ② 빨강 · ㉡ 삯을 열량이 아니라 약속한 삯대로 → ③ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2401'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
delete process.env.T2401_BIRD_PAY;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify, near = (a, b) => Math.abs(a - b) < 2e-3;

(async () => {
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), GL = require(path.join(ROOT, 'server/granary-lots.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, M = SV.playerVillageDepositMap(), got = [];
  const B = 'meat_chicken';
  let seq = 0;
  const man = (inv) => { const id = `t2401_${seq++}`; return { pid: id, playerId: id, id, name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 1e6, maxHp: 1e6, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const say = (n) => got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ');
  const hang = (qty, rew, rq) => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); sto.stone = 5000; sto.food = 500; L.loadRequest(v.id, { item: 'meat', qty, filled: 0, rewItem: rew || 'stone', rewQty: rq || 4 * qty, day: 0 }); };
  //   고기 부탁 하나를 걸고 `steps`(가방에 넣을 묶음들)을 차례로 냄
  const give = (steps, qty, o = {}) => {
    hang(qty, o.rew, o.rq); const p = o.p || man({}), k = o.rew || 'stone', a = Object.assign({}, sto), n0 = got.length, s0 = p.inventory[k] || 0;
    for (const st of steps) { for (const it in st) p.inventory[it] = (p.inventory[it] || 0) + st[it]; if (o.pre) o.pre(p); quiet(() => H.tryVillageDeliver(p, v.id, 'meat', undefined)); }
    const d = {}; for (const c of new Set([...Object.keys(a), ...Object.keys(sto)])) { const x = +((sto[c] || 0) - (a[c] || 0)).toFixed(3); if (x && c !== k) d[c] = x; }
    const row = L.board(v.id).find((r) => r.item === 'meat');
    return { bag: p.inventory, d, rew: (p.inventory[k] || 0) - s0, n: qty - (row ? row.remain : 0), txt: say(n0) };
  };

  // ① 실제 길
  const h = man({}); h.toolItems = [{ id: 'sp', type: 'crude_blade', d: 1e4, max: 1e4 }]; h.equipped = 'sp';
  let hits = 0;
  for (const kind of ['pheasant', 'pheasant', 'quail']) {
    const m = quiet(() => H.spawnMob(kind, { x: h.x + 10, y: h.y }));
    for (let i = 0; i < 60 && H.mobs.has(m.mid); i++, hits++) { h.x = m.x - 10; h.y = m.y; h.lastAttackAt = 0; await H.tryAttack(h); await new Promise((r) => setTimeout(r, 30)); }
    const cp = [...H.corpses.values()].find((c) => c.killerPid === h.playerId); if (cp) { h.x = cp.x; h.y = cp.y; quiet(() => H.butcherCorpse(h, cp.cid)); }
  }
  const loot = Object.assign({}, h.inventory); h.x = C(v.cx); h.y = C(v.cy);
  const w = give([{}], 2, { p: h });
  ok(loot[B] === 3 && !loot.meat_raw && !loot.meat_game && w.n === 2 && w.rew > 0 && !h.inventory[B], '① 꿩 둘 · 메추라기 하나를 잡아 가른 가방 그대로 고기 둘 부탁을 채우고 삯을 받음', `때림 ${hits} · ${J(loot)} · ${w.txt}`);

  // ②
  const D = L.deliverable, part = D.hunt.get('meat') || {}, u = K.econUnitsOf(B, 1), share = 665 / 1500, a9 = give([{ [B]: 9 }], 20), over = give([{ [B]: 9 }], 2);
  ok(K.kcalPerKg(B) === 1330 && K.kcalOf(B) === 665 && Math.abs(part[B] - share) < 1e-3 && part.meat_game === 0.8 && part.meat_bear === 1, '② 열량 줄 1,330 · 한 개 665 · 몫 0.4433 · 사슴 · 곰은 그대로', J(part));
  ok(a9.n === 4 && a9.rew === Math.floor(4 * 9 * u + 1e-4) && Object.keys(a9.d).join() === 'meat' && near(a9.d.meat, 9 * u), '② 아홉을 내면 넷으로 침 · 고기 칸에만 열량만큼 · 돌 삯도 낸 열량만큼(T2416)', J([a9.n, a9.rew, a9.d]));
  ok(over.n === 2 && over.bag[B] === 6, '② 남은 몫 2 에 아홉을 내면 셋만 받고 여섯은 가방에', J(over.bag));

  // ③
  const one = (n, it) => Array.from({ length: n }, () => ({ [it]: 1 }));
  const A = give([{ [B]: 12 }], 20, { rq: 50 }), A1 = give(one(12, B), 20, { rq: 50 });
  const X = give([{ [B]: 5, meat_game: 4 }], 20, { rq: 50 }), Y = give([...one(2, B), ...one(4, 'meat_game'), ...one(3, B)], 20, { rq: 50 });
  ok(A.n === 6 && A1.n === 6 && A.rew > 0 && A.rew === A1.rew && X.n === Y.n && X.rew === Y.rew && near(X.d.meat, Y.d.meat), '③ 한 번에 · 하나씩 · 사슴·들짐승고기와 섞어도 쳐 주는 합과 삯이 같음', J([A.n, A1.n, X.n, Y.n, A.rew, A1.rew, X.rew, Y.rew]));
  const want = Math.floor(K.itemsOf('food', 18 * u).items + 1e-4), F = give([{ [B]: 18 }], 8, { rew: 'food', rq: 40 }), F1 = give(one(18, B), 8, { rew: 'food', rq: 40 });
  ok(want === 4 && F.rew === want && F1.rew === want, '③ 곡식 삯은 낸 닭고기의 열량만큼(약속한 40 이 아님)', J([F.rew, F1.rew, want]));

  // ④
  const old = give([{ [B]: 3 }], 1, { pre: (p) => { H.Lots.reconcile(p, B, p.inventory, 0); for (const r of H.Lots.of(p, B)) r.e = (+r.e || 0) + 1000; } });
  ok(old.n === 0 && old.bag[B] === 3 && /상한 것을 받지 않습니다/.test(old.txt), '④ 상한 닭고기는 안 받고 그대로 돌려줌', old.txt);
  const mid = give([{ [B]: 9 }], 9, { pre: (p) => { sto.meat = 0; quiet(() => GL.sync([vil.econ])); H.Lots.reconcile(p, B, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, B)) r.e = 2.5; } }), rec = GL.ledger(vil.econ, 'meat') || [];
  ok(mid.n === 4 && near(sto.meat, 9 * u / 2) && rec.length > 0 && rec.every((r) => r.it === B && near(r.f0, 0.5) && near(r.e, 2.5)) && near(rec.reduce((a, r) => a + r.u, 0), sto.meat), '④ 반쯤 묵은 닭고기는 그 나이 · 그 이름으로 곳간 장부에 · 합 = 재고', J(rec.map((r) => [r.it, r.f0, r.e, r.u])));
  hang(3); const row = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat');
  ok(row.give.includes(B) && row.give[0] === 'meat_raw' && row.part[B] === part[B], '④ 게시판 줄에 받는 이름과 몫', J([row.give, row.part]));

  // ⑤ 되파는 고리 — 고기 칸을 한 가지 고기로만(부탁 납품으로) 같은 양 채우고, 같은 돌로 사서 다시 낸다
  const s = man({ [B]: 20 }), n0 = got.length; sto.stone = 5000; quiet(() => { H.tryVillageTradeExec(s, v.id, B, 'stone', 5); H.tryVillageDonate(s, v.id, { [B]: 5 }); });
  ok(s.inventory[B] === 20 && !s.inventory.stone, '⑤ 거래소 · 기부는 닭고기를 안 받고 가방 그대로', say(n0));
  const loop = (it, stone) => {
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9);
    sto.meat = 0; quiet(() => GL.sync([vil.econ]));
    give([{ [it]: 120 }], 1000, { rq: 1000 }); const put = sto.meat; if (!(put > 20)) return null;
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9);
    sto.meat = 20; sto.stone = 5000;   // 두 팔의 칸 값을 똑같이
    const b = man({ stone: 5000 }), k0 = got.length; quiet(() => H.tryVillageTradeExec(b, v.id, 'stone', 'meat', stone));
    const spent = 5000 - b.inventory.stone; delete b.inventory.stone;
    const its = Object.keys(b.inventory).filter((x) => b.inventory[x] > 0); if (!its.length) return { spent, txt: say(k0) };
    const bag = Object.assign({}, b.inventory), t = man({ [its[0]]: 1 }); quiet(() => H.doEat(t, its[0], 1));
    const q = give([bag], 1000, { rq: 1e4 }); return { spent, bag, n: q.n, rew: q.rew, ate: t.hunger > 50 };
  };
  const LP = [150, 300, 600].map((x) => [loop('meat_raw', x), loop(B, x)]);
  ok(LP.every(([g, b]) => g && b && g.n > 0 && b.n > 0 && g.spent > 0 && g.spent === b.spent && b.bag[B] > 0 && b.n <= g.n && b.rew <= g.rew), '⑤ 닭고기로 찬 칸을 돌로 사서 다시 내도 날고기로 찬 칸보다 더 채우지 않음(나오는 것은 넣은 닭고기)', J(LP));
  ok(LP.every(([, b]) => b.ate), '⑤ 그 칸에서 산 닭고기는 먹을 수 있음(못 먹는 고기를 팔지 않는다)');

  // ⑥
  const pairs = [...D.toEcon].map(([r, it]) => [r, it, Ev.t2382Min('meat', r, D)]).filter((x) => x[2] != null);
  const bad = pairs.filter(([, it, q]) => !(K.itemsOf(it, K.econUnitsOf(B, Math.ceil((q - 1) / part[B] + 1e-9) || 1)).items >= 1));
  ok(pairs.length > 20 && !bad.length, '⑥ 서는 부탁은 닭고기로만 채워도 삯이 1개 이상', `${pairs.length}짝 · 0개인 짝 ${J(bad)}`);
  process.env.T2401_BIRD_PAY = '0'; const Doff = Ev.buildDeliverable(M); delete process.env.T2401_BIRD_PAY;
  const deal = (E, d, it, n, rew) => {
    const v2 = { econ: { storage: { stone: 50, food: 50 } } }, inv = { [it]: n }, req = { qty: 20, filled: 0 };
    const led = { deliverable: d || E.buildDeliverable(M), stats: {}, claim: (a, b, x) => { req.filled += x; return { ok: true, take: x, refused: 0, rew: 30, u: 30, rewItem: rew || 'stone', done: false, req }; }, unclaim: (a, b, x) => { req.filled -= x; } };
    const r = E.deliverToVillage({ ledger: led, vil: v2, vid: 1, inventory: inv, item: 'meat', want: n, deposit: SV.playerVillageDeposit, unitsOf: (a, b) => K.econUnitsOf(a, b), t2276: { per: () => 1 } });
    return { ok: r.ok, err: r.err || '', n: req.filled, sto: v2.econ.storage, got: inv[rew || 'stone'] || 0 };
  };
  const good = (E) => { const x = deal(E, null, B, 9); return x.ok && x.n === 4 && x.sto.meat > 0; }, paid = (E) => { const x = deal(E, null, B, 18, 'food'); return x.ok && 50 - x.sto.food < 6; };
  const o1 = deal(Ev, Doff, B, 9), o2 = deal(Ev, Doff, 'meat_game', 10), o3 = deal(Ev, Doff, 'meat_bear', 4);
  ok(good(Ev) && paid(Ev) && !o1.ok && o1.err === '그만큼 갖고 있지 않습니다.' && o2.n === 8 && o3.n === 4, '⑥ 되돌림 `T2401_BIRD_PAY=0` = 닭고기 거절 · 사슴 · 곰은 그대로', o1.err);

  // ⑦ 칸
  const X2 = {}; vm.createContext(X2);
  const fn = (n) => { const i = LSRC.indexOf(`function ${n}(`); if (i < 0) throw new Error('없음 ' + n); return LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3); };
  vm.runInContext(['onbAskHave', 'onbPartDone', 'onbPartWhy'].map(fn).join('\n'), X2);
  const KO = { meat: '고기', meat_raw: '날고기', meat_game: '사슴·들짐승고기', meat_bear: '곰고기', [B]: '닭고기' };
  X2.I = { bag: { [B]: 5 }, itemKo: (x) => KO[x] || x }; X2.r = Object.assign({}, row, { remain: 3 });
  const t = vm.runInContext("({ have: onbAskHave(I.bag, r).have, done: onbPartDone(I, (x) => '[' + x + ']', r, '').guide.join(''), why: onbPartWhy(I, r, '고기', null) })", X2);
  ok(t.have === 3 && /닭고기 5개를 모았습니다/.test(t.done) && /닭고기도 받습니다/.test(t.why), '⑦ 칸이 닭고기 다섯을 고기 셋으로 세고 이름을 말함', `${t.why} / ${t.done}`);

  console.log('\n미끼');
  const eb = (a, b, q) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !q(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };
  const m1 = eb("? K.kcalOf('meat_chicken') : 0", '? 0 : 0', good), m2 = eb("(t2401Bird(it) || t2386Grilled(it))", '(t2386Grilled(it))', paid);
  ok(m1.n === 1 && m1.red, '미끼 ㉠ 닭고기 줄을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${m1.n}`);
  ok(m2.n === 1 && m2.red, '미끼 ㉡ 삯을 약속한 삯대로 → ③ 빨강 — 바꾼 자리 1곳', `${m2.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
