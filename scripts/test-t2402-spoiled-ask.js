#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2402-spoiled-ask.js — 부탁 납품은 상한 것을 품목마다 묻는다 (T2402) ===
// ★왜 [지시 T2402] 문이 재화 이름(`meat` · `fruit` · `fish`)으로 상함을 물어, 다 상한 날고기 · 베리 · 낚은 물고기가 삯을 다 받고 새것이 되어 곳간에 들었다.
// 진짜 존(새 세계 · 이 프로세스 안 · `tryVillageDeliver`):
//   ① 상하는 품목이 든 부탁 전부 — 다 상한 것은 안 받음 · 가방 · 삯 · 곳간 그대로 · 까닭 글이 거래소 · 기부 문의 그 글(화면 이름)
//   ② 반쯤 묵은 것은 받고, 그 나이 · 그 이름으로 곳간 장부에 · 드는 양 = 기부 문과 같음
//   ③ 상한 날고기와 성한 사슴·들짐승고기를 같이 들면 성한 것만 · 상한 것은 가방에 · 그 말을 함 · 묶음 둘 가운데 앞이 상했으면 글의 두 수가 맞음
//   ④ 품목을 안 고른 납품([Shift N])은 상한 것만 가진 부탁을 건너뜀 · 그것뿐이면 까닭을 말함
//   ⑤ 묵은 것을 한 번에 · 하나씩 내도 쳐 주는 합 · 삯 · 곳간 양이 같음(T2389)   ⑥ 되돌림 `T2402_SPOIL_ITEM=0` = 종전
//   ⑦ 「지금 할 일」 칸(vm · 제품 글자): 상한 것은 다 모은 것으로 안 세고 까닭을 말함
// 미끼: ㉠ 품목마다 묻는 줄을 뺌 → ① 빨강 · ㉡ 칸이 상한 것도 셈 → ⑦ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2402'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39995)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', VILLAGE_MAX: '2' });
delete process.env.T2402_SPOIL_ITEM;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify, near = (a, b) => Math.abs(a - b) < 2e-3;

(async () => {
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), GL = require(path.join(ROOT, 'server/granary-lots.js')), Sp = require(path.join(ROOT, 'server/spoil.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, D = L.deliverable, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, M = SV.playerVillageDepositMap(), got = [];
  let seq = 0;
  const man = (inv) => { const id = `t2402_${seq++}`; return { pid: id, playerId: id, id, name: '손님', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const say = (n) => got.slice(n).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ');
  const age = (p, it, f) => { H.Lots.reconcile(p, it, p.inventory, H.zoneGameDay()); for (const r of H.Lots.of(p, it)) r.e = (1 - f) * Sp.shelfOf(it); };
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };
  const s0 = Object.assign({}, sto);
  const hang = (rows) => { clear(); for (const k of Object.keys(sto)) sto[k] = s0[k] || 0; for (const r of rows) sto[r.item] = 0; sto.stone = 5000; quiet(() => GL.sync([vil.econ])); for (const r of rows) L.loadRequest(v.id, Object.assign({ qty: 1000, filled: 0, rewItem: 'stone', rewQty: 4000, day: 0 }, r)); };
  const del = (p, res) => { const n0 = got.length; quiet(() => H.tryVillageDeliver(p, v.id, res, undefined)); return say(n0); };
  const lots = (res) => (GL.ledger(vil.econ, res) || []).filter((r) => r.u > 1e-6);
  const body = (t) => t.replace(/^[^가-힣]+/, '');

  // ① 전부
  const pairs = []; for (const res of D.items.keys()) for (const it of Ev.requestItems(D, res)) if (H.Lots.isLot(it)) pairs.push([res, it]);
  const spoiled = (list = pairs) => list.filter(([res, it]) => {
    hang([{ item: res }]); const p = man({ [it]: 10 }); age(p, it, 0); const want = H._spoiledGuardItems(p, [it]), t = del(p, res), KO = H.ITEM_LABEL_SERVER || {};
    return !(want && body(t) === want && (!KO[it] || t.includes(KO[it])) && p.inventory[it] === 10 && !p.inventory.stone && !(sto[res] > 0));
  });
  const bad = spoiled();
  ok(pairs.length > 90 && ['meat/meat_raw', 'fruit/berry', 'fish/carp', 'meat_game/meat_bear', 'smoked_meat/smoked_meat_game'].every((k) => pairs.some((x) => x.join('/') === k)) && !bad.length, '① 다 상한 것은 어느 부탁도 안 받음 · 가방 · 삯 · 곳간 그대로 · 글은 거래소 · 기부 문의 그 글', `${pairs.length}짝 · 어긋난 짝 ${J(bad)}`);
  const one = man({ meat_raw: 3 }); age(one, 'meat_raw', 0); hang([{ item: 'meat' }]); const t1 = del(one, 'meat');
  ok(/날고기 중 3개가 상했습니다/.test(t1) && !/성한 것/.test(t1), '① 글이 화면 이름을 말하고, 성한 것이 없으면 그 말을 안 함', t1);

  // ②
  const some = pairs.filter(([res, it], i) => M[it] && (res !== it || i % 6 === 0));   // 다른 이름으로 드는 짝 전부 + 제 이름 짝 여섯에 하나(시간)
  const half = some.filter(([res, it]) => {
    hang([{ item: res }]); const p = man({ [it]: 10 }); age(p, it, 0.5); const t = del(p, res), rec = lots(res).map((r) => Object.assign({}, r)), u = sto[res];
    hang([{ item: res }]); clear(); const q = man({ [it]: 10 }), c = M[it]; sto[c] = 0; quiet(() => GL.sync([vil.econ])); age(q, it, 0.5); quiet(() => H.tryVillageDonate(q, v.id, { [it]: 10 }));
    return !(p.inventory[it] === 0 && rec.length && rec.every((r) => r.it === it && near(r.f0, 0.5)) && near(rec.reduce((a, r) => a + r.u, 0), u) && near(u, sto[c]));
  });
  ok(!half.length, '② 반쯤 묵은 것은 그 나이 · 그 이름으로 곳간 장부에 · 드는 양은 기부 문과 같음', `${some.length}짝 · 어긋난 짝 ${J(half)}`);

  // ③
  hang([{ item: 'meat', qty: 20, rewQty: 80 }]); const m3 = man({ meat_raw: 5, meat_game: 5 }); age(m3, 'meat_raw', 0); const t3 = del(m3, 'meat');
  ok(m3.inventory.meat_raw === 5 && m3.inventory.meat_game === 0 && m3.inventory.stone === Math.floor(4 * K.econUnitsOf('meat_game', 5) + 1e-4) && lots('meat').every((r) => r.it === 'meat_game') && /상한 날고기는 받지 않습니다/.test(t3), '③ 상한 날고기 곁의 성한 사슴·들짐승고기만 받음', t3);
  hang([{ item: 'fruit' }]); const m4 = man({ berry: 9 }); H.Lots.reconcile(m4, 'berry', m4.inventory, H.zoneGameDay());
  { const a = H.Lots.of(m4, 'berry'), b = a[0], old = Object.assign({}, b, { n: 4, e: 1000 }); b.n = 5; if (b.k != null) old.k = b.k - 1; old.d = b.d - 1; a.unshift(old); } const t4 = del(m4, 'fruit');
  ok(m4.inventory.berry === 9 && /베리 중 4개가 상했습니다/.test(t4) && /성한 것 5개는 그대로/.test(t4), '③ 앞 묶음 넷이 상한 베리 아홉 — 거래소처럼 통째로 거절 · 두 수가 맞음', t4);

  // ④
  hang([{ item: 'meat' }, { item: 'wood', qty: 1500 }]); const m5 = man({ meat_raw: 10, wood: 4 }); age(m5, 'meat_raw', 0); L.claim(v.id, 'wood', 1000); const w0 = sto.wood, t5 = del(m5, undefined);
  ok(m5.inventory.meat_raw === 10 && m5.inventory.wood === 0 && sto.wood > w0, '④ 품목을 안 고르면 상한 고기 부탁을 건너뛰고 나무 부탁에 냄', t5);
  const m6 = man({ meat_raw: 10 }); age(m6, 'meat_raw', 0); const t6 = del(m6, undefined);
  ok(m6.inventory.meat_raw === 10 && /날고기 중 10개가 상했습니다/.test(t6), '④ 낼 것이 상한 것뿐이면 까닭을 말함', t6);

  // ⑤
  const sum = (step) => { hang([{ item: 'meat', qty: 20, rewQty: 50 }]); const p = man({ meat_raw: 6, meat_game: 6 }); age(p, 'meat_raw', 0.4); age(p, 'meat_game', 0.7);
    for (let i = 0; i < 12 / step; i++) { const n0 = got.length; quiet(() => H.tryVillageDeliver(p, v.id, 'meat', step)); if (/!/.test(say(n0))) break; }
    const r = L.board(v.id).find((x) => x.item === 'meat'); return [20 - r.remain, p.inventory.stone || 0, +sto.meat.toFixed(2), p.inventory.meat_raw + p.inventory.meat_game]; };
  const A = sum(12), B = sum(1); ok(A[0] === 11 && A[1] > 0 && A[3] === 0 && J(A) === J(B), '⑤ 묵은 고기를 한 번에 · 하나씩 내도 쳐 주는 합 · 삯 · 곳간 양이 같음', J([A, B]));

  // ⑥
  process.env.T2402_SPOIL_ITEM = '0'; const few = ['meat/meat_raw', 'fruit/berry', 'wheat/wheat'].map((x) => x.split('/')), old = spoiled(few).map((x) => x.join('/')); delete process.env.T2402_SPOIL_ITEM;
  ok(old.includes('meat/meat_raw') && old.includes('fruit/berry') && !old.includes('wheat/wheat') && !spoiled(few).length, '⑥ 되돌림 `T2402_SPOIL_ITEM=0` = 종전 문 · 다시 켜면 막힘', J(old));

  // 정산 함수 — 미끼 사본을 같은 자로
  const deal = (E) => {
    const v2 = { econ: { storage: { stone: 50 } } }, inv = { meat_raw: 3 }, req = { qty: 20, filled: 0 };
    const led = { deliverable: E.buildDeliverable(M), stats: {}, claim: (a, b, x) => { req.filled += x; return { ok: true, take: x, refused: 0, rew: 4, rewItem: 'stone', done: false, req }; }, unclaim: (a, b, x) => { req.filled -= x; } };
    const r = E.deliverToVillage({ ledger: led, vil: v2, vid: 1, inventory: inv, item: 'meat', deposit: SV.playerVillageDeposit, unitsOf: () => 0, spoiled: (it) => (it === 'meat_raw' ? '날고기 상함' : null) });
    return !r.ok && r.err === '날고기 상함' && inv.meat_raw === 3 && req.filled === 0 && !v2.econ.storage.meat;
  };
  ok(deal(Ev), '⑥ 정산 함수가 받은 판정의 까닭 글 그대로 거절');

  // ⑦ 칸
  const row = { item: 'meat', remain: 3, rewQty: 12, give: Ev.requestItems(D, 'meat'), part: D.hunt.get('meat') }, fr = { item: 'fruit', remain: 3, rewQty: 12, give: ['berry'] };
  const KO = { meat: '고기', fruit: '열매', meat_raw: '날고기', meat_game: '사슴·들짐승고기', berry: '베리', crude_blade: '조잡한 돌칼' };
  const panel = (src) => {
    const X = {}; vm.createContext(X);
    const fn = (n) => { const i = src.indexOf(`function ${n}(`); if (i < 0) throw new Error('없음 ' + n); return src.slice(i, src.indexOf('\n}\n', i) + 3); }, cs = (n) => src.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
    vm.runInContext(['ONB_ORE_LONG', 'ONB_HOME_ORE_MIN', 'ONB_SALT', 'ONB_QUEST_FAR', 'onbIsOre', 'onbIsFishAsk'].map(cs).concat(['onbAskI', 'onbRotTxt', 'onbAskHave', 'onbQuestTier', 'onbOreMins', 'onbOreTime', 'onbQuestPick', 'onbPartDone', 'onbPartWhy', 'onbWayStep', 'onbQuestPlan', 'onbHasAsk'].map(fn)).join('\n'), X);
    const lot = (n, s) => [{ n, stage: s, fresh: s === 'spoiled' ? 0 : 0.5 }];
    const plan = (bag, st, r) => { const ls = {}; for (const k in bag) if (st[k]) ls[k] = lot(bag[k], st[k]);
      X.I = { bag, lots: ls, nearVid: 1, itemKo: (x) => KO[x] || x, toolCfg: { bare: {}, via: {}, verbs: { attack: { make: 'crude_blade', act: '싸울' } } }, boards: () => ({ rows: [r] }), anchor: () => ({ x: 0, y: 0, name: '어촌8' }), me: { x: 0, y: 0 } };
      const p = vm.runInContext("onbQuestPlan(I, (x) => '[' + x + ']', { near: 1 })", X); return { d: !!p.deliver, has: vm.runInContext('onbHasAsk(I, { vid: 1 })', X), t: p.guide.join('') }; };
    return [plan({ meat_raw: 3 }, { meat_raw: 'spoiled' }, row), plan({ berry: 3 }, { berry: 'spoiled' }, fr), plan({ meat_raw: 3 }, { meat_raw: 'wilt' }, row), plan({ berry: 3 }, { berry: 'wilt' }, fr), plan({ meat_raw: 3, meat_game: 4 }, { meat_raw: 'spoiled', meat_game: 'wilt' }, row)];
  };
  const seven = (src) => { const [a, b, c, d, e] = panel(src); return !a.d && !a.has && /가방의 날고기에 상한 것이 있어 마을이 받지 않습니다/.test(a.t) && !b.d && !b.has && /가방의 베리에 상한 것이 있어/.test(b.t) && c.d && c.has && d.d && d.has && e.d && /사슴·들짐승고기 4개를 모았습니다/.test(e.t) && !/상한 것이 있어/.test(c.t + d.t); };
  ok(seven(LSRC), '⑦ 칸 — 상한 것은 다 모은 것으로 안 세고 화면 이름으로 까닭을 말함 · 시든 것은 종전대로 납품', J(panel(LSRC).slice(0, 2).map((x) => x.t)));

  console.log('\n미끼');
  const m1 = LB.swap(ESRC, 'if (w) whyBad[it] = w;', 'if (w) void w;'), m2 = LB.swap(LSRC, 'if (!rot.length) return I;', 'if (rot) return I;');
  let r1 = false, r2 = false; try { r1 = m1.n === 1 && !deal(loadEvents(m1.src)); } catch (e) {} try { r2 = m2.n === 1 && !seven(m2.src); } catch (e) {}
  ok(m1.n === 1 && r1, '미끼 ㉠ 품목마다 묻는 줄을 뺌 → ① 의 정산 빨강 — 바꾼 자리 1곳', `${m1.n}`);
  ok(m2.n === 1 && r2, '미끼 ㉡ 칸이 상한 것도 셈 → ⑦ 빨강 — 바꾼 자리 1곳', `${m2.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
