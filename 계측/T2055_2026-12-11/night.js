// T2055 ③ — 켬(T1565_FIRE_FUEL=1) 봇 하룻밤 둘 · 실제 접속 길(가짜 ws 로 wss 'connection' · 메시지는 ws 'message' 로) · 겨울 날 320 밤
//   ⓐ 한데: 나무 베기 → 불 놓기 → 조리 → 불 곁에서 밤(꺼지지 않게만 넣기)   ⓑ 지붕 아래: 같은 차례 · 집 안 불(통나무 3 · 넣기 없음)
//   게임 1시 = 실제 1분(zone-config) — 밤 12시 = 실제 12분 · 두 봇 함께. 불 시계는 실제 시계에서 320.75 부터(게임 날 = 24 실제 분).
//   node --experimental-sqlite night.js <빈 db> [밤 시] [첫 젖음]
'use strict';
const path = require('path');
const ROOT = process.env.T2055_ROOT || path.join(__dirname, '..', '..');
const HOURS = +(process.argv[3] || 12), WET0 = +(process.argv[4] || 0.6);
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39830)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '1',
  ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), K = Zone.__t1861Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const T0 = Date.now(), DAYMS = 24 * 60000;
F._ffSetT((now) => 320.75 + (now - T0) / DAYMS);          // 불 시계 = 실제 시계(게임 1시 = 1분)
K.setClock({ day: 320, night: true });                     // 몸 = 겨울 날 320 밤
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(typeof d === 'string' ? JSON.parse(d) : JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
const RES = new Map();
function scanRes(m, depth) { if (!m || depth > 4) return; if (Array.isArray(m)) { for (const x of m) scanRes(x, depth + 1); return; } if (typeof m !== 'object') return;
  if ((m.type === 'tree') && m.id != null && Number.isFinite(m.x)) RES.set(m.id, m); for (const k of Object.keys(m)) if (m[k] && typeof m[k] === 'object') scanRes(m[k], depth + 1); }
async function join(name) {
  const bot = { notes: [], seen: [] };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push(m.text); if (m.type === 'cook_done' || m.type === 'craft_done') bot.seen.push(m); scanRes(m, 0); });
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2055' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); return bot; } }
  return null;
}
const at = (p, x, y) => { p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const snap = (p) => ({ hp: r3(p.hp), cold: r3(p.body.cold), wet: r3(p.body.wet), stam: r3(p.body.stam), hunger: r3(p.hunger), wood: p.inventory.wood | 0 });
(async () => {
  const out = { hours: HOURS, wet0: WET0, T2055_ROOF_NEAR: F.T2055_ROOF_NEAR };
  const A = await join('t2055a'), Bt = await join('t2055b'); if (!A || !Bt) return done({ err: '봇' });
  // 빈 땅(집 지을 자리) + 곁의 나무 — 숲 가장자리를 찾는다
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P = null; for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 6 && !P; kx++) { const x = kx * cs + 6, y = ky * cs + 6; if (open(x, y, 20, 8)) P = [x, y]; }
  const [x0, y0] = P;
  at(A.p, (x0 + 12) * S + S / 2, (y0 + 3) * S + S / 2); at(Bt.p, (x0 + 2) * S + S / 2, (y0 + 3) * S + S / 2);
  const Kc = CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs)); for (let i = 0; i < 400 && !B.activeKeys().has(Kc); i++) await sleep(25);
  await sleep(1500);
  for (const bot of [A, Bt]) {
    const p = bot.p; p.inventory = Object.assign({}, p.inventory || {}, { berry: 6 }); p.toolItems = (p.toolItems || []).concat([{ id: 'ax_' + p.playerId, type: 'crude_axe', d: 99999, durability: 99999, maxDurability: 99999 }]); p.equipped = 'ax_' + p.playerId;
    p.body.wet = WET0; p.hp = p.maxHp || 100; p.hunger = 100; p.thirst = 100;
  }
  // ① 나무 베기 — 받은 자원 목록에서 가장 가까운 나무 곁으로 가서 gather 를 거듭(통나무가 3 이 될 때까지)
  async function chop(bot, need) {
    const p = bot.p, home = { x: p.x, y: p.y }; let hits = 0, tries = 0, felled = 0; const wood0 = p.inventory.wood | 0;
    while ((p.inventory.wood | 0) < need && tries++ < 80) {
      const act = B.activeKeys(); let best = null, bd = Infinity;
      for (const r of RES.values()) { if (r._chunkKey && !act.has(r._chunkKey.replace('_', ','))&& !act.has(r._chunkKey)) continue; const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } }
      if (!best) { for (const r of RES.values()) { const d = Math.hypot(r.x - p.x, r.y - p.y); if (d < bd) { bd = d; best = r; } } }
      if (!best) { await sleep(500); continue; }
      RES.delete(best.id); at(p, best.x + 20, best.y); await sleep(600);
      const w0 = p.inventory.wood | 0;
      for (let k = 0; k < 12 && (p.inventory.wood | 0) < need; k++) { const n0 = bot.notes.length; bot.say({ type: 'gather', resId: best.id }); hits++; await sleep(150); if (bot.notes.length > n0 && /없습니다|너무 멉니다/.test(bot.notes[bot.notes.length - 1])) break; }
      if ((p.inventory.wood | 0) > w0) felled++;
    }
    at(p, home.x, home.y);
    return { hits, wood0, wood: p.inventory.wood | 0, trees: tries, felled, lastNote: bot.notes.slice(-1)[0] || '' };
  }
  if (process.env.T2055_DBG) { const L = Array.from(RES.values()); const c = { n: L.length, s: L.slice(0, 3), notes0: A.notes.length }; const r = L.sort((a, b) => Math.hypot(a.x - A.p.x, a.y - A.p.y) - Math.hypot(b.x - A.p.x, b.y - A.p.y))[0]; at(A.p, r.x + 20, r.y); await sleep(1500); for (let k = 0; k < 6; k++) { A.say({ type: 'gather', resId: r.id }); await sleep(300); } c.after = { wood: A.p.inventory.wood, notes: A.notes.slice(-6), d: Math.hypot(r.x - A.p.x, r.y - A.p.y), r }; done(c); }
  out.chopB = await chop(Bt, 3); out.chopA = await chop(A, 3 + 30);
  // ② 불 놓기 — 실제 build 메시지(모닥불 레시피 통나무 3)
  const fireOf = (bot) => Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === bot.p.playerId).pop();
  at(A.p, (x0 + 12) * S + S / 2, (y0 + 3) * S + S / 2); A.say({ type: 'build', buildType: 'campfire', floor: 0, atX: (x0 + 12) * S + S / 2, atY: (y0 + 2) * S + S / 2 });
  await sleep(1500);
  // 집(ⓑ) — 플레이어 움집(실제 hut_start · hut_advance 길 · 자재는 쥐여 줌: 기둥 6 · 서까래 8 · 풀 6 · 이엉 8 · 곡괭이)
  //   ★자유 건축 방(바닥 + 벽)에는 모닥불을 못 놓는다 — 같은 층 같은 칸 충돌("이미 0F에 건축물") · 방은 "바닥을 다 깔아야" 선다(rooms.js) → 플레이어 지붕 아래 불은 움집 안뿐
  { const p = Bt.p; p.toolItems = p.toolItems.concat([{ id: 'pk_' + p.playerId, type: 'pickaxe', d: 99999, durability: 99999, maxDurability: 99999 }]);
    Object.assign(p.inventory, { pillar: 6, rafter: 8, fiber: 6, thatch: 8 });
    Bt.say({ type: 'hut_start', atX: p.x, atY: p.y - 2 * S }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    for (let i = 0; i < 6 && site() && site().type === 'hut_site'; i++) { Bt.say({ type: 'hut_advance', buildingId: site().id }); await sleep(800); }
    const h = site(); out.hut = { type: h && h.type, stage: h && h.data && h.data.stage, keys: h && h.data ? Object.keys(h.data) : null, hx: h && h.x, hy: h && h.y, hut: h && h.data && h.data.hut, notes: Bt.notes.slice(-6) };
    const R = h && h.data && (h.data.hut || h.data); if (R && Number.isFinite(R.x0)) at(p, (R.x0 + 1) * S + S / 2, (R.y0 + 1) * S + S / 2); else if (h) at(p, h.x - 2 * S, h.y);
    Bt.say({ type: 'build', buildType: 'campfire', floor: 0 }); await sleep(800);
    out.hut.realBuildNote = Bt.notes.slice(-1)[0];   // 실제 길 — 움집 안 바닥 칸이라 거절될 것
    if (!Array.from(B.buildings.values()).some((b) => b.type === 'campfire' && b.ownerId === p.playerId)) {
      // ★틀 한 걸음: 실제 길로는 못 놓으니 `_tryBuildAt`(건축 비용 · 칸 충돌 문 건너뜀)로 같은 자리에 놓는다 — 통나무 3 은 짐에서 뺀다(레시피 그대로)
      //   (`_tryBuildAt` 도 같은 칸 충돌 문을 탄다 — 그래서 움집 밖 빈 칸에 실제 build 로 놓고 그 건물을 움집 안 칸으로 옮긴 뒤 색인을 다시 만든다)
      const ix = p.x, iy = p.y; at(p, h.x, h.y + 4 * S); await sleep(300);
      Bt.say({ type: 'build', buildType: 'campfire', floor: 0 }); await sleep(800);
      const fc = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop();
      if (fc) { fc.x = Math.floor(ix / S) * S + S / 2; fc.y = Math.floor(iy / S) * S + S / 2; B.rebuildIdx(); }
      out.hut.forced = !!fc; at(p, ix, iy);
    }
    out.hut.indoorAtP = B.isIndoorAt(p);
    { const cnt = {}; for (const b of B.buildings.values()) if (Math.hypot(b.x - h.x, b.y - h.y) < 5 * S) { const k = b.type + (b.hearth ? ':hearth' : '') + ':f' + (b.floor | 0); cnt[k] = (cnt[k] || 0) + 1; } out.hut.around = cnt; }
    if (process.env.T2055_DBG2) done(out);
  }
  await sleep(1500);
  const fa = fireOf(A), fb = fireOf(Bt);
  out.hearths = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.hearth).length;
  out.place = { a: !!fa, b: !!fb, woodA: A.p.inventory.wood | 0, woodB: Bt.p.inventory.wood | 0, notesA: A.notes.slice(-2), notesB: Bt.notes.slice(-2),
    indoorB: fb ? B.isIndoorAt(fb) : null, roofB: fb ? r3(B._t1438Roof({ x: fb.x, y: fb.y, floor: 0 }, B.isIndoorAt(fb))) : null };
  if (!fa || !fb) return done(Object.assign(out, { err: '불 못 놓음' }));
  // 불 창 줄(클라가 받는 것) — 우클릭 창은 `_ffView`
  const view = (b) => F._ffView(b, Date.now());
  out.view0 = { a: view(fa), b: view(fb) };
  // ③ 조리 — berry_jam(불 곁)
  for (const bot of [A, Bt]) bot.say({ type: 'cook', recipe: 'berry_jam' });
  await sleep(2500);
  out.cook = { a: { berry: A.p.inventory.berry | 0, note: A.notes.slice(-1)[0] }, b: { berry: Bt.p.inventory.berry | 0, note: Bt.notes.slice(-1)[0] } };
  // ④ 밤 — 불 곁(불에서 1칸 · 40 px)에 서서 잔다. ⓐ 는 남은 시간 < 0.25 h 이면 통나무 1 을 넣는다(꺼지지 않게만) · ⓑ 는 넣지 않는다
  at(A.p, fa.x + 40, fa.y); at(Bt.p, fb.x + 40, fb.y); out.indoorBedB = B.isIndoorAt(Bt.p);
  for (const bot of [A, Bt]) { bot.p.hunger = 100; bot.p.thirst = 100; }
  out.eve = { a: snap(A.p), b: snap(Bt.p), nearA: F.isNearCampfire(A.p), nearB: F.isNearCampfire(Bt.p) };
  out.alive0 = [B.players.has(A.p.pid), B.players.has(Bt.p.pid)];
  const tl = []; let fedA = 0, fedB = 0, outA = 0, outB = 0; const t0 = Date.now(), end = t0 + HOURS * 60000;
  let lastLog = 0;
  while (Date.now() < end) {
    for (const bot of [A, Bt]) bot.say({ type: 'ping', t: Date.now() });   // 30초 좀비 문 — 실제 클라도 핑을 보낸다
    for (const bot of [A, Bt]) { bot.p.hunger = Math.max(bot.p.hunger, 80); bot.p.thirst = Math.max(bot.p.thirst, 80); }   // 배고픔 · 목마름은 이 판의 뜻 밖
    const va = view(fa), vb = view(fb);
    if (!va.lit || va.hrs < 0.25) { A.say({ type: 'fire_feed', id: fa.id, item: 'wood' }); fedA++; }
    if (!va.lit) outA++; if (!vb.lit) outB++;
    if (Date.now() - lastLog >= (process.env.T2055_LOGMS ? +process.env.T2055_LOGMS : 30000)) { lastLog = Date.now(); tl.push({ h: r3((Date.now() - t0) / 60000), a: Object.assign(snap(A.p), { d: r3(Math.hypot(A.p.x - fa.x, A.p.y - fa.y)), phi: r3(F._t1565Phi(A.p, Date.now())), inSet: F._ffSet.has(fa.id), lit: va.lit, hrs: va.hrs, s: va.s, near: F.isNearCampfire(A.p) }), b: Object.assign(snap(Bt.p), { rho: r3(F._ffEnv(fb, 320).rho), lit: vb.lit, hrs: vb.hrs, s: vb.s, near: F.isNearCampfire(Bt.p) }) }); }
    await sleep(2000);
  }
  out.alive1 = [Array.from(B.players.values()).includes(A.p), Array.from(B.players.values()).includes(Bt.p)];
  out.morning = { a: snap(A.p), b: snap(Bt.p), fedA, fedB, outTicksA: outA, outTicksB: outB, viewA: view(fa), viewB: view(fb), rhoA: r3(F._ffEnv(fa, 320).rho), rhoB: r3(F._ffEnv(fb, 320).rho), dbgB: (() => { const FF = require(ROOT + '/server/fire-fuel'); const t = 320.75 + (Date.now() - T0) / DAYMS, e = F._ffEnv(fb, Math.floor(t)); return { t, env: e, P: FF.pOf(fb._ffS.lumps), s: FF.sOf(fb._ffS.lumps, e), sv: fb._ffSv, lumps: fb._ffS.lumps }; })(), roomB: !!B.Rooms.roomAt(Math.floor(fb.x / S), Math.floor(fb.y / S), 0) };
  out.tl = tl;
  // ⑤ 꺼짐 글 — ⓐ 불을 다 태운 뒤(덩이 비움 · 쓸기) 조리 · 창
  out.darkPre = { has: B.buildings.has(fa.id), same: B.buildings.get(fa.id) === fa, id: fa.id, idT: typeof fa.id, managed: F._ffManaged(B.buildings.get(fa.id)) };
  fa._ffS.lumps = []; F._ffSweep(); A.p.inventory.berry = 3; A.say({ type: 'cook', recipe: 'berry_jam' }); await sleep(800);
  out.dark = { cookNote: A.notes.slice(-1)[0], view: view(fa), feedText: null };
  out.dark.has = B.buildings.has(fa.id); A.say({ type: 'fire_feed', id: fa.id, item: 'wood' }); await sleep(300); out.dark.afterFeed = view(fa); out.dark.feedNote = A.notes.slice(-1)[0];
  out.notesA = A.notes.slice(-12); out.notesB = Bt.notes.slice(-12);
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
