#!/usr/bin/env node
// [T2350] 데우기 값이 접속 화면에서 정말 치러지나 — central 만 띄우고 로비를 열어, 데운 뒤 --wait ms 지나 산 GL 문맥에서 1화소를 읽는 데 걸린 ms(0 에 가까우면 다 치른 것).
// 쓰는 법: bash run.sh <이름> lobbyprobe.js - 0 [--wait 1500]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base'), D = +arg('--day', '319'), WALK = +arg('--walk', '120'), OUTF = arg('--out', '/tmp/t2348.json'), ONLY = arg('--only', '').split(',').filter(Boolean);
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2348-'));
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(OUTF + '.' + path.basename(f) + '.log'); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }


(async () => {
  const c = boot(ROOT + '/server/central.js', { PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  for (let k = 0; k < 3; k++) {
    const cx = await br.newContext({ viewport: { width: 1100, height: 800 } }), pg = await cx.newPage(); await pg.goto('http://localhost:3010/', { waitUntil: 'load' });
    try { await pg.waitForFunction(() => _mgl.ok === true, null, { timeout: 15000 }); } catch (e) { console.log('안 데워짐', await pg.evaluate(() => [_mgl.ok, _gtexReady])); }
    await sleep(+arg('--wait', '1500')); console.log('읽기 ms', await pg.evaluate(() => { const t = performance.now(); _mgl.gl.readPixels(0, 0, 1, 1, _mgl.gl.RGBA, _mgl.gl.UNSIGNED_BYTE, new Uint8Array(4)); return +(performance.now() - t).toFixed(1); })); await cx.close();
  }
  await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
