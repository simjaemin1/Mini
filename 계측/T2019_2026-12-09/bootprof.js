// (T2019 · 줄마다 시작부터 초를 붙여 적는다)
// (T2009 복사 · FJ_ENV 로 zone env 한 칸 더함)
// T1999 덧 — 서버(central + zone)를 띄운 뒤 첫 손님 welcome 까지 몇 초(제품 기본 env · 새 DB · 손님 토큰 없이)
// node firstjoin.js <레포 트리> <태그> [<교역로 캐시 폴더>]
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.resolve(process.argv[2]), TAG = process.argv[3], RC = process.argv[4] || null;
const WS = require(path.join(ROOT, 'node_modules', 'ws'));
const OUTD = '/tmp/t2019/fj'; fs.mkdirSync(OUTD, { recursive: true });
const cP = 47110, zP = 47120, cdb = `${OUTD}/${TAG}-c.db`, zdb = `${OUTD}/${TAG}-z.db`;
for (const f of [cdb, zdb]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const base = Object.assign({}, process.env); for (const k of Object.keys(base)) if (/^(T\d|VILLAGE_|NODE_OPTIONS|ENABLE_)/.test(k)) delete base[k];
const ev = []; const t0 = Date.now(); const mark = (k, x) => { const s = +((Date.now() - t0) / 1000).toFixed(2); ev.push([s, k, x || '']); console.log(s, k, x || ''); };
const procs = []; const boot = (name, file, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, base, env), stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p);
  const lg = fs.createWriteStream(`${OUTD}/${TAG}-${name}.log`); let _part = ''; p.stdout.on('data', (b) => { { const s = _part + String(b), L = s.split('\n'); _part = L.pop(); const ts = ((Date.now() - t0) / 1000).toFixed(2); for (const l of L) lg.write(ts + ' ' + l + '\n'); } if (name === 'zone') for (const l of String(b).split('\n')) if (/선계산|표본|listening|server up|ready|준비|마을 \d+|교역로/.test(l)) mark('zone-log', l.trim().slice(0, 140)); }); p.stderr.on('data', (b) => lg.write(b)); p.on('exit', (c) => mark(name + '-exit', String(c))); return p; };
process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
(async () => {
  boot('central', 'central.js', { PORT: String(cP), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  await sleep(1500);
  const zenv = { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(cP), CENTRAL_URL: `http://localhost:${cP}` };
  if (RC) zenv.T699_ROUTE_CACHE = RC;
  Object.assign(zenv, JSON.parse(process.env.FJ_ENV || '{}')); // T2009: 끔 팔 = {"T2002_ROOF_ANYWHERE":"0"}
  const tz = Date.now(); mark('zone-spawn');
  boot('zone', 'zone.js', zenv);
  let health = false, welcome = null, tries = 0, hello = null;
  while (Date.now() - tz < 20 * 60 * 1000 && !welcome) {
    if (!health) { try { const r = await fetch(`http://localhost:${zP}/health`, { signal: AbortSignal.timeout(2000) }); if (r.ok) { health = true; mark('health'); } } catch (e) {} }
    if (health) { tries++; const r = await new Promise((res) => { let done = false; const w = new WS(`ws://localhost:${zP}`); const tt = setTimeout(() => { if (!done) { done = true; try { w.terminate(); } catch (e) {} res(null); } }, 60000);
        w.on('message', (d) => { let m; try { m = JSON.parse(d.toString()); } catch (e) { return; } if (m.type === 'conn_hello' && !hello) { hello = (Date.now() - tz) / 1000; } if (m.type === 'welcome' && !done) { done = true; clearTimeout(tt); try { w.close(); } catch (e) {} res(m); } if (m.type === 'conn_error' && !done) { done = true; clearTimeout(tt); mark('conn_error', JSON.stringify(m).slice(0, 160)); try { w.close(); } catch (e) {} res(null); } });
        w.on('error', () => { if (!done) { done = true; clearTimeout(tt); res(null); } }); });
      if (r) { welcome = (Date.now() - tz) / 1000; mark('welcome', `try ${tries}`); } else await sleep(500); }
    else await sleep(500);
  }
  const res = { tag: TAG, root: ROOT, rc: RC, firstHelloS: hello, welcomeS: welcome, tries, ev };
  fs.writeFileSync(`${OUTD}/${TAG}.json`, JSON.stringify(res, null, 1)); console.log('RESULT', JSON.stringify({ tag: TAG, hello, welcome, tries }));
  process.exit(0);
})();
