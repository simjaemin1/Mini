#!/usr/bin/env node
// (@regress 없음 · T2197 덧) 넷 켬 날 100 DB 로 존을 띄워 hook184q 가 견적을 적으면 끈다. 쓰는 법: T2054_SEED_DB=<db> node 계측/T2197_2026-12-13/quote197.js <출력 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = []; process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); await FB.waitUp(c, /central server up on/, { name: 'central' });
  const Q = path.join(OUT, 'quotes.json');
  boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: '0', NODE_OPTIONS: `--require ${path.join(__dirname, 'hook197q.cjs')}`, T2197_OUT: Q });
  for (let i = 0; i < 900 && !fs.existsSync(Q); i++) await new Promise((r) => setTimeout(r, 2000));
  console.log(fs.existsSync(Q) ? 'DONE' : 'NO'); process.exit(0);
})();
