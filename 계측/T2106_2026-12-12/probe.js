#!/usr/bin/env node
// === 계측/T2106_2026-12-12/probe.js — 집 안 바닥 위 불(움집 가운데 칸)과 마당 불을 나란히 세우고 클라가 받은 값 · 그린 화소를 적는다 [T2106 가름] ===
//   T2083 shot-fire-floor 의 기동 몸 그대로 + 시각 못 박기(`lib-epoch-pin` `--tod`) + 마당 대조 불 + 땔감 넣기 + 클라 건물 값 덤프. 판정 0.
//   node 계측/T2106_2026-12-12/probe.js --outdir DIR --tod day|dusk|night [--feed 1] [--tag x]
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require(path.join(__dirname, '..', '..', 'scripts', 'fixture-boot'));
const FX = require(path.join(__dirname, '..', '..', 'scripts', 'fixture-clock'));
const EP = require(path.join(__dirname, '..', '..', 'scripts', 'lib-epoch-pin'));
const C = require(path.join(__dirname, '..', '..', 'server', 'zone-config'));
const argv = process.argv;
const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const ROOT = path.join(__dirname, '..', '..');
const OUTDIR = arg('--outdir', '/tmp/t2106-probe');
const TAG = arg('--tag', 'x');
const TOD = arg('--tod', 'day');
const FEED = +arg('--feed', 1);
const SETTLE = +arg('--settle', 5500);
const CPORT = +arg('--cport', 3010), ZPORT = +arg('--zport', 3020);
const ZENV = {};
argv.forEach((a, i) => { if (a === '--env' && argv[i + 1]) { const [k, ...v] = argv[i + 1].split('='); ZENV[k] = v.join('='); } });
const CDB = `/tmp/t2106p-central-${process.pid}.db`, ZDB = `/tmp/t2106p-zone-${process.pid}.db`;
fs.mkdirSync(OUTDIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const HZ = C.ZONES.hanbando || Object.values(C.ZONES)[0];
const REFX = HZ.worldOffsetX + HZ.zoneWidth / 2;
const SHIFT = EP.todShift(TOD, REFX);
const PIN = EP.epochPinEnv(SHIFT, process.env.NODE_OPTIONS);
const hh = (f) => { const m = Math.round(f * 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
(async () => {
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1' }, PIN, ZENV));
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) { console.log('기동 실패'); process.exit(1); }
  const { rows } = await FX.waitVillages(ZDB);
  if (!rows.length) { console.log('마을 0'); process.exit(1); }
  const V = rows.slice().sort((a, b) => a.id - b.id)[0];
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errs = [], cons = [];
  page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  page.on('console', (m) => { cons.push(m.text().slice(0, 160)); if (cons.length > 60) cons.shift(); });
  await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500);
  await page.fill('#name', 't2106');
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) {}
  const inw = await FX.waitInWorld(page);
  if (!inw.ok) { await page.screenshot({ path: path.join(OUTDIR, `t2106-${TAG}-fail.png`) });
    console.log('입장 실패'); console.log('pageerror', JSON.stringify(errs.slice(-5))); console.log('console', cons.slice(-25).join('\n')); process.exit(1); }
  await page.evaluate(() => { if (typeof sfxWake === 'function') sfxWake(); });
  const tp = async (x, y, ms) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 3500); };
  await tp(V.cx * 32 + 16, V.cy * 32 + 16, Math.round(SETTLE * 1.2));
  const { DatabaseSync } = require('node:sqlite');
  const q = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const say = (m) => page.evaluate((x) => window.__sendPrimary(x), m);
  await say({ type: '__e2e_give', items: { wood: 12, pillar: 6, rafter: 8, fiber: 6, thatch: 8 }, tools: ['pickaxe'] }); await sleep(800);
  const out = { tries: [] };
  let hut = null;
  for (const [dx, dy] of [[14, 0], [-14, 0], [0, 12], [0, -12], [20, 8], [-20, -8], [24, 0], [-24, 0]]) {
    const x = (V.cx + dx) * 32 + 16, y = (V.cy + dy) * 32 + 16;
    await tp(x, y, 2500);
    await say({ type: 'hut_start', atX: x, atY: y }); await sleep(1200);
    const s = q("SELECT id, type FROM buildings WHERE type IN ('hut_site','hut') ORDER BY id DESC LIMIT 1");
    out.tries.push([dx, dy, s.length]);
    if (s.length && s[0].type === 'hut_site') {
      for (let k = 0; k < 4; k++) { const r = q("SELECT id, type FROM buildings WHERE type IN ('hut_site','hut') ORDER BY id DESC LIMIT 1")[0]; if (!r || r.type !== 'hut_site') break; await say({ type: 'hut_advance', buildingId: 'b' + r.id }); await sleep(1200); }
      hut = q("SELECT id, x, y, data FROM buildings WHERE type = 'hut' ORDER BY id DESC LIMIT 1")[0];
      if (hut) break;
    }
  }
  if (!hut) { console.log('움집 못 지음', JSON.stringify(out)); process.exit(1); }
  const fx = Math.floor(hut.x / 32) * 32 + 16, fy = Math.floor(hut.y / 32) * 32 + 16;   // 가운데 칸(화덕 자리)
  await tp(fx, fy + 32, 2500);
  await say({ type: 'build', buildType: 'campfire', floor: 0, atX: fx, atY: fy }); await sleep(1500);
  out.fire = q("SELECT id, x, y, data FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0] || null;
  // 마당 대조 불 — 집 남쪽 문 밖 세 칸(집 발자국 밖 · 맨땅)
  const gx = fx, gy = fy + 4 * 32;
  await tp(gx, gy + 32, 2500);
  await say({ type: 'build', buildType: 'campfire', floor: 0, atX: gx, atY: gy }); await sleep(1500);
  out.fireOut = q("SELECT id, x, y, data FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0] || null;
  out.hut = { x: hut.x, y: hut.y, data: hut.data, floors: q("SELECT COUNT(*) n FROM buildings WHERE type = 'floor'")[0].n };
  out.cell = q("SELECT id, type, x, y FROM buildings WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?", fx - 16, fx + 16, fy - 16, fy + 16);
  if (FEED) {
    for (const [F, px, py] of [[out.fire, fx, fy + 32], [out.fireOut, gx, gy + 32]]) {
      if (!F) continue;
      await tp(px, py, 1500);
      await say({ type: 'fire_feed', id: 'b' + F.id, item: 'wood' }); await sleep(600);
      await say({ type: 'fire_feed', id: F.id, item: 'wood' }); await sleep(600);
    }
  }
  const dump = () => page.evaluate(([ax, ay, bx, by]) => {
    const r = [];
    for (const c of conns.values()) { const ox = (c.meta && c.meta.worldOffsetX) || 0, oy = (c.meta && c.meta.worldOffsetY) || 0;
      for (const b of c.buildings.values()) { const X = ox + b.x, Y = oy + b.y;
        if ((Math.abs(X - ax) <= 20 && Math.abs(Y - ay) <= 20) || (Math.abs(X - bx) <= 20 && Math.abs(Y - by) <= 20)) r.push({ id: b.id, type: b.type, x: b.x, y: b.y, floor: b.floor, data: b.data }); } }
    let t = null; try { t = gameTimeString(); } catch (e) {}
    let ph = null; try { ph = worldPhase(); } catch (e) {}
    return { r, t, ph, night: (typeof isNight === 'function') ? isNight() : null, uiFire: !!(uiCfg && uiCfg.fire) };
  }, [fx, fy, gx, gy]);
  out.cli = await dump();
  out.tod = { want: TOD, shift: SHIFT, srvLocalAtFire: hh(C.T720_LON_DAY ? C.localTod(fx, Date.now() + SHIFT) : 0), sky: out.cli.t, phase: out.cli.ph };
  const calm = () => page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; });
  out.shots = [];
  for (const [tag, x, y] of [['in-behind', fx + 4, fy - 36], ['in-front', fx + 4, fy + 36], ['out-front', gx + 4, gy + 36], ['outside-house', fx + 4, fy + 6 * 32]]) {
    await tp(x, y, SETTLE); await calm(); await sleep(800);
    const f = path.join(OUTDIR, `t2106-${TAG}-${TOD}-${tag}.png`);
    await page.screenshot({ path: f }); out.shots.push(path.basename(f));
  }
  out.errs = errs.slice(-5);
  console.log('@@' + JSON.stringify(out));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
