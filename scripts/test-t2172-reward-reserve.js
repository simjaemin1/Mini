#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2172-reward-reserve.js — 거래소가 게시판 삯으로 "약속한 양만" 잡아 둔다(T2172 · 2026-12-12 · 손잡이 없음) ===
//
// ★왜: 종전 `trade.js lockedRewards` 는 열린 부탁이 삯으로 약속한 **품목째** 거래소에서 뺐다. 삯이 거의 다 곡식이 된 뒤로
//   날 100 세계 51 마을 중 47 ~ 48 마을이 플레이어에게 곡식을 한 톨도 못 내주었다(T2166). 지킬 것은 "약속한 삯은 꼭 갚는다"다.
//   고침: 품목마다 아직 갚아야 할 삯의 합(`reservedRewards` · 남은 몫 비례 올림 · 채워진 줄 0)만 잡아 두고,
//   내줄 수 있는 양 = min(정본 상한 `payableQty` 25 %, 곳간 − 잡아 둔 양) — 견적 · 실행 · 시세표가 `takeCap` 하나를 읽는다.
// 지키는 것:
//   ① 잡아 둔 양 = 열린 부탁 남은 삯의 합(남은 몫 비례 올림) · 다 채워진 줄은 0
//   ② [상황 · 자명 통과 금지] 곳간 − 잡아 둔 양 < 25 % 몫인 판 — 견적 상한 = 곳간 − 잡아 둔 양(품목째 막지 않음 · 곡식을 내준다)
//   ③ 견적 = 실행(받은 곡식 수가 같다) · 실행 뒤 곳간 ≥ 잡아 둔 양
//   ④ ★★ 한도까지 빼 간 바로 뒤 그 부탁을 다 채워도 삯 전액(두 번)
//   ⑤ 곳간 ≤ 잡아 둔 양이면 "잡아 둔 양을 빼면 지금 내줄 … 없습니다" · 잡아 둔 것이 없으면 종전 상한 그대로(25 %)
//   미끼(아이 프로세스가 trade.js 사본을 싣는다): B1 품목째 잠금으로 되돌림 ⇒ ② ③ 빨강 · B2 잡아 둔 양 0 ⇒ ② ④ 빨강
// 실행: node scripts/test-t2172-reward-reserve.js
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const CHILD = process.env.T2172_CHILD === '1', BAIT = process.env.T2172_BAIT || '';
const B1_FROM = "for (const res of D.toEcon.keys()) { if (res.charCodeAt(0) === 95) continue; out.add(res); }";
const B1_TO = "const _lk = lockedRewards(ledger, vid); for (const res of D.toEcon.keys()) { if (res.charCodeAt(0) === 95 || _lk.has(res)) continue; out.add(res); }";
const B2_FROM = "const s = +stock || 0, r = reservedRewards(ledger, vid).get(res) || 0;";
const B2_TO = "const s = +stock || 0, r = 0;";

if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T2172 거래소가 게시판 삯으로 약속한 양만 잡아 둔다 ===');
  const src = fs.readFileSync(path.join(ROOT, 'server', 'trade.js'), 'utf8');
  ok(src.split(B1_FROM).length === 2 && src.split(B2_FROM).length === 2, '글자 — tradableOut 은 품목째 빼지 않음 · takeCap 이 잡아 둔 양을 읽는 줄 한 곳');
  ok(!/잡아 둔 것이라 마을이 팔 수 없습니다/.test(src), '글자 — 품목째 잠금 거절 글이 사라짐');
  const TMP = require('./lib-tmp').dir('t2172');
  const run = (bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2172_CHILD: '1', T2172_BAIT: bait, DB_PATH: path.join(TMP, (bait || 'a') + '.db') }), encoding: 'utf8', timeout: 900000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (String(r.stderr || '') + String(r.stdout || '')).slice(-400) }; } };
  const A = run(''), B1 = run('1'), B2 = run('2');
  const good = (R) => ({
    one: !!R.ready && R.res1 === R.want1 && R.resFilled === 0,
    two: !!R.ready && !R.q1err && R.cap1 === R.capWant && R.capWant > 0 && R.capWant < R.cap25,
    three: !!R.ready && R.x1ok && R.x1take === R.q1take && R.after1 >= R.res1 - 1e-9,
    four: !!R.ready && R.d.length === 2 && R.d.every((d) => d.ok && d.rew === d.full && d.full > 0),
    five: !!R.ready && /잡아 둔 양을 빼면 지금 내줄/.test(R.q0err || '') && R.capFree === R.cap25Free,
  });
  const g = good(A);
  console.log(`    마을 ${A.name} · 곳간 ${A.stock} · 잡아 둔 ${A.res1} · 25 % 몫 ${A.cap25} → 견적 상한 ${A.cap1} · 받은 ${A.x1take} · 뒤 곳간 ${A.after1}`);
  ok(g.one, '① 잡아 둔 양 = 열린 부탁 남은 삯 합(남은 몫 비례 올림) · 다 채워진 줄 0', JSON.stringify({ res1: A.res1, want1: A.want1, resFilled: A.resFilled, err: A.err }));
  ok(g.two, '★② [상황] 곳간 − 잡아 둔 양 < 25 % 몫 — 견적 상한 = 곳간 − 잡아 둔 양(곡식을 내준다)', JSON.stringify({ cap1: A.cap1, capWant: A.capWant, cap25: A.cap25, q1err: A.q1err }));
  ok(g.three, '★③ 견적 = 실행(받은 곡식) · 실행 뒤 곳간 ≥ 잡아 둔 양', JSON.stringify({ q1take: A.q1take, x1take: A.x1take, after1: A.after1, x1err: A.x1err }));
  ok(g.four, '★★④ 한도까지 빼 간 바로 뒤 그 부탁을 다 채워도 삯 전액 — 두 번', JSON.stringify(A.d));
  ok(g.five, '⑤ 곳간 ≤ 잡아 둔 양 → "잡아 둔 양을 빼면 지금 내줄 … 없습니다" · 약속 없는 품목은 종전 상한(25 %)', JSON.stringify({ q0err: A.q0err, capFree: A.capFree, cap25Free: A.cap25Free }));
  const b1 = good(B1), b2 = good(B2);
  ok(!!B1.ready && !(b1.two && b1.three), '미끼 B1 품목째 잠금으로 되돌림(바꾼 자리 trade.js tradableOut 한 줄) ⇒ ② ③ 빨강', JSON.stringify({ q1err: B1.q1err, err: B1.err }));
  ok(!!B2.ready && !(b2.two && b2.four), '미끼 B2 잡아 둔 양 0(바꾼 자리 trade.js takeCap 한 줄) ⇒ ② ④ 빨강', JSON.stringify({ cap1: B2.cap1, d: B2.d, err: B2.err }));
  console.log(`\n=== T2172: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
}

// ── 아이: 존을 띄워 실제 마을 하나에서 잰다 ─────────────────────────────────────
if (BAIT) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]trade\.js$/.test(f)) return prev(m, f);
  const s = fs.readFileSync(f, 'utf8'); const [a, b] = BAIT === '1' ? [B1_FROM, B1_TO] : [B2_FROM, B2_TO];
  if (s.split(a).length !== 2) { console.log(JSON.stringify({ err: 'bait n' })); process.exit(3); }
  return m._compile(s.replace(a, b), f); }; }
require('./lib-port').noCentral();
process.env.ZONE_ID = 'hanbando';
process.env.PORT = String(require('./lib-port').port(36500));
process.env.ENABLE_VILLAGES = '1'; process.env.VILLAGE_MAX = process.env.VILLAGE_MAX || '2';
process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
const _l = console.log, _w = console.warn, _e = console.error;
console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
const H = Zone.__testBind();
const V = H.SimVillages, T = H.Trade;
const out = { ready: false };
const done = () => { console.log = _l; console.log(JSON.stringify(out)); process.exit(0); };
(async () => {
  try {
    let list = [];
    for (let i = 0; i < 150; i++) { list = V.clientVillages ? V.clientVillages() : []; if (list && list.length) break; await new Promise((r) => setTimeout(r, 1000)); }
    const CV = list[0]; const PX = CV.cx * 32 + 16, PY = CV.cy * 32 + 16, vid = CV.id;
    const led = V.eventLedger; const vil = V.villageByDbId(vid); const sto = vil.econ.storage;
    out.name = CV.name;
    const D = led.deliverable;
    // 낼 것(거래소) — 곡식이 아니고 값이 선 것 · 부탁 품목 둘 — 마을이 받는 것(곡식 아님)
    const b0 = V.villageTradeBoard(vid, PX, PY, {});
    const giveRow = b0.rows.filter((r) => r.canGive && r.res !== 'food' && r.num > 0 && (D.items.get(r.res) || []).length).sort((a, b) => Math.abs(Math.log(a.num / 0.3)) - Math.abs(Math.log(b.num / 0.3)))[0];   // 낱개 하나가 곡식 0.3 언저리(상한 10 을 넘지 않고 · 수천 개로 상한에 닿게)
    const _GI = (() => { try { return require(path.join(ROOT, 'server', 'trade.js')).t2276GameItems(); } catch (e) { return new Set(); } })();   // ★[T2311] 열량 규칙 품목 칸(먹을 것)의 삯은 장부 약속이 아니라 넘긴 열량이다(T2276 · T2311) — 이 하네스는 장부 약속 삯을 재므로 그 칸 밖에서 고른다
    const reqItems = [...D.fromEcon].filter((r) => r !== 'food' && r !== giveRow.res && (D.items.get(r) || []).length && r.charCodeAt(0) !== 95 && !(D.items.get(r) || []).every((it) => _GI.has(it))).slice(0, 3);
    // 열린 부탁을 비우고 우리 것만 건다(남은 삯: 2 부탁 · 하나는 일부 채움 · 셋째는 다 채운 뒤 남김)
    const clear = () => { const rows = led.board(vid); for (const r of rows) { const c = led.claim(vid, r.item, r.remain); void c; } };
    clear();   // 원래 걸린 부탁은 다 채운 것으로(남은 0 → 잡아 둔 양 0)
    led.loadRequest(vid, { item: reqItems[0], qty: 4, filled: 0, rewItem: 'food', rewQty: 50 });
    led.loadRequest(vid, { item: reqItems[1], qty: 3, filled: 1, rewItem: 'food', rewQty: 31 });   // 남은 2/3 × 31 = 20.67 → 21
    led.loadRequest(vid, { item: reqItems[2], qty: 2, filled: 0, rewItem: 'food', rewQty: 9 });
    led.claim(vid, reqItems[2], 2);   // 다 채움 → 0
    out.want1 = 50 + 21;
    const R = T.reservedRewards(led, vid);
    out.res1 = R.get('food') || 0; out.resFilled = out.res1 - out.want1;   // 다 채운 셋째 줄(9)이 섞이면 0 이 아님
    // ② 곳간을 잡아 둔 양 + 10 으로(25 % 몫보다 작게 남김)
    const giveItem = D.items.get(giveRow.res)[0];
    const setFood = (x) => { sto.food = x; };
    setFood(out.res1 + 10.4);
    out.stock = sto.food; out.cap25 = Math.floor(sto.food * T.CFG.STOCK_FRAC); out.capWant = Math.floor(sto.food - out.res1 + 1e-9);
    const inv = { [giveItem]: 100000 };
    const q1 = V.villageTradeQuote(vid, PX, PY, giveRow.res, 'food', 100000);
    out.q1err = q1.err || null; out.cap1 = q1.err ? null : ((q1.capU != null) ? q1.capU : q1.cap);
    out.q1take = q1.err ? null : q1.take;
    if (process.env.T2172_DBG) { out.dbg = { give: giveRow.res, num: giveRow.num, q1, qs: [10, 100, 1000].map((n) => { const q = V.villageTradeQuote(vid, PX, PY, giveRow.res, 'food', n); return [n, q.take, q.maxGive, q.err || q.why]; }) }; }
    // ③ 같은 양 실행
    const x1 = V.villageTradeExec(vid, PX, PY, inv, giveRow.res, 'food', 100000);
    out.x1ok = !!(x1 && x1.ok); out.x1err = x1 && x1.err || null; out.x1take = x1 && x1.ok ? x1.take : null; out.after1 = +sto.food;
    // ④ 한도까지 빼 간 바로 뒤 두 부탁을 다 채운다 — 삯 전액
    out.d = [];
    for (const [item, full] of [[reqItems[0], 50], [reqItems[1], Math.round(31 * (2 / 3))]]) {
      const it = D.items.get(item)[0]; const pinv = { [it]: 50 };
      const rr = V.villageDeliver(vid, PX, PY, pinv, item, 50);
      out.d.push({ item, ok: !!(rr && rr.ok), rew: rr && rr.rew, full, err: rr && rr.err || null });
      // 다시 한도까지 빼 감(다음 부탁 앞)
      V.villageTradeExec(vid, PX, PY, inv, giveRow.res, 'food', 100000);
    }
    // ⑤ 곳간 ≤ 잡아 둔 양 · 약속 없는 품목(돌 등)
    led.loadRequest(vid, { item: reqItems[0], qty: 4, filled: 0, rewItem: 'food', rewQty: 50 });
    setFood(40);
    const q0 = V.villageTradeQuote(vid, PX, PY, giveRow.res, 'food', 10);
    out.q0err = q0.err || null;
    const free = b0.rows.find((r) => r.canTake && r.res !== 'food' && r.res !== giveRow.res && r.num > 0 && !(T.reservedRewards(led, vid).get(r.res) > 0));
    if (free) { sto[free.res] = 200; const qf = V.villageTradeQuote(vid, PX, PY, giveRow.res, free.res, 1);
      out.capFree = qf.err ? qf.err : ((qf.capU != null) ? qf.capU : qf.cap); out.cap25Free = Math.floor(200 * T.CFG.STOCK_FRAC); out.free = free.res; }
    out.ready = true;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  done();
})();
