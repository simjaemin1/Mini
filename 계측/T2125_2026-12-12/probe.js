// T2125 — 기점 핀(E2E_WORLD_EPOCH)이 몸 시계(econ 날)까지 겨울로 만드나(봇 판 아님 · 부팅 · 읽기만)
'use strict';
const path = require('path'); const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39970)), DB_PATH: process.argv[2] });
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const H = Zone.__testBind(); const SV = Zone.__t2002Bind().SimVillages; const C = require(ROOT + '/server/zone-config');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const rows = [];
  for (let i = 0; i < 24; i++) { await sleep(5000);
    let e = null; try { e = SV.econDayT(Date.now()); } catch (x) { e = String(x); }
    rows.push({ s: (i + 1) * 5, zday: H.zoneGameDay(), econT: e, econSeason: Number.isFinite(e) ? H.Events.seasonOf(Math.floor(e)) : null, zSeason: H.Events.seasonOf(H.zoneGameDay()), epoch: C.WORLD.worldEpoch, vils: (SV.villages && (SV.villages.size || SV.villages.length)) || 0 });
    if (rows.length > 3 && Number.isFinite(e) && rows[rows.length - 2].vils) break; }
  process.stdout.write('@@' + JSON.stringify(rows) + '\n'); process.exit(0);
})();
