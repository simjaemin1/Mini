#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2311-food-kcal-price.js — 재민 판정 131 "먹을 것 전부 열량대로": 플레이어가 넘기는 열량 있는 먹을 것 전부 = 그 열량만큼의 곡식(T2311 · 2026-12-20) ===
// [T2332] CI 자리 = 긴 판(서버 · 한 판 71.5초 > 60초 — 제품이나 이 하네스를 만진 가지에서만 돈다)
//
// ★왜: 판정 125(T2276)는 사냥 고기에만 섰다 — 물고기 · 열매 · 가축 고기 · 훈제육 · 말린 것은 마을 econ 값이라 같은 꾸러미가 마을마다 0 ~ 수백이었고,
//   곡식 10 → 가축 날고기 → 훈제 → 훈제육 되팔기가 곡식 201 이 되는 고리가 51 마을 중 4 곳에서 섰다(T2296 실제 길 봇). 낚은 물고기는 아예 못 팔았다.
//   재민 판정 131(12-20): "어느 마을이든 같은 값. 되팔기 구멍도 닫혀. 대박 마을은 없어져. 물고기를 처음으로 팔 수 있게 돼."
//   고침(손잡이 `T2311_FOOD_KCAL_PRICE` · 미설정 = 켬 · `=0` = 사냥 고기만 = 종전): T2276 규칙 품목 표 = 넣기 표에서 곡식 칸 밖 · 열량 > 0 인 품목 전부 ·
//   낚은 종(붕어 …)을 `fish` 칸으로 여는 줄(T2075)이 같이 선다. 셈은 T2276 그대로(새 수 0).
// 지키는 것(아이 프로세스가 존을 띄워 실제 마을 셋에서 잰다 · 켬 · 끔 두 팔):
//   ① 켬 — 세 마을 × 붕어 66 · 열매 72: 받는 곡식 = ⌊열량 ÷ 2,450⌋(붕어 4 · 열매 7) 모두 같음 · 견적 = 실행
//   ② 켬 — 가축 고기 되팔기 고리(곡식 20 → 날고기 → 같은 수의 훈제육으로 바꿔 되팖 · 고기가 넘치는 마을): 곡식이 안 는다 · 날고기 바로 되팔기도 안 는다
//   ③ 끔 — [상황] 붕어는 못 판다(종전 글자) · (고리가 실제로 있는 것은 미끼 B2 가 보인다 — 받을 것 쪽 min 을 걷으면 곡식이 는다)
//   ④ 켬 — 게시판 물고기 부탁: 대표 품목으로 내면 보이는 삯 = 받은 삯 = 열량 단위 · 붕어로 내면 붕어 열량대로(장부 안 약속은 그대로)
//      (보이는 삯은 칸 대표 품목 한 개의 열량으로 셈한다 — T2276 의 꼴 그대로 · 종마다 다른 열량은 낼 때 정해진다)
//   ⑤ 켬 — 규칙 표: 열량 0 품목(밤 · 포도 · 오디 · 도토리)과 곡식 칸은 표 밖 · 가축 고기 · 훈제육 · 말린 열매 · 약초 · 붕어는 표 안
//   ⑥ 연속 — 켬에서 붕어 1 ~ 40 마리 받는 곡식 단위 = 마리 × 148.5 ÷ 2,450(튀는 자리 0)
//   ⑦ 켬 — 먹을 것 ↔ 먹을 것(곡식 아님): 붕어 100 → 가축 날고기(고기 넘치는 마을) — 받는 날고기 = 낸 열량만큼(열량 짝 · 낼 것의 곡식 값을 시장 물고기 값으로 잡아 0 이 되던 자리 · e2e-trade)
//   미끼(아이가 trade.js 사본을 싣는다): B1 넓힌 품목을 비움(`_t2311Foods` 가 늘 빈 목록) ⇒ ① 빨강 · B2 받을 것 쪽 min 을 걷음 ⇒ ② 빨강
// 실행: node scripts/test-t2311-food-kcal-price.js
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
const CHILD = process.env.T2311_CHILD === '1', BAIT = process.env.T2311_BAIT || '';
const B1_FROM = "if (c !== 'food' && it !== 'food' && (Number(K.kcalOf(it)) || 0) > 0) out.push(it);";
const B1_TO = 'void c;';
const B2_FROM = 'if (rB > 0) r = Math.min(r > 0 ? r : rB, rB);';
const B2_TO = 'void rB;';
const CRU_KCAL = 148.5, BERRY_KCAL = 250, DAY = 2450;

if (!CHILD) {
  let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x ? `  ${x}` : '')); };
  console.log('\n=== T2311 판정 131 — 먹을 것 전부 = 그 열량만큼의 곡식 ===');
  const src = fs.readFileSync(path.join(ROOT, 'server', 'trade.js'), 'utf8');
  ok(src.split(B1_FROM).length === 2 && src.split(B2_FROM).length === 2, '글자 — 넓힌 품목 줄 · 받을 것 쪽 min 줄이 한 곳씩');
  const TMP = require('./lib-tmp').dir('t2311');
  const run = (arm, bait) => { const r = require('child_process').spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2311_CHILD: '1', T2311_BAIT: bait || '', T2276_MEAT_KCAL_PRICE: '1', T2311_FOOD_KCAL_PRICE: arm === 'on' ? '1' : '0', T2075_FISH_SELL: '0', DB_PATH: path.join(TMP, arm + (bait || '') + '.db') }), encoding: 'utf8', timeout: 900000 });
    const m = String(r.stdout || '').trim().split('\n').pop(); try { return JSON.parse(m); } catch (e) { return { err: (String(r.stderr || '') + String(r.stdout || '')).slice(-400) }; } };
  const ON = run('on'), OFF = run('off'), B1 = run('on', '1'), B2 = run('on', '2');
  const want = (n, kc) => Math.floor(n * kc / DAY + 1e-9);
  const good = (R) => ({
    one: !!R.ready && (R.sell || []).length === 6 && R.sell.every((x) => x.ok && x.take === x.qtake && x.take === want(x.n, x.it === 'crucian' ? CRU_KCAL : BERRY_KCAL)) && want(66, CRU_KCAL) === 4 && want(72, BERRY_KCAL) === 7,
    two: !!R.ready && R.loop && R.loop.ok && R.loop.meatBought > 0 && R.loop.smokedBack <= R.loop.food0 + 1e-9 && R.loop.rawBack <= R.loop.food0 + 1e-9,
    four: !!R.ready && R.req && R.req.ok && R.req2 && R.req2.ok && Math.abs(R.req.view - 20 * R.fishKcal / DAY) < 1e-4 && R.req.got === Math.floor(R.req.view + 1e-9) && R.req.internal === 500
      && R.req2.got === want(20, CRU_KCAL) && R.req2.got > 0 && R.req2.internal === 500,
    five: !!R.ready && R.rule && ['chestnut', 'grape', 'mulberry_fruit', 'acorn', 'food'].every((k) => R.rule[k] === false) && ['meat_raw', 'smoked_meat', 'dried_fruit', 'herb', 'crucian', 'berry', 'meat_game'].every((k) => R.rule[k] === true),
    seven: !!R.ready && R.f2m && R.f2m.ok && R.f2m.take > 0 && R.f2m.take === R.f2m.qtake && R.f2m.take === Math.floor(100 * CRU_KCAL / R.f2m.kMeat + 1e-9),
    six: !!R.ready && Array.isArray(R.mono) && R.mono.length === 40 && R.mono.every((u, i) => u != null && Math.abs(u - (i + 1) * CRU_KCAL / DAY) < 1e-3),
  });
  const g = good(ON);
  console.log(`    켬 — 마을 ${(ON.names || []).join(' · ')} · 붕어 66 / 열매 72 → 곡식 ${(ON.sell || []).map((x) => x.take).join(' ')} · 고리 곡식 ${ON.loop ? `${ON.loop.food0} → 훈제 ${ON.loop.smokedBack} · 날 ${ON.loop.rawBack}` : '?'}`);
  console.log(`    끔 — 붕어 ${(OFF.sell || []).filter((x) => x.it === 'crucian').map((x) => x.err ? '못 팖' : x.take).join(' · ')} · 열매 ${(OFF.sell || []).filter((x) => x.it === 'berry').map((x) => x.err ? '못 팖' : x.take).join(' · ')} · 고리 곡식 ${OFF.loop ? `${OFF.loop.food0} → 훈제 ${OFF.loop.smokedBack} · 날 ${OFF.loop.rawBack}` : '?'}`);
  ok(g.one, '★① 켬 — 세 마을 붕어 66 = 곡식 4 · 열매 72 = 곡식 7 같음(견적 = 실행)', JSON.stringify({ rows: (ON.sell || []).map((x) => [x.vil, x.it, x.qtake, x.take, x.err]), err: ON.err }));
  ok(g.two, '★② 켬 — 가축 고기 → 훈제육 되팔기 · 날고기 바로 되팔기 모두 곡식이 안 는다', JSON.stringify(ON.loop));
  const offFishNo = (OFF.sell || []).filter((x) => x.it === 'crucian').every((x) => !x.ok && x.err);
  ok(!!OFF.ready && offFishNo && (OFF.sell || []).filter((x) => x.it === 'crucian').every((x) => x.err === '그만큼 갖고 있지 않습니다.'), '③ 끔 — [상황] 붕어 못 팖(종전 글자 "그만큼 갖고 있지 않습니다")', JSON.stringify({ sell: (OFF.sell || []).map((x) => [x.vil, x.it, x.take, x.err]), err: OFF.err }));
  ok(g.four, '★④ 켬 — 게시판 물고기 부탁 20: 대표 품목(잡어)으로 내면 보이는 삯 = 받은 삯 = 열량 단위 · 붕어 20 으로 내면 붕어 열량대로(⌊20 × 148.5 ÷ 2,450⌋) · 장부 안 약속 그대로', JSON.stringify({ req: ON.req, req2: ON.req2 }));
  ok(g.five, '⑤ 켬 — 규칙 표: 열량 0(밤 · 포도 · 오디 · 도토리) · 곡식 칸은 밖 · 가축 고기 · 훈제육 · 말린 열매 · 약초 · 붕어 · 열매 · 사냥 고기는 안', JSON.stringify(ON.rule));
  ok(g.six, '⑥ 연속 — 붕어 1 ~ 40 받는 곡식 단위 = 마리 × 148.5 ÷ 2,450(튀는 자리 0)', JSON.stringify((ON.mono || []).slice(0, 6)));
  ok(g.seven, '★⑦ 켬 — 붕어 100 → 가축 날고기(고기 넘치는 마을): 받는 날고기 = ⌊낸 열량 ÷ 날고기 열량⌋ = 9 · 견적 = 실행', JSON.stringify(ON.f2m));
  const b1 = good(B1), b2 = good(B2);
  ok(!!B1.ready && !b1.one, '미끼 B1 넓힌 품목 비움(바꾼 자리 trade.js `_t2311Foods` 한 줄) ⇒ ① 빨강', JSON.stringify({ rows: (B1.sell || []).map((x) => x.take), err: B1.err }));
  ok(!!B2.ready && !b2.two && B2.loop && B2.loop.smokedBack > B2.loop.food0, '미끼 B2 받을 것 쪽 min 걷음(바꾼 자리 trade.js `_t76Ratio` 한 줄) ⇒ ② 빨강(되팔아 곡식이 는다)', JSON.stringify({ loop: B2.loop, err: B2.err }));
  console.log(`\n=== T2311: 통과 ${pass} · 실패 ${fail} ===`);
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
process.env.PORT = String(require('./lib-port').port(36620));
process.env.ENABLE_VILLAGES = '1'; process.env.VILLAGE_MAX = process.env.VILLAGE_MAX || '3';
process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
const _l = console.log;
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
    const led = V.eventLedger, D = led.deliverable, MAP = V.playerVillageDepositMap();
    const foodIt = D.toEcon.get('food');
    const clear = (vid) => { for (const r of led.board(vid)) led.claim(vid, r.item, r.remain); };
    for (const x of vs) { clear(x.vid); x.vil.econ.storage.food = 5000; }
    // ⑤ 규칙 표
    { const GI = T.t2276GameItems(); out.rule = {}; for (const k of ['chestnut', 'grape', 'mulberry_fruit', 'acorn', 'food', 'meat_raw', 'smoked_meat', 'dried_fruit', 'herb', 'crucian', 'berry', 'meat_game']) out.rule[k] = GI.has(k); }
    // ① 세 마을 × 붕어 66 · 열매 72
    out.sell = [];
    for (const x of vs) for (const [it, n] of [['crucian', 66], ['berry', 72]]) {
      const cell = MAP[it] || 'fish'; const inv = { [it]: n };
      const q = V.villageTradeQuote(x.vid, x.PX, x.PY, cell, 'food', n, uo, { inventory: Object.assign({}, inv) });
      const r = V.villageTradeExec(x.vid, x.PX, x.PY, inv, cell, 'food', n, uo);
      out.sell.push({ vil: x.CV.name, it, n, qtake: q && !q.err ? q.take : null, ok: !!(r && r.ok), take: r && r.ok ? r.take : null, err: (q && q.err) || (r && r.err) || null });
    }
    // ② 되팔기 고리 — 가축 고기가 넘치고 곡식이 귀한 마을 · 곡식 20 → 날고기 → (a) 같은 수 훈제육으로 바꿔(훈제 = 열량 그대로) 되팖 (b) 날고기 그대로 되팖
    { const x = vs[0]; const st = x.vil.econ.storage; const meatIt = D.toEcon.get('meat'), smkIt = D.toEcon.get('smoked_meat');
      const setSt = () => { st.meat = 4000; st.smoked_meat = 0; st.food = 200; };
      setSt(); const inv = { [foodIt]: 20 };
      const r1 = V.villageTradeExec(x.vid, x.PX, x.PY, inv, 'food', 'meat', 20, uo);
      const m = inv[meatIt] || 0;
      setSt(); const invS = { [smkIt]: m }; const r2 = m > 0 ? V.villageTradeExec(x.vid, x.PX, x.PY, invS, 'smoked_meat', 'food', m, uo) : null;
      setSt(); const invR = { [meatIt]: m }; const r3 = m > 0 ? V.villageTradeExec(x.vid, x.PX, x.PY, invR, 'meat', 'food', m, uo) : null;
      out.loop = { ok: !!(r1 && r1.ok) && !!(r2 && r2.ok) && !!(r3 && r3.ok), food0: 20, meatIt, smkIt, meatBought: m, smokedBack: invS[foodIt] || 0, rawBack: invR[foodIt] || 0, err: (r1 && r1.err) || (r2 && r2.err) || (r3 && r3.err) || null };
      st.food = 5000; }
    // ④ 게시판 물고기 부탁 — 장부 약속 500 · 20 마리 · (가) 대표 품목(잡어 `fish`)으로 (나) 붕어로
    out.fishKcal = K.kcalOf(D.toEcon.get('fish'));
    const reqRun = (x, it) => { clear(x.vid); x.vil.econ.storage.food = 5000;
      led.loadRequest(x.vid, { item: 'fish', qty: 20, filled: 0, rewItem: 'food', rewQty: 500 });
      const b = V.villageBoard(x.vid, x.PX, x.PY); const row = (b.rows || []).find((r) => r.item === 'fish');
      const inv = { [it]: 20 };
      const rr = V.villageDeliver(x.vid, x.PX, x.PY, inv, 'fish', 20, uo);
      return { it, ok: !!(rr && rr.ok), view: row ? row.rewQty : null, rew: rr && rr.rew, got: inv[foodIt] || 0, left: inv[it], internal: rr && rr.req ? rr.req.rewQty : null, err: rr && rr.err || null }; };
    out.req = reqRun(vs[2], D.toEcon.get('fish'));
    out.req2 = reqRun(vs[1], 'crucian');
    // ⑥ 연속 — 견적 받을 단위(곳간 넉넉 · 상한 밖)
    { const x = vs[1]; x.vil.econ.storage.food = 5000; out.mono = [];
      for (let n = 1; n <= 40; n++) { const q = V.villageTradeQuote(x.vid, x.PX, x.PY, MAP.crucian || 'fish', 'food', n, uo, { inventory: { crucian: n } }); out.mono.push(q && !q.err ? +(q.avgRatio * q.give).toFixed(4) : null); } }
    // ⑦ 먹을 것 ↔ 먹을 것 — 붕어 100 → 가축 고기 칸
    { const x = vs[1]; x.vil.econ.storage.food = 5000; x.vil.econ.storage.meat = 4000; /* 고기가 넘치는 마을 — 열량 짝이 묶는다 */ x.vil.econ.storage.fish = 3000; /* 물고기가 넘치는 마을(시장 물고기 값이 바닥 — 종전 식이면 여기서 0) */ const meatIt = D.toEcon.get('meat'); const inv = { crucian: 100 };
      const q = V.villageTradeQuote(x.vid, x.PX, x.PY, MAP.crucian || 'fish', 'meat', 100, uo, { inventory: Object.assign({}, inv) });
      const r = V.villageTradeExec(x.vid, x.PX, x.PY, inv, MAP.crucian || 'fish', 'meat', 100, uo);
      out.f2m = { ok: !!(r && r.ok), qtake: q && !q.err ? q.take : null, take: r && r.ok ? r.take : null, kMeat: K.kcalOf(meatIt), err: (q && q.err) || (r && r.err) || null }; }
    out.ready = true;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 400); }
  done();
})();
