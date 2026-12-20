#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2296 봇 = T2172 bot172 + 마을마다 모닥불을 놓고 곡식을 실제로 익힘(T2296_COOK=<수> · cook 메시지 · craft_collect) · 제품 무변)
// (아래는 bot172 머리 그대로) T2172 봇 = T2166 bot166t + 51 마을 고기 1 kg 견적 훑기(T2172_SCAN=1) · 한도까지 뺀 뒤 삯 전액(T2172_FULL=<마을,…>) · 옛 글자 팔(T2172_OLD_TRADE=<파일>) · 제품 무변)
// (아래는 bot166t 머리 그대로) 한 시간 모은 양을 세 마을 거래소에 — 품목마다 같은 양을 잇달아 세 번(견적 글 · 받은 곡식 · 몫 상한) · 하루 뒤 한 번 더
//   쓰는 법: T2060_ITEMS="meat_game:6,wood:120,…" T2054_SEED_DB=<날 100 db> node 계측/T2060_2026-12-11/bot60t.js <출력 폴더>
//   T2060_VILS(기본 농촌1,어촌2,임업1) · T2060_NEXTDAY=<마을>:<품목>(기본 농촌1:meat_game · 빈 값 = 안 함) · T2060_WAIT_MIN(기본 25 = 게임 하루 24분 + 1)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const OBS = path.join(ROOT, '계측/T2036_2026-12-09/obs36.cjs');
const COOK = +(process.env.T2296_COOK || 0);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2] || '/home/user/t2060/t'); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
//   품목 꼴 = `가방 물건>거래 칸:양`(거래 칸을 빼면 같은 이름) — 거래소는 거래 칸(econ)으로 받고 가방에서 그 칸에 드는 물건을 골라 낸다(화면과 같음)
const ITEMS = (process.env.T2060_ITEMS || 'meat_game:6').split(',').map((kv) => { const [a, v] = kv.split(':'); const [inv, res] = a.trim().split('>'); return [res || inv, Math.max(1, Math.round(+v)), inv]; });
const VILS = (process.env.T2060_VILS || '농촌1,어촌2,임업1').split(',');
const NEXT = process.env.T2060_NEXTDAY === undefined ? '농촌1:meat_game' : process.env.T2060_NEXTDAY;
const WAIT_MIN = +(process.env.T2060_WAIT_MIN || 25);
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { items: ITEMS, per: [], next: null, err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));

function connect(vid) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: '장사봇', color: '#a05a20' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`, { maxPayload: 1 << 30 });
    const C = { ws, pid: null, me: null, inv: {}, notices: [], replies: [], seq: 0, queue: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'craft_queue') { C.queue = m.queue || []; C.qAt = t; }
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); }
      else if (m.type && /village|trade|board/.test(m.type)) C.replies.push([t, m.type, m]);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function ask(C, msg, waitMs) {
  const n0 = C.notices.length, r0 = C.replies.length; send(C, msg); await sleep(waitMs || 1200);
  return { notices: C.notices.slice(n0).map((x) => x[1]), replies: C.replies.slice(r0).map((x) => x[2]) };
}
function anchorOf(vid) { try { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.anchors && o.anchors[vid]) return o.anchors[vid]; } catch (e) {} } } catch (e) {} return null; }
async function walkTo(C, x, y) {
  for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); }   // 첫 걸음(접속 직후 몸이 서기 전 입력은 버려진다)
  const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0;
  while (Date.now() - t0 < 150000 && C.me) { const dx = x - C.me.x, dy = y - C.me.y, d = Math.hypot(dx, dy); if (d < 150) break;
    if (d < lastD - 16) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 3000) { side = side ? 0 : 1; lastAt = Date.now(); }
    const a = Math.atan2(dy, dx) + (side ? Math.PI / 2 : 0); send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(500);
  return C.me ? Math.round(Math.hypot(x - C.me.x, y - C.me.y)) : null;
}
async function sell(C, vid, item, qty, invKey) {
  const q = await ask(C, { type: 'village_trade_quote', vid, give: item, take: 'food', qty });
  const qr = q.replies.find((r) => /quote/.test(r.type)) || null;
  const _keys = String(invKey || item).split('+'), _have = () => _keys.reduce((a, k) => a + (+C.inv[k] || 0), 0);
  const stk = async () => { const b = await ask(C, { type: 'village_trade', vid }, 1000); for (const m of b.replies) { const rows = (m.trade && m.trade.rows) || []; const row = rows.find((x) => x.res === item); if (row) return { stock: row.stock, num: row.num }; } return null; };
  const st0 = await stk();
  const food0 = +C.inv.food || 0, have0 = _have();
  const x = await ask(C, { type: 'village_trade_exec', vid, give: item, take: 'food', qty }, 2500);
  const r = { item, qty, quote: qr ? { take: qr.take, cap: qr.cap, capped: qr.capped, why: qr.why, giveUsed: qr.giveUsed, fee: qr.fee, err: qr.err } : null, quoteNotice: q.notices.join(' / ').slice(0, 300),
    exec: x.notices.join(' / ').slice(0, 300), gotFood: (+C.inv.food || 0) - food0, gave: have0 - _have(), invKey, st0, st1: await stk() };
  if (qr && JSON.stringify(qr).length < 4000) r.quoteRaw = qr;
  return r;
}

async function cookFood(C, n) {   // ★[T2296] 마을 곁에 모닥불(통나무 3)을 놓고 곡식 n 을 익힌 곡식으로 — 손님과 같은 메시지(build · cook · craft_collect)
  const T0 = Object.fromEntries((process.env.ZONE_TEST_INV_SEEN || '').split(',').filter(Boolean).map((kv) => [kv.split(':')[0], +kv.split(':')[1]]));   // 첫 inventory 메시지 전이면 처음 짐(테스트 짐)
  const R = { want: n, food0: C.inv.food != null ? +C.inv.food : (T0.food || 0), fc0: C.inv.food_cooked != null ? +C.inv.food_cooked : (T0.food_cooked || 0), t0: Date.now(), tries: [] };
  let fireId = null;
  for (let k = 0; k < 9 && !fireId; k++) {
    if (k) { const a = k * Math.PI / 4; for (let i = 0; i < 60 + 20 * k; i++) { send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(400); }
    const a = await ask(C, { type: 'build', buildType: 'campfire', floor: 0 }, 2000); R.tries.push(a.notices.join(' / ').slice(0, 160));
    const c0 = await ask(C, { type: 'cook', recipe: 'food_cooked' }, 1500); R.tries.push('cook: ' + c0.notices.join(' / ').slice(0, 160));
    const q = (C.queue || []).find((x) => x.type === 'campfire'); if (q) fireId = q.bid; else if (C.inv.food != null && +C.inv.food < R.food0) fireId = -1;
  }
  if (!fireId) { R.err = '모닥불 · 굽기 못 함'; return R; }
  let queued = 1;
  for (let round = 0; round < 40 && ((+C.inv.food_cooked || 0) - R.fc0) < n; round++) {
    while (queued < n && ((C.queue || []).find((x) => x.type === 'campfire') || { jobs: [] }).jobs.length < 5) { send(C, { type: 'cook', recipe: 'food_cooked' }); queued++; await sleep(500); }
    const q = (C.queue || []).find((x) => x.type === 'campfire'); if (q) fireId = q.bid;
    const lm = q && q.jobs.length ? Math.max(...q.jobs.map((j) => +j.leftMs || 0)) - (Date.now() - (C.qAt || 0)) : 0;
    await sleep(Math.min(8000, Math.max(1000, lm + 300))); send(C, { type: 'craft_collect', buildingId: fireId }); await sleep(800);
  }
  R.sec = Math.round((Date.now() - R.t0) / 1000); R.food1 = +C.inv.food || 0; R.fc1 = +C.inv.food_cooked || 0; R.cooked = R.fc1 - R.fc0; R.foodUsed = R.food0 - R.food1;
  return R;
}

// ★[T2296] 되팔기 고리 실제 길 — 곡식 G 로 마을 가축 고기(대표 품목 meat_raw)를 사서 → 모닥불에 훈제(땔감 1/개 · 하루) → 받은 훈제육을 그 마을에 다 되판다
async function fireHere(C, anc) {
  for (let k = 0; k < 9; k++) {
    if (k) { const a = k * Math.PI / 4; for (let i = 0; i < 60 + 20 * k; i++) { send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(400); }
    const a = await ask(C, { type: 'build', buildType: 'campfire', floor: 0 }, 2000);
    if (!/이미|없|못|않/.test(a.notices.join(' '))) return { ok: true, at: [Math.round(C.me.x), Math.round(C.me.y)], k, said: a.notices.join(' / ').slice(0, 120) };
  }
  return { ok: false };
}
async function smokeLoop(C, V, G) {
  const R = { vil: V.name, G, t0: Date.now() }; const anc = anchorOf(V.vid);
  const T0 = Object.fromEntries((process.env.ZONE_TEST_INV_SEEN || '').split(',').filter(Boolean).map((kv) => [kv.split(':')[0], +kv.split(':')[1]]));
  const inv = (k) => C.inv[k] != null ? +C.inv[k] : (T0[k] || 0);
  R.food0 = inv('food'); R.meat0 = inv('meat_raw');
  const q = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: 'food', take: 'meat', qty: G }, 1500); R.quote = (q.replies.find((r) => /quote/.test(r.type)) || {}).take;
  const x = await ask(C, { type: 'village_trade_exec', vid: V.vid, give: 'food', take: 'meat', qty: G }, 2500); R.buy = x.notices.join(' / ').slice(0, 200);
  R.food1 = inv('food'); R.meat1 = inv('meat_raw'); R.bought = R.meat1 - R.meat0;
  if (!(R.bought > 0)) { R.err = '고기를 못 삼'; return R; }
  R.fire = await fireHere(C, anc); if (!R.fire.ok) { R.err = '모닥불 못 놓음'; return R; }
  const p = await ask(C, { type: 'preserve', recipe: 'smoke_meat', amount: R.bought }, 2000); R.preserve = p.notices.join(' / ').slice(0, 200);
  let bid = null; const tw = Date.now();
  for (let w = 0; w < 80; w++) {
    await sleep(30000); send(C, { type: 'craft_queue_ask' }); await sleep(1500);
    const qq = (C.queue || []).find((z) => (z.jobs || []).some((j) => j.kind === 'preserve' || /훈제/.test(j.label || '')));
    if (qq) { bid = qq.bid; const lm = Math.max(...qq.jobs.map((j) => +j.leftMs || 0)); R.left = lm; if (lm <= 0) break; }
  }
  R.waitSec = Math.round((Date.now() - tw) / 1000);
  const cc = await ask(C, { type: 'craft_collect', buildingId: bid }, 2000); R.collect = cc.notices.join(' / ').slice(0, 200);
  R.smoked = inv('smoked_meat'); R.dist = anc ? await walkTo(C, anc[0], anc[1]) : null;
  const f0 = inv('food');
  R.sellQty = Math.floor(R.smoked / 1.05);   // 수수료 5 % 는 낼 물건에서 따로 떼므로("수수료 n 개까지 내려면 …") 가진 것 ÷ 1.05 만 낸다
  const sq = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: 'smoked_meat', take: 'food', qty: R.sellQty }, 1500); R.sellQuote = (sq.replies.find((r) => /quote/.test(r.type)) || {}).take;
  const sx = await ask(C, { type: 'village_trade_exec', vid: V.vid, give: 'smoked_meat', take: 'food', qty: R.sellQty }, 2500); R.sell = sx.notices.join(' / ').slice(0, 300);
  R.got = inv('food') - f0; R.foodEnd = inv('food'); R.net = R.foodEnd - R.food0; R.sec = Math.round((Date.now() - R.t0) / 1000);
  return R;
}

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const inv = ITEMS.filter(([k, n, iv]) => iv.indexOf('+') < 0).map(([k, n, iv]) => `${iv}:${n * (NEXT && NEXT.split(':')[1] === k ? 8 : 4) + 2}`).concat(process.env.T2060_EXTRA_INV ? [process.env.T2060_EXTRA_INV] : []).join(',');   // 섞은 품목(+)의 가방은 T2060_EXTRA_INV 로   // 하루 뒤 판에 쓸 품목은 두 배
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    ZONE_TEST_INV: inv, NODE_OPTIONS: `--require ${path.join(ROOT, '계측/T2060_2026-12-11/hook60.cjs')}${process.env.T2172_OLD_TRADE ? ' --require ' + path.join(__dirname, 'hook172old.cjs') : ''} --require ${OBS}`, T2060_HOOK_LOG: path.join(OUT, 'hook.log'), T2036_OBS: path.join(OUT, 'obs.jsonl') });
  process.env.ZONE_TEST_INV_SEEN = inv;
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const vs = info.villages || [];
  let nextC = null, nextV = null;
  const boardRows = (replies) => { for (const m of replies) { const b = m.board || m; const rows = (b && (b.rows || b.reqs || b.requests)) || (Array.isArray(b) ? b : null); if (Array.isArray(rows)) return rows; } return []; };
  // ① 51 마을 고기 1 kg 견적 훑기(상태를 바꾸지 않음 · 먼저)
  if (process.env.T2172_SCAN === '1') {
    rec.scan = [];
    for (const V of vs) {
      let C; try { C = await connect(V.vid); } catch (e) { rec.scan.push({ vil: V.name, vid: V.vid, err: '접속 ' + e.message }); continue; }
      await sleep(3000); const anc = anchorOf(V.vid); const dist = anc ? await walkTo(C, anc[0], anc[1]) : null;
      const q = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: 'meat_game', take: 'food', qty: 1 }, 1500);
      const qr = q.replies.find((r) => /quote/.test(r.type)) || null; const qq = qr && (qr.quote || qr);
      rec.scan.push({ vil: V.name, vid: V.vid, dist, take: qq ? (qq.take != null ? qq.take : null) : null, cap: qq ? qq.cap : null, reserved: qq ? qq.reserved : null, stock: qq ? qq.stock : null, err: (qq && (qq.err || qq.why)) || (q.notices.join(' / ').slice(0, 200) || null) });
      save(); close(C); await sleep(300);
    }
  }
  if (process.env.T2172_SELL !== '0') for (const nm of VILS) {
    const V = vs.find((v) => v.name === nm); if (!V) { rec.per.push({ vil: nm, err: '없음' }); continue; }
    const C = await connect(V.vid); await sleep(4000);
    const anc = anchorOf(V.vid);
    const P = { vil: nm, vid: V.vid, dist: anc ? await walkTo(C, anc[0], anc[1]) : null, rows: [] }; P.inv0 = Object.assign({}, C.inv);
    if (process.env.T2166_DELIVER === '1') {   // ★[T2166] 곡식이 게시판 삯으로 잠긴 마을 — 가방의 돌 · 통나무로 그 부탁을 먼저 채운다(화면 납품과 같은 말)
      P.deliver = [];
      for (const it of ['stone', 'wood']) { const d = await ask(C, { type: 'village_deliver', vid: V.vid, item: it, want: 20 }, 1500); P.deliver.push([it, d.notices.join(' / ').slice(0, 300), +C.inv.food || 0]); }
      const bb = await ask(C, { type: 'village_board', vid: V.vid }, 1500); P.boardAfter = bb.replies.map((r) => JSON.stringify(r).slice(0, 3000));
    }
    if (COOK > 0) { P.cook = await cookFood(C, COOK); save(); }
    if (+process.env.T2296_SMOKE > 0) { P.smoke = await smokeLoop(C, V, +process.env.T2296_SMOKE); save(); rec.per.push(P); save(); close(C); continue; }
    const b = await ask(C, { type: 'village_trade', vid: V.vid }, 1500); P.board = b.replies.map((r) => JSON.stringify(r).slice(0, 6000));
    for (const [item, qty, iv] of ITEMS) { for (let k = 1; k <= 3; k++) { const r = await sell(C, V.vid, item, qty, iv); r.round = k; P.rows.push(r); save(); } }
    rec.per.push(P); save();
    if (NEXT && NEXT.split(':')[0] === nm) { nextC = C; nextV = V; } else close(C);
    await sleep(800);
  }
  // ② 한도까지 뺀 뒤 그 마을 부탁(곡식 삯)을 다 채움 — 두 번
  if (process.env.T2172_FULL) {
    rec.full = [];
    for (const nm of process.env.T2172_FULL.split(',')) {
      const V = vs.find((v) => v.name === nm); if (!V) { rec.full.push({ vil: nm, err: '없음' }); continue; }
      const C = await connect(V.vid); await sleep(3000); const anc = anchorOf(V.vid); const dist = anc ? await walkTo(C, anc[0], anc[1]) : null;
      for (let k = 1; k <= 2; k++) {
        const T = { vil: nm, k, dist, drains: [] };
        const [DG, DQ, DN] = (process.env.T2172_DRAIN || 'stone:300:14').split(':'); for (let i = 0; i < +DN; i++) { const f0 = +C.inv.food || 0; const x = await ask(C, { type: 'village_trade_exec', vid: V.vid, give: DG, take: 'food', qty: +DQ }, 1800); const got = (+C.inv.food || 0) - f0; T.drains.push([got, x.notices.join(' / ').slice(0, 160)]); if (!(got > 0)) break; }
        const b = await ask(C, { type: 'village_board', vid: V.vid }, 1500); const rows = boardRows(b.replies).filter((r) => r.rewItem === 'food' && r.remain > 0 && (r.item === 'stone' || r.item === 'wood'));
        T.boardN = rows.length; const r = rows.sort((a, b2) => (b2.rewQty * b2.remain / b2.qty) - (a.rewQty * a.remain / a.qty))[0];
        if (!r) { T.err = '곡식 삯 돌 · 통나무 부탁 없음'; rec.full.push(T); save(); break; }
        const tq = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: DG, take: 'food', qty: +DQ }, 1200); T.quoteErr = (tq.notices.join(' / ') || '').slice(0, 200); const qr = tq.replies.find((m) => /quote/.test(m.type)); const qq = qr && (qr.quote || qr);
        T.stockBefore = qq ? qq.stock : null; T.reserved = qq ? qq.reserved : null; T.capNow = qq ? qq.cap : null;
        T.req = { item: r.item, qty: r.qty, remain: r.remain, rewQty: r.rewQty, full: Math.round(r.rewQty * (r.remain / r.qty)) };
        const f0 = +C.inv.food || 0; const d = await ask(C, { type: 'village_deliver', vid: V.vid, item: r.item, want: r.remain }, 2000);
        T.got = (+C.inv.food || 0) - f0; T.note = d.notices.join(' / ').slice(0, 300); T.ok = T.got >= T.req.full && T.req.full > 0;
        rec.full.push(T); save();
      }
      close(C); await sleep(500);
    }
  }
  if (nextC) {
    const item = NEXT.split(':')[1], IT = ITEMS.find(([k]) => k === item) || [item, 6, item], qty = IT[1];
    rec.next = { vil: nextV.name, item, waitMin: WAIT_MIN, t0: Date.now() }; save();
    const t0 = Date.now(); while (Date.now() - t0 < WAIT_MIN * 60000) { await sleep(20000); send(nextC, { type: 'input', seq: ++nextC.seq, vx: 0, vy: 0 }); }
    rec.next.rows = []; for (let k = 1; k <= 3; k++) { const r = await sell(nextC, nextV.vid, item, qty, IT[2]); r.round = k; rec.next.rows.push(r); save(); }
  }
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
