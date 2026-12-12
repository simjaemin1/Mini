#!/usr/bin/env node
// === 계측/T2135_2026-12-12/fire.js — 판 4: 불 하나까지 화면이 알려 준 걸음 · 안 알려 준 걸음(실제 초) + 쓰러졌다 깨는 화면 넉 장 (T2135 · 제품 0) ===
//   같은 세계(first.js --prep 의 base320 · 날 320 · 농촌22 · 해 지기 두 시간 앞 입장)에 브라우저 손님 둘:
//     F(불 찾는 사람) — 화면이 가리킨 것 먼저: J(맨손 모닥불 키 — 왼 기둥 건축 판에 있음) → 건축 판(Shift B) 모닥불 줄 → 나무 곁 E(맨손) → 제작 판(K) 돌도끼 줄
//       → 재료를 E 로 줍기(덤불 곁 · 빈 땅) → 제작(제작 판 단추와 같은 메시지) · 쥐기 → 나무 베기(E) 통나무 3 → J. 밤에는 불 알림이 오면 땔감 넣기를 찾는다.
//       걸음마다: 실제 초 · 그 걸음 직후 화면 글(알림 · 판 글) 그대로 · 화면이 그 걸음을 말해 주었나(앞 걸음 글에 그 걸음이 있었나 — 보고에서 가름).
//     Z(쓰러지는 사람) — 마을 밖 빈 들 바람 센 자리 · `__e2e_body` 추위 1 · 체력 6(시험 문 · 빨리 쓰러뜨림) → 쓰러진 순간 · 갈래 창 · 누른 뒤 기다림(남은 초가 보이나 · 10초 간격 세 장) · 깬 순간 + 깬 뒤 화면 글.
//   node fire.js --outdir DIR
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = 3010, ZPORT = 3020, DAY = C.WORLD.dayLengthMs, D = 320;
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = '/tmp/t2135-base320.db', OUTDIR = arg('--outdir', '/tmp/t2135/fire'); fs.mkdirSync(OUTDIR, { recursive: true });
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(OUTDIR, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const ENTER = C.WORLD.dayPhaseRatio - 2 / 24;
(async () => {
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const refX = HZ.worldOffsetX + 30864;
  const now0 = Date.now(), want = ENTER - 0.09, cur = C.localPhase(refX, now0), shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const pre = `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')} -r ${path.join(__dirname, 'hook.cjs')}`;
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' ' + pre).trim() };
  const ZDB = '/tmp/t2135-zone-fire.db', CDB = '/tmp/t2135-central-fire.db', BODY = path.join(OUTDIR, 'body.jsonl');
  for (const f of [ZDB, CDB, BODY]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  const out = { shift, epoch, steps: [], z: [], shots: [], rows: [] };
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2116_OUT: BODY }, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const lp = () => C.localPhase(refX, Date.now() + shift);
  while (lp() < ENTER && lp() > 0.3) await sleep(1000);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const vid = (VIL.find((v) => v.name === '농촌22') || {}).id;
  const enter = async (name) => {
    const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', name);
    for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, vid).catch(() => false); if (ok) break; await sleep(500); }
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
    if (!(await FX.waitInWorld(pg)).ok) throw new Error('입장 실패 ' + name);
    await pg.evaluate(() => {
      window.__N = []; const o = showNotice; showNotice = function (t) { try { window.__N.push(String(t)); } catch (e) {} return o.apply(this, arguments); };
      window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
      window.__res = (type, n) => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; const me = myAbsPredicted; const a = [];
        for (const r of c.resources.values()) if (r.type === type) a.push({ id: r.id, x: r.x + off.x, y: r.y + off.y, d: Math.hypot(r.x + off.x - me.x, r.y + off.y - me.y) }); return a.sort((p, q) => p.d - q.d).slice(0, n || 5); };
      window.__inv = () => { const o = {}; try { for (const [k, v] of Object.entries(inventory || {})) if (v) o[k] = Math.floor(v); } catch (e) {} return o; };
    });
    return pg;
  };
  const F = await enter('t2135F'), Z = await enter('t2135Z');
  const sayP = (pg, m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const notes = (pg) => pg.evaluate(() => window.__N.splice(0));
  const snapP = async (pg, who, why) => { const sky = await pg.evaluate(() => gameTimeString()).catch(() => ''); const fn = `${who}-${why}-${String(sky).replace(':', '')}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); out.shots.push({ who, why, f: fn, sky }); };
  const walk = async (pg, x, y) => { const t0 = Date.now(); for (let k = 0; k < 200; k++) { const me = await pg.evaluate(() => window.__me()); const d = Math.hypot(x - me.x, y - me.y); if (d < 30) break; const go = Math.min(d, 64 * 2); await sayP(pg, { type: 'teleport_debug', x: me.x + (x - me.x) * go / d - me.off.x, y: me.y + (y - me.y) * go / d - me.off.y }); await sleep(2000); } return (Date.now() - t0) / 1000; };
  const holdE = async (pg, ms) => { await pg.keyboard.down('e'); await sleep(ms); await pg.keyboard.up('e'); };
  const panelText = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim() : null; }, sel);
  const T0 = Date.now();
  const step = async (name, fn) => { const t0 = Date.now(); let r = null; try { r = await fn(); } catch (e) { r = { err: String(e).slice(0, 160) }; } const n = await notes(F); const sky = await F.evaluate(() => gameTimeString()).catch(() => '');
    const rec = { name, sky, sec: Math.round((Date.now() - t0) / 1000), at: Math.round((Date.now() - T0) / 1000), r, notices: n.filter((x) => !/텔레포트/.test(x)), inv: await F.evaluate(() => window.__inv()) }; out.steps.push(rec); fs.writeFileSync(path.join(OUTDIR, 'fire.json'), JSON.stringify(out)); return rec; };
  // ── Z: 바람 센 빈 들로 · 쓰러뜨리기(덧) — F 와 나란히 ──
  const zJob = (async () => {
    const vv = VIL.find((v) => v.name === '농촌22'); await sayP(Z, { type: 'teleport_debug', x: (vv.cx + 160) * 32 + 16, y: (vv.cy + 40) * 32 + 16 }); await sleep(3000);
    await sayP(Z, { type: '__e2e_body', cold: 1, hp: 6, quiet: true }); await sleep(1000);
    let st = 0, t = Date.now();
    for (let i = 0; i < 400; i++) {
      const L = await Z.evaluate(() => { const dp = document.getElementById('downPanel'); return { down: dp && !dp.classList.contains('hidden') ? (dp.innerText || '').trim() : null, btns: [...document.querySelectorAll('#downOptions button')].map((b) => b.textContent.trim() + (b.disabled ? '(막힘)' : '')), hp: (document.getElementById('hpText') || {}).innerText, sky: gameTimeString() }; });
      const n = await notes(Z); if (n.length) out.z.push({ sky: L.sky, notices: n });
      if (st === 0 && L.down) { st = 1; t = Date.now(); await snapP(Z, 'Z', '1-쓰러진순간'); out.z.push({ sky: L.sky, down: L.down, btns: L.btns }); }
      else if (st === 1 && Date.now() - t > 5000) { await snapP(Z, 'Z', '2-갈래창'); out.z.push({ sky: L.sky, choice: L.down, btns: L.btns }); try { await Z.click('#downOptions button'); } catch (e) { out.z.push({ clickErr: String(e).slice(0, 100) }); } st = 2; t = Date.now(); }
      else if (st >= 2 && st <= 4 && L.down && Date.now() - t > 10000 * (st - 1)) { await snapP(Z, 'Z', `3-기다림${st - 1}`); out.z.push({ sky: L.sky, wait: L.down, btns: L.btns }); st++; }
      else if (st >= 2 && !L.down) { await snapP(Z, 'Z', '4-깬순간'); out.z.push({ sky: L.sky, woke: true, hp: L.hp }); await sleep(8000); const n2 = await notes(Z); const hud = await Z.evaluate(() => ({ hp: (document.getElementById('hpText') || {}).innerText, moods: (document.getElementById('moodles') || {}).innerText, hpTip: (document.getElementById('hpText') || {}).title })); out.z.push({ after: n2, hud }); await snapP(Z, 'Z', '5-깬뒤'); break; }
      await sleep(2000);
    }
  })();
  // ── F: 불 하나까지 ──
  await step('0 들어옴 · 화면 글', async () => ({ next: await panelText(F, '#onbNext') }));
  await sleep(4000);
  await step('1 J(맨손 모닥불 키)', async () => { await F.keyboard.press('j'); await sleep(1500); return null; });
  await step('2 건축 판(Shift B)의 모닥불 줄', async () => { await F.keyboard.down('Shift'); await F.keyboard.press('b'); await F.keyboard.up('Shift'); await sleep(1500);
    const t = await F.evaluate(() => { const p = [...document.querySelectorAll('.side-pane, #sidePane, [id$="Pane"]')].filter((e) => !e.classList.contains('hidden') && (e.innerText || '').includes('모닥불')); return p.length ? (p[0].innerText || '').split('\n').filter((l) => /모닥불|통나무|나무/.test(l)).slice(0, 8) : null; });
    await snapP(F, 'F', '건축판'); await F.keyboard.press('Escape'); return t; });
  const tree = (await F.evaluate(() => window.__res('tree', 3)))[0];
  await step('3 나무까지 걷기', async () => ({ sec: await walk(F, tree.x + 24, tree.y), d: Math.round(tree.d) }));
  await step('4 나무 곁 E(맨손)', async () => { await holdE(F, 3000); return null; });
  await step('5 제작 판(K)의 돌도끼 줄', async () => { await F.keyboard.press('k'); await sleep(1500);
    const t = await F.evaluate(() => { const p = [...document.querySelectorAll('[id$="Pane"], .side-pane, #craftPanel')].filter((e) => !e.classList.contains('hidden') && /도끼/.test(e.innerText || '')); return p.length ? (p[0].innerText || '').split('\n').filter((l) => /도끼|잔돌|잔가지|풀|섬유/.test(l)).slice(0, 10) : null; });
    await snapP(F, 'F', '제작판'); await F.keyboard.press('Escape'); return t; });
  // 재료 줍기 — 덤불 곁 · 그 둘레 빈 땅에서 E(잔가지 · 잔돌 · 풀)
  await step('6 재료 줍기(E · 덤불 곁과 빈 땅)', async () => { const need = { pebble: 2, twig: 1, fiber: 2 }; const t0 = Date.now(); let spots = 0;
    const bushes = await F.evaluate(() => window.__res('berry_bush', 6));
    const enough = async () => { const v = await F.evaluate(() => window.__inv()); return Object.entries(need).every(([k, n]) => (v[k] | 0) >= n); };
    for (const b of bushes) { if (await enough() || Date.now() - t0 > 240000) break; await walk(F, b.x + 20, b.y); spots++; for (let k = 0; k < 3 && !(await enough()); k++) await holdE(F, 2500);
      for (const [dx, dy] of [[64, 0], [0, 64], [-64, 0], [0, -64]]) { if (await enough()) break; const me = await F.evaluate(() => window.__me()); await sayP(F, { type: 'teleport_debug', x: me.x + dx - me.off.x, y: me.y + dy - me.off.y }); await sleep(1500); spots++; await holdE(F, 2500); } }
    return { spots, ok: await enough() }; });
  await step('7 돌도끼 만들기 · 쥐기(제작 판 단추와 같은 메시지)', async () => { await sayP(F, { type: 'craft', recipe: 'crude_axe' }); await sleep(1200);
    const ax = await F.evaluate(() => { const t = (toolItems || []).find((x) => x.type === 'crude_axe'); return t ? t.id : null; }); if (ax) { await sayP(F, { type: 'equip', toolItemId: ax }); await sleep(600); } return { axe: !!ax }; });
  await step('8 나무 베기(E) 통나무 3', async () => { const t0 = Date.now(); for (let k = 0; k < 8; k++) { const v = await F.evaluate(() => window.__inv()); if ((v.wood | 0) >= 3 || Date.now() - t0 > 300000) break; const tr = (await F.evaluate(() => window.__res('tree', 1)))[0]; if (!tr) break; await walk(F, tr.x + 24, tr.y); await holdE(F, 20000); } return null; });
  await step('9 J(모닥불 놓기)', async () => { await F.keyboard.press('j'); await sleep(2000); const f = await F.evaluate(() => { const c = conns.get(primaryZoneId); for (const b of c.buildings.values()) if (b.type === 'campfire') return { id: b.id, data: b.data }; return null; }); if (f) await snapP(F, 'F', '불놓음'); return f; });
  // 밤: 불 곁에서 화면 글만 본다(땔감 넣으라는 말이 오나)
  const tN = Date.now();
  while (Date.now() - tN < 14 * 60000) {
    const ph = lp(); const n = await notes(F); const b = (() => { try { const L = fs.readFileSync(BODY, 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { const o = JSON.parse(L[i]); if (o.name === 't2135F') return o; } } catch (e) {} return null; })();
    const sky = await F.evaluate(() => gameTimeString()).catch(() => '');
    out.rows.push({ sky, hp: b && b.hp, cold: b && b.cold, nearFire: b && b.nearFire, notices: n.filter((x) => !/텔레포트/.test(x)) });
    fs.writeFileSync(path.join(OUTDIR, 'fire.json'), JSON.stringify(out));
    if (ph > 0.02 && ph < 0.1) break;
    await sleep(30000);
  }
  await snapP(F, 'F', '아침');
  await zJob.catch(() => {});
  fs.writeFileSync(path.join(OUTDIR, 'fire.json'), JSON.stringify(out));
  console.log('@@done'); await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
