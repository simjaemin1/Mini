// T2105 ① — 실제 시계 한 밤(하루 24분 · 몸 1초 = 게임 1분 · 존 걸음 그대로): 가짜 ws 플레이어 봇이 마을 밖 자리(바람 노출 0 · 0.2~0.3 · 0.5+)에
//   움집을 실제 짓는 길(`hut_start` · `hut_advance` ws 메시지)로 짓고, 불 없이 저녁 6시부터 아침 6시까지 그 안에 있는다. 맨몸 · 삼베 × 자리 셋 + 불 피운 대조 하나.
//   세계 시계: 부팅 전에 `WORLD.worldEpoch` 만 옮겨 존 날 = 338(T2082 · T2100 봇의 가장 추운 밤 날) · 해 몫 0.47 에서 시작(시계는 그 뒤 벽시계 그대로 흐름 · 얼림 0).
//   재료(기둥 · 서까래 · 풀 · 이엉 · 곡괭이)는 쥐여 줌 · 옷은 `player-items.craftItem('clothes', 0, {hemp:3})` 을 장비 칸에 꽂음.
//   저녁 6시에 몸 추위 0 · 체력 100 으로 맞춤(봇 표와 같은 출발) · 허기 · 갈증은 80 밑으로 안 내림(추위 축만).
//   봇이 받는 모든 ws 메시지 꼴을 센다(화면에 무엇이 가나 · ③).
//   node --experimental-sqlite night-real.js <빈 db> <out.json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const KIND = process.env.T2105_KIND || 'hut';
const DAY = +(process.env.T2105_DAY || 338), PH0 = +(process.env.T2105_PH0 || 0.47), DAYMS = 1440000;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39950)), DB_PATH: process.argv[2], VILLAGE_DAY_MS: String(DAYMS), T1517_WAR_SNAP: '0',
  ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const CFG = require(ROOT + '/server/zone-config');
const T0 = Date.now(); CFG.WORLD.worldEpoch = T0 - Math.round((DAY + PH0) * DAYMS);
const OUT = process.argv[3];
// ★진단(T2105_CTXLOG=1): 존이 몸에 넘기는 ctx 를 그대로 적는다(Body.tick 감쌈 · 값 무변) — 봇 표와 무엇이 다른가
const Body = require(ROOT + '/server/body'); const CTX = {};
{ const _tk = Body.tick; Body.tick = function (p, dt, c) { if (p && !p.isNpc && c) { const k = p.playerId; const o = CTX[k] || (CTX[k] = { n: 0, dtSum: 0, last: null, samples: [] }); o.n++; o.dtSum += dt; o.ph = c.dayPh; o.t = c.dayT; o.night = c.night; if (process.env.T2105_CTXLOG !== '1') return _tk.apply(this, arguments); if (!o.lastAt || Date.now() - o.lastAt > 30000) { o.lastAt = Date.now(); const cc = {}; for (const kk of Object.keys(c)) if (typeof c[kk] !== 'object' || c[kk] === null) cc[kk] = c[kk]; cc.target = Body.coldTarget(c); cc.cold = p.body && p.body.cold; cc.hp = p.hp; o.samples.push(cc); } } return _tk.apply(this, arguments); }; }
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const Wind = require(ROOT + '/server/wind'), Terr = require(ROOT + '/server/terrain'), W = require(ROOT + '/server/weather');
const PI = require(ROOT + '/server/player-items');
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const phase = () => CFG.worldPhase(Date.now()), dayT = () => (Date.now() - CFG.WORLD.worldEpoch) / DAYMS;
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
async function join(name) {
  const bot = { notes: [], types: {}, msgs: [] , night: false };
  const ws = mkWs((m) => { bot.types[m.type] = (bot.types[m.type] || 0) + 1; if (m.type === 'notice') bot.notes.push([r3(dayT()), m.text]);
    if (bot.night && !/^(state|snapshot|tick|chunk|entities|pong|ents|delta|s|u|gauges)$/.test(m.type || '')) { if (bot.msgs.length < 400) bot.msgs.push([r3(dayT()), JSON.stringify(m).slice(0, 300)]); } });
  bot.ws = ws;
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2105' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); return bot; } }
  return null;
}
const at = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const cx2 = (c) => c * S + S / 2;
// 바람 자리: 무작위 땅 칸(가림 0 · 마을 없음)에서 존의 바람 함수(`wind.exposureAt` — 존이 묶은 지형) 값으로 고른다 · 움집 자리(8×8 칸 막힘 없음)
function pickSites() {
  let s = 777; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const want = [[0, 0.0001], [0.2, 0.3], [0.5, 9]], got = [[], [], []];
  const open = (x, y) => { for (let dy = -3; dy <= 6; dy++) for (let dx = -3; dx <= 8; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  for (let i = 0; i < 200000 && got.some((g) => g.length < 2); i++) {
    const cx = Math.floor(rnd() * (70016 / S)), cy = Math.floor(rnd() * (130016 / S)), x = cx2(cx), y = cx2(cy);
    if (Terr.isWaterCellLocal('hanbando', x, y) || Terr.isRockCellLocal('hanbando', x, y)) continue;
    const e = Wind.exposureAt(x, y, DAY, 0) || 0;
    const k = want.findIndex(([a, b]) => e >= a && e < b); if (k < 0 || got[k].length >= 2) continue;
    if (!open(cx, cy)) continue;
    got[k].push({ cx, cy, x, y, e: r3(e) });
  }
  return got;
}
(async () => {
  const out = { kind: KIND, T1066: process.env.T1066_VILLAGE_FIRE || null, day: DAY, ph0: PH0, epoch: CFG.WORLD.worldEpoch, dayMs: DAYMS, env: { T1958_COLD_HOUSE: process.env.T1958_COLD_HOUSE || null, T1518_FUEL_COLD: process.env.T1518_FUEL_COLD || null } };
  const sites = pickSites(); out.sites = sites;
  if (sites.some((g) => !g.length)) return done(Object.assign(out, { err: '바람 자리 못 찾음' }));
  // 줄: [자리 k, 옷, 불]
  const ROWS = [[0, 'none', 0], [0, 'hemp', 0], [1, 'none', 0], [1, 'hemp', 0], [2, 'none', 0], [2, 'hemp', 0], [2, 'none', 1]];
  const bots = [];
  for (let i = 0; i < ROWS.length; i++) { const b = await join('t2105n' + i); if (!b) return done(Object.assign(out, { err: '봇' })); b.row = ROWS[i]; bots.push(b); }
  // 같은 자리 둘째 · 셋째 봇은 그 자리 짝(두 번째 후보)이나 같은 후보에서 40칸 옆 — 곁 사람 · 불 몫이 안 섞이게
  bots.forEach((b, i) => { const [k] = b.row, g = sites[k]; const n = bots.slice(0, i).filter((q) => q.row[0] === k).length; const s = g[n % g.length]; b.site = { cx: s.cx + (n >= g.length ? 14 : 0), cy: s.cy, e: s.e }; at(b.p, cx2(b.site.cx + 2), cx2(b.site.cy + 2)); });
  const _pinger = setInterval(() => { for (const b of bots) { try { b.say({ type: 'ping', t: Date.now() }); b.p.hunger = Math.max(b.p.hunger, 80); b.p.thirst = Math.max(b.p.thirst, 80); } catch (e) {} } }, 5000);   // 짓는 동안도 ping(30초 좀비 문 · T2055)
  await sleep(4000);
  out.build = [];
  for (const bot of bots) {
    const p = bot.p; p.toolItems = (p.toolItems || []).concat([{ id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'pk_' + p.playerId;
    Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8, wood: bot.row[2] ? 3 : 0 });
    let fx, fy, room = null;
    if (KIND === 'room') {   // ★5 × 5 판자 방(T2071 house.js 그대로 · 실제 build 메시지 · 판자 · 망치) — 움집 화덕(T1066)이 없는 집
      const x0 = bot.site.cx, y0 = bot.site.cy; p.toolItems.push({ id: 'hm_' + p.playerId, type: 'hammer', d: 99999, durability: 99999, maxDurability: 99999 }); p.inventory.plank = 100; p.equipped = 'hm_' + p.playerId;
      const say = async (t, x, y, side) => { at(p, cx2(x), cx2(y + 1)); bot.say({ type: 'build', buildType: t, floor: 0, side: side || undefined, atX: cx2(x), atY: cx2(y) }); await sleep(60); };
      for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) await say('floor', x0 + dx, y0 + dy);
      for (let dx = 0; dx < 5; dx++) { await say('wall', x0 + dx, y0, 'N'); if (dx !== 2) await say('wall', x0 + dx, y0 + 5, 'N'); }
      for (let dy = 0; dy < 5; dy++) { await say('wall', x0 - 1, y0 + dy, 'E'); await say('wall', x0 + 4, y0 + dy, 'E'); }
      await say('door', x0 + 2, y0 + 5, 'N'); await sleep(1500);
      const mine = Array.from(B.buildings.values()).filter((b) => b.ownerId === p.playerId); const cnt = {}; for (const b of mine) cnt[b.type] = (cnt[b.type] || 0) + 1;
      room = { built: cnt, cells: (B.Rooms.roomAt(x0 + 2, y0 + 2, 0) || { cells: new Set() }).cells.size };
      fx = x0 + 2; fy = y0 + 2; at(p, cx2(fx), cx2(fy + 1)); await sleep(400);
    } else {
    bot.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let k = 0; k < 8 && site() && site().type === 'hut_site'; k++) { bot.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    const h = site(); bot.hut = h;
    if (!h || h.type !== 'hut') { out.build.push({ row: bot.row, err: 'hut ' + (h && h.type), note: bot.notes.slice(-2) }); continue; }
    fx = Math.floor(h.x / S); fy = Math.floor(h.y / S);
    at(p, cx2(fx), cx2(fy) + S); await sleep(400);
    }
    let fire = null;
    if (bot.row[2]) { bot.say({ type: 'build', buildType: 'campfire', floor: 0, atX: cx2(fx), atY: cx2(fy) }); await sleep(1200);
      fire = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop() || null; }
    if (bot.row[1] !== 'none') { const it = PI.craftItem('clothes', 0, { [bot.row[1]]: 3 }); it.id = 'cl_' + p.playerId; it.mat = it.mat || bot.row[1]; p.equipment = (p.equipment || []).concat([it]); p.equipSlots = Object.assign({}, p.equipSlots || {}, { clothes: it.id }); bot.warmth = it.attrs && it.attrs.warmth; }
    out.build.push({ row: bot.row, site: bot.site, kind: KIND, room, nearFire: B.isNearCampfire ? B.isNearCampfire(p) : null, indoor: B.isIndoorAt(p), fire: !!fire, fireNote: bot.row[2] ? bot.notes.slice(-1)[0] : null, warmth: bot.warmth || 0 });
  }
  // ★현지 밤(T761 · 존이 몸에 넘기는 `dayPh` — 자리마다 세계 해 몫과 0.37 ~ 0.45 어긋남): 봇마다 제 현지 18:00 에 몸 추위 0 · 체력 100 으로 맞추고 현지 06:00 까지 잰다
  const lph = (b) => { const o = CTX[b.p.playerId]; return o && Number.isFinite(o.ph) ? o.ph : null; };
  const lt = (b) => { const o = CTX[b.p.playerId]; return o ? o.t : null; };
  const tl = []; let last = 0; const _end = Date.now() + (+(process.env.T2105_NIGHTMIN || 20)) * 60000;
  const wx = (b) => { try { return r3(Wind.exposureAt(b.p.x, b.p.y, Math.floor(dayT()), 0) || 0); } catch (e) { return null; } };
  while (Date.now() < _end && bots.some((b) => !b.ended)) {
    for (const b of bots) {
      const ph = lph(b); if (ph == null) continue;
      if (!b.started && ph >= 0.5 && ph < 0.55) { const bd = b.p.body || {}; bd.cold = 0; delete bd.coldU; bd.hpDebt = 0; b.p.hp = 100; b.night = true; b.hpMin = 100; b.dead = null; b.started = { t: r3(lt(b)), ph: r3(ph), world: r3(dayT()) }; b.ph = ph; continue; }
      if (b.started && !b.ended) {
        const alive = Array.from(B.players.values()).includes(b.p);
        if (b.p.hp < b.hpMin) b.hpMin = Math.max(0, b.p.hp);
        if (b.dead == null && (b.p.hp <= 0 || b.p.dead || !alive)) b.dead = { t: r3(lt(b)), ph: r3(ph) };
        if (ph < b.ph - 0.5) { b.ended = { t: r3(lt(b)), ph: r3(ph), hp: Math.round(b.p.hp) }; } b.ph = ph;
      }
    }
    if (Date.now() - last >= 30000) { last = Date.now(); tl.push({ w: r3(dayT()), ph: bots.map((b) => r3(lph(b))), t: bots.map((b) => r3(lt(b))), hp: bots.map((b) => r3(b.p.hp)), cold: bots.map((b) => r3((b.p.body || {}).cold || 0)), indoor: bots.map((b) => B.isIndoorAt(b.p)) }); }
    await sleep(500);
  }
  out.tl = tl; out.ctx = CTX;
  out.rows = bots.map((b) => ({ row: b.row, site: b.site, wxNow: wx(b), warmth: b.warmth || 0, started: b.started || null, ended: b.ended || null, hpMin: Math.round(b.hpMin), morning: b.ended ? b.ended.hp : Math.round(b.p.hp), dead: b.dead, types: b.types, msgs: b.msgs, notes: b.notes.filter((n) => b.started && n[0] >= b.started.world) }));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
