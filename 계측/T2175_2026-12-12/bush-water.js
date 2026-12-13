// T2175 덧 — 물가 열매 덤불: E(지목 없는 gather)가 `tryGather` 물 갈래에 먼저 걸리는 자리 수(재기만 · 고침 없음)
//   node bush-water.js <base.db 사본> <out.json>
//   네 마을(농촌22 · 어촌1 · 광산4 · 임업2) 쉼터 60걸음 원 안 칸마다(칸 가운데에 섰다고 침):
//     물 갈래 = 네 이웃(±32 px)에 큰 물 · 우물 칸 · 개울 칸(`tryGather` 14268 줄과 같은 술어) · 그중 민물(바다 아님) 따로
//     덤불 = 열매 덤불(체력 > 0) 이 줍는 거리(GATHER_RANGE 48 px) 안
//   셋이 겹치는 칸(물 갈래 + 덤불) = E 가 덤불을 못 줍는 칸. "가장 가까운 것 먼저"(칸 가운데 ↔ 덤불 < 칸 가운데 ↔ 가장 가까운 물 칸 가운데)였다면 덤불로 바뀌는 칸.
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39970)), DB_PATH: process.argv[2], ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0' });
const OUT = process.argv[3];
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const SV = Zone.__t2002Bind().SimVillages;
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function mkWs() { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
(async () => {
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  for (let k = 0; k < 12; k++) { const r = H._shelterBackfill(); if (!(r.left > 0)) break; await sleep(600); }
  const byName = Object.fromEntries(VL().map((v) => [v.name, v]));
  const ws = mkWs(); B.wss.emit('connection', ws, { url: `/?username=&name=t2175bw&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2175' }, socket: ws._socket, method: 'GET' });
  let p = null; for (let i = 0; i < 400 && !p; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) p = q; }
  const out = { range: 48, vil: {} };
  const waterAt = (x, y) => H.isWaterTileLocal(x, y) || H._wellCellAt(x, y) || H._streamDrinkAt(x, y);
  for (const n of ['농촌22', '어촌1', '광산4', '임업2']) { const v = byName[n]; const sh = v && SV.shelterOf(v.dbId); if (!sh) { out.vil[n] = { err: 'no shelter' }; continue; }
    // 60걸음 원을 덮게 몸을 옮겨 청크를 깨운다
    const seen = new Map();
    for (let oy = -1920; oy <= 1920; oy += 640) for (let ox = -1920; ox <= 1920; ox += 640) { p.x = sh.x + ox; p.y = sh.y + oy;
      for (let i = 0; i < 40 && !B.activeKeys().has(CM.keyOf(Math.floor(p.x / S / cs), Math.floor(p.y / S / cs))); i++) await sleep(50);
      await sleep(300);   // 청크는 몸이 떠나면 내려간다 — 자리마다 그때 깨어 있는 덤불을 모은다
      for (const r of H.resources.values()) if (r && /berry|bush|fruit/.test(String(r.type)) && !(r.hp <= 0) && Math.hypot(r.x - sh.x, r.y - sh.y) <= 62 * S) seen.set(r.id != null ? r.id : r.x + ',' + r.y, { x: r.x, y: r.y, type: r.type }); }
    const bushes = [...seen.values()];
    const types = {}; for (const r of bushes) types[r.type] = (types[r.type] || 0) + 1;
    const cx = Math.floor(sh.x / S), cy = Math.floor(sh.y / S);
    let cells = 0, wcells = 0, both = 0, bothFresh = 0, bothSea = 0, nearer = 0, nearerFresh = 0; const ex = [];
    for (let dy = -60; dy <= 60; dy++) for (let dx = -60; dx <= 60; dx++) { if (dx * dx + dy * dy > 3600) continue;
      const x = (cx + dx) * S + S / 2, y = (cy + dy) * S + S / 2; if (H.isTerrainBlockedLocal(x, y)) continue; cells++;
      const nb = [[32, 0], [-32, 0], [0, 32], [0, -32]].filter(([a, b]) => waterAt(x + a, y + b)); if (!nb.length) continue; wcells++;
      const sea = nb.some(([a, b]) => H.isSeaTileLocal(x + a, y + b));   // `tryGather` 은 네 이웃을 차례로 보다 첫 물 칸에서 갈래를 정함 — 바다가 하나라도 있으면 바다 갈래일 수 있다
      const first = nb[0]; const firstSea = H.isSeaTileLocal(x + first[0], y + first[1]);
      let bd = Infinity; for (const r of bushes) { const d = Math.hypot(r.x - x, r.y - y); if (d < bd) bd = d; }
      if (!(bd <= 48)) continue; both++; if (firstSea) bothSea++; else bothFresh++;
      if (bd < 32) { nearer++; if (!firstSea) nearerFresh++; }
      if (ex.length < 4) ex.push({ dx, dy, bushPx: Math.round(bd), water: firstSea ? 'sea' : 'fresh', anySea: sea });
    }
    out.vil[n] = { cells, waterCells: wcells, bushes: bushes.length, types, bushWater: both, fresh: bothFresh, sea: bothSea, nearestFirstChange: nearer, nearestFirstChangeFresh: nearerFresh, ex };
  }
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
