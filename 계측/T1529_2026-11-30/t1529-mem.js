#!/usr/bin/env node
// (@regress 없음 — T1529 계측 · 러너 밖) 한 시간 걷는 봇의 클라 메모리 — 진짜 클라(크롬 헤드리스 · Playwright) · 라이브 사본 길
//   존(hanbando · 마을 켬 · 도적 끔)을 심은 DB(새 세계 + 11-23 라이브 길 그날 꼴)로 띄우고 클라로 들어가, 한 시간 걷는 거리(걸음 64 px/s × 3,600초 = 230,400 px)를
//   마을들을 잇는 줄로 순간 이동 32 px 씩 간다(0.05초마다 — 한 시간 거리를 6분에). 거리 10 % 마다: 가득 청소(CDP `HeapProfiler.collectGarbage`) 뒤
//   JS 힙(`Runtime.getHeapUsage` usedSize) · 클라가 쥔 길 칸(`conns.get('hanbando').roads.size`) · 건물 수 · 받은 짐(종류별 글자).
//   쓰는 법: node 계측/T1529_2026-11-30/t1529-mem.js --seed <db> --out <json> [--root <제품 트리>] [--env K=V,…] [--dist 230400] [--tag 이름]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
if (require.main === module) require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const SY = require(path.join(ROOT, 'scripts', 't1446-synth'));
const SEED = arg('--seed', ''), OUT = arg('--out', ''), DIST = +arg('--dist', '230400'), TAG = arg('--tag', '');
const ENV = {}; for (const kv of (arg('--env', '') || '').split(',').filter(Boolean)) { const i = kv.indexOf('='); ENV[kv.slice(0, i)] = kv.slice(i + 1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
const V = (() => { const l = console.log; console.log = () => {}; try { return SY.villageCenters(); } finally { console.log = l; } })();
//   길 — 광장에서 가장 가까운 마을부터 차례로(가까운 이웃 차례) 마을 가운데를 잇는 곧은 줄 · 거리 DIST 에서 자른다(32 px 걸음)
function route() {
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config')), SQ = ZONES.hanbando.mainSquare;
  const left = V.vils.map((v) => [v.cx * 32 + 16, v.cy * 32 + 16]); const pts = [[SQ.x, SQ.y]];
  while (left.length) { const [x, y] = pts[pts.length - 1]; let bi = 0, bd = Infinity; for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0] - x, left[i][1] - y); if (d < bd) { bd = d; bi = i; } } pts.push(left.splice(bi, 1)[0]); }
  const steps = []; let dist = 0;
  for (let i = 1; i < pts.length && dist < DIST; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 32));
    for (let j = 1; j <= n && dist < DIST; j++) { steps.push([Math.round(x0 + (x1 - x0) * j / n), Math.round(y0 + (y1 - y0) * j / n)]); dist += Math.hypot(x1 - x0, y1 - y0) / n; } }
  return { steps, dist: Math.round(dist), vils: pts.length };
}

(async () => {
  const out = { tag: TAG, root: ROOT, env: ENV, dist: DIST, at: new Date().toISOString(), pts: [] };
  let browser = null;
  try {
    const D = fs.mkdtempSync('/tmp/t1529mem-'); fs.copyFileSync(SEED, path.join(D, 'w.db'));
    const c = sp('central.js', { PORT: '3010', DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
    if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central');
    for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG']) if (!(k in ENV)) delete process.env[k];
    const z = sp('zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, ENV));
    if (!(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('zone');
    await sleep(20000);
    const PW = require('playwright');   // 상자에 깔린 것(전역)
    browser = await PW.chromium.launch({ headless: true, args: ['--js-flags=--expose-gc'] });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.addInitScript(() => { try { window.AudioContext = undefined; window.webkitAudioContext = undefined; } catch (e) {}
      window.__mRx = {}; const D = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
      Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D.get.call(this); }, set(fn) {
        D.set.call(this, typeof fn !== 'function' || (this.url || '').indexOf(':3020') < 0 ? fn : function (ev) { try { const d = ev.data; if (typeof d === 'string') { const m = /^\{"type":"([a-z_0-9]+)"/.exec(d.slice(0, 48)); const k = m ? m[1] : '?'; const e = window.__mRx[k] || (window.__mRx[k] = [0, 0]); e[0]++; e[1] += d.length; } } catch (e) {} return fn.call(this, ev); });
      } }); });
    await page.goto('http://localhost:3010/', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => { const b = document.getElementById('enter'); const s = document.getElementById('startZone'); return !!(b && b.onclick && !b.disabled && s && [...s.options].some((x) => x.value === 'hanbando' && !x.disabled) && typeof _t1163Hf !== 'undefined' && _t1163Hf.hanbando); }, null, { timeout: 120000 });
    await page.evaluate(() => { document.getElementById('startZone').value = 'hanbando'; document.getElementById('enter').click(); });
    await page.waitForFunction(() => !!(window._shadowMask && window.__getPrimaryZoneId && window.__getPrimaryZoneId() === 'hanbando'), null, { timeout: 180000 });
    await sleep(6000);
    const meas = async (label, done) => {
      await cdp.send('HeapProfiler.collectGarbage'); await sleep(300); await cdp.send('HeapProfiler.collectGarbage');
      const h = await cdp.send('Runtime.getHeapUsage');
      const s = await page.evaluate(() => { const c = conns.get('hanbando'); return { roads: c && c.roads ? c.roads.size : -1, blds: c && c.buildings ? c.buildings.size : -1, rx: window.__mRx }; });
      out.pts.push({ label, done, heapMB: +(h.usedSize / 1048576).toFixed(1), totalMB: +(h.totalSize / 1048576).toFixed(1), roads: s.roads, blds: s.blds, rx: Object.fromEntries(Object.entries(s.rx).filter(([k]) => /road|welcome|building/.test(k)).map(([k, v]) => [k, [v[0], +(v[1] / 1048576).toFixed(2)]])) });
    };
    await meas('들어감', 0);
    const R = route(); out.route = { steps: R.steps.length, dist: R.dist, vils: R.vils };
    await page.evaluate((steps) => { window.__mWalk = { i: 0 }; const W = window.__mWalk; W.iv = setInterval(() => { if (W.i >= steps.length) { clearInterval(W.iv); W.done = true; return; } const [x, y] = steps[W.i++]; window.__sendPrimary({ type: 'teleport_debug', x, y }); }, 50); }, R.steps);
    let next = 0.1;
    for (;;) {
      await sleep(2000);
      const w = await page.evaluate(() => ({ i: window.__mWalk.i, done: !!window.__mWalk.done }));
      const frac = w.i / R.steps.length;
      if (frac >= next || w.done) { await meas(`${Math.round(Math.min(frac, 1) * 100)}%`, +frac.toFixed(3)); next += 0.1; }
      if (w.done) break;
    }
    out.errs = await page.evaluate(() => (window.__errs || []).length || 0);
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  try { if (browser) await browser.close(); } catch (e) {}
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ tag: TAG, err: out.err, route: out.route, pts: out.pts.map((p) => [p.label, p.heapMB, p.roads]) }).slice(0, 1500));
  process.exit(0);
})();
