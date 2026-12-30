#!/usr/bin/env node
// T2475 — 입질과 끌어올리는 찌를 진짜 화면에서 찍는다(앞뒤는 옛 나무 · 새 나무에서 한 번씩).  node shot.js <나올 폴더>
//   무는 종은 잉어 하나로(T2354 only-fish.js) · 나머지는 제품 기본. 끌어올리는 동안 화면이 그린 프레임 수와 글도 적는다.
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const FB = require(path.join(ROOT, 'scripts/fixture-boot')), C = require(path.join(ROOT, 'server/zone-config')), P = require(path.join(ROOT, 'scripts/lib-port')), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), procs = [];
process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
P.hold(3010, 3020);
const HZ = C.ZONES.hanbando, DAY = C.WORLD.dayLengthMs, S0 = [42448, 75216], now0 = Date.now(), shift = Math.round((((0.45 - C.localPhase(HZ.worldOffsetX + S0[0], now0)) % 1) + 1) % 1 * DAY), epoch = Math.round(now0 + shift - C.localPhase(HZ.worldOffsetX + HZ.zoneWidth / 2, now0 + shift) * DAY);
const only = '/tmp/t2475-only.txt'; fs.writeFileSync(only, 'carp');
const env = Object.assign({}, process.env, { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), FISH_ONLY_FILE: only, NODE_OPTIONS: `-r ${ROOT}/scripts/lib-epoch-pin.js -r ${ROOT}/계측/T2354_2026-12-23/only-fish.js` }), dir = fs.mkdtempSync('/tmp/t2475s-');
const boot = (f, e) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, env, e), stdio: ['ignore', 'pipe', 'pipe'] }), l = fs.createWriteStream(path.join(dir, f + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; };
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: dir + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: dir + '/z.db', CENTRAL_URL: 'http://localhost:3010', VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', FISH_WIN_BASE_MS: '3000', FISH_WIN_MIN_MS: '2200', FISH_WAIT_BASE_MS: '1500', FISH_WAIT_MAX_MS: '4000', VILLAGE_DAY_MS: '1440000' });
  const [a, b] = await Promise.all([FB.waitUp(c, /central server up on/, { name: 'central' }), FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 })]); if (!a.ok || !b.ok) throw new Error('기동');
  const { chromium } = require('playwright'), br = await chromium.launch(), page = await br.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: +process.env.DSF || 1 }), R = { errs: [], tries: [] };
  page.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 200)));
  await page.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await page.click('#enter');
  for (let i = 0; i < 80 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  const send = (o) => page.evaluate((o) => window.__sendPrimary(o), o); await sleep(2000);
  for (let i = 0; i < 4; i++) { await send({ type: 'teleport_debug', x: S0[0], y: S0[1] }); await sleep(900); }
  await page.evaluate(() => { if (window.__rainForce) window.__rainForce({ precip: 0 });
    window.__T = []; let st = null; const f = () => { const s = window.__fishState ? window.__fishState.state : 'idle', t = performance.now(); if (s !== st) { window.__T.push([s, Math.round(t), 0]); st = s; } window.__T[window.__T.length - 1][2]++; requestAnimationFrame(f); }; f();
  });
  const rod = async () => { await send({ type: '__e2e_give', items: { twig: 4, fiber: 8, stick: 4 } }); await sleep(400); await send({ type: 'craft', recipe: 'crude_rod' }); await sleep(500); await send({ type: 'equip', tool: 'crude_rod' }); await sleep(800); };
  await rod(); const key = () => page.evaluate(() => window.__sendPrimary({ type: 'fish_cast', seen: 1 })), st = () => page.evaluate(() => window.__fishState ? window.__fishState.state : null);
  const snap = (n) => page.screenshot({ path: path.join(OUT, n + '.png') });
  // 화면이 실제로 그린 프레임을 받는다(찍느라 멎지 않게) — 받은 때를 페이지 시계로 옮겨 끌어올리는 동안의 것만 고른다
  const cdp = await page.context().newCDPSession(page), FR = []; cdp.on('Page.screencastFrame', (f) => { FR.push([f.metadata.timestamp * 1000, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); const org = await page.evaluate(() => performance.timeOrigin);
  for (let k = 0; k < 8; k++) { FR.length = 0;   // 물고 0.6초 뒤에 챈다(입질 그림을 받으려고 창을 넓혔다) · 입질 한 장 · 끌어올리는 처음과 끝
    await page.evaluate(() => { window.__T.length = 0; window.__T.push(['-', 0, 0]); window.__fishLast = null;
      const h = setInterval(() => { if (window.__fishState && window.__fishState.state === 'bite') { clearInterval(h); setTimeout(() => window.__sendPrimary({ type: 'fish_cast', seen: 1 }), 600); } }, 10); });
    await page.click('canvas', { position: { x: 5, y: 5 } }).catch(() => {}); await page.keyboard.press('Shift+KeyF');
    let s = null; const h0 = Date.now(); await sleep(400); while (Date.now() - h0 < 60000) { s = await st(); if (s === 'fight' || !s) break; await sleep(15); }
    await sleep(1600); const L = await page.evaluate(() => ({ t: window.__T, last: window.__fishLast })); R.tries.push(L);
    const i = L.t.findIndex((x) => x[0] === 'fight'); if (L.last && i > 0) { const [z, a, b] = [L.t[i - 1][1] + org, L.t[i][1] + org, L.t[i + 1][1] + org], F = FR.filter((f) => f[0] > a + 60 && f[0] < b), G = FR.filter((f) => f[0] > z + 100 && f[0] < a); R.frames = F.map((f) => Math.round(f[0] - a)); R.fightMs = Math.round(b - a);
      if (F.length >= 2 && G.length) { const w = (n, f) => fs.writeFileSync(path.join(OUT, n), Buffer.from(f[1], 'base64')); w('1-입질.jpg', G[G.length - 1]); w('2-끌어올리기-처음.jpg', F[0]); w('3-끌어올리기-끝.jpg', F[F.length - 1]); break; } } await sleep(1000);
  }
  fs.writeFileSync(path.join(OUT, 'shot.json'), JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
