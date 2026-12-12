#!/usr/bin/env node
// === 계측/T2083_2026-12-12/shot-fire-floor.js — 바닥 위 불(움집 가운데 칸 · 화덕 자리)의 클라 그림 [T2083 덧] ===
//   실클라(헤드리스 크로미움) · 존 `T1565_FIRE_FUEL=1 T2071_FIRE_ON_FLOOR=1` · `E2E_GIVE=1`(재료 지급만). 짓기는 제품 메시지(`hut_start` · `hut_advance` · `build`).
//   찍는 것: 불 북쪽(불 뒤)에 선 몸 · 남쪽(불 앞)에 선 몸 · 낮 / 밤. 판정 0 — 그림과 DB 행만 적는다. t536-hut-rain-shot 의 기동 몸 그대로.
//   node 계측/T2083_2026-12-12/shot-fire-floor.js --outdir DIR
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require(path.join(__dirname, '..', '..', 'scripts', 'fixture-boot'));
const FX = require(path.join(__dirname, '..', '..', 'scripts', 'fixture-clock'));
const argv = process.argv;
const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const ROOT = path.join(__dirname, '..', '..');
const OUTDIR = arg('--outdir', '/tmp/t2083-shot');
const TAG = arg('--tag', 'on');
const RAIN_DAY = +arg('--day', 160);
const SETTLE = +arg('--settle', 5500);   // 자리를 옮긴 뒤 지형 조각이 다 들어올 때까지 기다리는 몫(ms) — 덜 기다리면 안 들어온 땅이 검게 찍힌다
// ★존 포트는 `zone-config` 의 한반도 자리(3020)여야 한다 — 로비(`/zones`)가 그 표를 클라에 준다(다른 포트면 "접속 가능한 지역이 없습니다").
const CPORT = +arg('--cport', 3010), ZPORT = +arg('--zport', 3020);
const ZENV = {};
argv.forEach((a, i) => { if (a === '--env' && argv[i + 1]) { const [k, ...v] = argv[i + 1].split('='); ZENV[k] = v.join('='); } });
const CDB = `/tmp/t2083s-central-${process.pid}.db`, ZDB = `/tmp/t2083s-zone-${process.pid}.db`;
fs.mkdirSync(OUTDIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
// ★하늘을 정오에 멈춘다 — `e2e-weather` 의 래퍼 그대로(하루 24시간 · epoch 을 정오에). 몸·날씨의 날은 픽스처 시계가 쥔다.
function writeWrap() {
  const f = path.join(OUTDIR, `zone-wrap-t2083-${process.pid}.js`);
  fs.writeFileSync(f, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
if(process.env.WRAP_DAY_MS){const d=parseInt(process.env.WRAP_DAY_MS,10);cfg.WORLD.dayLengthMs=d;cfg.WORLD.worldEpoch=Date.now()-Math.round(d*0.25);}
require(path.join(ROOT,'server','zone.js'));`);
  return f;
}

(async () => {
  const c = boot(path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(writeWrap(), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1', WRAP_DAY_MS: '86400000' }, ZENV));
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
  await page.fill('#name', 't2083');
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) {}
  const inw = await FX.waitInWorld(page);
  if (!inw.ok) { await page.screenshot({ path: path.join(OUTDIR, `t2083-${TAG}-fail.png`) });
    console.log('입장 실패'); console.log('pageerror', JSON.stringify(errs.slice(-5))); console.log('console', cons.slice(-25).join('\n')); process.exit(1); }
  await page.evaluate(() => { if (typeof sfxWake === 'function') sfxWake(); });
  const tp = async (x, y, ms) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 3500); };
  await tp(V.cx * 32 + 16, V.cy * 32 + 16, Math.round(SETTLE * 1.2));
  const { DatabaseSync } = require('node:sqlite');
  const q = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const say = (m) => page.evaluate((x) => window.__sendPrimary(x), m);
  await say({ type: '__e2e_give', items: { wood: 3, pillar: 6, rafter: 8, fiber: 6, thatch: 8 }, tools: ['pickaxe'] }); await sleep(800);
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
  out.fire = q("SELECT id, x, y FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0] || null;
  out.hut = { x: hut.x, y: hut.y, floors: q("SELECT COUNT(*) n FROM buildings WHERE type = 'floor'")[0].n };
  const calm = () => page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; });
  out.shots = [];
  for (const night of [false, true]) {
    await FX.setClock(page, { day: 320, night });
    for (const [tag, oy] of [['behind', -36], ['front', 36]]) {
      await tp(fx + 4, fy + oy, SETTLE); await calm(); await sleep(800);
      const f = path.join(OUTDIR, `shot-t2083-fire-floor-${night ? 'night' : 'day'}-${tag}.png`);
      await page.screenshot({ path: f }); out.shots.push(path.basename(f));
    }
  }
  out.errs = errs.slice(-5);
  console.log('@@' + JSON.stringify(out));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
