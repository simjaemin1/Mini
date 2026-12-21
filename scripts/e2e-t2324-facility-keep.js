#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · 실서버 판 하나 · 실클라 하나(판 둘 · 약 2분)
// @bait 1
// === scripts/e2e-t2324-facility-keep.js — 시설 곁이 아닌 데서 손으로 연 시설 창이 저절로 안 닫힌다 · 곁 → 떠남이면 닫힌다 (T2324 · 실클라) ==========
// ★왜 [지시 T2324 · T2323 §3]: 클라는 1.2초마다 `facility_ask` 를 보내고(31-m-move) 시설 곁이 아니면 늘 `near: null` 이 온다.
//   `30-n-net` facility 답 자리가 near:null 마다 시설 창을 닫아(`if (!now) … closeSide()`) 곁이 아닌 데서 [Shift K] · 아이콘으로 연 창이
//   78 ~ 1,301 ms 안에 늘 닫혔다(40번 중 안 닫힌 것 0) — 창 안의 "시설 앞에 서면 …" 안내 글을 못 읽음 · e2e-ui ① 가끔 빨강의 뿌리.
//   PM 이 정한 뜻: "나가면 닫힌다"(§8.5)는 **곁에 있다가 떠났을 때만** · 곁이 아닌 데서 손으로 연 창은 플레이어가 닫을 때까지 둔다.
// 잴 것(사람이 보는 것 · 누르는 것):
//   ⓐ 곁이 아닌 데서 [Shift K] 로 연 시설 창이 3초 뒤에도 열려 있고 안내 글이 있다 · 왼쪽 기둥 아이콘으로 연 것도 같다
//   ⓑ 내 모닥불을 지으면 창이 저절로 열리고(움집 화덕은 빼고 · T1066 — 여기선 안 잼) · 곁을 떠나면 닫힌다
//   ⓒ 곁이 아닌 데서 손으로 연 창을 든 채 모닥불 곁에 들어섰다가 떠나면 닫힌다
//   ⓓ Esc 로 닫힌다 · [Shift K] 를 한 번 더 누르면 닫힌다(여닫기) · [K] 를 누르면 시설 창 대신 제작 창
// 미끼(파일 안): ㉠ `30-n-net` 을 옛 줄(`if (!now) { … if (activeSide === 'facility') closeSide(); }` — `was &&` 를 뺌)로 실음 → ⓐ 빨강.
// 실행: node scripts/e2e-t2324-facility-keep.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-t2324-c-${process.pid}.db`, ZDB = `/tmp/e2e-t2324-z-${process.pid}.db`;
{ const LT = require('./lib-tmp'); LT.own(CDB); LT.own(ZDB); }
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
// 미끼 ㉠ — 제품 30-n-net 에서 `was && ` 만 뺀 것(바꾼 자리를 센다)
const NET = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8');
const BAIT1 = LB.swap(NET, "if (!now) { _facAutoOpened = null; if (was && activeSide === 'facility') closeSide(); }",
  "if (!now) { _facAutoOpened = null; if (activeSide === 'facility') closeSide(); }");

(async () => {
  console.log('\n=== T2324 시설 창 — 곁이 아닌 데서 연 창은 둔다 · 곁 → 떠남이면 닫힌다 (Chromium) ===');
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
  const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const WOX = ZONES.hanbando.worldOffsetX || 0, WOY = ZONES.hanbando.worldOffsetY || 0;
  // 탁 트인 땅 — 자리 A(모닥불) 와 그 동쪽 800px(곁 밖) 둘 다 물 · 바위 · 짙은 숲 없음
  const open = (x, y) => { for (let dx = -160; dx <= 160; dx += 32) for (let dy = -160; dy <= 160; dy += 32)
    if (T.isWaterCellLocal('hanbando', x + dx, y + dy) || T.isRockCellLocal('hanbando', x + dx, y + dy) || T.getForestMultiplier('hanbando', x + dx, y + dy) > 1.5) return false; return true; };
  let site = null;
  for (let i = 0; i < 40000 && !site; i++) {
    const x = 3000 + (i * 977) % 54000, y = 3000 + (i * 1361) % 54000;
    if (open(x, y) && open(x + 800, y) && open(x + 1600, y) && open(x + 2400, y)) site = { x, y };
  }
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' });
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  ok((await _upP).ok, 'central 기동');
  ok((await _zp).ok, 'zone 기동');
  ok(!!site, '탁 트인 자리(전제)', site ? `${site.x},${site.y}` : '');

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const errs = [];
  async function scenario(tag, sx) {
    const R = {};
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(`${tag}: ${String(e.message).slice(0, 160)}`));
    if (tag === 'bait') await page.route('**/client/30-n-net.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: BAIT1.src }));
    const side = () => page.evaluate(() => window.__getActiveSide());
    const panelOpen = () => page.evaluate(() => document.getElementById('sidePanel').classList.contains('open'));
    const body = () => page.evaluate(() => (document.getElementById('spBody') || {}).textContent || '');
    const fac = () => page.evaluate(() => window.__getFacility());
    const shiftK = async () => { await page.keyboard.down('Shift'); await page.keyboard.press('k'); await page.keyboard.up('Shift'); };
    const closeAll = () => page.evaluate(() => { if (window.__getActiveSide()) closeSide(); });
    async function goTo(x, y) {
      for (let i = 0; i < 20; i++) {
        await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(800);
        const c = (await page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null))) || (await page.evaluate(() => window.__getMyAbs()));
        if (c && Math.hypot(c.x - (x + WOX), c.y - (y + WOY)) <= 200) return true;
      }
      return false;
    }
    // 곁 쪽지가 바뀔 때까지(1.2초 박자) 기다림
    async function waitNear(want) { for (let i = 0; i < 20; i++) { const f = await fac(); if (want ? (f && f.near) : !(f && f.near)) return true; await sleep(400); } return false; }
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    const enter = await page.$('#enter'); if (enter) await enter.click();
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
    await sleep(2000);
    R.at = await goTo(sx, site.y);
    R.noNear = await waitNear(false);
    // ⓐ [Shift K] — 3초 동안 열려 있나(300 ms 마다 봄)
    await closeAll(); await sleep(300);
    await shiftK();
    let keptK = true; for (let i = 0; i < 10; i++) { await sleep(300); if ((await side()) !== 'facility' || !(await panelOpen())) { keptK = false; break; } }
    R.keptK = keptK; R.textK = await body();
    if (tag === 'bait') { await ctx.close(); return R; }
    // ⓓ Esc
    await page.keyboard.press('Escape'); await sleep(500);
    R.escClosed = (await side()) == null && !(await panelOpen());
    // ⓐ 아이콘
    await page.evaluate(() => document.querySelector('#sidebar .sb-icon[data-side="facility"]').click());
    let keptI = true; for (let i = 0; i < 10; i++) { await sleep(300); if ((await side()) !== 'facility') { keptI = false; break; } }
    R.keptI = keptI;
    // ⓓ [Shift K] 한 번 더 → 닫힘 · [K] → 제작 창
    await shiftK(); await sleep(500);
    R.toggleClosed = (await side()) == null && !(await panelOpen());
    await shiftK(); await sleep(500);
    const s0 = await side();
    await page.keyboard.press('k'); await sleep(600);
    R.kSwitch = `${s0} → ${await side()}`; R.kOk = s0 === 'facility' && (await side()) === 'craft';
    await closeAll(); await sleep(300);
    // ⓑ 모닥불을 지으면 저절로 열림 → 떠나면 닫힘
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 12, item_campfire: 1 } })); await sleep(900);
    await page.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'campfire', floor: 0 })); await sleep(1500);
    let f1 = null, sd = null;
    for (let i = 0; i < 25; i++) { await sleep(600); f1 = await fac(); sd = await side(); if (f1 && f1.near && sd === 'facility') break; }
    R.autoOpen = !!(f1 && f1.near && f1.near.kind === 'cook' && f1.near.mine && sd === 'facility');
    R.autoWhy = f1 && f1.near ? `${f1.near.ko} · ${f1.near.kind} · 판 ${sd}` : `시설 없음 · 판 ${sd}`;
    await goTo(sx + 800, site.y); await waitNear(false); await sleep(600);
    R.leaveClosed = (await side()) !== 'facility';
    // ⓒ 곁 밖에서 손으로 연 창을 든 채 곁 → 떠남
    await shiftK(); await sleep(2500);
    R.cHeld = (await side()) === 'facility';
    await goTo(sx, site.y); R.cNear = await waitNear(true); await sleep(600);
    R.cAtFire = await side();
    await goTo(sx + 800, site.y); await waitNear(false); await sleep(600);
    R.cLeft = await side();
    await ctx.close();
    return R;
  }
  const R = await scenario('real', site.x);
  ok(R.at && R.noNear, '곁에 시설이 없는 자리에 섰다(전제)');
  ok(R.keptK, '★★ⓐ 곁이 아닌 데서 [Shift K] 로 연 시설 창이 3초 동안 열려 있다');
  ok(/시설 앞에 서면/.test(R.textK), '★ⓐ 그 창에 "시설 앞에 서면 …" 안내 글이 있다', R.textK.slice(0, 40));
  ok(R.escClosed, '★ⓓ Esc 로 닫힌다');
  ok(R.keptI, '★ⓐ 왼쪽 기둥 아이콘으로 연 시설 창도 3초 동안 열려 있다');
  ok(R.toggleClosed, '★ⓓ [Shift K] 를 한 번 더 누르면 닫힌다');
  ok(R.kOk, 'ⓓ 시설 창이 열린 채 [K] → 제작 창으로 바뀐다', R.kSwitch);
  ok(R.autoOpen, '★ⓑ 내 모닥불을 지으면 요리 창이 저절로 열린다', R.autoWhy);
  ok(R.leaveClosed, '★ⓑ 모닥불 곁을 떠나면 닫힌다');
  ok(R.cHeld, '★ⓒ 곁 밖에서 손으로 연 창이 열려 있다(전제)');
  ok(R.cNear && R.cAtFire === 'facility', '★ⓒ 창을 든 채 모닥불 곁에 들어서면 열린 채 그 시설 창', `판 ${R.cAtFire}`);
  ok(R.cLeft !== 'facility', '★★ⓒ 그 뒤 곁을 떠나면 닫힌다', `판 ${R.cLeft}`);
  const RB = await scenario('bait', site.x + 2400);
  ok(BAIT1.n === 1 && RB.noNear && !RB.keptK, '미끼 ㉠ 옛 줄(`was &&` 뺌)의 30-n-net → ⓐ 빨강(3초 안에 닫힘)', `바꾼 자리 ${BAIT1.n} · 열려 있음 ${RB.keptK}`);
  const jsErrs = errs.filter((e) => !/Failed to load resource/.test(e));
  ok(jsErrs.length === 0, '클라 JS 예외 0', jsErrs.slice(0, 2).join(' | '));
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('E2E 예외:', e); process.exit(1); });
