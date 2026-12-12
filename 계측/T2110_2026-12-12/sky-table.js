#!/usr/bin/env node
// === 계측/T2110_2026-12-12/sky-table.js — 마을 다섯 자리에서 같은 순간 화면 하늘 시각 ↔ 서버 현지 시각 ↔ 그 마을 사람이 자는가 [T2110 앞 · 뒤 표] ===
//   T2106 probe 의 기동 몸 그대로(존 한반도 · 시작 시각 `lib-epoch-pin`). 다섯 자리 = 존 안 마을 서쪽 끝 · 첫 마을(id 가장 작음) · 가운데 · 동쪽 끝 · 가장 북쪽.
//   자리마다 그 마을 가운데로 옮겨 4초 뒤: 클라 `gameTimeString()` · `worldPhase()` · `darknessLevel()` · 클라 시계 `worldNow()` 그 순간의 서버 현지 시각(`localTod`) ·
//   마을 사람이 자는가(서버 `npcStep` 귀가 문 = 현지 해 몫 > 낮 몫 — `localPhase` > `dayPhaseRatio`).
//   --shots 1 이면 첫 마을에서 해 뜸 · 해 짐 언저리 그림 넷(05:10 · 06:05 · 21:50 · 22:55 현지)을 시각이 흘러 닿을 때 찍는다.
//   node 계측/T2110_2026-12-12/sky-table.js --outdir DIR --tag before|after [--tod 9] [--shots 0|1]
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
const TOD = arg('--tod', '9');
const SHOTS = +arg('--shots', 0);
const SHOTSET = arg('--shotset', 'all');   // all · sunrise · sunset
const SETTLE = +arg('--settle', 5500);
const CPORT = +arg('--cport', 3010), ZPORT = +arg('--zport', 3020);
const ZENV = {};
argv.forEach((a, i) => { if (a === '--env' && argv[i + 1]) { const [k, ...v] = argv[i + 1].split('='); ZENV[k] = v.join('='); } });
const CDB = `/tmp/t2110s-central-${process.pid}.db`, ZDB = `/tmp/t2110s-zone-${process.pid}.db`;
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
const REFX = HZ.worldOffsetX + +arg('--todx', 68496);
const SHIFT = EP.todShift(TOD, REFX);
const PIN = EP.epochPinEnv(SHIFT, process.env.NODE_OPTIONS);
const hh = (f) => { const m = Math.round(f * 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
(async () => {
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0' }, PIN, ZENV));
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
  await page.fill('#name', 't2110');
  try { const b = await page.$('#enter'); if (b) await b.click(); } catch (e) {}
  const inw = await FX.waitInWorld(page);
  if (!inw.ok) { await page.screenshot({ path: path.join(OUTDIR, `t2110-${TAG}-fail.png`) });
    console.log('입장 실패'); console.log('pageerror', JSON.stringify(errs.slice(-5))); console.log('console', cons.slice(-25).join('\n')); process.exit(1); }
  const out = { shift: SHIFT };
  await sleep(3000);
  const tp = async (x, y, ms) => { await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 4000); };
  const all = rows.slice();
  const pick = {
    west: all.slice().sort((a, b) => a.cx - b.cx)[0],
    first: V,
    middle: all.slice().sort((a, b) => Math.abs(a.cx * 32 - HZ.zoneWidth / 2) - Math.abs(b.cx * 32 - HZ.zoneWidth / 2))[0],
    east: all.slice().sort((a, b) => b.cx - a.cx)[0],
    north: all.slice().sort((a, b) => a.cy - b.cy)[0],
  };
  const hm = (h) => { const m = Math.round(((h % 24) + 24) % 24 * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const read = () => page.evaluate(() => ({ sky: gameTimeString(), ph: worldPhase(), dk: darknessLevel(), night: isNight(), now: worldNow(), lonDay: !!(worldClock && worldClock.lonDay), lv: _lonView }));
  const at = async (V2) => {
    const x = V2.cx * 32 + 16, y = V2.cy * 32 + 16, xa = HZ.worldOffsetX + x;
    await tp(x, y, 4000);
    const R = await read();
    const loc = C.localTod(xa, R.now) * 24, sleepNow = C.localPhase(xa, R.now) > C.WORLD.dayPhaseRatio;
    const skyH = +R.sky.split(':')[0] + +R.sky.split(':')[1] / 60;
    let dm = Math.round((skyH - loc) * 60); if (dm > 720) dm -= 1440; if (dm < -720) dm += 1440;
    return { id: V2.id, cx: V2.cx, cy: V2.cy, xAbs: xa, sky: R.sky, srvLocal: hm(loc), diffMin: dm, villagersAsleep: sleepNow, skyNight: R.night, dark: +R.dk.toFixed(3), lonDay: R.lonDay };
  };
  out.table = {};
  for (const [k, V2] of Object.entries(pick)) out.table[k] = await at(V2);
  if (SHOTS) {
    const xa = HZ.worldOffsetX + V.cx * 32 + 16;
    out.shots = [];
    await tp(V.cx * 32 + 16, V.cy * 32 + 16, 4000);
    for (const [tag, H] of [['해뜸전-0510', 5 + 10 / 60], ['해뜸뒤-0605', 6 + 5 / 60], ['해짐전-2150', 21 + 50 / 60], ['해짐뒤-2255', 22 + 55 / 60]].filter((e, i) => SHOTSET === 'all' || (SHOTSET === 'sunrise' ? i < 2 : i >= 2))) {
      for (let g = 0; g < 200; g++) { const R = await read(); const h = C.localTod(xa, R.now) * 24; const d = ((H - h) % 24 + 24) % 24; if (d < 0.02 || d > 23.5) break; await sleep(Math.min(20000, Math.max(300, d * 60000 - 1500))); }
      await page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; });
      const R = await read();
      const f = path.join(OUTDIR, `t2110-${TAG}-${tag}.png`);
      await page.screenshot({ path: f });
      out.shots.push({ f: path.basename(f), sky: R.sky, srvLocal: hm(C.localTod(xa, R.now) * 24), dark: +R.dk.toFixed(3), villagersAsleep: C.localPhase(xa, R.now) > C.WORLD.dayPhaseRatio });
    }
  }
  out.errs = errs.slice(-5);
  console.log('@@' + JSON.stringify(out));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
