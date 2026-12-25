#!/usr/bin/env node
// (@regress 없음 — 계측 · T2391) 걷는 마을 사람을 **보이는 자리**에서 우클릭해, 누른 ms 마다 그 사람이 잡히나를 센다.
//   한 번의 누름을 두 규칙(종전 = 뗄 때의 명부 자리 · 지금 = 누를 때 그린 자리)으로 같이 읽는다 — 같은 손 · 같은 사람.
//   쓰는 법: node npc-probe.js [--n 12] [--ms 30,80,150,300] [--stall 0,400]     NPC_ENGINE=webkit = 웹킷(러너 · 소리는 뺀다)
//   줄: hit = 누른 그 사람이 잡힘 · old/now · any = 사람이 누구든 잡힘 · walk = 누를 때 걷고 있던 수 · roster/drawn = 뗄 때 누른 점에서 명부 자리 / 그린 자리까지 px(중앙값 · 최대)
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), ENG = process.env.NPC_ENGINE || 'chromium', A = process.argv.slice(2);
const opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
const N = +opt('--n', 12), MS = opt('--ms', '30,80,150,300').split(',').map(Number), STALL = opt('--stall', '0,400').split(',').map(Number), CAP = +opt('--cap', 1500) * 1000;
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), { DatabaseSync } = require('node:sqlite');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'npc-')), procs = [], T0 = Date.now();
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
const med = (a) => (a.length ? Math.round(a.slice().sort((x, y) => x - y)[a.length >> 1]) : null);
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_VILLAGES: '1', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright')[ENG].launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1100, height: 720 } });
  if (ENG === 'webkit') await require(path.join(ROOT, 'scripts', 'e2e-browser')).hush(pg);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.evaluate(() => document.getElementById('enter').click()); await FX.waitInWorld(pg);
  let vs = []; for (let i = 0; i < 180 && !vs.length; i++) { const d = new DatabaseSync(T + '/z.db'); try { vs = d.prepare('SELECT id, name, cx, cy FROM villages WHERE zone = ?').all('hanbando').slice(0, 8); } catch (e) {} d.close(); if (!vs.length) await sleep(1000); }
  await pg.evaluate(() => {
    window.__n = { stall: 0, rec: null, out: [] }; window.showContextMenu = () => {};   // 메뉴는 안 띄운다(다음 누름을 안 먹게)
    const cv = document.getElementById('canvas'), S = window.__n, orig = pickAt; let dn = null, up = 0;
    cv.addEventListener('mousedown', (e) => { if (e.button === 2) dn = { ts: e.timeStamp, now: performance.now() }; }, true);
    cv.addEventListener('mouseup', (e) => { if (e.button === 2) up = e.timeStamp; }, true);
    window.pickAt = (wx, wy, o) => {
      const r = orig(wx, wy, o);
      if (o && o.live && o.drawn && S.aim) {
        const keep = uiCfg.pickPress; uiCfg.pickPress = false; const old = orig(wx, wy, o); uiCfg.pickPress = keep;
        const dr = o.drawn.find((p) => p.pid === S.aim); let ro = null;
        for (const c of conns.values()) { const q = c.others && c.others.get(S.aim); if (q) ro = Math.hypot(c.meta.worldOffsetX + q.x - wx, (c.meta.worldOffsetY || 0) + q.y - wy); }
        const nm = (t) => (t ? (t.kind === 'player' ? (t.id === S.aim ? 'hit' : 'other') : t.kind) : null);
        S.rec = { now: nm(r), old: nm(old), walk: S.walk, drawn: dr ? Math.hypot(dr.wx - wx, dr.wy - wy) : null, roster: ro, hand: up - dn.ts, handled: performance.now() - dn.now };
      }
      return r;
    };
    const f = () => { const t = performance.now(); while (S.stall && performance.now() - t < S.stall); requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
  // 화면에 그려진 걷는 NPC(나에게서 가까운 이) — 보이는 그 자리의 화면 점
  const aim = () => pg.evaluate(() => {
    const cv = document.getElementById('canvas'), rc = cv.getBoundingClientRect(); let b = null;
    for (const p of _lastPeopleDrawn || []) {
      if (!p.npc || !(p.vx || p.vy)) continue; const s = window.__w2s(p.wx, p.wy);
      const x = rc.left + s.px * (rc.width / cv.width), y = rc.top + s.py * (rc.height / cv.height); if (document.elementFromPoint(x, y) !== cv) continue;
      const d = Math.hypot(p.wx - myAbsPredicted.x, p.wy - myAbsPredicted.y); if (!b || d < b.d) b = { pid: p.pid, x, y, d };
    }
    if (b) { window.__n.aim = b.pid; window.__n.walk = 1; window.__n.rec = null; } return b;
  });
  let vi = 0, idle = 0; const go = async () => { const v = vs[vi++ % vs.length]; await pg.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [v.cx * 32 + 16 + 160, v.cy * 32 + 16 + 160]); await sleep(3000); };
  await go();
  for (const st of STALL) {
    await pg.evaluate((s) => { window.__n.stall = s; }, st);
    const fps = await pg.evaluate(() => new Promise((r) => { let k = 12; const t = performance.now(), f = () => (k-- > 0 ? requestAnimationFrame(f) : r(+(12000 / (performance.now() - t)).toFixed(1))); f(); }));
    for (const ms of MS) {
      const h = [];
      while (h.length < N && Date.now() - T0 < CAP) {
        const p = await aim(); if (!p) { if (++idle % 8 === 0) await go(); else await sleep(400); continue; }
        await pg.mouse.move(p.x, p.y); const q = await aim(); if (!q) continue;   // 커서를 얹고 한 번 더 겨눈다(사람이 하듯)
        const m = pg.mouse.move(q.x, q.y), d = pg.mouse.down({ button: 'right' }); if (ms) await sleep(ms); await Promise.all([m, d, pg.mouse.up({ button: 'right' })]);
        await sleep(150 + 2 * st); const r = await pg.evaluate(() => { const x = window.__n.rec; window.__n.aim = null; return x; }); if (r) h.push(r);
      }
      const k = (f) => h.filter(f).length, R = (f) => h.map(f).filter((x) => x != null);
      console.log(JSON.stringify({ eng: ENG, fps, stall: st, ms, n: h.length, old: k((x) => x.old === 'hit'), now: k((x) => x.now === 'hit'), oldAny: k((x) => /hit|other/.test(x.old)), nowAny: k((x) => /hit|other/.test(x.now)),
        oldMiss: h.filter((x) => x.old !== 'hit').map((x) => x.old).join(','), roster: [med(R((x) => x.roster)), Math.round(Math.max(0, ...R((x) => x.roster)))], drawn: [med(R((x) => x.drawn)), Math.round(Math.max(0, ...R((x) => x.drawn)))], hand: med(R((x) => x.hand)), handled: med(R((x) => x.handled)) }));
    }
  }
  console.log(`소요 ${Math.round((Date.now() - T0) / 1000)}초`); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
