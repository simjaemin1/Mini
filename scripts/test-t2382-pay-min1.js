#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2382-pay-min1.js — 삯이 가방에 0개로 드는 부탁은 세우지 않는다 (T2382) ===
// ★왜 [지시 T2382 · T2378 이 찾음] 고기 1개 부탁의 곡식 삯은 열량대로(판정 131) 0.612 단위라 받는 쪽 내림으로 0개였다 — 사냥꾼이 낸 뒤 아무것도 못 받았다.
// 진짜 존(새 세계 · 이 프로세스 안) — 곳간 · 쓰는 양만 놓고 하루 재기(`scanDay`)로 게시판이 스스로 세운 부탁을 본다:
//   ⓪ 돌도 있는 마을: 고기 1개 부탁은 삯이 돌로 서고 개수는 그대로(다른 삯이 먼저)
//   ① 곡식뿐인 마을: 고기 · 물고기 · 열매 부탁이 삯 1개가 되는 가장 적은 개수로 서고 하나 적으면 0개 · 장부 약속(`rewQty`)은 종전 값 · 약초는 열 배를 넘어(103개) 안 섬
//   ② 그 고기 부탁을 날고기로도 사슴·들짐승고기로도 채우면 곡식이 1개 이상 · 낸 열량보다 많이 안 줌
//   ③ 하루 쓰는 양이 이미 넉넉하면 개수 · 삯 그대로
//   ④ 모자라게 내면 안 받고 가방 그대로(품목을 안 골라도) · 큰 물고기 하나는 그 열량만큼 삯을 줌
//   ⑤ 어느 짝이든(부탁 × 삯 전부) 가장 적은 개수에서 1개 이상 · 하나 적으면 0개
//   ⑥ 되돌림 `T2382_PAY_MIN1=0` = 고기 1개 · 삯 0개 / 저장된 옛 0개 부탁은 그대로 읽힘
//   ⑦ 칸(제품 글자): 낸 열량으로 곡식 1개가 될 때만 끼니로 권함 · 되돌림 `whole` 줄은 다 모은 뒤에만
// 미끼: ㉠ 0개 삯을 안 가림 → ① 빨강 · ㉡ 사냥 꼴을 안 봄 → ② 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2382'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39982)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
delete process.env.T2382_PAY_MIN1;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };
const J = JSON.stringify;

(async () => {
  const T0 = Date.now();
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const Ev = require(EF), K = require(path.join(ROOT, 'server/kcal.js')), IC = require(path.join(ROOT, 'server/item-counts.js')), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  const T1 = Date.now(); H.__e2eFreezeZoneDay(true);
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), E = vil.econ, M = SV.playerVillageDepositMap(), D = L.deliverable;
  const got = []; let seq = 0;
  const man = (inv) => { const id = `t2382_${seq++}`; return { pid: id, playerId: id, id, name: '사냥꾼', persistent: false, x: C(v.cx), y: C(v.cy), floor: 0, isNpc: false, isDown: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv,
    toolItems: [], equipment: [], equipSlots: {}, equipped: null, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, vx: 0, vy: 0, lastAttackAt: 0, lastRangedAt: 0, vp: 0, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } }; };

  //   게시판이 스스로 세우게 — 이 마을 하나만 든 세계 · 그 장부로 하루 잰다. store = 곳간 · use = 하루 쓰는 양 → { 품목: 부탁 }
  const post = (EE, store, use) => {
    const ev = { id: 'x', name: '시험', npcs: E.npcs, houses: [], storage: Object.assign({}, store), _consEMA: Object.assign({}, use), _prodEMA: {}, _price: {} };
    const led = EE.createLedger({ vidOf: () => 1, depositMap: M }), w = { day: 100, villages: [ev], caravans: [] };
    led.prime(w); for (let d = 101; d < 108; d++) { w.day = d; led.scanDay(w, d, {}); }
    const out = {}; for (const r of led.board(1)) out[r.item] = r; return { out, led, ev };
  };
  const bagOf = (r, DD) => IC.got(r.rewQty, DD.toEcon.get(r.rewItem), K);
  const GRAIN = { food: 1e7 }, USE = { meat: 1, fish: 1, fruit: 1, herb: 1, food: 1 };

  // ①
  const P = post(Ev, GRAIN, USE), off0 = (() => { process.env.T2382_PAY_MIN1 = '0'; try { return post(Ev, GRAIN, USE); } finally { delete process.env.T2382_PAY_MIN1; } })();
  const WANT = { meat: 3, fish: 6, fruit: 10 }, rows = Object.keys(WANT).map((k) => P.out[k]);
  const one = (E1, r, q) => E1.t2382Items(Object.assign({}, r, { qty: q }), D);
  ok(rows.every((r) => r && r.rewItem === 'food' && r.qty === WANT[r.item] && bagOf(r, D) >= 1 && one(Ev, r, r.qty) >= 1 && one(Ev, r, r.qty - 1) === 0), '① 곡식뿐인 마을 — 고기 3 · 물고기 6 · 열매 10개로 서고 삯이 1개 · 하나 적으면 0개', J(rows.map((r) => r && [r.item, r.qty, r.rewQty])));
  ok(!P.out.herb && off0.out.herb && off0.out.herb.qty === 1 && bagOf(off0.out.herb, D) === 0 && Ev.t2382Min('herb', 'food', D) === 103, '① 약초 1개 → 103개(열 배 넘게)는 안 세움', J(Object.keys(P.out)));
  ok(rows.every((r) => r && off0.out[r.item] && r.rewQty0 === off0.out[r.item].rewQty0 && r.qty > off0.out[r.item].qty), '① 장부 약속(하루 재검증이 읽는 값)은 종전 그대로', J(rows.map((r) => r && r.rewQty0)));

  // ② ④ 진짜 존의 납품 문으로
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };
  const give = (inv, item, qty, o = {}) => {
    if (!o.keep) { clear(); E.storage.food = 500; L.loadRequest(v.id, { item, qty, filled: 0, rewItem: 'food', rewQty: 1, day: 0 }); }   // `keep` = 걸린 부탁에 이어 냄
    const p = o.p || man(inv), n0 = got.length; quiet(() => H.tryVillageDeliver(p, v.id, o.auto ? null : item, undefined));
    const row = L.board(v.id).find((r) => r.item === item);
    return { p, food: p.inventory.food || 0, bag: p.inventory, left: row.remain, txt: got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ') };
  };
  const q = P.out.meat ? P.out.meat.qty : 1, raw = give({ meat_raw: 5 }, 'meat', q), game = give({ meat_game: 5 }, 'meat', q), mix = give({ meat_raw: 1, meat_game: 2 }, 'meat', q);
  const cap = (n, it) => Math.floor(K.econUnitsOf(it, n) + 1e-6);
  ok([raw, game, mix].every((x) => x.left === 0 && x.food === 1) && raw.food <= cap(q, 'meat_raw') && raw.bag.meat_raw === 5 - q, '② 날고기 · 사슴·들짐승고기 · 섞은 것 — 어느 것으로 채워도 곡식 1개 · 낸 열량을 안 넘음', J([raw.food, game.food, mix.food]));

  // ⓪ ③
  const both = { food: 1e7, stone: 1e6 }, uB = { meat: 1, food: 1, stone: 1 }, st = post(Ev, both, uB).out.meat;
  process.env.T2382_PAY_MIN1 = '0'; const st0 = post(Ev, both, uB).out.meat; delete process.env.T2382_PAY_MIN1;
  ok(st0 && st0.rewItem === 'food' && bagOf(st0, D) === 0 && st && st.qty === 1 && st.rewItem === 'stone' && bagOf(st, D) >= 1, '⓪ 돌도 있으면 고기 1개 그대로 · 삯이 곡식 0개에서 돌로', J([st0 && [st0.qty, st0.rewItem], st && [st.qty, st.rewItem, st.rewQty]]));
  const big = post(Ev, GRAIN, { meat: 20, food: 1 }).out.meat;
  ok(big && big.qty === 20 && big.rewItem === 'food' && bagOf(big, D) >= 1, '③ 쓰는 양이 넉넉한 부탁(고기 20)은 개수 · 삯 그대로', J(big && [big.qty, big.rewQty]));

  // ④
  //   ★[T2389 · PM 12-25] 부탁이 끝수를 기억한 뒤로는 모자라게 내도 받고 쌓는다(다 채우면 곡식 1개 — 나눠 내도) · 종전 "모아 한 번에" 문은 되돌림 `T2389_PAY_SUM=0` 에서만 선다
  const few = give({ meat_game: 1 }, 'meat', q), two = give({ meat_game: 2 }, 'meat', q, { auto: true }), rest = (two.p.inventory.meat_game = 1, give(null, 'meat', q, { p: two.p, keep: true }));
  ok(few.left === q - 1 && few.bag.meat_game === 0 && !few.food && two.left === q - 2 && !two.food && /쌓인 삯 0\.\d+/.test(few.txt) && rest.left === 0 && rest.food === 1, '④ 모자라게 내도 받고 삯을 쌓음 · 둘 내고 하나 더 내면 곡식 1개 · 품목을 안 골라도 같음', `${few.txt} / ${rest.txt}`);
  process.env.T2389_PAY_SUM = '0'; const few0 = give({ meat_game: 1 }, 'meat', q), two0 = give({ meat_game: 2 }, 'meat', q, { auto: true }); clear(); L.loadRequest(v.id, { item: 'meat', qty: q, filled: 0, rewItem: 'food', rewQty: 1, day: 0 });
  const bd0 = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat'); delete process.env.T2389_PAY_SUM;
  ok(few0.left === q && few0.bag.meat_game === 1 && !few0.food && two0.left === q && two0.bag.meat_game === 2 && /고기 3개를 모아 한 번에 내야 삯이 나옵니다/.test(few0.txt) && few0.txt === two0.txt, '④ 되돌림(끝수를 안 기억) = 모자라게 내면 안 받고 가방 그대로', few0.txt);
  const F6 = Object.keys(M).filter((it) => M[it] === 'fish').sort((a, b) => K.kcalOf(b) - K.kcalOf(a))[0];
  const nBig = Math.ceil(2450 / K.kcalOf(F6)), fish = give({ [F6]: nBig }, 'fish', 6);
  ok(nBig < 3 ? (fish.left === 6 - nBig && fish.food === cap(nBig, F6)) : (nBig < 6 && fish.food === cap(nBig, F6) && fish.left === 6 - nBig), '④ 큰 물고기는 모자라도 그 열량이 곡식 1개를 넘으면 받고 그만큼 줌', `${F6} ${nBig}마리 → 곡식 ${fish.food}`);
  clear(); L.loadRequest(v.id, { item: 'meat', qty: q, filled: 0, rewItem: 'food', rewQty: 1, day: 0 });
  const bd = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat');

  if (process.env.T2382_T) console.error('띄움', T1 - T0, 'ms · 여기까지', Date.now() - T0);
  // ⑤
  let pairs = 0; const bad = [], kc = new Map(), kcOf = (it) => { if (!kc.has(it)) kc.set(it, K.kcalOf(it) || 0); return kc.get(it); }, seen = new Set();   // 열량이 같은 짝은 답이 같다 — 하나씩만
  for (const res of D.fromEcon) for (const rw of D.toEcon.keys()) {
    if (rw === res) continue; const key = `${D.hunt.has(res) ? res : ''}${kcOf(D.items.get(res)[0])}|${kcOf(D.toEcon.get(rw))}`; if (seen.has(key)) continue; seen.add(key);
    const m = Ev.t2382Min(res, rw, D); if (m == null) continue; pairs++;
    if (!(one(Ev, { item: res, rewItem: rw }, m) >= 1) || (m > 1 && one(Ev, { item: res, rewItem: rw }, m - 1) >= 1)) bad.push(`${res}→${rw} ${m}`);
  }
  ok(pairs > 400 && !bad.length, '⑤ 부탁 × 삯 모든 짝(열량이 다른 것끼리)에서 가장 적은 개수', `${pairs}짝 · 어긋남 ${bad.length} ${bad.slice(0, 3)}`);

  // ⑥
  const o1 = off0.out.meat; clear(); L.loadRequest(v.id, { item: 'meat', qty: 1, filled: 0, rewItem: 'food', rewQty: 1, day: 0 });
  const oldRow = SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows.find((r) => r.item === 'meat');
  ok(o1 && o1.qty === 1 && bagOf(o1, D) === 0 && oldRow && oldRow.qty === 1 && !oldRow.whole && give({ meat_raw: 1 }, 'meat', 1).left === 0, '⑥ 되돌림 = 고기 1개 · 삯 0개 · 저장된 옛 1개 부탁은 종전처럼 읽히고 받음', J(o1 && [o1.qty, o1.rewQty]));

  // ⑦
  const X = {}; vm.createContext(X); const i = LSRC.indexOf('function onbBoardFoodPick('); vm.runInContext(LSRC.slice(i, LSRC.indexOf('\n}\n', i) + 3), X);
  X.R = { vid: 1, rows: [Object.assign({}, bd, { rewN: 1 })] };
  const fp = (bag) => { X.bag = bag; return vm.runInContext('onbBoardFoodPick(R, { food: { hunger: 30 } }, bag)', X); };
  ok(bd && !bd.whole && fp({ meat_game: 1 }) === null && fp({ meat_raw: 1 }) === null && fp({ meat_game: 2 }) === null && J([(fp({ meat_raw: 2 }) || {}).n, (fp({ meat_raw: 2 }) || {}).rewN]) === '[2,1]' && J([(fp({ meat_game: 3 }) || {}).n, (fp({ meat_game: 3 }) || {}).rewN]) === '[3,1]', '⑦ 칸은 낸 열량으로 곡식 1개가 될 때만 끼니로 권함(날고기 둘 · 사냥 고기 셋)', J([fp({ meat_raw: 2 }), fp({ meat_game: 3 })]));
  X.R = { vid: 1, rows: [Object.assign({}, bd0, { rewN: 1 })] };
  ok(bd0 && bd0.whole === true && fp({ meat_game: 1 }) === null && fp({ meat_raw: 2 }) === null && J([(fp({ meat_game: 3 }) || {}).n, (fp({ meat_game: 3 }) || {}).rewN]) === '[3,1]', '⑦ 되돌림(끝수를 안 기억) = 다 모은 뒤에만 끼니로 권함', J([bd0 && bd0.whole, fp({ meat_game: 3 })]));

  console.log('\n미끼');
  const eb = (a, b, f) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !f(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };   // 사본이 죽은 빨강은 안 셈
  const raised = (EE) => { const r = post(EE, GRAIN, USE).out.meat; if (!r) throw new Error('부탁이 안 섬'); return bagOf(r, D) >= 1; };
  const huntPays = (EE) => { const n = EE.t2382Min('meat', 'food', D); if (!(n > 0)) throw new Error('셈이 죽음'); return cap(Math.floor((n - 1) / 0.8 + 1e-9) + 1, 'meat_game') >= 1; };
  const b1 = eb('pays0 = (qty, c, rq) => t82 &&', 'pays0 = (qty, c, rq) => false &&', raised), b2 = eb('h = D.hunt && D.hunt.get(item), GI', 'h = null, GI', huntPays);
  ok(raised(Ev) && b1.n === 1 && b1.red, '미끼 ㉠ 0개 삯을 안 가림 → ① 빨강 — 바꾼 자리 1곳', `${b1.n}`);
  ok(huntPays(Ev) && b2.n === 1 && b2.red, '미끼 ㉡ 사냥 꼴을 안 봄 → ② 빨강 — 바꾼 자리 1곳', `${b2.n}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
