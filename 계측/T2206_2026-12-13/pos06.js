#!/usr/bin/env node
// (@regress 없음 · T2206 · 값 무변) 그림 자리 찾기 — wild97 과 같은 길로 존 모듈을 띄워 마을 둘레 청크의 군락 자리(절대 px)를 낸다.
//   쓰는 법: T450_WILD_GROVES=1 node 계측/T2206_2026-12-13/pos06.js <db> <out.json> <마을,마을…> [반경 청크 = 8]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const DB = process.argv[2], OUT = process.argv[3], NAMES = (process.argv[4] || '임업1').split(','), RC = +(process.argv[5] || 8);
const { DatabaseSync } = require('node:sqlite');
const vils = new DatabaseSync(DB, { readOnly: true }).prepare('select name,cx,cy from villages').all().filter((v) => NAMES.includes(v.name));
const TMP = require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2206_pos');
process.env.ZONE_ID = 'hanbando'; process.env.PORT = String(require(path.join(ROOT, 'scripts/lib-port')).port(37792)); process.env.DB_PATH = path.join(TMP, 'z.db');
for (const k of ['ENABLE_VILLAGES', 'ENABLE_WILDLIFE', 'ENABLE_BANDITS', 'ENABLE_ROADS']) process.env[k] = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(path.join(ROOT, 'server/zone.js')); console.log = _l;
Zone.__testBind();
const CH = require(path.join(ROOT, 'server/chunk.js'));
const ZC = require(path.join(ROOT, 'server/zone-config.js')); const zone = (ZC.ZONES || ZC.zones || ZC).hanbando;
const KINDS = ['mushroom_patch', 'greens_patch', 'beehive'];
const out = {};
for (const v of vils) {
  const X = v.cx * 32 + 16, Y = v.cy * 32 + 16, ccx = Math.floor(X / 1024), ccy = Math.floor(Y / 1024); const L = [];
  for (let dx = -RC; dx <= RC; dx++) for (let dy = -RC; dy <= RC; dy++) { let r = []; try { r = CH.generateChunkResources('hanbando', zone.biome, ccx + dx, ccy + dy, 1024, null, 100) || []; } catch (e) {}
    for (const x of r) if (KINDS.includes(x.type)) L.push({ t: x.type, x: x.x, y: x.y, d: Math.round(Math.hypot(x.x - X, x.y - Y) / 32) }); }
  L.sort((a, b) => a.d - b.d); out[v.name] = { X, Y, near: KINDS.map((k) => L.find((e) => e.t === k) || null) };
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); _l(JSON.stringify(out)); process.exit(0);
