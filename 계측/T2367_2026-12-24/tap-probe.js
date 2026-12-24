#!/usr/bin/env node
// (@regress 없음 — 계측 · T2367) 크로미움 화면을 조여(CDP) 초당 장수마다 두 줄을 잰다:
//   ① 우클릭 — 누름 → 뗌 사이에 제품이 잰 ms(400 넘으면 홀드로 읽혀 메뉴가 없다): 종전 꼴(하나씩 답을 기다림) ↔ 한 번에(`mouse.click`)
//   ② 조준을 놓은 뒤 카메라 밀기 — 벽시계 0.9초 뒤 ↔ 0.9초와 프레임 9장 뒤 (1px 밑이어야 초록)
//   쓰는 법: node tap-probe.js [조임…=1 4 6 8 10]      `TAP_ENGINE=webkit` = 웹킷에서 조임 없이 세 번(러너 · 소리는 뺀다)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), ENG = process.env.TAP_ENGINE || 'chromium', RATES = ENG === 'webkit' ? [1, 1, 1] : process.argv.slice(2).map(Number); if (!RATES.length) RATES.push(1, 4, 6, 8, 10);
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'tap-')), procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_VILLAGES: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright')[ENG].launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1280, height: 800 } }), cdp = ENG === 'chromium' ? await pg.context().newCDPSession(pg) : null;
  if (!cdp) await require(path.join(ROOT, 'scripts', 'e2e-browser')).hush(pg);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await (await pg.$('#enter')).click(); await FX.waitInWorld(pg); await sleep(8000);
  await pg.evaluate(() => { window.__h = []; let at = 0; const cv = document.getElementById('canvas'); cv.addEventListener('mousedown', (e) => { if (e.button === 2) at = performance.now(); }, true); cv.addEventListener('auxclick', (e) => { if (e.button === 2) window.__h.push(Math.round(performance.now() - at)); }, true); });
  const frames = (n) => pg.evaluate((k) => new Promise((r) => { const t = performance.now(), f = () => (k-- > 0 ? requestAnimationFrame(f) : r(performance.now() - t)); f(); }), n);
  const look = () => pg.evaluate(() => { const a = window.__moveDbg().aimLook; return +Math.hypot(a[0], a[1]).toFixed(3); }), held = () => pg.evaluate(() => window.__h.splice(0));
  for (const rate of RATES) {
    if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate }); await sleep(2000);
    const fps = +(12000 / await frames(12)).toFixed(1), X = 760, Y = 520, o = { eng: ENG, rate, fps };
    for (let i = 0; i < 6; i++) { await pg.mouse.move(X + i, Y); await pg.mouse.down({ button: 'right' }); await pg.mouse.up({ button: 'right' }); await sleep(300); } o.old = await held();
    for (let i = 0; i < 6; i++) { await pg.mouse.click(X + i, Y, { button: 'right' }); await sleep(300); } o.once = await held();
    for (const [k, n] of [['cam900', 0], ['cam9f', 9]]) { await pg.keyboard.press('Escape'); await pg.mouse.move(X + 200, Y + 60); await pg.mouse.down({ button: 'right' }); await sleep(700); await frames(10); const f = n ? frames(n) : null; await pg.mouse.up({ button: 'right' }); await Promise.all([sleep(900), f]); o[k] = await look(); await sleep(1500); await frames(10); }
    console.log(JSON.stringify(o));
  }
  process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
