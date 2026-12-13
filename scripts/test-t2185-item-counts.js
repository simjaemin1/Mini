#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2185-item-counts.js — 화면에 적힌 수 = 가방에서 내고 받는 낱개 수(T2185 · PM 결정 2026-12-13 · 손잡이 없음 · 값 무변) ===================
//
// ★왜: 열량 단위 물건(약초 · 열매 · 고기 · 물고기 · 버섯)은 장부 단위와 가방 낱개가 다르다(약초 한 다발 = 0.0098 단위).
//   거래소 견적 글은 단위(열매 1.219293 · 약초 0.058776)를 그대로 보였고, 게시판 삯 글 · 삯 칸은 단위(`rewPaid` · `rewQty`)를 보였다.
// 지키는 것:
//   ① [상황] 부탁의 낼 양은 이미 낱개다 — 약초 부탁 1 에 가방 약초 1 다발을 내면 다 채워진다(장부 `claim` 이 낱개로 셈 · 곳간에 든 것은 0.0098 단위 · 기록)
//   ② [상황] 삯 글의 수 = 가방에 실제로 든 낱개 수 — 열량 있는 삯(물고기)에서 `rewN` = 가방 증가 ≠ 장부 단위(`rew`) · 곡식 삯은 같은 수(종전 바이트)
//   ③ 삯 칸(게시판 창)의 `rewN` = 정산과 같은 환산(`item-counts.got` = `Kcal.itemsOf`) — 물고기 단위 10 → 54 · 곡식 10 → 10 · 돌 · 가죽 1 : 1
//   ④ 글자 — 거래소 견적 줄이 낱개(`giveItems`개 → `take`개 · 소수 0) · 한 개도 못 받으면 "1개를 받으려면 약 n개"(서버 `need1` · 같은 견적 함수를 받을 양 1 로) · 게시판 창 삯 칸이 `rewN` · 알림이 `rewN`
//   ⑤ [상황] 받을 양 1 견적(`need1` 의 출처)이 낱개 수를 낸다 — 한 개도 못 받는 낼 양에서 giveNeeded ≥ 낸 낱개
//   미끼 B1(아이가 events.js 의 `rewN = give;` 를 뺀 사본) ⇒ ② 빨강 · 미끼 B2(item-counts 가 1 : 1 로) ⇒ ③ 빨강
// 실행: node scripts/test-t2185-item-counts.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이(⑯d)
if (process.env.T474_CARAVAN_WALK === undefined) process.env.T474_CARAVAN_WALK = '0';
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const LINE1 = ' rewN = give;';
const LINE2 = "  try { if (K && K.kcalOf(item) > 0) return Math.floor(K.itemsOf(item, u).items + EPS); } catch (e) {}\n";
const CHILD = process.env.T2185_CHILD === '1', BAIT = process.env.T2185_BAIT || '';
if (BAIT) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  const k = /[\\/]server[\\/]events\.js$/.test(f) ? 'B1' : /[\\/]server[\\/]item-counts\.js$/.test(f) ? 'B2' : null;
  if (!k || k !== BAIT) return prev(m, f);
  const L = k === 'B1' ? LINE1 : LINE2; const s = fs.readFileSync(f, 'utf8');
  if (s.split(L).length !== 2) { console.log(JSON.stringify({ err: 'bait n ' + k })); process.exit(3); }
  return m._compile(s.replace(L, ''), f); }; }
if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T2185 화면의 수 = 가방 낱개 수 ===');
  const run = (bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2185_CHILD: '1', T2185_BAIT: bait || '' }), encoding: 'utf8', timeout: 600000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (r.stderr || r.stdout || '').slice(-400) }; } };
  const A = run(''), B1 = run('B1'), B2 = run('B2');
  ok(!!A.herb && A.herb.done === true && A.herb.taken === 1 && A.herb.stoGain > 0 && A.herb.stoGain < 0.02, '① [상황] 약초 부탁 1 ← 가방 약초 1 다발 = 다 채움(낼 양은 이미 낱개 · 곳간엔 열량 단위)', JSON.stringify(A.herb || A.err));
  ok(!!A.fish && A.fish.rewN === A.fish.gain && A.fish.gain > 0 && A.fish.gain !== A.fish.rew && !!A.food && A.food.rewN === A.food.rew && A.food.rewN === A.food.gain, '② [상황] 삯 글의 수 = 가방에 든 낱개(물고기 삯 rewN = 증가 ≠ 단위 · 곡식은 같은 수)', JSON.stringify({ fish: A.fish, food: A.food }));
  ok(!!A.got && A.got.fish === 54 && A.got.food === 10 && A.got.hide === 10 && A.got.stone === 10 && A.got.fishMatch === true, '③ 삯 칸 rewN = 정산 환산(물고기 10 단위 → 54 · 곡식 · 가죽 · 돌 10 → 10 · 정산과 같은 수)', JSON.stringify(A.got));
  const P = fs.readFileSync(path.join(ROOT, 'public/client/50-i-panel.js'), 'utf8'), Bd = fs.readFileSync(path.join(ROOT, 'public/client/47-s-board.js'), 'utf8'), Z = fs.readFileSync(path.join(ROOT, 'server/zone.js'), 'utf8'), V = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
  const quoteLine = /\$\{gk\} <b>\$\{trQuote\.giveItems\}개<\/b> → \$\{tk\} <b>\$\{trQuote\.take\}개<\/b>/.test(P);
  const need1Line = /1개를 받으려면 \$\{gk\} 약 <b>\$\{trQuote\.need1\}개<\/b>/.test(P) && /q\.need1 = q1\.giveNeeded \| 0/.test(V);
  const boardRew = /\$\{r\.rewN != null \? r\.rewN : r\.rewQty\}/.test(Bd) && Z.split('board: _t2185Board(player, ').length === 3;
  const notice = /\$\{r\.rewN != null \? r\.rewN : r\.rew\}을\(를\) 받았습니다/.test(Z);
  ok(quoteLine && need1Line && boardRew && notice, '④ 글자 — 견적 줄 낱개(소수 0) · "1개를 받으려면 약 n개" · 게시판 삯 칸 rewN(창 두 길) · 알림 rewN', JSON.stringify({ quoteLine, need1Line, boardRew, notice }));
  ok(!!A.q && A.q.take0 === 0 && A.q.need1 >= A.q.gave && Number.isInteger(A.q.need1), '⑤ [상황] 받을 양 1 견적이 낱개 수를 낸다(한 개도 못 받는 낼 양 → giveNeeded ≥ 낸 낱개)', JSON.stringify(A.q || A.err));
  ok(!!B1.fish && !(B1.fish.rewN === B1.fish.gain && B1.fish.gain > 0), '미끼 B1 events.js 의 `rewN = give;` 를 뺌(바꾼 자리 1) ⇒ ② 빨강', JSON.stringify(B1.fish || B1.err));
  ok(!!B2.got && !(B2.got.fish === 54 && B2.got.fishMatch === true), '미끼 B2 item-counts 를 1 : 1 로(바꾼 자리 1) ⇒ ③ 빨강', JSON.stringify(B2.got || B2.err));
  console.log(`\n=== T2185: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
}
// ── 아이: 장부 하나 · 약초 부탁 · 물고기 삯 부탁 · 곡식 삯 부탁 · 견적 ──
const econV2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
const Events = require(path.join(ROOT, 'server', 'events'));
const Villages = require(path.join(ROOT, 'server', 'villages'));
const Trade = require(path.join(ROOT, 'server', 'trade'));
const K = require(path.join(ROOT, 'server', 'kcal'));
const W = require(path.join(ROOT, 'server', 'weights'));
const C = require(path.join(ROOT, 'server', 'item-counts'));
const world = econV2.createWorldV2({ seed: 9, villageCount: 5, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
{ const _l = console.log; console.log = () => {}; try { for (let d = 0; d < 60; d++) econV2.tickWorldV2(world); } finally { console.log = _l; } }
const L = Events.createLedger({ econV2, vidOf: (v, i) => i, depositMap: Villages.playerVillageDepositMap(), cfg: {} }); L.prime(world);
const uo = (item, n) => { const std = W.kgOfOrDefault(item); const kg = std * n; const b = K.econUnitsOf(item, n, kg); return b > 0 ? b : (std > 0 ? +(kg / std).toFixed(4) : n); };   // zone `_unitsOfFor` 의 표준 kg 꼴(로트 없음)
const out = {};
const vid = world.villages.findIndex((v) => v.npcs && v.npcs.length); const v = world.villages[vid];
v.storage.food = Math.max(+v.storage.food || 0, 5000); v.storage.fish = Math.max(+v.storage.fish || 0, 500);
const dep = (item, n, req) => { L.loadRequest(vid, req); const it = (L.deliverable.items.get(item) || [])[0]; const inv = { [it]: n }; const s0 = +(v.storage[item] || 0);
  const r = Events.deliverToVillage({ ledger: L, vil: { econ: v }, vid, inventory: inv, item, want: n, deposit: Villages.playerVillageDeposit, unitsOf: uo });
  return { r, inv, it, stoGain: +((+(v.storage[item] || 0)) - s0).toFixed(6) }; };
{ const { r, stoGain } = dep('herb', 1, { vid, item: 'herb', qty: 1, filled: 0, rewItem: 'food', rewQty: 3, day: 0 }); out.herb = { ok: r.ok, done: r.done, taken: r.take, stoGain, err: r.err || null }; }
{ const tk = L.deliverable.toEcon.get('fish'); const { r, inv } = dep('stone', 2, { vid, item: 'stone', qty: 2, filled: 0, rewItem: 'fish', rewQty: 4, day: 0 }); out.fish = { ok: r.ok, rew: r.rew, rewN: r.rewN, gain: +(inv[tk] || 0), item: tk, err: r.err || null }; }
{ const { r, inv } = dep('wood', 2, { vid, item: 'wood', qty: 2, filled: 0, rewItem: 'food', rewQty: 7, day: 0 }); out.food = { ok: r.ok, rew: r.rew, rewN: r.rewN, gain: +(inv[L.deliverable.toEcon.get('food')] || 0), err: r.err || null }; }
{ const fi = L.deliverable.toEcon.get('fish'); out.got = { fish: C.got(10, fi, K), food: C.got(10, L.deliverable.toEcon.get('food'), K), hide: C.got(10, L.deliverable.toEcon.get('hide') || 'hide', K), stone: C.got(10, 'stone', K),
  fishMatch: C.got(4, fi, K) === (out.fish ? out.fish.gain : -1) }; }
{ // 한 개도 못 받는 낼 양(열매 1 개 → 곡식) → 받을 양 1 견적
  try { const vil = { econ: v, name: 'x' }; const u1 = uo('fruit', 1); v.storage.fruit = 1e6;   // 열매가 남아도는 마을(날 100 농촌13 꼴 · 값 바닥)
    const q0 = Trade.quote(L, econV2, vil, vid, 'fruit', 'food', u1, { perItem: u1 }); const q1 = Trade.quote(L, econV2, vil, vid, 'fruit', 'food', u1, { want: 1, perItem: u1 });
    out.q = { take0: q0 && q0.take, why0: q0 && (q0.why || q0.err), gave: 1, need1: q1 && q1.giveNeeded, capped: !!(q1 && q1.wantCapped), err1: q1 && q1.err }; } catch (e) { out.q = { err: e.message }; } }
console.log(JSON.stringify(out));
