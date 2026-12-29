'use strict';
// [T2447] 봄 새 세계(손님 판틀과 같은 11:00 시작 · 실제 시계)를 손님 없이 첫 마감까지 흘려 `ear-hook.js` 의 표를 뜬다 — node ear-run.js <나갈 json> [세계 db] [날]  (봄 약 18분)
const { spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os'), ROOT = path.join(__dirname, '..', '..');
const C = require(path.join(ROOT, 'server', 'zone-config')), [, , OUT, BASE, DAYN] = process.argv, D = +(DAYN || 0), DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'ear-')), refX = HZ.worldOffsetX + 1310 * 32, now0 = Date.now(), shift = Math.round((((0.22 - C.localPhase(refX, now0)) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
if (BASE && BASE !== 'none') fs.copyFileSync(BASE, W + '/z.db');
const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch) }, opt = `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`;
const go = (f, env, log) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, process.env, PIN, env), stdio: ['ignore', fs.openSync(log, 'w'), 'inherit'] }); return p; };
const c = go('central.js', { PORT: '3110', DB_PATH: W + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando', NODE_OPTIONS: opt }, W + '/c.log');
const z = go('zone.js', { PORT: '3120', ZONE_ID: 'hanbando', DB_PATH: W + '/z.db', CENTRAL_URL: 'http://localhost:3110', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', EAR_OUT: path.resolve(OUT), NODE_OPTIONS: `${opt} -r ${path.join(__dirname, 'ear-hook.js')}` }, OUT + '.log');
z.on('exit', (k) => { c.kill('SIGKILL'); fs.rmSync(W, { recursive: true, force: true }); process.exit(k || 0); });
