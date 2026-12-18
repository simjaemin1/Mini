#!/usr/bin/env node
// T2255 실제 길 한 판(값 무변 · 판틀) — 브라우저 손님 하나가 마을 밖 야생에서 굶어 쓰러져 죽고(정본 `__e2e_body` → T44 → 창 소진 → `_deathDrop`),
// 존을 곱게 내렸다(SIGTERM) 같은 DB 로 다시 띄운 뒤, 같은 손님이 다시 들어와 죽은 자리로 가서(teleport_debug) 인벤 패널 '바닥' 칸에서 꾸러미를 보고 줍는다.
// 손잡이: 기본(켬) · `T2255_DEATH_KEEP=0` 을 주면 끔 팔(다시 띄운 뒤 '바닥' 칸 0 이어야).
// 그림 → OUT(기본 /mnt/project-files/T2255/) · 실행: node 계측/T2255_2026-12-14/realpath.js
'use strict';
const ROOT = require('path').join(__dirname, '..', '..');
process.chdir(ROOT);
require(ROOT + '/scripts/lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const FB = require(ROOT + '/scripts/fixture-boot');
const FixClock = require(ROOT + '/scripts/fixture-clock.js');
const NM = require(ROOT + '/scripts/lib-notice-mark');
const OFFARM = process.env.T2255_DEATH_KEEP === '0';
const OUT = process.env.OUT || ('/mnt/project-files/T2255/' + (OFFARM ? 'off' : 'on'));
fs.mkdirSync(OUT, { recursive: true });
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/t2255rp-central-${process.pid}.db`, ZDB = `/tmp/t2255rp-zone-${process.pid}.db`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);
const res = { arm: OFFARM ? 'off' : 'on' };
const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const lf = fs.createWriteStream(path.join(OUT, `${name}.log`), { flags: 'a' });
  p.stdout.pipe(lf); p.stderr.pipe(lf);
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} } });
const ZENV = { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
  ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
  DOWN_RESCUE_WINDOW_MS: '60000', DOWN_RESCUE_HOLD_MS: '20000', DOWN_WAKE_GAMEMIN: '3' };
(async () => {
  const c = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  let z = boot('zone1', 'zone.js', ZENV);
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  log('central', (await cu).ok, 'zone', (await zu).ok);
  await sleep(6000);
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 720 }, deviceScaleFactor: 2 });
  const A = await ctx.newPage();
  const enterWorld = async () => {
    await A.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    const e = await A.$('#enter'); if (e) await e.click();
    await FixClock.waitInWorld(A); await sleep(1800);
    return A.evaluate(() => !!(window.__inWorld && window.__inWorld()));
  };
  res.enter1 = await enterWorld();
  log('enter1', res.enter1, 'pid', await A.evaluate(() => window.__myPid || null));
  const snap = (n) => A.screenshot({ path: path.join(OUT, n + '.png') });
  let OFF = { x: 0, y: 0 };
  const rawAbs = () => A.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : window.__getMyAbs()));
  const absOf = async () => { const a = await rawAbs(); return a ? { x: a.x - OFF.x, y: a.y - OFF.y } : a; };
  const warp = async (x, y, tries) => { for (let i = 0; i < (tries || 12); i++) { await A.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a | 0, y: b | 0 }), [Math.round(x), Math.round(y)]); await sleep(1000); const p = await absOf(); if (p && Math.hypot(p.x - x, p.y - y) < 600) return p; } return absOf(); };
  const downOpen = () => A.evaluate(() => { const el = document.getElementById('downPanel'); return !!(el && !el.classList.contains('hidden')); });
  const { DatabaseSync } = require('node:sqlite');
  let rows = [];
  { const db = new DatabaseSync(ZDB); for (let i = 0; i < 60 && !rows.length; i++) { rows = db.prepare('SELECT id, name, cx, cy FROM villages WHERE zone = ?').all('hanbando'); if (!rows.length) await sleep(1000); } db.close(); }
  const V = rows[0], vx = V.cx * 32 + 16, vy = V.cy * 32 + 16;
  { await A.evaluate(() => { window.__notices = []; }); const tg = await NM.mark(A);
    await A.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [vx, vy]);
    const nz = (await NM.waitSince(A, tg, (l) => l.some((t) => /텔레포트/.test(t)), { capMs: 15000 })).list.filter((t) => /텔레포트/.test(t));
    await sleep(300); const m = nz.length ? String(nz[nz.length - 1]).match(/\((-?\d+),\s*(-?\d+)\)/) : null; const a0 = await rawAbs();
    if (m && a0) OFF = { x: a0.x - (+m[1]), y: a0.y - (+m[2]) }; }
  const far = (x, y) => rows.every((v) => Math.hypot(v.cx * 32 + 16 - x, v.cy * 32 + 16 - y) > 2600);
  let wild = null;
  outer: for (const r of [4000, 9000, 16000, 30000]) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [0, 1]]) {
    const tx = vx + dx * r, ty = vy + dy * r; if (tx < 400 || ty < 400) continue;
    await warp(tx, ty, 3); const w = await A.evaluate(() => (window.__wx ? window.__wx() : null));
    if (!w || (w.shelter || 0) >= 0.01) continue; const p = await absOf(); if (!far(p.x, p.y)) continue; wild = p; break outer;
  }
  res.wild = wild; log('wild', wild);
  await warp(wild.x, wild.y, 8);
  await A.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 6, stone: 5, meat: 4 } }));
  await sleep(1200);
  res.invBefore = await A.evaluate(() => (window.__getInv ? window.__getInv() : null));
  await A.evaluate(() => window.__sendPrimary({ type: '__e2e_body', hunger: 0, thirst: 0, hp: 3, quiet: true }));
  let downed = false; for (let i = 0; i < 180 && !downed; i++) { await sleep(1000); downed = await downOpen(); }
  res.deathAt = await absOf(); log('downed', downed, res.deathAt);
  await snap('01-downed');
  let woke = false; for (let i = 0; i < 200 && !woke; i++) { await sleep(1000); woke = !(await downOpen()); }
  res.woke = woke; res.invAfterDeath = await A.evaluate(() => (window.__getInv ? window.__getInv() : null));
  res.wakeAt = await absOf(); log('woke', woke, res.invAfterDeath);
  await snap('02-woke-elsewhere');
  await sleep(6000);   // 5초 쓸기 한 번 넘김(표에 실림)
  // ── 존을 곱게 내린다(정본 SIGTERM → gracefulShutdown → _shutdownFlush) ──
  const gone = new Promise((r) => z.once('exit', (code, sig) => r({ code, sig })));
  z.kill('SIGTERM'); res.zoneExit = await gone; log('zone exit', res.zoneExit);
  { const db = new DatabaseSync(ZDB); try { res.rowsAfterStop = db.prepare('SELECT j FROM lot_floor_items').all().map((r) => { const o = JSON.parse(r.j); return { item: o.item, count: o.count, keep: o.keep || 0, x: Math.round(o.x), y: Math.round(o.y) }; }); } catch (e) { res.rowsAfterStop = 'ERR ' + e.message; } db.close(); }
  log('rows after stop', JSON.stringify(res.rowsAfterStop));
  z = boot('zone2', 'zone.js', ZENV);
  res.zone2 = (await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 })).ok;
  log('zone2 up', res.zone2); await sleep(6000);
  res.enter2 = await enterWorld(); log('enter2', res.enter2);
  // 죽은 자리 곁(200px)으로 옮긴 뒤 몇 걸음 걸어서 닿는다(키보드 — 서버가 받는 걸음 그대로)
  await warp(res.deathAt.x - 200, res.deathAt.y, 8);
  await A.keyboard.down('d'); await sleep(2600); await A.keyboard.up('d'); await sleep(800);
  let here = await absOf(); if (Math.hypot(here.x - res.deathAt.x, here.y - res.deathAt.y) > 70) { await warp(res.deathAt.x, res.deathAt.y + 4, 6); here = await absOf(); res.warpedLast = true; }
  res.atReturn = here; res.distReturn = Math.round(Math.hypot(here.x - res.deathAt.x, here.y - res.deathAt.y));
  await A.evaluate(() => { if (window.openInvWithContainer) window.openInvWithContainer(null); }); await sleep(1500);
  const grows = await A.evaluate(() => [...document.querySelectorAll('[data-drag]')].map((e) => { try { return JSON.parse(e.dataset.drag); } catch (x) { return null; } }).filter((d) => d && d.kind === 'ground'));
  res.groundRows = grows.map((r) => `${r.item}×${r.n}`); log('ground rows', res.groundRows);
  await snap('03-after-restart-ground');
  res.invBeforePick = await A.evaluate(() => (window.__getInv ? window.__getInv() : null));
  for (const r of grows) { await A.evaluate((ids) => window.__sendPrimary({ type: 'pickup_item', giIds: ids }), (r.giIds || []).slice(0, 64)); await sleep(600); }
  await sleep(1500);
  res.invAfterPick = await A.evaluate(() => (window.__getInv ? window.__getInv() : null));
  await A.evaluate(() => { if (window.openInvWithContainer) window.openInvWithContainer(null); }); await sleep(1200);
  await snap('04-picked');
  await sleep(6000);
  { const db = new DatabaseSync(ZDB); try { res.rowsAfterPick = db.prepare('SELECT COUNT(*) n FROM lot_floor_items').get().n; } catch (e) { res.rowsAfterPick = 'ERR'; } db.close(); }
  log(JSON.stringify(res));
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(res, null, 1));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(Object.assign(res, { err: String(e && e.stack || e) }), null, 1)); process.exit(1); });
