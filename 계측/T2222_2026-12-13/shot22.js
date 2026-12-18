#!/usr/bin/env node
// (@regress 없음 · T2222 · 제품 무변) 철 넷 × 군락 셋 그림 — `__e2e_clock` 으로 날을 세우고(철 바뀌는 날 훑기가 그 틱에 돈다) 같은 자리를 찍는다.
//   쓰는 법: T2222_WILD_SEASON=1 T2222_DAYS=45,120,200,300 T2210_OFF=64,-64 T2054_SEED_DB=<db> node 계측/T2222_2026-12-13/shot22.js <폴더> '<종>:<x>:<y>,…'
// 옛 머리말: 손님 화면에서 버섯밭 · 벌통 · 나물밭이 어떻게 보이나 + 다가가 우클릭했을 때 뜨는 글 · E 한 번 뒤 알림.
//   자리는 pos06.js 가 낸 절대 px. teleport_debug 로 그 곁(1.5 m)에 서서 → 그림 → 대상 위 우클릭(메뉴 글 · 그림) → Esc → E 한 번(알림).
//   쓰는 법: T450_WILD_GROVES=1 T2054_SEED_DB=<db> node 계측/T2206_2026-12-13/shot06.js <출력 폴더> '<종>:<x>:<y>,…'
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const SPOTS = process.argv[3].split(',').map((s) => { const [t, x, y] = s.split(':'); return { t, x: +x, y: +y }; });
const OFF = (process.env.T2210_OFF || '34,34').split(',').map(Number);   // [T2210] 선 자리 = 대상 + OFF px(64,-64 = 화면 오른쪽 옆 · 몸에 안 가림)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RUN = require(path.join(ROOT, 'scripts/lib-tmp')).dir('t2206_shot');
const CDB = path.join(RUN, 'c.db'), ZDB = path.join(RUN, 'z.db');
for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = []; process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(RUN, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
const rec = { season: process.env.T2222_WILD_SEASON || null, days: process.env.T2222_DAYS || '', on: process.env.T450_WILD_GROVES, spots: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'shot.json'), JSON.stringify(rec, null, 1));
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); await FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: '0', E2E_GIVE: '1' });
  const zr = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 }); if (!zr.ok) throw new Error('zone ' + zr.why);
  const { chromium } = require('playwright');
  const br = await chromium.launch({ headless: true });
  const page = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await page.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && !b.disabled); }, { timeout: 60000 }).catch(() => {});
  const b = await page.$('#enter'); if (b) await b.click();
  for (let i = 0; i < 90 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  await sleep(3000);
  const notices = () => page.evaluate(() => (window.__notices || []).map(String));
  // [T2210] 그림이 실제로 그려지나 — drawImage 를 감싸 그림 이름별 횟수 · 마지막 크기(화면 px)
  await page.evaluate(() => { const P = CanvasRenderingContext2D.prototype, d0 = P.drawImage; window.__t2210Draw = {};
    P.drawImage = function (im, ...a) { try { const m = /nature\/(\w+?)\.(?:png|webp)/.exec((im && im.src) || ''); if (m) { const e = window.__t2210Draw[m[1]] || (window.__t2210Draw[m[1]] = { n: 0 }); e.n++; if (a.length >= 4) { e.w = Math.round(a[2]); e.h = Math.round(a[3]); } } } catch (e) {} return d0.call(this, im, ...a); }; });
  const DAYS = (process.env.T2222_DAYS || '').split(',').filter(Boolean).map(Number);
  const SE = ['봄', '여름', '가을', '겨울'], SEN = ['spring', 'summer', 'autumn', 'winter'];
  const seasonOf = (d) => SE[d >= 0 && d < 92 ? 0 : d < 184 ? 1 : d < 275 ? 2 : 3];   // 달력 정본: 날 0 = 3월 1일(그림 이름표만)
  await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [SPOTS[0].x + OFF[0], SPOTS[0].y + OFF[1]]); await sleep(10000);   // 첫 자리 데우기(땅 · 그림 싣기)
  const label = (t) => page.evaluate((t) => { let el = document.getElementById('t2222lab'); if (!el) { el = document.createElement('div'); el.id = 't2222lab'; el.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:99999;background:#000c;color:#ffd75a;font:bold 18px sans-serif;padding:6px 14px;border-radius:6px'; document.body.appendChild(el); } el.textContent = t; }, t);
  for (const D of (DAYS.length ? DAYS : [null])) {
    const sTag = D == null ? '지금' : seasonOf(D) + D;
    if (D != null) { await page.evaluate((d) => window.__sendPrimary({ type: '__e2e_clock', day: d, night: false }), D); await sleep(3000); }
    for (const S of SPOTS) {
      const r = { day: D, t: S.t, at: [Math.round(S.x), Math.round(S.y)] };
      for (let i = 0; i < 6; i++) { await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [S.x + OFF[0], S.y + OFF[1]]); await sleep(2000);
        const me = await page.evaluate(() => window.__getMyAbs()); r.me = me && [Math.round(me.x), Math.round(me.y)]; if (me && Math.hypot(me.x - S.x, me.y - S.y) < 120) break; }
      await page.evaluate(() => { window.__t2210Draw = {}; }); await sleep(4000);
      r.seen = await page.evaluate(([t, X, Y]) => { let best = null; for (const c of conns.values()) { if (!c.meta || !c.resources) continue; const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
        for (const o of c.resources.values()) { if (o.type !== t) continue; const d = Math.hypot(o.x - X, o.y - Y);   /* 자리 · 개체 둘 다 존 안 px */ if (!best || d < best.d) best = { d: Math.round(d), id: o.id, x: ox + o.x, y: oy + o.y, wsOff: o.wsOff || 0 }; } } return best; }, [S.t, S.x, S.y]);
      r.nOff = await page.evaluate((t) => { let n = 0, off = 0; for (const c of conns.values()) for (const o of (c.resources ? c.resources.values() : [])) if (o.type === t) { n++; if (o.wsOff) off++; } return [n, off]; }, S.t);
      r.draw = await page.evaluate(() => JSON.parse(JSON.stringify(window.__t2210Draw || {})));
      const tag = S.t.replace('_patch', '').replace('beehive', 'hive');
      await label(`[T2222 그림] ${process.env.T2222_WILD_SEASON === '1' ? '철 켬' : '철 끔'} · ${D == null ? '지금 날' : '서버 철 시계 날 ' + D + ' = ' + sTag.replace(/\d+$/, '')} · ${{ beehive: '벌통', mushroom_patch: '버섯밭', greens_patch: '나물밭' }[S.t]} · 위 날짜 칸은 마을 달력(이 판에서 안 움직임)`);
      await page.screenshot({ path: path.join(OUT, `${sTag}-${tag}.png`) });
      if (S.t === 'beehive' && r.seen && r.seen.d < 200) {   // 벌통 — 그림 위쪽 우클릭 메뉴 + E 한 번 글
        await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [S.x + 24, S.y - 24]); await sleep(2500);   // 딸 거리 안(1 m 남짓)
        const pt = await page.evaluate(([wx, wy]) => { const s = window.__w2s(wx, wy); const cv = document.getElementById('canvas'); const q = cv.getBoundingClientRect(); return { x: q.left + s.px * (q.width / cv.width), y: q.top + s.py * (q.height / cv.height), sc: q.height / cv.height }; }, [r.seen.x, r.seen.y]);
        await page.mouse.move(pt.x, pt.y - 28 * pt.sc); await sleep(400); await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' }); await sleep(900);
        r.menu = await page.evaluate(() => { const m = document.getElementById('ctxMenu'); return m && m.isConnected && m.getBoundingClientRect().height > 0 ? [...m.children].map((el) => (el.textContent || '').trim()) : null; });
        const n0 = (await notices()).length;
        if (r.menu && r.menu.includes('꿀 따기')) { await page.evaluate(() => { const m = document.getElementById('ctxMenu'); const el = [...m.children].find((e) => (e.textContent || '').trim() === '꿀 따기'); el && el.click(); }); await sleep(4000); }
        r.said = (await notices()).slice(n0);
        await page.screenshot({ path: path.join(OUT, `${sTag}-hive-메뉴뒤.png`) });
        await page.keyboard.press('Escape');
      }
      rec.spots.push(r); save();
    }
  }
  rec.errs = errs; save(); await br.close(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
