// dayrun.js <TAG> <secs> — onb 하네스와 같은 존 env 로 띄우고 날 · 의뢰판을 본다
const { spawn } = require('child_process'), path = require('path'); const ROOT = '/home/user/Mini';
const tag = process.argv[2], secs = +process.argv[3] || 90;
const CDB = `/tmp/t1940/c-${tag}.db`, ZDB = `/tmp/t1940/z-${tag}.db`;
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { require('fs').unlinkSync(f + s); } catch (e) {} }
const env = { ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', VILLAGE_MAX: '4', VILLAGE_DAY_MS: '500', E2E_GIVE: '1', T1341_OWN_HOUSE: '1', TAG: tag };
const P = [];
const one = (f, e) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, process.env, e), stdio: ['ignore', 'ignore', 'ignore'] }); P.push(p); return p; };
one('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando', NODE_OPTIONS: '' });
one('zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', NODE_OPTIONS: '--require /tmp/t1940/day-hook.cjs' }, env));
setTimeout(() => { for (const p of P) p.kill('SIGKILL'); process.exit(0); }, secs * 1000);
