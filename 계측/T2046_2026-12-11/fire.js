// T2046 덧 — 불 땔감 사실 표(지금 main 코드 · 봇 · T1565_FIRE_FUEL=1) — node --experimental-sqlite fire.js <db>
'use strict';
const ROOT = process.env.T2046_ROOT || require('path').join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39810)), DB_PATH: process.argv[2], T1565_FIRE_FUEL: '1',
  ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const r3 = (v) => Math.round(v * 1000) / 1000;
let GT = 320.0; F._ffSetT(() => GT);
const Cal = require(ROOT + '/server/calendar');
function mkWs() { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} }; ws.send = (d, o, cb) => { if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
async function join(name) { const ws = mkWs(); B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2046' }, socket: ws._socket, method: 'GET' }); for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) return q; } return null; }
(async () => {
  const out = { dayMs: H._t1438DayMs ? H._t1438DayMs() : null, T1135: process.env.T1135_FUEL_EQ || '' };
  const p = await join('t2046f'); if (!p) return done({ err: '봇' });
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P = null; for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 6 && !P; kx++) { const x = kx * cs + 6, y = ky * cs + 6; if (open(x, y, 14, 6)) P = [x, y]; }
  const [x0, y0] = P, at = (x, y) => { p.x = x * S + S / 2; p.y = y * S + S / 2; p.floor = 0; };
  p.toolItems = (p.toolItems || []).concat([{ id: 'hf', type: 'hammer', d: 99999 }]); p.equipped = 'hf';
  at(x0 + 2, y0 + 3); const K = CM.keyOf(Math.floor(x0 / cs), Math.floor(y0 / cs)); for (let i = 0; i < 200 && !B.activeKeys().has(K); i++) await sleep(25);
  const bld = (t, x, y, side) => { const ox = p.x, oy = p.y; p.x = x * S + S / 2; p.y = y * S + S / 2; const r = !!B._tryBuildAt(p, t, 0, side || null, null, { skipCost: true, atX: p.x, atY: p.y }); p.x = ox; p.y = oy; return r; };
  // 집(5 × 5) + 안 불 · 한데 불 셋(집 동쪽 8칸 떨어짐 · 서로 떨어짐)
  for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) bld('floor', x0 + dx, y0 + dy);
  for (let dx = 0; dx < 5; dx++) { bld('wall', x0 + dx, y0, 'N'); if (dx !== 2) bld('wall', x0 + dx, y0 + 5, 'N'); }
  for (let dy = 0; dy < 5; dy++) { bld('wall', x0 - 1, y0 + dy, 'E'); bld('wall', x0 + 4, y0 + dy, 'E'); }
  bld('door', x0 + 2, y0 + 5, 'N');
  const mine = (pred) => Array.from(B.buildings.values()).filter((b) => b.ownerId === p.playerId && pred(b));
  bld('campfire', x0 + 2, y0 + 2);
  await sleep(600);
  const fin = mine((b) => b.type === 'campfire')[0];
  out.room = !!B.Rooms.roomAt(x0 + 2, y0 + 2, 0); out.roofIn = B._t1438Roof({ x: fin.x, y: fin.y, floor: 0 }, B.isIndoorAt(fin));
  const view = (b) => F._ffView(b, Date.now());
  // ① 한데 새 불(놓을 때 통나무 3) — 겨울 · 여름 · 꺼질 때까지(게임 시 = 실제 분)
  const outdoor = (day) => { GT = day + 0.75; const ok = bld('campfire', x0 + 10, y0 + 2 + ((day | 0) % 4)); const b = mine((q) => q.type === 'campfire' && q !== fin).pop(); const v = view(b); return { ok, hrs: r3(v.hrs), s: r3(v.s), items: v.items }; };
  // 봇은 집 안(불에서 1칸) — 한데 불 셈에서 n 은 상관없다(한데 D 는 사람 수와 무관)
  at(x0 + 2, y0 + 3);
  out.outWinter = outdoor(320); out.outSummer = outdoor(137);
  for (const b of mine((q) => q.type === 'campfire' && q !== fin)) { b._ffS.lumps = []; } F._ffSweep();
  out.cal = { 320: Cal.dateOf(320), 137: Cal.dateOf(137) };
  // ② 겨울 하룻밤 한데 — 새 불(통나무 3)에서 12 게임 시 · 15분 걸음 · 두 꼴: ㉮ 꺼지지만 않게(남은 시간 < 0.5 h 이면 1개) ㉯ 종전 '불 곁'(100 px 안 다 따뜻함 · s ≥ 1)을 늘 지키게
  async function night(mode) {
    GT = 320.75; bld('campfire', x0 + 12, y0 + (mode === 'a' ? 1 : 4)); const b = mine((q) => q.type === 'campfire' && q.x === (x0 + 12) * S + (b0x() || 0)).pop() || mine((q) => q.type === 'campfire').pop();
    at(x0 + 12, y0 + (mode === 'a' ? 2 : 5)); p.inventory.wood = 200; let fed = 0, outMin = 0, cold = 0;
    for (let k = 0; k < 48; k++) {
      let v = view(b);
      const need = mode === 'a' ? (!v.lit || v.hrs < 0.5) : (!v.lit || v.s < 1);
      let guard = 0;
      while (need && guard++ < 20) { F.doFireFeed(p, b.id, 'wood'); fed++; v = view(b); if (mode === 'a' ? (v.lit && v.hrs >= 0.5) : (v.lit && v.s >= 1)) break; }
      GT += 0.25 / 24; v = view(b); if (!v.lit) outMin += 15; if (v.s < 1) cold += 15;
    }
    b._ffS.lumps = []; F._ffSweep();   // 끝 — 끈다(뒤 잼에 안 섞이게)
    return { fed, outMin, weakMin: cold, logsTotal: fed + 3 };
    function b0x() { return 0; }
  }
  out.nightLit = await night('a'); out.nightWarm = await night('b');
  // ③ 지붕 아래(집 안 불) — 통나무 3(놓을 때) · 사람 1 · 2 · 4 · 6(모두 불 1칸 곁) · 겨울 · 봄
  at(x0 + 2, y0 + 3);
  const extra = [];
  for (let i = 0; i < 5; i++) { const q = await join('t2046f' + i); if (q) { q.x = (x0 + 1 + (i % 3)) * S + S / 2; q.y = (y0 + 1 + (i < 3 ? 0 : 3)) * S + S / 2; q.floor = 0; extra.push(q); } }
  const park = (q) => { q.x = (x0 + 40) * S; q.y = (y0 + 40) * S; };
  extra.forEach(park);
  out.roof = {};
  for (const day of [320, 45]) {
    for (const n of [1, 2, 4, 6]) {
      extra.forEach((q, i) => { if (i < n - 1) { q.x = (x0 + 1 + (i % 3)) * S + S / 2; q.y = (y0 + 1 + (i < 3 ? 0 : 3)) * S + S / 2; } else park(q); });
      GT = day + 0.75;
      fin._ffS = undefined; fin.data.fire = null; F._ffTouch(fin, Date.now());   // 새로 놓은 불(통나무 3)로 되돌림
      const v = view(fin); out.roof[day + ':' + n] = { hrs: r3(v.hrs), days: r3(v.hrs / 24), s: r3(v.s), n: r3(F._ffN(fin)) };
    }
  }
  extra.forEach(park);
  // ④ 꺼지면 — 불 곁 몸의 불 몫 φ · 조리 시설 목록(켜짐 · 꺼짐)
  for (const b of mine((q) => q.type === 'campfire' && q !== fin)) { F._ffTouch(b, Date.now()); b._ffS.lumps = []; }
  F._ffSweep();
  GT = 320.75; fin._ffS = undefined; fin.data.fire = null; F._ffTouch(fin, Date.now());
  const pt = { x: fin.x + 16, y: fin.y, floor: 0 };
  out.lit = { phi: r3(F._t1565Phi(pt, Date.now())), near: F._ffNear(fin, Date.now()), litNow: F._ffLit(fin, Date.now()) };
  fin._ffS.lumps = []; fin._ffS.at = GT; F._ffSweep();
  out.dark = { phi: r3(F._t1565Phi(pt, Date.now())), near: F._ffNear(fin, Date.now()), litNow: F._ffLit(fin, Date.now()), unlitNear: F._ffUnlitNear(p) };
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
