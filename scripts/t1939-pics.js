#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1939 할 일 4 그림 — 그림을 만드는 자(판정 0) · T1653 `t1653-pics.js` 와 같은 자리 · 같은 날 넷 · 켬 기본 = 열매를 그때의 잎 위에 + 한 칸 `cost` 갈래(프레임 값 · 같은 쪽에서 열매 얹기를 켰다 껐다))
// === scripts/t1939-pics.js — 잎 날짜 그림 넷: 9/1(초록) · 10/15 · 10/31 · 11/20 같은 자리 [T1939 2026-12-05] ====================
// 제품 코드 0줄 수정. 손잡이: 서버 기본(T1629_LEAF_SEASON 켬) · 눈 셋 끔(env 지움) · 날은 `__e2e_clock`(첫 날) + 서버 방송 두 줄 그대로(`myCalendar = …; updateHud()`) 주입 ·
//   고르는 판이 다 받아질 때까지 기다림(`t1629-lib feed`). 하늘 위상 고정(0.25 한낮) · 비 0 강제(`__rainForce`) · 바람 끔(스틸) · UI 숨김(visibility) · 안개 걷기(자리 둘레를 걸어 봄).
// 자리 = T1614 v2 와 같은 곳: 어촌2 북동 가장자리(마을 중심 +850 · −410 px) — 집 · 밭 · 활엽수 군락 · 길.
// 쓰는 법:  node scripts/t1629-pics.js still <outDir>   |   node scripts/t1629-pics.js gif <outDir>   |   node scripts/t1629-pics.js compose <outDir>
'use strict';
process.env.WEATHER_SEED = '1020';
const MODE = process.argv[2] || 'still';
const OUTD = require('path').resolve(process.argv[3] || '/tmp/t1939-out');
require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const L = require('./t1629-lib'); const { FX, D, TBL, sleep } = L;
const FB = require('./fixture-boot');
fs.mkdirSync(OUTD, { recursive: true });
const CPORT = 3010, ZPORT = 3020, T = '/tmp/t1939p'; fs.mkdirSync(T, { recursive: true });
const PH = T + '/phase.txt'; fs.writeFileSync(PH, '0.25');
const FRUIT = [].concat(...Object.values(TBL).map((e) => [].concat(e.summer || [], e.autumn || [])));   // 열매판(잎 + 열매 · 굽기가 가을 잎으로 구웠다)
const BROAD = Object.keys(TBL).filter((k) => L.kindOf(k) !== 'con');
const YEAR = 365;
const DAYS = { spring: D.SP2, summer: D.S_MID + YEAR, autumn: D.A_MID + YEAR, winter: D.W_MID + YEAR };   // 둘째 해(겨울을 한 번 지난 뒤의 봄 = 잎이 돌아온 모습)
const KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const B_AUT2 = D.B_AUT + YEAR;   // 둘째 해 가을 첫날(9월 1일)
const LOG = [];
const say = (o) => { LOG.push(o); console.log(JSON.stringify(o)); };
const procs = [];
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } };
process.on('exit', killAll);
const boot = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(T, log)); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; };

async function bootWorld() {
  for (const f of fs.readdirSync(T)) if (/\.db(-wal|-shm)?$/.test(f)) fs.unlinkSync(path.join(T, f));
  const WRAP = path.join(T, 'zone-wrap.js');
  fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*p); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8'))||0.25);
fs.watchFile(${JSON.stringify(PH)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
require(path.join(ROOT,'server','zone.js'));`);
  const c = boot('node', ['server/central.js'], { PORT: String(CPORT), DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, 'central.log');
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const env = { ...process.env, PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: T + '/w.db', CENTRAL_URL: `http://localhost:${CPORT}`, VILLAGE_MAX: '3', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on' };
  delete env.T1629_LEAF_SEASON; delete env.T1653_LEAF_DATES; delete env.T1939_FRUIT_OVER; for (const k of ['T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB']) delete env[k];
  const z = spawn('node', [WRAP], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(T, 'zone.log')); z.stdout.pipe(lg); z.stderr.pipe(lg); procs.push(z);
  const r = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!r.ok) { console.error('존 못 뜸'); process.exit(2); }
}
const EVID = (a) => {
  const S = new Set(a.names), B = new Set(a.broad); const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return null;
  const cv = document.getElementById('canvas'), W = cv ? cv.width : 1280, H = cv ? cv.height : 720;
  const FR = new Set(a.fruit || []); const o = { scrFruitPlate: 0, scrBroad: 0, scrDrawnSeason: 0, scrConifer: 0, scrConiferSeason: 0, known: P.trees.length, label: myCalendar && myCalendar.label, on: P.on };
  P.trees.forEach((t, i) => { const d = window.__treeSpriteFor(t[0], t[1], t[2], false) || ''; const s = window.__w2s(t[1], t[2]); if (!(s.px > 0 && s.px < W && s.py > 0 && s.py < H + 60)) return;
    if (B.has(t[0])) { o.scrBroad++; if (FR.has(d)) o.scrFruitPlate++; if (S.has(d)) o.scrDrawnSeason++; } else { o.scrConifer++; if (S.has(d)) o.scrConiferSeason++; } });
  try { let fr = 0, tot = 0, over = 0, oldA = 0; for (const c of conns.values()) { if (!c.meta || !c.resources) continue; const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const r of c.resources.values()) { if (r.type !== 'tree' || !r.sp || !B.has(r.sp)) continue; const s = window.__w2s(ox + r.x, oy + r.y); if (!(s.px > 0 && s.px < W && s.py > 0 && s.py < H + 60)) continue; tot++; if (r.fruitNow) { fr++; try { const ov = window.__treeOverFor(r.sp, ox + r.x, oy + r.y, true); if (ov) over++; const pl = window.__treeSpriteFor(r.sp, ox + r.x, oy + r.y, true) || ''; if (/_a$/.test(pl)) oldA++; } catch (e) { } } } } o.fruitNowOnScreen = fr; o.overOnScreen = over; o.oldAOnScreen = oldA; o.broadChecked = tot; } catch (e) { o.fruitErr = String(e); }
  return o;
};
async function hideUI(page) { return page.evaluate(() => { const hs = []; for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || e.querySelector('canvas')) continue; const c = getComputedStyle(e); if ((c.position === 'fixed' || c.position === 'absolute') && c.visibility !== 'hidden') { e.style.visibility = 'hidden'; hs.push(e); } } window.__hid = hs; return hs.length; }); }
async function showUI(page) { await page.evaluate(() => { for (const e of window.__hid || []) e.style.visibility = ''; }); }

(async () => {
  await bootWorld();
  const { rows } = await FX.waitVillages(T + '/w.db');
  const V = rows.find((r) => /어촌2/.test(r.name)) || rows[1] || rows[0];
  const SPOT = [V.cx * 32 + 16 + 850, V.cy * 32 + 16 - 410];
  say({ villages: rows.map((r) => r.name + `(${r.cx},${r.cy})`), village: V.name, spotLocal: SPOT, spotCell: SPOT.map((v) => Math.floor(v / 32)) });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const { page, inWorld } = await L.enter(browser, { w: 1280, h: 720 });
  if (!inWorld) { console.error('입장 실패'); process.exit(2); }
  const errs = page._errs;
  await FX.setClock(page, { day: DAYS.autumn, night: false });
  // 곁사람 둘(작은 창 · 같은 존) — T1614 v2 의 "사람 셋"과 같은 틀
  const extras = [];
  for (let i = 0; i < 2; i++) { const e = await L.enter(browser, { w: 480, h: 300 }); if (e.inWorld) extras.push(e.page); }
  const reveal = async (grid) => {   // 안개(한 번도 못 본 셀 = 검정)를 걷는다 — 자리 둘레를 걸어 본다(안개 규칙 그대로 · 진짜로 본 셀)
    for (const [sx, sy] of grid) { await L.warp(page, [SPOT[0] + sx, SPOT[1] + sy]); await sleep(500); }
    await L.warp(page, SPOT);
  };
  const ring = [[-350, 0], [350, 0], [0, -250], [0, 250], [-300, -200], [300, 200], [300, -200], [-300, 200]];
  await L.warp(page, SPOT);
  await reveal(ring);
  extras.forEach((p, i) => L.warp(p, [SPOT[0] + (i ? 90 : -90), SPOT[1] + 40]).catch(() => {}));
  await sleep(2500);
  await L.bakeWait(page);

  if (MODE === 'still') {
    let prev = null; const sh = async (name, day, opt) => {
      opt = opt || {};
      const set = await L.feed(page, day);
      await sleep(1800); await L.bakeWait(page); await L.waitPlates(page);
      const ev = await page.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD, fruit: FRUIT });
      const hid = await hideUI(page);
      await sleep(400);
      const buf = await page.screenshot();
      await showUI(page);
      const png = L.PNG.sync.read(buf);
      let diff = null; if (prev && prev.width === png.width) { let n = 0; for (let i = 0; i < png.width * png.height; i++) if (L.differs(prev, png, i)) n++; diff = n; }
      prev = png;
      const raw = path.join(OUTD, '_raw-' + name + '.png'); fs.writeFileSync(raw, buf);
      say({ name, day, label: ev && ev.label, fed: set, hidUI: hid, broadOnScreen: ev && ev.scrBroad, seasonPlateDrawn: ev && ev.scrDrawnSeason, fruitNowOnScreen: ev && ev.fruitNowOnScreen, overOnScreen: ev && ev.overOnScreen, oldAOnScreen: ev && ev.oldAOnScreen, broadChecked: ev && ev.broadChecked, fruitErr: ev && ev.fruitErr, coniferOnScreen: ev && ev.scrConifer, coniferSeason: ev && ev.scrConiferSeason, diffPxFromPrev: diff });
      return raw;
    };
    // [T1939] 둘째 해의 같은 자리 · 달력 정본이 날을 정한다(날짜 박음 0 — 달 · 일은 고증 값)
    const Cal = require('../server/calendar.js');
    for (const [nm, y, m, d] of [["0901", 2, 9, 1], ["1031", 2, 10, 31], ["1120", 2, 11, 20], ["0115", 3, 1, 15]]) { prev = null; await sh('잎-' + nm, Cal.dayOf(y, m, d)); }
  }
  if (MODE === 'cost') {   // [T1939] 프레임 값 — 같은 쪽 · 같은 자리 · 10/31 · 열매 얹기(`uiCfg.leafSeason.fruit`)를 켰다 껐다 · CDP 메인 스레드 일(TaskDuration) ÷ 그린 프레임 수
    const Cal = require('../server/calendar.js');
    await L.feed(page, Cal.dayOf(2, 10, 31)); await sleep(1500); await L.waitPlates(page);
    const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
    const task = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
    const setFruit = (on) => page.evaluate((v) => { const u = uiCfg; if (v) u.leafSeason.fruit = 1; else delete u.leafSeason.fruit; return !!u.leafSeason.fruit; }, on);
    const res = { on: [], off: [] };
    for (let round = 0; round < 4; round++) for (const on of [true, false]) {
      await setFruit(on); await sleep(2500);   // 그 쪽 그림이 받아지게(끔 = `_a` 를 처음 받는다)
      await page.evaluate(() => { window.__fc = 0; const f = () => { window.__fc++; window.__rafId = requestAnimationFrame(f); }; f(); });
      const t0 = await task(), w0 = Date.now(); await sleep(5000); const t1 = await task(), w1 = Date.now();
      const fc = await page.evaluate(() => { cancelAnimationFrame(window.__rafId); return window.__fc; });
      res[on ? 'on' : 'off'].push({ round, frames: fc, msPerFrame: +((t1 - t0) * 1000 / fc).toFixed(3), busyPct: +(((t1 - t0) * 1000) / (w1 - w0) * 100).toFixed(1) });
    }
    const avg = (a) => a.reduce((s, r) => s + r.msPerFrame, 0) / a.length;
    const sd = (a) => { const m = avg(a); return Math.sqrt(a.reduce((s, r) => s + (r.msPerFrame - m) ** 2, 0) / a.length); };
    say({ cost: res, onMs: +avg(res.on).toFixed(3), offMs: +avg(res.off).toFixed(3), diffMs: +(avg(res.on) - avg(res.off)).toFixed(3), sdOn: +sd(res.on).toFixed(3), sdOff: +sd(res.off).toFixed(3) });
  }
  fs.writeFileSync(path.join(OUTD, `_log-${MODE}.json`), JSON.stringify({ errs, LOG, DAYS, B_AUT2, SPOT }, null, 1));
  console.log('pageerror', errs.length, errs[0] || '');
  await browser.close(); killAll(); process.exit(0);
})().catch((e) => { console.error(e); killAll(); process.exit(1); });

