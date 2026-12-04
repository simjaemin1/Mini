#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 할 일 7 그림 — 그림을 만드는 자(판정 0))
// === scripts/t1629-pics.js — 잎 철 그림 한 벌: 네 계절 · 물드는 열흘 · 가을 숲 걷기 GIF [T1629 2026-12-04] ====================
// 제품 코드 0줄 수정. 손잡이: 서버 기본(T1629_LEAF_SEASON 켬) · 눈 셋 끔(env 지움) · 날은 `__e2e_clock`(첫 날) + 서버 방송 두 줄 그대로(`myCalendar = …; updateHud()`) 주입 ·
//   고르는 판이 다 받아질 때까지 기다림(`t1629-lib feed`). 하늘 위상 고정(0.25 한낮) · 비 0 강제(`__rainForce`) · 바람 끔(스틸) · UI 숨김(visibility) · 안개 걷기(자리 둘레를 걸어 봄).
// 자리 = T1614 v2 와 같은 곳: 어촌2 북동 가장자리(마을 중심 +850 · −410 px) — 집 · 밭 · 활엽수 군락 · 길.
// 쓰는 법:  node scripts/t1629-pics.js still <outDir>   |   node scripts/t1629-pics.js gif <outDir>   |   node scripts/t1629-pics.js compose <outDir>
'use strict';
process.env.WEATHER_SEED = '1020';
const MODE = process.argv[2] || 'still';
const OUTD = require('path').resolve(process.argv[3] || '/tmp/t1629-out');
if (MODE !== 'compose') require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const L = require('./t1629-lib'); const { FX, D, TBL, sleep } = L;
const FB = require('./fixture-boot');
fs.mkdirSync(OUTD, { recursive: true });
const CPORT = 3010, ZPORT = 3020, T = '/tmp/t1629p'; fs.mkdirSync(T, { recursive: true });
const PH = T + '/phase.txt'; fs.writeFileSync(PH, '0.25');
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
  delete env.T1629_LEAF_SEASON; for (const k of ['T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB']) delete env[k];
  const z = spawn('node', [WRAP], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(T, 'zone.log')); z.stdout.pipe(lg); z.stderr.pipe(lg); procs.push(z);
  const r = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!r.ok) { console.error('존 못 뜸'); process.exit(2); }
}
const EVID = (a) => {
  const S = new Set(a.names), B = new Set(a.broad); const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return null;
  const cv = document.getElementById('canvas'), W = cv ? cv.width : 1280, H = cv ? cv.height : 720;
  const o = { scrBroad: 0, scrDrawnSeason: 0, scrConifer: 0, scrConiferSeason: 0, known: P.trees.length, label: myCalendar && myCalendar.label, on: P.on };
  P.trees.forEach((t, i) => { const d = window.__treeSpriteFor(t[0], t[1], t[2], false) || ''; const s = window.__w2s(t[1], t[2]); if (!(s.px > 0 && s.px < W && s.py > 0 && s.py < H + 60)) return;
    if (B.has(t[0])) { o.scrBroad++; if (S.has(d)) o.scrDrawnSeason++; } else { o.scrConifer++; if (S.has(d)) o.scrConiferSeason++; } });
  return o;
};
async function hideUI(page) { return page.evaluate(() => { const hs = []; for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || e.querySelector('canvas')) continue; const c = getComputedStyle(e); if ((c.position === 'fixed' || c.position === 'absolute') && c.visibility !== 'hidden') { e.style.visibility = 'hidden'; hs.push(e); } } window.__hid = hs; return hs.length; }); }
async function showUI(page) { await page.evaluate(() => { for (const e of window.__hid || []) e.style.visibility = ''; }); }

(async () => {
  if (MODE === 'compose') return compose();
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
      const ev = await page.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD });
      const hid = await hideUI(page);
      await sleep(400);
      const buf = await page.screenshot();
      await showUI(page);
      const png = L.PNG.sync.read(buf);
      let diff = null; if (prev && prev.width === png.width) { let n = 0; for (let i = 0; i < png.width * png.height; i++) if (L.differs(prev, png, i)) n++; diff = n; }
      prev = png;
      const raw = path.join(OUTD, '_raw-' + name + '.png'); fs.writeFileSync(raw, buf);
      say({ name, day, label: ev && ev.label, fed: set, hidUI: hid, broadOnScreen: ev && ev.scrBroad, seasonPlateDrawn: ev && ev.scrDrawnSeason, coniferOnScreen: ev && ev.scrConifer, coniferSeason: ev && ev.scrConiferSeason, diffPxFromPrev: diff });
      return raw;
    };
    for (const s of ['spring', 'summer', 'autumn', 'winter']) { prev = null; await sh('계절-' + s, DAYS[s]); }
    prev = null;
    // 물드는 열흘 — 8월 22일(한 칸 앞 · 기준) ~ 9월 1일, 하루 한 장(8월 22일 = B−10 · 9월 1일 = B)
    for (let d = B_AUT2 - 10; d <= B_AUT2; d++) await sh('물듦-' + String(d - (B_AUT2 - 10)).padStart(2, '0'), d);
    // 다음 해 같은 철 — 잎 짐(11월 22일 ~ 12월 1일)과 잎 돎(2월 20일 ~ 3월 1일)도 한 장씩 앞뒤만(전체 맥락) — 이번 카드는 물듦만 요구 → 생략
  }
  if (MODE === 'gif') {
    for (const e of extras) { try { await e.close(); } catch (x) { } }
    await L.feed(page, DAYS.autumn); await sleep(1500); await L.waitPlates(page);
    // 걷는 길 둘레를 미리 걷어 둔다(촘촘한 격자)
    const grid = []; for (let gx = -600; gx <= 600; gx += 300) for (let gy = -400; gy <= 400; gy += 200) grid.push([gx, gy]);
    await reveal(grid); await L.warp(page, SPOT); await L.feed(page, DAYS.autumn); await sleep(2500); await L.bakeWait(page); await L.waitPlates(page);
    const hid = await hideUI(page);
    const cdp = await page.context().newCDPSession(page); const frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await page.mouse.click(640, 100).catch(() => {});
    await page.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = false; });
    const p0 = await page.evaluate(() => window.__getSrvAbs && window.__getSrvAbs());
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 640, maxHeight: 360, everyNthFrame: 1 });
    const route = JSON.parse(process.env.GIF_ROUTE || '[["KeyD",4000],["KeyW",3000],["KeyA",4000],["KeyS",3200]]');
    const t0 = Date.now();
    for (const [k, ms] of route) { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); }
    while (Date.now() - t0 < 15200) await sleep(50);
    await cdp.send('Page.stopScreencast');
    const dir = '/tmp/t1629-gif'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    let list = ''; frames.forEach((f, i) => fs.writeFileSync(path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(f.d, 'base64')));
    for (let i = 0; i < frames.length; i++) { const dur = i + 1 < frames.length ? Math.max(0.01, frames[i + 1].t - frames[i].t) : 0.1; list += `file 'f${String(i).padStart(4, '0')}.jpg'\nduration ${dur.toFixed(4)}\n`; }
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    const p1 = await page.evaluate(() => window.__getSrvAbs && window.__getSrvAbs());
    const ev = await page.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD });
    say({ gifFrames: frames.length, spanSec: frames.length ? +(frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0, from: p0 && [Math.round(p0.x), Math.round(p0.y)], to: p1 && [Math.round(p1.x), Math.round(p1.y)], hidUI: hid, evAtEnd: ev });
    const out = path.join(OUTD, '가을-숲-걷기.gif');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-ss', '1.0', '-t', '14', '-vf', 'fps=6,scale=400:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', out], { encoding: 'utf8' });
    if (r.status !== 0) console.log('ffmpeg', r.stderr.slice(-300));
    await page.screenshot({ path: path.join(OUTD, '_raw-gif-end.png') });
  }
  fs.writeFileSync(path.join(OUTD, `_log-${MODE}.json`), JSON.stringify({ errs, LOG, DAYS, B_AUT2, SPOT }, null, 1));
  console.log('pageerror', errs.length, errs[0] || '');
  await browser.close(); killAll(); process.exit(0);
})().catch((e) => { console.error(e); killAll(); process.exit(1); });

function compose() {
  const sh = (a) => { const r = spawnSync('convert', a, { encoding: 'utf8' }); if (r.status) console.log('convert', r.stderr.slice(0, 300)); };
  const FONT = 'Noto-Sans-CJK-HK';
  const lab = (src, text, dst) => sh([src, '-gravity', 'north', '-background', '#111', '-fill', 'white', '-font', FONT, '-pointsize', '20', '-splice', '0x34', '-annotate', '+0+6', text, dst]);
  const lbl = {}; for (const f of fs.readdirSync(OUTD)) void f;
  const log = JSON.parse(fs.readFileSync(path.join(OUTD, '_log-still.json'), 'utf8')).LOG;
  const L1 = (n) => { const r = log.find((x) => x.name === n); return r ? r.label : ''; };
  const W = path.join(T, 'lab'); fs.mkdirSync(W, { recursive: true });
  const opt = (src, dst) => { const r = spawnSync('node', ['-e', `require('sharp')(${JSON.stringify(src)}).png({palette:true,quality:82,effort:7,colors:200}).toFile(${JSON.stringify(dst)}).then(()=>0)`]); if (r.status) console.log('sharp', String(r.stderr).slice(0, 200)); };
  // 낱장 넷 + 2×2
  for (const s of ['spring', 'summer', 'autumn', 'winter']) { opt(path.join(OUTD, `_raw-계절-${s}.png`), path.join(OUTD, `계절-${s}.png`)); lab(path.join(OUTD, `_raw-계절-${s}.png`), `${KO[s]} — ${L1('계절-' + s)}`, path.join(W, `s-${s}.png`)); }
  sh(['(', path.join(W, 's-spring.png'), path.join(W, 's-summer.png'), '+append', ')', '(', path.join(W, 's-autumn.png'), path.join(W, 's-winter.png'), '+append', ')', '-append', path.join(W, '2x2.png')]);
  opt(path.join(W, '2x2.png'), path.join(OUTD, '계절-2x2.png'));
  // 물듦 하루 한 장 + 한 장에 모은 판(5×2 · 열흘 = 8월 23일 ~ 9월 1일 · 기준 8월 22일은 따로 낱장)
  for (let i = 0; i <= 10; i++) { const n = '물듦-' + String(i).padStart(2, '0'); opt(path.join(OUTD, `_raw-${n}.png`), path.join(OUTD, n + '.png')); }
  const cell = (i) => { const n = '물듦-' + String(i).padStart(2, '0'); const dst = path.join(W, `c${i}.png`); sh([path.join(OUTD, `_raw-${n}.png`), '-resize', '640x360', '-gravity', 'north', '-background', '#111', '-fill', 'white', '-font', FONT, '-pointsize', '17', '-splice', '0x28', '-annotate', '+0+4', L1(n).replace(/ \(.*\)/, '') + (i === 0 ? ' (기준)' : ''), dst]); return dst; };
  const cs = []; for (let i = 1; i <= 10; i++) cs.push(cell(i));
  sh(['(', ...cs.slice(0, 5), '+append', ')', '(', ...cs.slice(5), '+append', ')', '-append', path.join(W, 'sheet.png')]);
  opt(path.join(W, 'sheet.png'), path.join(OUTD, '물듦-열흘-모음.png'));
  console.log('compose 끝');
}
