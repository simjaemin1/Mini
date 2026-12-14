// T2117 ③ — 실제 시계 한 밤(하루 24분 · `T1517_WAR_SNAP=0` · 마을 켬): 마을 둘(땔감 0 으로 만든 마을 · 땔감 넉넉한 마을)의 마을 움집 안에
//   가짜 ws 플레이어 봇(맨몸 · 삼베)이 자고, 같은 자리에 마을 몸 그림자(존 `_t1518NpcCold` 를 그 자리 몸으로 부름 — 마을 사람이 집 안에서 밟는 바로 그 걸음 · 같은 옷)를 둔다.
//   땔감 0 마을 = 곳간 장작 · 잔가지 · 껍질 · 그날 곡식(짚) 0 + `_fuelCov` 0(econ 날 경계에서 같은 식으로 다시 셈 — 손으로 붙들지 않음 · f 를 분마다 적음).
//   넉넉한 마을 = 곳간 장작 +5,000 · `_fuelCov` 1.
//   밤 = 봇마다 제 현지 18:00(존 `_bodyDayPh`)에 몸 추위 0 · 체력 100(봇 · 그림자 같이) → 현지 06:00. 끔 · 켬은 env `T2117_VILLAGE_HEARTH_FUEL` 로 판을 따로.
//   node --experimental-sqlite night-vil.js <빈 db> <out.json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const DAY = +(process.env.T2117_DAY || 339), PH0 = +(process.env.T2117_PH0 || 0.84), DAYMS = 1440000;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39970)), DB_PATH: process.argv[2], VILLAGE_DAY_MS: String(DAYMS), T1517_WAR_SNAP: '0',
  ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const CFG = require(ROOT + '/server/zone-config');
CFG.WORLD.worldEpoch = Date.now() - Math.round((DAY + PH0) * DAYMS);
const OUT = process.argv[3];
const Body = require(ROOT + '/server/body'); const CTX = {};
{ const _tk = Body.tick; Body.tick = function (p, dt, c) { if (p && !p.isNpc && c) { const o = CTX[p.playerId] || (CTX[p.playerId] = {}); o.ph = c.dayPh; o.t = c.dayT; o.fire = c.nearFire; o.fireF = c.fireF; o.vf = c.villageFuelF; o.indoor = c.indoor; o.sh = c.villageShelter; o.wx = c.windExposure; } return _tk.apply(this, arguments); }; }
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), N = Zone.__t1861Bind(), S = B.BUILDING_SIZE;
const V = require(ROOT + '/server/villages'), HH = require(ROOT + '/server/hut-hearth'), PI = require(ROOT + '/server/player-items');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const dayT = () => (Date.now() - CFG.WORLD.worldEpoch) / DAYMS;
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
async function join(name) {
  const bot = { notes: [], types: {} };
  const ws = mkWs((m) => { bot.types[m.type] = (bot.types[m.type] || 0) + 1; if (m.type === 'notice') bot.notes.push([r3(dayT()), m.text]); });
  bot.ws = ws;
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2117' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); return bot; } }
  return null;
}
const at = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const ON = process.env.T2117_VILLAGE_HEARTH_FUEL === '1';
(async () => {
  const out = { on: ON, day: DAY, ph0: PH0, epoch: CFG.WORLD.worldEpoch };
  for (let i = 0; i < 240 && !(V.villageById(1)); i++) await sleep(250);
  const vils = []; for (let id = 1; id < 80; id++) { const v = V.villageById(id); if (v && v.econ && Number.isFinite(v.ccx)) vils.push(v); }
  out.nVil = vils.length;
  // ★econ 날을 겨울 밤 날로(새 세계의 econ 날은 0 = 3월 1일 — 몸 기온은 econ 날 `econDayT` 를 읽는다 · 날 경계 앵커 `lastGameDay` 는 그대로라 몫은 안 바뀜)
  const ST = V.__t1551.st(); out.econDay0 = ST.world.day; ST.world.day = DAY; out.econDay = ST.world.day;
  // 봇 넷: [마을 몫 0/1, 옷]
  const ROWS = [['dry', 'none'], ['dry', 'hemp'], ['rich', 'none'], ['rich', 'hemp']];
  const bots = []; for (let i = 0; i < ROWS.length; i++) { const b = await join('t2117n' + i); if (!b) return done(Object.assign(out, { err: '봇' })); b.row = ROWS[i]; bots.push(b); }
  const _pinger = setInterval(() => { for (const b of bots) { try { b.say({ type: 'ping', t: Date.now() }); b.p.hunger = Math.max(b.p.hunger, 80); b.p.thirst = Math.max(b.p.thirst, 80); } catch (e) {} } }, 5000);
  // 마을 고르기: 움집 캐리어(주인 npc_simvil_<id> · 쉼터 아님)가 서는 마을 둘 — 봇을 마을 가운데 세워 칸을 켜고 찾는다
  const pick = [];
  for (const v of vils) {
    if (pick.length >= 2) break;
    for (const b of bots) at(b.p, v.ccx * S + S / 2, v.ccy * S + S / 2);
    await sleep(3000);
    const cars = Array.from(B.buildings.values()).filter((b) => HH.isCarrier(b, S) && b.ownerId === `npc_simvil_${v.dbId}` && !(b.data && b.data.small) && !String(b.ownerName || '').includes('쉼터'));
    if (cars.length) pick.push({ v, car: cars[0], nCar: cars.length });
  }
  if (pick.length < 2) return done(Object.assign(out, { err: '움집 마을 둘 못 찾음' }));
  const [dry, rich] = pick;
  const E = dry.v.econ, R = rich.v.econ;
  for (const k of ['wood', 'twig', 'bark']) E.storage[k] = 0; E._grainToday = 0; E._fuelCov = 0;
  R.storage.wood = (R.storage.wood || 0) + 5000; R._fuelCov = 1;
  out.vils = pick.map((q) => ({ id: q.v.dbId, name: q.v.name, car: q.car.id, hut: q.car.data.hut, nCar: q.nCar }));
  // 봇 자리 = 그 움집 실내 화덕 오른쪽 칸(침상 줄) · 맨몸 / 삼베는 같은 집 다른 칸(화덕 왼쪽)
  const shadows = [];
  for (const b of bots) {
    const q = b.row[0] === 'dry' ? dry : rich, h = HH.hearthsOf(q.car.data.hut, S, false).find((e) => e.key === 'in');
    const dx = b.row[1] === 'none' ? 1 : -1; at(b.p, (h.cx + dx) * S + S / 2, h.cy * S + S / 2); b.vil = q.v.dbId; b.cell = [h.cx + dx, h.cy];
    if (b.row[1] !== 'none') { const it = PI.craftItem('clothes', 0, { [b.row[1]]: 3 }); it.id = 'cl_' + b.p.playerId; it.mat = it.mat || b.row[1]; b.p.equipment = (b.p.equipment || []).concat([it]); b.p.equipSlots = Object.assign({}, b.p.equipSlots || {}, { clothes: it.id }); b.warmth = it.attrs && it.attrs.warmth; }
    // 그림자 = 같은 자리 · 같은 옷 · 그 마을 몸(존 `_t1518NpcCold` 그대로)
    const sh = { id: 'shadow_' + b.p.playerId, pid: 'sh' + b.p.pid, name: '그림자', isNpc: true, simVillageId: q.v.dbId, x: b.p.x, y: b.p.y, floor: 0, hp: 100, maxHp: 100, body: null,
      ws: { readyState: 1, send() {} }, equipment: b.p.equipment ? b.p.equipment.slice() : [], equipSlots: Object.assign({}, b.p.equipSlots || {}) };
    Body.ensure(sh); b.sh = sh; shadows.push(sh);
  }
  await sleep(1500);
  out.setup = bots.map((b) => ({ row: b.row, vil: b.vil, cell: b.cell, warmth: b.warmth || 0, indoor: B.isIndoorAt(b.p), near: !!H.isNearCampfire(b.p), shIndoor: B.isIndoorAt(b.sh), ctx: CTX[b.p.playerId] || null }));
  const fOf = (id) => { const q = id === dry.v.dbId ? dry : rich; let a = null, c = null; try { a = V.t2117HearthFAt ? V.t2117HearthFAt(q.car) : null; } catch (e) {} try { c = V.t1518HearthF({ simVillageId: id }); } catch (e) {} return [a == null ? null : r3(a), c == null ? null : r3(c)]; };
  const lph = (b) => { const o = CTX[b.p.playerId]; return o && Number.isFinite(o.ph) ? o.ph : null; };
  const tl = []; let last = 0; const _end = Date.now() + (+(process.env.T2117_NIGHTMIN || 24)) * 60000;
  const shTick = setInterval(() => { const now = Date.now(); for (const b of bots) { const sh = b.sh; sh.x = b.p.x; sh.y = b.p.y; try { N._t1518NpcCold(sh, now); } catch (e) { out.shErr = String(e && e.message); } } }, 1000);
  while (Date.now() < _end && bots.some((b) => !b.ended)) {
    for (const b of bots) {
      at(b.p, b.cell[0] * S + S / 2, b.cell[1] * S + S / 2);
      const ph = lph(b); if (ph == null) continue;
      if (!b.started && ph >= 0.5 && ph < 0.55) { for (const p of [b.p, b.sh]) { const bd = Body.ensure(p); bd.cold = 0; delete bd.coldU; bd.hpDebt = 0; p.hp = 100; p.isDown = false; } b.hpMin = 100; b.shMin = 100; b.started = { t: r3(CTX[b.p.playerId].t), ph: r3(ph), f: fOf(b.vil) }; b.ph = ph; continue; }
      if (b.started && !b.ended) {
        if (b.p.hp < b.hpMin) b.hpMin = Math.max(0, b.p.hp); if (b.sh.hp < b.shMin) b.shMin = Math.max(0, b.sh.hp);
        if (b.dead == null && b.p.hp <= 0) b.dead = r3(ph); if (b.shDead == null && b.sh.hp <= 0) b.shDead = r3(ph);
        if (ph < b.ph - 0.5) b.ended = { ph: r3(ph), hp: Math.round(b.p.hp), sh: Math.round(b.sh.hp), f: fOf(b.vil) }; b.ph = ph;
      }
    }
    if (Date.now() - last >= 30000) { last = Date.now(); tl.push({ w: r3(dayT()), ph: bots.map((b) => r3(lph(b))), hp: bots.map((b) => Math.round(b.p.hp)), sh: bots.map((b) => Math.round(b.sh.hp)), cold: bots.map((b) => r3((b.p.body || {}).cold || 0)), shCold: bots.map((b) => r3((b.sh.body || {}).cold || 0)), f: [fOf(dry.v.dbId), fOf(rich.v.dbId)], ctx: bots.map((b) => { const c = CTX[b.p.playerId] || {}; return [c.fire ? 1 : 0, c.fireF == null ? null : r3(c.fireF), c.vf == null ? null : r3(c.vf), c.indoor ? 1 : 0, r3(c.sh || 0), r3(c.wx || 0)]; }) }); }
    await sleep(500);
  }
  clearInterval(shTick); clearInterval(_pinger);
  out.tl = tl;
  out.rows = bots.map((b) => ({ row: b.row, vil: b.vil, warmth: b.warmth || 0, started: b.started || null, ended: b.ended || null, hpMin: Math.round(b.hpMin), shMin: Math.round(b.shMin), dead: b.dead == null ? null : b.dead, shDead: b.shDead == null ? null : b.shDead, notes: b.notes.slice(-6), t1518: V.t1518Stat }));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
