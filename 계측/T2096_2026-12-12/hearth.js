// T2096 ① — 화덕 갈래 표(실제 길 봇 · 틀 0): T1565 + T2071 켬 · 마을 켬 · 겨울 날 320 밤. 봇 다섯:
//   o 한데(불 없음 · 대조) · h 내 움집 실내 화덕 자리(불 안 놓음) · y 내 움집 마당 화덕 자리 · v 마을 NPC 집 실내 화덕 자리(남의 집) · c 내가 놓은 한데 모닥불(통나무 3)
//   · x 내 움집 실내 화덕 칸에 모닥불을 겹쳐 놓음(통나무 3). 줄마다: 몸 추위 · isNearCampfire · 요리 시설(facilityFor) · 땔감 넣기 글 · 불 켜짐.
//   node --experimental-sqlite hearth.js <빈 db> [분]
'use strict';
const path = require('path');
const ROOT = process.env.T2096_ROOT || path.join(__dirname, '..', '..');
const MIN = +(process.argv[3] || 60);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39950)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1',
  ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), K = Zone.__t1861Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const FF = require(ROOT + '/server/fire-fuel'); const HH = require(ROOT + '/server/hut-hearth');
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
  const out = { min: MIN, on: [F.T1565_FIRE_FUEL, F.T2071_FIRE_ON_FLOOR], hf: !!H.T1066_VILLAGE_FIRE };
  const SV = Zone.__t2002Bind().SimVillages; const VL = () => { const V = SV.villages; return V instanceof Map ? Array.from(V.values()) : (Array.isArray(V) ? V : Object.values(V || {})); };
  let vl = VL(); for (let i = 0; i < 600 && !vl.some((v) => (v._houseCells || []).length); i++) { await sleep(500); vl = VL(); }
  out.vils = vl.length;
  const names = ['o', 'h', 'y', 'v', 'c', 'x']; const bots = {};
  for (const n of names) { const b = await join('t2096' + n); if (!b) return done({ err: '봇 ' + n }); bots[n] = b; }
  const vil = vl.find((v) => (v._houseCells || []).length > 0) || vl[0];
  out.vilKeys = vil ? Object.keys(vil).filter((k) => /c[xy]$|^x$|^y$|center|_houseCells/.test(k)) : null;
  const hc = vil && vil._houseCells && vil._houseCells[0];
  out.hc = hc ? Object.keys(hc) : null;
  const vcx = vil ? (vil.cx != null ? vil.cx : (hc ? hc.cx : 0)) : 0, vcy = vil ? (vil.cy != null ? vil.cy : (hc ? hc.cy : 0)) : 0;
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  // 마을 NPC 집 — 그 마을 가운데로 봇 v 를 보내 청크를 켜고, 캐리어 바닥 행(npc_simvil_ 주인 · hut 태그 남동 칸)을 찾는다
  at(bots.v.p, cx2(vcx), cx2(vcy)); await sleep(4000);
  const carriers = () => Array.from(B.buildings.values()).filter((b) => b.type === 'floor' && b.data && Array.isArray(b.data.hut) && Math.floor(b.x / S) === b.data.hut[2] && Math.floor(b.y / S) === b.data.hut[3]);
  let npcC = null; for (let i = 0; i < 40 && !npcC; i++) { npcC = carriers().find((b) => String(b.ownerId || '').startsWith('npc_simvil_')); if (!npcC) await sleep(500); }
  out.npc = npcC ? { owner: npcC.ownerId, hut: npcC.data.hut } : null;
  // 내 움집 셋(h · y · x) 과 한데 o · c — 마을 밖 빈 땅, 32칸씩
  let P = null; for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 6 && !P; kx++) { const x = kx * cs + 6, y = ky * cs + 6; if (open(x, y, 72, 40) && Math.hypot(x - vcx, y - vcy) > 200) P = [x, y]; }
  const [x0, y0] = P; const spot = { h: [x0 + 4, y0 + 4], y: [x0 + 36, y0 + 4], x: [x0 + 68, y0 + 4], o: [x0 + 4, y0 + 36], c: [x0 + 36, y0 + 36] };
  for (const n of Object.keys(spot)) at(bots[n].p, cx2(spot[n][0]), cx2(spot[n][1]));
  for (let i = 0; i < 400 && !B.activeKeys().has(CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs))); i++) await sleep(25);
  await sleep(1500);
  const give = (bot) => { const p = bot.p; p.toolItems = (p.toolItems || []).concat([{ id: 'ax_' + p.playerId, type: 'crude_axe', d: 99999, durability: 99999, maxDurability: 99999 }, { id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'ax_' + p.playerId; };
  for (const n of names) give(bots[n]);
  async function chop(bot, need) {
    const p = bot.p, home = { x: p.x, y: p.y }; let tries = 0;
    while ((p.inventory.wood | 0) < need && tries++ < 40) {
      const act = B.activeKeys(); let best = null, bd = Infinity;
      for (const r of RES.values()) { if (r._chunkKey && !act.has(r._chunkKey)) continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } }
      if (!best) { await sleep(500); continue; }
      RES.delete(best.id); at(p, best.x + 20, best.y); await sleep(600);
      for (let k = 0; k < 12 && (p.inventory.wood | 0) < need; k++) { bot.say({ type: 'gather', resId: best.id }); await sleep(150); }
    }
    at(p, home.x, home.y); if ((p.inventory.wood | 0) > need) p.inventory.wood = need; return p.inventory.wood | 0;
  }
  out.wood = { c: await chop(bots.c, 3), x: await chop(bots.x, 3), h: await chop(bots.h, 1), y: await chop(bots.y, 1), v: 0 };
  const huts = {};
  for (const n of ['h', 'y', 'x']) {
    const bot = bots[n], p = bot.p; p.equipped = 'pk_' + p.playerId; Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    bot.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let k = 0; k < 6 && site() && site().type === 'hut_site'; k++) { bot.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    huts[n] = site();
  }
  const hearthOf = (n, key) => { const h = huts[n]; if (!h || h.type !== 'hut') return null; const car = carriers().find((b) => b.ownerId === bots[n].p.playerId); return car ? HH.hearthsOf(car.data.hut, S, !!car.data.small).find((e) => e.key === key) : null; };
  const pos = { h: hearthOf('h', 'in'), y: hearthOf('y', 'yard'), x: hearthOf('x', 'in') };
  const npcIn = npcC ? HH.hearthsOf(npcC.data.hut, S, !!npcC.data.small).find((e) => e.key === 'in') : null;
  out.pos = { h: pos.h, y: pos.y, x: pos.x, v: npcIn };
  // 불 놓기 — c 한데 · x 실내 화덕 칸(겹침)
  { const p = bots.c.p; at(p, p.x, p.y + S); bots.c.say({ type: 'build', buildType: 'campfire', floor: 0, atX: cx2(spot.c[0]), atY: cx2(spot.c[1]) }); await sleep(1200); out.cNote = bots.c.notes.slice(-1)[0]; }
  if (pos.x) { const p = bots.x.p; at(p, pos.x.x, pos.x.y + S); bots.x.say({ type: 'build', buildType: 'campfire', floor: 0, atX: pos.x.x, atY: pos.x.y }); await sleep(1200); out.xNote = bots.x.notes.slice(-1)[0]; }
  const fireOf = (n) => Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === bots[n].p.playerId).pop() || null;
  const fc = fireOf('c'), fx = fireOf('x');
  // 선 자리: 화덕 · 불 곁 40 px
  const stand = { o: [cx2(spot.o[0]), cx2(spot.o[1])], c: fc ? [fc.x + 40, fc.y] : null, h: pos.h ? [pos.h.x + 40, pos.h.y] : null, y: pos.y ? [pos.y.x + 40, pos.y.y] : null, x: pos.x ? [pos.x.x + 40, pos.x.y] : null, v: npcIn ? [npcIn.x + 40, npcIn.y] : null };
  for (const n of names) if (stand[n]) at(bots[n].p, stand[n][0], stand[n][1]);
  await sleep(1500);
  // 땔감 넣기 — 화덕(시설 id) · 모닥불
  const feedTry = (n, id) => { const b = bots[n]; const k = b.notes.length; b.p.inventory.wood = (b.p.inventory.wood | 0) + 1; F.doFireFeed(b.p, id, 'wood'); return b.notes.slice(k).join(' | ') || '(글 없음)'; };
  const facOf = (n) => { const f = H.facilityFor(bots[n].p, 'cook'); return f ? { id: f.b.id, hearth: f.b.hearth || null, mine: !!H._facilityMine(bots[n].p, f.b) } : null; };
  out.fac0 = {}; for (const n of names) out.fac0[n] = facOf(n);
  out.feed = { h: out.fac0.h ? feedTry('h', out.fac0.h.id) : null, y: out.fac0.y ? feedTry('y', out.fac0.y.id) : null, v: out.fac0.v ? feedTry('v', out.fac0.v.id) : null };
  // 겹침 — x 자리 곁 요리 시설 수(같은 반경 안 campfire 꼴 시설) · 땔감 셈(그 모닥불 _ffS)
  const facList = H._facilities ? H._facilities() : [];
  out.overlap = pos.x ? { facs: facList.filter((b) => b.type === 'campfire' && Math.hypot(b.x - pos.x.x, b.y - pos.x.y) < 2).map((b) => (b.hearth ? 'hearth:' + b.hearth : 'campfire:' + b.id)), fire: fx ? fx.id : null } : null;
  const near = (n) => !!F.isNearCampfire(bots[n].p);
  const Sx = (b) => { if (!b) return null; const v = F._ffView(b, Date.now()); return { hrs: v.hrs, s: v.s, lit: v.lit, items: v.items && v.items.map((i) => i.n).join() }; };
  const tl = []; const t0 = Date.now(), end = t0 + MIN * 60000; let last = -1e9;
  const row = () => { const r = { min: r3((Date.now() - t0) / 60000) }; for (const n of names) r[n] = { cold: r3(bots[n].p.body.cold), near: near(n), fac: (() => { const f = facOf(n); return f ? (f.hearth ? 'hearth:' + f.hearth : 'fire') + (f.mine ? '' : '(남의 것)') : null; })() }; r.fc = Sx(fc); r.fx = Sx(fx); return r; };
  while (Date.now() < end) {
    for (const n of names) { const b = bots[n]; b.say({ type: 'ping', t: Date.now() }); b.p.hunger = Math.max(b.p.hunger, 80); b.p.thirst = Math.max(b.p.thirst, 80); }
    if (Date.now() - last >= (process.env.T2096_LOGMS ? +process.env.T2096_LOGMS : 300000)) { last = Date.now(); tl.push(row()); }
    await sleep(3000);
  }
  tl.push(row());
  out.tl = tl; out.alive = names.map((n) => Array.from(B.players.values()).includes(bots[n].p));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
