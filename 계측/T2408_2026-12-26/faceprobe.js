// T2408 — 쉼터 백필(진짜 `_shelterBackfill`)이 손님이 막 들어온 순간에 끝나게 해, 첫 화면 방향을 잰다.
//   쓰는 법: node 계측/T2408_2026-12-26/faceprobe.js <old|new> <판 수> [force|calm]      (엔진 = E2E_BROWSER)
//   old = 고친 두 줄을 옛 글자로 되돌린 70-lobby.js 를 길목에서 갈아 끼운다. 판마다 서버를 새로 띄운다(쉼터는 한 번만 선다).
//   force = 존 소켓이 첫 말을 받은 때 `/shelterdbg?scan=1` · calm = 안 부른다(대조). 마을 하나(백필이 짧아야 첫 물음보다 앞설 수 있다) — 앞섰는지는 판마다 `pushFirst` 로 적는다.
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const [ver, N, mode] = [process.argv[2] || 'new', +(process.argv[3] || 1), process.argv[4] || 'force'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8');
const NEWL = 'if (!onbState || !onbArrAnswered) {', OLDL = 'if (!onbState) {';
if (SRC.split(NEWL).length !== 2) throw new Error('고친 줄이 1곳이 아님');
const hook = () => {
  const R = window.__f = { ev: [] }, W0 = window.WebSocket, z = (ws) => /:3020/.test(String(ws.url || '')), s0 = W0.prototype.send;
  W0.prototype.send = function (x) { if (z(this) && typeof x === 'string' && x.indexOf('"onboarding_state"') >= 0) R.ev.push(['ask', Math.round(performance.now())]); return s0.call(this, x); };
  window.WebSocket = function (u, p) { const ws = p === undefined ? new W0(u) : new W0(u, p);
    if (z(ws)) ws.addEventListener('message', (e) => { const d = e.data; if (typeof d !== 'string') return; if (!R.ev.length) R.ev.push(['first', Math.round(performance.now())]);
      if (d.indexOf('"type":"onboarding_state"') >= 0) R.ev.push([d.indexOf('"arrive"') >= 0 ? 'answer' : 'push', Math.round(performance.now())]); });
    return ws; };
  window.WebSocket.prototype = W0.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
};
async function one(i) {
  const procs = [], db = (k) => `/tmp/t2408-${k}-${process.pid}-${i}.db`;
  const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'ignore'] }); procs.push(p); return p; };
  let br = null;
  try {
    const c = boot('central.js', { PORT: '3010', DB_PATH: db('c'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
    const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: db('z'), CENTRAL_URL: 'http://localhost:3010', VILLAGE_MAX: '1', VILLAGE_DAY_MS: '500', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0',
      SHELTER_BACKFILL_MS: '4000000' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });   // 스스로 서는 쉼터는 판 밖으로 민다
    if (!(await cu).ok || !(await zu).ok) return { err: '기동' };
    let info = null;
    for (let k = 0; k < 90 && !info; k++) { try { const q = await (await fetch('http://localhost:3010/zones')).json(), h = (q.zones || {}).hanbando || {}; const j = await (await fetch('http://localhost:3020/startinfo')).json(); if (h.cap && h.population != null && j.ok && j.villages.length && j.villages.every((v) => v.arrive)) info = j; } catch (e) {} if (!info) await sleep(1000); }
    br = await require(path.join(ROOT, 'scripts/e2e-browser')).launch({ headless: true });
    const pg = await (await br.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
    await pg.addInitScript(hook);
    if (ver === 'old') await pg.route('**/client/70-lobby.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: SRC.replace(NEWL, OLDL) }));
    let hit = null;
    if (mode === 'force') pg.on('websocket', (ws) => { if (/:3020/.test(ws.url())) ws.once('framereceived', () => { if (hit) return; const h0 = Date.now(); hit = fetch('http://localhost:3020/shelterdbg?scan=1').then((r) => r.json()).then((j) => ({ ...j, ms: Date.now() - h0 })).catch((e) => ({ e: e.message })); }); });
    await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' });
    for (let k = 0; k < 60 && !(await pg.evaluate(() => !!(window.__onbInfo && window.__onbInfo()))); k++) await sleep(500);
    await sleep((i * 170) % 800);   // 클라 박자(0.8초)와 들어가는 때를 판마다 어긋나게
    await pg.evaluate(() => window.__onbAny());
    for (let k = 0; k < 120 && !(await pg.evaluate(() => !!(window.__getSrvAbs && window.__getSrvAbs()))); k++) await sleep(500);
    for (let k = 0; k < 16; k++) { if (await pg.evaluate(() => window.__onbGet().arrived)) break; await sleep(500); }
    const g = await pg.evaluate(() => ({ ...window.__onbGet(), ev: window.__f.ev, ar: typeof onbArrive !== 'undefined' && !!onbArrive }));
    const a = info.villages.find((v) => v.vid === info.recommend), dx = a.cx * 32 + 16 - a.arrive.x, dy = a.cy * 32 + 16 - a.arrive.y;
    const cos = (g.facing.x * dx + g.facing.y * dy) / (Math.hypot(g.facing.x, g.facing.y) * Math.hypot(dx, dy));
    const names = g.ev.map((e) => e[0]), t0 = g.ev.length ? g.ev[0][1] : 0;
    return { cos: +cos.toFixed(3), pushFirst: names.indexOf('push') >= 0 && (names.indexOf('ask') < 0 || names.indexOf('push') < names.indexOf('ask')), arrive: g.ar, ev: g.ev.map((e) => `${e[0]}+${e[1] - t0}`).join(' '), scan: hit ? (await hit).ms : null };
  } catch (e) { return { err: String(e.message).slice(0, 200) }; }
  finally { try { if (br) await br.close(); } catch (e) {} for (const p of procs) { const d = new Promise((r) => p.once('exit', r)); p.kill('SIGKILL'); await d; } for (const k of ['c', 'z']) for (const x of ['', '-wal', '-shm']) { try { fs.unlinkSync(db(k) + x); } catch (e) {} } }
}
(async () => { const L = [];
  for (let i = 0; i < N; i++) { const r = await one(i); L.push(r); console.log(`@@ ${process.env.E2E_BROWSER || 'chromium'} ${ver} ${mode} ${r.err ? '오류' : r.cos > 0.85 ? '봄' : '안봄'} ${JSON.stringify(r)}`); }
  process.exit(ver === 'new' && L.some((r) => r.err || !(r.cos > 0.85)) ? 1 : 0); })();
