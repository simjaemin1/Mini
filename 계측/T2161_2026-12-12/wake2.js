// T2161 — 실제 길로 쓰러져 깬 손님이 깨어난 알림의 물 한 줄만 읽고 물까지 · 실제 시계(하루 24분) · 존 기점 핀(launch.js · 날 칸 T2155_D)
//   손님 넷(농촌22 · 어촌1 · 광산4 · 임업2 — `start_vid` 로 그 마을을 고른 첫 접속). 마을 곁 들(완충 0 · 쉼터에서 600 ~ 2,000 px · 깨는 갈래 = 그 마을)에
//   세우고 틀(건너뛴 걸음 = 굶어 가는 몇 시간)로 허기 0 · 갈증 0 · 체력 20. 그 뒤로는 틀 없음: 쓰러짐 → 구조 창 → 죽음 길 → 깸은 서버가 정함.
//   깬 뒤 봇이 아는 것 = 깨어난 알림 글 하나. "마실 물은 <방위>쪽으로 n걸음쯤" 을 읽어 그 쪽으로 곧게 n걸음(막히면 ±45° · ±90° 옆으로) 걷고,
//   걷는 동안 1초마다 마시기(`gather` water:'drink')를 눌러 본다(물가가 아니면 서버가 "물 바로 옆에 서야 합니다."). n걸음을 다 가도 못 마시면 같은 쪽으로 10걸음 더.
//   첫 물 뒤로는 그 자리(물가)에 머물며 갈증 < 90 이면 마심. 먹을 것은 모름. 깬 뒤 48분(= 이틀) 지켜봄 · 다시 쓰러지면 다시 그 줄을 읽고 걸음.
//   덧(재기만): 네 마을 + 농촌5 — 게시판(`village_board`) 의뢰 줄 · 쉼터 60걸음 둘레 칸마다 `look` 로 주울 것(서버 답 줄) · 열매 덤불.
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39990)), DB_PATH: process.argv[2] });
const OUT = process.argv[3];
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const C = require(ROOT + '/server/zone-config');
const SV = Zone.__t2002Bind().SimVillages;
const Body = require(ROOT + '/server/body'); const Carry = require(ROOT + '/server/carry'); const Events = require(ROOT + '/server/events');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const T0 = Date.now(); const tm = () => r3((Date.now() - T0) / 60000);
const blkP = (x, y) => H.isTerrainBlockedLocal(x, y);
const lp = (p) => r3(C.localPhase(H.ZONE.worldOffsetX + p.x, Date.now()));
const mm = (p) => Carry.combinedMove(Body.effects(p).moveMult, Carry.effects(p).moveMult);
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
async function join2(name, vid) {
  const bot = { name, notes: [], downs: [], look: null, board: null };
  const ws = mkWs((m) => { if (m.type === 'look') bot.look = m; if (m.type === 'village_board') bot.board = m.board;
    if (m.type === 'notice') bot.notes.push([tm(), m.text]);
    if (m.type === 'player_downed' && bot.p && m.pid === bot.p.pid) bot.downs.push({ t: tm(), source: m.source }); });
  bot.ws = ws; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg)));
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0&start_vid=${vid}`, headers: { host: 'localhost', 'user-agent': 't2161' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; return bot; } }
  return null;
}
const DIRV = { 동: [1, 0], 남동: [1, 1], 남: [0, 1], 남서: [-1, 1], 서: [-1, 0], 북서: [-1, -1], 북: [0, -1], 북동: [1, -1] };
const rot = ([x, y], k) => { const a = Math.atan2(y, x) + k * Math.PI / 4; return [Math.round(Math.cos(a)), Math.round(Math.sin(a))]; };
(async () => {
  const out = { D: process.env.T2155_D || '320', epoch: C.WORLD.worldEpoch, T1341: !!Events.T1341_OWN_HOUSE };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  const eday = SV.econDayT(Date.now());
  out.clock = { econT: eday, season: H.Events.seasonOf(Math.floor(eday)) };
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const INV = new Map(); const WD = {};
  const _wd = SV.playerVillageWithdraw;
  SV.playerVillageWithdraw = function (vil, inv, item, qty) { const r = _wd.apply(this, arguments); const k = INV.get(inv); if (k && r && r.ok) (WD[k] = WD[k] || []).push({ t: tm(), item: r.item, qty: r.qty }); return r; };
  const vl = VL(); const byName = Object.fromEntries(vl.map((v) => [v.name, v]));
  const NAMES = ['농촌22', '어촌1', '광산4', '임업2']; const FOODV = NAMES.concat(['농촌5']);
  // ── 덧: 먹을 것을 얻을 길(쉼터 자리에서 재기만) ──
  out.food = {};
  const probe = await join2('t2161probe', byName[FOODV[0]].dbId);
  for (const n of FOODV) { const v = byName[n]; if (!v) continue; const sh = SV.shelterOf(v.dbId); if (!sh) { out.food[n] = { err: 'no shelter' }; continue; }
    const p = probe.p; p.x = sh.x; p.y = sh.y;
    for (let i = 0; i < 40 && !B.activeKeys().has(CM.keyOf(Math.floor(sh.x / S / cs), Math.floor(sh.y / S / cs))); i++) await sleep(50);
    p.x = v.ccx * S + S / 2; p.y = v.ccy * S + S / 2;   // 게시판은 마을 한가운데 곁에서만(서버 근접 술어)
    for (let i = 0; i < 40 && !B.activeKeys().has(CM.keyOf(Math.floor(p.x / S / cs), Math.floor(p.y / S / cs))); i++) await sleep(50);
    probe.board = null; probe.say({ type: 'village_board', vid: v.dbId }); await sleep(100);
    const centerM = Math.round(Math.hypot(p.x - sh.x, p.y - sh.y) / S); p.x = sh.x; p.y = sh.y;
    const bd = probe.board; const rows = bd && bd.rows ? bd.rows.map((r) => ({ item: r.item, remain: r.remain, rewItem: r.rewItem, rewQty: r.rewQty, line: r.line, give: r.give })) : null;
    const items = {}; const cx = Math.floor(sh.x / S), cy = Math.floor(sh.y / S); let cells = 0;
    for (let dy = -60; dy <= 60; dy++) for (let dx = -60; dx <= 60; dx++) { if (dx * dx + dy * dy > 3600) continue; cells++;
      probe.look = null; probe.say({ type: 'look', x: (cx + dx) * S + S / 2, y: (cy + dy) * S + S / 2 }); const L = probe.look && probe.look.line;
      const m = L && /— (.+?) — E 로 ([^·]+?)(?: ·|$)/.exec(L); if (m) { const k = m[2].trim(); items[k] = (items[k] || 0) + 1; } }
    const bushes = []; try { for (const r of (H.resources && H.resources.values ? H.resources.values() : [])) { if (!r || !/berry|bush|fruit/.test(String(r.type))) continue; const d = Math.hypot(r.x - sh.x, r.y - sh.y) / S; if (d <= 60) bushes.push({ type: r.type, d: Math.round(d), amt: r.amount != null ? r.amount : (r.fruit != null ? r.fruit : null) }); } } catch (e) {}
    out.food[n] = { centerM, board: rows, boardErr: bd ? null : 'no reply', notes: probe.notes.slice(-2), items, cells, bushes: bushes.slice(0, 30), nBush: bushes.length };
  }
  try { probe.ws.emit('close'); } catch (e) {}
  // ── 손님 넷 ──
  const bots = {}; out.vil = {};
  for (const n of NAMES) { const v = byName[n]; if (!v) continue; const b = await join2('t2161' + v.dbId, v.dbId); if (!b) { out.vil[n] = { err: 'join' }; continue; }
    const sh = SV.shelterOf(v.dbId); let at = null;
    for (let d = 640; d < 2000 && !at; d += 64) for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const x = sh.x + ux * d, y = sh.y + uy * d; if (blkP(x, y) || (SV.shelterAt(x, y) || 0) > 0) continue; const w = H.nearestVillageWake(x, y); if (w && w.vid === v.dbId) { at = { x, y }; break; } }
    if (!at) { out.vil[n] = { err: 'no wild spot' }; continue; }
    b.p.x = at.x; b.p.y = at.y; b.p.vx = 0; b.p.vy = 0; b.p.floor = 0; INV.set(b.p.inventory, n); b.v = v; bots[n] = b;
    out.vil[n] = { fall: { x: Math.round(at.x), y: Math.round(at.y), fromShelterM: Math.round(Math.hypot(at.x - sh.x, at.y - sh.y) / S) }, shelter: { x: Math.round(sh.x), y: Math.round(sh.y) } };
  }
  const names = Object.keys(bots);
  for (let i = 0; i < 400 && !names.every((n) => B.activeKeys().has(CM.keyOf(Math.floor(bots[n].p.x / S / cs), Math.floor(bots[n].p.y / S / cs)))); i++) await sleep(25);
  let alive = true; (async () => { while (alive) { for (const n of names) bots[n].say({ type: 'ping', t: Date.now() }); await sleep(5000); } })();
  for (const n of names) { const p = bots[n].p; p.hunger = 0; p.thirst = 0; p.hp = 20; }
  out.t0 = { t: tm(), lp: lp(bots[names[0]].p) };
  const st = {}; for (const n of names) st[n] = { mode: 'fall', downs: [], wakes: [], drinks: [], tries: 0, firstWake: null };
  const tl = []; let lastRow = 0, lastT = Date.now();
  const allDone = () => names.every((n) => st[n].firstWake != null && tm() - st[n].firstWake >= parseFloat(process.env.T2161_WATCH_MIN || '48'));
  while (!allDone() && tm() < 80) {
    const now = Date.now(), dt = (now - lastT) / 1000; lastT = now;
    for (const n of names) { const b = bots[n], p = b.p, s = st[n];
      const last = s.downs[s.downs.length - 1];
      if (p.isDown) { if (!last || last.wakeT != null) s.downs.push({ t: tm(), lp: lp(p), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), shelter: r3(SV.shelterAt(p.x, p.y) || 0), src: (b.downs[b.downs.length - 1] || {}).source || null, mode: s.mode, nNotes: b.notes.length, wd0: (WD[n] || []).length }); continue; }
      if (last && last.wakeT == null) {   // 막 깼다 — 그 알림 글만 읽는다
        last.wakeT = tm(); const wakeNote = b.notes.slice(last.nNotes).map((x) => x[1]).filter((t) => /깨어났습니다/.test(t)).pop() || null;
        const m = wakeNote && /마실 물은 (\S+?)쪽으로 (\d+)걸음쯤/.exec(wakeNote);
        last.wake = { lp: lp(p), x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), meals: (WD[n] || []).slice(last.wd0).length, note: wakeNote, line: m ? { dir: m[1], n: +m[2] } : null };
        if (s.firstWake == null) s.firstWake = last.wakeT;
        s.goal = m && DIRV[m[1]] ? { v: DIRV[m[1]], n: +m[2], x0: p.x, y0: p.y, walked: 0, wakeT: last.wakeT } : null; s.mode = s.goal ? 'walk' : 'lost'; s.lastTry = 0; s.h0 = null;
      }
      if (s.firstWake != null && s.h0 == null && p.hunger <= 0) s.h0 = tm();
      if (s.mode === 'walk') { const g = s.goal; let budget = 64 * mm(p) * dt;
        while (budget > 0 && g.walked < (g.n + 10) * S) { let step = Math.min(budget, 8); let moved = false;
          for (const k of [0, 1, -1, 2, -2]) { const [ux, uy] = rot(g.v, k); const L = Math.hypot(ux, uy); const nx = p.x + ux / L * step, ny = p.y + uy / L * step; if (!blkP(nx, ny)) { p.x = nx; p.y = ny; moved = true; break; } }
          budget -= step; if (moved) g.walked += step; else break; }
        p.vx = 0; p.vy = 0;
        if (now - s.lastTry > 1000) { s.lastTry = now; const th = p.thirst; b.say({ type: 'gather', water: 'drink' }); s.tries++;
          if (p.thirst > th) { s.drinks.push([tm(), Math.round(th), Math.round(p.thirst)]); s.mode = 'water'; s.arrive = s.arrive || []; s.arrive.push({ t: tm(), sec: Math.round((tm() - g.wakeT) * 60), walkedSteps: Math.round(g.walked / S), lineN: g.n, dir: Object.keys(DIRV).find((k) => DIRV[k] === g.v) }); } }
        if (s.mode === 'walk' && g.walked >= (g.n + 10) * S) s.mode = 'missed'; }
      else if (s.mode === 'water' && p.thirst < 90 && now - s.lastTry > 1000) { s.lastTry = now; const th = p.thirst; b.say({ type: 'gather', water: 'drink' }); if (p.thirst > th) s.drinks.push([tm(), Math.round(th), Math.round(p.thirst)]); }
    }
    if (now - lastRow >= 30000) { lastRow = now; const row = { t: tm() }; for (const n of names) { const p = bots[n].p; row[n] = [lp(p), Math.round(p.hp), Math.round(p.hunger), Math.round(p.thirst), r3(p.body && p.body.cold), p.isDown ? 1 : 0, st[n].mode]; } tl.push(row); }
    await sleep(250);
  }
  alive = false;
  for (const n of names) { st[n].drinksN = st[n].drinks.length; st[n].drinks = st[n].drinks.slice(0, 8); }
  out.cols = '[현지 몫, 체력, 허기, 갈증, 추위, 쓰러짐, 걸음]';
  out.st = st; out.tl = tl; out.wd = WD;
  out.notes = Object.fromEntries(names.map((n) => [n, bots[n].notes.filter((x) => !/물을 마셨습니다|물 바로 옆에/.test(x[1])).slice(0, 40)]));
  out.noWater = Object.fromEntries(names.map((n) => [n, bots[n].notes.filter((x) => /물 바로 옆에/.test(x[1])).length]));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
