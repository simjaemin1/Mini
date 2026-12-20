#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · 지금 A 26 · B 29 · C 30 — 적은 쪽 · 실서버 판 하나 · 실클라 하나(판 둘 · 약 3분)
// @bait 2
// === scripts/e2e-t2312-fire-window.js — 닫힌 모닥불 창에 낡은 「만들기」가 남지 않고, 낚아 온 붕어의 굽기 줄이 열린 창에 뜬다 (T2312 ① · 실클라) ==========
// ★왜 [지시 T2312 ① · T2304 열린 것 ①] 켠 겨울 손님 판의 둘째 굽기에서 서버 시설 쪽지에 `grilled_crucian` can=true 인데 손님이 13.6 ~ 14.8분 못 구웠다.
//   뿌리(이 카드에서 잼): 왼쪽 판(`#sidePanel`)은 닫혀도 화면 밖(left -480px)으로 밀릴 뿐이라 **그 전에 그린 시설 창의 단추가 DOM 에 그대로** 남는다.
//   닫힌 뒤에는 다시 안 그리므로(`activeSide` 가 없음) 그 단추는 굽기 줄이 없는 낡은 목록이고 — 그래도 `offsetParent` 가 있어 "창이 열렸다"로 읽히고 Tab 으로 잡혀 눌린다.
//   판틀은 그것을 열린 창으로 읽어 [Shift K] 를 안 눌렀다(마을 화덕 `hearth 'yard'` 은 저절로 안 열린다 — T1066).
// 잴 것(사람이 보는 것 · 누르는 것):
//   ① 모닥불을 지으면 창이 저절로 열린다(전제) · ② 붕어를 받으면 **열린 창에 「구운 붕어」 만들기가 켜진다**
//   ③ 창을 닫으면(Esc) 판 안에 만들기 단추가 하나도 없다(낡은 단추 0 — Tab 으로 못 잡음) · ④ 닫힌 동안 붕어가 하나 더 와도 단추 0
//   ⑤ [Shift K] 로 다시 열면 「구운 붕어」 줄이 있고 눌러 걸린다(가방 붕어 −1)
//   ⑥ ★[K] 를 누르면 제작 창이 열려 **있고**(1초 뒤에도) 「막대 낚싯대」 줄이 보인다 — 종전엔 K 를 두 손(`50-i-panel` 단축키 줄 · `99-main` `toggleCraft`)이 받아 열리자마자 닫혔다
//      (「지금 할 일」 "제작 창은 [K] 키로 엽니다"가 사람에겐 안 열림 · T2304 판틀은 닫힌 판에 남은 단추를 눌러 지나갔다)
// 미끼(파일 안): ㉠ 닫을 때 비우는 줄을 뺀 클라(그 줄만 빼고 같은 페이지 — 사본은 브라우저 안에서 closeSide 를 옛 몸으로 갈아 끼움) → ③ 빨강 ·
//   ㉡ 옛 둘째 손(window keydown 에서 K → `toggleCraft()`)을 페이지에 다시 붙임 → ⑥ 빨강.
// 실행: node scripts/e2e-t2312-fire-window.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-t2312-c-${process.pid}.db`, ZDB = `/tmp/e2e-t2312-z-${process.pid}.db`;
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
// 미끼 ㉠ — 제품 closeSide 몸에서 비우는 줄만 뺀 것(바꾼 자리를 센다)
const PANEL = fs.readFileSync(path.join(ROOT, 'public', 'client', '50-i-panel.js'), 'utf8');
const CLEAR = "    const _spb = document.getElementById('spBody'); if (_spb) _spb.innerHTML = '';\n";
const _cs = PANEL.match(/  function closeSide\(\) \{\n[\s\S]*?\n  \}\n/);
const BAIT1 = _cs ? LB.swap(_cs[0], CLEAR, '') : { src: '', n: 0 };

(async () => {
  console.log('\n=== T2312 ① 모닥불 창 — 닫힌 창에 낡은 단추 0 · 붕어 굽기 줄 (Chromium) ===');
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
  const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const WOX = ZONES.hanbando.worldOffsetX || 0, WOY = ZONES.hanbando.worldOffsetY || 0;
  let site = null;
  for (let i = 0; i < 40000 && !site; i++) {
    const x = 3000 + (i * 977) % 54000, y = 3000 + (i * 1361) % 54000;
    let good = true;
    for (let dx = -160; dx <= 160 && good; dx += 32) for (let dy = -160; dy <= 160 && good; dy += 32)
      if (T.isWaterCellLocal('hanbando', x + dx, y + dy) || T.isRockCellLocal('hanbando', x + dx, y + dy) || T.getForestMultiplier('hanbando', x + dx, y + dy) > 1.5) good = false;
    if (good) site = { x, y };
  }
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' });
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  ok((await _upP).ok, 'central 기동');
  ok((await _zp).ok, 'zone 기동');

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  const fac = () => page.evaluate(() => window.__getFacility());
  const side = () => page.evaluate(() => window.__getActiveSide());
  const inv = (k) => page.evaluate((k) => (typeof inventory !== 'undefined' && inventory ? (inventory[k] | 0) : -1), k);
  // 판 안의 만들기 단추 — [id, 눌림 가능, Tab 으로 잡힘(tabIndex ≥ 0 · disabled 아님), 판이 열렸나]
  const fmake = () => page.evaluate(() => [...document.querySelectorAll('#spBody [data-fmake]')].map((b) => ({ id: b.dataset.fmake, en: !b.disabled, tab: !b.disabled && b.tabIndex >= 0 })));
  const panelOpen = () => page.evaluate(() => document.getElementById('sidePanel').classList.contains('open'));
  async function scenario(tag) {
    const R = {};
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    if (tag === 'bait') {   // 옛 몸의 closeSide 로 갈아 끼움(같은 이름 · 페이지 전역 함수)
      await page.evaluate((src) => { window.eval(src.replace('function closeSide()', 'closeSide = function ()')); }, BAIT1.src);
    }
    const enter = await page.$('#enter'); if (enter) await enter.click();
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
    await sleep(2000);
    const sx = site.x + (tag === 'bait' ? 400 : tag === 'bait2' ? 800 : 0);
    for (let i = 0; i < 20; i++) {
      await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [sx, site.y]); await sleep(800);
      const c = (await page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null))) || (await page.evaluate(() => window.__getMyAbs()));
      if (c && Math.hypot(c.x - (sx + WOX), c.y - (site.y + WOY)) <= 200) break;
    }
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 12, item_campfire: 1 } })); await sleep(900);
    await page.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'campfire', floor: 0 })); await sleep(1500);
    let f1 = null, sd = null;
    for (let i = 0; i < 25; i++) { await sleep(600); f1 = await fac(); sd = await side(); if (f1 && f1.near && sd === 'facility') break; }
    R.open = !!(f1 && f1.near && f1.near.kind === 'cook' && f1.near.mine && sd === 'facility');
    R.openWhy = f1 && f1.near ? `${f1.near.ko} · ${f1.near.kind} · 판 ${sd}` : `시설 없음 · 판 ${sd}`;
    // ② 붕어 → 열린 창에 구운 붕어
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { crucian: 1 } }));
    let row = null; for (let i = 0; i < 15 && !row; i++) { await sleep(500); row = (await fmake()).find((b) => b.id === 'grilled_crucian' && b.en); }
    R.rowOpen = !!row;
    // ③ Esc 로 닫음 → 판 안 만들기 단추
    await page.keyboard.press('Escape'); await sleep(700);
    R.closed = (await side()) == null && !(await panelOpen());
    R.stale = await fmake();
    // ④ 닫힌 동안 붕어 하나 더
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { crucian: 1 } })); await sleep(2600);
    R.stale2 = await fmake();
    // ⑤ Shift K → 다시 열림 · 구운 붕어 눌러 걸기
    const c0 = await inv('crucian');
    await page.keyboard.down('Shift'); await page.keyboard.press('k'); await page.keyboard.up('Shift'); await sleep(1200);
    R.reopen = (await side()) === 'facility' && (await panelOpen());
    const rr = (await fmake()).find((b) => b.id === 'grilled_crucian' && b.en);
    R.rowReopen = !!rr;
    if (rr) await page.evaluate(() => { const b = document.querySelector('#spBody [data-fmake="grilled_crucian"]'); if (b) b.click(); });
    let c1 = c0; for (let i = 0; i < 10 && c1 >= c0; i++) { await sleep(400); c1 = await inv('crucian'); }
    R.cook = `붕어 ${c0} → ${c1}`; R.cooked = c0 >= 1 && c1 === c0 - 1;
    // ⑥ K — 제작 창(모닥불 곁을 떠나 시설 창이 저절로 닫힌 뒤)
    if (tag === 'bait2') await page.evaluate(() => window.addEventListener('keydown', (e) => { if (!e.shiftKey && e.key.toLowerCase() === 'k' && typeof toggleCraft === 'function') toggleCraft(); }));
    await page.keyboard.press('Escape'); await sleep(400);
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { twig: 4, fiber: 4 } })); await sleep(900);
    await page.keyboard.press('k'); await sleep(1200);
    R.kSide = await side(); R.kOpen = await panelOpen();
    R.kRod = await page.evaluate(async () => { const has = () => [...document.querySelectorAll('#spBody button[data-craft]')].some((b) => b.dataset.craft === 'crude_rod');
      if (has()) return true; for (const c of [...document.querySelectorAll('#spBody [data-cat]')]) { c.click(); await new Promise((r) => setTimeout(r, 300)); if (has()) return true; } return false; });
    return R;
  }
  const R = await scenario('real');
  ok(R.open, '① 모닥불을 지으면 요리 창이 저절로 열린다(전제)', R.openWhy);
  ok(R.rowOpen, '★② 붕어를 받으면 열린 창에 「구운 붕어」 만들기가 켜진다');
  ok(R.closed, '③ Esc — 창이 닫혔다(전제)');
  ok(R.stale.length === 0, '★★③ 닫힌 판 안에 만들기 단추 0(낡은 단추가 Tab · 읽기에 안 잡힘)', `단추 ${R.stale.length} · ${R.stale.map((b) => b.id).join(',')}`);
  ok(R.stale2.length === 0, '★④ 닫힌 동안 붕어가 더 와도 단추 0', `단추 ${R.stale2.length}`);
  ok(R.reopen && R.rowReopen, '★⑤ [Shift K] 로 다시 열면 「구운 붕어」 줄이 있다');
  ok(R.cooked, '⑤ 눌러 걸린다(가방 붕어 −1)', R.cook);
  ok(R.kSide === 'craft' && R.kOpen, '★★⑥ [K] — 제작 창이 열려 있다(1.2초 뒤)', `판 ${R.kSide} · 열림 ${R.kOpen}`);
  ok(R.kRod, '★⑥ 열린 제작 창에 「막대 낚싯대」 줄이 있다');
  const RB = await scenario('bait');
  ok(BAIT1.n === 1 && RB.closed && RB.stale.length > 0, '미끼 ㉠ 닫을 때 비우는 줄을 뺀 closeSide → ③ 빨강(낡은 단추가 남음)', `바꾼 자리 ${BAIT1.n} · 단추 ${RB.stale.length} · ${RB.stale.map((b) => b.id).join(',')}`);
  const RB2 = await scenario('bait2');
  ok(!(RB2.kSide === 'craft' && RB2.kOpen), '미끼 ㉡ K 를 받는 둘째 손을 다시 붙임 → ⑥ 빨강(열리자마자 닫힘)', `바꾼 자리 1(window keydown K → toggleCraft 한 손 더) · 판 ${RB2.kSide} · 열림 ${RB2.kOpen}`);
  const jsErrs = errs.filter((e) => !/Failed to load resource/.test(e));
  ok(jsErrs.length === 0, '클라 JS 예외 0', jsErrs.slice(0, 2).join(' | '));
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('E2E 예외:', e); process.exit(1); });
