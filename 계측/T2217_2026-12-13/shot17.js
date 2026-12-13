#!/usr/bin/env node
// (@regress 없음 · T2206 덧 · 제품 무변) 손님 화면에서 버섯밭 · 벌통 · 나물밭이 어떻게 보이나 + 다가가 우클릭했을 때 뜨는 글 · E 한 번 뒤 알림.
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
const rec = { on: process.env.T450_WILD_GROVES, spots: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'shot.json'), JSON.stringify(rec, null, 1));
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); await FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: '0' });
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
  for (const S of SPOTS) {
    const r = { t: S.t, at: [Math.round(S.x), Math.round(S.y)] };
    await page.keyboard.press('Escape').catch(() => {});
    for (let i = 0; i < 6; i++) { await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [S.x + OFF[0], S.y + OFF[1]]); await sleep(2000);
      const me = await page.evaluate(() => window.__getMyAbs()); r.me = me && [Math.round(me.x), Math.round(me.y)]; if (me && Math.hypot(me.x - S.x, me.y - S.y) < 120) break; }
    await sleep(4000);
    // 화면 안에 실린 그 종 개체 중 가장 가까운 것(conns = 클라 전역)
    r.seen = await page.evaluate(([t, X, Y]) => { let best = null; for (const c of conns.values()) { if (!c.meta || !c.resources) continue; const ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
      for (const o of c.resources.values()) { if (o.type !== t) continue; const d = Math.hypot(o.x - X, o.y - Y); /* 자리 · 개체 둘 다 존 안 px */ if (!best || d < best.d) best = { d: Math.round(d), id: o.id, x: ox + o.x, y: oy + o.y, hp: o.hp, maxHp: o.maxHp }; } } return best; }, [S.t, S.x, S.y]);
    const tag = S.t.replace('_patch', '');
    r.draw = await page.evaluate(() => JSON.parse(JSON.stringify(window.__t2210Draw || {}))); await page.evaluate(() => { window.__t2210Draw = {}; });
    await page.screenshot({ path: path.join(OUT, `${tag}-1-곁.png`) });
    if (r.seen) {
      const pt = await page.evaluate(([wx, wy]) => { const s = window.__w2s(wx, wy); const cv = document.getElementById('canvas'); const q = cv.getBoundingClientRect(); return { x: q.left + s.px * (q.width / cv.width), y: q.top + s.py * (q.height / cv.height) }; }, [r.seen.x, r.seen.y]);
      r.pt = pt;
      // [T2217] 그림 위쪽까지 — 바닥(0)부터 위로 몇 칸씩 우클릭해 메뉴 글을 적는다(칸마다 메뉴를 닫고 · 닫혔나 본다)
      const hh = (r.draw && r.draw[S.t === 'beehive' ? 'hive01' : S.t === 'greens_patch' ? 'greens01' : 'mushroom01'] || {}).h || 30;
      const scale = await page.evaluate(() => { const cv = document.getElementById('canvas'); const q = cv.getBoundingClientRect(); return q.height / cv.height; });
      const menuNow = () => page.evaluate(() => { const m = document.getElementById('ctxMenu'); return m && m.isConnected && m.getBoundingClientRect().height > 0 ? [...m.children].map((el) => (el.textContent || '').trim()) : null; });
      r.tops = [];
      for (const f of [0, 8, 16, 24, 32, 38]) {   /* 닻에서 화면 위로 캔버스 px — 벌통 그림 높이 약 40 */
        const y = pt.y - f * scale;
        await page.mouse.move(pt.x, y); await sleep(500);
        await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' }); await sleep(900);
        const m = await menuNow(); r.tops.push({ dyCanvas: f, dyCss: +(f * scale).toFixed(1), menu: m });
        if (f === 32) await page.screenshot({ path: path.join(OUT, `${tag}-2-메뉴.png`) });
        await page.keyboard.press('Escape'); await sleep(400);
        r.tops[r.tops.length - 1].openAfterEsc = !!(await menuNow());
      }
      r.menu = (r.tops.find((x) => x.menu) || {}).menu || null; r.closed = !(await menuNow());
      await page.keyboard.press('Escape'); await sleep(400);
      const n0 = (await notices()).length, inv0 = await page.evaluate(() => window.__getInv());
      await page.keyboard.press('e'); await sleep(2500); await page.keyboard.press('e'); await sleep(600);
      r.said = (await notices()).slice(n0); const inv1 = await page.evaluate(() => window.__getInv());
      r.invDiff = {}; for (const k of new Set([...Object.keys(inv0), ...Object.keys(inv1)])) { const x = (+inv1[k] || 0) - (+inv0[k] || 0); if (Math.abs(x) > 1e-9) r.invDiff[k] = +x.toFixed(3); }
      r.hud = (await page.evaluate(() => { const ids = ['onbNext', 'onbNextLand', 'onbNextText']; return ids.map((i) => { const e = document.getElementById(i); return e ? i + ': ' + (e.innerText || '').trim().slice(0, 300) : null; }).filter(Boolean); }));
      await page.screenshot({ path: path.join(OUT, `${tag}-3-딴뒤.png`) });
    }
    rec.spots.push(r); save();
  }
  rec.errs = errs; save(); await br.close(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
