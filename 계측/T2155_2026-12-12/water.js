// T2155 — 죽 먹고 깬 손님(갈증 13)이 물까지 닿나 · 실제 길 봇 · 실제 시계(하루 24분) · 존 기점 핀(launch.js · 날 칸 T2155_D)
//   ㉮ 네 마을(농촌22 · 어촌1 · 광산4 · 임업2) + 덧 농촌5: 깬 자리(= 쉼터 `shelterOf` · 들에서 쓰러진 손님이 깨는 자리)에서
//      가장 가까운 마실 물(민물 강·호수 · 우물 · 개울 — 서버 `_waterVerb` 와 같은 네 칸 술어)까지 걷는 길(8방 다익스트라 · `isTerrainBlockedLocal`)
//      · 걷는 초 = 길 px ÷ (64 × `Body.effects` · `Carry` 걸음 배율 — 서버 `moveMultOf` 식) · 화면에 보이나(1280×720 · 확대 1 · 마름모 투영 `w2i`)
//      · 밤에 보이나(밤 덮개 알파 ≤ 0.45 인 화면 반지름 318 px 안) · 찾은 칸을 `look` 로 물어 서버 답 줄을 적음.
//   ㉯ 화면 말만 따르는 봇 = 자름(「지금 할 일」 칸 · 몸 깎임 알림은 클라에서만 셈 — 보고 표). 이 판은 서버가 보낸 글만 적는다(notices).
//   ㉰ 물을 아는 손님: 틀 = 깬 그 순간(쉼터 · 체력 20 · 허기 13 · 갈증 13 · 짐 없음 — 건너뛴 걸음)에서 물까지 걷고, 물가에 머물며 갈증 < 90 이면 마심.
//      먹을 것은 모름(아무것도 안 줍고 안 먹음). 쓰러지면 누르지 않음(서버가 정함) · 깨면 다시 물로 걸음. 실제 48분(= 이틀) 지켜봄.
//   덧: 농촌5 곳간을 0 으로(세계 손질 — T2144 H4 꼴) · 같은 물 아는 손님 · 곳간 있는 이웃 마을 쉼터까지 걷는 분(A*).
//   곳간에서 나간 양 = 정본 인출(`playerVillageWithdraw`)을 감싸 그 봇 짐으로 낸 수(값 무변).
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39960)), DB_PATH: process.argv[2] });
const OUT = process.argv[3];
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const C = require(ROOT + '/server/zone-config');
const SV = Zone.__t2002Bind().SimVillages;
const Body = require(ROOT + '/server/body'); const Carry = require(ROOT + '/server/carry'); const Streams = require(ROOT + '/server/streams');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const T0 = Date.now(); const tm = () => r3((Date.now() - T0) / 60000);
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const cx2 = (c) => c * S + S / 2;
const lp = (p) => r3(C.localPhase(H.ZONE.worldOffsetX + p.x, Date.now()));
const mm = (p) => Carry.combinedMove(Body.effects(p).moveMult, Carry.effects(p).moveMult);
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
const SKIP = new Set(['tick', 'pong', 'self_stat', 'resources', 'chunk', 'chunks', 'others', 'mobs', 'ground_items', 'player_moved', 'snapshot', 'world_clock']);
async function join2(name, vid) {
  const bot = { name, notes: [], downs: [], types: {}, says: [], look: null };
  const ws = mkWs((m) => { bot.types[m.type] = (bot.types[m.type] || 0) + 1;
    if (m.type === 'look') bot.look = m;
    if (m.type === 'notice') bot.notes.push([tm(), m.text]);
    else if (!SKIP.has(m.type) && bot.says.length < 80) { const txt = m.text || m.line || m.say || m.msg || (Array.isArray(m.lines) ? m.lines.join(' / ') : null); if (txt && typeof txt === 'string') bot.says.push([tm(), m.type, txt.slice(0, 200)]); }
    if (m.type === 'player_downed' && bot.p && m.pid === bot.p.pid) bot.downs.push({ t: tm(), source: m.source }); });
  bot.ws = ws; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg)));
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0&start_vid=${vid}`, headers: { host: 'localhost', 'user-agent': 't2155' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; return bot; } }
  return null;
}
// ── 물 술어(서버 `_waterVerb` · `tryLook` 과 같은 셋: 민물 큰 물 · 우물 칸 · 개울 칸) ──
let WELLS = [];
const wellCell = (cx, cy) => WELLS.some(([x0, y0]) => cx >= x0 && cx <= x0 + 1 && cy >= y0 && cy <= y0 + 1);
const streamOn = (() => { try { return !!(Streams.ON && Streams.load('hanbando')); } catch (e) { return false; } })();
const stream = (cx, cy) => streamOn && Streams.isStreamLocal('hanbando', cx2(cx), cx2(cy));
function waterKind(cx, cy) {
  const x = cx2(cx), y = cx2(cy);
  if (H.isWaterTileLocal(x, y)) return H.isSeaTileLocal && H.isSeaTileLocal(x, y) ? 'sea' : 'fresh';
  if (wellCell(cx, cy)) return 'well';
  if (stream(cx, cy)) return 'stream';
  return null;
}
// 서 있는 칸 c 에서 마실 수 있나 — 네 이웃(또는 발밑 개울) 중 민물. 바다 이웃은 따로 적음.
function drinkAt(cx, cy) {
  if (stream(cx, cy)) return { kind: 'stream', wx: cx, wy: cy };
  let sea = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = waterKind(cx + dx, cy + dy); if (k && k !== 'sea') return { kind: k === 'fresh' ? 'lake' : k, wx: cx + dx, wy: cy + dy }; if (k === 'sea') sea = { kind: 'sea', wx: cx + dx, wy: cy + dy }; }
  return sea;
}
// 8방 다익스트라(대각 √2 · 모서리 자르기 금지) — 첫 민물 칸 + 첫 바다 칸
function seekWater(sx, sy, cap) {
  const key = (x, y) => x * 131072 + y; const dist = new Map(); const prev = new Map();
  const heap = []; const push = (d, x, y) => { heap.push([d, x, y]); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
  dist.set(key(sx, sy), 0); push(0, sx, sy); let n = 0, fresh = null, sea = null;
  while (heap.length && n < cap) { const [d, x, y] = pop(); const k = key(x, y); if (d > dist.get(k)) continue; n++;
    const w = drinkAt(x, y);
    if (w && w.kind === 'sea' && !sea) sea = { cx: x, cy: y, d, w };
    if (w && w.kind !== 'sea') { fresh = { cx: x, cy: y, d, w }; break; }
    for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]]) {
      const nx = x + dx, ny = y + dy; if (blk(nx, ny)) continue; if (dx && dy && (blk(x + dx, y) || blk(x, y + dy))) continue;
      const nk = key(nx, ny), nd = d + c; if (nd < (dist.has(nk) ? dist.get(nk) : Infinity)) { dist.set(nk, nd); prev.set(nk, k); push(nd, nx, ny); } } }
  const route = (t) => { if (!t) return null; const out = []; let k = key(t.cx, t.cy); while (k != null) { out.push([Math.floor(k / 131072), k % 131072]); k = prev.get(k); } return out.reverse(); };
  return { fresh, sea, n, path: route(fresh), seaPath: null };
}
function astar(sx, sy, tx, ty, cap) {
  const key = (x, y) => x * 131072 + y; const g = new Map(); const heap = [];
  const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
  const push = (f, d, x, y) => { heap.push([f, d, x, y]); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
  g.set(key(sx, sy), 0); push(h(sx, sy), 0, sx, sy); let n = 0;
  while (heap.length && n < cap) { const [, d, x, y] = pop(); if (d > g.get(key(x, y))) continue; n++;
    if (Math.abs(x - tx) <= 2 && Math.abs(y - ty) <= 2) return { d, n };
    for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]]) {
      const nx = x + dx, ny = y + dy; if (blk(nx, ny) && !(Math.abs(nx - tx) <= 2 && Math.abs(ny - ty) <= 2)) continue; if (dx && dy && (blk(x + dx, y) || blk(x, y + dy))) continue;
      const nk = key(nx, ny), nd = d + c; if (nd < (g.has(nk) ? g.get(nk) : Infinity)) { g.set(nk, nd); push(nd + h(nx, ny), nd, nx, ny); } } }
  return { d: null, n, line: Math.hypot(tx - sx, ty - sy) };
}
// 화면(1280×720 · 확대 1) — 카메라 = 손님 · 마름모 투영 w2i(x−y, (x+y)/2)
const onScreen = (dxp, dyp) => { const ix = dxp - dyp, iy = (dxp + dyp) * 0.5; return { day: Math.abs(ix) <= 640 && Math.abs(iy) <= 360, night: Math.hypot(ix, iy) <= 318, sx: Math.round(ix), sy: Math.round(iy) }; };
(async () => {
  const out = { env: { T2134_WAKE_MEAL: process.env.T2134_WAKE_MEAL || null, D: process.env.T2155_D || '320' }, epoch: C.WORLD.worldEpoch, streamOn };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  const eday = SV.econDayT(Date.now());
  out.clock = { zday: H.zoneGameDay(), econT: eday, season: H.Events.seasonOf(Math.floor(eday)) };
  WELLS = []; for (const b of B.buildings.values ? B.buildings.values() : []) if (b && b.type === 'well' && b.data) WELLS.push([b.data.x0, b.data.y0]);
  out.wells = WELLS.length;
  const INV = new Map(); const WD = {};
  const _wd = SV.playerVillageWithdraw;
  SV.playerVillageWithdraw = function (vil, inv, item, qty) { const r = _wd.apply(this, arguments); const k = INV.get(inv); if (k && r && r.ok) (WD[k] = WD[k] || []).push({ t: tm(), vil: vil && vil.name, item: r.item, qty: r.qty }); return r; };
  const vl = VL(); const byName = Object.fromEntries(vl.map((v) => [v.name, v]));
  const want = (process.env.T2155_VILS || '농촌22,어촌1,광산4,임업2,농촌5').split(',');
  out.missing = want.filter((n) => !byName[n]); out.allNames = vl.map((v) => v.name);
  const food = (v) => { try { const st = SV.villageByDbId(v.dbId).econ.storage || {}; return Object.entries(st).filter(([, q]) => q > 0).reduce((a, [, q]) => a + q, 0); } catch (e) { return null; } };
  try { H._shelterBackfill && H._shelterBackfill(); } catch (e) { out.bfErr = String(e && e.message); }
  for (let i = 0; i < 40 && want.some((n) => byName[n] && !SV.shelterOf(byName[n].dbId)); i++) await sleep(250);
  const bots = {}; out.vil = {};
  for (const n of want) { const v = byName[n]; if (!v) continue;
    const b = await join2('t2155' + v.dbId, v.dbId); if (!b) { out.vil[n] = { err: 'join' }; continue; }
    let sh = null; try { sh = SV.shelterOf(v.dbId); } catch (e) {}
    const arrive = { x: Math.round(b.p.x), y: Math.round(b.p.y) };
    const wx = sh && Number.isFinite(sh.x) ? sh.x : b.p.x, wy = sh && Number.isFinite(sh.y) ? sh.y : b.p.y;
    b.p.x = wx; b.p.y = wy; b.p.vx = 0; b.p.vy = 0; b.p.floor = 0;
    bots[n] = b; b.v = v; INV.set(b.p.inventory, n);
    out.vil[n] = { dbId: v.dbId, shelter: sh ? { x: Math.round(sh.x), y: Math.round(sh.y) } : null, arrive, wake: { x: Math.round(wx), y: Math.round(wy), shelterAt: r3(SV.shelterAt(wx, wy) || 0) }, store: food(v) };
  }
  const names = Object.keys(bots);
  for (let i = 0; i < 400 && !names.every((n) => B.activeKeys().has(CM.keyOf(Math.floor(bots[n].p.x / S / cs), Math.floor(bots[n].p.y / S / cs)))); i++) await sleep(25);
  // ── ㉮ 물 찾기 ──
  for (const n of names) { const b = bots[n], o = out.vil[n]; const sx = Math.floor(b.p.x / S), sy = Math.floor(b.p.y / S);
    const t = Date.now(); const r = seekWater(sx, sy, 3e6); o.seekMs = Date.now() - t; o.seekN = r.n; o.startBlocked = blk(sx, sy);
    if (r.fresh) { const f = r.fresh; o.water = { kind: f.w.kind, standCx: f.cx, standCy: f.cy, wcx: f.w.wx, wcy: f.w.wy, pathM: r3(f.d), lineM: r3(Math.hypot(f.cx - sx, f.cy - sy)) };
      const sc = onScreen(cx2(f.w.wx) - b.p.x, cx2(f.w.wy) - b.p.y); o.water.screen = sc;
      b.look = null; b.say({ type: 'look', x: cx2(f.w.wx), y: cx2(f.w.wy) }); await sleep(50); o.water.look = b.look ? { water: b.look.water, line: b.look.line } : null;
      b.path = r.path; }
    if (r.sea) o.sea = { pathM: r3(r.sea.d), screen: onScreen(cx2(r.sea.w.wx) - b.p.x, cx2(r.sea.w.wy) - b.p.y) };
    o.mm0 = mm(b.p);
    { const ax = Math.floor(o.arrive.x / S), ay = Math.floor(o.arrive.y / S); const ra = seekWater(ax, ay, 3e6); if (ra.fresh) o.fromArrive = { kind: ra.fresh.w.kind, pathM: r3(ra.fresh.d), screen: onScreen(cx2(ra.fresh.w.wx) - o.arrive.x, cx2(ra.fresh.w.wy) - o.arrive.y) }; o.arriveToWakeM = r3(Math.hypot(o.arrive.x - b.p.x, o.arrive.y - b.p.y) / S); }
  }
  // 덧: 농촌5 곳간 비움 + 곳간 있는 이웃 쉼터까지 A*
  if (bots['농촌5']) { const b = bots['농촌5'], g = SV.villageByDbId(b.v.dbId); out.emptied = { before: Object.assign({}, g.econ.storage) }; for (const k of Object.keys(g.econ.storage)) g.econ.storage[k] = 0;
    const sx = Math.floor(b.p.x / S), sy = Math.floor(b.p.y / S);
    const cand = vl.filter((v) => v.dbId !== b.v.dbId).map((v) => { let sh = null; try { sh = SV.shelterOf(v.dbId); } catch (e) {} const tx = sh ? Math.floor(sh.x / S) : v.ccx, ty = sh ? Math.floor(sh.y / S) : v.ccy; return { v, tx, ty, line: Math.hypot(tx - sx, ty - sy) }; }).sort((a, c) => a.line - c.line).slice(0, 3);
    out.neigh = []; for (const c of cand) { const t = Date.now(); const r = astar(sx, sy, c.tx, c.ty, 4e6); out.neigh.push({ name: c.v.name, store: food(c.v), lineM: Math.round(c.line), pathM: r.d == null ? null : Math.round(r.d), n: r.n, ms: Date.now() - t }); } }
  let alive = true; (async () => { while (alive) { for (const n of names) bots[n].say({ type: 'ping', t: Date.now() }); await sleep(5000); } })();
  // ── ㉰ 틀: 깬 그 순간(체력 20 · 허기 13 · 갈증 13 · 짐 없음) ──
  for (const n of names) { const p = bots[n].p; p.hp = 20; p.hunger = 13; p.thirst = 13; for (const k of Object.keys(p.inventory)) p.inventory[k] = 0; p.toolItems = []; }
  out.t0 = { t: tm(), lp: lp(bots[names[0]].p) };
  const st = {}; for (const n of names) st[n] = { arrive: [], drinks: [], downs: [], wakes: [], h50: null, pi: 0, lastDrink: 0, mode: 'walk', x0: bots[n].p.x, y0: bots[n].p.y };
  const tl = []; let lastRow = 0; const tStart = Date.now(); const WATCH = parseFloat(process.env.T2155_WATCH_MIN || '48') * 60000; let lastT = Date.now();
  while (Date.now() - tStart < WATCH) {
    const now = Date.now(), dt = (now - lastT) / 1000; lastT = now;
    for (const n of names) { const b = bots[n], p = b.p, s = st[n];
      const isD = !!p.isDown, last = s.downs[s.downs.length - 1];
      if (isD && (!last || last.wakeT != null)) { s.downs.push({ t: tm(), lp: lp(p), x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), shelter: r3(SV.shelterAt(p.x, p.y) || 0), src: (b.downs[b.downs.length - 1] || {}).source || null, mode: s.mode, wd0: (WD[n] || []).length }); continue; }
      if (isD) continue;
      if (last && last.wakeT == null) { last.wakeT = tm(); last.wakeSec = Math.round((last.wakeT - last.t) * 60); last.wake = { x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), meals: (WD[n] || []).slice(last.wd0).length };
        const r = seekWater(Math.floor(p.x / S), Math.floor(p.y / S), 3e6); b.path = r.path; s.pi = 0; s.mode = 'walk'; last.repathM = r.fresh ? r3(r.fresh.d) : null; }
      if (s.h50 == null && p.hunger >= 50) s.h50 = tm();
      if (s.mode === 'walk') { if (!b.path) { s.mode = 'stuck'; continue; }
        let budget = 64 * mm(p) * dt;
        while (budget > 0 && s.pi < b.path.length - 1) { const [nx, ny] = b.path[s.pi + 1]; const tx = cx2(nx), ty = cx2(ny); const d = Math.hypot(tx - p.x, ty - p.y);
          if (d <= budget) { p.x = tx; p.y = ty; budget -= d; s.pi++; } else { p.x += (tx - p.x) / d * budget; p.y += (ty - p.y) / d * budget; budget = 0; } }
        p.vx = 0; p.vy = 0;
        if (s.pi >= b.path.length - 1) { s.mode = 'water'; s.arrive.push({ t: tm(), thirst: Math.round(p.thirst), hunger: Math.round(p.hunger), hp: Math.round(p.hp) }); } }
      if (s.mode === 'water' && p.thirst < 90 && now - s.lastDrink > 1000) { const th = p.thirst; s.lastDrink = now; b.say({ type: 'gather', water: 'drink' }); if (p.thirst > th) s.drinks.push([tm(), Math.round(th), Math.round(p.thirst)]); }
    }
    if (now - lastRow >= 30000) { lastRow = now; const row = { t: tm() }; for (const n of names) { const p = bots[n].p; row[n] = [lp(p), Math.round(p.hp), Math.round(p.hunger), Math.round(p.thirst), r3(p.body && p.body.cold), p.isDown ? 1 : 0, st[n].mode, r3(SV.shelterAt(p.x, p.y) || 0)]; } tl.push(row); }
    await sleep(250);
  }
  alive = false;
  out.cols = '[현지 몫, 체력, 허기, 갈증, 추위, 쓰러짐, 걸음(walk · water · stuck), 쉼터 완충]';
  for (const n of names) { st[n].drinksN = st[n].drinks.length; st[n].firstDrink = st[n].drinks[0] || null; st[n].drinks = st[n].drinks.slice(0, 12); }
  out.st = st; out.tl = tl; out.wd = WD;
  out.notes = Object.fromEntries(names.map((n) => [n, bots[n].notes.slice(0, 80)]));
  out.says = Object.fromEntries(names.map((n) => [n, bots[n].says]));
  out.types = Object.fromEntries(names.map((n) => [n, bots[n].types]));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
