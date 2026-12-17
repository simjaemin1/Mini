// T2083 ⑤ — 실제 길 봇(틀 0 · T2071 house.js 를 움집만으로): 움집 셋(지은 지 0 · 30 · 180날 — 완공 뒤 앵커 `dkT` 만 당김 · 낡음 `T1438_DECAY` 끔) 가운데 칸(화덕 자리)에
//   모닥불(통나무 3 · 벤 것)을 놓고 겨울 날 320 부터 실제 60분(게임 60시간) — 10분마다 남은 시간 · s · ρ
//   켬: T1565_FIRE_FUEL=1 T2071_FIRE_ON_FLOOR=1. 가짜 ws 로 접속 · 모든 짓기 · 베기 · 놓기는 ws 메시지(운영 문 그대로). 자재(판자 · 기둥 · 서까래 · 풀 · 이엉 · 망치 · 곡괭이 · 도끼)는 쥐여 줌.
//   node --experimental-sqlite house.js <빈 db> [분]
'use strict';
const path = require('path');
const ROOT = process.env.T2083_ROOT || path.join(__dirname, '..', '..');
const MIN = +(process.argv[3] || 60);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39930)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1',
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
F._ffSetT((now) => GT0 + (now - T0) / DAYMS);
K.setClock({ day: 320, night: true });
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
  const AGES = [0, 30, 180];
  const out = { min: MIN, on: [F.T1565_FIRE_FUEL, F.T2071_FIRE_ON_FLOOR], decay: !!B.T1438_DECAY, ages: AGES };
  const bots = []; for (const a of AGES) { const b = await join('t2083h' + a); if (!b) return done({ err: '봇' }); bots.push(b); }
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P = null; for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 6 && !P; kx++) { const x = kx * cs + 6, y = ky * cs + 6; if (open(x, y, 72, 8)) P = [x, y]; }
  const [x0, y0] = P;
  bots.forEach((b, i) => at(b.p, cx2(x0 + 4 + 32 * i), cx2(y0 + 4)));   // 32칸 = 1,024 px 씩 떨어짐 — 곁 사람 몫 n 이 안 섞이게
  for (let i = 0; i < 400 && !B.activeKeys().has(CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs))); i++) await sleep(25);
  await sleep(1500);
  const give = (bot) => { const p = bot.p; p.toolItems = (p.toolItems || []).concat([{ id: 'ax_' + p.playerId, type: 'crude_axe', d: 99999, durability: 99999, maxDurability: 99999 }, { id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'ax_' + p.playerId; };
  bots.forEach(give);
  async function chop(bot, need) {
    const p = bot.p, home = { x: p.x, y: p.y }; let hits = 0, tries = 0;
    while ((p.inventory.wood | 0) < need && tries++ < 40) {
      const act = B.activeKeys(); let best = null, bd = Infinity;
      for (const r of RES.values()) { if (r._chunkKey && !act.has(r._chunkKey)) continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } }
      if (!best) { await sleep(500); continue; }
      RES.delete(best.id); at(p, best.x + 20, best.y); await sleep(600);
      for (let k = 0; k < 12 && (p.inventory.wood | 0) < need; k++) { bot.say({ type: 'gather', resId: best.id }); hits++; await sleep(150); }
    }
    at(p, home.x, home.y); return { hits, wood: p.inventory.wood | 0 };
  }
  out.chop = []; for (const b of bots) out.chop.push(await chop(b, 3));
  for (const b of bots) if ((b.p.inventory.wood | 0) > 3) b.p.inventory.wood = 3;
  const huts = [], fires = []; out.hut = [];
  for (let i = 0; i < bots.length; i++) {
    const bot = bots[i], p = bot.p; p.equipped = 'pk_' + p.playerId; Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    bot.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let k = 0; k < 6 && site() && site().type === 'hut_site'; k++) { bot.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    const h = site(); huts.push(h);
    const fx = Math.floor(h.x / S), fy = Math.floor(h.y / S);   // 가운데 칸 = '움집' 행 칸(6×4 의 화덕 자리 · hut-hearth 실내 화덕 칸)
    at(p, cx2(fx), cx2(fy) + S); await sleep(300);
    bot.say({ type: 'build', buildType: 'campfire', floor: 0, atX: cx2(fx), atY: cx2(fy) }); await sleep(1200);
    const f = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop(); fires.push(f);
    out.hut.push({ type: h && h.type, fireNote: bot.notes.slice(-1)[0], fire: !!f, cell: [fx, fy], foot: h.data && [h.data.x0, h.data.y0, h.data.x1, h.data.y1], hearth: f ? [Math.floor(f.x / S), Math.floor(f.y / S)] : null, indoor: f ? B.isIndoorAt(f) : null });
  }
  if (fires.some((f) => !f)) return done(Object.assign(out, { err: '불 못 놓음' }));
  huts.forEach((h, i) => { h.data.dkT = H._t1438Now() - AGES[i]; });   // 지은 지 N 날(앵커 낡음 시작 날만 당김 — 낡음 끔이라 셈 문은 안 돈다)
  out.rawRoof = fires.map((f) => r6(B._t1438Roof(f, true)));   // 낡음 셈이 읽었을 값(고치기 전 불 길) — 나이가 실제로 들어갔나
  const Sx = (b) => { const t = GT0 + (Date.now() - T0) / DAYMS, e = F._ffEnv(b, Math.floor(t)); const v = F._ffView(b, Date.now()); return { t: r3(t), hrs: v.hrs, s: v.s, rho: r6(e.rho), Dr: r6(e.Dr), n: r3(F._ffN(b)), P: r3(FF.pOf(b._ffS.lumps)), lit: v.lit, items: v.items }; };
  bots.forEach((b, i) => at(b.p, fires[i].x + 40, fires[i].y));
  out.indoorBots = bots.map((b) => B.isIndoorAt(b.p));
  const tl = []; const t0 = Date.now(), end = t0 + MIN * 60000; let last = -1e9;
  const row = () => ({ min: r3((Date.now() - t0) / 60000), f: fires.map(Sx), cold: bots.map((b) => r3(b.p.body.cold)), hp: bots.map((b) => r3(b.p.hp)) });
  while (Date.now() < end) {
    for (const b of bots) { b.say({ type: 'ping', t: Date.now() }); b.p.hunger = Math.max(b.p.hunger, 80); b.p.thirst = Math.max(b.p.thirst, 80); }
    if (Date.now() - last >= (process.env.T2083_LOGMS ? +process.env.T2083_LOGMS : 600000)) { last = Date.now(); tl.push(row()); }
    await sleep(3000);
  }
  tl.push(row());
  out.tl = tl; out.alive = bots.map((b) => Array.from(B.players.values()).includes(b.p));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
