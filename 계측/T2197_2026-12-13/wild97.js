#!/usr/bin/env node
// (@regress 없음 · T2197 · 값 무변) T2193 wild93 의 켬 판 — `T450_WILD_GROVES=1` 로 존 모듈을 띄워 51 마을 가운데에서 가장 가까운 버섯밭 · 나물밭 · 벌통 · 머루 · 덤불까지 걸음
//   + 채집 원판(30 칸 = T450 머리말 · 채집꾼 반경) · 60 걸음 안 개체 수 + 훑은 청크 전체의 종별 개체 수. 1 걸음 = 1 칸 = 32 px.
//   쓰는 법: T450_WILD_GROVES=1 node 계측/T2197_2026-12-13/wild97.js <날 100 db> <출력 json> [반경 청크 = 8]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const DB = process.argv[2], OUT = process.argv[3], RC = +(process.argv[4] || 8);
const { DatabaseSync } = require('node:sqlite');
const vils = new DatabaseSync(DB, { readOnly: true }).prepare("select name,cx,cy from villages").all();
const TMP = require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2197_wild');
process.env.ZONE_ID = 'hanbando'; process.env.PORT = String(require(path.join(ROOT, 'scripts/lib-port')).port(37791)); process.env.DB_PATH = path.join(TMP, 'z.db');
for (const k of ['ENABLE_VILLAGES', 'ENABLE_WILDLIFE', 'ENABLE_BANDITS', 'ENABLE_ROADS']) process.env[k] = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server/zone.js')); console.log = _l;
Zone.__testBind();
const CH = require(path.join(ROOT, 'server/chunk.js'));
const ZC = require(path.join(ROOT, 'server/zone-config.js')); const zone = (ZC.ZONES || ZC.zones || ZC).hanbando;
const KINDS = ['mushroom_patch', 'greens_patch', 'beehive', 'wild_vine', 'berry_bush', 'herb'];
const cache = new Map();
const chunkRes = (cx, cy) => { const k = cx + ',' + cy; if (!cache.has(k)) { let r = []; try { r = CH.generateChunkResources('hanbando', zone.biome, cx, cy, 1024, null, 100) || []; } catch (e) {} cache.set(k, r.filter((x) => KINDS.includes(x.type)).map((x) => [x.type, x.x, x.y])); } return cache.get(k); };
const rows = [];
for (const v of vils) {
  const X = v.cx * 32 + 16, Y = v.cy * 32 + 16, ccx = Math.floor(X / 1024), ccy = Math.floor(Y / 1024);
  const best = {}, n30 = {}, n60 = {}; for (const k of KINDS) { best[k] = null; n30[k] = 0; n60[k] = 0; }
  for (let dx = -RC; dx <= RC; dx++) for (let dy = -RC; dy <= RC; dy++) for (const [t, x, y] of chunkRes(ccx + dx, ccy + dy)) {
    const d = Math.hypot(x - X, y - Y) / 32; if (best[t] == null || d < best[t]) best[t] = d; if (d <= 30) n30[t]++; if (d <= 60) n60[t]++; }
  rows.push({ name: v.name, cx: v.cx, cy: v.cy, d: Object.fromEntries(KINDS.map((k) => [k, best[k] == null ? null : Math.round(best[k])])), n30, n60 });
}
const tot = {}; for (const k of KINDS) tot[k] = 0; for (const a of cache.values()) for (const [t] of a) tot[t]++;
fs.writeFileSync(OUT, JSON.stringify({ on: process.env.T450_WILD_GROVES === '1', forageKinds: CH.forageKinds(), rcSteps: RC * 32, chunks: cache.size, tot, rows }));
_l('DONE', rows.length, JSON.stringify(tot), CH.forageKinds().join(','));
process.exit(0);
