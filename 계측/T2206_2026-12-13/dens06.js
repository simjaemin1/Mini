#!/usr/bin/env node
// (@regress 없음 · T2206 · 값 무변) 51 마을 둘레 청크(wild97 와 같은 땅)에서 숲 · 가장자리 칸 넓이(1 칸 = 1 m · 2 칸 걸러 표본 × 4)와 벌통 · 버섯밭 · 나물밭 개체 수 → km² 당.
//   쓰는 법: T450_WILD_GROVES=1 node 계측/T2206_2026-12-13/dens06.js <날 100 db> <출력 json> [반경 청크 = 8]
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts/lib-port')).noCentral();
const DB = process.argv[2], OUT = process.argv[3], RC = +(process.argv[4] || 8);
const { DatabaseSync } = require('node:sqlite');
const vils = new DatabaseSync(DB, { readOnly: true }).prepare("select name,cx,cy from villages").all();
const TMP = require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2206_dens');
process.env.ZONE_ID = 'hanbando'; process.env.PORT = String(require(path.join(ROOT, 'scripts/lib-port')).port(37792)); process.env.DB_PATH = path.join(TMP, 'z.db');
for (const k of ['ENABLE_VILLAGES', 'ENABLE_WILDLIFE', 'ENABLE_BANDITS', 'ENABLE_ROADS']) process.env[k] = '0';
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
require(path.join(ROOT, 'server/zone.js')).__testBind(); console.log = _l;
const CH = require(path.join(ROOT, 'server/chunk.js'));
const ZC = require(path.join(ROOT, 'server/zone-config.js')); const zone = (ZC.ZONES || ZC.zones || ZC).hanbando;
const seen = new Set(); const cells = { forest: 0, edge: 0, riverside: 0, plain: 0, none: 0 }; const ent = { mushroom_patch: 0, beehive: 0, greens_patch: 0 };
for (const v of vils) {
  const ccx = Math.floor((v.cx * 32 + 16) / 1024), ccy = Math.floor((v.cy * 32 + 16) / 1024);
  for (let dx = -RC; dx <= RC; dx++) for (let dy = -RC; dy <= RC; dy++) {
    const cx = ccx + dx, cy = ccy + dy, k = cx + ',' + cy; if (cx < 0 || cy < 0 || seen.has(k)) continue; seen.add(k);
    let r = []; try { r = CH.generateChunkResources('hanbando', zone.biome, cx, cy, 1024, null, 100) || []; } catch (e) {}
    for (const x of r) if (x.type in ent) ent[x.type]++;
    for (let i = 0; i < 32; i += 2) for (let j = 0; j < 32; j += 2) { const c = CH._wildClass('hanbando', cx * 1024 + i * 32 + 16, cy * 1024 + j * 32 + 16); cells[c || 'none'] += 4; }
  }
}
const km = (n) => n / 1e6;
const out = { on: process.env.T450_WILD_GROVES === '1', chunks: seen.size, cellsM2: cells, ent,
  perKm2: { beehive_forest: ent.beehive / km(cells.forest), mushroom_forest: ent.mushroom_patch / km(cells.forest), greens_edge: ent.greens_patch / km(cells.edge) },
  forestKm2: km(cells.forest), edgeKm2: km(cells.edge), WILD_P: { forest: CH.WILD.D.forest[0] / CH.WILD.D.forest[1], edge: CH.WILD.D.edge[0] / CH.WILD.D.edge[1] } };
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); _l(JSON.stringify(out)); process.exit(0);
