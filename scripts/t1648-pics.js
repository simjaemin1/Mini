#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1648 할 일 6 · 7 그림 — 그림을 만드는 자(판정 0) · t1630-pics.js 를 본떴다)
// === scripts/t1648-pics.js (T1630 판 → T1648: 실제 값 날 넘김 주입) · 옛 머리: — 눈이 눈으로 보이게: 그림 한 벌(눈 0 · 0.1 · 0.3 · 1.0 · 앞 ↔ 뒤 · 불 곁 · 밭 · 눈 녹는 낮 GIF) [T1630 2026-12-05] ====================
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
const STEPS = (process.env.STEPS || 'deep,old,melt,fire,shallow,night,field').split(',');
const OLDREF = process.env.SNOW_OLD || 'f1af361a9';   // T1648 ③ 앞 클라(그리기 = T1630 그대로)
const DAYN = 1073, REAL = null;   // 세 해 가장 깊은 날(시드 1020 · 한반도 7.23 cm)
const OLDV = { 1073: 0.1772 };   // T1630 서버(옛 `snow.js` 0..1 눈금)가 그날 냈을 값 — 앞 그림만 이 값을 세운다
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
  const V1 = rows[0];
  const SP = { v1: [V1.cx * 32 + 16, V1.cy * 32 + 16 + 280] };
  say({ v1: V1.name, spot: SP.v1.map(Math.round) });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const RING = [[-350, 0], [350, 0], [0, -250], [0, 250], [-300, -200], [300, 200], [300, -200], [-300, 200]];
  const VW = +(process.env.VW || 1280), VH = +(process.env.VH || 720);
  const session = async (route, day, night) => {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH } });
    if (route) await ctx.route(route.glob, route.fn);
    const e = await L.enter(browser, { ctx, w: VW, h: VH });
    if (!e.inWorld) { console.error('입장 실패'); process.exit(2); }
    await FX.setClock(e.page, { day, night: !!night }); await L.feed(e.page, day);
    return { ctx, page: e.page, errs: e.errs };
  };
  const goDay = async (page, day, ph) => { fs.writeFileSync(PH, String(ph == null ? 0.1 : ph)); await FX.setClock(page, { day, night: ph != null && ph >= 0.5 }); await L.feed(page, day);
    for (let i = 0; i < 40; i++) { const w = await wxOf(page); if (w && w.snowCm != null) { await sleep(300); const w2 = await wxOf(page); if (w2 && w2.snowCm === w.snowCm) return w2; } await sleep(400); } return wxOf(page); };
  const reveal = async (page, spot) => { for (const [sx, sy] of RING) { await L.warp(page, [spot[0] + sx, spot[1] + sy]); await sleep(600); } await L.warp(page, spot); };
  const snap = async (page, name, meta) => {
    await sleep(1500); await L.bakeWait(page); await sleep(1200);
    const w = await wxOf(page);
    const cov = await page.evaluate(() => { try { const p = window.__getSrvAbs(); const o = {}; for (const s of ['plank', 'yard', 'thatch', 'sgrass', 'furrow', 'rock', 'tgrass']) o[s] = +window.__snowCoverSurf(p.x, p.y, s).toFixed(3); return { at: window.__snowAt(p.x, p.y), surf: o, st: window.__snowT1648 && window.__snowT1648() }; } catch (e) { return String(e); } }).catch(() => null);
    await page.evaluate(() => { try { if (uiCfg) uiCfg.firstLot = false; } catch (e) { } try { lotPreview = null; } catch (e) { } }).catch(() => {});
    const hid = await hideUI(page); await sleep(600);
    const buf = await page.screenshot();
    await showUI(page);
    fs.writeFileSync(path.join(OUTD, '_raw-' + name + '.png'), buf);
    say({ name, snow: w && w.snow, snowCm: w && w.snowCm, precip: w && w.precip, cal: await page.evaluate(() => (document.getElementById('calBadge') || {}).textContent).catch(() => null), cover: cov, hidUI: hid, ...(meta || {}) });
    return buf;
  };
  if (STEPS.includes('deep') || STEPS.includes('deepfoot') || STEPS.includes('walk') || STEPS.includes('melt') || STEPS.includes('shallow') || STEPS.includes('fire') || STEPS.includes('night') || STEPS.includes('field') || STEPS.includes('fall') || STEPS.includes('frame') || STEPS.includes('pick')) {
    const S = await session(null, DAYN);
    await L.warp(S.page, SP.v1); await reveal(S.page, SP.v1); await sleep(2000);
    if (STEPS.includes('deep')) { await goDay(S.page, DAYN); await snap(S.page, 'deep-after', { day: DAYN }); }
    if (STEPS.includes('deepfoot')) {   // ★[T1686] 같은 날 · 자리 둘레 ±40칸에 발길 1 ~ 100(시험 문 · t1648-frames FOOT=1 과 같은 무늬) — 발길이 흰빛을 얼마나 벗기나
      await goDay(S.page, DAYN); const cx = Math.floor(SP.v1[0] / 32), cy = Math.floor(SP.v1[1] / 32), cells = [];
      for (let dy = -40; dy <= 40; dy++) for (let dx = -40; dx <= 40; dx++) cells.push([cx + dx, cy + dy, 1 + (((dx + 40) * 37 + (dy + 40) * 11) % 100)]);
      await S.page.evaluate((c) => window.__sendPrimary({ type: '__e2e_snow', foot: c }), cells); await sleep(3000);
      say({ foot: await S.page.evaluate((c) => window.__snowFootAt ? window.__snowFootAt(c[0], c[1]) : null, [cx, cy]) });
      await snap(S.page, 'deep-foot', { day: DAYN });
    }
    if (STEPS.includes('walk')) {   // ★[T1686 덧붙임 3] 진짜 발길 — 세운 띠가 아니라 마을 몸이 걸어 쌓은 발길: 같은 날(1073) · 같은 자리(마을 한가운데) 아침 ↔ 저녁
      const WA = (process.env.WALK_AT || '0,0').split(',').map(Number), ccx = V1.cx + WA[0], ccy = V1.cy + WA[1], C0 = [ccx * 32 + 16, ccy * 32 + 16], R = 70, PH0 = +(process.env.WALK_PH0 || 0.1), PH1 = +(process.env.WALK_PH1 || 0.75), MIN = +(process.env.WALK_MIN || 15.6);
      await L.warp(S.page, C0); await reveal(S.page, C0); await sleep(1500); await goDay(S.page, DAYN, PH0);
      const clr = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) clr.push([ccx + dx, ccy + dy, 0]);
      const CAL = [ccx + 150, ccy + 3, 77];   // 너비 잼 칸(마을 밖 · 장부 열쇠 k = cy · W + cx 에서 W 를 푼다)
      await S.page.evaluate((c) => window.__sendPrimary({ type: '__e2e_snow', foot: c }), clr.concat([CAL])); await sleep(12000);   // 아침 = 지운 장부(몸이 안 밟은 눈)
      const ME = await S.page.evaluate(() => window.__getSrvAbs()), OFF = [ME.x - C0[0], ME.y - C0[1]];   // 절대 − 존 안 px(건물 · 몸 좌표는 절대)
      await snap(S.page, 'walk-morning', { day: DAYN, ph: PH0, at: C0 });
      const t0 = Date.now(), steps = 60;
      for (let i = 1; i <= steps; i++) { fs.writeFileSync(PH, String(PH0 + (PH1 - PH0) * i / steps)); await sleep(MIN * 60000 / steps); if (i % 10 === 0) say({ npcN: await S.page.evaluate(() => (window.__getNpcs ? window.__getNpcs().map((q) => q.job + ':' + q.act).join(' ') : '')).catch(() => ''), ph: +(PH0 + (PH1 - PH0) * i / steps).toFixed(3), ents: await S.page.evaluate(() => (window.__entBoxes ? window.__entBoxes().length : -1)).catch(() => -2), steps: await S.page.evaluate(() => (window.__snowFootAt ? window.__snowFootAt(0, 0).size : -1)).catch(() => -2) }); }   // 위상을 하루 빠르기(하루 = 실제 24분)로 넘긴다 — 몸이 그 사이 제 하루를 걷는다
      say({ walkedMin: +((Date.now() - t0) / 60000).toFixed(1), ph: PH1 });
      fs.writeFileSync(PH, String(PH0)); await sleep(12000);   // 같은 빛(하늘은 다시 입장 전엔 안 바뀐다 · 깊이 같음)
      await snap(S.page, 'walk-evening', { day: DAYN, ph: PH1, at: C0, light: 'same as morning' });
      await sleep(33000);   // 장부 저장 한 번(30초)
      const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(T + '/w.db', { readOnly: true });
      const row = db.prepare("SELECT * FROM world_meta WHERE zone LIKE '%t1686-snowfoot'").get(); db.close();
      const o = JSON.parse(row.data), m = new Map(); for (let i = 0; i + 1 < o.m.length; i += 2) m.set(o.m[i], o.m[i + 1]);
      let W = null; for (const [k, n] of m) if (n === 77 && (k - CAL[0]) % CAL[1] === 0) W = (k - CAL[0]) / CAL[1];
      const nAt = (x, y) => m.get(y * W + x) || 0, maxIn = (x, y, r) => { let b = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) b = Math.max(b, nAt(x + dx, y + dy)); return b; };
      const B = (await S.page.evaluate(() => (window.__getAllBuildings ? window.__getAllBuildings().map((b) => [b.type, b.wx, b.wy]) : []))).map((b) => [b[0], b[1] - OFF[0], b[2] - OFF[1]]);
      const near = B.filter((b) => Math.hypot(b[1] - C0[0], b[2] - C0[1]) < R * 32);
      const types = {}; for (const b of near) types[b[0]] = (types[b[0]] || 0) + 1;
      const homes = near.filter((b) => /house|hut|home|dwell/.test(b[0])), farms = near.filter((b) => b[0] === 'farmland');
      const homeN = homes.map((b) => maxIn((b[1] / 32) | 0, ((b[2] / 32) | 0) + 1, 1)).sort((a, b) => b - a);
      let field = null; if (farms.length) { const f = farms.slice().sort((a, b) => Math.hypot(a[1] - C0[0], a[2] - C0[1]) - Math.hypot(b[1] - C0[0], b[2] - C0[1]))[0]; const mx = ((C0[0] + f[1]) / 64) | 0, my = ((C0[1] + f[2]) / 64) | 0; field = { mid: [mx, my], n: maxIn(mx, my, 1) }; }
      const vill = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const n = nAt(ccx + dx, ccy + dy); if (n) vill.push(n); } vill.sort((a, b) => b - a);
      const SF = require(path.join(ROOT, 'server', 'snow-foot'));
      try { const lg = fs.readFileSync(T + '/zone.log', 'utf8').split('\n'); say({ zlog: lg.filter((l) => /npc|NPC|몸|body|bodies|LIFE|발길/.test(l)).slice(-12) }); } catch (e) { }
      { const all = [...m.entries()].sort((a, b) => b[1] - a[1]); say({ ledger: { size: m.size, top: all.slice(0, 12).map(([k, n]) => [k % W - ccx, ((k / W) | 0) - ccy, n]) } }); }
      say({ npcs: await S.page.evaluate(() => (window.__getNpcs ? window.__getNpcs() : null)).catch(() => null), me: await S.page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null)).catch(() => null) });
      say({ walk: { W, cells: vill.length, sum: vill.reduce((a, b) => a + b, 0), top: vill.slice(0, 10), p50: vill[vill.length >> 1], types, plaza: maxIn(ccx, ccy, 3), homeFront: homeN.slice(0, 8), homes: homes.length, field,
        ratio: { plaza: +SF.depthRatio(maxIn(ccx, ccy, 3)).toFixed(3), home: +SF.depthRatio(homeN[0] || 0).toFixed(3), field: field ? +SF.depthRatio(field.n).toFixed(3) : null, top: +SF.depthRatio(vill[0] || 0).toFixed(3) } } });
    }
    // ★[T1972 덧] 눈이 내리는 날 마을 — 낮(위상 .3) · 밤(위상 .85 · 다시 입장) · 내림 세움 `__rainForce({ precip })`(클라 그림만 · 서버 무변) · `FALL_P`(기본 0.7)
    const FALLP = +(process.env.FALL_P || 0.7), fallOn = (pg) => pg.evaluate((p) => { if (typeof window.__rainForce === 'function') window.__rainForce({ precip: p }); }, FALLP).catch(() => {});
    if (STEPS.includes('fall')) {
      await goDay(S.page, DAYN, 0.3); await fallOn(S.page); await sleep(2500); await snap(S.page, 'fall-day', { day: DAYN, ph: 0.3, precip: FALLP });
      fs.writeFileSync(PH, '0.85'); await sleep(900);
      const N = await session(null, DAYN, true); await L.warp(N.page, SP.v1); await reveal(N.page, SP.v1); await sleep(2000);
      await goDay(N.page, DAYN, 0.85); await fallOn(N.page); await sleep(2500); await snap(N.page, 'fall-night', { day: DAYN, ph: 0.85, precip: FALLP });
      say({ errsFall: N.errs.slice(0, 5) }); await N.ctx.close(); fs.writeFileSync(PH, '0.1');
    }
    // ★[T1972 ④] 클라 프레임 ms — 같은 자리 · 눈 쌓인 날(DAYN) ↔ 눈 없는 날(`FRAME_DRY` 기본 200) · rAF 간격 6초 두 번(헤드리스 소프트웨어 그림 — 견줌만)
    if (STEPS.includes('frame')) {
      const rafMs = (pg) => pg.evaluate(() => new Promise((res) => { const a = []; let t0 = performance.now(), l = t0; const f = (t) => { a.push(t - l); l = t; if (t - t0 < 6000) requestAnimationFrame(f); else { a.shift(); a.sort((x, y) => x - y); res({ n: a.length, mean: +(a.reduce((s, v) => s + v, 0) / a.length).toFixed(2), p50: +a[a.length >> 1].toFixed(2), p95: +a[Math.floor(a.length * 0.95)].toFixed(2), max: +a[a.length - 1].toFixed(2) }); } }; requestAnimationFrame(f); }));
      const DRY = +(process.env.FRAME_DRY || 200); await L.warp(S.page, SP.v1); await sleep(1500);
      for (const [nm, d] of [['snow', DAYN], ['dry', DRY], ['snow', DAYN], ['dry', DRY]]) { const w = await goDay(S.page, d, 0.3); await sleep(2500); say({ frame: nm, day: d, snowCm: w && w.snowCm, ...(await rafMs(S.page)) }); }
    }
    if (STEPS.includes('pick')) {   // ★[T1997 덧] 고른 날 낮(위상 0.1 · 첫 마을 한복판) — PICK_DAYS="날:이름,날:이름"(예: 269:first,1439:half)
      for (const it of (process.env.PICK_DAYS || '').split(',').filter(Boolean)) { const [d, nm] = it.split(':'); await goDay(S.page, +d); await snap(S.page, 'pick-' + (nm || d) + '-' + d, { day: +d }); }
    }
    if (STEPS.includes('melt')) for (const d of [1037, 1038, 1039, 1040]) { await goDay(S.page, d); await snap(S.page, 'melt-' + d, { day: d }); }
    if (STEPS.includes('shallow')) { await goDay(S.page, 1019); await snap(S.page, 'shallow-1019', { day: 1019 }); }
    if (STEPS.includes('night')) {   // 눈보라 밤 — 눈이 쌓인 날 밤(위상 .85) · 0.5초 사이 두 장(번쩍임 = 두 장 차)
      // ★[T1648 이어서] 위상 파일만 바꾸면 하늘이 낮 그대로였다(평균 휘도 194) — t1648-frames `toScene` 처럼 위상을 쓴 **뒤 다시 입장**한다
      const d = +(process.env.NIGHT_DAY || 1072); fs.writeFileSync(PH, '0.85'); await sleep(900);
      const N = await session(null, d, true); await L.warp(N.page, SP.v1); await reveal(N.page, SP.v1); await sleep(2000);
      await goDay(N.page, d, 0.85); await sleep(2000);
      const lum = async () => N.page.evaluate(() => { const c = document.querySelector('canvas'); try { const x = document.createElement('canvas'); x.width = 160; x.height = 90; const g = x.getContext('2d'); g.drawImage(c, 0, 0, 160, 90); const a = g.getImageData(0, 0, 160, 90).data; let s = 0; for (let i = 0; i < a.length; i += 4) s += 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]; return +(s / (a.length / 4)).toFixed(1); } catch (e) { return null; } }).catch(() => null);
      const seq = []; for (let i = 0; i < 20; i++) { seq.push(await lum()); await sleep(100); }
      say({ nightLum20: seq, min: Math.min(...seq.filter((v) => v != null)), max: Math.max(...seq.filter((v) => v != null)) });
      await snap(N.page, 'night-' + d + '-a', { day: d, ph: 0.85 }); await sleep(500); await snap(N.page, 'night-' + d + '-b', { day: d, ph: 0.85 });
      say({ errsNight: N.errs.slice(0, 5) }); await N.ctx.close();
      fs.writeFileSync(PH, '0.1');
    }
    if (STEPS.includes('field')) {   // ★[T1648 코너] 겨울 밭의 작물 · 그루터기 — 겨울엔 심긴 작물이 없어(T1630 그림목록) 클라 그림 상태만 주입: 밭 칸마다 단계 0~3 · 보리(시험 그림 — 서버 · 장부 무변경)
      const farms = await S.page.evaluate(() => (window.__getAllBuildings ? window.__getAllBuildings().filter((b) => b.type === 'farmland').map((b) => [b.wx, b.wy]) : []));
      if (farms.length) {
        const c = farms.reduce((a, f) => [a[0] + f[0] / farms.length, a[1] + f[1] / farms.length], [0, 0]);
        const f0 = farms.slice().sort((a, b) => Math.hypot(a[0] - c[0], a[1] - c[1]) - Math.hypot(b[0] - c[0], b[1] - c[1]))[0];
        await L.warp(S.page, f0); await reveal(S.page, f0); await sleep(1500);
        const set = () => S.page.evaluate(() => { let k = 0; for (const b of window.__getAllBuildings()) if (b.type === 'farmland') { b.data = b.data || {}; b.data.sim = false; b.data.crop = 'barley'; b.data.farmStage = (k++) % 4; } return k; });
        for (const [d, nm] of [[DAYN, 'field-' + DAYN], [1019, 'field-1019']]) { await goDay(S.page, d); const k = await set(); await sleep(800); await set(); await snap(S.page, nm, { day: d, farms: farms.length, staged: k, at: f0.map(Math.round), test: 'crop stages 0-3 barley (client-only)' }); }
      } else say({ field: 'no farmland' });
    }
    if (STEPS.includes('fire')) {
      await goDay(S.page, DAYN);
      const spot = SP.v1, W0 = [spot[0], spot[1] + 40], W1 = [spot[0], spot[1] + 40 + 110];
      await L.warp(S.page, W0); await sleep(1000);
      await S.page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 40, stone: 40 } })); await sleep(1200);
      await S.page.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'campfire', floor: 0 })); await sleep(3000);
      await L.warp(S.page, W1); await sleep(1500);
      for (let i = 0; i < 40; i++) { const f = await S.page.evaluate(() => window.__snowFire()); if (f.fires.length && f.st.melt > 0) break; await sleep(300); }
      const sf = await S.page.evaluate(() => window.__snowFire()).catch(() => null);
      await snap(S.page, 'fire-' + DAYN, { day: DAYN, fires: sf && sf.fires });
    }
    say({ errs: S.errs.slice(0, 5) }); await S.ctx.close();
  }
  if (STEPS.includes('old')) {
    const oldSrc = (f) => { try { return execFileSync('git', ['show', `${OLDREF}:public/client/${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }).toString('utf8'); } catch (e) { return null; } };
    const O = await session({ glob: '**/client/*.js*', fn: async (route) => {
      const f = new URL(route.request().url()).pathname.replace(/^.*\//, ''); const t = oldSrc(f);
      if (t == null) return route.continue();
      await route.fulfill({ status: 200, contentType: 'application/javascript', body: t });
    } }, DAYN);
    await L.warp(O.page, SP.v1); await reveal(O.page, SP.v1); await sleep(2000);
    await goDay(O.page, DAYN);
    await O.page.evaluate((x) => window.__sendPrimary({ type: '__e2e_snow', snow: x }), OLDV[DAYN]); await sleep(2500);
    await snap(O.page, 'deep-before', { day: DAYN, old: OLDREF, oldSnow: OLDV[DAYN] });
    await O.page.evaluate(() => window.__sendPrimary({ type: '__e2e_snow', snow: null })); await sleep(800);
    say({ errs: O.errs.slice(0, 5) }); await O.ctx.close();
  }
  fs.writeFileSync(path.join(OUTD, `_log-run-${STEPS.join('+')}.json`), JSON.stringify({ LOG, SP }, null, 1));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
