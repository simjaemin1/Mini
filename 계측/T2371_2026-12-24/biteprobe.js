#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2371 = `계측/T2354_2026-12-23/biteprobe.js` 사본 · 뒤 = 판정 136 식(손잡이 켬) · 다른 것은 결과 폴더뿐)
//   ⓐ 앞 ↔ 뒤를 **한 판 안에서 던짐마다 번갈아** 잰다(같은 화면 · 같은 짐): 앞 = 이 던짐만 `seen` 표지와 `fish_seen` 을 빼고 보냄(= 알림을 모르는 화면 = 종전 · 하네스 ④)
//   ⓑ 무는 종을 하나로 정함(`only-fish.js`) — 무게 흩어짐은 제품 그대로 ⓒ `--base none` = 빈 DB 새 세계 ⓓ `--vp 가로x세로`(작은 창 = 빠른 화면)
// 쓰는 법: node biteprobe.js --base <세계 db | none> --cfg "화면배:왕복ms:종:갈래마다 던짐,…" [--vp 1100x800] --out <폴더>
//   손 = 찌가 그려진 뒤 250 ~ 400 ms(고르게)에 Shift+F(페이지 안 타이머)
'use strict';
const path = require('path'), fs = require('fs'), net = require('net'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base'), D = +arg('--day', '319'), OUT = arg('--out', '/home/user/t2371/out'), VP = arg('--vp', '1100x800').split('x').map(Number);
const PT = arg('--pt', '40434,75492').split(',').map(Number), CFGS = arg('--cfg', '1:0').split(',').map((s) => { const p = s.split(':'); return [+p[0], +p[1], p[2] || 'crucian', +(p[3] || 20)]; }), ONLY = path.join(OUT, 'only.txt');
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
fs.mkdirSync(OUT, { recursive: true });
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(path.join(OUT, path.basename(f) + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
let rtt = 0;
function bridge(from, to) {   // 차례를 지키는 늦춤(뒤 조각이 앞 조각을 앞지르지 않는다)
  net.createServer((a) => { const b = net.connect(to, '127.0.0.1'); a.setNoDelay(true); b.setNoDelay(true);
    const pipe = (s, d) => { let last = 0; s.on('data', (x) => { const at = Math.max(last, Date.now() + rtt / 2); last = at; const w = at - Date.now(); if (w <= 0) d.write(x); else setTimeout(() => { if (!d.destroyed) d.write(x); }, w); }); s.on('close', () => d.destroy()); s.on('error', () => d.destroy()); };
    pipe(a, b); pipe(b, a); }).listen(from, '127.0.0.1');
}
function inPage(shift) {   // 재는 갈고리 — 제품 글자 무변
  const F = window.__F = { cur: null, log: [], shift };
  const h0 = handleMessage;
  handleMessage = function (z, m, c) {
    if (m && m.type === 'fish_state') {
      const t = Date.now();
      if (m.state === 'wait') { F.waits = (F.waits || 0) + 1; if (F.cur && F.cur.got) F.cur.recast = t; else F.cur = { cast: F.castAt, wait: t }; }   // 이미 문 줄이 있는데 '던짐'이 오면 = 늦게 닿은 누름이 새 던지기가 된 것
      else if (m.state === 'bite' && F.cur) Object.assign(F.cur, { bite: m.biteAt - shift, sent: m.srvNow - shift, got: t, win: m.windowMs });
      else if (m.state === 'idle' && F.cur) F.cur.idle = t;
    } else if (m && m.type === 'fish_catch' && F.cur) { F.cur.res = '낚음'; F.cur.item = m.item; F.cur.kg = m.kg; }
    else if (m && m.type === 'notice' && F.cur && !F.cur.res) { const x = String(m.text || ''); if (/빈 바늘/.test(x)) F.cur.res = '빈바늘'; else if (/놓쳤습니다/.test(x)) F.cur.res = '놓침'; else if (/너무 일찍/.test(x)) F.cur.res = '일찍'; }
    return h0.apply(this, arguments);
  };
  const mc = new MessageChannel(); mc.port1.onmessage = () => { const q = F.cur; if (q && q.drawn && !q.shown) { q.shown = Date.now(); if (F.onShown) F.onShown(q); } };
  const a0 = CanvasRenderingContext2D.prototype.arc;
  CanvasRenderingContext2D.prototype.arc = function (x, y, r) { const q = F.cur; if (r === 4.5 && q && q.got && !q.drawn) { q.drawn = Date.now(); mc.port2.postMessage(0); } return a0.apply(this, arguments); };   // 4.5 = 잠긴 찌 머리(34-m-renderloop)
  const s0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (typeof d === 'string' && d.indexOf('"fish_seen"') >= 0) { const q = F.cur; if (q) q.told = (q.told || 0) + 1; if (F.arm === '앞') return; } if (F.arm === '앞' && typeof d === 'string' && d.indexOf('"fish_cast"') >= 0) arguments[0] = d = JSON.stringify({ type: 'fish_cast' }); if (typeof d === 'string' && d.indexOf('"fish_cast"') >= 0) { const q = F.cur; if (q && q.got && !q.press && !q.done) q.press = Date.now(); else F.castAt = Date.now(); } return s0.apply(this, arguments); };
  F.key = () => { const o = { key: 'F', code: 'KeyF', shiftKey: true, bubbles: true, cancelable: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); window.dispatchEvent(new KeyboardEvent('keyup', o)); };
  F.rtt = 0; F.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  F.close = () => { if (F.cur) { F.cur.done = 1; F.log.push(F.cur); F.cur = null; } };
  F.rod = async () => { for (let k = 0; k < 20 && !window.__getEquipped(); k++) { if (k % 5 === 0) { window.__sendPrimary({ type: '__e2e_give', tools: ['crude_rod'] }); window.__sendPrimary({ type: 'equip', tool: 'crude_rod' }); } await F.sleep(300); } };   // 막대 낚싯대는 던짐 25번에 부러진다
  F.dura = () => { const id = window.__getEquipped(), t = id && toolItems.find((x) => x.id === id); return t ? t.d : 0; };
  F.human = async (n) => {
    for (let i = 0; i < n; i++) {
      await F.rod(); const d0 = F.dura(); F.cur = null; F.arm = i % 2 ? '뒤' : '앞'; F.key(); const t0 = Date.now();
      F.onShown = (q) => { q.react = 250 + Math.random() * 150; setTimeout(() => { if (F.cur !== q) return; if (q.idle) q.late = Date.now(); F.key(); }, q.react); };   // 이미 끝난 뒤의 누름은 때만 적는다(보내면 새 던지기가 된다)
      while (Date.now() - t0 < 30000) { await F.sleep(50); const q = F.cur; if (q && (q.idle || q.recast) && (!q.got || q.press || (!q.drawn && Date.now() - q.idle > 1500)) && (q.res || Date.now() - (q.idle || q.recast) > 1500)) { if (!q.recast) await F.sleep(q.res === '놓침' ? 1200 + F.rtt : 0); break; } }
      { await F.sleep(300); if (F.cur) { F.cur.arm = F.arm; F.cur.d0 = d0; F.cur.d1 = F.dura(); } const rc = !F.cur || F.cur.recast || !F.cur.idle; F.close(); await F.sleep(300); if (rc) { window.__sendPrimary({ type: 'fish_reel' }); await F.sleep(900); } }   // 새로 던져진 줄은 거두고 다음으로(수를 섞지 않게)
    }
  };
  F.fr = []; let p = performance.now(); const f = () => { const n = performance.now(); F.fr.push(n - p); p = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
}
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift;
  const epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(OUT, 'z.db'), Cd = path.join(OUT, 'c.db'); for (const f of [Z, Cd]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  if (BASE !== 'none') fs.copyFileSync(BASE, Z); fs.writeFileSync(ONLY, 'crucian');
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: Cd, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', FISH_WAIT_BASE_MS: '1200', FISH_WAIT_MAX_MS: '2500', FISH_ONLY_FILE: ONLY, T2354_BITE_SEEN: '1' }, PIN, { NODE_OPTIONS: PIN.NODE_OPTIONS + ' -r ' + path.join(__dirname, 'only-fish.js') }));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  bridge(3120, 3020);
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: VP[0], height: VP[1] } })).newPage(); pg.setDefaultTimeout(600000);
  await pg.addInitScript(() => { const W = window.WebSocket; window.WebSocket = new Proxy(W, { construct: (t, a) => new t(String(a[0]).replace(':3020', ':3120'), ...a.slice(1)) }); });
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2336'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  await say({ type: 'teleport_debug', x: PT[0], y: PT[1] }); await sleep(8000);
  await pg.evaluate(inPage, shift);
  const cdp = await pg.context().newCDPSession(pg);
  const out = fs.createWriteStream(path.join(OUT, 'casts.jsonl'), { flags: 'a' });
  for (const [cpu, ms, sp, n] of CFGS) {
    fs.writeFileSync(ONLY, sp);
    rtt = 0; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await say({ type: '__e2e_body', hunger: 90, thirst: 90, cold: 0, hp: 100, quiet: true });
    rtt = ms; await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu }); await sleep(2500);
    await pg.evaluate(() => { __F.log.length = 0; __F.fr.length = 0; __F.waits = 0; }); await pg.evaluate((v) => { __F.rtt = v; }, ms);
    await pg.evaluate((k) => __F.human(k), n * 2);
    const r = await pg.evaluate(() => ({ log: __F.log, fr: __F.fr, waits: __F.waits }));
    const fr = r.fr.sort((a, b) => a - b), q = (p) => Math.round(fr[Math.floor((fr.length - 1) * p)] || 0);
    for (const x of r.log) out.write(JSON.stringify(Object.assign({ cpu, net: ms, sp, vp: VP.join('x') }, x)) + '\n');
    const n2 = {}; for (const x of r.log) { const k = x.arm + ' ' + (x.res || '모름'); n2[k] = (n2[k] || 0) + 1; }
    const line = { cpu, net: ms, sp, vp: VP.join('x'), load: +require('os').loadavg()[0].toFixed(1), casts: r.log.length, waits: r.waits, res: n2, fr50: q(.5), fr90: q(.9), frMax: q(1) };
    fs.appendFileSync(path.join(OUT, 'cfg.jsonl'), JSON.stringify(line) + '\n'); console.log(JSON.stringify(line));
  }
  await pg.screenshot({ path: path.join(OUT, 'end.png') }).catch(() => {});
  await br.close(); out.end(() => process.exit(0));
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
