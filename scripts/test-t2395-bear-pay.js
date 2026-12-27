#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2395-bear-pay.js — 고기 부탁이 곰고기도 받는다 (T2395) ===
// ★왜 [지시 T2395] 고기 부탁은 날고기 · 사슴·들짐승고기만 받는데 곰을 잡으면 곰고기만 나와 못 냈다.
// 진짜 존(새 세계 · 이 프로세스 안):
//   ① 실제 길 — 돌칼 든 사람이 곰을 `tryAttack` 으로 잡아 `butcherCorpse` 로 손질 → 그 가방 그대로 고기 부탁에 `tryVillageDeliver`
//   ② 몫 = 열량 비(10 퍼센트 안이면 1) · 고기 칸에 열량만큼 · 새 칸 0 · 넘치는 것은 가방에 · 사슴·들짐승고기의 몫은 그대로
//   ③ 한 번에 · 하나씩 · 사슴·들짐승고기와 섞어 내도 쳐 주는 합과 삯이 같음 · 곡식 삯은 낸 열량만큼
//   ④ 곳간 로트 장부에 곰고기 이름으로 · 합 = 재고 · 상한 것은 안 받음 · 게시판 줄(`give` · `part`)
//   ⑤ 되파는 고리: 거래소에서 같은 돌로 산 곰고기가 사슴·들짐승고기보다 부탁을 더 채우지 않음(낸 돌로 나눈 삯도)
//   ⑥ 부탁이 서는 가장 적은 개수(`t2382Min`)는 되돌림과 같음(마을 쪽 셈 무변) · 열량 줄이 없는 고기는 안 받음 · 되돌림 `T2395_BEAR_PAY=0` = 종전 거절
//   ⑦ 칸(vm · 제품 글자): 받는 이름에 곰고기를 말하고, 모았으면 납품을 권함
// 미끼: ㉠ 곰고기 줄을 뺌 → ② 빨강 · ㉡ 몫을 열량이 아니라 세 배로 → ② 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2395'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
delete process.env.T2395_BEAR_PAY;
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
  let seq = 0;
  const man = (inv) => { const id = `t2395_${seq++}`; return { pid: id, playerId: id, id, name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 1e6, maxHp: 1e6, inventory: inv,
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

  const pay = (rate, u) => Math.floor(rate * u + 1e-4);   // ★[T2420] 돌 삯 = 하나 몫 × 낸 것의 곳간 단위(끝수는 내림)
  // ① 실제 길
  const h = man({}); h.toolItems = [{ id: 'sp', type: 'crude_blade', d: 1e4, max: 1e4 }]; h.equipped = 'sp';
  const bear = quiet(() => H.spawnMob('bear', { x: h.x + 10, y: h.y }));
  let hits = 0;
  for (; hits < 100 && H.mobs.has(bear.mid); hits++) { h.hp = 1e6; h.isDown = false; h.x = bear.x - 10; h.y = bear.y; h.lastAttackAt = 0; await H.tryAttack(h); await new Promise((r) => setTimeout(r, 60)); }
  const cp = [...H.corpses.values()].find((c) => c.killerPid === h.playerId);
  if (cp) { h.x = cp.x; h.y = cp.y; quiet(() => H.butcherCorpse(h, cp.cid)); }
  const loot = Object.assign({}, h.inventory); h.x = C(v.cx); h.y = C(v.cy);
  const w = give([{}], 5, { p: h });
  ok(loot.meat_bear > 5 && !loot.meat_game && !loot.meat_raw && w.n === 5 && w.rew === pay(4, K.econUnitsOf('meat_bear', 5)) && h.inventory.meat_bear === loot.meat_bear - 5, '① 곰을 잡아 손질한 가방 그대로 고기 다섯 부탁을 채우고 삯을 받음', `때림 ${hits} · ${J(loot)} · ${w.txt}`);

  // ②
  const uB = K.econUnitsOf('meat_bear', 1), uG = K.econUnitsOf('meat_game', 1), D = L.deliverable, part = D.hunt.get('meat') || {};
  const ratio = K.kcalOf('meat_bear') / K.kcalOf('meat_raw'), b3 = give([{ meat_bear: 3 }], 9), over = give([{ meat_bear: 7 }], 4);
  ok(Math.abs(ratio - 1) <= 0.10 && J(part) === J({ meat_game: 0.8, meat_bear: 1, meat_chicken: 0.4433 }) && b3.n === 3 && b3.rew === pay(4, 3 * uB) && Object.keys(b3.d).join() === 'meat' && near(b3.d.meat, 3 * uB), '② 곰고기 하나 = 고기 하나(열량 비 1.07) · 고기 칸에만 열량만큼', J([part, b3.d]));
  ok(over.n === 4 && over.bag.meat_bear === 3 && over.rew === pay(4, 4 * uB), '② 남은 몫 4 에 일곱을 내면 넷만 받고 셋은 가방에', J(over.bag));

  // ③
  const one = (n, it) => Array.from({ length: n }, () => ({ [it]: 1 }));
  const A = give([{ meat_bear: 6 }], 20, { rq: 50 }), B = give(one(6, 'meat_bear'), 20, { rq: 50 });
  const X = give([{ meat_game: 4, meat_bear: 3 }], 20, { rq: 50 }), Y = give([...one(2, 'meat_bear'), ...one(4, 'meat_game'), ...one(1, 'meat_bear')], 20, { rq: 50 });
  ok(A.n === 6 && B.n === 6 && A.rew === pay(2.5, 6 * uB) && B.rew === A.rew && X.n === 7 && Y.n === 7 && X.rew === pay(2.5, 3 * uB + 4 * uG) && Y.rew === X.rew && near(X.d.meat, Y.d.meat), '③ 한 번에 · 하나씩 · 사슴·들짐승고기와 섞어도 쳐 주는 합과 삯이 같음', J([A.n, B.n, X.n, Y.n, A.rew, B.rew, X.rew, Y.rew]));
  const F = give([{ meat_bear: 8 }], 8, { rew: 'food', rq: 40 }), F1 = give(one(8, 'meat_bear'), 8, { rew: 'food', rq: 40 }), want = Math.floor(K.itemsOf('food', 8 * uB).items + 1e-4);
  ok(want > 0 && F.rew === want && F1.rew === want, '③ 곡식 삯은 낸 곰고기의 열량만큼(판정 131)', J([F.rew, F1.rew, want]));

  // ④
  const z = give([{ meat_bear: 3 }], 9), rec = GL.ledger(vil.econ, 'meat') || [];
  ok(z.n === 3 && rec.some((r) => r.it === 'meat_bear') && near(rec.reduce((a, r) => a + r.u, 0), sto.meat), '④ 곳간 로트 장부의 고기 칸에 곰고기로 · 합 = 재고', String(sto.meat));
  const old = give([{ meat_bear: 2 }], 2, { pre: (p) => { H.Lots.reconcile(p, 'meat_bear', p.inventory, 0); for (const r of H.Lots.of(p, 'meat_bear')) r.e = (+r.e || 0) + 1000; } });
  ok(old.n === 0 && old.bag.meat_bear === 2 && /상한 것을 받지 않습니다/.test(old.txt), '④ 상한 곰고기는 안 받고 그대로 돌려줌', old.txt);
  hang(3); const row = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat');
  ok(J([row.give, row.part]) === J([['meat_raw', 'meat_game', 'meat_bear', 'meat_chicken'], { meat_game: 0.8, meat_bear: 1, meat_chicken: 0.4433 }]), '④ 게시판 줄에 받는 이름과 몫', J([row.give, row.part]));

  // ⑤ 되파는 고리 — 사슴·들짐승고기 칸에 한 가지 고기만 같은 양으로 채워 두고 같은 돌로 삼
  const loop = (it, stone) => {
    for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9);   // 앞 판이 남긴 부탁이 돌을 잡아 두지 않게
    sto.meat_game = 0; quiet(() => GL.sync([vil.econ])); sto.stone = 5000; sto.food = 500;
    const U = 30, n = Math.ceil((U + 1) / K.econUnitsOf(it, 1)), s = man({ [it]: 2 * n });
    quiet(() => H.tryVillageTradeExec(s, v.id, 'meat_game', 'stone', n));   // 한 사람이 그 고기를 팖
    const sold = sto.meat_game; if (sold < U) return { sold, txt: say(got.length - 3) };
    sto.meat_game = U; sto.stone = 5000;   // 두 팔의 칸 값을 똑같이
    const b = man({ stone: 5000 }), n0 = got.length; quiet(() => H.tryVillageTradeExec(b, v.id, 'stone', 'meat_game', stone));   // 다른 사람이 돌로 삼
    const spent = 5000 - b.inventory.stone, bought = b.inventory[it] || 0; if (!(bought > 0)) return { spent, bought, txt: say(n0) };
    const q = give([{ [it]: bought }], 1000, { rq: 1e4 });
    return { spent, bought, n: q.n, rew: q.rew, per: +(q.rew / spent).toFixed(4) };
  };
  const LP = [100, 200, 300, 400].map((s) => [loop('meat_game', s), loop('meat_bear', s)]);
  ok(LP.every(([g, b]) => g && b && g.bought > 0 && b.bought > 0 && g.spent > 0 && b.spent === g.spent && b.n <= g.n && b.per <= g.per + 1e-9), '⑤ 거래소에서 같은 돌로 산 곰고기가 사슴·들짐승고기보다 부탁을 더 채우지 않음', J(LP));

  // ⑥
  const rews = [...D.toEcon.keys()], mins = () => { const d = Ev.buildDeliverable(M); return J(rews.map((r) => Ev.t2382Min('meat', r, d))); }, on = mins();
  process.env.T2395_BEAR_PAY = '0'; const off = mins(), Doff = Ev.buildDeliverable(M); delete process.env.T2395_BEAR_PAY;
  ok(on === off && /[1-9]/.test(on), '⑥ 부탁이 서는 가장 적은 개수는 되돌림과 같음', `${rews.length}짝`);
  const none = ['meat_beef', 'meat_mutton', 'meat_pork', 'duck_meat'], R = none.map((it) => give([{ [it]: 5 }], 2));
  ok(none.every((it) => !K.kcalOf(it) && !Ev.requestItems(D, 'meat').includes(it)) && R.every((r, i) => r.n === 0 && r.bag[none[i]] === 5), '⑥ 열량 줄이 없는 가축 고기 넷은 안 받고 가방 그대로');
  const deal = (E, d, it, n) => {
    const v2 = { econ: { storage: { stone: 50 } } }, inv = { [it]: n }, req = { qty: 20, filled: 0 };
    const led = { deliverable: d || E.buildDeliverable(M), stats: {}, claim: (a, b, x) => { req.filled += x; return { ok: true, take: x, refused: 0, rew: 4, rewItem: 'stone', done: false, req }; }, unclaim: (a, b, x) => { req.filled -= x; } };
    const r = E.deliverToVillage({ ledger: led, vil: v2, vid: 1, inventory: inv, item: 'meat', want: n, deposit: SV.playerVillageDeposit });
    return { ok: r.ok, err: r.err || '', n: req.filled, sto: v2.econ.storage };
  };
  const good = (E) => { const x = deal(E, null, 'meat_bear', 4); return x.ok && x.n === 4 && x.sto.meat > 0; }, o1 = deal(Ev, Doff, 'meat_bear', 4), o2 = deal(Ev, Doff, 'meat_game', 10);
  ok(good(Ev) && !o1.ok && o1.err === '그만큼 갖고 있지 않습니다.' && o2.ok && o2.n === 8, '⑥ 되돌림 `T2395_BEAR_PAY=0` = 곰고기 거절 · 사슴·들짐승고기는 그대로', o1.err);

  // ⑦ 칸
  const X2 = {}; vm.createContext(X2);
  const fn = (n) => { const i = LSRC.indexOf(`function ${n}(`); if (i < 0) throw new Error('없음 ' + n); return LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3); };
  vm.runInContext(['onbAskHave', 'onbPartDone', 'onbPartWhy'].map(fn).join('\n'), X2);
  const KO = { meat: '고기', meat_raw: '날고기', meat_game: '사슴·들짐승고기', meat_bear: '곰고기', meat_chicken: '닭고기' };
  X2.I = { bag: { meat_bear: 2, meat_game: 1 }, itemKo: (x) => KO[x] || x }; X2.r = Object.assign({}, row, { remain: 3 });
  const t = vm.runInContext("({ have: onbAskHave(I.bag, r).have, done: onbPartDone(I, (x) => '[' + x + ']', r, '').guide.join(''), why: onbPartWhy(I, r, '고기', null) })", X2);
  ok(t.have === 3 && /사슴·들짐승고기 1개 · 곰고기 2개를 모았습니다/.test(t.done) && /사슴·들짐승고기 · 곰고기 · 닭고기도 받습니다/.test(t.why), '⑦ 칸이 곰고기를 같은 몫으로 세고 이름을 말함', `${t.why} / ${t.done}`);

  console.log('\n미끼');
  const eb = (a, b) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !good(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };
  const m1 = eb("? K.kcalOf('meat_bear') : 0", '? 0 : 0'), m2 = eb('.meat_bear = Math.abs(c / a - 1) <= HUNT_SAME ? 1 :', '.meat_bear = Math.abs(c / a - 1) <= HUNT_SAME ? 3 :');
  ok(m1.n === 1 && m1.red, '미끼 ㉠ 곰고기 줄을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${m1.n}`);
  ok(m2.n === 1 && m2.red, '미끼 ㉡ 몫을 세 배로 → ② 빨강 — 바꾼 자리 1곳', `${m2.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
