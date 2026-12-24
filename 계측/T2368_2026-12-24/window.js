// T2368 4 — 구운 세계(t1308 체크포인트)를 **실제 시계**로 이어 하루 마감 창 길이를 잰다.
// 실행: node 계측/T2368_2026-12-24/window.js <ck 폴더> <나올 파일> <하루 ms> <잴 분>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const S = path.resolve(__dirname, '../../scripts'); require(path.join(S, 'lib-port')).noCentral();
const [CK, OUT, DAY, MIN] = process.argv.slice(2);
(async () => {
  const W = fs.mkdtempSync('/tmp/t2368-win-'); for (const f of fs.readdirSync(CK)) fs.copyFileSync(path.join(CK, f), path.join(W, f));
  const day = +fs.readFileSync(path.join(CK, 'day'), 'utf8'), st = JSON.parse(fs.readFileSync(path.join(CK, `stop-${day}.json`), 'utf8'));
  const T = require(path.join(S, 't577-server-run'));
  Object.assign(process.env, { VILLAGE_DAY_MS: DAY, VILLAGE_CARAVAN_MAX: process.env.VILLAGE_CARAVAN_MAX || '0', T400_BUILD_ACT: process.env.T400_BUILD_ACT || '0' });
  const env = T.kidEnv({ seed: 7, port: await T.freePort(), db: path.join(W, 'w.db'), out: path.join(W, 'o.json'), days: 9999 });
  Object.assign(env, { T577_RESUMED: '1', T577_STATE: path.join(W, 'state.json'), T740_FORCE_JUMP: '0', T740_CLOCK_AT: String(st.at), T2368_WIN: OUT,
    NODE_OPTIONS: `-r ${path.join(S, 't740-side-hook.js')} -r ${path.join(__dirname, 'window-hook.cjs')}`, T1627_NO_SIDE: '1' });
  try { fs.unlinkSync(OUT); } catch (e) {}
  const p = spawn(process.execPath, ['-r', path.join(S, 't577-server-hook.js'), path.resolve(S, '../server/zone.js')], { cwd: path.dirname(S), env, stdio: ['ignore', 'pipe', 'pipe'] });
  const l = fs.createWriteStream(OUT + '.log'); p.stdout.pipe(l); p.stderr.pipe(l);
  p.on('exit', (c) => { console.log('존 끝', c); process.exit(0); });
  setTimeout(() => p.kill('SIGKILL'), +MIN * 60000);
})();
