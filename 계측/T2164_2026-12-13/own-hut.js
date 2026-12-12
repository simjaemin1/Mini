// T2164 덧 — 화덕 1 밑 밤이 가장 많은 마을 곁 "내 움집" 한 밤(실제 시계 · 하루 24분 · `T1517_WAR_SNAP=0` · 마을 켬).
//   봇 넷이 각자 제 움집(운영 길: hut_start · hut_advance — T2096 hearth.js 꼴)을 짓고 실내 화덕 곁(40 px)에서 잔다:
//     [맨몸 · 불 없음] [삼베 · 불 없음] [맨몸 · 화덕 칸 모닥불(통나무 3)] [삼베 · 화덕 칸 모닥불(통나무 3)]
//   ★내 움집 화덕에 "통나무를 넣는" 길은 `T1565_FIRE_FUEL=1`(땔감 켬 · 끔 기본)에서만 있다 — 끔(지금 기본)에서는 내 움집 화덕이 늘 공짜로 탄다(zone.js `_t2096OwnHut`).
//   그래서 이 판은 T1565 켬 판(틀)이고, 끔 기본 길은 대조 봇 하나(T1565 끔 판 · 맨몸 · 불 안 놓음)를 따로 돌려 적는다(`T2164_FF=0`).
//   밤 = 제 현지 18:00(존 `_bodyDayPh` 0.5)에 몸 추위 0 · 체력 100 → 현지 06:00. 평년값 끔 · 켬은 env `T2147_HANBANDO_NORMALS` 로 판을 따로.
//   env: T2164_VIL(마을 이름) · T2164_DAY(econ 날) · T2164_PH0 · T2164_NIGHTMIN · T2164_FF(1 = 땔감 켬 판 · 0 = 끔 기본 대조)
//   node --experimental-sqlite own-hut.js <빈 db> <out.json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const DAY = +(process.env.T2164_DAY || 315), PH0 = +(process.env.T2164_PH0 || 0.42), DAYMS = 1440000, FF = process.env.T2164_FF !== '0';
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39980)), DB_PATH: process.argv[2], VILLAGE_DAY_MS: String(DAYMS), T1517_WAR_SNAP: '0',
  ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', T1565_FIRE_FUEL: FF ? '1' : '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const CFG = require(ROOT + '/server/zone-config');
CFG.WORLD.worldEpoch = Date.now() - Math.round((DAY + PH0) * DAYMS);
const OUT = process.argv[3];
const Body = require(ROOT + '/server/body'); const CTX = {};
{ const _tk = Body.tick; Body.tick = function (p, dt, c) { if (p && !p.isNpc && c) { const o = CTX[p.playerId] || (CTX[p.playerId] = {}); o.ph = c.dayPh; o.t = c.dayT; o.fire = c.nearFire; o.fireF = c.fireF; o.vf = c.villageFuelF; o.indoor = c.indoor; o.sh = c.villageShelter; o.wx = c.windExposure; } return _tk.apply(this, arguments); }; }
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE;
const V = require(ROOT + '/server/villages'), HH = require(ROOT + '/server/hut-hearth'), PI = require(ROOT + '/server/player-items');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const dayT = () => (Date.now() - CFG.WORLD.worldEpoch) / DAYMS;
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
async function join(name) {
  const bot = { notes: [] };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push([r3(dayT()), m.text]); });
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2164' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); return bot; } }
  return null;
}
const at = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const cx2 = (c) => c * S + S / 2;
(async () => {
  const out = { ff: FF, normals: process.env.T2147_HANBANDO_NORMALS === '1', day: DAY, ph0: PH0 };
  for (let i = 0; i < 240 && !(V.villageById(1)); i++) await sleep(250);
  const vils = []; for (let id = 1; id < 80; id++) { const v = V.villageById(id); if (v && v.econ && Number.isFinite(v.ccx)) vils.push(v); }
  const vil = vils.find((v) => v.name === process.env.T2164_VIL); if (!vil) return done(Object.assign(out, { err: '마을 없음 ' + process.env.T2164_VIL, names: vils.map((v) => v.name) }));
  const ST = V.__t1551.st(); ST.world.day = DAY; out.vil = { id: vil.dbId, name: vil.name, ccx: vil.ccx, ccy: vil.ccy };
  const ROWS = FF ? [['none', 0], ['hemp', 0], ['none', 3], ['hemp', 3]] : [['none', 0], ['hemp', 0]];
  const bots = []; for (let i = 0; i < ROWS.length; i++) { const b = await join('t2164h' + i); if (!b) return done(Object.assign(out, { err: '봇' })); b.row = ROWS[i]; bots.push(b); }
  const _pinger = setInterval(() => { for (const b of bots) { try { b.say({ type: 'ping', t: Date.now() }); b.p.hunger = Math.max(b.p.hunger, 80); b.p.thirst = Math.max(b.p.thirst, 80); } catch (e) {} } }, 5000);
  // 마을 가운데로 가서 칸을 켠 뒤, 마을 둘레 고리(가운데에서 12 ~ 60 칸)에서 집 넷이 설 빈 땅(8칸 간격)을 찾는다
  for (const b of bots) at(b.p, cx2(vil.ccx), cx2(vil.ccy)); await sleep(4000);
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false;
    for (const b of B.buildings.values()) { const bx = Math.floor(b.x / S), by = Math.floor(b.y / S); if (bx >= x - 4 && bx <= x + w + 4 && by >= y - 4 && by <= y + h + 4) return false; } return true; };
  let P = null;
  for (let r = 12; r <= 60 && !P; r += 4) for (let a = 0; a < 16 && !P; a++) { const x = Math.round(vil.ccx + r * Math.cos(a * Math.PI / 8)), y = Math.round(vil.ccy + r * Math.sin(a * Math.PI / 8)); for (const b of bots) at(b.p, cx2(x), cx2(y)); await sleep(300); if (open(x, y, 9 * bots.length, 8)) P = [x, y, r]; }
  if (!P) return done(Object.assign(out, { err: '빈 땅 없음' }));
  out.site = P;
  for (let i = 0; i < bots.length; i++) at(bots[i].p, cx2(P[0] + 3 + 9 * i), cx2(P[1] + 4));
  await sleep(2500);
  const carriers = () => Array.from(B.buildings.values()).filter((b) => b.type === 'floor' && b.data && Array.isArray(b.data.hut) && Math.floor(b.x / S) === b.data.hut[2] && Math.floor(b.y / S) === b.data.hut[3]);
  for (const bot of bots) {
    const p = bot.p; p.toolItems = (p.toolItems || []).concat([{ id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'pk_' + p.playerId;
    Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8, wood: 1 });
    bot.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let k = 0; k < 6 && site() && site().type === 'hut_site'; k++) { bot.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    const h = site(); bot.hut = h ? h.type : null;
    const car = carriers().find((b) => b.ownerId === p.playerId); bot.hin = car ? HH.hearthsOf(car.data.hut, S, !!car.data.small).find((e) => e.key === 'in') : null;
    if (bot.row[1] > 0 && bot.hin) { p.inventory.wood = 3; at(p, bot.hin.x, bot.hin.y + S); bot.say({ type: 'build', buildType: 'campfire', floor: 0, atX: bot.hin.x, atY: bot.hin.y }); await sleep(1200); bot.fire = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop() || null; bot.fireNote = bot.notes.slice(-1)[0] || null; }
    if (bot.row[0] !== 'none') { const it = PI.craftItem('clothes', 0, { [bot.row[0]]: 3 }); it.id = 'cl_' + p.playerId; it.mat = it.mat || bot.row[0]; p.equipment = (p.equipment || []).concat([it]); p.equipSlots = Object.assign({}, p.equipSlots || {}, { clothes: it.id }); bot.warmth = it.attrs && it.attrs.warmth; }
    if (bot.hin) at(p, bot.hin.x + 40, bot.hin.y);
  }
  await sleep(1500);
  const Sx = (b) => { if (!b || !F._ffView) return null; try { const v = F._ffView(b, Date.now()); return { hrs: r3(v.hrs), s: r3(v.s), lit: v.lit }; } catch (e) { return null; } };
  out.setup = bots.map((b) => ({ row: b.row, hut: b.hut, hin: b.hin ? [b.hin.cx, b.hin.cy] : null, fire: b.fire ? b.fire.id : null, fireNote: b.fireNote || null, warmth: b.warmth || 0, indoor: B.isIndoorAt(b.p), near: !!H.isNearCampfire(b.p), ctx: CTX[b.p.playerId] || null }));
  const lph = (b) => { const o = CTX[b.p.playerId]; return o && Number.isFinite(o.ph) ? o.ph : null; };
  const vf = () => { try { return r3(V.t1518HearthF({ simVillageId: vil.dbId })); } catch (e) { return null; } };
  const tl = []; let last = 0; const _end = Date.now() + (+(process.env.T2164_NIGHTMIN || 22)) * 60000;
  while (Date.now() < _end && bots.some((b) => !b.ended)) {
    for (const b of bots) {
      if (b.hin) at(b.p, b.hin.x + 40, b.hin.y);
      const ph = lph(b); if (ph == null) continue;
      if (!b.started && ph >= 0.5 && ph < 0.55) { const bd = Body.ensure(b.p); bd.cold = 0; delete bd.coldU; bd.hpDebt = 0; b.p.hp = 100; b.p.isDown = false; b.hpMin = 100; b.coldMax = 0; b.started = { t: r3(CTX[b.p.playerId].t), ph: r3(ph), fire: Sx(b.fire) }; b.ph = ph; continue; }
      if (b.started && !b.ended) {
        if (b.p.hp < b.hpMin) b.hpMin = Math.max(0, b.p.hp); const c = (b.p.body || {}).cold || 0; if (c > b.coldMax) b.coldMax = c;
        if (b.dead == null && b.p.hp <= 0) b.dead = r3(ph);
        if (b.fire && b.out == null) { const s = Sx(b.fire); if (s && !s.lit) b.out = r3(ph); }
        if (ph < b.ph - 0.5) b.ended = { ph: r3(ph), hp: Math.round(b.p.hp), fire: Sx(b.fire) }; b.ph = ph;
      }
    }
    if (Date.now() - last >= 30000) { last = Date.now(); tl.push({ w: r3(dayT()), ph: bots.map((b) => r3(lph(b))), hp: bots.map((b) => Math.round(b.p.hp)), cold: bots.map((b) => r3((b.p.body || {}).cold || 0)), vf: vf(), fire: bots.map((b) => Sx(b.fire)), ctx: bots.map((b) => { const c = CTX[b.p.playerId] || {}; return [c.fire ? 1 : 0, c.fireF == null ? null : r3(c.fireF), c.indoor ? 1 : 0, r3(c.t || 0)]; }) }); }
    await sleep(500);
  }
  clearInterval(_pinger);
  out.tl = tl;
  out.rows = bots.map((b) => ({ row: b.row, warmth: b.warmth || 0, started: b.started || null, ended: b.ended || null, hpMin: b.hpMin == null ? null : Math.round(b.hpMin), coldMax: b.coldMax == null ? null : r3(b.coldMax), dead: b.dead == null ? null : b.dead, fireOut: b.out == null ? null : b.out, notes: b.notes.slice(-5) }));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
