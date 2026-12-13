#!/usr/bin/env node
// (@regress 없음 · T2193 덧 · 값 무변) 51 마을 가운데에서 가장 가까운 버섯밭 · 나물밭 · 벌통 · 열매 덤불 · 갯벌까지 걸음(1 걸음 = 1 칸 = 32 px).
//   세계 판 없이: 존 모듈만 띄워(마을 · 짐승 · 도적 끔 · 빈 DB) 지형을 싣고, 마을 자리는 넷 켬 날 100 DB 의 villages 표에서 읽는다.
//   개체 = `chunk.generateChunkResources`(존이 쓰는 그 함수 · 같은 날) · 갯벌 = `salt.isTidalFlat`(존 `_forageCtx` 그대로).
//   쓰는 법: node 계측/T2193_2026-12-13/wild93.js <넷 켬 db> <출력 json> [반경 청크 = 8]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const DB = process.argv[2], OUT = process.argv[3], RC = +(process.argv[4] || 8);
const { DatabaseSync } = require('node:sqlite');
const vils = new DatabaseSync(DB, { readOnly: true }).prepare("select name,cx,cy from villages").all();
const TMP = require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2193_wild');
process.env.ZONE_ID = 'hanbando'; process.env.PORT = String(require(path.join(ROOT, 'scripts/lib-port')).port(37790)); process.env.DB_PATH = path.join(TMP, 'z.db');
for (const k of ['ENABLE_VILLAGES', 'ENABLE_WILDLIFE', 'ENABLE_BANDITS', 'ENABLE_ROADS']) process.env[k] = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server/zone.js')); console.log = _l;
const H = Zone.__testBind();
const CH = require(path.join(ROOT, 'server/chunk.js')), Salt = require(path.join(ROOT, 'server/salt.js'));
const ZC = require(path.join(ROOT, 'server/zone-config.js')); const zone = (ZC.ZONES || ZC.zones || ZC).hanbando;
const KINDS = ['mushroom_patch', 'greens_patch', 'beehive', 'berry_bush'];
const cache = new Map();
const chunkRes = (cx, cy) => { const k = cx + ',' + cy; if (!cache.has(k)) { let r = []; try { r = CH.generateChunkResources('hanbando', zone.biome, cx, cy, 1024, null, 100) || []; } catch (e) {} cache.set(k, r.filter((x) => KINDS.includes(x.type)).map((x) => [x.type, x.x, x.y])); } return cache.get(k); };
const rows = [];
for (const v of vils) {
  const X = v.cx * 32 + 16, Y = v.cy * 32 + 16, ccx = Math.floor(X / 1024), ccy = Math.floor(Y / 1024);
  const best = {}; for (const k of KINDS) best[k] = null;
  for (let dx = -RC; dx <= RC; dx++) for (let dy = -RC; dy <= RC; dy++) for (const [t, x, y] of chunkRes(ccx + dx, ccy + dy)) { const d = Math.hypot(x - X, y - Y) / 32; if (best[t] == null || d < best[t]) best[t] = d; }
  // 갯벌: 칸마다(2 칸 걸러) 반경 안을 넓혀 가며 — 처음 닿는 거리
  let tid = null; const p = { x: X, y: Y, inventory: {}, floor: 0 };
  for (let r = 0; r <= RC * 32 && tid == null; r += 2) for (let a = 0; a < Math.max(1, Math.round(2 * Math.PI * r / 2)); a++) {
    const ang = a / Math.max(1, Math.round(2 * Math.PI * r / 2)) * 2 * Math.PI; const x = X + Math.cos(ang) * r * 32, y = Y + Math.sin(ang) * r * 32;
    p.x = x; p.y = y; let ctx = null; try { ctx = H._forageCtx(p); } catch (e) { break; }
    if (ctx && ctx.isSea && Salt.isTidalFlat(x, y, ctx)) { tid = r; break; }
  }
  rows.push({ name: v.name, cx: v.cx, cy: v.cy, d: Object.fromEntries(KINDS.map((k) => [k, best[k] == null ? null : Math.round(best[k])])), tidal: tid });
}
fs.writeFileSync(OUT, JSON.stringify({ rcSteps: RC * 32, rows }));
_l('DONE', rows.length);
process.exit(0);
