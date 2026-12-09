#!/usr/bin/env node
// scripts/t1604-arrive-probe.js — T1604 계측 도구(@regress 아님): 도착 직후 첫 "마을에서 너무 멉니다" 가 몇 ms 가는가.
// 길 셋(걸어 들어옴 · 접속 직후 마을 한복판 · 재접속)을 실클라로 잰다. 존 건너 도착은 T1515 가 잰 값을 인용한다(존 둘 필요).
// 쓰는 법: node scripts/t1604-arrive-probe.js [--out 파일.json]   (환경 변수 그대로 존에 물린다 — T1490_NEAR_NOW=1 로 켬/끔 비교)
// 셈: 마을 한가운데 250px 안에 든 첫 순간(t0)부터 40ms 마다 한 가지 명령만 보낸다.
//   A = `/인출`(곳간·기부·소속과 같은 near 변수) 의 첫 "멉니다" 아닌 답까지 ms · B = `village_view` 의 첫 `gate.near=true` 답까지 ms.
//   B 는 열기가 표시 사본을 쓰므로 A 와 섞지 않는다(시도를 따로).
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/t1604-central-${process.pid}.db`, ZDB = `/tmp/t1604-zone-${process.pid}.db`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const outIdx = process.argv.indexOf('--out');
const OUT = outIdx > 0 ? process.argv[outIdx + 1] : null;

(async () => {
  const c = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const upP = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, VILLAGE_MAX: '3', VILLAGE_DAY_MS: '600', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', E2E_GIVE: '1', ONB_ENABLE: '1', MEMBER_N: '3' });
  const zp = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  if (!(await upP).ok || !(await zp).ok) { console.log('기동 실패'); process.exit(2); }
  for (let i = 0; i < 90; i++) { const m = await (await fetch(`http://localhost:${CPORT}/zones`)).json(); const zz = m.zones && m.zones.hanbando; if (zz && zz.population != null && zz.cap) break; await sleep(1000); }
  const { DatabaseSync } = require('node:sqlite');
  const rows = new DatabaseSync(ZDB).prepare('SELECT id, name, cx, cy FROM villages WHERE zone = ?').all('hanbando');
  const V = rows[0];
  const VX = V.cx * 32 + 16, VY = V.cy * 32 + 16;
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, executablePath: chromium.executablePath() });

  async function enterFast(page) {
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 60; i++) { const b = await page.$('#enter'); if (b) { await b.click(); break; } await sleep(250); }
    for (let i = 0; i < 400 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(50);
  }
  // 한 번 재기. mode 'A'|'B', way 'walk'|'inside'. 반환 ms(정수) 또는 -1(8초 안에 못 받음)
  async function measure(page, mode, way) {
    return page.evaluate(([mode, way, vx, vy, vid]) => new Promise((resolve) => {
      const T = (x, y) => window.__sendPrimary({ type: 'teleport_debug', x, y });
      let n = 0, notices0 = (window.__notices || []).length; window.__notices = []; window.__vvGate = null;
      if (!window.__vvHooked) { window.__vvHooked = true; const o = window.villageViewOnMessage; window.villageViewOnMessage = function (m) { try { if (m && m.view && m.view.gate) window.__vvGate = m.view.gate; } catch (e) {} return o.apply(this, arguments); }; }
      let t0 = null, x = vx - 420, y = vy;
      if (way === 'inside') { T(vx, vy); t0 = performance.now(); } else T(x, y);
      const walk = setInterval(() => { if (t0 != null) return; x += 12; T(x, y); if (Math.hypot(x - vx, y - vy) <= 250) t0 = performance.now(); }, 100);
      let last = 0, tAbs = -1;
      const tick = setInterval(() => {
        const now = performance.now();
        if (t0 == null) return;
        if (tAbs < 0 && (window.__notices || []).some((t) => /텔레포트/.test(t))) tAbs = Math.round(now - t0);   // 서버가 첫 워프를 받았다는 증거(ms)
        if (now - t0 > 8000) { clearInterval(tick); clearInterval(walk); resolve(-1); return; }
        if (mode === 'A') {
          const ns = window.__notices || [];
          if (ns.some((t) => /멉니다/.test(t)) && ns.length) { /* 아직 멂 */ }
          if (ns.some((t) => !/멉니다/.test(t) && /인출|곳간|열지|촌장/.test(t))) { clearInterval(tick); clearInterval(walk); resolve(Math.round(now - t0) + '/' + tAbs); return; }
          window.__notices = [];
          if (now - last >= 40) { last = now; window.__sendPrimary({ type: 'chat', text: '/인출' }); }
        } else {
          if (window.__vvGate && window.__vvGate.near === true) { clearInterval(tick); clearInterval(walk); resolve(Math.round(now - t0) + '/' + tAbs); return; }
          if (now - last >= 40) { last = now; window.__sendPrimary({ type: 'village_view', vid }); }
        }
      }, 4);
    }), [mode, way, VX, VY, V.id]);
  }
  const res = {};
  const cfg = process.env.T1490_NEAR_NOW === '1' ? 'on' : 'off';
  const SETTLE = +(process.env.SETTLE_MS || 0);   // 접속 뒤 가만히 둔 ms(0 = 접속 첫 스냅샷 곧바로)
  for (const way of (process.env.WAYS || 'walk,inside,reconnect').split(',')) {
    for (const mode of ['A', 'B']) {
      const ms = [];
      for (let k = 0; k < 5; k++) {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        let page = await ctx.newPage();
        await enterFast(page);
        if (way === 'reconnect') { await page.close(); page = await ctx.newPage(); await enterFast(page); }
        await sleep(SETTLE);
        ms.push(await measure(page, mode, way === 'walk' ? 'walk' : 'inside'));
        await ctx.close();
      }
      res[`${way}:${mode}`] = ms;
      console.log(`T1490=${cfg} settle=${SETTLE} ${way} ${mode} ms=${JSON.stringify(ms)}`);
    }
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ cfg, res }, null, 1));
  await browser.close();
  process.exit(0);
})().catch((e) => { console.log('ERR', e && e.stack || e); process.exit(1); });
