#!/usr/bin/env node
// (@regress 없음 — 계측 · T2370) 우클릭을 정한 만큼 누르고, 제품이 탭(메뉴)으로 읽었나를 센다. 조건 = 크로미움 CPU 조임 · 프레임마다 메인 스레드 멎음.
//   쓰는 법: node holdprobe.js [--old] [--n 12] [--vp 1280x800] [--ms 30,80,150] 조건…     조건: x1 x4 x6 x10(조임) · s400 s800(프레임마다 멎음 ms)
//   `--old` = 고침 앞 46-h-verbs(고친 줄의 앞 커밋 `BASE`)를 실음. 줄마다: menu = 제품이 연 메뉴 수 · hand = 사건이 난 때로 잰 누름 · handled = 처리된 때로 잰 누름.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), BASE = process.env.BASE || 'd9fee79d', A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A.splice(i, 2)[1]; };
const N = +opt('--n', 12), VP = opt('--vp', '1280x800').split('x').map(Number), MS = opt('--ms', '30,80,150').split(',').map(Number);
const iOld = A.indexOf('--old'), OLD = iOld >= 0; if (OLD) A.splice(iOld, 1);
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'hold-')), procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_VILLAGES: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright').chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: VP[0], height: VP[1] } }), cdp = await pg.context().newCDPSession(pg);
  if (OLD) { const body = execFileSync('git', ['show', `${BASE}:public/client/46-h-verbs.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }); await pg.route('**/client/46-h-verbs.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body })); }
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.evaluate(() => document.getElementById('enter').click()); await FX.waitInWorld(pg); await sleep(8000);
  await pg.evaluate(() => {
    window.__h = []; window.__stall = 0; let dn = null, upTs = 0, menus = 0; const cv = document.getElementById('canvas');
    window.showContextMenu = () => { menus++; };   // 메뉴는 세기만 한다(열린 메뉴가 다음 누름을 먹지 않게)
    cv.addEventListener('mousedown', (e) => { if (e.button === 2) dn = { ts: e.timeStamp, now: performance.now() }; }, true);
    cv.addEventListener('mouseup', (e) => { if (e.button === 2) upTs = e.timeStamp; }, true);
    let h = null; cv.addEventListener('auxclick', (e) => { if (e.button === 2 && dn) { menus = 0; h = { hand: Math.round(upTs - dn.ts), aux: Math.round(e.timeStamp - upTs), handled: Math.round(performance.now() - dn.now) }; } }, true);
    window.addEventListener('auxclick', (e) => { if (h) { h.menu = menus; window.__h.push(h); h = null; } });
    const f = () => { const t = performance.now(); while (performance.now() - t < window.__stall); requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  console.log(JSON.stringify({ src: OLD ? BASE : '지금', vp: VP.join('x'), n: N, helper: await pg.evaluate(() => typeof rmbHeldMs) }));
  // 누를 자리 — 캔버스가 맨 위인 점(작은 화면에선 판이 덮는다) · 옆으로 N 칸까지 다 캔버스
  const P = await pg.evaluate((n) => { const cv = document.getElementById('canvas'), on = (x, y) => document.elementFromPoint(x, y) === cv; for (const fy of [0.62, 0.55, 0.45, 0.7, 0.35, 0.25]) for (const fx of [0.6, 0.5, 0.45, 0.35, 0.7]) { const x = Math.round(innerWidth * fx), y = Math.round(innerHeight * fy); if (on(x - 8, y) && on(x, y) && on(x + n + 8, y)) return { x, y }; } return null; }, N);
  if (!P) throw new Error('캔버스 자리 없음');
  for (const cond of A) {
    const v = +cond.slice(1);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cond[0] === 'x' ? v : 1 }); await pg.evaluate((s) => { window.__stall = s; }, cond[0] === 's' ? v : 0); await sleep(1500);
    const frame = Math.round(await pg.evaluate(() => new Promise((r) => { let k = 10; const t = performance.now(), f = () => (k-- > 0 ? requestAnimationFrame(f) : r((performance.now() - t) / 10)); f(); })));
    for (const ms of MS) {
      await pg.evaluate(() => { window.__h.length = 0; });
      for (let i = 0; i < N; i++) {
        await pg.mouse.move(P.x + i, P.y); await sleep(Math.random() * Math.max(100, frame));
        const d = pg.mouse.down({ button: 'right' }); await sleep(ms); await Promise.all([d, pg.mouse.up({ button: 'right' })]); await sleep(60);
      }
      await sleep(300 + 2 * frame);
      const h = await pg.evaluate(() => window.__h.slice());
      console.log(JSON.stringify({ cond, frame, ms, got: h.length, menu: h.filter((x) => x.menu).length, oldRule: h.filter((x) => x.handled <= 400).length, newRule: h.filter((x) => x.hand <= 400).length, hand: h.map((x) => x.hand), handled: h.map((x) => x.handled), auxLate: Math.max(...h.map((x) => x.aux)) }));
    }
  }
  process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
