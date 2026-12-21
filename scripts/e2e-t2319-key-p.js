#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · 실서버 판 하나 · 실클라 하나(판 셋 · 약 2분)
// @bait 2
// === scripts/e2e-t2319-key-p.js — [P] 를 누르면 기술 판만 열리고 밭은 안 지어진다 · 한글 입력 상태에서도 [P] · [K] 가 판을 연다 (T2319 · 실클라) ==========
// ★왜 [지시 T2319]: [P] 를 두 손이 받았다 — `99-main` 맨손 체인(밭 짓기 `build farmland`)과 `50-i-panel` 단축키 줄(기술 판). 화면이 가르치는 것은
//   왼쪽 줄 「스킬 (P)」 하나다(「농지 (P)」 단추는 `.hud-actions` 라 늘 숨음) → 임자 = 기술 판 · `99-main` 의 'p' 줄을 뺐다(T2312 [K] 와 같은 꼴).
//   덧(같은 카드에서 잼): `50-i-panel` 은 글자를 `e.key` 로 읽어 한글 입력 상태에서 K 가 'ㅏ' · P 가 'ㅔ' 로 와 판이 안 열렸다 — `normalizeKey`(e.code 먼저)로 바꿈.
// 잴 것(사람이 누르는 것 · 서버로 가는 것):
//   ① [P] → 1.2초 뒤 기술 판(`skills`)이 열려 있고 · 서버로 간 `build` 0
//   ② [P] 한 번 더 → 판이 닫히고 · `build` 여전히 0
//   ③ 한글 입력 상태 [P](key 'ㅔ' · code KeyP) → 기술 판이 열림 · `build` 0
//   ④ 한글 입력 상태 [K](key 'ㅏ' · code KeyK) → 제작 창(`craft`)이 열림
// 미끼(파일 안): ㉠ 옛 둘째 손(window keydown 에서 P → `build farmland`)을 페이지에 다시 붙임 → ① 빨강 ·
//   ㉡ `50-i-panel` 을 옛 읽기(`e.key.toLowerCase()`)로 되돌려 실음 → ③ 빨강.
// 실행: node scripts/e2e-t2319-key-p.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-t2319-c-${process.pid}.db`, ZDB = `/tmp/e2e-t2319-z-${process.pid}.db`;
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
// 미끼 ㉡ — 단축키 줄의 글자 읽기만 옛 꼴로(바꾼 자리를 센다)
const PANEL = fs.readFileSync(path.join(ROOT, 'public', 'client', '50-i-panel.js'), 'utf8');
const BAIT2 = LB.swap(PANEL, '    const k = normalizeKey(e);\n', '    const k = e.key.toLowerCase();\n');

(async () => {
  console.log('\n=== T2319 [P] 한 손 — 기술 판만 · 밭 0 · 한글 입력 상태 (Chromium) ===');
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0' });
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  ok((await _upP).ok, 'central 기동');
  ok((await _zp).ok, 'zone 기동');

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const errs = [];
  async function scenario(tag) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errs.push(`${tag}: ${String(e.message).slice(0, 160)}`));
    // 서버로 가는 글을 다 적는다(제품 무변 — 소켓 send 를 감쌈)
    await page.addInitScript(() => {
      window.__t2319Sent = [];
      const S = WebSocket.prototype.send;
      WebSocket.prototype.send = function (d) { try { const m = JSON.parse(d); if (m && m.type) window.__t2319Sent.push(m); } catch (e) {} return S.call(this, d); };
    });
    if (tag === 'bait2') await page.route('**/client/50-i-panel.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: BAIT2.src }));
    const side = () => page.evaluate(() => window.__getActiveSide());
    const builds = () => page.evaluate(() => window.__t2319Sent.filter((m) => m.type === 'build').map((m) => m.buildType));
    const ime = (key, code) => page.evaluate(([key, code]) => {   // 한글 입력 상태의 누름 — key 는 한글 자모 · code 는 자리
      const t = document.body;
      t.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }));
      t.dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true, cancelable: true }));
    }, [key, code]);
    const R = {};
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    const enter = await page.$('#enter'); if (enter) await enter.click();
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
    await sleep(2000);
    await page.keyboard.press('Escape'); await sleep(300);
    if (tag === 'bait1') await page.evaluate(() => window.addEventListener('keydown', (e) => { if (!e.shiftKey && e.key.toLowerCase() === 'p') window.__sendPrimary({ type: 'build', buildType: 'farmland', floor: 0 }); }));
    R.side0 = await side(); R.b0 = await builds();
    await page.keyboard.press('p'); await sleep(1200);
    R.side1 = await side(); R.b1 = await builds();
    await page.keyboard.press('p'); await sleep(800);
    R.side2 = await side(); R.b2 = await builds();
    await ime('ㅔ', 'KeyP'); await sleep(800);
    R.side3 = await side(); R.b3 = await builds();
    await ime('ㅔ', 'KeyP'); await sleep(500);
    await ime('ㅏ', 'KeyK'); await sleep(800);
    R.side4 = await side();
    await ctx.close();
    return R;
  }
  const R = await scenario('real');
  ok(R.side0 == null && R.b0.length === 0, '[전제] 들어온 뒤 판 닫힘 · 짓기 0', `판 ${R.side0} · 짓기 ${R.b0.join(',') || 0}`);
  ok(R.side1 === 'skills' && R.b1.length === 0, '★★① [P] → 기술 판만 열림(1.2초 뒤) · 서버로 간 짓기 0', `판 ${R.side1} · 짓기 ${R.b1.join(',') || 0}`);
  ok(R.side2 == null && R.b2.length === 0, '② [P] 한 번 더 → 닫힘 · 짓기 0', `판 ${R.side2} · 짓기 ${R.b2.join(',') || 0}`);
  ok(R.side3 === 'skills' && R.b3.length === 0, '★③ 한글 입력 상태 [P](ㅔ) → 기술 판 열림 · 짓기 0', `판 ${R.side3} · 짓기 ${R.b3.join(',') || 0}`);
  ok(R.side4 === 'craft', '★④ 한글 입력 상태 [K](ㅏ) → 제작 창 열림', `판 ${R.side4}`);
  const RB1 = await scenario('bait1');
  ok(!(RB1.side1 === 'skills' && RB1.b1.length === 0), '미끼 ㉠ 옛 둘째 손(P → 밭 짓기)을 다시 붙임 → ① 빨강', `바꾼 자리 1(window keydown P → build farmland 한 손 더) · 판 ${RB1.side1} · 짓기 ${RB1.b1.join(',') || 0}`);
  const RB2 = await scenario('bait2');
  ok(BAIT2.n === 1 && RB2.side3 !== 'skills', '미끼 ㉡ 단축키 줄을 옛 읽기(e.key)로 → ③ 빨강(한글 상태에서 안 열림)', `바꾼 자리 ${BAIT2.n} · 판 ${RB2.side3}`);
  ok(errs.length === 0, '페이지 오류 0', errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`\n결과 ${pass}/${fail}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
