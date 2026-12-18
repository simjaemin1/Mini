// T2215 — 서버 기준선 판틀로 날 305(12월 31일)까지 키운 t1308 체크포인트를 **로컬 꼴 실제 시계**로 그 자리에서 띄운다(T2117 live-run 꼴).
//   로컬 꼴 = 하루 24분(`VILLAGE_DAY_MS=1440000`) · 몸 무제한(`VILLAGE_NPC_CAP=Infinity`) · 집 행위 제품 기본(켬) · `T1517_WAR_SNAP=0`(하루 길이를 바꿔 전쟁 스냅이 부팅을 막지 않게) · `T745_VCLOCK=0`.
//   node live-run.js <ck 폴더(복사본 · progress.json 이 있는 곳)> <훅 결과 머리> [분 = T2215_MIN 기본 76]
//   팔 env 는 부르는 쪽이 준다(`T2128_NPC_OUT_COLD=0` · `T2215_EXIT60=1`).
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), DIR = process.argv[2], OUTP = process.argv[3];
const P = JSON.parse(fs.readFileSync(path.join(DIR, 'progress.json'), 'utf8'));
const keep = {}; for (const k of ['T2128_NPC_OUT_COLD', 'T2215_EXIT60', 'T1725_WOOD_NEED']) if (process.env[k] != null) keep[k] = process.env[k];
Object.assign(process.env, P.env || {}, keep); delete process.env.NODE_OPTIONS;
delete process.env.T400_BUILD_ACT;
Object.assign(process.env, { T745_VCLOCK: '0', VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: 'Infinity', T1517_WAR_SNAP: '0' });
const T577 = require(path.join(ROOT, 'scripts', 't577-server-run'));
(async () => {
  const from = P.ck, CK = path.join(DIR, 'ck'), DB = path.join(CK, 'w.db'), STATE = path.join(CK, 'state.json');
  const port = await T577.freePort();
  const env = T577.kidEnv({ seed: P.seed, port, db: DB, out: path.join(DIR, 'live.json'), days: from + 5 });
  Object.assign(env, { T745_VCLOCK: '0', VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: 'Infinity', T1517_WAR_SNAP: '0' }, keep);
  delete env.T400_BUILD_ACT;
  const pre = ['t722-stop-hook.js', 't740-side-hook.js', 't1308-keep-hook.js'].map((f) => `--require ${path.join(ROOT, 'scripts', f)}`);
  env.NODE_OPTIONS = require(path.join(ROOT, 'scripts', 'lib-heap')).withHeap([`--require ${path.join(__dirname, 'rest-hook.cjs')}`].concat(pre).join(' '));
  env.T577_STATE = STATE; env.T2215_OUT = OUTP;
  const S0 = JSON.parse(fs.readFileSync(path.join(CK, `stop-${from}.json`), 'utf8'));
  env.T577_RESUMED = '1'; env.T740_FORCE_JUMP = '0'; if (fs.existsSync(path.join(CK, `keep-${from}.json`))) env.T1308_KEEP_IN = path.join(CK, `keep-${from}.json`); env.T740_CLOCK_AT = String(S0.at);
  fs.writeFileSync(path.join(DIR, 'live-env.json'), JSON.stringify(Object.fromEntries(Object.entries(env).filter(([k]) => /^(T\d|VILLAGE|NODE_OPTIONS)/.test(k))), null, 1));
  const lf = fs.createWriteStream(path.join(DIR, 'live.log'));
  const child = spawn(process.execPath, ['-r', path.join(ROOT, 'scripts', 't577-server-hook.js'), path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(lf); child.stderr.pipe(lf);
  const t = setTimeout(() => { try { child.kill('SIGTERM'); } catch (e) {} setTimeout(() => { try { child.kill('SIGKILL'); } catch (e) {} }, 60000); }, (+(process.env.T2215_MIN || 76)) * 60000);
  child.on('exit', (c) => { clearTimeout(t); console.log('exit', c); process.exit(0); });
})();
