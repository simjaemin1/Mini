#!/usr/bin/env node
// === 계측/T2110_2026-12-12/glow-shots.js — 밤 불빛 시안(`?T2110_FIRE_GLOW` 끔 · 1 작게 · 2 크게) 앞 ↔ 뒤: 한데 모닥불 · 움집 안 · 움집 밖 [T2110 덧] ===
//   T2083 shot-fire-floor 의 기동 몸 그대로 · 시계를 건드리지 않는다(`__e2e_clock` 0 — T2083 판은 그 뛰기로 불이 다 탔다) ·
//   시작 시각만 `lib-epoch-pin` 으로 못 박고(서버 현지 10:00 — 기동 · 짓기 몫이 지나면 낮 그림이 한낮) 낮 그림 뒤 하늘이 밤(어둠 다 덮음)이 될 때까지 흐르게 둔다(실제 1초 = 게임 1분).
//   그릴 때마다: 클라가 받은 불 값(lit · s) · 그 프레임에 그린 불꽃 수(`#ff6a2a` 채움 세기 — 36-r2-building 불꽃 줄) · 하늘 시각 · 서버 현지 시각.
//   node 계측/T2106_2026-12-12/shot-indoor-fire.js --outdir DIR [--tag x]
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
const TOD = arg('--tod', '20.5');
const FEED = +arg('--feed', 1);
const SETTLE = +arg('--settle', 5500);
const CPORT = +arg('--cport', 3010), ZPORT = +arg('--zport', 3020);
const ZENV = {};
argv.forEach((a, i) => { if (a === '--env' && argv[i + 1]) { const [k, ...v] = argv[i + 1].split('='); ZENV[k] = v.join('='); } });
const CDB = `/tmp/t2110g-central-${process.pid}.db`, ZDB = `/tmp/t2110g-zone-${process.pid}.db`;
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
const REFX = HZ.worldOffsetX + +arg('--todx', 68496);   // 첫 마을 둘레(한반도 시드 고정 — 다른 판이면 하늘 시각 줄이 말해 준다)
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
  await page.fill('#name', 't2110g');
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) {}
  const inw = await FX.waitInWorld(page);
  if (!inw.ok) { await page.screenshot({ path: path.join(OUTDIR, `t2110g-${TAG}-fail.png`) });
    console.log('입장 실패'); console.log('pageerror', JSON.stringify(errs.slice(-5))); console.log('console', cons.slice(-25).join('\n')); process.exit(1); }
  await page.evaluate(() => { if (typeof sfxWake === 'function') sfxWake(); });
  const tp = async (x, y, ms) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 3500); };
  await tp(V.cx * 32 + 16, V.cy * 32 + 16, Math.round(SETTLE * 1.2));
  const { DatabaseSync } = require('node:sqlite');
  const q = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const say = (m) => page.evaluate((x) => window.__sendPrimary(x), m);
  await say({ type: '__e2e_give', items: { wood: 40, plank: 120, pillar: 6, rafter: 8, fiber: 6, thatch: 8 }, tools: ['pickaxe', 'hammer'] }); await sleep(800);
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
  const fx = Math.floor(hut.x / 32) * 32 + 16, fy = Math.floor(hut.y / 32) * 32 + 16;   // 움집 가운데 칸
  const build = async (t, x, y, side, ms) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y + 32]); await sleep(120);
    await say({ type: 'build', buildType: t, floor: 0, side: side || undefined, atX: x, atY: y }); await sleep(ms || 150); };
  await tp(fx, fy + 32, 2500);
  await build('campfire', fx, fy, null, 1500);
  out.fireHut = q("SELECT id, x, y FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0] || null;
  // 한데 모닥불 — 움집 문 밖 네 칸 남쪽(맨땅)
  await build('campfire', fx, fy + 4 * 32, null, 1500);
  out.fireRoom = q("SELECT id, x, y FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0] || null;   // (이름은 T2106 판틀 그대로 — 여기선 한데 불)
  if (out.fireRoom && out.fireHut && out.fireRoom.id === out.fireHut.id) out.fireRoom = null;
  // 땔감 — 밤까지 탈 만큼(집 안 불은 지붕 아래라 오래 탄다 · 넣을 때마다 서버가 알림)
  for (const [F, px, py] of [[out.fireHut, fx, fy + 32], [out.fireRoom, out.fireRoom && out.fireRoom.x, out.fireRoom && out.fireRoom.y + 32]]) {
    if (!F) continue;
    await tp(px, py, 1500);
    for (let k = 0; k < 3; k++) { await say({ type: 'fire_feed', id: 'b' + F.id, item: 'wood' }); await sleep(400); }
  }
  // 밤이 될 때까지 흐르게 둔다(시작 21시 · 시계 뛰기 0)
  const tW = Date.now();
  for (;;) { const dk = await page.evaluate(() => darknessLevel()); if (dk >= 1 || Date.now() - tW > 30 * 60000) break; await sleep(5000); }
  out.waitNightS = Math.round((Date.now() - tW) / 1000);
  // 꼬리표 셋(끔 · 작게 · 크게) — 페이지를 따로 열어 들어간다(같은 세계 · 같은 순간)
  const spots = [['한데', out.fireRoom ? out.fireRoom.x + 4 : fx + 4, (out.fireRoom ? out.fireRoom.y : fy + 128) + 150], ['움집안', fx + 4, fy + 36], ['움집밖', fx + 4, fy + 6 * 32]];
  out.shots = [];
  for (const [flag, name] of [['', '끔'], ['1', '작게'], ['2', '크게']]) {
    const pg = await (await browser.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
    await pg.goto(`http://localhost:${CPORT}/${flag ? '?T2110_FIRE_GLOW=' + flag : ''}`, { waitUntil: 'domcontentloaded' });
    await sleep(2500); await pg.fill('#name', 'g' + (flag || '0'));
    try { const b2 = await pg.$('#enter'); if (b2) await b2.click(); } catch (e) {}
    const w2 = await FX.waitInWorld(pg); if (!w2.ok) { out.shots.push({ flag, fail: 1 }); continue; }
    await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; });
    for (const [tag, x, y] of spots) {
      await pg.evaluate(([a2, b2]) => window.__sendPrimary({ type: 'teleport_debug', x: a2, y: b2 }), [x, y]); await sleep(SETTLE);
      await pg.keyboard.press('Escape'); await sleep(600);
      const L = await pg.evaluate(() => ({ sky: gameTimeString(), dark: darknessLevel(), glow: window.__t2110Glow || null, flag: (typeof T2110_FIRE_GLOW !== 'undefined') ? T2110_FIRE_GLOW : null }));
      const f = path.join(OUTDIR, `t2110-glow-${name}-${tag}.png`);
      await pg.screenshot({ path: f });
      out.shots.push({ f: path.basename(f), ...L });
    }
    await pg.close();
  }
  out.errs = errs.slice(-5);
  console.log('@@' + JSON.stringify(out));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
