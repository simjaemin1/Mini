// T2041 봇 픽스처 — 방 기억(T2023 켬 기본) 위에서 손잡이 셋(T1565 불 · T1438 낡음 · T1536 나머지)이 곁 = 멀리 = 다시 띄움 같은 답인가
// node --experimental-sqlite fix.js <mode near|away|reb1|reb2> <db> <dFire 게임 날> <dDecay 몫(벽 수명 몫)>  — env 로 손잡이
'use strict';
const ROOT = require('path').join(__dirname, '..', '..');
const [mode, dbFile, dFireS, dDecS] = process.argv.slice(2);
const dFire = +dFireS, dDec = +dDecS;
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39780)), DB_PATH: dbFile,
  ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js');
console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const r4 = (v) => (v == null || !Number.isFinite(+v)) ? v : Math.round(v * 1e4) / 1e4;
const ON = { fire: F.T1565_FIRE_FUEL, decay: H.T1438_DECAY, rest: H.T1536_REST, room: B.T2023_ROOM_STAY };
// 시계 — 불은 게임 날(`_ffSetT`) · 낡음은 사유지 시계(`_t1332SetClock`) — 두 아이가 같은 값을 쓴다(켠 날 EP 는 world_meta)
const meta = ON.decay ? H._t1438Meta() : null, EP = meta ? meta.epoch : 0, DAYMS = ON.decay ? H._t1438DayMs() : 1;
const G0 = 100.3;
let GT = G0, T = EP + 1000;
if (ON.fire) F._ffSetT(() => GT);
if (ON.decay) H._t1332SetClock(() => T);
const _realNow = Date.now; let _shift = 0;
Date.now = () => _realNow() + _shift;   // 벽시계도 같은 만큼 민다(운영: 사유지 시계와 벽시계가 함께 간다 — 표 항목의 `_born` 첫 읽기가 이 값을 쓴다)
function jump(life) { GT = G0 + dFire; if (ON.decay) { T = EP + 1000 + dDec * life * DAYMS; _shift = +(process.env.T2041_WALLSHIFT || 0) * (T - EP - 1000); } }
function mkWs() {
  const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); };
  ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws;
}
async function join(name) {
  const ws = mkWs();
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2041' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) return q; }
  return null;
}
const DB = B.db.db;
const rowOf = (dbId) => DB.prepare('SELECT id, type, owner_id, x, y, data, created_at FROM buildings WHERE id = ?').get(dbId);
const objOf = (r) => { let d = {}; try { d = JSON.parse(r.data || '{}') || {}; } catch (e) {} return { id: 'b' + r.id, dbId: r.id, type: r.type, ownerId: r.owner_id, x: r.x, y: r.y, data: d, floor: d.floor | 0, _born: r.created_at }; };
function measure(W, ids) {
  const { x0, y0 } = W, pt = { x: (x0 + 1) * S + S / 2, y: (y0 + 1) * S + S / 2, floor: 0 };
  const r = B.Rooms.roomAt(x0 + 1, y0 + 1, 0), ind = B.isIndoorAt(pt);
  const o = { room: r ? `${r.id}(${r.cells.size})` : '밖', indoor: ind, roof: r4(B._t1438Roof(pt, ind)), mem: B.buildings.has(ids.fire || ids.wall) };
  if (ON.fire) {
    const fb = B.buildings.get(ids.fire);
    if (fb) { const v = F._ffView(fb, Date.now()); const mj = (fb.data.fire.lumps || []).reduce((s, l) => s + (+l[1] || 0), 0); o.fire = { src: '메모리', lit: v.lit, hrs: r4(v.hrs), s: r4(v.s), MJ: r4(mj), n: (fb.data.fire.lumps || []).length, at: r4(fb.data.fire.at) }; }
    else { const fr = rowOf(+ids.fire.slice(1)); const f = fr && JSON.parse(fr.data).fire; const mj = f ? (f.lumps || []).reduce((s, l) => s + (+l[1] || 0), 0) : null; o.fire = { src: 'DB(안 셈)', lit: f && f.lit, hrs: f && r4(f.hrs), MJ: r4(mj), n: f && (f.lumps || []).length, at: f && r4(f.at) }; }
    o.fireF = r4(F._t1565Phi(pt, Date.now()));
  }
  if (ON.decay) {
    const now = H._t1438Now();
    for (const [k, id] of [['weak', ids.weak], ['wall', ids.wall], ['floor', ids.floor]]) {
      const mb = B.buildings.get(id), tb = (k === 'floor' ? B._t2023.byId.get(id) : B._t1989.byId.get(id)), truth = objOf(rowOf(+id.slice(1)));
      const src = mb ? '메모리' : (tb ? '표' : '없음'), cur = mb || tb;
      const Ht = H._t1438Hp(truth, now);
      o[k] = { src, damaged: !!(cur && cur.data && cur.data.damaged), hpTrue: r4(Ht && Ht.hp), hpCur: mb ? r4(H._t1438Hp(mb, now).hp) : null };
    }
    if (ON.rest) { o.walk = r4(H._t1536FloorWalk(x0 + 1, y0 + 1, 0)); o.walkTrue = r4(require(ROOT + '/server/decay').t1536Walk(H._t1438Hp(objOf(rowOf(+ids.floor.slice(1))), now).hp / H._t1438Hp(objOf(rowOf(+ids.floor.slice(1))), now).max)); }
  }
  return o;
}
(async () => {
  const out = { mode, on: ON };
  if (mode === 'reb2') {
    const W = JSON.parse(process.env.T2041_W), life = +process.env.T2041_LIFE;
    jump(life);
    await sleep(1500);   // 첫 틱들(방 시드 · roomsFlush) — 청크는 안 켬
    if (ON.decay && B._t2046Lap) { out.lap = B._t2046Lap(); await sleep(400); }
    out.reboot0 = measure(W, W.ids); out.act0 = B.activeKeys().has(W.K);
    const p = await join('t2041b2'); if (!p) return done({ err: '봇2 안 들어옴' });
    p.x = (W.x0 + 2) * S + S / 2; p.y = (W.y0 + 3) * S + S / 2; p.floor = 0;
    for (let i = 0; i < 400 && !B.activeKeys().has(W.K); i++) await sleep(25);
    await sleep(800);
    if (ON.decay) for (const b of Array.from(B.buildings.values())) H._t1438Eval(b, H._t1438Now(), 'day');   // 하루 조각 한 바퀴(그 사이 날들을 메모리가 돌았다면)
    await sleep(300);
    out.back = measure(W, W.ids); out.act = B.activeKeys().has(W.K);
    return done(out);
  }
  const p = await join('t2041bot'); if (!p) return done({ err: '봇이 안 들어옴' });
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P = null;
  for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 16 && !P; kx++) { const x = kx * cs + 10, y = ky * cs + 10; if (open(x, y, 5, 5) && !blk(x + 12 * cs, y)) P = [x, y]; }
  if (!P) return done({ err: '자리 못 찾음' });
  const [x0, y0] = P, K = CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs));
  const at = (x, y) => { p.x = x * S + S / 2; p.y = y * S + S / 2; p.floor = 0; };
  p.toolItems = (p.toolItems || []).concat([{ id: 'h41', type: 'hammer', d: 99999 }]); p.equipped = 'h41';
  at(x0 + 2, y0 + 3);
  for (let i = 0; i < 200 && !B.activeKeys().has(K); i++) await sleep(25);
  const bld = (t, x, y, side) => { const ox = p.x, oy = p.y; p.x = x * S + S / 2; p.y = y * S + S / 2; const r = !!B._tryBuildAt(p, t, 0, side || null, null, { skipCost: true, atX: p.x, atY: p.y }); p.x = ox; p.y = oy; return r; };
  let n = 0;
  for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) n += bld('floor', x0 + dx, y0 + dy) ? 1 : 0;
  for (let dx = 0; dx < 5; dx++) { n += bld('wall', x0 + dx, y0, 'N') ? 1 : 0; if (dx !== 2) n += bld('wall', x0 + dx, y0 + 5, 'N') ? 1 : 0; }
  for (let dy = 0; dy < 5; dy++) { n += bld('wall', x0 - 1, y0 + dy, 'E') ? 1 : 0; n += bld('wall', x0 + 4, y0 + dy, 'E') ? 1 : 0; }
  n += bld('door', x0 + 2, y0 + 5, 'N') ? 1 : 0;
  const fireOk = process.env.T2041_NOFIRE ? false : bld('campfire', x0 + 2, y0 + 2);
  out.built = n; out.fireOk = fireOk;
  const mine = (pred) => Array.from(B.buildings.values()).find((b) => b.ownerId === p.playerId && pred(b));
  const fb = mine((b) => b.type === 'campfire'), wk = mine((b) => b.type === 'wall' && b.data.side === 'E' && b.x === (x0 + 4) * S && b.y === (y0 + 2) * S),
    wl = mine((b) => b.type === 'wall' && b.data.side === 'N' && b.y === y0 * S && b.x === (x0 + 1) * S), fl = mine((b) => b.type === 'floor' && b.x === (x0 + 1) * S + S / 2 && b.y === (y0 + 1) * S + S / 2);
  const ids = { fire: fb && fb.id, weak: wk && wk.id, wall: wl && wl.id, floor: fl && fl.id };
  out.ids = ids;
  if (!wk || !wl || !fl) return done(Object.assign(out, { err: '조각 못 찾음', dbg: Array.from(B.buildings.values()).filter((b) => b.ownerId === p.playerId).slice(0, 3).map((b) => [b.type, b.x, b.y, b.floor]), x0S: x0 * S, y0S: y0 * S }));
  let life = 0;
  if (ON.decay) {
    const k = H.Decay.kindOf('wall', wk.data); life = 1 / H.Decay.partRate(k.parts[0]);
    wk.data.hp = k.maxHp * 0.25; wk.data.dkT = H._t1438Now(); B.db.updateBuildingData(wk.dbId, JSON.stringify(wk.data));   // 약한 벽 — 수명 몫 0.25 남음
    out.life = r4(life);
  }
  if (ON.fire && fb) { p.inventory.wood = (p.inventory.wood || 0) + 4; out.fed = []; for (let i = 0; i < 4; i++) out.fed.push(F.doFireFeed(p, fb.id, 'wood')); }
  await sleep(500);
  const W = { x0, y0, K, ids };
  out.near0 = measure(W, ids);
  if (mode === 'near') {
    jump(life);
    if (ON.decay) for (const b of Array.from(B.buildings.values())) H._t1438Eval(b, H._t1438Now(), 'day');   // 곁에 선 판 = 그 사이 하루 조각이 다 돌았다
    if (ON.fire) F._ffSweep();
    await sleep(400);
    out.back = measure(W, ids);
    return done(out);
  }
  at(x0 + 2 + 12 * cs, y0 + 2);
  for (let i = 0; i < 400 && B.activeKeys().has(K); i++) await sleep(25);
  await sleep(300);
  out.act1 = B.activeKeys().has(K);
  jump(life);
  if (ON.decay && B._t2046Lap) out.lap = B._t2046Lap();   // [T2046] 하루 조각 한 바퀴(표 항목)
  await sleep(400);
  out.away = measure(W, ids);
  if (mode === 'reb1') { out.W = W; out.lifeRaw = life; return done(out); }
  at(x0 + 2, y0 + 3);
  for (let i = 0; i < 400 && !B.activeKeys().has(K); i++) await sleep(25);
  await sleep(800);
  await sleep(300);
  out.back = measure(W, ids); out.act2 = B.activeKeys().has(K);
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
