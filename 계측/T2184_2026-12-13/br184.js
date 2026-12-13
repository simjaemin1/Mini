#!/usr/bin/env node
// (@regress 없음 · T2184 덧 · 제품 무변) 브라우저 손님 하나가 넷 켬 날 100 세계 농촌13 거래소 창에서 베리 · 약초 · 잔가지 · 자갈 · 물고기를 실제로 팔 수 있나.
//   ZONE_TEST_INV 로 짐을 주고 teleport_debug 로 마을 한가운데에 선 뒤(e2e-trade 와 같은 길) 거래소 창(사이드바 거래 아이콘)을 연다 → 창의 줄(이름 · 내것)을 읽고,
//   낼 줄을 누름 → 곡식 줄을 누름 → 낼 개수 → 견적 글 → 바꾸기 단추 → 알림 글과 가방 차. 쓰는 법: T2054_SEED_DB=<db> node 계측/T2184_2026-12-13/br184.js <출력 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const VNAME = process.env.T2184_VIL || '농촌13';
const INV = process.env.T2184_INV || 'berry:12,herb:6,twig:6,pebble:6,crucian:3,carp:1,mushroom:4';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = []; process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
const rec = { vil: VNAME, inv: INV, steps: [], rows: null, sells: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); await FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: '0', ZONE_TEST_INV: INV });
  const zr = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 }); if (!zr.ok) throw new Error('zone ' + zr.why);
  const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(ZDB, { readOnly: true });
  const V = db.prepare('SELECT id, name, cx, cy FROM villages WHERE name = ?').get(VNAME); db.close();
  const ax = V.cx * 32 + 16, ay = V.cy * 32 + 16; rec.anchor = [ax, ay, V.id];
  const { chromium } = require('playwright');
  const br = await chromium.launch({ headless: true });
  const page = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await page.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && !b.disabled); }, { timeout: 60000 }).catch(() => {});
  const b = await page.$('#enter'); if (b) await b.click();
  for (let i = 0; i < 90 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  await sleep(3000);
  rec.inv0 = await page.evaluate(() => window.__getInv()); save();
  let tp = false;
  for (let i = 0; i < 40 && !tp; i++) { await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [ax + 40, ay + 40]); await sleep(1500); const d = await page.evaluate(() => ({ vid: window.__evNearVid, dbg: window.__evDbg || null })); if (d.vid === V.id) tp = true; rec.near = d; }
  rec.steps.push(['워프', tp]); save();
  const notices = () => page.evaluate(() => (window.__notices || []).map(String));
  await page.evaluate(() => document.querySelector('#sidebar .sb-icon[data-side="trade"]').click()); await sleep(1500);
  let board = null; for (let i = 0; i < 20 && !board; i++) { board = await page.evaluate(() => window.__tradeBoard || null); if (!board) await sleep(500); }
  rec.rows = board ? board.rows.map((r) => ({ res: r.res, ko: r.ko, mine: r.mine, canGive: r.canGive, canTake: r.canTake, sell: r.sell })) : null;
  rec.panel0 = (await page.evaluate(() => window.__panelText())).slice(0, 3000);
  await page.screenshot({ path: path.join(OUT, 'trade-0.png') }); save();
  const cand = (rec.rows || []).filter((r) => r.mine > 0 && r.res !== 'food');
  rec.candMine = cand.map((r) => [r.res, r.ko, r.mine, r.canGive]);
  for (const r of cand) {
    const n0 = (await notices()).length, inv0 = await page.evaluate(() => window.__getInv());
    // 낼 줄 → 곡식 줄(선택을 비우려고 창을 다시 연다)
    await page.keyboard.press('Escape'); await sleep(300);
    await page.evaluate(() => document.querySelector('#sidebar .sb-icon[data-side="trade"]').click()); await sleep(1200);
    const sel0 = await page.evaluate(() => (window.__tradeSel ? window.__tradeSel() : null));
    await page.evaluate((res) => { const e = document.querySelector(`.tr-row[data-res="${res}"]`); if (e) e.click(); }, r.res); await sleep(900);
    await sleep(1200);
    for (let k = 0; k < 6; k++) { const s = await page.evaluate(() => (window.__tradeSel ? window.__tradeSel() : null)); if (s && s.take === 'food') break; await page.evaluate(() => { const e = document.querySelector('.tr-row[data-res="food"]'); if (e) e.click(); }); await sleep(1200); }
    const n = Math.floor(r.mine);
    await page.evaluate((k) => { const el = document.getElementById('trQty'); if (el) { el.value = String(k); el.dispatchEvent(new Event('change')); } }, n); await sleep(1500);
    const quoteTxt = (await page.evaluate(() => { const d = document.querySelector('.tr-deal'); return d ? d.textContent : ''; })).slice(0, 400);
    const btnOn = await page.evaluate(() => { const x = document.getElementById('trGo'); return !!x && !x.disabled; });
    if (btnOn) { await page.evaluate(() => document.getElementById('trGo').click()); await sleep(1800); }
    const inv1 = await page.evaluate(() => window.__getInv());
    const said = (await notices()).slice(n0).filter((t) => /거래소|바꿀|거래하지|갖고|곳간|내줄|멉니다/.test(t));
    const d = {}; for (const k of new Set([...Object.keys(inv0), ...Object.keys(inv1)])) { const x = (+inv1[k] || 0) - (+inv0[k] || 0); if (Math.abs(x) > 1e-9) d[k] = +x.toFixed(3); }
    const qo = await page.evaluate(() => window.__tradeQuote || null); rec.sells.push({ res: r.res, ko: r.ko, mine: r.mine, n, sel0, sel: await page.evaluate(() => (window.__tradeSel ? window.__tradeSel() : null)), quote: qo && { give: qo.give, take: qo.take, ratio: qo.ratio, why: qo.why, err: qo.err, giveUnits: qo.giveUnits }, quoteTxt, btnOn, said, invDiff: d }); save();
  }
  await page.screenshot({ path: path.join(OUT, 'trade-1.png') });
  // 창에 줄이 없는 가방 물건(이름 ↔ 거래 칸)
  const inv = await page.evaluate(() => window.__getInv());
  rec.invEnd = inv; rec.notInWindow = Object.keys(inv).filter((k) => inv[k] > 0 && !(rec.rows || []).some((r) => r.res === k));
  rec.errs = errs; save(); await br.close(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
