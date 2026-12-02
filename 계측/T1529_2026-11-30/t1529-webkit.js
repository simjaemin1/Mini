#!/usr/bin/env node
// (@regress 없음 — T1529 계측 · 러너 밖) Safari 엔진(WebKitGTK · WebKitWebDriver · Xvfb) — 느린 망에서 접속 → 첫 그림 초 · 접속 첫 묶음 바이트
//   T1493 의 WebKit 자(`계측/T1493_2026-11-27/t1493-webkit.js`) 꼴 + **느린 망 실물**: 존 소켓을 이음 중계(포트 3020 → 존 3021)에 태워 서버 → 클라 쪽을
//   초당 `--kbps`(기본 42.5 KB/s — T1125 느린 길 자 · 재민 11-03 라이브 welcome 바이트 ÷ 먹통 초)로 흘린다(로비 · 그림은 central 이라 안 늦춘다 — 접속 첫 묶음만의 몫).
//   재민 Safari 링크 꼴 주소(`?lag=30` — 들어간 뒤 렉 보고)로 열고, 로비가 지형 절 서명(`_t1163Hf` — 로비 `/terrain.json`)을 다 셀 때까지 기다린 뒤 들어간다(사람이 로비에서 몇 초 머무는 꼴 · 팔마다 같다).
//   잰 것: 누름 → welcome 받음 · → 첫 그림(`__loadReport` frame1) · → 입력 · welcome 글자 · 선 위 바이트(중계가 센 서버 → 클라 바이트 · 압축 뒤) · 클라가 쥔 길 칸.
//   쓰는 법: DISPLAY=:99 (Xvfb) · WebKitWebDriver --port=4444 가 떠 있어야 한다.
//     node 계측/T1529_2026-11-30/t1529-webkit.js --seed <db> --out <json> [--root <제품 트리>] [--env K=V,…] [--kbps 42.5] [--runs 2] [--tag 이름]
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), net = require('net'), { spawn } = require('child_process');
const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
if (require.main === module) require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020, 3021);   // 제품 고정 포트 — 하네스와 나란히 돌면 줄 선다
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const SEED = arg('--seed', ''), OUT = arg('--out', ''), KBPS = +arg('--kbps', '42.5'), RUNS = +arg('--runs', '2'), TAG = arg('--tag', '');
const ENV = {}; for (const kv of (arg('--env', '') || '').split(',').filter(Boolean)) { const i = kv.indexOf('='); ENV[kv.slice(0, i)] = kv.slice(i + 1); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
function wd(method, p, body) { return new Promise((res, rej) => { const d = body ? JSON.stringify(body) : null; const r = http.request({ host: '127.0.0.1', port: 4444, path: p, method, headers: { 'content-type': 'application/json', ...(d ? { 'content-length': Buffer.byteLength(d) } : {}) } }, (s) => { let b = ''; s.on('data', (c) => { b += c; }); s.on('end', () => { try { res(JSON.parse(b)); } catch (e) { res({ raw: b }); } }); }); r.on('error', rej); if (d) r.write(d); r.end(); }); }
//   느린 망 중계 — 서버 → 클라 쪽만 초당 KBPS × 1,024 바이트(10 ms 마다 그 몫) · 클라 → 서버는 그대로
const NET = { down: 0, conns: 0 };
function slowProxy(listen, target, kbps) {
  const per = kbps > 0 ? Math.max(1, Math.floor(kbps * 1024 / 100)) : 0;
  const srv = net.createServer((c) => {
    NET.conns++;
    const t = net.connect(target, '127.0.0.1'); c.pipe(t);
    const q = []; let qn = 0, tEnd = false;
    t.on('data', (b) => { NET.down += b.length; if (!per) { c.write(b); return; } q.push(b); qn += b.length; if (qn > (8 << 20)) t.pause(); });
    const iv = per ? setInterval(() => {
      let budget = per;
      while (budget > 0 && q.length) { const b = q[0]; if (b.length <= budget) { c.write(b); budget -= b.length; qn -= b.length; q.shift(); } else { c.write(b.subarray(0, budget)); q[0] = b.subarray(budget); qn -= budget; budget = 0; } }
      if (qn < (2 << 20)) t.resume();
      if (tEnd && !q.length) { clearInterval(iv); c.end(); }
    }, 10) : null;
    t.on('end', () => { tEnd = true; if (!per) c.end(); });
    const kill = () => { if (iv) clearInterval(iv); try { c.destroy(); } catch (e) {} try { t.destroy(); } catch (e) {} };
    c.on('error', kill); t.on('error', kill); c.on('close', kill);
  });
  srv.listen(listen, '127.0.0.1'); return srv;
}

(async () => {
  const out = { tag: TAG, root: ROOT, env: ENV, kbps: KBPS, at: new Date().toISOString(), runs: [] };
  let proxy = null;
  try {
    const D = fs.mkdtempSync('/tmp/t1529wk-'); fs.copyFileSync(SEED, path.join(D, 'w.db'));
    const c = sp('central.js', { PORT: '3010', DB_PATH: path.join(D, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
    if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok) throw new Error('central');
    for (const k of ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG']) if (!(k in ENV)) delete process.env[k];   // 팔이 준 손잡이만
    const z = sp('zone.js', Object.assign({ PORT: '3021', ZONE_ID: 'hanbando', DB_PATH: path.join(D, 'w.db'), CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0' }, ENV));
    proxy = slowProxy(3020, 3021, KBPS);   // central 이 알려 주는 존 주소(설정 포트 3020) = 중계
    if (!(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('zone');
    out.boot = (z._o.match(/\[T1448\][^\n]*/) || [''])[0];
    await sleep(20000);
    for (let run = 0; run < RUNS; run++) {
      const R = {};
      const s = await wd('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } });
      const id = s.value && s.value.sessionId; if (!id) throw new Error('WebDriver 세션 ' + JSON.stringify(s).slice(0, 200));
      R.ua = (s.value.capabilities || {}).browserVersion;
      const ex = async (script, args) => (await wd('POST', `/session/${id}/execute/sync`, { script, args: args || [] })).value;
      const exA = async (script, args) => (await wd('POST', `/session/${id}/execute/async`, { script, args: args || [] })).value;
      try {
        await wd('POST', `/session/${id}/timeouts`, { script: 300000, pageLoad: 120000 });
        await wd('POST', `/session/${id}/window/rect`, { width: 1580, height: 790, x: 0, y: 0 });
        await wd('POST', `/session/${id}/url`, { url: 'http://localhost:3010/?lag=30' });
        let ready = false;
        for (let k = 0; k < 480 && !ready; k++) { ready = !!(await ex("const b = document.getElementById('enter'); const s = document.getElementById('startZone'); return !!(b && b.onclick && !b.disabled && s && [...s.options].some((x) => x.value === 'hanbando' && !x.disabled) && typeof _t1163Hf !== 'undefined' && _t1163Hf.hanbando);")); if (!ready) await sleep(250); }
        R.lobbyHf = ready;
        await ex(`try { window.AudioContext = undefined; window.webkitAudioContext = undefined; } catch (e) {}
          window.__wkRx = []; const D = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage');
          Object.defineProperty(WebSocket.prototype, 'onmessage', { configurable: true, get() { return D.get.call(this); }, set(fn) {
            const url = this.url || '';
            D.set.call(this, typeof fn !== 'function' || url.indexOf(':3020') < 0 ? fn : function (ev) { try { const d = ev.data; if (typeof d === 'string' && window.__wkRx.length < 300000) { const m = /^\\{"type":"([a-z_0-9]+)"/.exec(d.slice(0, 48)); window.__wkRx.push([performance.now(), m ? m[1] : '?', d.length]); } } catch (e) {} return fn.call(this, ev); });
          } });
          document.getElementById('startZone').value = 'hanbando'; return true;`);
        const down0 = NET.down, tClick = Date.now();
        await ex("document.getElementById('enter').click(); return true;");
        let entered = false; for (let k = 0; k < 720 && !entered; k++) { entered = !!(await ex("return !!(window._shadowMask && window.__getPrimaryZoneId && window.__getPrimaryZoneId() === 'hanbando');")); if (!entered) await sleep(250); }
        R.entered = entered; R.enterMs = Date.now() - tClick; if (!entered) throw new Error('입장 못 함');
        await sleep(6000);
        R.load = await exA("const cb = arguments[arguments.length - 1]; window.__loadReport().then((x) => cb(x ? { welcome: x.welcome, total: x.total, at: x.at } : null), () => cb(null));");
        const rx0 = await ex('return window.__wkRx.slice();');
        const wel = rx0.find((m) => m[1] === 'welcome');
        R.welcome = { chars: wel ? wel[2] : null, roadsHeld: await ex("return conns.get('hanbando').roads.size;"), wireDownKB: +((NET.down - down0) / 1024).toFixed(1) };
        const at = (R.load && R.load.at) || {};
        R.sec = { welcome: at.welcomeRx != null && at.click != null ? +((at.welcomeRx - at.click) / 1000).toFixed(2) : null, frame1: at.frame1 != null && at.click != null ? +((at.frame1 - at.click) / 1000).toFixed(2) : null,
          input: at.input != null && at.click != null ? +((at.input - at.click) / 1000).toFixed(2) : null };
        R.errs = await ex('return (window.__errs || []).length || 0;');
        //   큰 지도 · 미니맵이 읽는 존 지형(로비 `/terrain.json` 이 넣은 통째) — 강 줄 수 · 점 수(지형을 welcome 에서 뺀 팔도 같아야 한다)
        R.terr = await ex("const t = window.Terrain && Terrain.ZONE_TERRAIN && Terrain.ZONE_TERRAIN.hanbando; if (!t) return null; let pts = 0; for (const r of (t.rivers || [])) pts += (r.path || []).length; return { rivers: (t.rivers || []).length, pts, lakes: (t.lakes || []).length };");
      } catch (e) { R.err = String(e && e.message || e).slice(0, 300); }
      await wd('DELETE', `/session/${id}`).catch(() => {});
      out.runs.push(R); await sleep(1500);
    }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 600); }
  try { if (proxy) proxy.close(); } catch (e) {}
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ tag: TAG, err: out.err, runs: out.runs.map((r) => ({ sec: r.sec, wel: r.welcome, hf: r.lobbyHf, err: r.err })) }).slice(0, 1500));
  process.exit(0);
})();
