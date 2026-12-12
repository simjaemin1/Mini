// T2113 ② — 새 손님 첫 밤(실제 길 봇 · 실제 시계 · 틀 0): 빈손 시작 그대로 → 맨손 줍기(자갈 · 잔가지 · 풀) → 조잡한 돌도끼 → 나무 베기(통나무 3)
//   → 해 지기 앞 한데 모닥불 → 그 곁에 서서 밤을 남 → 해 뜬 뒤 1분 아침 체력. 걷기는 순간 이동(걸은 거리 ÷ 64 px/s 로 따로 적음).
//   node --experimental-sqlite -r scripts/lib-epoch-pin.js firstnight.js <빈 db> <on|off>
//   env: VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 E2E_WORLD_EPOCH=<런처가 셈>
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const ARM = process.argv[3] || 'on';
const fuel = ARM === 'on' ? '1' : '0';
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39960 + (ARM === 'on' ? 0 : 5) + (+process.env.T2113_POFF || 0))), DB_PATH: process.argv[2],
  T1565_FIRE_FUEL: fuel, T2071_FIRE_ON_FLOOR: fuel });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager;
const C = require(ROOT + '/server/zone-config');
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
const RES = new Map();
function scanRes(m, depth) { if (!m || depth > 4) return; if (Array.isArray(m)) { for (const x of m) scanRes(x, depth + 1); return; } if (typeof m !== 'object') return;
  if ((m.type === 'tree' || m.type === 'berry_bush') && m.id != null && Number.isFinite(m.x)) RES.set(m.id, m); for (const k of Object.keys(m)) if (m[k] && typeof m[k] === 'object') scanRes(m[k], depth + 1); }
const T0 = Date.now(); const tm = () => r3((Date.now() - T0) / 60000);
(async () => {
  const out = { arm: ARM, on: [F.T1565_FIRE_FUEL, F.T2071_FIRE_ON_FLOOR], epoch: C.WORLD.worldEpoch, dayMs: H._SEASON_DAY_MS };
  const bot = { notes: [] };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push({ t: tm(), text: m.text }); scanRes(m, 0); });
  B.wss.emit('connection', ws, { url: '/?username=&name=t2113g&color=%23a0a0a0', headers: { host: 'localhost', 'user-agent': 't2113' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400 && !bot.p; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) bot.p = q; }
  if (!bot.p) return done({ err: 'join' });
  const p = bot.p, say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg)));
  // 대조 손님 k — 같은 자리에 들어와 불 없이 서서 밤을 남(빈손 그대로)
  const kb = { notes: [] }; const kws = mkWs((m) => { if (m.type === 'notice') kb.notes.push({ t: tm(), text: m.text }); });
  B.wss.emit('connection', kws, { url: '/?username=&name=t2113k&color=%23a0a0a0', headers: { host: 'localhost', 'user-agent': 't2113' }, socket: kws._socket, method: 'GET' });
  for (let i = 0; i < 400 && !kb.p; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === kws) kb.p = q; }
  const kp = kb.p; const kping = () => { if (kp) kws.emit('message', Buffer.from(JSON.stringify({ type: 'ping', t: Date.now() }))); };
  const xAbs = () => B.ZONE ? B.ZONE.worldOffsetX + p.x : H.ZONE.worldOffsetX + p.x;
  const lp = () => r3(C.localPhase(xAbs(), Date.now()));
  out.kit = { inv: Object.fromEntries(Object.entries(p.inventory).filter(([, v]) => v)), tools: (p.toolItems || []).map((t) => t.type), equip: p.equipped || null, equipment: (p.equipment || []).map((e) => e.type || e), hp: p.hp, maxHp: p.maxHp };
  out.spawn = { x: Math.round(p.x), y: Math.round(p.y), lp: lp(), wp: r3(C.worldPhase(Date.now())), day: H.zoneGameDay(), season: H.Events.seasonOf(H.zoneGameDay()), cold: H.seasonColdNow() };
  const ping = () => { say({ type: 'ping', t: Date.now() }); kping(); };
  let walked = 0; const at = (x, y) => { walked += Math.hypot(x - p.x, y - p.y); p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
  // ── 맨손 줍기: 자갈 2 · 잔가지 1 · 풀 2(조잡한 돌도끼 재료 = RECIPES 정본) ──
  const rc = H.RECIPES.crude_axe.cost; out.axeCost = rc;
  const ctx = H._forageCtx(p); const home = { x: p.x, y: p.y };
  const g0 = Date.now(); let presses = 0;
  // 잔가지는 맨손 덤불 E 에서 먼저(덤불 = 열매 2 · 풀 1 · 잔가지 1 — lootOfResource 정본) · 없으면 숲 바닥 줍기
  { const bushes = Array.from(RES.values()).filter((r) => r.type === 'berry_bush').sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    for (const bu of bushes.slice(0, 4)) { if ((p.inventory.twig | 0) >= rc.twig) break; at(bu.x + 20, bu.y); await sleep(300); (out.fwhere = out.fwhere || []).push('bush@' + Math.round(Math.hypot(bu.x - home.x, bu.y - home.y) / S) + '칸');
      for (let k = 0; k < 4 && (p.inventory.twig | 0) < rc.twig; k++) { say({ type: 'gather', resId: bu.id }); presses++; await sleep(1000); } ping(); } }
  for (const kind of Object.keys(rc)) {
    let tries = 0;
    while ((p.inventory[kind] | 0) < rc[kind] && tries++ < 12) {
      let best = null, bd = Infinity; const cx = Math.floor(p.x / S), cy = Math.floor(p.y / S);
      for (let r = 0; r <= 160 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const px = (cx + dx) * S + S / 2, py = (cy + dy) * S + S / 2;
        if (H.isTerrainBlockedLocal(px, py)) continue; const s = H.Forage.sourceAt(px, py, ctx); if (s && s.kind === kind) { const d = Math.hypot(px - p.x, py - p.y); if (d < bd) { bd = d; best = { x: px, y: py }; } } }
      if (!best) break;
      at(best.x, best.y); await sleep(300); (out.fwhere = out.fwhere || []).push(kind + '@' + Math.round(Math.hypot(best.x - home.x, best.y - home.y) / S) + '칸');
      for (let k = 0; k < 6 && (p.inventory[kind] | 0) < rc[kind]; k++) { const n0 = p.inventory[kind] | 0; p._forageAt = 0; H.tryForage(p); presses++; await sleep(950); if ((p.inventory[kind] | 0) === n0) break; }
      ping();
    }
  }
  out.forage = { sec: r3((Date.now() - g0) / 1000), presses, got: Object.fromEntries(Object.keys(rc).map((k) => [k, p.inventory[k] | 0])), lastNotes: bot.notes.slice(-3).map((n) => n.text) };
  say({ type: 'craft', recipe: 'crude_axe' }); await sleep(500);
  const ax = (p.toolItems || []).find((t) => t.type === 'crude_axe'); out.axe = !!ax;
  if (ax) { say({ type: 'equip', toolItemId: ax.id }); await sleep(300); }
  out.axeNote = bot.notes.slice(-2).map((n) => n.text); out.equipped = p.equipped;
  // ── 나무 베기: 통나무 3 ──
  const c0 = Date.now(); let hits = 0, trees = 0;
  while ((p.inventory.wood | 0) < 3 && trees < 12) {
    const act = B.activeKeys(); let best = null, bd = Infinity;
    for (const r of RES.values()) { if (r._chunkKey && !act.has(r._chunkKey)) continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } }
    if (!best) { await sleep(500); ping(); if (Date.now() - c0 > 120000) break; continue; }
    if (best.type !== 'tree') { RES.delete(best.id); continue; }
    RES.delete(best.id); trees++; at(best.x + 20, best.y); await sleep(400);
    for (let k = 0; k < 30 && (p.inventory.wood | 0) < 3; k++) { const w0 = p.inventory.wood | 0, n0 = bot.notes.length; say({ type: 'gather', resId: best.id }); hits++; await sleep(1000); ping();
      if ((p.inventory.wood | 0) === w0 && bot.notes.slice(n0).some((n) => /없|사라|다 베/.test(n.text))) break; }
  }
  out.chop = { sec: r3((Date.now() - c0) / 1000), hits, trees, wood: p.inventory.wood | 0, axeD: ax ? ax.d : null, notes: bot.notes.slice(-4).map((n) => n.text) };
  out.walkSec = r3(walked / 64);
  // ── 해 지기 기다림(현지 몫 0.66) → 한데 모닥불 ──
  at(home.x, home.y);
  while (lp() < 0.66 && lp() > 0.2) { ping(); await sleep(3000); }
  out.fireAt = { t: tm(), tms: Date.now(), lp: lp(), wood: p.inventory.wood | 0 };
  let fire = null;
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [2, 0], [0, 2], [3, 3], [-3, 2]]) {
    const n0 = bot.notes.length; say({ type: 'build', buildType: 'campfire', floor: 0, atX: p.x + dx * S, atY: p.y + dy * S }); await sleep(1000);
    fire = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop() || null;
    out.buildNote = bot.notes.slice(n0).map((n) => n.text).join(' | ');
    if (fire) break;
  }
  out.fire = fire ? { id: fire.id, woodLeft: p.inventory.wood | 0 } : null;
  if (fire) at(fire.x + 40, fire.y);
  const view = () => { if (!fire || !B.buildings.has(fire.id)) return { gone: true }; try { const v = F._ffView(fire, Date.now()); return { hrs: r3(v.hrs), lit: v.lit }; } catch (e) { return { err: String(e).slice(0, 80) }; } };
  const tl = []; let outAt = null, lastRow = 0, sawNight = false; const end = Date.now() + 24 * 60000;
  while (Date.now() < end) {
    ping();
    const L = lp(); if (L >= 0.7) sawNight = true;
    const v = view();
    if (outAt === null && fire && (v.gone || v.lit === false)) outAt = { t: tm(), lp: L, minBurned: r3((Date.now() - out.fireAt.tms) / 60000) };
    if (Date.now() - lastRow >= 30000) { lastRow = Date.now(); tl.push({ t: tm(), lp: L, hp: r3(p.hp), cold: r3(p.body && p.body.cold), temp: p.body && r3(p.body.temp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), near: !!F.isNearCampfire(p), fire: v, k: kp ? { hp: r3(kp.hp), cold: r3(kp.body && kp.body.cold), near: !!F.isNearCampfire(kp) } : null }); }
    if (sawNight && L > 0.04 && L < 0.5) break;   // 해 뜬 뒤 1분
    await sleep(3000);
  }
  out.morning = { t: tm(), lp: lp(), hp: r3(p.hp), maxHp: p.maxHp, cold: r3(p.body && p.body.cold), alive: Array.from(B.players.values()).includes(p), k: kp ? { hp: r3(kp.hp), cold: r3(kp.body && kp.body.cold), x: Math.round(kp.x), y: Math.round(kp.y) } : null };
  out.outAt = outAt; out.tl = tl;
  out.notes = bot.notes.filter((n) => /불|🔥|추|얼|체력|꺼/.test(n.text)).slice(0, 30);
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
