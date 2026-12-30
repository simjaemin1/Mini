#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2386-cooked-pay.js — 익힌 음식 부탁은 불에 구운 물고기도 받는다 (T2386) ===
// ★왜 [지시 T2386 · T2378 표] 익힌 음식 부탁은 구운 물고기 스물한 종(`grilled_*`)을 하나도 안 받아, 낚아서 구운 사람이 부탁을 못 채웠다.
// 진짜 존(새 세계 · 이 프로세스 안):
//   ① 실제 길 — 낚은 붕어 · 연어와 사냥 고기를 모닥불에 `doCook` 으로 얹고 `doCraftCollect` 로 꺼내 그 가방 그대로 `tryVillageDeliver`
//   ② 구운 물고기 전 종: 받는 이름에 있고 몫 = 열량 ÷ 구운 생선 열량(10 퍼센트 안은 1) · 낱개 1 · 3 · 10 의 세는 수 = 합을 올림 · 곳간엔 익힌 음식 칸만
//   ③ 남은 몫을 넘으면 드는 만큼만 받음 · 곡식 삯은 낸 열량만큼(판정 131)
//   ④ 곳간 로트 장부: 익힌 음식 칸에 그 물고기 이름 · 나이로 · 합 = 재고
//   ⑤ 상한 것은 안 받음(구운 물고기 · 구운 생선) · 게시판 줄 `give` · `part` · 품목 안 고른 납품
//   ⑥ 부탁 납품만: 거래소 · 기부는 여전히 안 받음 · 넣기 표 무변
//   ⑦ 삯이 0개로 드는 부탁(T2382): 가장 적은 개수로 세우면 어느 꼴로 채워도 곡식 1개 이상 · 모자라게 내면 받고 삯을 쌓음(T2389)
//   ⑧ 되돌림 `T2386_COOKED_PAY=0` = 종전 거절 · 표 없음
//   ⑨ 칸(vm · 제품 글자): 다 모으면 납품을 권하고 못 모았으면 굽는 길을 말함
//   ⑩ 한 번에 N개 = 하나씩 N번: 부탁이 쳐 주는 합 · 삯 · 곳간이 같음(멸치 · 붕어 · 섞어 · 사냥 고기) · 끝수는 저장했다 다시 읽어도 남음
// 미끼: ㉠ 구운 물고기를 표에서 뺌 → ② 빨강 · ㉡ 열량 몫을 1 로 → ② 빨강 · ㉢ 납품마다 올림(끝수를 안 기억) → ⑩ 빨강 · ㉣ 저장이 끝수를 버림 → ⑩ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2386'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39986)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
delete process.env.T2386_COOKED_PAY;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify, near = (a, b, e) => Math.abs(a - b) < (e || 1e-3), RES = 'cooked_food';

(async () => {
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), GL = require(path.join(ROOT, 'server/granary-lots.js')), FG = require(path.join(ROOT, 'server/fish-grill.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);   // 갓 구운 것이 도는 사이 늙지 않게(값 단언)
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, M = SV.playerVillageDepositMap(), FISH = Object.keys(FG.items());
  const got = []; let seq = 0;
  const man = (inv) => { const id = `t2386_${seq++}`; return { pid: id, playerId: id, id, name: '낚시꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };
  const hang = (qty, rew, rq) => { clear(); sto.stone = 5000; sto.food = 5000; L.loadRequest(v.id, { item: RES, qty, filled: 0, rewItem: rew || 'stone', rewQty: rq || 4 * qty, day: 0 }); };
  const give = (inv, qty, o = {}) => {
    hang(qty, o.rew, o.rq); const p = o.p || man(inv), a = Object.assign({}, sto), s0 = p.inventory.stone || 0, n0 = got.length;
    if (o.pre) o.pre(p);
    quiet(() => H.tryVillageDeliver(p, v.id, o.auto ? null : RES, undefined));
    const d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(sto)])) { const x = +((sto[k] || 0) - (a[k] || 0)).toFixed(5); if (x) d[k] = x; }
    const row = L.board(v.id).find((r) => r.item === RES);
    return { bag: p.inventory, d, rew: (p.inventory.stone || 0) - s0, left: row ? row.remain : 0, txt: got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ') };
  };

  // ① 실제 길
  const h = man({ crucian: 3, salmon: 1, meat_game: 2 }), fire = { id: 'b_t2386', type: 'campfire', x: h.x + 20, y: h.y, ownerPid: h.playerId, floor: 0, data: { owner: h.playerId, litUntil: Date.now() + 9e6, fuelUntil: Date.now() + 9e6 } };
  H.buildings.set(fire.id, fire);
  const n1 = got.length; for (const k of ['grilled_crucian', 'grilled_crucian', 'grilled_crucian', 'grilled_salmon', 'meat_game_cooked']) quiet(() => H.doCook(h, k));
  for (const q of [fire.data.queue, fire.data.jobs, fire.data.craft].filter(Array.isArray)) for (const j of q) for (const k of ['startAt', 'startedAt', 'doneAt', 'at', 'until']) if (j[k] > 0) j[k] -= 9e5;
  quiet(() => H.doCraftCollect(h, fire.id));
  const loot = Object.assign({}, h.inventory), dep0 = sto[RES] || 0, r1 = give(null, 12, { p: h });
  ok(loot.grilled_crucian === 3 && loot.grilled_salmon === 1 && loot.meat_game_cooked === 1 && !h.dishes.length, '① 붕어 · 연어 · 사냥 고기를 구우면 가방 칸에 듦(요리 그릇 아님)', J(loot) + (loot.grilled_salmon ? '' : ' ' + got.slice(n1).map((m) => m.text).filter(Boolean).slice(0, 3).join(' | ') + J(fire.data)));
  ok(r1.left === 0 && r1.rew === Math.floor(4 * (K.econUnitsOf('meat_game_cooked', 1) + K.econUnitsOf('grilled_salmon', 1)) + 1e-4) && r1.rew > 0 && (sto[RES] || 0) > dep0, '① 그 가방 그대로 익힌 음식 부탁 열둘을 채우고 삯을 받음', r1.txt);
  H.buildings.delete(fire.id);

  // ②
  hang(5); const row = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === RES), k0 = K.kcalOf('fish_cooked'), part = row.part || {};
  const want = (it) => { const r = K.kcalOf(it) / k0; return Math.abs(r - 1) <= 0.1 ? 1 : r; }, bad = [], tab = {};
  for (const it of FISH) {
    if (!row.give.includes(it) || !near(part[it], want(it), 1e-9)) bad.push(`${it} 몫 ${part[it]}`);
    for (const n of [1, 3, 10]) { const x = give({ [it]: n }, 200), cr = Math.ceil(n * want(it) - 1e-9); if (n === 1) tab[it.slice(8)] = 200 - x.left;
      if (200 - x.left !== cr || x.bag[it] !== 0 || J(Object.keys(x.d).filter((k) => k !== 'stone')) !== J([RES]) || !near(x.d[RES], K.econUnitsOf(it, n) / SV.t2081Per(it), 2e-3)) bad.push(`${it} ${n}마리 → ${200 - x.left}(${cr}) ${J(x.d)}`); }
  }
  ok(FISH.length >= 21 && !bad.length, `② 구운 물고기 ${FISH.length}종 다 받음 · 세는 수 = 열량 몫의 합을 올림 · 익힌 음식 칸에 열량만큼`, bad.slice(0, 3).join(' / ') || J(tab));
  const six = give({ grilled_sweetfish: 6 }, 9), g2 = give({ meat_game_cooked: 1 }, 9);
  ok(9 - six.left === 1 && 9 - g2.left === 3, '② 은어 여섯(1/6 짜리) = 꼭 하나 · 구운 사냥 고기 하나 = 셋', J([9 - six.left, 9 - g2.left]));

  // ③
  const cap = give({ grilled_carp: 5 }, 7), fo = give({ grilled_carp: 5 }, 60, { rew: 'food', rq: 12 });
  ok(cap.left === 0 && cap.bag.grilled_carp === 3 && cap.rew === Math.floor(4 * K.econUnitsOf('grilled_carp', 2) + 1e-4) && cap.rew > 0 && /3개는 남은 몫을 넘어 돌려받았습니다/.test(cap.txt), '③ 남은 몫 일곱에 잉어 다섯을 내면 둘만 받음', cap.txt);
  ok(fo.bag.food === Math.floor(K.itemsOf('food', K.econUnitsOf('grilled_carp', 5)).items), '③ 곡식 삯은 낸 물고기의 열량만큼(판정 131)', J(fo.bag));

  // ④
  quiet(() => GL.sync([vil.econ]));   // 첫 하루 앞이면 장부가 아직 안 붙어 있다
  const G0 = GL.ledger(vil.econ, RES).reduce((a, r) => a + r.u, 0), s0 = sto[RES], z = give({ grilled_trout: 4 }, 30, { pre: (p) => { H.Lots.reconcile(p, 'grilled_trout', p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, 'grilled_trout')) r.e = 1; } }), rec = GL.ledger(vil.econ, RES), G1 = rec.reduce((a, r) => a + r.u, 0);
  ok(GL.attached(vil.econ) && near(G1 - G0, z.d[RES]) && z.d[RES] < K.econUnitsOf('grilled_trout', 4) / SV.t2081Per('grilled_trout') && near(G1, sto[RES]) && sto[RES] > s0 && rec.some((r) => r.it === 'grilled_trout' && r.e >= 1), '④ 곳간 로트 장부도 익힌 음식 칸에 그 물고기로(나이째 · 하루 묵힌 만큼 적게) · 합 = 재고', `${G1.toFixed(4)} = ${sto[RES]}`);

  // ⑤
  const rot = (it) => (p) => { H.Lots.reconcile(p, it, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, it)) r.e = (+r.e || 0) + 1000; };
  const o1 = give({ grilled_carp: 2 }, 5, { pre: rot('grilled_carp') }), o2 = give({ fish_cooked: 2 }, 5, { pre: rot('fish_cooked') });
  ok([o1, o2].every((x) => x.left === 5 && !x.d[RES] && /상했습니다. 마을은 상한 것을 받지 않습니다/.test(x.txt)) && /구운 잉어 중 2개/.test(o1.txt) && o1.bag.grilled_carp === 2 && o2.bag.fish_cooked === 2, '⑤ 상한 구운 물고기 · 구운 생선은 안 받고 그대로 돌려줌', o1.txt);
  ok(row.give[0] === 'fish_cooked' && new Set(row.give).size === row.give.length && part.fish_cooked === 1 && give({ grilled_carp: 1 }, 3, { auto: true }).left === 0, '⑤ 게시판 줄에 받는 이름 · 몫(겹침 0) · 품목을 안 고른 납품도 채움', `${row.give.length}가지`);

  // ⑥
  const D = L.deliverable, dep = SV.playerVillageDeposit(vil, { grilled_carp: 3 }, { grilled_carp: 3 }), q = SV.villageTradeQuote(v.id, C(v.cx), C(v.cy), 'grilled_carp', 'stone', 1, null, {});
  ok(!dep.ok && !!(q && q.err) && FISH.every((it) => !M[it] && !D.fromEcon.has(it)) && D.toEcon.get(RES) === 'fish_cooked' && !D.items.get(RES).some((it) => FISH.includes(it)), '⑥ 거래소 · 기부는 구운 물고기를 여전히 안 받음 · 거래 품목 표 무변', J([dep.err, q && q.err]));

  // ⑦
  const m = Ev.t2382Min(RES, 'food', D), low = Object.keys(part).map((it) => { const n = Math.floor((m - 1) / part[it] + 1e-9) + 1; return [it, n, Math.floor(K.itemsOf('food', K.econUnitsOf(it, n)).items)]; });
  const few = give({ grilled_carp: 1 }, m, { rew: 'food', rq: 1 }), full = give({ grilled_carp: Math.floor((m - 1) / part.grilled_carp + 1e-9) + 1 }, m, { rew: 'food', rq: 1 });
  ok(m > 1 && low.every((x) => x[2] >= 1), '⑦ 가장 적은 개수로 세우면 어느 익힌 것으로 채워도 곡식 1개 이상', `${m}개`);
  ok(few.left === m - Math.ceil(part.grilled_carp) && few.bag.grilled_carp === 0 && !few.bag.food && /쌓인 삯 0\.\d+/.test(few.txt) && full.left === 0 && full.bag.food >= 1, '⑦ 모자라게 내도 받고 삯을 쌓음(T2389) · 다 모으면 곡식', `${few.txt} / ${full.txt}`);

  // ⑧
  const deal = (E, it, n) => {
    const vil2 = { econ: { storage: { stone: 50 } } }, inv = { [it]: n }, req = { qty: 20, filled: 0 };
    const led = { deliverable: E.buildDeliverable(M), stats: {}, claim: (a, b, w) => { req.filled += w; return { ok: true, take: w, refused: 0, rew: 4, rewItem: 'stone', done: false, req }; }, unclaim: (a, b, w) => { req.filled -= w; } };
    const r = E.deliverToVillage({ ledger: led, vil: vil2, vid: 1, inventory: inv, item: RES, want: n, deposit: SV.playerVillageDeposit });
    return { ok: r.ok, err: r.err || '', n: req.filled, sto: vil2.econ.storage };
  };
  process.env.T2386_COOKED_PAY = '0'; const off = deal(Ev, 'grilled_carp', 1), offM = deal(Ev, 'meat_game_cooked', 1), offD = Ev.buildDeliverable(M); delete process.env.T2386_COOKED_PAY;
  ok(!off.ok && off.err === '그만큼 갖고 있지 않습니다.' && offM.ok && offM.n === 1 && !offD.hunt.has(RES) && J(Ev.requestItems(offD, RES)) === J(D.items.get(RES)), '⑧ 되돌림 `T2386_COOKED_PAY=0` = 종전 거절 · 구운 사냥 고기 하나 = 하나', off.err);

  // ⑨
  const X = {}; vm.createContext(X);
  const fn = (n) => { const i = LSRC.indexOf(`function ${n}(`); if (i < 0) throw new Error('없음 ' + n); return LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3); }, cs = (n) => LSRC.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
  vm.runInContext(['ONB_ORE_LONG', 'ONB_HOME_ORE_MIN', 'ONB_SALT', 'ONB_QUEST_FAR', 'onbIsOre', 'onbIsFishAsk'].map(cs).concat(['onbAskI', 'onbRotTxt', 'onbAskHave', 'onbQuestTier', 'onbOreMins', 'onbOreTime', 'onbQuestPick', 'onbPartDone', 'onbPartWhy', 'onbWayStep', 'onbQuestPlan', 'onbHasAsk', 'onbBoardFoodPick'].map(fn)).join('\n'), X);
  const KO = { fish_cooked: '구운 생선', grilled_carp: '구운 잉어', grilled_crucian: '구운 붕어' };
  const plan = (bag) => { X.I = { bag, nearVid: 1, itemKo: (x) => KO[x] || x, toolCfg: { bare: {}, via: {}, verbs: {} }, boards: () => ({ rows: [{ item: RES, remain: 5, rewQty: 20, give: row.give, part: row.part }] }), anchor: () => ({ x: 0, y: 0, name: '어촌8' }), me: { x: 0, y: 0 } }; const p = vm.runInContext("onbQuestPlan(I, (x) => '[' + x + ']', { near: 1 })", X); return { d: !!p.deliver, t: p.guide.join('') }; };
  const p1 = plan({ grilled_carp: 1, grilled_crucian: 3 }), p2 = plan({ grilled_carp: 1 });
  ok(p1.d && /구운 잉어 1개 · 구운 붕어 3개를 모았습니다/.test(p1.t) && !p2.d && /모닥불이나 화덕에 구워/.test(p2.t) && !/짐승을 잡아/.test(p2.t), '⑨ 섞어 모아 다섯이면 납품을 권함 · 모자라면 굽는 길을 말함', `${p1.t} / ${p2.t}`);
  X.R = { vid: 1, rows: [{ item: RES, qty: 10, remain: 10, rewItem: 'food', rewQty: 2.036, give: row.give, part: row.part }] };
  const fp = vm.runInContext('onbBoardFoodPick(R, { food: { hunger: 30 } }, { grilled_salmon: 1 })', X);
  ok(fp && fp.give === 'grilled_salmon' && fp.n === 1 && fp.rewN === 2, '⑨ 연어 하나 = 열 몫 — 곡식 2 를 버는 길로 셈', J(fp));

  // ⑩ 정산 함수와 진짜 장부 — 한 묶음을 한 번에 / 하나씩 낸다
  const DBF = path.join(ROOT, 'server/zone-local-db.js'), DB = require(DBF), dsrc = fs.readFileSync(DBF, 'utf8');
  const run = (E, res, list, qty, rq, o = {}) => {
    const led = E.createLedger({ depositMap: M }), vil2 = { econ: { storage: { stone: 9e5 } } }, inv = {}; let lg = led, rew = 0, took = 0, bad = '';
    led.loadRequest(1, { item: res, qty, filled: 0, rewItem: 'stone', rewQty: rq, day: 0 });
    for (const pack of (o.one ? list.flatMap(([it, n]) => Array.from({ length: n }, () => ({ [it]: 1 }))) : [Object.fromEntries(list)])) {
      for (const k of Object.keys(pack)) inv[k] = (inv[k] || 0) + pack[k];
      const x = E.deliverToVillage({ ledger: lg, vil: vil2, vid: 1, inventory: inv, item: res, deposit: SV.playerVillageDeposit });
      if (!x.ok) { bad = x.err; break; } rew += x.rew; took += x.take;
      if (o.save) { o.save('t2386', x.req); const w = DB.getVillageRequests('t2386')[0]; DB.deleteVillageRequest('t2386', 1, res); lg = E.createLedger({ depositMap: M }); lg.loadRequest(1, { item: w.item, qty: w.qty, filled: w.filled, rewItem: w.rew_item, rewQty: w.rew_qty, day: w.day, due: w.rew_due }); }
    }
    const b = lg.board(1)[0] || { filled: qty }; return { took, rew, filled: b.filled, bad, sto: +(vil2.econ.storage[res] || 0).toFixed(1) };
  };
  const SETS = [[RES, [['grilled_anchovy', 54]]], [RES, [['grilled_crucian', 7]]], [RES, [['grilled_loach', 9], ['grilled_carp', 2], ['grilled_herring', 5]]], [RES, [['grilled_sweetfish', 12]]], ['meat', [['meat_game', 5]]], ['meat', [['meat_game', 12]]], ['hide', [['leather', 3], ['fur', 2]]]];
  const same = (E, o) => SETS.map(([res, l]) => { const a = run(E, res, l, 40, 130), b = run(E, res, l, 40, 130, Object.assign({ one: true }, o)); return { res, l: l.map((x) => x.join(' ')).join(' + '), a, b, ok: !a.bad && a.took > 0 && J(a) === J(b) }; });
  const S1 = same(Ev), S2 = same(Ev, { save: DB.upsertVillageRequest }), show = (S) => S.map((x) => `${x.l}: ${x.a.took}/${x.b.took} 돌 ${x.a.rew}/${x.b.rew}`).join(' · ');
  ok(S1.every((x) => x.ok), '⑩ 한 번에 N개 = 하나씩 N번(쳐 주는 합 · 삯 · 곳간)', show(S1));
  ok(S2.every((x) => x.ok), '⑩ 납품마다 저장했다 다시 읽어도 같음(끝수가 남음)', show(S2));
  hang(3); const pa = man({ grilled_anchovy: 1 }), an = () => { const n0 = got.length; pa.inventory.grilled_anchovy = 1; quiet(() => H.tryVillageDeliver(pa, v.id, RES, undefined)); return got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | '); }, a1 = an(), a2 = an(), rw = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === RES);
  ok(!/삯으로/.test(a1 + a2) && /쌓인 삯/.test(a1) && /한 개 몫이 아직 안 차서/.test(a2) && rw.remain === 2 && rw.filled === 1 && near(rw.slack, 1 - 2 * part.grilled_anchovy, 1e-9), '⑩ 존 — 멸치 하나 뒤 또 하나는 끝수만 메움(삯도 열량만큼이라 둘 다 쌓임) · 게시판 줄은 정수 · 남은 끝수를 실음', a2);
  X.R2 = { item: RES, give: row.give, part: row.part, slack: rw.slack };
  ok(vm.runInContext('onbAskHave({ grilled_crucian: 3 }, R2).have', X) === 1 && vm.runInContext('onbAskHave({ grilled_anchovy: 5 }, R2).have', X) === 0, '⑩ 칸도 끝수를 빼고 셈');

  console.log('\n미끼');
  const eb = (a, b, f) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !f(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };   // 사본이 죽은 빨강은 안 셈
  const carpOk = (E) => { const x = deal(E, 'grilled_carp', 1); return x.ok && x.n === 4 && x.sto[RES] > 0; };
  const b1 = eb('base.concat(Object.keys(_grilled()))', 'base', carpOk), b2 = eb('o[it] = _kcalPart(b / a)', 'o[it] = 1', carpOk);
  ok(carpOk(Ev) && b1.n === 1 && b1.red, '미끼 ㉠ 구운 물고기를 표에서 뺌 → ② 빨강 — 바꾼 자리 1곳', `${b1.n}`);
  ok(b2.n === 1 && b2.red, '미끼 ㉡ 열량 몫을 1 로 → ② 빨강 — 바꾼 자리 1곳', `${b2.n}`);
  const b3 = eb('slack = sum ? _slackOf(row0) : 0', 'slack = 0', (E) => same(E).every((x) => x.ok));
  const b4s = LB.swap(dsrc, '+(r.acc != null ? r.acc : r.filled)', '+r.filled'), b4 = same(Ev, { save: (z, r) => DB.upsertVillageRequest(z, { ...r, acc: undefined }) }).every((x) => x.ok);
  ok(b3.n === 1 && b3.red, '미끼 ㉢ 납품마다 올림 → ⑩ 빨강 — 바꾼 자리 1곳', `${b3.n}`);
  ok(b4s.n === 1 && !b4, '미끼 ㉣ 저장이 끝수를 버림 → ⑩ 빨강 — 바꾼 자리 1곳', `${b4s.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
