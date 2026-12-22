#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t1553-welcome-box.js — 접속 첫 묶음 줄이기(T1529_WELCOME_BOX) 켬 기본 · '0' = 옛 바이트 · 큰 지도 · 미니맵이 안 빈다 [T1553 · S2] ====================
//
// ★무엇을 재나 — T1553 : 손잡이 `T1529_WELCOME_BOX` 를 켬 기본(`'0'` 만 끔 · 빈 값도 켬)으로 올렸다(먼 옮김 코너로 보류했다가 T1582 고침 뒤 ★T1609 가 다시 켰다 — 이 파일은 T1553 켬 기본 꼴 그대로). 하네스는 두 겹이다:
//   Ⓐ 서버(ws 클라 · 브라우저 없음 · 마을 · 짐승 켠 한반도):
//      기본(env 없음) — 실클라와 같은 `hf`(로비 `/terrain.json` 서명)를 실은 소켓의 welcome: `hfHit` 1 · 지형 칸 없음 · 건물 = 둘레 청크만(통째 소켓의 그 청크 건물과 id 같음 ·
//        둘레 밖 켜진 청크가 따로 있어도 0) · 짐승 = 첫 틱 원(AOI) 안만 · `hf` 없음 · 틀린 `hf` = 통째(통째 소켓과 지형 글자 같음 — 큰 지도가 쓰는 존 지형).
//      `'0'` — 같은 `hf` 소켓의 welcome 글자 = `t1453full=1` 소켓(종전 통째) 글자(소켓마다 다른 칸 — `pid · playerId · name · guestToken · worldClock` — 만 가린다).
//   Ⓑ 실클라(브라우저 · 기본 · `'0'` 두 판): 클라가 로비에서 받은 존 지형을 쥐고 있어 welcome 이 지형을 빼도 — 큰 지도(`/bigmap.png` 받음 · 강 줄 · 점 · 그림 픽셀) ·
//      미니맵(존 칸 · 색 · 점)이 0 이 아니고 **두 판 같다**(기본 판은 `hfHit` · '0' 판은 지형 통째 — 두 판이 실제로 다른 길을 탔다는 증거도 단언한다).
//   미끼 둘(이 파일 안 · 바꾼 자리 정확히 1 · 사본은 임시 폴더 · 존 아이는 프리로드가 컴파일 직전 글자를 바꾼다 · 클라는 브라우저가 받는 글자를 바꾼다 — 파일 무변):
//      ① 큰 지도가 비는 사본 — 로비가 받은 존 지형을 클라가 안 쥔다(서버가 지형을 빼면 `hfHit` 인데 쥔 것이 없다 — 지형을 welcome 에서만 읽는 회귀) → Ⓑ 큰 지도 · 강 줄 단언 빨강
//      ② `'0'` 에서 옛 바이트와 다른 사본 — `'0'` 이 둘레 문을 안 끈다(손잡이 글자를 안 본다) → Ⓐ `'0'` 글자 단언 빨강
// ★자명 통과 금지 — 견준 칸 > 0(지형 글자 100 KB 넘음 · 건물 · 짐승 · 강 줄 · 지도 픽셀) · 둘레 밖 켜진 청크 건물 > 0 · 미끼마다 빨강 · 옛 코드(기본 끔)에서 빨강.
// 실행: node scripts/test-t1553-welcome-box.js   (존 기동 여섯 · 약 6분)
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(central · hanbando)
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const LB = require('./lib-bait');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const J = JSON.stringify;
const Z = ZONES.hanbando, ZID = 'hanbando', CPORT = 3010, ZPORT = Z.port, SQ = Z.mainSquare;
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const NSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8'), MSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '99-main.js'), 'utf8');
const CS = +((fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8').match(/const CHUNK_SIZE = (\d+);/) || [])[1] || 0);   // 청크 px(정본 글자)
const CAR = +((ZSRC.match(/const CHUNK_ACTIVE_RADIUS = (\d+);/) || [])[1] || 0);   // 청크 구독 반지름 px(정본 글자)
const AOI = +((ZSRC.match(/const AOI_RADIUS = (\d+);/) || [])[1] || 0);   // 틱 짐승 원(정본 글자)
const RR = Math.ceil(CAR / CS);
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1553-'));
const MASK = ['pid', 'playerId', 'name', 'guestToken', 'worldClock'];   // 소켓마다 · 순간마다 다른 칸(같은 판 · 같은 설정의 두 통째 소켓도 이 다섯만 다르다 — 아래가 먼저 단언한다)
const KNOBS = ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG'];

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, d) => { if (c) pass++; else fail++; say(`  ${c ? '✓' : '✗'} ${m}${d !== undefined && d !== '' ? '  ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 심을 자리 ───────────────────────────────────────────────────────────────────────────────────
const ckOf = (px, py) => [Math.floor(px / CS), Math.floor(py / CS)];
const [C0x, C0y] = ckOf(SQ.x, SQ.y);
const VB = (() => { const l = console.log; console.log = () => {}; try { return require('./t1446-synth').villageCenters(); } finally { console.log = l; } })();
const free = (x, y) => !VB.blocked(x, y);
const cfree = (gx, gy) => free(gx * CS + CS / 2, gy * CS + CS / 2);
const ringSet = (px, py) => { const [cx, cy] = ckOf(px, py), s = new Set(); for (let dx = -RR; dx <= RR; dx++) for (let dy = -RR; dy <= RR; dy++) s.add(`${cx + dx}_${cy + dy}`); return s; };
const cpx = (g) => g * CS + CS / 2;

// ── 띄우기 ──────────────────────────────────────────────────────────────────────────────────────
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, (env._pre ? ['-r', env._pre] : []).concat([path.join(ROOT, 'server', file)]), { cwd: ROOT, env: (() => { const e = Object.assign({}, process.env, env); delete e._pre; return e; })(), stdio: ['ignore', 'pipe', 'pipe'] });
  p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
async function stopAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; await sleep(800); }
function baitPre(b) {
  const f = path.join(WD, `bait-${Math.random().toString(36).slice(2, 7)}.cjs`);
  fs.writeFileSync(f, `'use strict';const M=require('module'),_c=M.prototype._compile,F=${J(b.from)},T=${J(b.to)},S=${J(path.join(ROOT, 'server', b.file))};
M.prototype._compile=function(c,fn){if(fn===S)c=c.replace(F,T);return _c.call(this,c,fn);};`);
  return f;
}
//   손잡이 env 는 판이 준 것만 — 어미 env 의 손잡이(야간 · 사람)를 지우고 시작한다(env 없음 = 제품 기본)
async function boot(env, bait, villages) {
  await stopAll();
  const D = path.join(WD, 'run-' + Math.random().toString(36).slice(2, 7)); fs.mkdirSync(D);
  const c = sp('central.js', { PORT: String(CPORT), DB_PATH: path.join(D, 'central.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: ZID });
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) return { ok: false, why: 'central ' + cu.why };
  const zenv = Object.assign({ PORT: String(ZPORT), ZONE_ID: ZID, DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: `http://localhost:${CPORT}`, PUBLIC_HOST: 'localhost',
    ENABLE_VILLAGES: villages ? '1' : '0', ENABLE_WILDLIFE: villages ? '1' : '0', ENABLE_BANDITS: '0', _pre: bait ? baitPre(bait) : '' }, env);
  const e = Object.assign({}, process.env, zenv); for (const k of KNOBS) if (!(k in env)) delete e[k]; delete e._pre;
  const args = (zenv._pre ? ['-r', zenv._pre] : []).concat([path.join(ROOT, 'server', 'zone.js')]);
  const z = spawn(process.execPath, args, { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  z._o = ''; z.stdout.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); z.stderr.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); procs.push(z);
  const zu = await FB.waitUp(z, /zone server up on/, { name: ZID, capMs: 300000 });
  return { ok: zu.ok, why: zu.why, z };
}

// ── 소켓 — welcome(글자 · 객체) · 첫 틱 짐승 · 내 자리 ────────────────────────────────────────
function sock(q) {
  const ws = new WebSocket(`ws://127.0.0.1:${ZPORT}/?${q}`, { perMessageDeflate: false });
  const S = { ws, wel: null, str: '', pid: null, pos: null, firstMobs: null, bsp: [], spawnAt: 0 };
  ws.on('message', (d) => {
    const str = String(d); let m; try { m = JSON.parse(str); } catch (e) { return; }
    if (m.type === 'welcome' && !S.wel) { S.wel = m; S.str = str; S.pid = m.pid || null; }
    else if (m.type === 'buildings_spawn') { S.bsp.push(...(m.buildings || [])); S.spawnAt = Date.now(); }
    else if (m.type === 'resources_spawn') S.spawnAt = Date.now();
    else if (m.type === 'tick') {
      if (!S.firstMobs && Array.isArray(m.mobs)) S.firstMobs = m.mobs.map((x) => x.mid);
      if (S.pid != null && Array.isArray(m.players)) { const me = m.players.find((p) => p.pid === S.pid); if (me) S.pos = [me.x, me.y]; }
    }
  });
  ws.on('error', () => {});
  S.ready = (async () => { for (let k = 0; k < 400 && !(S.wel && S.pos); k++) await sleep(50); return !!S.wel; })();
  S.send = (o) => { try { ws.send(J(o)); } catch (e) {} };
  const iv = setInterval(() => S.send({ type: 'ping', t: Date.now() }), 5000);   // 존은 30초 동안 입력 · ping 없는 소켓을 끊는다
  ws.on('close', () => clearInterval(iv));
  S.close = () => { clearInterval(iv); try { ws.close(); } catch (e) {} };
  return S;
}
async function tp(S, x, y) { S.send({ type: 'teleport_debug', x, y }); for (let k = 0; k < 60; k++) { await sleep(25); if (S.pos && Math.abs(S.pos[0] - x) < 1 && Math.abs(S.pos[1] - y) < 1) return true; } return false; }
const terrJ = (S) => J(S.wel && S.wel.hardcodedTerrain);
const diffKeys = (a, b) => { const o = []; for (const k of new Set([...Object.keys(a.wel), ...Object.keys(b.wel)])) if (J(a.wel[k]) !== J(b.wel[k])) o.push(k); return o; };
const sigOf = () => { const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'hanbando-terrain.json'), 'utf8')); try { require(path.join(ROOT, 'server', 'region-profiles')).restoreBakeOff(all); } catch (e) {}
  return require(path.join(ROOT, 'public', 'terrain-sig.js')).terrainSig(all[ZID]); };   // 존이 견주는 그 서명(제품 함수) = 클라가 로비 지형에서 세는 그 값

// ── Ⓐ 서버 판 ──────────────────────────────────────────────────────────────────────────────────
async function runServer(env, bait, withFar) {
  const R = { why: null };
  const bt = await boot(env, bait, true); if (!bt.ok) { R.why = bt.why; return R; }
  await sleep(8000);   // 마을 시딩 · 짐승 스폰이 청크를 켤 때까지
  const sig = sigOf(), enc = encodeURIComponent(sig);
  let P = null, far = null;
  if (withFar) {   // 둘레 밖 켜진 청크 — 다른 사람(P)이 먼 마을에 서서 그 청크를 켠다
    far = VB.vils.map((v) => [Math.floor((v.cx * 32 + 16) / CS), Math.floor((v.cy * 32 + 16) / CS)]).filter(([gx, gy]) => Math.max(Math.abs(gx - C0x), Math.abs(gy - C0y)) >= 2 * RR + 2 && cfree(gx, gy))
      .sort((a, b) => Math.hypot(a[0] - C0x, a[1] - C0y) - Math.hypot(b[0] - C0x, b[1] - C0y))[0] || null;
    P = sock('name=t1553p&color=%23aa5533'); await P.ready; R.pTp = far ? await tp(P, cpx(far[0]), cpx(far[1])) : false; await sleep(1500);
  }
  // ★[T2340] 견줄 소켓보다 먼저 한 사람(K)이 서서 둘레 청크를 다 깨운다 — T2260(청크 깨우기 나눔) 뒤로 바깥 겹은 틱 예산으로 뒤에 깨므로,
  //   갓 뜬 존에 소켓 여럿을 한꺼번에 붙이면 맨 먼저 붙은 소켓의 welcome 만 그 겹의 나무가 없다(뒤이어 `resources_spawn` 으로 온다) — 손잡이와 무관한 차이다.
  const K = sock('name=t1553k&color=%23aa5533'); await K.ready;
  { const t0 = Date.now(); while (Date.now() - Math.max(K.spawnAt, t0) < 2000 && Date.now() - t0 < 30000) await sleep(100); R.warmMs = Date.now() - t0; }
  const F = sock('name=t1553f&color=%23aa5533&t1453full=1'), F2 = sock('name=t1553g&color=%23aa5533&t1453full=1'), H = sock(`name=t1553h&color=%23aa5533&hf=${enc}`);
  const W = sock('name=t1553w&color=%23aa5533'), X = sock('name=t1553x&color=%23aa5533&hf=zz');
  for (const S of [F, F2, H, W, X]) await S.ready;
  await sleep(500);
  R.log = (bt.z._o.match(/\[T1529\][^\n]*/g) || []).slice(0, 2);
  R.t = { fBytes: F.str.length, hBytes: H.str.length, hfHit: H.wel.hfHit === 1, hNone: !('hardcodedTerrain' in H.wel), hfHitF: F.wel.hfHit === 1,
    wFull: terrJ(W) === terrJ(F) && terrJ(F).length > 100000, xFull: terrJ(X) === terrJ(F), rivers: ((F.wel.hardcodedTerrain && F.wel.hardcodedTerrain.rivers) || []).length };
  const ring0 = ringSet(SQ.x, SQ.y), bCk = (b) => ckOf(b.x, b.y).join('_');
  const fB = F.wel.buildings || [], hB = H.wel.buildings || [];
  const fIn = fB.filter((b) => ring0.has(bCk(b))).map((b) => b.id).sort(), hIds = hB.map((b) => b.id).sort();
  R.b = { fN: fB.length, hN: hB.length, hOut: hB.filter((b) => !ring0.has(bCk(b))).length, fOut: fB.filter((b) => !ring0.has(bCk(b))).length, same: J(fIn) === J(hIds) };
  const hp = H.pos || [SQ.x, SQ.y], fm = F.wel.mobs || [], hm = H.wel.mobs || [];
  R.m = { fN: fm.length, hN: hm.length, far: hm.filter((m) => Math.hypot(m.x - hp[0], m.y - hp[1]) > AOI + 1).length };
  R.d = { ff: diffKeys(F, F2), hf: diffKeys(H, F), wf: diffKeys(W, F) };   // 같은 설정 두 통째 소켓의 다른 칸 · hf 소켓 ↔ 통째의 다른 칸
  R.n = { mobsF: fm.length, bldF: fB.length, terrBytes: terrJ(F).length };
  for (const S of [F, F2, H, W, X, P, K]) if (S) S.close();
  return R;
}

// ── Ⓑ 실클라 판 ────────────────────────────────────────────────────────────────────────────────
async function runBrowser(env, clientBait) {
  const R = { why: null };
  const bt = await boot(env, null, false); if (!bt.ok) { R.why = bt.why; return R; }
  await sleep(4000);
  let browser = null;
  try {
    browser = await require('./e2e-browser').launch({ headless: true });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }), page = await ctx.newPage();
    const png = { n: 0, ok: 0, bytes: 0 };
    page.on('response', (r) => { try { if (/\/bigmap\.png/.test(r.url())) { png.n++; if (r.status() === 200) png.ok++; } } catch (e) {} });
    if (clientBait) {   // 미끼 — 브라우저가 받는 클라 글자를 바꾼다(파일 무변 · 바꾼 자리는 호출한 쪽이 센다)
      await page.route(clientBait.re, async (route) => { const resp = await route.fetch(); const body = (await resp.text()).replace(clientBait.from, clientBait.to); await route.fulfill({ response: resp, body }); });
    }
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'load' });
    let ready = false; for (let k = 0; k < 480 && !ready; k++) { try { ready = !!(await page.evaluate(() => { const b = document.getElementById('enter'), s = document.getElementById('startZone');
      return !!(b && b.onclick && !b.disabled && s && [...s.options].some((x) => x.value === 'hanbando' && !x.disabled) && typeof _t1163Hf !== 'undefined' && _t1163Hf.hanbando); })); } catch (e) {} if (!ready) await sleep(250); }
    R.lobby = ready; if (!ready) throw new Error('로비 서명 못 셈');
    await page.evaluate(() => {   // 첫 welcome 의 글자 수 · hfHit · 지형 칸 — 소켓 onmessage 를 감싸 적는다(제품 무변)
      window.__wel = null; const D = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
      Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D.get.call(this); }, set(fn) {
        D.set.call(this, typeof fn !== 'function' || (this.url || '').indexOf(':3020') < 0 ? fn : function (ev) { try { const d = ev.data; if (typeof d === 'string' && !window.__wel && /^\{"type":"welcome"/.test(d.slice(0, 48))) window.__wel = { chars: d.length, hfHit: /"hfHit":1/.test(d), ht: d.indexOf('"hardcodedTerrain"') >= 0 }; } catch (e) {} return fn.call(this, ev); }); } });
      document.getElementById('startZone').value = 'hanbando'; document.getElementById('enter').click(); });
    let entered = false; for (let k = 0; k < 720 && !entered; k++) { try { entered = !!(await page.evaluate(() => !!(window._shadowMask && window.__getPrimaryZoneId && window.__getPrimaryZoneId() === 'hanbando'))); } catch (e) {} if (!entered) await sleep(250); }
    R.entered = entered; if (!entered) throw new Error('입장 못 함');
    await sleep(6000);
    R.wel = await page.evaluate(() => window.__wel);
    // 큰 지도 — 사람이 여는 길(M 키) · 맞춤 보기 · 층마다 읽는 자료 수
    await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', code: 'KeyM', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'm', code: 'KeyM', bubbles: true })); });
    for (let k = 0; k < 40; k++) { const st = await page.evaluate(() => { const d = window.__bigMapDbg(); return d.visible && d.zones && d.zones.hanbando && d.zones.hanbando.st === 'ok'; }); if (st) break; await sleep(500); }
    await sleep(1500);
    R.big = await page.evaluate(() => {
      const cv = document.getElementById('bigMapCanvas'), g = cv.getContext('2d'), im = g.getImageData(0, 0, cv.width, cv.height).data;
      let nonBg = 0; for (let i = 0; i < im.length; i += 4) { if (!(im[i] === 10 && im[i + 1] === 14 && im[i + 2] === 20)) nonBg++; }
      const d = window.__bigMapDbg(), t = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; let pts = 0; if (t) for (const r of (t.rivers || [])) pts += (r.path || []).length;
      return { visible: !!d.visible, nonBg, canvas: [cv.width, cv.height], tileSt: d.zones && d.zones.hanbando ? d.zones.hanbando.st : null, lines: t ? (t.rivers || []).length : -1, pts, lakes: t ? (t.lakes || []).length : -1, livePts: d.pts, live: d.live }; });
    R.png = png;
    await page.evaluate(() => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); });
    await sleep(500);
    // 미니맵 — #miniRow (칸 · 색 · 점)
    R.mini = await page.evaluate(() => { const row = document.getElementById('miniRow'); if (!row) return null; const cells = [...row.querySelectorAll('.mini-cell')], dot = document.getElementById('miniDot');
      return { cells: cells.length, labeled: cells.filter((c) => c.textContent.trim()).length, colored: cells.filter((c) => c.style.background && c.style.background !== 'transparent').length, active: cells.filter((c) => c.classList.contains('active')).length, dot: dot ? [dot.style.left, dot.style.top] : null }; });
  } catch (e) { R.why = String(e && e.message || e).slice(0, 300); }
  try { if (browser) await browser.close(); } catch (e) {}
  return R;
}
const bigOk = (R) => !R.why && R.big && R.big.visible && R.big.tileSt === 'ok' && R.png.ok >= 1 && R.big.lines > 10 && R.big.pts > 1000 && R.big.nonBg > 50000 && R.mini && R.mini.cells >= 1 && R.mini.labeled >= 1 && R.mini.active === 1;
const bigKey = (b) => b && { visible: b.visible, nonBg: b.nonBg, canvas: b.canvas, tileSt: b.tileSt, lines: b.lines, pts: b.pts, lakes: b.lakes, livePts: b.livePts };   // 시각에 따라 크는 칸(`live.ageMs`)은 뺀다
const bigSame = (A, B) => !A.why && !B.why && J(bigKey(A.big)) === J(bigKey(B.big)) && J(A.mini) === J(B.mini);

(async () => {
  say('\n=== T1553 — 접속 첫 묶음(T1529_WELCOME_BOX) 켬 기본 · `\'0\'` = 옛 바이트 · 큰 지도 · 미니맵 ===');
  say(`  자: 청크 ${CS} px · 둘레 반지름 ${RR}청크 · 짐승 원 ${AOI} px · 가리는 칸 ${MASK.join(' · ')}`);
  ok(CS === 1024 && RR === 2 && AOI > 0, '[전제] 자의 수는 정본 글자에서', `${CS} · ${RR} · ${AOI}`);
  ok(/const T1529_WELCOME_BOX = process\.env\.T1529_WELCOME_BOX !== '0' && T1493_ROAD_BOX;/.test(ZSRC) && /return T1529_WELCOME_BOX && !\(url && url\.searchParams && url\.searchParams\.get\('t1453full'\) === '1'\);/.test(ZSRC),
    'ⓢ 손잡이 — 켬 기본(`\'0\'` 만 끔 · 빈 값 = 켬 · T1493 켬 위에서만) · 둘레 문은 `t1453full=1` 소켓만 통째');
  ok(/if \(msg\.hfHit\) \{/.test(NSRC) && /_terrainAppliedZones\.add\(_hz\)/.test(NSRC) && /for \(const \[zid, data\] of Object\.entries\(all\)\) window\.Terrain\.setHardcoded\(zid, data\);/.test(MSRC),
    'ⓢ 클라 — 로비(99-main)가 받은 존 지형을 `setHardcoded` 로 쥐고 · `hfHit` 를 받으면(30-n-net) 그 존 것으로 적는다(지형을 welcome 에서만 읽지 않는다)');
  try {
    // Ⓐ 기본
    say('\nⒶ 서버 — 기본(env 없음 = 켬) · 실클라와 같은 `hf` 소켓');
    const A = await runServer({}, null, true);
    ok(!A.why && A.t && A.n.mobsF > 0 && A.n.bldF > 0 && A.n.terrBytes > 100000 && A.t.rivers > 10 && A.pTp, '[전제] 마을 · 짐승 켠 존 기동 · 먼 마을에 선 사람(P)이 둘레 밖 청크를 켰다 · 통째 소켓에 지형 · 건물 · 짐승이 있다', A.why || J({ n: A.n, far: A.pTp, log: A.log }));
    ok(!A.why && A.t.hfHit && A.t.hNone && !A.t.hfHitF, 'Ⓐ ★기본 — `hf` 소켓의 welcome: `hfHit` 1 · 지형 칸 없음 (통째 소켓은 `hfHit` 없음)', `welcome ${A.t && (A.t.hBytes / 1024).toFixed(0)} KB ↔ 통째 ${A.t && (A.t.fBytes / 1024).toFixed(0)} KB`);
    ok(!A.why && A.t.wFull && A.t.xFull, 'Ⓐ ★기본 — `hf` 없음 · 틀린 `hf` = 지형 통째(통째 소켓과 글자 같음 · 강 줄 그대로 — 큰 지도가 존 지형을 쓴다)', `강 ${A.t && A.t.rivers}`);
    ok(!A.why && A.b.fOut > 0 && A.b.hOut === 0 && A.b.same && A.b.hN <= A.b.fN, 'Ⓐ ★기본 — 건물 = 둘레 청크만(통째 소켓의 그 청크 건물과 id 같음 · 둘레 밖 켜진 청크 건물 0)', J(A.b));
    ok(!A.why && A.m.fN > 0 && A.m.far === 0 && A.m.hN < A.m.fN, 'Ⓐ ★기본 — 짐승 = 첫 틱 원 안만(밖 0 · 통째보다 적다)', J(A.m));
    // Ⓐ '0'
    say('\nⒶ 서버 — `T1529_WELCOME_BOX=0` = 옛 바이트');
    const O = await runServer({ T1529_WELCOME_BOX: '0' }, null, false);
    const offDiff = (O.d && O.d.hf) || [];
    ok(!O.why && O.n.mobsF > 0 && O.n.bldF > 0 && O.n.terrBytes > 100000, "[전제] '0' 존 기동 · 통째 소켓에 지형 · 건물 · 짐승이 있다", O.why || J(Object.assign({ warmMs: O.warmMs }, O.n)));
    ok(!O.why && O.d.ff.every((k) => MASK.includes(k)) && O.d.ff.length > 0, "[전제] 같은 설정의 두 통째 소켓은 가리는 칸 다섯만 다르다(가림이 넓지 않다)", J(O.d && O.d.ff));
    ok(!O.why && offDiff.every((k) => MASK.includes(k)) && !O.t.hfHit && !O.t.hNone, "Ⓐ ★'0' — `hf` 소켓의 welcome 글자 = 통째 소켓 글자(가리는 칸만 다름 · `hfHit` 없음 · 지형 · 건물 · 짐승 통째)", `다른 칸 ${J(offDiff)} · ${O.t && (O.t.hBytes / 1024).toFixed(0)} KB ↔ ${O.t && (O.t.fBytes / 1024).toFixed(0)} KB`);
    ok(!O.why && O.b.same && O.b.hN === O.b.fN && O.m.hN === O.m.fN, "Ⓐ ★'0' — 건물 · 짐승 개수까지 통째(둘레로 안 잘린다)", J({ b: O.b, m: O.m }));

    // Ⓑ 실클라
    say('\nⒷ 실클라(브라우저) — 기본 · `\'0\'` 두 판: 큰 지도 · 미니맵');
    const BD = await runBrowser({}, null), B0 = await runBrowser({ T1529_WELCOME_BOX: '0' }, null);
    ok(!BD.why && !B0.why && BD.wel && B0.wel && BD.wel.hfHit && !BD.wel.ht && !B0.wel.hfHit && B0.wel.ht && BD.wel.chars < B0.wel.chars, '[전제] 두 판이 다른 길을 탔다 — 기본 판 welcome 은 `hfHit`(지형 없음) · `\'0\'` 판은 지형 통째', BD.why || B0.why || J({ d: BD.wel, o: B0.wel }));
    ok(bigOk(BD), 'Ⓑ ★기본 판 — 큰 지도(`/bigmap.png` 받음 · 지도 조각 ok · 강 줄 · 점 · 그림 픽셀)와 미니맵(존 칸 · 이름 · 현재 칸)이 안 빈다', BD.why || J({ png: BD.png, big: BD.big, mini: BD.mini }));
    ok(bigOk(B0), "Ⓑ '0' 판도 같은 단언 — 큰 지도 · 미니맵이 안 빈다(자 자체가 옛 길에서 선다)", B0.why || J({ png: B0.png, big: B0.big, mini: B0.mini }));
    ok(bigSame(BD, B0), "Ⓑ ★큰 지도 · 미니맵이 두 판 같다(강 줄 수 · 점 수 · 그림 픽셀 수 · 칸 · 점)", J({ d: BD.big, o: B0.big, md: BD.mini, mo: B0.mini }));

    // 미끼
    say('\n미끼 둘(파일 무변 · 바꾼 자리 1)');
    { const from = 'for (const [zid, data] of Object.entries(all)) window.Terrain.setHardcoded(zid, data);', to = '/* 미끼: 로비 지형을 안 쥔다 */';
      const n = LB.count(MSRC, from), r = await runBrowser({}, { re: /\/client\/99-main\.js/, from, to });
      ok(n === 1 && !r.why && r.entered && r.wel && r.wel.hfHit && !bigOk(r) && r.big && r.big.lines <= 10, '미끼 ① 큰 지도가 비는 사본(로비가 받은 지형을 클라가 안 쥔다 — 서버가 지형을 빼면 큰 지도 강 줄이 빈다) → Ⓑ 큰 지도 · 강 줄 빨강',
        `바꾼 자리 ${n} · 강 줄 ${r.big && r.big.lines} · 점 ${r.big && r.big.pts}${r.why ? ' · ' + r.why : ''}`); }
    { const from = "const T1529_WELCOME_BOX = process.env.T1529_WELCOME_BOX !== '0' && T1493_ROAD_BOX;", to = "const T1529_WELCOME_BOX = process.env.T1529_WELCOME_BOX !== 'off' && T1493_ROAD_BOX;";
      const n = LB.count(ZSRC, from), r = await runServer({ T1529_WELCOME_BOX: '0' }, { file: 'zone.js', from, to }, false), od = (r.d && r.d.hf) || [];
      ok(n === 1 && !r.why && r.n.bldF > 0 && (od.some((k) => !MASK.includes(k)) || r.t.hfHit), "미끼 ② `'0'` 에서 옛 바이트와 다른 사본(`'0'` 이 둘레 문을 안 끈다) → Ⓐ '0' 글자 빨강", `바꾼 자리 ${n} · 다른 칸 ${J(od)} · hfHit ${r.t && r.t.hfHit}${r.why ? ' · ' + r.why : ''}`); }
  } finally { await stopAll(); try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {} }
  say(`\n=== T1553: ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await stopAll(); process.exit(1); });
