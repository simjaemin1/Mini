#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2378-hunt-pay.js — 가죽 · 고기 부탁은 짐승을 잡아 얻는 꼴도 받는다 (T2378) ===
// ★왜 [지시 T2378 · T2374 가 찾음] 부탁은 가죽(`hide`) · 날고기(`meat_raw`)만 받는데 짐승은 무두질 가죽 · 모피 · 사슴·들짐승고기를 내줘 사냥으로는 못 채웠다.
// 진짜 존(새 세계 · 이 프로세스 안):
//   ① 실제 길 — 돌칼 든 사람이 사슴을 `tryAttack` 으로 잡아 `butcherCorpse` 로 손질 → 그 가방 그대로 가죽 · 고기 부탁에 `tryVillageDeliver`
//   ② 가죽 부탁: 무두질 가죽 1 · 모피 1 = 가죽 1(곳간 칸 · 삯 · 진척 같음 · 곳간에 새 이름 0)
//   ③ 고기 부탁: 몫 = 열량 비 0.8(합을 올림) — 낱개 1 ~ 10 의 세는 수 · 남은 몫을 넘으면 그만큼만 · 돌 삯도 곡식 삯도 낸 열량만큼(판정 125)
//   ④ 곳간 로트 장부: 고기 칸에 그 고기 이름으로 들고 장부 합 = 칸 재고(사슴·들짐승고기 칸은 그대로)
//   ⑤ 상한 고기는 안 받음 · 게시판 줄 `give` · `part` · 품목 안 고른 납품
//   ⑥ 부탁 납품만: 거래소 · 기부는 무두질 가죽을 여전히 안 받음 · 넣기 표 무변
//   ⑦ 되돌림 `T2378_HUNT_PAY=0` = 종전 거절
//   ⑧ 칸(vm · 제품 글자): 섞어 모아도 납품을 권하고 가진 이름으로 말함 · 덜 모았으면 받는 이름을 말함 · 삯이 가방 0개인 줄은 끼니로 안 권함
// 미끼: ㉠ 옛 문(넣기 표만) → ② 빨강 · ㉡ 부탁 칸으로 넣기를 뺌 → ② 빨강 · ㉢ 열량 몫을 1 로 → ③ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2378'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39978)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
delete process.env.T2378_HUNT_PAY;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify, near = (a, b) => Math.abs(a - b) < 1e-3;

(async () => {
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), GL = require(path.join(ROOT, 'server/granary-lots.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  H.__e2eFreezeZoneDay(true);   // 갓 잡은 고기가 도는 사이 늙지 않게(값 단언)
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, M = SV.playerVillageDepositMap();
  const got = []; let seq = 0;
  const man = (inv) => { const id = `t2378_${seq++}`; return { pid: id, playerId: id, id, name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };   // 다 찬 부탁은 안 걸린 것과 같다
  const hang = (item, qty, rew, rq) => { clear(); sto.stone = 500; sto.food = 500; L.loadRequest(v.id, { item, qty, filled: 0, rewItem: rew || 'stone', rewQty: rq || 4 * qty, day: 0 }); };
  //   부탁 하나를 걸고 한 번 냄 → { bag, 곳간에서 바뀐 칸, 삯(돌), 남은 부탁, 알림 }
  const give = (inv, item, qty, o = {}) => {
    hang(item, qty, o.rew, o.rq); const p = o.p || man(inv), a = Object.assign({}, sto), s0 = p.inventory.stone || 0, n0 = got.length;
    if (o.pre) o.pre(p);
    quiet(() => H.tryVillageDeliver(p, v.id, o.auto ? null : item, undefined));
    const d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(sto)])) { const x = +((sto[k] || 0) - (a[k] || 0)).toFixed(4); if (x) d[k] = x; }
    const row = L.board(v.id).find((r) => r.item === item);
    return { p, bag: p.inventory, d, rew: (p.inventory.stone || 0) - s0, left: row ? row.remain : 0, txt: got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ') };
  };

  const paid = (it, n) => Math.floor(4 * K.econUnitsOf(it, n) + 1e-4);   // ★[T2420] 돌 삯도 낸 고기의 곳간 단위만큼(하나에 돌 4 짜리 부탁 · 끝수는 내림)
  // ① 실제 길
  const h = man({}); h.toolItems = [{ id: 'sp', type: 'crude_blade', d: 100, max: 100 }]; h.equipped = 'sp';
  const c0 = H.corpses.size, deer = quiet(() => H.spawnMob('deer', { x: h.x + 10, y: h.y })), why0 = got.length;
  let hits = 0;
  for (; hits < 40 && H.mobs.has(deer.mid); hits++) { h.x = deer.x - 10; h.y = deer.y; h.lastAttackAt = 0; await H.tryAttack(h); await new Promise((r) => setTimeout(r, 60)); }   // 색인은 틱이 채운다
  const cp = [...H.corpses.values()].find((c) => c.killerPid === h.playerId);
  if (cp) { h.x = cp.x; h.y = cp.y; quiet(() => H.butcherCorpse(h, cp.cid)); }
  const loot = Object.assign({}, h.inventory); h.x = C(v.cx); h.y = C(v.cy);
  const lh = give(null, 'hide', 1, { p: h }), lm = give(null, 'meat', 1, { p: h });
  ok(H.corpses.size === c0 && loot.meat_game > 0 && loot.leather > 0 && !(loot.hide > 0) && !(loot.meat_raw > 0) && lh.left === 0 && lm.left === 0 && lh.rew === 4 && lm.rew === paid('meat_game', 1) && lm.rew > 0 && h.inventory.leather === loot.leather - 1 && h.inventory.meat_game === loot.meat_game - 1,
    '① 사슴을 잡아 손질한 가방 그대로 가죽 부탁 · 고기 부탁을 채우고 삯을 받음', cp ? `때림 ${hits} · 얻은 것 ${J(loot)} · ${lh.txt} · ${lm.txt}` : got.slice(why0).map((m) => m.text).filter(Boolean).slice(0, 2).join(' | '));

  // ②
  const R = give({ hide: 1 }, 'hide', 2), A = ['leather', 'fur'].map((it) => give({ [it]: 1 }, 'hide', 2));
  ok(R.d.hide === 1 && R.rew === 4 && A.every((x, i) => J(x.d) === J(R.d) && x.rew === R.rew && x.left === 1 && !(x.bag[['leather', 'fur'][i]] > 0)), '② 무두질 가죽 1 · 모피 1 = 가죽 1(곳간 칸 · 삯 · 진척이 같음 · 새 칸 0)', J(A.map((x) => x.d)));
  const mx = give({ hide: 1, leather: 1, fur: 3 }, 'hide', 3);
  ok(mx.d.hide === 3 && mx.bag.hide === 0 && mx.bag.leather === 0 && mx.bag.fur === 2 && mx.left === 0 && mx.rew === 12, '② 섞어 내면 남은 몫만 받고 나머지는 가방에', J(mx.bag));

  // ③
  const k = K.kcalOf('meat_game') / K.kcalOf('meat_raw'), u = K.econUnitsOf('meat_game', 1), tab = [], TAB = [1, 2, 3, 4, 4, 5, 6, 7, 8, 8];
  for (let n = 1; n <= 10; n++) { const x = give({ meat_game: n }, 'meat', 20); tab.push(20 - x.left); if (!near(x.d.meat, u * n) || x.bag.meat_game !== 0 || x.d.meat_game) tab.push(`칸 ${J(x.d)}`); }
  ok(k === 0.8 && J(tab) === J(TAB), '③ 낱개 1 ~ 10 → 부탁에 세는 수(0.8 몫의 합을 올림) · 고기 칸에 열량만큼', J(tab));
  const cap = give({ meat_game: 10 }, 'meat', 4), r1 = give({ meat_raw: 1 }, 'meat', 1), g1 = give({ meat_game: 1 }, 'meat', 1);
  ok(cap.left === 0 && cap.bag.meat_game === 6 && /6개는 남은 몫을 넘어 돌려받았습니다/.test(cap.txt) && r1.rew === paid('meat_raw', 1) && g1.rew === paid('meat_game', 1) && r1.rew > g1.rew && g1.rew > 0, '③ 남은 몫 4 에 열을 내면 넷만 받음 · 돌 삯도 낸 고기의 열량만큼(T2416)', J([cap.bag, r1.rew, g1.rew]));
  const fo = give({ meat_game: 10 }, 'meat', 8, { rew: 'food', rq: 40 });
  ok(near(fo.bag.food, Math.floor(K.itemsOf('food', u * 10).items)) && fo.left === 0, '③ 곡식 삯은 낸 고기의 열량만큼(판정 125)', J(fo.bag));

  // ④
  const L0 = GL.ledger(vil.econ, 'meat').reduce((a, r) => a + r.u, 0), G0 = J(GL.ledger(vil.econ, 'meat_game')), s0 = sto.meat || 0;
  const z = give({ meat_game: 3 }, 'meat', 9), rec = GL.ledger(vil.econ, 'meat'), L1 = rec.reduce((a, r) => a + r.u, 0);
  ok(GL.attached(vil.econ) && near(L1 - L0, u * 3) && near(L1, sto.meat) && near(sto.meat - s0, u * 3) && rec.some((r) => r.it === 'meat_game') && J(GL.ledger(vil.econ, 'meat_game')) === G0, '④ 곳간 로트 장부도 고기 칸에 그 고기로 · 합 = 재고', `${L1.toFixed(4)} = ${sto.meat}`);

  // ⑤
  const old = give({ meat_game: 2 }, 'meat', 2, { pre: (p) => { H.Lots.reconcile(p, 'meat_game', p.inventory, 0); for (const r of H.Lots.of(p, 'meat_game')) r.e = (+r.e || 0) + 1000; } });
  ok(old.left === 2 && old.bag.meat_game === 2 && !old.d.meat && /상한 것을 받지 않습니다/.test(old.txt), '⑤ 상한 고기는 안 받고 그대로 돌려줌', old.txt);
  hang('meat', 1); const row = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat');
  hang('hide', 1); const rowH = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'hide');
  ok(J([row.give, row.part, rowH.give, rowH.part]) === J([['meat_raw', 'meat_game', 'meat_bear', 'meat_chicken'], { meat_game: 0.8, meat_bear: 1, meat_chicken: 0.4433 }, ['hide', 'leather', 'fur'], { leather: 1, fur: 1 }]) && give({ fur: 1 }, 'hide', 1, { auto: true }).left === 0 && give({ meat_game: 1 }, 'meat', 1, { auto: true }).left === 0, '⑤ 게시판 줄에 받는 이름과 몫 · 품목을 안 고른 납품(Shift N)도 채움', J([row.give, rowH.give]));

  // ⑥
  const D = L.deliverable, dep = SV.playerVillageDeposit(vil, { leather: 3 }, { leather: 3 }), q = SV.villageTradeQuote(v.id, C(v.cx), C(v.cy), 'leather', 'stone', 1, null, {});
  ok(!dep.ok && !!(q && q.err) && !M.leather && !M.fur && M.meat_game === 'meat_game' && J([D.items.get('hide'), D.items.get('meat')]) === '[["hide"],["meat_raw"]]' && D.toEcon.get('hide') === 'hide' && D.toEcon.get('meat') === 'meat_raw' && !D.fromEcon.has('leather'), '⑥ 거래소 · 기부는 무두질 가죽을 여전히 안 받음 · 거래 품목 표 무변', J([dep.err, q && q.err]));

  // 정산 함수 하나로 옛 · 미끼 사본을 같은 자로 잰다
  const deal = (E, res, it, n) => {
    const vil2 = { econ: { storage: { stone: 50 } } }, inv = { [it]: n }, req = { qty: 20, filled: 0 };
    const led = { deliverable: E.buildDeliverable(M), stats: {}, claim: (a, b, w) => { req.filled += w; return { ok: true, take: w, refused: 0, rew: 4, rewItem: 'stone', done: false, req }; }, unclaim: (a, b, w) => { req.filled -= w; } };
    const r = E.deliverToVillage({ ledger: led, vil: vil2, vid: 1, inventory: inv, item: res, want: n, deposit: SV.playerVillageDeposit });
    return { ok: r.ok, err: r.err || '', n: req.filled, sto: vil2.econ.storage };
  };
  const hideOk = (E) => { const x = deal(E, 'hide', 'leather', 1); return x.ok && x.sto.hide === 1 && x.sto.leather === undefined; }, meatOk = (E) => { const x = deal(E, 'meat', 'meat_game', 10); return x.ok && x.n === 8 && x.sto.meat > 0; };
  process.env.T2378_HUNT_PAY = '0'; const off = [deal(Ev, 'hide', 'leather', 1), deal(Ev, 'meat', 'meat_game', 1)]; delete process.env.T2378_HUNT_PAY;
  ok(hideOk(Ev) && meatOk(Ev) && off.every((x) => !x.ok && x.err === '그만큼 갖고 있지 않습니다.' && x.n === 0), '⑦ 되돌림 `T2378_HUNT_PAY=0` = 종전 거절', off[0].err);

  // ⑧ 칸
  const X = {}; vm.createContext(X);
  const fn = (n) => { const i = LSRC.indexOf(`function ${n}(`); if (i < 0) throw new Error('없음 ' + n); return LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3); }, cs = (n) => LSRC.match(new RegExp(`^const ${n} = .*$`, 'm'))[0];
  vm.runInContext(['ONB_ORE_LONG', 'ONB_HOME_ORE_MIN', 'ONB_SALT', 'ONB_QUEST_FAR', 'onbIsOre', 'onbIsFishAsk'].map(cs).concat(['onbAskI', 'onbRotTxt', 'onbAskHave', 'onbQuestTier', 'onbOreMins', 'onbOreTime', 'onbQuestPick', 'onbPartDone', 'onbPartWhy', 'onbWayStep', 'onbQuestPlan', 'onbHasAsk', 'onbBoardFoodPick'].map(fn)).join('\n'), X);
  const KO = { hide: '가죽', leather: '무두질 가죽', fur: '모피', meat_raw: '날고기', meat_game: '사슴·들짐승고기', crude_blade: '조잡한 돌칼' };
  const plan = (bag, r) => { X.I = { bag, nearVid: 1, itemKo: (x) => KO[x] || x, toolCfg: { bare: {}, via: {}, verbs: { attack: { make: 'crude_blade', act: '싸울' } } }, boards: () => ({ rows: [r] }), anchor: () => ({ x: 0, y: 0, name: '어촌8' }), me: { x: 0, y: 0 } }; const p = vm.runInContext("onbQuestPlan(I, (x) => '[' + x + ']', { near: 1 })", X); return { d: !!p.deliver, use: p.use, t: p.guide.join(''), has: vm.runInContext('onbHasAsk(I, { vid: 1 })', X) }; };
  const hr = { item: 'hide', remain: 3, rewQty: 87, give: rowH.give, part: rowH.part }, p1 = plan({ leather: 1, fur: 2 }, hr), p2 = plan({ leather: 1, fur: 1 }, hr);
  const p3 = plan({ meat_game: 5 }, { item: 'meat', remain: 5, rewQty: 1, give: row.give, part: row.part }), p4 = plan({ meat_game: 1 }, { item: 'meat', remain: 1, rewQty: 1, give: row.give, part: row.part });
  ok(p1.d && p1.has && /무두질 가죽 1개 · 모피 2개를 모았습니다/.test(p1.t) && J(p1.use) === J({ leather: 1, fur: 2 }) && !p2.d && !p2.has && /짐승을 잡아 얻습니다 — 조잡한 돌칼이 있어야/.test(p2.t) && /무두질 가죽 · 모피도 받습니다/.test(p2.t), '⑧ 섞어 모은 가죽 셋이면 납품을 권함 · 둘이면 얻는 길과 받는 이름', `${p1.t} / ${p2.t}`);
  ok(!p3.d && !p3.has && p4.d && p4.has, '⑧ 고기 셈이 서버와 같음(다섯 = 넷 몫 → 아직 · 하나 = 하나 몫 → 납품)', p3.t);
  X.B = (n) => ({ vid: 1, rows: [{ item: 'meat', qty: 1, remain: 1, rewItem: 'food', rewQty: 0.612245, rewN: n, give: row.give, part: row.part }] });
  ok(vm.runInContext('onbBoardFoodPick(B(0), { food: { hunger: 30 } }, { meat_game: 1 }) === null && !!onbBoardFoodPick(B(1), { food: { hunger: 30 } }, { meat_game: 1 })', X), '⑧ 삯이 가방 0개인 줄은 끼니로 안 권함');

  console.log('\n미끼');
  const eb = (a, b, f) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !f(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };   // 사본이 죽은 빨강은 안 셈
  const b1 = eb('return h ? base.concat(Object.keys(h)) :', 'return h ? base :', hideOk), b2 = eb('if (it === _srt || (_hunt && _hunt[it]))', 'if (it === _srt)', hideOk), b3 = eb('meat_game: Math.abs(b / a - 1) <= HUNT_SAME ? 1 :', 'meat_game: Math.abs(b / a - 1) <= 9 ? 1 :', meatOk);
  ok(b1.n === 1 && b1.red, '미끼 ㉠ 옛 문(넣기 표만) → ② 빨강 — 바꾼 자리 1곳', `${b1.n}`);
  ok(b2.n === 1 && b2.red, '미끼 ㉡ 부탁 칸으로 넣기를 뺌 → ② 빨강 — 바꾼 자리 1곳', `${b2.n}`);
  ok(b3.n === 1 && b3.red, '미끼 ㉢ 열량 몫을 1 로 → ③ 빨강 — 바꾼 자리 1곳', `${b3.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
