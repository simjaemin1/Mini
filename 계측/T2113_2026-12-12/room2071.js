// T2113 ①(PM 덧) — T2071_FIRE_ON_FLOOR 켬 기본 · 땔감 끔(T1565_FIRE_FUEL=0) 세계에서 방 안 모닥불이 놓이고 데워지나(실제 시계 · 틀 0 · house.js 를 옮김). 대조 o = 한데 불 없음.
// (옛 머리) T2071 ② — 실제 길 봇(틀 0): 움집 안 · 5 × 5 판자 방 안에 모닥불(통나무 3 · 벤 것)을 놓고 겨울 날 320 부터 실제 60분(게임 60시간) — 10분마다 남은 시간 · s · ρ
//   켬: T1565_FIRE_FUEL=1 T2071_FIRE_ON_FLOOR=1. 가짜 ws 로 접속 · 모든 짓기 · 베기 · 놓기는 ws 메시지(운영 문 그대로). 자재(판자 · 기둥 · 서까래 · 풀 · 이엉 · 망치 · 곡괭이 · 도끼)는 쥐여 줌.
//   node --experimental-sqlite house.js <빈 db> [분]
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const MIN = +(process.argv[3] || 60);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39890)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '0',
  ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), K = Zone.__t1861Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const FF = require(ROOT + '/server/fire-fuel');
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000, r6 = (v) => Math.round(v * 1e6) / 1e6;
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const T0 = Date.now(), DAYMS = 24 * 60000, GT0 = 320.0;
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
const RES = new Map();
function scanRes(m, depth) { if (!m || depth > 4) return; if (Array.isArray(m)) { for (const x of m) scanRes(x, depth + 1); return; } if (typeof m !== 'object') return;
  if (m.type === 'tree' && m.id != null && Number.isFinite(m.x)) RES.set(m.id, m); for (const k of Object.keys(m)) if (m[k] && typeof m[k] === 'object') scanRes(m[k], depth + 1); }
async function join(name) {
  const bot = { notes: [] };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push(m.text); scanRes(m, 0); });
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2071' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); return bot; } }
  return null;
}
const at = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const cx2 = (c) => c * S + S / 2;
(async () => {
  const out = { min: MIN, on: [F.T1565_FIRE_FUEL, F.T2071_FIRE_ON_FLOOR] };
  const Hb = await join('t2071h'), Rb = await join('t2071r'), Ob = await join('t2113o'); if (!Hb || !Rb || !Ob) return done({ err: '봇' });
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P = null; for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 6 && !P; kx++) { const x = kx * cs + 6, y = ky * cs + 6; if (open(x, y, 40, 10)) P = [x, y]; }
  const [x0, y0] = P;
  const hx0 = x0 + 32, hy0 = y0 + 4;   // 움집 자리(판자 방에서 32칸 = 1,024 px 떨어짐 — 곁 사람 몫 n 이 안 섞이게)
  at(Rb.p, cx2(x0 + 2), cx2(y0 + 7)); at(Hb.p, cx2(hx0), cx2(hy0)); at(Ob.p, cx2(x0 + 16), cx2(y0 + 4));
  for (let i = 0; i < 400 && !B.activeKeys().has(CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs))); i++) await sleep(25);
  await sleep(1500);
  const give = (bot) => { const p = bot.p; p.toolItems = (p.toolItems || []).concat([{ id: 'ax_' + p.playerId, type: 'crude_axe', d: 99999, durability: 99999, maxDurability: 99999 }, { id: 'hm_' + p.playerId, type: 'hammer', d: 99999, durability: 99999, maxDurability: 99999 }, { id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'ax_' + p.playerId; };
  give(Hb); give(Rb);
  // 베기 — 통나무 3(실제 gather)
  async function chop(bot, need) {
    const p = bot.p, home = { x: p.x, y: p.y }; let hits = 0, tries = 0;
    while ((p.inventory.wood | 0) < need && tries++ < 40) {
      const act = B.activeKeys(); let best = null, bd = Infinity;
      for (const r of RES.values()) { if (r._chunkKey && !act.has(r._chunkKey)) continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } }
      if (!best) { await sleep(500); continue; }
      RES.delete(best.id); at(p, best.x + 20, best.y); await sleep(600);
      for (let k = 0; k < 12 && (p.inventory.wood | 0) < need; k++) { const n0 = bot.notes.length; bot.say({ type: 'gather', resId: best.id }); hits++; await sleep(150); if (bot.notes.length > n0 && /없습니다|너무 멉니다/.test(bot.notes[bot.notes.length - 1])) break; }
    }
    at(p, home.x, home.y); return { hits, wood: p.inventory.wood | 0 };
  }
  out.chopR = await chop(Rb, 3); out.chopH = await chop(Hb, 3);
  for (const bot of [Rb, Hb]) { const p = bot.p; const w = p.inventory.wood | 0; if (w > 3) p.inventory.wood = 3; }   // 불에 든 통나무를 3 으로 맞춘다(넘친 것은 버림)
  // 5 × 5 판자 방 — 실제 build 메시지(판자 · 망치)
  { const p = Rb.p; p.inventory.plank = 100; p.equipped = 'hm_' + p.playerId;
    const say = async (t, x, y, side) => { at(p, cx2(x), cx2(y + 1)); Rb.say({ type: 'build', buildType: t, floor: 0, side: side || undefined, atX: cx2(x), atY: cx2(y) }); await sleep(60); };
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) await say('floor', x0 + dx, y0 + dy);
    for (let dx = 0; dx < 5; dx++) { await say('wall', x0 + dx, y0, 'N'); if (dx !== 2) await say('wall', x0 + dx, y0 + 5, 'N'); }
    for (let dy = 0; dy < 5; dy++) { await say('wall', x0 - 1, y0 + dy, 'E'); await say('wall', x0 + 4, y0 + dy, 'E'); }
    await say('door', x0 + 2, y0 + 5, 'N');
    await sleep(1500);
    const mine = Array.from(B.buildings.values()).filter((b) => b.ownerId === p.playerId); const cnt = {}; for (const b of mine) cnt[b.type] = (cnt[b.type] || 0) + 1;
    out.room = { built: cnt, plankLeft: p.inventory.plank, roomCells: (B.Rooms.roomAt(x0 + 2, y0 + 2, 0) || { cells: new Set() }).cells.size, notes: Rb.notes.slice(-3) };
    at(p, cx2(x0 + 2), cx2(y0 + 3)); await sleep(300);
    Rb.say({ type: 'build', buildType: 'campfire', floor: 0, atX: cx2(x0 + 2), atY: cx2(y0 + 2) }); await sleep(1200);
    out.room.fireNote = Rb.notes.slice(-1)[0];
  }
  // 움집 — 실제 hut_start · hut_advance → 안 바닥 칸에 모닥불
  { const p = Hb.p; p.equipped = 'pk_' + p.playerId; Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    Hb.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let i = 0; i < 6 && site() && site().type === 'hut_site'; i++) { Hb.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    const h = site(); out.hut = { type: h && h.type, notes: Hb.notes.slice(-2) };
    const fl = Array.from(B.buildings.values()).filter((b) => b.type === 'floor' && b.ownerId === p.playerId);
    fl.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    const c = fl.find((b) => Math.abs(b.x - h.x) >= S || Math.abs(b.y - h.y) >= S); out.hut.floors = fl.length;   // 움집 행(가운데 칸)과 같은 칸은 피한다 — 그 칸은 '움집' 건물 자리
    at(p, c.x, c.y + S); await sleep(300);
    Hb.say({ type: 'build', buildType: 'campfire', floor: 0, atX: c.x, atY: c.y }); await sleep(1200);
    out.hut.fireNote = Hb.notes.slice(-1)[0];
  }
  const fireOf = (bot) => Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === bot.p.playerId).pop();
  const fr = fireOf(Rb), fh = fireOf(Hb);
  out.placed = { room: !!fr, hut: !!fh, woodR: Rb.p.inventory.wood | 0, woodH: Hb.p.inventory.wood | 0 };
  if (!fr || !fh) return done(Object.assign(out, { err: '불 못 놓음' }));
  const Sx = (b) => ({ alive: B.buildings.has(b.id), managedFuel: !!(F.T1565_FIRE_FUEL && F._ffManaged(b)) });
  out.afterPlace = { roomRoom: (B.Rooms.roomAt(Math.floor(fr.x / S), Math.floor(fr.y / S), 0) || { cells: new Set() }).cells.size, roomFloor: !!B.findFloorTile(Math.floor(fr.x / S), Math.floor(fr.y / S), 0),
    hutIndoor: B.isIndoorAt(fh), hutRoom: !!B.Rooms.roomAt(Math.floor(fh.x / S), Math.floor(fh.y / S), 0) };
  at(Rb.p, fr.x + 40, fr.y); at(Hb.p, fh.x + 40, fh.y);
  out.indoorBots = [B.isIndoorAt(Rb.p), B.isIndoorAt(Hb.p)];
  const tl = []; const t0 = Date.now(), end = t0 + MIN * 60000; let last = -1e9;
  while (Date.now() < end) {
    for (const bot of [Rb, Hb, Ob]) { bot.say({ type: 'ping', t: Date.now() }); bot.p.hunger = Math.max(bot.p.hunger, 80); bot.p.thirst = Math.max(bot.p.thirst, 80); }
    if (Date.now() - last >= (60000)) { last = Date.now(); tl.push({ min: r3((Date.now() - t0) / 60000), room: Sx(fr), hut: Sx(fh), coldR: r3(Rb.p.body.cold), coldH: r3(Hb.p.body.cold), coldO: r3(Ob.p.body.cold), near: [F.isNearCampfire(Rb.p), F.isNearCampfire(Hb.p), F.isNearCampfire(Ob.p)], cook: [!!F.facilityFor(Rb.p, 'cook'), !!F.facilityFor(Hb.p, 'cook')] }); }
    await sleep(3000);
  }
  tl.push({ min: r3((Date.now() - t0) / 60000), room: Sx(fr), hut: Sx(fh), coldR: r3(Rb.p.body.cold), coldH: r3(Hb.p.body.cold), coldO: r3(Ob.p.body.cold), near: [F.isNearCampfire(Rb.p), F.isNearCampfire(Hb.p), F.isNearCampfire(Ob.p)], cook: [!!F.facilityFor(Rb.p, 'cook'), !!F.facilityFor(Hb.p, 'cook')] });
  out.tl = tl; out.alive = [Array.from(B.players.values()).includes(Rb.p), Array.from(B.players.values()).includes(Hb.p)];
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
