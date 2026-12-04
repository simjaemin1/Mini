#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 그림)
// === scripts/t1614-pics.js — 겨울 그림 한 벌(재민 눈) [T1614 2026-12-04] ====================
//
// 하네스가 아니다(판정 0) — **그림을 만드는 자**다. t487-seasons · t500-winter 의 틀(존 띄우기 · `__e2e_clock` · 텔레포트 · 스크린샷)을 되쓴다.
// 제품 코드 0줄 수정. 세우는 것: 손잡이 셋(env · 판에서만) · 시험 문 `__e2e_clock`(날짜) · 하늘 위상 래퍼 · 텔레포트.
//   ★`__e2e_snow` 를 쓰지 않는다(눈 값 억지로 1 넣기 금지) — 단 `--test-snow` 모양 한 장만 따로(이름 끝 `-test`).
// ★시드: 날씨 시드 1020(`WEATHER_SEED=1020` — 존 · 이 스크립트 둘 다. 안 맞추면 `setClock` 이 기온이 안 맞아 빨갛다).
//
// 쓰는 법:  node scripts/t1614-pics.js on  <outDir>   손잡이 셋 켠 존 — 계절 · 눈보라 · 입김 · 서리 · 켬 · GIF
//           node scripts/t1614-pics.js off <outDir>   끈 존 — 겨울 아침(끔)
//           node scripts/t1614-pics.js compose <outDir>   2×2 · 켬-끔 나란히
//           (ATTACH=1 이면 /tmp/t1614-z.db 에서 이미 뜬 존(포트 3010/3020)에 붙는다 — 개발용)
'use strict';
process.env.WEATHER_SEED = '1020';
const MODE = process.argv[2] || 'on';
const OUTD = path0(process.argv[3] || '/tmp/t1614-out');
function path0(p) { return require('path').resolve(p); }
if (require.main === module && !process.env.ATTACH && MODE !== 'compose' && MODE !== 'compose2') require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const FB = require('./fixture-boot');
const FX = require('./fixture-clock');
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const Wx = require(path.join(ROOT, 'server', 'weather.js'));
const Snow = require(path.join(ROOT, 'server', 'snow.js'));
fs.mkdirSync(OUTD, { recursive: true });
const CPORT = 3010, ZPORT = 3020;
const ATTACH = !!process.env.ATTACH;
const ZDB = ATTACH ? '/tmp/t1614-z.db' : `/tmp/t1614-z-${process.pid}.db`, CDB = `/tmp/t1614-c-${process.pid}.db`;
const PHF = ATTACH ? '/tmp/t1614-phase.txt' : `/tmp/t1614-phase-${process.pid}.txt`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) { const p = spawn('node', [file], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p); return p; }
const shutdown = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } }
  if (!ATTACH) for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) { } } };
process.on('exit', shutdown);
const WRAP = `/tmp/zone-wrap-t1614-${process.pid}.js`;

// ── 날 고르기(정본 세계 · 규칙으로) ──
const A = FX.anchorDays();
const nearWinter = (pred) => { for (let k = 0; k < 120; k++) for (const d of [A.winter - k, A.winter + k]) if (pred(d)) return d; return null; };
const D_BLIZ = nearWinter((d) => Wx.precipAt(d) > 0 && Wx.tempAt(d, true, 0) < 0);
const D_BREATH = nearWinter((d) => !(Wx.precipAt(d) > 0) && Wx.tempAt(d, true, 0) < 0);
const FROSTS = [];
for (let n = A.winter - 91; n < A.winter + 91; n++) { const f = Snow.frostOf(n); if (f > 0 && !(Wx.precipAt(n + 1) > 0)) FROSTS.push({ night: n, f }); }
const MED = FROSTS.slice().sort((a, b) => a.f - b.f)[FROSTS.length >> 1];
const D_FROST = MED.night + 1;
const PH_FROST = +((MED.f / Math.max(1e-9, Snow.meltOf(D_FROST))) / 2).toFixed(4);
// 눈 쌓인 아침 = 실제로 눈이 쌓인 날(snowAt>0.2 · 그날 강수 0 — 비 줄기가 땅을 가리지 않는 날). 1022(가장 깊음 0.287)는 그날 낮 비가 와서 둘째로 깊은 날을 쓴다.
const SNOWY = 655;
const calYear = 365;
function midOf(season, y) {
  let d = y * calYear; while (Ev.calendarOf(d).season !== season) d++;
  let m = d + Math.floor(Ev.calendarOf(d).seasonDays / 2);
  for (let k = 0; k < 15; k++) for (const x of [m - k, m + k]) if (!(Wx.precipAt(x) > 0)) return x;   // 맑은 날 가장 가까운 날
  return m;
}
const MORNING = 0.1;   // 하늘 위상 — 해 뜬 뒤 첫 낮(낮 0~0.7)
const SEAS = [['spring', '봄'], ['summer', '여름'], ['autumn', '가을']].map(([s, ko]) => ({ key: s, ko, day: midOf(s, 1) }));
const LOG = [];
const say = (o) => { LOG.push(o); console.log(JSON.stringify(o)); };

async function bootWorld(on) {
  fs.writeFileSync(PHF, String(MORNING));
  fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*p); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PHF)},'utf8'))||0.25);
fs.watchFile(${JSON.stringify(PHF)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PHF)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
require(path.join(ROOT,'server','zone.js'));`);
  const c = boot('server/central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const flags = on ? { T487_SNOW: '1', T500_WINTER_FX: '1', T492_SEASON_AMB: 'on' } : {};
  const z = boot(WRAP, { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, VILLAGE_MAX: '3',
    ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on', ...flags });
  const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!zu.ok) { console.error('존 못 뜸'); process.exit(2); }
}

(async () => {
  if (MODE === 'compose') return compose();
  if (MODE === 'compose2') return compose2();
  const V2 = MODE.startsWith('v2');
  if (!ATTACH) await bootWorld(MODE === 'on' || MODE === 'v2on');
  const { rows } = await FX.waitVillages(ZDB);
  const V = rows[+process.env.VIL || 0];
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  const enterP = async (pg) => {
    await pg.goto(`http://localhost:${CPORT}/`);
    await pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) { }
    return (await FX.waitInWorld(pg)).ok;
  };
  const tele = (pg, x, y) => pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
  // ── 자리 — 마을 한복판에서 주민이 가장 모여 선 곳(주민 · 집 · 밭이 한 화면에 든다) ──
  let SPOT;
  if (!(await enterP(page))) { console.error('입장 실패'); process.exit(2); }
  await FX.setClock(page, { day: SNOWY, night: false });
  const V0 = [V.cx * 32 + 16, V.cy * 32 + 16];
  await tele(page, V0[0], V0[1]); await sleep(6000);
  {
    const me = await page.evaluate(() => window.__getMyAbs());
    const off = [me.x - V0[0], me.y - V0[1]];
    const npcs = await page.evaluate(() => window.__getNpcs());
    SPOT = [V0[0] + (+process.env.SPOT_DX || 0), V0[1] + (process.env.SPOT_DY !== undefined ? +process.env.SPOT_DY : 280)];   // 마을 한복판에서 남쪽 반 화면 — 집 · 밭 · 길 · 마을 가 나무가 한 화면에 든다
    void off;
    say({ village: `${V.name}(${V.cx},${V.cy})`, npcs: npcs.length, spotLocal: SPOT.map(Math.round), spotCell: SPOT.map((v) => Math.floor(v / 32)), });
  }
  const cellOfSpot = `셀 (${Math.floor(SPOT[0] / 32)},${Math.floor(SPOT[1] / 32)})`;
  // ── 판 하나 ──
  async function shot(name, S) {
    fs.writeFileSync(PHF, String(S.phase)); await sleep(900);
    if (!(await enterP(page))) { say({ name, err: '입장 실패' }); return null; }
    const fx1 = await FX.setClock(page, { day: S.day, night: !!S.night });
    if (S.testSnow) { await page.evaluate((v) => window.__sendPrimary({ type: '__e2e_snow', snow: v }), 1); await sleep(1200); }
    if (!(await enterP(page))) { say({ name, err: '재입장 실패' }); return null; }
    const fx = await FX.setClock(page, { day: S.day, night: !!S.night });
    await page.evaluate(() => { window.__terrain19.windOff = true; });
    await tele(page, SPOT[0], SPOT[1]);
    if (V2) {   // 안개(한 번도 못 본 셀 = 검정)를 걷는다: 자리 둘레 여덟 점을 잠깐씩 지나 보고 돌아온다(진짜로 본 셀이 된다 — 안개 규칙 그대로)
      for (const [sx, sy] of [[-350, 0], [350, 0], [0, -250], [0, 250], [-300, -200], [300, 200], [300, -200], [-300, 200]]) { await tele(page, SPOT[0] + sx, SPOT[1] + sy); await sleep(700); }
      await tele(page, SPOT[0], SPOT[1]);
    }
    await crowdTo();
    await sleep(S.wait || 9000);
    if (S.breath) {
      for (let i = 0; i < 200; i++) {
        const b = await page.evaluate(() => (window.__breathDbg ? window.__breathDbg() : null));
        const me = b && b.strokes.find((s) => s.me);
        if (me && me.e > 0.35 && me.e < 0.6) break;
        await sleep(40);
      }
    }
    const info = await page.evaluate(() => ({ wx: window.__wx ? window.__wx() : null, cal: (document.getElementById('calBadge') || {}).textContent,
      rain: window.__rainDbg ? window.__rainDbg() : null, breathN: window.__breathDbg ? window.__breathDbg().n : null, npcs: window.__getNpcs().length }));
    const p = path.join(OUTD, name + (V2 ? '-v2' : '') + '.png');
    // v2: 찍는 동안만 HUD·미니맵·채팅·도구줄(캔버스를 품지 않은 fixed/absolute DOM)을 visibility:hidden 으로 숨긴다(제품 코드 0줄)
    const hid = V2 ? await page.evaluate(() => { const hs = []; for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || e.querySelector('canvas')) continue; const c = getComputedStyle(e); if ((c.position === 'fixed' || c.position === 'absolute') && c.visibility !== 'hidden') { e.style.visibility = 'hidden'; hs.push(e); } } window.__hid = hs; return hs.length; }) : 0;
    await page.screenshot({ path: p });
    if (V2) await page.evaluate(() => { for (const e of window.__hid || []) e.style.visibility = ''; });
    if (S.testSnow) { await page.evaluate(() => window.__sendPrimary({ type: '__e2e_snow', snow: null })); await sleep(1200); }   // 시험 눈을 되돌린다
    const w = info.wx || {};
    say({ name, hidUI: hid, day: S.day, night: !!S.night, phase: S.phase, fx: fx.ok && fx1.ok, tempC: w.tempC, snow: w.snow, frost: w.frost, precip: w.precip, wind: w.wind, rain: info.rain && (info.rain.n || info.rain.count), breathN: info.breathN, npcs: info.npcs, spot: cellOfSpot, cal: (info.cal || '').trim() });
    return p;
  }

  // 같은 판에 사람 여럿 — 두 번째 이후 창(입김 곁 · 사람 여럿)
  const extras = [];
  async function crowd(n) {
    for (let i = 0; i < n; i++) {
      const pg = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage();
      pg.on('pageerror', (e) => errs.push('extra ' + String(e.message).slice(0, 120)));
      if (await enterP(pg)) extras.push(pg);
    }
  }
  async function crowdTo() {
    let i = 0;
    for (const pg of extras) { const a = (i++ / extras.length) * Math.PI * 2; await tele(pg, SPOT[0] + Math.cos(a) * 70, SPOT[1] + Math.sin(a) * 70).catch(() => {}); }
  }

  if (MODE === 'v2on') {
    await crowd(+process.env.CROWD || 3); await crowdTo();
    for (const S of SEAS) await shot('계절-' + S.key, { day: S.day, night: false, phase: MORNING });
    await shot('계절-winter', { day: SNOWY, night: false, phase: MORNING });
    await shot('겨울-눈1-test', { day: SNOWY, night: false, phase: MORNING, testSnow: true });
  } else if (MODE === 'v2off') {
    await crowd(+process.env.CROWD || 3); await crowdTo();
    await shot('끔-겨울-아침', { day: SNOWY, night: false, phase: MORNING });
  } else if (MODE === 'off') {
    await crowd(+process.env.CROWD || 4); await crowdTo();   // 켬 판과 같은 사람 수(비교가 사람 수로 갈리지 않게)
    await shot('끔-겨울-아침', { day: SNOWY, night: false, phase: MORNING });
    await shot('끔-겨울-밤', { day: D_BLIZ, night: true, phase: 0.8 });
  } else {
    await crowd(+process.env.CROWD || 4); await crowdTo();   // 사람 — 같은 존의 다른 창 몸(눈에 보이는 사람)
    // ① 계절 — 같은 자리 · 같은 시각대(해 뜬 뒤 첫 낮) · 철마다 맑은 날 · 겨울은 실제로 눈이 쌓인 날
    for (const S of SEAS) await shot('계절-' + S.key, { day: S.day, night: false, phase: MORNING });
    await shot('계절-winter', { day: SNOWY, night: false, phase: MORNING });
    await shot('계절-winter-test', { day: SNOWY, night: false, phase: MORNING, testSnow: true });   // 시험 문으로 눈 1 — 참고용
    // ② 눈보라 밤 · 입김(사람 여럿 곁) · 서리 아침
    await shot('눈보라-밤', { day: D_BLIZ, night: true, phase: 0.8 });
    await crowdTo();
    await shot('입김', { day: D_BREATH, night: true, phase: 0.8, breath: true });
    await crowdTo();
    await shot('서리-아침', { day: D_FROST, night: false, phase: PH_FROST });
    // ④ 15초 GIF — 눈 오는 밤 마을을 걷는 내 캐릭터(키로 걷는다 · CDP 화면 녹화)
    await gif(page, enterP, tele, SPOT);
  }
  fs.writeFileSync(path.join(OUTD, `_log-${MODE}.json`), JSON.stringify({ errs, LOG, D_BLIZ, D_BREATH, D_FROST, PH_FROST, SEAS, SNOWY }, null, 1));
  console.log('pageerror', errs.length, errs[0] || '');
  await browser.close();
  shutdown(); try { fs.unlinkSync(WRAP); } catch (e) { }
  process.exit(0);

  async function gif(pg, enter, teleF, spot) {
    fs.writeFileSync(PHF, '0.8'); await sleep(900);
    if (!(await enter(pg))) return;
    await FX.setClock(pg, { day: D_BLIZ, night: true });
    await enter(pg);
    await FX.setClock(pg, { day: D_BLIZ, night: true });
    await pg.evaluate(() => { window.__terrain19.windOff = true; });
    await teleF(pg, spot[0], spot[1]); await sleep(8000);
    const cdp = await pg.context().newCDPSession(pg);
    const frames = [];
    cdp.on('Page.screencastFrame', (f) => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
    await pg.mouse.click(640, 100).catch(() => {});   // 초점(걷기 키가 닿게 · 월드 위 빈 자리)
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 640, maxHeight: 360, everyNthFrame: 1 });
    const route = JSON.parse(process.env.GIF_ROUTE || '[["KeyD",3500],["KeyS",3500],["KeyA",4000],["KeyW",4000]]');
    const t0 = Date.now();
    for (const [k, ms] of route) { await pg.keyboard.down(k); await sleep(ms); await pg.keyboard.up(k); }
    while (Date.now() - t0 < 15200) await sleep(50);
    await cdp.send('Page.stopScreencast');
    const dir = path.join('/tmp', 't1614-gif'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    let list = '';
    frames.forEach((f, i) => { fs.writeFileSync(path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), Buffer.from(f.d, 'base64')); });
    for (let i = 0; i < frames.length; i++) {
      const dur = i + 1 < frames.length ? Math.max(0.01, frames[i + 1].t - frames[i].t) : 0.1;
      list += `file 'f${String(i).padStart(4, '0')}.jpg'\nduration ${dur.toFixed(4)}\n`;
    }
    fs.writeFileSync(path.join(dir, 'list.txt'), list);
    const me = await pg.evaluate(() => window.__getMyAbs());
    say({ gifFrames: frames.length, spanSec: frames.length ? +(frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0, endAbs: me && [Math.round(me.x), Math.round(me.y)] });
    const out = path.join(OUTD, '눈오는밤-걷기.gif');
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-t', '15',
      '-vf', 'fps=10,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', out], { encoding: 'utf8' });
    if (r.status !== 0) console.log('ffmpeg', r.stderr.slice(-300));
  }
})().catch((e) => { console.error(e); shutdown(); process.exit(1); });

function compose2() {
  const sh = (a) => { const r = spawnSync('convert', a, { encoding: 'utf8' }); if (r.status) console.log('convert', r.stderr.slice(0, 200)); };
  const P = (n) => path.join(OUTD, n + '-v2.png');
  const lab = (src, text, dst) => sh([src, '-gravity', 'north', '-background', '#111', '-fill', 'white', '-font', 'Noto-Sans-CJK-HK', '-pointsize', '18', '-splice', '0x30', '-annotate', '+0+5', text, dst]);
  const T = '/tmp/t1614-lab2'; fs.mkdirSync(T, { recursive: true });
  const ko = { spring: '봄', summer: '여름', autumn: '가을(물든 잎)', winter: '겨울(눈 쌓인 아침 · 적설 0.25)' };
  const order = ['spring', 'summer', 'autumn', 'winter'];
  order.forEach((x, i) => lab(P('계절-' + x), ko[x], path.join(T, `s${i}.png`)));
  sh(['(', path.join(T, 's0.png'), path.join(T, 's1.png'), '+append', ')', '(', path.join(T, 's2.png'), path.join(T, 's3.png'), '+append', ')', '-append', path.join(OUTD, '계절-2x2-v2.png')]);
  lab(P('끔-겨울-아침'), '끔 (손잡이 셋 끔 · 지금 기본)', path.join(T, 'o0.png'));
  lab(P('계절-winter'), '켬 (T487 눈 · T500 이펙트 · T492 소리)', path.join(T, 'o1.png'));
  sh([path.join(T, 'o0.png'), path.join(T, 'o1.png'), '+append', path.join(OUTD, '켬-끔-겨울-v2.png')]);
  console.log('compose2 끝');
}
function compose() {
  const sh = (a) => { const r = spawnSync('convert', a, { encoding: 'utf8' }); if (r.status) console.log('convert', r.stderr.slice(0, 200)); };
  const P = (n) => path.join(OUTD, n + '.png');
  const lab = (src, text, dst) => sh([src, '-gravity', 'north', '-background', '#111', '-fill', 'white', '-font', 'Noto-Sans-CJK-HK', '-pointsize', '18', '-splice', '0x30', '-annotate', '+0+5', text, dst]);
  const T = '/tmp/t1614-lab'; fs.mkdirSync(T, { recursive: true });
  // 2×2 계절
  const ko = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울(눈 쌓인 아침)' };
  const order = ['spring', 'summer', 'autumn', 'winter'];
  order.forEach((s, i) => lab(P('계절-' + s), `${ko[s]}`, path.join(T, `s${i}.png`)));
  sh(['(', path.join(T, 's0.png'), path.join(T, 's1.png'), '+append', ')', '(', path.join(T, 's2.png'), path.join(T, 's3.png'), '+append', ')', '-append', P('계절-2x2')]);
  // 켬 ↔ 끔
  lab(P('끔-겨울-아침'), '끔 (손잡이 셋 끔 · 지금 기본)', path.join(T, 'o0.png'));
  lab(P('계절-winter'), '켬 (T487 눈 · T500 이펙트 · T492 소리)', path.join(T, 'o1.png'));
  sh([path.join(T, 'o0.png'), path.join(T, 'o1.png'), '+append', P('켬-끔-겨울')]);
  console.log('compose 끝');
}
