#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2276-meat-kcal-price.js — 재민 판정 125 "먹는 만큼만 쳐 준다": 플레이어가 넘긴 사냥 고기 = 그 열량만큼의 곡식(T2276 · 2026-12-18) ===
//
// ★왜: 거래소 · 게시판이 사냥 고기(`meat_game` 칸)를 마을 econ 값(빈 곳간 꼭대기 값)으로 셈해 6 kg 첫 판이 곡식 91 ~ 930(농부 35 ~ 356일 벌이)이었다(T2166 · T2172).
//   재민 판정 125(12-18): "고기 6kg에 곡식 3쯤(한 사람 사흘치). 어느 마을이든 같고 농부 하루 벌이 2.6과 비슷해져."
//   고침(손잡이 `T2276_MEAT_KCAL_PRICE=1` · 끔 기본): 받는 곡식 단위 = 넘긴 고기 열량 ÷ 곡식 1 단위(하루치 2,450 kcal) — 둘 다 `kcal.js`(새 수 0).
//   곳간 몫 상한(25 % · 게시판 삯으로 잡아 둔 양) · 받는 쪽 낱개 내림(캐논 ③)은 그대로. 마을 사람 값(econ)은 안 읽고 안 바꾼다.
// 지키는 것(아이 프로세스가 존을 띄워 실제 마을 셋에서 잰다 · 끔 · 켬 두 팔):
//   ① 켬 — 세 마을 × 첫 · 둘째 · 셋째 판: 고기 6 kg 이 받는 곡식이 모두 같다 = ⌊6 × 1,200 ÷ 2,450⌋ 낱개(견적 = 실행)
//   ② 켬 — 훈제 사냥 고기도 그 열량대로(받는 곡식 = ⌊열량 단위⌋)
//   ③ 켬 — 곳간 몫 상한에서 잘린다(곡식 곳간 작게 → 받는 곡식 = 상한 · 다 못 쓴 고기는 짐에 남음)
//   ④ 끔 — 종전 값(시장 비율): [상황] 세 마을 중 열량 짝과 다른 마을이 있다 · 견적 = 실행 · 게시판 삯 = 장부 약속 그대로
//   ⑤ 켬 — 게시판 고기 부탁: 보이는 삯 = 구하는 낱개의 열량 단위 · 실제로 받은 삯도 그 값 · 장부 안 약속(rewQty)은 그대로(마을 쪽 셈 무접촉)
//   ⑥ 켬 — 같은 마을에서 사서 바로 되팔기(고기가 싼 마을): 곡식이 늘지 않는다([상황] 받을 것 쪽 min 을 걷은 미끼 B2 에서는 는다)
//   ⑦ 연속 — 켬에서 낸 고기를 1 ~ 12 kg 로 늘리면 받는 곡식 단위가 줄지 않고 kg 에 비례한다(튀는 자리 0)
//   미끼(아이가 trade.js 사본을 싣는다): B1 낼 것 쪽 규칙 비율을 시장 비율로 ⇒ ① 빨강 · B2 받을 것 쪽 min 을 걷음 ⇒ ⑥ 빨강
// 실행: node scripts/test-t2276-meat-kcal-price.js
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const CHILD = process.env.T2276_CHILD === '1', BAIT = process.env.T2276_BAIT || '';
const B1_FROM = "const rR = takeRes === 'food' ? t.k : ((pF > 0 && pB > 0) ? t.k * pF * (1 - s) / (pB * (1 + s)) : 0);";
const B1_TO = "const rR = rM;";
const B2_FROM = "if (rB > 0) r = Math.min(r > 0 ? r : rB, rB);";
const B2_TO = "void rB;";

if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T2276 판정 125 — 사냥 고기 = 그 열량만큼의 곡식 ===');
  const src = fs.readFileSync(path.join(ROOT, 'server', 'trade.js'), 'utf8');
  ok(src.split(B1_FROM).length === 2 && src.split(B2_FROM).length === 2, '글자 — 낼 것 쪽 규칙 비율 · 받을 것 쪽 min 줄이 한 곳씩');
  const TMP = require('./lib-tmp').dir('t2276');
  const run = (arm, bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2276_CHILD: '1', T2276_BAIT: bait || '', T2276_MEAT_KCAL_PRICE: arm === 'on' ? '1' : '0', DB_PATH: path.join(TMP, arm + (bait || '') + '.db') }), encoding: 'utf8', timeout: 900000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (String(r.stderr || '') + String(r.stdout || '')).slice(-400) }; } };
  const ON = run('on'), OFF = run('off'), B1 = run('on', '1'), B2 = run('on', '2');
  const good = (R) => {
    const rows = (R.sell || []);
    const want = R.want6;
    return {
      one: !!R.ready && rows.length === 9 && rows.every((x) => x.ok && x.take === want && x.qtake === want) && want === Math.floor(6 * 1200 / 2450 + 1e-9),
      two: !!R.ready && R.smk && R.smk.ok && R.smk.take === R.smk.want && R.smk.want > 0,
      three: !!R.ready && R.cap && R.cap.ok && R.cap.take === R.cap.cap && R.cap.cap > 0 && R.cap.left > 0,
      five: !!R.ready && R.req && R.req.ok && Math.abs(R.req.view - 6 * 1200 / 2450) < 1e-4 && R.req.got === Math.floor(R.req.view + 1e-9) && R.req.got > 0 && R.req.internal === 500,
      six: !!R.ready && R.loop && R.loop.ok && R.loop.foodBack <= R.loop.food0 + 1e-9,
      seven: !!R.ready && Array.isArray(R.mono) && R.mono.length === 12 && R.mono.every((u, i) => Math.abs(u - (i + 1) * 1200 / 2450) < 1e-3),
    };
  };
  const g = good(ON), o = good(OFF);
  console.log(`    켬 — 마을 ${(ON.names || []).join(' · ')} · 고기 6 kg → 곡식 ${(ON.sell || []).map((x) => x.take).join(' ')} (열량 단위 ${(6 * 1200 / 2450).toFixed(3)})`);
  console.log(`    끔 — 고기 6 kg 첫 판 → 곡식 ${(OFF.sell || []).filter((x) => x.round === 1).map((x) => x.take).join(' · ')}`);
  ok(g.one, '★① 켬 — 세 마을 × 첫 · 둘째 · 셋째 판 고기 6 kg = 곡식 ⌊6 × 1,200 ÷ 2,450⌋ 같음(견적 = 실행)', JSON.stringify({ want: ON.want6, rows: (ON.sell || []).map((x) => [x.vil, x.round, x.qtake, x.take, x.err]), err: ON.err }));
  ok(g.two, '② 켬 — 훈제 사냥 고기도 그 열량대로', JSON.stringify(ON.smk));
  ok(g.three, '③ 켬 — 곳간 몫 상한에서 잘림(받는 곡식 = 상한 · 남은 고기는 짐에)', JSON.stringify(ON.cap));
  const offDiff = (OFF.sell || []).filter((x) => x.round === 1 && (!x.ok || x.take !== OFF.want6)).length;   // 종전 값은 열량 짝이 아니다(빈 고기 곳간 꼭대기 값 — 너무 비싸 못 치르는 마을도 그 갈래)
  ok(!!OFF.ready && offDiff >= 1 && (OFF.sell || []).every((x) => !x.ok || x.take === x.qtake) && (OFF.sell || []).length === 9 && OFF.req && OFF.req.ok && OFF.req.rew === OFF.req.internal * (6 / 6) && OFF.req.view === 500,
    '④ 끔 — 종전 값([상황] 열량 짝과 다른 마을 ≥ 1) · 견적 = 실행 · 게시판 삯 = 장부 약속', JSON.stringify({ offDiff, req: OFF.req, err: OFF.err }));
  ok(g.five, '★⑤ 켬 — 게시판 고기 부탁: 보이는 삯 = 받은 삯 = 열량 단위 · 장부 안 약속은 그대로', JSON.stringify(ON.req));
  ok(g.six, '★⑥ 켬 — 고기가 싼 마을에서 사서 되팔아도 곡식이 안 는다', JSON.stringify({ on: ON.loop, off: OFF.loop }));
  ok(g.seven, '⑦ 연속 — 1 ~ 12 kg 받는 곡식 단위 = kg × 1,200 ÷ 2,450(튀는 자리 0)', JSON.stringify(ON.mono));
  const b1 = good(B1), b2 = good(B2);
  ok(!!B1.ready && !b1.one, '미끼 B1 낼 것 쪽 규칙 비율을 시장 비율로(바꾼 자리 trade.js `_t76Ratio` 한 줄) ⇒ ① 빨강', JSON.stringify({ rows: (B1.sell || []).map((x) => x.take), err: B1.err }));
  ok(!!B2.ready && !b2.six && B2.loop && B2.loop.foodBack > B2.loop.food0, '미끼 B2 받을 것 쪽 min 걷음(바꾼 자리 trade.js `_t76Ratio` 한 줄) ⇒ ⑥ 빨강(되팔아 곡식이 는다 = 고리가 실제로 있다)', JSON.stringify({ loop: B2.loop, err: B2.err }));
  console.log(`\n=== T2276: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
}

// ── 아이: 존을 띄워 실제 마을 셋에서 잰다 ─────────────────────────────────────
if (BAIT) { const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]trade\.js$/.test(f)) return prev(m, f);
  const s = fs.readFileSync(f, 'utf8'); const [a, b] = BAIT === '1' ? [B1_FROM, B1_TO] : [B2_FROM, B2_TO];
  if (s.split(a).length !== 2) { console.log(JSON.stringify({ err: 'bait n' })); process.exit(3); }
  return m._compile(s.replace(a, b), f); }; }
require('./lib-port').noCentral();
process.env.ZONE_ID = 'hanbando';
process.env.PORT = String(require('./lib-port').port(36600));
process.env.ENABLE_VILLAGES = '1'; process.env.VILLAGE_MAX = process.env.VILLAGE_MAX || '3';
process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
const _l = console.log, _w = console.warn, _e = console.error;
console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server', 'zone.js'));
const H = Zone.__testBind();
const V = H.SimVillages, T = H.Trade;
const K = require(path.join(ROOT, 'server', 'kcal.js'));
const out = { ready: false };
const done = () => { console.log = _l; console.log(JSON.stringify(out)); process.exit(0); };
const uo = (it, n) => { const u = K.econUnitsOf(it, n); return u > 0 ? u : n; };   // 갓 잡은(신선도 1) 표준 무게 — 존 `_unitsOfFor` 의 열량 갈래
(async () => {
  try {
    let list = [];
    for (let i = 0; i < 150; i++) { list = V.clientVillages ? V.clientVillages() : []; if (list && list.length >= 3) break; await new Promise((r) => setTimeout(r, 1000)); }
    const vs = list.slice(0, 3).map((CV) => ({ CV, PX: CV.cx * 32 + 16, PY: CV.cy * 32 + 16, vid: CV.id, vil: V.villageByDbId(CV.id) }));
    out.names = vs.map((x) => x.CV.name);
    const led = V.eventLedger, D = led.deliverable;
    const foodIt = D.toEcon.get('food');
    const clear = (vid) => { for (const r of led.board(vid)) led.claim(vid, r.item, r.remain); };   // 걸린 부탁은 다 채운 것으로(잡아 둔 양 0)
    for (const x of vs) { clear(x.vid); x.vil.econ.storage.food = 5000; }
    // ① 세 마을 × 세 판 — 고기 6 kg
    out.want6 = K.itemsOf(foodIt, K.econUnitsOf('meat_game', 6)).items;
    out.sell = [];
    for (const x of vs) for (let k = 1; k <= 3; k++) {
      const inv = { meat_game: 6 };
      const q = V.villageTradeQuote(x.vid, x.PX, x.PY, 'meat_game', 'food', 6, uo, { inventory: inv });
      const r = V.villageTradeExec(x.vid, x.PX, x.PY, inv, 'meat_game', 'food', 6, uo);
      out.sell.push({ vil: x.CV.name, round: k, qtake: q && !q.err ? q.take : null, ok: !!(r && r.ok), take: r && r.ok ? r.take : null, err: (q && q.err) || (r && r.err) || null });
    }
    // ② 훈제 사냥 고기(`smoked_meat_game`) — 거래 칸 `smoked_meat`
    { const x = vs[0]; const it = 'smoked_meat_game'; const col = V.playerVillageDepositMap()[it];
      if (col) { const inv = { [it]: 4 }; const units = K.econUnitsOf(it, 4); const r = V.villageTradeExec(x.vid, x.PX, x.PY, inv, col, 'food', 4, uo);
        out.smk = { col, units: +units.toFixed(4), want: K.itemsOf(foodIt, units).items, ok: !!(r && r.ok), take: r && r.ok ? r.take : null, err: r && r.err || null }; }
      else out.smk = { err: '훈제 사냥 고기 칸 없음' }; }
    // ③ 곳간 몫 상한 — 곡식 곳간 12 → 25 % 몫 3 · 고기 60 kg(열량 29 단위)
    { const x = vs[1]; x.vil.econ.storage.food = 12; const inv = { meat_game: 60 };
      const q = V.villageTradeQuote(x.vid, x.PX, x.PY, 'meat_game', 'food', 60, uo, { inventory: inv });
      const r = V.villageTradeExec(x.vid, x.PX, x.PY, inv, 'meat_game', 'food', 60, uo);
      out.cap = { cap: q && !q.err ? q.cap : null, ok: !!(r && r.ok), take: r && r.ok ? r.take : null, left: inv.meat_game, err: (q && q.err) || (r && r.err) || null };
      x.vil.econ.storage.food = 5000; }
    // ⑤ 게시판 고기 부탁 — 장부 약속 500(종전 econ 값 꼴) · 6 낱개
    { const x = vs[2]; clear(x.vid);
      led.loadRequest(x.vid, { item: 'meat_game', qty: 6, filled: 0, rewItem: 'food', rewQty: 500 });
      const b = V.villageBoard(x.vid, x.PX, x.PY); const row = (b.rows || []).find((r) => r.item === 'meat_game');
      const f0 = 0; const inv = { meat_game: 6 };
      const rr = V.villageDeliver(x.vid, x.PX, x.PY, inv, 'meat_game', 6, uo);
      const internal = (() => { try { return led.__reqOf ? led.__reqOf(x.vid, 'meat_game').rewQty : null; } catch (e) { return null; } })();
      out.req = { ok: !!(rr && rr.ok), view: row ? row.rewQty : null, rew: rr && rr.rew, got: (inv[foodIt] || 0) - f0, internal: rr && rr.req ? rr.req.rewQty : internal, err: rr && rr.err || null }; }
    // ⑥ 사고 되팔기 — 고기가 싼 마을(곳간 고기 넘침): 곡식 20 으로 고기를 사서 다 되판다
    { const x = vs[0]; const st = x.vil.econ.storage; st.meat_game = 4000; st.food = 200;   // 곡식이 귀하고 고기가 넘치는 마을(시장에서 곡식 1 이 고기 열량 몇 단위를 산다)
      const inv = { [foodIt]: 20 };
      const r1 = V.villageTradeExec(x.vid, x.PX, x.PY, inv, 'food', 'meat_game', 20, uo);
      const m = inv.meat_game || 0;
      const r2 = m > 0 ? V.villageTradeExec(x.vid, x.PX, x.PY, inv, 'meat_game', 'food', m, uo) : null;
      out.loop = { ok: !!(r1 && r1.ok) && !!(r2 && r2.ok), food0: 20, meatBought: m, foodBack: inv[foodIt] || 0, err: (r1 && r1.err) || (r2 && r2.err) || null }; }
    // ⑦ 연속 — 견적 받을 단위(곳간 넉넉 · 상한 밖)
    { const x = vs[1]; x.vil.econ.storage.food = 5000; out.mono = [];
      for (let n = 1; n <= 12; n++) { const q = V.villageTradeQuote(x.vid, x.PX, x.PY, 'meat_game', 'food', n, uo, { inventory: { meat_game: n } }); out.mono.push(q && !q.err ? +(q.avgRatio * q.give).toFixed(4) : null); } }
    out.ready = true;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  done();
})();
