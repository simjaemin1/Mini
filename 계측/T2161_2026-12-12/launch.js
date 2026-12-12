// T2161 런처(= T2155 launch.js · 봇 wake2.js) · T2155 런처(T2134 launch.js + 날 칸 T2155_D · 미설정 320) — 마을 행 날 칸을 D 로 옮긴 첫 부팅 DB 사본에서 · 현지 몫이 T2125_LP ~ +0.04 일 때 띄움 · 존 기점 = 날 D + 그 몫
//   node launch.js <base320.db> <run.db> <out.json>
'use strict';
const path = require('path'), cp = require('child_process'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const C = require(ROOT + '/server/zone-config');
const [base, db, out] = process.argv.slice(2);
const LO = parseFloat(process.env.T2125_LP || '0.40'); const Z = C.ZONES.hanbando, xc = Z.worldOffsetX + Z.zoneWidth / 2, DAY = 1440000, D = parseInt(process.env.T2155_D || '320', 10);
(async () => {
  let w = 0; while (true) { const L = C.localPhase(xc, Date.now()); if (L >= LO && L < LO + 0.04) break; await new Promise((r) => setTimeout(r, 5000)); w += 5; }
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(db + s); } catch (e) {} }
  fs.copyFileSync(base, db);
  const now = Date.now(), L = C.localPhase(xc, now), epoch = Math.round(now - (D + L) * DAY);
  fs.writeFileSync(out + '.meta.json', JSON.stringify({ waitedSec: w, L, epoch, D }) + '\n');
  const env = Object.assign({}, process.env, { VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', E2E_WORLD_EPOCH: String(epoch) });
  for (const k of ['T1565_FIRE_FUEL', 'T2071_FIRE_ON_FLOOR', 'T1518_FUEL_COLD']) delete env[k];
  const r = cp.spawnSync(process.execPath, ['--experimental-sqlite', '-r', ROOT + '/scripts/lib-epoch-pin.js', path.join(__dirname, process.env.T2125_SCRIPT || 'wake2.js'), db, out], { env, cwd: ROOT, maxBuffer: 1 << 28, encoding: 'utf8' });
  fs.writeFileSync(out + '.stderr.txt', String(r.stderr || '').slice(-6000));
})();
