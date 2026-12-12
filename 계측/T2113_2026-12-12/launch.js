// T2113 ② 런처 — 현지 몫(spawn 근처 = 존 가운데)이 0.45 가 될 때까지 기다렸다가 띄운다. 기점은 게임 날 D + 그 몫이 되게(빛 · 계절 · 날 한 시계).
//   node launch.js <on|off> <D> <db> <log>
'use strict';
const path = require('path'), cp = require('child_process'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const C = require(ROOT + '/server/zone-config');
const [arm, D, db, log] = [process.argv[2], +process.argv[3], process.argv[4], process.argv[5]];
const Z = C.ZONES.hanbando, xc = Z.worldOffsetX + Z.zoneWidth / 2, DAY = 1440000;
(async () => {
  let w = 0; while (true) { const L = C.localPhase(xc, Date.now()); if (L >= 0.43 && L < 0.53) break; await new Promise((r) => setTimeout(r, 5000)); w += 5; }
  const now = Date.now(), L = C.localPhase(xc, now), epoch = Math.round(now - (D + L) * DAY);
  fs.writeFileSync(log + '.meta', JSON.stringify({ waitedSec: w, L, epoch, D }) + '\n');
  const env = Object.assign({}, process.env, { VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', E2E_WORLD_EPOCH: String(epoch) });
  const r = cp.spawnSync(process.execPath, ['--experimental-sqlite', '-r', ROOT + '/scripts/lib-epoch-pin.js', path.join(__dirname, 'firstnight.js'), db, arm], { env, cwd: ROOT, maxBuffer: 1 << 28, encoding: 'utf8' });
  fs.writeFileSync(log, (r.stdout || '') + '\n--stderr--\n' + String(r.stderr || '').slice(-4000));
})();
