#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2120 덧 판 자 · 제품 무변)
// T2120 덧 — 서버를 켠 채 얼었다 깨면(SIGSTOP N초 · 덧으로 멈춘 사이 벽시계 +ms) **실제 브라우저 손님**(Chromium · 로비 `#enter` · 실제 클라 코드)이
//   깬 첫 틱에 끊기나 · 스스로 다시 붙나(몇 초) · 자리 · 가방 · 몸 상태(게이지)를 잃나 · 화면 달력 · 알림이 무엇으로 바뀌나.
// 쓰는 법: node 계측/T2120_2026-12-12/browser-wake.js <출력 폴더> <멈춤 초> [멈춘 사이 벽시계 뜀 ms] [포트 바탕]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]), STOP = +process.argv[3] || 180, JMS = +process.argv[4] || 0, PBASE = +process.argv[5] || 42330;
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const JF = path.join(OUT, 'jump.txt'); fs.writeFileSync(JF, '0');
const CJ = path.join(ROOT, 'scripts', 'clock-jump.js');
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
// 로비가 존을 "살아 있음"으로 보려면 존 설정 주소(제품 고정 포트 3010 · 3020)여야 한다 — e2e-conn 처럼 그 둘을 이 판이 쥔다(`lib-port.hold`)
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const CP = 3010, ZP = 3020;
const procs = []; let bootN = 0;
function boot(file, env) {
  const e = Object.assign({}, process.env, env, { T2104_JUMP_FILE: JF, NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + CJ).trim() });
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGCONT'); p.kill('SIGKILL'); } catch (e) {} } });
const rec = { stop: STOP, jumpMs: JMS, err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
(async () => {
  const c = boot('central.js', { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  const z = boot('zone.js', { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
    VILLAGE_MAX: '6', ENABLE_WILDLIFE: '0', ZONE_TEST_INV: 'pine_log:3,meat_raw:2,seed_lettuce:2' });
  const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  const con = []; page.on('console', (m) => { const t = m.text(); if (/\[ws\]|reconnect|close|welcome/i.test(t)) con.push([Date.now(), t.slice(0, 200)]); });
  await page.goto(`http://localhost:${CP}/`, { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await page.waitForSelector('#enter:not([disabled])', { timeout: 120000 }); await page.click('#enter');
  const t0 = Date.now(); while (Date.now() - t0 < 180000) { if (await page.evaluate(() => !!(window.__inWorld && window.__inWorld()))) break; await sleep(500); }
  await sleep(8000);
  const snap = () => page.evaluate(() => { const s = window.__connState ? window.__connState() : {}; const ws = window.__primaryWs ? window.__primaryWs() : null; const a = window.__getMyAbs ? window.__getMyAbs() : null;
    const cal = window.__calendar ? window.__calendar() : null; const el = document.getElementById('netLost');
    return { phase: s.phase, attempts: s.attempts, ws: ws ? ws.readyState : null, pid: window.__getPlayerId ? window.__getPlayerId() : null, inWorld: !!(window.__inWorld && window.__inWorld()),
      abs: a ? { x: Math.round(a.x), y: Math.round(a.y) } : null, inv: window.__getInv ? JSON.stringify(window.__getInv()) : null, body: window.__bodyState ? JSON.stringify(window.__bodyState).slice(0, 300) : null,
      cal: cal && cal.label, banner: el && !el.hidden ? (el.innerText || '').slice(0, 160) : '', notices: (window.__notices || []).slice(-6) }; });
  rec.before = await snap(); save();
  const tStop = Date.now();
  z.kill('SIGSTOP'); c.kill('SIGSTOP');
  await sleep(3000); if (JMS) fs.writeFileSync(JF, String(JMS));
  await sleep(STOP * 1000 - 3000);
  rec.duringEnd = await snap();   // 서버가 언 동안 브라우저가 본 것(멈춤 끝 직전)
  c.kill('SIGCONT'); z.kill('SIGCONT'); const wake = Date.now(); rec.wakeAt = wake;
  const seq = []; let lastKey = '';
  while (Date.now() - wake < 120000) { const s = await snap(); const k = [s.phase, s.ws, s.pid, s.inWorld, s.cal, s.banner].join('|'); if (k !== lastKey) { seq.push(Object.assign({ s: +((Date.now() - wake) / 1000).toFixed(1) }, s)); lastKey = k; } await sleep(250); }
  rec.seq = seq; rec.after = await snap(); rec.console = con.filter((x) => x[0] >= tStop).map((x) => [+((x[0] - wake) / 1000).toFixed(1), x[1]]).slice(0, 30);
  const zl = fs.readFileSync(path.join(OUT, 'zone.js.1.log'), 'utf8').split('\n');
  rec.zoneLines = zl.filter((l) => /좀비|T2120|T2104J|botT|게스트|guest|\+ |\- |로그인|날 뜀/.test(l)).slice(-20);
  await page.screenshot({ path: path.join(OUT, 'after.png') });
  save(); await browser.close();
  console.log(JSON.stringify({ before: rec.before, duringEnd: rec.duringEnd, seq: rec.seq.map((x) => ({ s: x.s, phase: x.phase, ws: x.ws, pid: x.pid, inWorld: x.inWorld, cal: x.cal, banner: x.banner, abs: x.abs })), after: rec.after, zoneLines: rec.zoneLines }, null, 1));
  process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
