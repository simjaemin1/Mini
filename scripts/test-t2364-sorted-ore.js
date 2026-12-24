#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t2364-sorted-ore.js — 광석 부탁은 플레이어가 캐서 가려낸 꼴도 받는다 (T2364) ===
// ★왜 [지시 T2364 · T2358 이 서버 함수로 확인] 캔 돌덩이를 가려내면 「금」 · 「은」이 나오는데 부탁은 「금 광석」 · 「은 광석」만 받아, 캐서는 영영 못 채웠다.
// 진짜 존(새 세계 · 이 프로세스 안 · 마을 광종 여덟 모두):
//   ① 돌덩이 3.5 kg → `trySortOre` → 그 품목으로 `tryVillageDeliver`: 가방에서 1 빠짐 · 곳간 그 광석 칸 +1 · 곳간에 새 이름 0 · 삯과 부탁 진척 = 광석 1개 납품과 같음
//   ② 품목 안 고른 납품(Shift N)도 그 부탁을 찾음 · 게시판 줄 `give` 에 가려낸 꼴이 실림
//   ③ 섞어 냄(광석 1 + 가려낸 것 5 · 부탁 3) → 셋만 받고 나머지는 가방에 · 삯은 부탁 전액 한 번
//   ④ 부탁 납품만: 거래소 · 기부(`playerVillageDeposit`)는 가려낸 금을 여전히 안 받음 · 거래 품목 표 무변 · 곳간이 제 이름으로 받는 소금은 「소금 광석」 부탁에 안 쳐 줌
//   ⑤ 되돌림 `T2364_SORTED_ORE=0` = 종전 거절 글
//   ⑥ 칸(vm · 제품 글자): 짐이 무거워 내려놓을 것을 고를 때 부탁이 받는 가려낸 금은 안 고름
// 미끼: ㉠ 옛 문(넣기 표만) → ① 빨강 · ㉡ 광석 칸으로 넣기를 뺌 → ① 빨강 · ㉢ 소금 빼기를 없앰 → ④ 빨강 · ㉣ 칸이 가려낸 꼴을 모름 → ⑥ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), Module = require('module');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), EF = path.join(ROOT, 'server', 'events.js');
const TMP = path.join(require('./lib-tmp').dir('t2364'), `w-${process.pid}.db`);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(39964)), DB_PATH: TMP, ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
delete process.env.T2364_SORTED_ORE;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const ESRC = fs.readFileSync(EF, 'utf8'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const loadEvents = (src) => { const m = new Module(EF, module); m.filename = EF; m.paths = module.paths; m._compile(src, EF); return m.exports; };

(async () => {
  const _l = console.log, _w = console.warn, _e = console.error; console.log = console.warn = console.error = () => {};
  const H = require(path.join(ROOT, 'server/zone.js')).__testBind(), SV = H.SimVillages;
  const O = require(path.join(ROOT, 'server/ore-goods.js')), Ev = require(EF), C = (t) => t * 32 + 16;
  for (let i = 0; i < 100 && !(SV.eventLedger && (SV.clientVillages() || []).length); i++) await new Promise((r) => setTimeout(r, 100));
  console.log = _l; console.warn = _w; console.error = _e;
  const quiet = (f) => { console.log = () => {}; try { return f(); } finally { console.log = _l; } };
  const L = SV.eventLedger, v = SV.clientVillages()[0], vil = SV.villageByDbId(v.id), sto = vil.econ.storage, MINE = Object.keys(O.POOL);
  const got = [], man = (inv, led) => ({ playerId: 't2364', id: 't2364', name: 't2364', x: C(v.cx), y: C(v.cy), isNpc: false, hunger: 50, thirst: 60, hp: 100, maxHp: 100, inventory: inv, oreLedger: led || {}, toolItems: [], craftSkill: {}, ws: { readyState: 1, send: (s) => got.push(JSON.parse(s)) } });
  const clear = () => { for (const r of L.board(v.id)) L.claim(v.id, r.item, 1e9); };   // 다 찬 부탁은 안 걸린 것과 같다
  const hang = (item, qty) => { clear(); sto.stone = 500; L.loadRequest(v.id, { item, qty, filled: 0, rewItem: 'stone', rewQty: 4 * qty, day: 0 }); };
  const sum = () => Object.assign({}, sto);
  //   부탁 하나를 걸고 한 번 냄 → { bag, 곳간에서 바뀐 칸, 삯(돌), 남은 부탁, 알림 }
  const give = (inv, item, qty, want, named) => {
    hang(item, qty); const p = man(inv), a = sum(), n0 = got.length;
    quiet(() => H.tryVillageDeliver(p, v.id, named === undefined ? item : named, want));
    const b = sum(), d = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = +((b[k] || 0) - (a[k] || 0)).toFixed(4); if (x) d[k] = x; }
    const row = L.board(v.id).find((r) => r.item === item);
    return { bag: p.inventory, d, rew: p.inventory.stone || 0, left: row ? row.remain : 0, txt: got.slice(n0).filter((m) => m.type === 'notice').map((m) => m.text).join(' | ') };
  };
  const J = JSON.stringify;

  // ① ② 광종마다
  const bad = [], names = [];
  let board = 0, auto = 0;
  for (const m of MINE) {
    const id = O.idOf(m), p = man({ ore_chunk: 3.5 }, { [m]: 3.5 });
    quiet(() => H.trySortOre(p));
    const it = Object.keys(p.inventory).find((k) => p.inventory[k] > 0); names.push(`${it}→${id}`);
    const S = give({ [it]: 1 }, id, 2, 1), R = give({ [id]: 1 }, id, 2, 1);
    const same = it && p.inventory[it] === 1 && J(S.d) === J(R.d) && S.d[id] === 1 && Object.keys(S.d).length === 2 && S.rew === R.rew && S.rew === 4 && S.left === 1 && R.left === 1 && !(S.bag[it] > 0);
    if (!same) bad.push(`${m}: ${J([S, R])}`);
    const row = (SV.villageBoard(v.id, C(v.cx), C(v.cy)).rows || []).find((r) => r.item === id); if (row && row.give[0] === id && row.give.includes(it)) board++;
    if (give({ [it]: 1 }, id, 2, undefined, null).d[id] === 1) auto++;
  }
  ok(MINE.length === 8 && !bad.length, '① 캐서 가려낸 1개 = 광석 1개(가방 · 곳간 칸 · 삯 · 진척이 광석 납품과 같음) — 광종 여덟', bad[0] ? bad[0].slice(0, 400) : names.join(' '));
  ok(board === 8 && auto === 8, '② 게시판 줄에 가려낸 꼴이 실림 · 품목을 안 고른 납품도 그 부탁을 채움', `${board} · ${auto}`);
  // ③
  const mx = give({ ore_gold: 1, gold: 5 }, 'ore_gold', 3, 6);
  ok(mx.d.ore_gold === 3 && mx.bag.gold === 3 && !(mx.bag.ore_gold > 0) && mx.rew === 12 && mx.left === 0, '③ 섞어 내면 남은 몫만 받고 나머지는 가방에 · 삯은 부탁 전액 한 번', J(mx));
  // ④
  const dep = SV.playerVillageDeposit(vil, { gold: 3 }, { gold: 3 }), q = SV.villageTradeQuote(v.id, C(v.cx), C(v.cy), 'gold', 'stone', 1, null, {}), D = L.deliverable, M = SV.playerVillageDepositMap();
  ok(!dep.ok && !!(q && q.err) && !D.fromEcon.has('gold') && !M.gold && J(D.items.get('ore_gold')) === '["ore_gold"]' && D.toEcon.get('ore_gold') === 'ore_gold', '④ 거래소 · 기부는 가려낸 금을 여전히 안 받음 · 거래 품목 표 무변', J([dep.err, q && q.err]));
  const saltOk = (E) => { if (!E.requestItems) return false; const d = E.buildDeliverable(M); return J(E.requestItems(d, 'ore_salt')) === '["ore_salt"]' && !!M.salt && E.requestItems(d, 'ore_iron').includes('iron_ore'); };
  ok(saltOk(Ev), '④ 곳간이 제 이름으로 받는 소금은 「소금 광석」 부탁에 안 쳐 줌(철 정광만 예외)');
  // 정산 함수 하나로 옛 · 미끼 사본을 같은 자로 잰다
  const deal = (E) => {
    const vil2 = { econ: { storage: { stone: 50 } } }, inv = { gold: 1 }, req = { qty: 2, filled: 0 };
    const led = { deliverable: E.buildDeliverable(M), stats: {}, claim: (a, b, n) => { req.filled += n; return { ok: true, take: n, refused: 0, rew: 4, rewItem: 'stone', done: false, req }; }, unclaim: (a, b, n) => { req.filled -= n; } };
    const r = E.deliverToVillage({ ledger: led, vil: vil2, vid: 1, inventory: inv, item: 'ore_gold', want: 1, deposit: SV.playerVillageDeposit });
    return { ok: r.ok && vil2.econ.storage.ore_gold === 1 && vil2.econ.storage.gold === undefined && inv.gold === 0 && inv.stone === 4, err: r.err || '' };
  };
  process.env.T2364_SORTED_ORE = '0'; const off = deal(Ev); delete process.env.T2364_SORTED_ORE;
  ok(deal(Ev).ok && !off.ok && off.err === '그만큼 갖고 있지 않습니다.', '⑤ 되돌림 `T2364_SORTED_ORE=0` = 종전 거절', off.err);
  // ⑥
  const pack = (src) => { const i = src.indexOf('const ONB_PACK_KEEP'), j = src.indexOf('\n}\n', i), X = {}; vm.createContext(X); vm.runInContext(src.slice(i, j + 3), X);
    X.I = { bag: { gold: 6, stone: 2 }, foodFx: {} }; X.A = { pack: { max: 20, w: { gold: 3.2, stone: 3 } } }; return vm.runInContext("[onbVeinPack(I, A, 'ore_gold', ['ore_gold', 'gold']), onbVeinPack(I, A, 'ore_gold')].map((r) => r && r.k).join()", X); };
  ok(pack(LSRC) === 'stone,gold' && /qItem: k \}, r\.give\);/.test(LSRC) && /onbVeinPack\(I, A, k, also\)/.test(LSRC), '⑥ 짐이 무거워도 부탁이 받는 가려낸 금은 내려놓으라고 안 함', pack(LSRC));

  console.log('\n미끼');
  const eb = (a, b, f) => { const s = LB.swap(ESRC, a, b); let red = false; if (s.n === 1) try { red = !f(loadEvents(s.src)); } catch (e) { red = false; } return { n: s.n, red }; };   // 사본이 죽은 빨강은 안 셈
  const b1 = eb('  return s ? base.concat(s) : base;', '  return base;', (E) => deal(E).ok), b2 = eb('give, a.unitsOf, { [_srt]: item })', 'give, a.unitsOf)', (E) => deal(E).ok), b3 = eb("(it === 'iron_ore' || !depositMap[it])", 'true', saltOk);
  const s4 = LB.swap(LSRC, ' && !(also && also.indexOf(k) >= 0)', ''), p4 = s4.n === 1 ? pack(s4.src) : '';
  ok(b1.n === 1 && b1.red, '미끼 ㉠ 옛 문(넣기 표만) → ① 빨강 — 바꾼 자리 1곳', `${b1.n}`);
  ok(b2.n === 1 && b2.red, '미끼 ㉡ 광석 칸으로 넣기를 뺌 → ① 빨강 — 바꾼 자리 1곳', `${b2.n}`);
  ok(b3.n === 1 && b3.red, '미끼 ㉢ 소금 빼기를 없앰 → ④ 빨강 — 바꾼 자리 1곳', `${b3.n}`);
  ok(s4.n === 1 && p4 === 'gold,gold', '미끼 ㉣ 칸이 가려낸 꼴을 모름 → ⑥ 빨강 — 바꾼 자리 1곳', `${s4.n} ${p4}`);
  console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(TMP + s); } catch (e) {} }
  process.exit(fail ? 1 : 0);
})().catch((e) => { process.stdout.write(`✗ ${e && e.stack}\n`); process.exit(1); });
