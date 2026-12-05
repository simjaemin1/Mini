#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1630 할 일 6 그림 — 그림을 만드는 자(판정 0))
// === scripts/t1630-pics.js — 눈이 눈으로 보이게: 그림 한 벌(눈 0 · 0.1 · 0.3 · 1.0 · 앞 ↔ 뒤 · 불 곁 · 밭 · 눈 녹는 낮 GIF) [T1630 2026-12-05] ====================
// 제품 코드 0줄 수정. 손잡이: 서버 `T487_SNOW=1` `T500_WINTER_FX=1` `T492_SEASON_AMB=on` `T1565_FIRE_FUEL=1`(T1614 "켬" 과 같은 틀 + 불) · 날 655(실제 적설 0.2508 · 시드 1020) ·
//   하늘 위상 0.1(해 뜬 뒤 첫 낮) · 비 0 강제 · 바람 끔 · UI 숨김(visibility) · 안개 걷기(자리 둘레를 걸어 봄). 눈 0 · 0.1 · 0.3 · 1.0 은 시험 문 `__e2e_snow`(시험 값).
// 자리: v1 = 농촌1 마을 한복판 남쪽 반 화면(셀 438,2447) · v2 = 어촌2 북동 가장자리(셀 1682,362) — 보고/T1614/그림목록.md.
// 앞 = 이 카드 앞 클라(`SNOW_OLD` = `593cc3772` — `public/client/*.js` 를 `git show` 로 route 에 싣는다 · e2e-snow-layers 옛 클라 길) · 뒤 = 지금(체크아웃).
// 쓰는 법:  node scripts/t1630-pics.js run <outDir>   (STEPS=still,old,fire,gif 로 일부만)  (합성 · 라벨 · 밭 잘라 붙이기는 `convert`/sharp 로 따로 — 이 자는 날것 `_raw-*.png` · `_gif/f*.png` 만 낸다)
'use strict';
process.env.WEATHER_SEED = '1020';
const MODE = process.argv[2] || 'run';
const OUTD = require('path').resolve(process.argv[3] || '/tmp/t1630-out');
if (MODE === 'run') require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs'), { spawn, spawnSync, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const L = require('./t1629-lib'); const { FX, sleep } = L;
const FB = require('./fixture-boot');
fs.mkdirSync(OUTD, { recursive: true });
const CPORT = 3010, ZPORT = 3020, T = '/tmp/t1630p-' + process.pid; fs.mkdirSync(T, { recursive: true });
const PH = T + '/phase.txt'; fs.writeFileSync(PH, '0.1');
const STEPS = (process.env.STEPS || 'still,old,fire,gif').split(',');
const OLDREF = process.env.SNOW_OLD || '593cc3772';
const DAYN = 655, REAL = 0.2508;
const LOG = [];
const say = (o) => { LOG.push(o); console.log(JSON.stringify(o)); };
const procs = [];
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { } };
process.on('exit', killAll);
const boot = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(T, log)); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; };

async function bootWorld() {
  const WRAP = path.join(T, 'zone-wrap.js');
  fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*p); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8'))||0.1);
fs.watchFile(${JSON.stringify(PH)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
require(path.join(ROOT,'server','zone.js'));`);
  const c = boot('node', ['server/central.js'], { PORT: String(CPORT), DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, 'central.log');
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const env = { ...process.env, PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: T + '/w.db', CENTRAL_URL: `http://localhost:${CPORT}`, VILLAGE_MAX: '3', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on',
    T487_SNOW: '1', T500_WINTER_FX: '1', T492_SEASON_AMB: 'on', T1565_FIRE_FUEL: '1' };
  const z = spawn('node', [WRAP], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(T, 'zone.log')); z.stdout.pipe(lg); z.stderr.pipe(lg); procs.push(z);
  const r = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!r.ok) { console.error('존 못 뜸'); process.exit(2); }
}
async function hideUI(page) { return page.evaluate(() => { const hs = []; for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || e.querySelector('canvas')) continue; const c = getComputedStyle(e); if ((c.position === 'fixed' || c.position === 'absolute') && c.visibility !== 'hidden') { e.style.visibility = 'hidden'; hs.push(e); } } window.__hid = hs; return hs.length; }); }
async function showUI(page) { await page.evaluate(() => { for (const e of window.__hid || []) e.style.visibility = ''; }); }
// 시험 적설 — v === null 이면 세계 값(실제)으로 되돌린다
async function setSnow(page, v) {
  const want = v === null ? null : +v;
  const send = () => page.evaluate((x) => window.__sendPrimary({ type: '__e2e_snow', snow: x }), want);
  await send();
  for (let i = 0; i < 50; i++) {
    const w = await page.evaluate(() => (window.__wx ? window.__wx() : null)).catch(() => null);
    if (w && typeof w.snow === 'number' && (want === null ? Math.abs(w.snow - REAL) < 0.002 : Math.abs(w.snow - want) < 0.00051)) return w.snow;
    await sleep(400); if (i % 6 === 5) await send();
  }
  return null;
}
const wxOf = (page) => page.evaluate(() => (window.__wx ? window.__wx() : null)).catch(() => null);

(async () => {
  await bootWorld();
  const { rows } = await FX.waitVillages(T + '/w.db');
  const V1 = rows[0], V2 = rows.find((r) => /어촌2/.test(r.name)) || rows[1] || rows[0];
  const SP = { v1: [V1.cx * 32 + 16, V1.cy * 32 + 16 + 280], v2: [V2.cx * 32 + 16 + 850, V2.cy * 32 + 16 - 410] };
  say({ villages: rows.map((r) => r.name + `(${r.cx},${r.cy})`), v1: V1.name, v2: V2.name, spot: { v1: SP.v1.map(Math.round), v2: SP.v2.map(Math.round) }, cell: { v1: SP.v1.map((v) => Math.floor(v / 32)), v2: SP.v2.map((v) => Math.floor(v / 32)) } });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const RING = [[-350, 0], [350, 0], [0, -250], [0, 250], [-300, -200], [300, 200], [300, -200], [-300, 200]];
  const session = async (route) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    if (route) await ctx.route(route.glob, route.fn);
    const e = await L.enter(browser, { ctx, w: 1280, h: 720 });
    if (!e.inWorld) { console.error('입장 실패'); process.exit(2); }
    const fx = await FX.setClock(e.page, { day: DAYN, night: false });
    await L.feed(e.page, DAYN);   // 달력(철 — 잎 · 겨울 빈 가지)도 그날로(서버 방송 두 줄 그대로)
    return { ctx, page: e.page, errs: e.errs, fx: fx.ok };
  };
  const reveal = async (page, spot) => { for (const [sx, sy] of RING) { await L.warp(page, [spot[0] + sx, spot[1] + sy]); await sleep(600); } await L.warp(page, spot); };
  const snap = async (page, name, meta) => {
    await sleep(1500); await L.bakeWait(page); await sleep(800);
    const w = await wxOf(page);
    const cov = await page.evaluate(() => { try { const p = window.__getSrvAbs(); const o = conns.get(primaryZoneId).meta; return window.__snowAt ? window.__snowAt(p.x, p.y) : null; } catch (e) { return null; } }).catch(() => null);
    await page.evaluate(() => { try { if (uiCfg) uiCfg.firstLot = false; } catch (e) { } try { lotPreview = null; } catch (e) { } }).catch(() => {});   // 첫 집터 미리보기(빨간 3×3 틀 · 글자)는 새 몸의 안내 — 그림에서만 끈다(클라 값 한 칸 · 제품 코드 0줄)
    const hid = await hideUI(page); await sleep(600);
    const buf = await page.screenshot();
    await showUI(page);
    const f = path.join(OUTD, '_raw-' + name + '.png'); fs.writeFileSync(f, buf);
    say({ name, snowWx: w && w.snow, precip: w && w.precip, cal: await page.evaluate(() => (document.getElementById('calBadge') || {}).textContent).catch(() => null), cover: cov, hidUI: hid, ...(meta || {}) });
    return buf;
  };
  const layersBox = async (page, Ls) => { await page.evaluate(() => window.__snowLayers && window.__snowLayers({ probe: true })).catch(() => {}); await sleep(900);
    const r = await layersBox0(page, Ls); await page.evaluate(() => window.__snowLayers && window.__snowLayers({ probe: false })).catch(() => {}); return r; };
  const layersBox0 = (page, Ls) => page.evaluate((Ls) => { const R = (window.__snowLayers && window.__snowLayers({ raw: true })) || []; const cnt = {}; let b = null;
    for (const r of R) { cnt[r.L] = (cnt[r.L] || 0) + 1; if (Ls.includes(r.L) && r.w > 0) { const bx = [r.x, r.y, r.x + r.w, r.y + r.h]; b = b ? [Math.min(b[0], bx[0]), Math.min(b[1], bx[1]), Math.max(b[2], bx[2]), Math.max(b[3], bx[3])] : bx; } }
    return { cnt, box: b }; }, Ls).catch(() => null);

  // ───────────────────────── ① 눈 0 · 0.1 · 0.3 · 1.0 · 실제 — 두 자리 ─────────────────────────
  if (STEPS.includes('still')) {
    const S = await session(null);
    for (const key of ['v1', 'v2']) {
      const spot = SP[key];
      await L.warp(S.page, spot); await reveal(S.page, spot); await sleep(2500);
      for (const [lab, v] of [['real', null], ['0', 0], ['0.1', 0.1], ['0.3', 0.3], ['1.0', 1.0]]) {
        const got = await setSnow(S.page, v);
        const b = await snap(S.page, `${key}-snow-${lab}`, { key, want: lab, got, test: v !== null });
        if (lab === 'real' || lab === '1.0') { const lb = await layersBox(S.page, ['farm']); say({ key, lab, layers: lb }); }
      }
      await setSnow(S.page, null);
    }
    say({ errs: S.errs.slice(0, 5) }); await S.ctx.close();
  }
  // ───────────────────────── ② 앞(옛 클라) — 같은 날 · 같은 시각 · 같은 자리 ─────────────────────────
  if (STEPS.includes('old')) {
    const oldSrc = (f) => { try { return execFileSync('git', ['show', `${OLDREF}:public/client/${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }).toString('utf8'); } catch (e) { return null; } };
    const O = await session({ glob: '**/client/*.js*', fn: async (route) => {
      const f = new URL(route.request().url()).pathname.replace(/^.*\//, ''); const t = oldSrc(f);
      if (t == null) return route.continue();
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: t });
    } });
    const hasHook = await O.page.evaluate(() => typeof window.__snowLayers).catch(() => null);
    say({ oldRef: OLDREF, snowLayersHook: hasHook });
    for (const key of ['v1', 'v2']) {
      const spot = SP[key];
      await setSnow(O.page, null);
      await L.warp(O.page, spot); await reveal(O.page, spot); await sleep(2500);
      await snap(O.page, `${key}-old-real`, { key, want: 'real', old: OLDREF });
      if (key === 'v2') { await setSnow(O.page, 1.0); await snap(O.page, `${key}-old-1.0`, { key, want: '1.0', old: OLDREF, test: true }); await setSnow(O.page, null); }
    }
    say({ errs: O.errs.slice(0, 5) }); await O.ctx.close();
  }
  // ───────────────────────── ③ 불 곁 ─────────────────────────
  if (STEPS.includes('fire')) {
    const S = await session(null);
    const spot = SP.v1;
    await L.warp(S.page, spot); await reveal(S.page, spot); await sleep(2000);
    const W0 = [spot[0], spot[1] + 40], W1 = [spot[0], spot[1] + 40 + 110];
    // 기준(불 없음): W1 에 서서 찍는다
    const vals = [['0.3', 0.3], ['1.0', 1.0]];
    await L.warp(S.page, W1); await sleep(1500);
    for (const [lab, v] of vals) { await setSnow(S.page, v); await snap(S.page, `fire-base-${lab}`, { want: lab, test: true }); }
    // 불을 놓는다(W0)
    await L.warp(S.page, W0); await sleep(1000);
    await S.page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 40, stone: 40 } })); await sleep(1200);
    await S.page.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'campfire', floor: 0 })); await sleep(3000);
    const fire = await S.page.evaluate(() => { const me = window.__getSrvAbs ? window.__getSrvAbs() : window.__getMyAbs(); let best = null;
      for (const c of conns.values()) { const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0; for (const b of c.buildings.values()) if (b.type === 'campfire') { const wx = ox + b.x, wy = oy + b.y, d = Math.hypot(wx - me.x, wy - me.y); if (!best || d < best.d) best = { id: b.id, wx, wy, d, fire: b.data && b.data.fire ? { lit: b.data.fire.lit, s: b.data.fire.s } : null }; } }
      return best; });
    say({ fire });
    if (fire && fire.fire && fire.fire.lit) {
      await L.warp(S.page, W1); await sleep(1500);
      for (let i = 0; i < 40; i++) { const f = await S.page.evaluate(() => window.__snowFire()); if (f.fires.length && f.st.melt > 0) break; await sleep(300); }
      for (const [lab, v] of vals) { await setSnow(S.page, v); const sf = await S.page.evaluate(() => window.__snowFire()).catch(() => null); await snap(S.page, `fire-lit-${lab}`, { want: lab, test: true, fires: sf && sf.fires, st: sf && sf.st }); }
      await setSnow(S.page, null); const sf = await S.page.evaluate(() => window.__snowFire()).catch(() => null);
      await snap(S.page, 'fire-lit-real', { want: 'real', fires: sf && sf.fires });
    }
    say({ errs: S.errs.slice(0, 5) }); await S.ctx.close();
  }
  // ───────────────────────── ⑥ 눈 녹는 낮 — 시험 값으로 적설을 0.2508 → 0 · 하늘 위상 0.1 → 0.6 ─────────────────────────
  if (STEPS.includes('gif')) {
    const S = await session(null);
    const spot = SP.v2;
    await L.warp(S.page, spot); await reveal(S.page, spot); await sleep(2000);
    await L.feed(S.page, DAYN);
    const N = +(process.env.GIF_N || 45), dir = path.join(OUTD, '_gif'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const seq = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), ph = +(0.1 + 0.5 * t).toFixed(4), v = +(REAL * (1 - t)).toFixed(4);
      fs.writeFileSync(PH, String(ph)); await sleep(1200);
      const got = await setSnow(S.page, v);
      await sleep(1200); await L.bakeWait(S.page);
      await S.page.evaluate(() => { try { if (uiCfg) uiCfg.firstLot = false; } catch (e) { } try { lotPreview = null; } catch (e) { } }).catch(() => {});
      const hid = await hideUI(S.page); await sleep(500);
      const buf = await S.page.screenshot(); await showUI(S.page);
      fs.writeFileSync(path.join(dir, `f${String(i).padStart(3, '0')}.png`), buf);
      seq.push({ i, ph, v, got }); console.log('gif', i, ph, v, got);
    }
    say({ gifSeq: seq.filter((_, i) => i % 11 === 0) });
    await setSnow(S.page, null); await S.ctx.close();
  }
  fs.writeFileSync(path.join(OUTD, `_log-run-${STEPS.join('+')}.json`), JSON.stringify({ LOG, SP }, null, 1));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
