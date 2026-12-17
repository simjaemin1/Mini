#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly B   ← 실서버 판 하나 · 실클라 셋(약 2분)
// @bait 1
// === scripts/e2e-t1657-greet-resock.js — 촌장 첫 인사를 청한 직후 소켓이 바뀌어도 인사가 온다(★T1643 고침 · T1657 하네스) ==========
//   ★까닭(T1643): 클라는 마을 목소리 거리에 들면 `onboarding_greet` 를 **한 번만** 청했다(`70-lobby.js onbTick` — 표시를 먼저 세우고
//   `sendPrimary` 는 안 열린 소켓엔 말없이 버린다). 청한 직후 소켓이 바뀌면(감시견 끊기 · 넘기 · 안 열린 소켓) 영영 다시 안 청해
//   새 손님이 촌장 인사 · 첫 의뢰를 못 받았다(판 도구 강제 차례 '라' — 켬 5/5 · 끔 3/3). 고침 = 청한 표시를 "그 소켓에 보냈다"로.
//   central + 존(마을 켬)을 띄워 실클라로 — 회선 속도에 안 기댄다: 클라가 첫 `onboarding_greet` 를 보낸 바로 뒤 그 소켓을 닫는다(서버 답은 닫힌 소켓으로 가 사라진다).
//   ① 소켓을 닫아도 새 소켓에서 촌장 인사(`onboarding_quest` kind greet)가 온다 · 청한 횟수 2 이상 · 소켓 닫힘 1
//   ② 끔 대조 — 안 닫으면 인사가 오고 청한 횟수 1(두 번 묻지 않는다 — 서버는 받을 때마다 한 통이라 두 통이 되면 안 된다)
//   ★미끼(파일 안 · 1): 고친 줄을 옛 줄(한 번만 청함)로 되돌린 `70-lobby.js` 사본을 길목에서 갈아 끼워 ① 을 다시 돈다 → 인사가 안 와야(= ① 의 판정이 그것을 잡는다)
//   node scripts/e2e-t1657-greet-resock.js     (약 2분)
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트 — 띄우는 동안 혼자 쥔다
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
FB.mustBeFree([CPORT, ZPORT], 'e2e-t1657-greet-resock');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
FB.reapOnExit(procs);
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(`/tmp/e2e-t1657-${path.basename(file, '.js')}-${process.pid}.log`); p.stdout.pipe(lg); p.stderr.pipe(lg);
  procs.push(p); return p;
}
// 고친 줄(지금) → 옛 줄(미끼). 바꾼 자리가 정확히 1곳인지 센다.
const FIXED_RE = /^ {4}if \(!onbGreetGot && nearVid != null && _onbWs && _onbWs\.readyState === 1 && onbGreeted !== _onbWs\) \{ onbGreeted = _onbWs; sendPrimary\(\{ type: 'onboarding_greet', vid: nearVid \}\); \}$/m;
const OLD = "    if (!onbGreeted && nearVid != null) { onbGreeted = true; sendPrimary({ type: 'onboarding_greet', vid: nearVid }); }";
// 페이지 안: 존 소켓(3020) 보낸 · 받은 것 적기 · close = 첫 greet 400 ms 뒤 그 소켓 닫기
function hook(close) {
  const R = window.__t1657 = { greetSent: 0, greetGot: 0, closed: 0, t0: performance.now() };
  const game = (ws) => /:3020/.test(String(ws.url || ''));
  const send0 = WebSocket.prototype.send;
  WebSocket.prototype.send = function (x) {
    if (game(this) && typeof x === 'string' && x.indexOf('"onboarding_greet"') >= 0) {
      R.greetSent++;
      if (close && !R.closed) { R.closed = 1; const r = send0.call(this, x); try { this.close(); } catch (e) {} return r; }   // 보낸 바로 뒤 닫는다 — 서버 답은 닫힌 소켓으로 가 사라진다(빠른 길에서도 답보다 먼저 닫힘)
    }
    return send0.call(this, x);
  };
  const W0 = window.WebSocket;
  window.WebSocket = function (u, p) {
    const ws = p === undefined ? new W0(u) : new W0(u, p);
    if (game(ws)) ws.addEventListener('message', (ev) => { const d = ev.data; if (typeof d === 'string' && d.indexOf('"onboarding_quest"') >= 0 && d.indexOf('"kind":"greet"') >= 0) R.greetGot++; });
    return ws;
  };
  window.WebSocket.prototype = W0.prototype; Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
}
async function visit(browser, close, bait, name) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
  const R = { errs: [] };
  page.on('pageerror', (e) => R.errs.push(String(e.message).slice(0, 200)));
  await page.addInitScript(hook, close);
  if (bait) {
    const src = fs.readFileSync(path.join(ROOT, 'public', 'client', '70-lobby.js'), 'utf8');
    const m = src.match(new RegExp(FIXED_RE.source, 'gm')) || [];
    R.baitSites = m.length;
    const body = src.replace(FIXED_RE, OLD);
    R.baitDiff = body !== src;
    await page.route('**/client/70-lobby.js*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body }));
  }
  await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await page.fill('#name', name); await page.fill('#password', 'pw1234'); await page.click('#enter');
  for (let i = 0; i < 120 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  R.in = await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()));
  // 인사를 기다린다 — 청한 뒤 45초(소켓 다시 붙기 + 다시 청하기 넉넉히)
  for (let i = 0; i < 90; i++) { const x = await page.evaluate(() => window.__t1657); if (x && x.greetGot > 0 && (!close || x.closed)) break; await sleep(500); }
  await sleep(2000);   // 두 번째 인사가 오는지(② 한 통인지) 볼 틈
  Object.assign(R, await page.evaluate(() => Object.assign({}, window.__t1657)));
  await ctx.close(); return R;
}
(async () => {
  const CDB = `/tmp/t1657e-central-${process.pid}.db`, ZDB = `/tmp/t1657e-zone-${process.pid}.db`;
  const c0 = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cUp = FB.waitUp(c0, /central server up on/, { name: 'central' });
  const z0 = boot('zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_BANDITS: '0' });
  const zUp = FB.waitUp(z0, /zone server up on/, { name: 'zone', capMs: 300000 });
  const up = (await cUp).ok && (await zUp).ok; ok(up, '서버 둘 기동');
  if (up) {
    for (let i = 0; i < 120; i++) { try { const z = await (await fetch(`http://localhost:${CPORT}/zones`, { signal: AbortSignal.timeout(3000) })).json(); const h = (z.zones || {}).hanbando || {}; if (h.population != null && h.cap) break; } catch (e) {} await sleep(500); }
    const browser = await require('./e2e-browser').launch({ headless: true });
    const tag = Date.now().toString(36).slice(-4);
    const A = await visit(browser, true, false, 'grA' + tag);
    ok(A.in, '① 접속');
    ok(A.closed === 1, '① 첫 인사를 청한 바로 뒤 소켓을 닫았다', `닫음 ${A.closed}`);
    ok(A.greetGot >= 1, '① ★청한 직후 소켓이 바뀌어도 촌장 인사가 온다', `인사 ${A.greetGot} · 청함 ${A.greetSent}`);
    ok(A.greetSent >= 2, '① 새 소켓에서 다시 청했다(청함 2 이상)', `${A.greetSent}`);
    ok(A.errs.length === 0, '① 페이지 오류 0', A.errs[0]);
    const B = await visit(browser, false, false, 'grB' + tag);
    ok(B.in && B.greetGot === 1 && B.greetSent === 1, '② 안 닫으면 한 번 청하고 인사 한 통(두 번 묻지 않는다)', `인사 ${B.greetGot} · 청함 ${B.greetSent}`);
    // ★미끼 — 옛 줄(한 번만 청함)로 되돌린 사본: ① 의 판정이 "인사 안 옴"을 잡아야 한다
    const X = await visit(browser, true, true, 'grX' + tag);
    ok(X.baitSites === 1 && X.baitDiff, '미끼: 고친 줄을 정확히 1곳 찾아 옛 줄로 바꿨다', `자리 ${X.baitSites}`);
    ok(X.in && X.closed === 1 && X.greetGot === 0, '★미끼 — 옛 줄 사본 → 소켓을 닫으면 인사가 안 온다(① 의 판정이 이걸 잡는다)', `바꾼 자리 ${X.baitSites} · 인사 ${X.greetGot} · 청함 ${X.greetSent}`);
    await browser.close();
  }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  for (const f of [CDB, ZDB]) { try { fs.unlinkSync(f); } catch (e) {} }
  console.log(`\n${pass} 통과 / ${fail} 실패`); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERR', e.message); for (const p of procs) { try { p.kill('SIGKILL'); } catch (x) {} } process.exit(1); });
