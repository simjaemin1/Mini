'use strict';
// (@regress 없음 — T1609 계측 · 러너 밖) [T1582 lib 를 베낌 — WebDriver 포트 WD_PORT · 포트 홀드 · 끔 = T1529_WELCOME_BOX=0] 실클라 둘(WebKitGTK · 크롬) × 팔(끔 · 켬) 공용 — 세계 띄우기 · 느린 중계 · 엔진 어댑터.
//   t1529-webkit.js(중계 · WebDriver) · t1529-mem.js(크롬) 를 한 곳으로 모았다. 제품 코드 무변.
const path = require('path'), fs = require('fs'), http = require('http'), net = require('net'), { spawn, execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function sp(file, env, pre) { const p = spawn(process.execPath, (pre ? ['-r', pre] : []).concat([path.join(ROOT, 'server', file)]), { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
const NET = { down: 0, sent: 0, conns: 0 };
function slowProxy(listen, target, kbps) {
  const per = kbps > 0 ? Math.max(1, Math.floor(kbps * 1024 / 100)) : 0;
  const srv = net.createServer((c) => {
    NET.conns++;
    const t = net.connect(target, '127.0.0.1'); c.pipe(t);
    const q = []; let qn = 0, tEnd = false;
    t.on('data', (b) => { NET.down += b.length; if (!per) { c.write(b); return; } q.push(b); qn += b.length; if (qn > (8 << 20)) t.pause(); });
    const iv = per ? setInterval(() => {
      let budget = per;
      while (budget > 0 && q.length) { const b = q[0]; if (b.length <= budget) { c.write(b); NET.sent += b.length; budget -= b.length; qn -= b.length; q.shift(); } else { NET.sent += budget; c.write(b.subarray(0, budget)); q[0] = b.subarray(budget); qn -= budget; budget = 0; } }
      if (qn < (2 << 20)) t.resume();
      if (tEnd && !q.length) { clearInterval(iv); c.end(); }
    }, 10) : null;
    t.on('end', () => { tEnd = true; if (!per) c.end(); });
    const kill = () => { if (iv) clearInterval(iv); try { c.destroy(); } catch (e) {} try { t.destroy(); } catch (e) {} };
    c.on('error', kill); t.on('error', kill); c.on('close', kill);
  });
  srv.listen(listen, '127.0.0.1'); return srv;
}
// 세계 — central 3010 · 존 hanbando(느린 중계면 3021 + 중계 3020 · 아니면 3020 직접)
async function bootWorld({ seed, env, kbps, tmpPrefix }) {
  const D = fs.mkdtempSync(tmpPrefix || '/tmp/t1582w-'); fs.copyFileSync(seed, path.join(D, 'w.db'));
  const c = sp('central.js', { PORT: '3010', DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central: ' + c._o.slice(-300));
  for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG', 'T1582_LACK_ORDER', 'T1609_X']) if (!(k in env)) delete process.env[k];
  const zport = kbps > 0 ? '3021' : '3020';
  const t0 = Date.now();
  const z = sp('zone.js', Object.assign({ PORT: zport, ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, env));
  const proxy = kbps > 0 ? slowProxy(3020, 3021, kbps) : null;
  const up = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!up.ok) throw new Error('zone: ' + up.why);
  return { D, c, z, proxy, bootMs: Date.now() - t0, boot: (z._o.match(/\[T1448\][^\n]*/) || [''])[0] };
}

// ── [T1609] 세계 띄우기 2 — 사본 DB · 중앙 DB 를 띄우기 전에 손볼 수 있다(시험 손님 · 사유지 · 가구 — 사본에서만) · 존 프리로드(시계 밀기)
//   zoneDbPrep(dbPath) : 존 DB 사본에 쓴다(존 뜨기 전) · centralSeed(cdbPath) : 중앙을 한 번 띄워 틀을 만든 뒤 죽이고 행을 넣고 다시 띄운다 · pre : 존 프리로드 파일
async function bootWorld2({ seed, env, kbps, tmpPrefix, zoneDbPrep, centralSeed, pre }) {
  const D = fs.mkdtempSync(tmpPrefix || '/tmp/t1609w-'); fs.copyFileSync(seed, path.join(D, 'w.db'));
  if (zoneDbPrep) zoneDbPrep(path.join(D, 'w.db'));
  const cenv = { PORT: '3010', DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
  let c = sp('central.js', cenv);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central: ' + c._o.slice(-300));
  if (centralSeed) {
    c.kill('SIGKILL'); await sleep(2500); centralSeed(path.join(D, 'c.db'));
    c = sp('central.js', cenv);
    if (!(await FB.waitUp(c, /central server up on/, { name: 'central2' })).ok) throw new Error('central2: ' + c._o.slice(-300));
  }
  for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG', 'T1582_LACK_ORDER']) if (!(k in env)) delete process.env[k];
  const zport = kbps > 0 ? '3021' : '3020';
  const t0 = Date.now();
  const z = sp('zone.js', Object.assign({ PORT: zport, ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, env), pre);
  const proxy = kbps > 0 ? slowProxy(3020, 3021, kbps) : null;
  const up = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!up.ok) throw new Error('zone: ' + up.why);
  return { D, c, z, proxy, bootMs: Date.now() - t0, boot: (z._o.match(/\[T1448\][^\n]*/) || [''])[0] };
}
function killAll(world) { try { if (world && world.proxy) world.proxy.close(); } catch (e) {} for (const p of procs.splice(0)) { try { p.kill('SIGKILL'); } catch (e) {} } try { if (world && world.D) fs.rmSync(world.D, { recursive: true, force: true }); } catch (e) {} }
// ── 엔진 어댑터 — exA(src, args): src = async 함수 몸통(return 으로 값) · 같은 글이 두 엔진에서 돈다
function wd(method, p, body) { return new Promise((res, rej) => { const d = body ? JSON.stringify(body) : null; const r = http.request({ host: '127.0.0.1', port: +(process.env.WD_PORT || 4455), path: p, method, headers: { 'content-type': 'application/json', ...(d ? { 'content-length': Buffer.byteLength(d) } : {}) } }, (s) => { let b = ''; s.on('data', (c) => { b += c; }); s.on('end', () => { try { res(JSON.parse(b)); } catch (e) { res({ raw: b }); } }); }); r.on('error', rej); if (d) r.write(d); r.end(); }); }
async function openWebkit() {
  const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
  const id = s.value && s.value.sessionId; if (!id) throw new Error('WebDriver 세션 ' + JSON.stringify(s).slice(0, 200));
  await wd('POST', `/session/${id}/timeouts`, { script: 600000, pageLoad: 120000 });
  await wd('POST', `/session/${id}/window/rect`, { width: 1580, height: 790, x: 0, y: 0 });
  const E = { kind: 'webkit', ua: (s.value.capabilities || {}).browserVersion };
  E.goto = async (url) => { await wd('POST', `/session/${id}/url`, { url }); };
  E.exA = async (src, args) => {
    const script = `const cb = arguments[arguments.length - 1]; const a = Array.prototype.slice.call(arguments, 0, -1); (async function () { ${src}\n }).apply(null, a).then(cb, (e) => cb({ __err: String(e && e.message || e) }));`;
    const r = await wd('POST', `/session/${id}/execute/async`, { script, args: args || [] });
    if (r.value && r.value.__err) throw new Error(r.value.__err);
    if (r.value && r.value.error) throw new Error(String(r.value.message || r.value.error).slice(0, 300));
    return r.value;
  };
  E.shot = async (file) => { const r = await wd('GET', `/session/${id}/screenshot`); fs.writeFileSync(file, Buffer.from(r.value, 'base64')); };
  E.pids = () => { try { return execSync("pgrep -f 'WebKitWebProcess' || true").toString().split('\n').filter(Boolean).map(Number); } catch (e) { return []; } };
  E.close = async () => { await wd('DELETE', `/session/${id}`).catch(() => {}); };
  return E;
}
async function openChrome() {
  const PW = require('playwright');
  const browser = await PW.chromium.launch({ headless: true, args: ['--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ viewport: { width: 1580, height: 790 } }), page = await ctx.newPage();
  const E = { kind: 'chrome', ua: browser.version(), page, ctx };
  E.cdp = await ctx.newCDPSession(page);
  E.goto = async (url) => { await page.goto(url, { waitUntil: 'load', timeout: 120000 }); };
  E.exA = async (src, args) => {
    const r = await page.evaluate(async ([s, a]) => { try { const F = Object.getPrototypeOf(async function () {}).constructor; return await new F(s)(...a); } catch (e) { return { __err: String(e && e.message || e) }; } }, [src, args || []]);
    if (r && r.__err) throw new Error(r.__err);
    return r;
  };
  E.shot = async (file) => { await page.screenshot({ path: file }); };
  E.close = async () => { await browser.close().catch(() => {}); };
  return E;
}
const open = (kind) => (kind === 'webkit' ? openWebkit() : openChrome());
module.exports = { ROOT, FB, sleep, sp, NET, bootWorld, bootWorld2, killAll, open };
