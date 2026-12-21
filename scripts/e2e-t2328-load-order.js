#!/usr/bin/env node
// @regress
// @nightly A   ← 야간 세 밤 분할(T238) · central 하나 · 실클라(판 약 30번 · 약 2분)
// @bait 1
// === scripts/e2e-t2328-load-order.js — 클라 조각이 늦게 와도 앞 조각의 시계 일이 던지지 않는다 (T2328 · 실클라) ==========
// ★왜 [지시 T2328]: `44-h-hud` 는 실리자마자 `setInterval(updateHud, 100)` 을 건다. `updateHud` 가 부르던 `t2118Draining` 은
//   `50-i-panel`(뒤에 실림)에 있다 ⇒ 50 이 실리기 전의 틱마다 `ReferenceError: t2118Draining is not defined` 를 던지고
//   그 아래 배고픔 · 목마름 · 기력 줄을 못 그렸다. 빠른 상자에서도 새로 열 때 1 ~ 2번(짐 판의 e2e-nature 빨강) ·
//   느린 망(조각 사이가 100ms 를 넘음)이면 50 이 올 때까지 100ms 마다 — 실제 플레이어도 겪는다.
// 잴 것(사람이 보는 것):
//   ⓐ 늦춤 없이 연 화면 — 스크립트 예외 0
//   ⓑ `client/` 조각마다 그 조각부터 뒤를 0.7초 늦게 실어도 — 스크립트 예외 0(어느 경계에서든 · 등록 순서는 index.html 그대로)
//   ⓒ 50-i-panel 이 아직 안 온 동안에도 목마름 칸이 `updateHud` 로 그려진다(처음 글 "100/100" → 그린 글 "100")
// 미끼(파일 안): ㉠ `44-h-hud` 를 옛 줄(`const _dr = t2118Draining();` — typeof 지킴 없음)로 실음 → ⓑ(45 늦춤) · ⓒ 빨강.
// 실행: node scripts/e2e-t2328-load-order.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010;
const CDB = `/tmp/e2e-t2328-c-${process.pid}.db`;
{ const LT = require('./lib-tmp'); LT.own(CDB); }
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
// 조각 등록 순서 = index.html 의 `client/NN-….js` 줄 차례(파일 이름 정렬이 아니라)
const HTML = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
const PARTS = [...HTML.matchAll(/<script src="client\/([^"?]+\.js)/g)].map((m) => m[1]);
// 미끼 ㉠ — 제품 44-h-hud 에서 typeof 지킴만 뺀 것(바꾼 자리를 센다)
const HUD = fs.readFileSync(path.join(ROOT, 'public', 'client', '44-h-hud.js'), 'utf8');
const BAIT1 = LB.swap(HUD, "const _dr = typeof t2118Draining === 'function' ? t2118Draining() : [];", 'const _dr = t2118Draining();');
const DELAY_MS = 700;

(async () => {
  console.log('\n=== T2328 클라 조각 늦게 실기 — 앞 조각의 시계 일이 던지지 않는다 (Chromium) ===');
  ok(PARTS.length >= 20 && PARTS.includes('44-h-hud.js') && PARTS.includes('50-i-panel.js'), 'index.html 조각 목록(전제)', `${PARTS.length}개`);
  const _central = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  ok((await FB.waitUp(_central, /central server up on/, { name: 'central' })).ok, 'central 기동');

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  // from: 이 조각부터 뒤를 늦춤(null = 늦춤 없음) · hud: 44 사본 · probe: 50 이 오기 전 목마름 칸 글을 읽음
  async function load(from, { hud = null, probe = false } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 140)));
    const at = from ? PARTS.indexOf(from) : -1;
    let seen50 = false, thirstBefore50 = null;
    await page.route('**/client/*.js*', async (r) => {
      const f = r.request().url().split('/client/')[1].split('?')[0];
      if (at >= 0 && PARTS.indexOf(f) >= at) await new Promise((z) => setTimeout(z, f === '50-i-panel.js' && probe ? DELAY_MS * 2 : DELAY_MS));
      if (f === '50-i-panel.js') seen50 = true;
      if (f === '44-h-hud.js' && hud) return r.fulfill({ status: 200, contentType: 'application/javascript', body: hud });
      return r.continue();
    });
    const nav = page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'load', timeout: 60000 });
    if (probe) {
      // 44 가 실리고 50 이 아직 안 온 창(늦춤의 앞쪽) — updateHud 가 두세 번 돈 뒤 읽는다
      await page.waitForFunction(() => typeof updateHud === 'function', null, { timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(350);
      thirstBefore50 = await page.evaluate(() => ({ t: (document.getElementById('thirstText') || {}).textContent, p50: typeof t2118Draining === 'function' }));
    }
    await nav; await page.waitForTimeout(1200);
    await ctx.close();
    return { errs, thirstBefore50, seen50 };
  }

  const base = await load(null);
  ok(base.errs.length === 0, 'ⓐ 늦춤 없이 연 화면 — 스크립트 예외 0', base.errs.slice(0, 2).join(' | '));
  const bad = [];
  for (const f of PARTS.slice(1)) {
    const r = await load(f);
    if (r.errs.length) bad.push(`${f}: ${r.errs.slice(0, 2).join(' | ')} (${r.errs.length})`);
  }
  ok(bad.length === 0, `ⓑ 조각마다 그 뒤를 ${DELAY_MS}ms 늦춰도 스크립트 예외 0 (경계 ${PARTS.length - 1}곳)`, bad.slice(0, 3).join(' ;; '));
  const pr = await load('45-t-market.js', { probe: true });
  ok(pr.thirstBefore50 && pr.thirstBefore50.p50 === false && pr.thirstBefore50.t === '100',
     'ⓒ 50-i-panel 이 오기 전에도 목마름 칸이 그려짐', JSON.stringify(pr.thirstBefore50));
  ok(pr.errs.length === 0, 'ⓒ 그 판 스크립트 예외 0', pr.errs.slice(0, 2).join(' | '));

  // 미끼 ㉠ — 옛 줄이면 빨강이어야 한다(던짐 · 목마름 칸이 처음 글 그대로)
  const bt = await load('45-t-market.js', { hud: BAIT1.src, probe: true });
  const bThrow = bt.errs.filter((e) => /t2118Draining is not defined/.test(e)).length;
  ok(BAIT1.n === 1 && bThrow > 0 && bt.thirstBefore50 && bt.thirstBefore50.t !== '100',
     '미끼 ㉠ 옛 줄(typeof 지킴 뺌)의 44-h-hud → ⓑ ⓒ 빨강(t2118Draining 예외 · 50 이 오기 전 목마름 칸 안 그려짐)',
     `바꾼 자리 ${BAIT1.n} · 예외 ${bThrow}번 · ${JSON.stringify(bt.thirstBefore50)}`);

  await browser.close();
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
