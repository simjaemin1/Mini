// T2279(T2274 live-run 그대로 + 몸 동기 훅 sync-hook.cjs 를 who-hook 뒤에) — T2274(T2128 판틀 그대로 · 경로만) — (T2117 판틀 그대로 · 훅만 who-hook) 뜬 세계(live-d100b · t1308 체크포인트)를 **실제 시계**로 그 자리에서 띄운다(체크포인트 DB 를 일터로 복사하지 않음 — 상자 디스크 · 그 사본은 판 뒤 버림).
//   env = t1308 `segment()` 끝 마디 꼴 그대로(`T577.kidEnv` · 프리로드 t722 · t740 · t1308-keep · 잇기 `T577_RESUMED` · `T740_FORCE_JUMP=0` · 벽시계 `T740_CLOCK_AT`) + `T745_VCLOCK=0`.
//   NODE_OPTIONS 맨 앞에 밖 걸음 훅(`out-hook.cjs`). `T2128_LIVE_MIN` 분 뒤 SIGTERM.
//   node live-run.js <풀어 놓은 폴더(ck/ · progress.json)> <훅 결과 머리>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), DIR = process.argv[2], OUTP = process.argv[3];
const P = JSON.parse(fs.readFileSync(path.join(DIR, 'progress.json'), 'utf8'));
Object.assign(process.env, P.env || {}); delete process.env.NODE_OPTIONS; process.env.T745_VCLOCK = '0';
const T577 = require(path.join(ROOT, 'scripts', 't577-server-run'));
(async () => {
  const from = P.ck, DB = path.join(DIR, 'ck', 'w.db'), STATE = path.join(DIR, 'ck', 'state.json');
  const port = await T577.freePort();
  const env = T577.kidEnv({ seed: P.seed, port, db: DB, out: path.join(DIR, 'live.json'), days: from + 5 });
  const pre = ['t722-stop-hook.js', 't740-side-hook.js', 't1308-keep-hook.js'].map((f) => `--require ${path.join(ROOT, 'scripts', f)}`);
  env.NODE_OPTIONS = require(path.join(ROOT, 'scripts', 'lib-heap')).withHeap([`--require ${path.join(ROOT, '계측', 'T2274_2026-12-18', 'who-hook.cjs')}`, `--require ${path.join(__dirname, 'sync-hook.cjs')}`].concat(pre).join(' '));
  env.T577_STATE = STATE; env.T2128_OUT_FILE = OUTP;
  const S0 = JSON.parse(fs.readFileSync(path.join(DIR, 'ck', `stop-${from}.json`), 'utf8'));
  env.T577_RESUMED = '1'; env.T740_FORCE_JUMP = '0'; env.T1308_KEEP_IN = path.join(DIR, 'ck', `keep-${from}.json`); env.T740_CLOCK_AT = String(S0.at);
  const lf = fs.createWriteStream(path.join(DIR, 'live.log'));
  const child = spawn(process.execPath, ['-r', path.join(ROOT, 'scripts', 't577-server-hook.js'), path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(lf); child.stderr.pipe(lf);
  const t = setTimeout(() => { try { child.kill('SIGTERM'); } catch (e) {} setTimeout(() => { try { child.kill('SIGKILL'); } catch (e) {} }, 60000); }, (+(process.env.T2128_LIVE_MIN || 30)) * 60000);
  child.on('exit', (c) => { clearTimeout(t); console.log('exit', c); process.exit(0); });
})();
