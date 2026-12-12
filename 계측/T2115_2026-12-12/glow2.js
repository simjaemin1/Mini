#!/usr/bin/env node
// === 계측/T2115_2026-12-12/glow2.js — 밤 불빛 시안 다시 찍기(T2115): 세 자리 × 세 팔(끔 · 작게 · 크게) + 덧 문 칸 빛(끔 ↔ 켬) ===
//   T2110 glow-shots.js 의 기동 몸 그대로 · 시계 뛰기 0(시작 시각만 lib-epoch-pin) · 한 페이지(`?T2110_FIRE_GLOW=1`)가
//   `window.__t2110Set(g, door)` 로 팔만 바꿔 같은 자리 · 같은 줌 · 같은 순간에 찍는다(팔 사이 몇 초).
//   덧칠 0: 모든 페이지 `uiCfg.firstLot = false`(집터 3×3 미리보기 끔 — 시험 페이지 안 값 · 제품 무변) · Escape.
//   자리: ㉮ 내가 놓은 한데 모닥불(곁에 봇 하나)에서 남동 +14,+14 칸(≈ 20 m) · ㉯ 같은 불 +2,+2 칸(≈ 3 m) · ㉰ 사람 가장 많은 마을 가운데(밤 · 집에 든 뒤).
//   찍는 순간: 클라가 받은 불 값 · DB 불 행 · 하늘 시각 · 어둠 · `__t2110Glow`(그린 불 · 빛난 불 · 문 빛 · R) · ㉰ 둘레 건물 갈래 셈.
//   node 계측/T2115_2026-12-12/glow2.js --outdir DIR
'use strict';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const EP = require(path.join(ROOT, 'scripts', 'lib-epoch-pin'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv;
const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const OUTDIR = arg('--outdir', '/tmp/t2115');
const TOD = arg('--tod', '21.0');
const SETTLE = +arg('--settle', 6000);
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/t2115-central-${process.pid}.db`, ZDB = `/tmp/t2115-zone-${process.pid}.db`;
fs.mkdirSync(OUTDIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', () => {}); p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const HZ = C.ZONES.hanbando || Object.values(C.ZONES)[0];
const FV = +arg('--fv', 22), BV = +arg('--bv', 5);   // 불 놓는 마을(평지 농촌) · ㉰ 마을(불과 다른 마을 — 새 세계는 모든 마을이 사람 8 · 움집 2 로 같다)
const REFX = HZ.worldOffsetX + +arg('--refx', 1378 * 32 + 16);   // 시각 못 박기 기준 = 불 놓는 마을 둘레
const PIN = EP.epochPinEnv(EP.todShift(TOD, REFX), process.env.NODE_OPTIONS);
(async () => {
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', T1565_FIRE_FUEL: '1', T2071_FIRE_ON_FLOOR: '1' }, PIN));
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) { console.log('기동 실패'); process.exit(1); }
  const { rows } = await FX.waitVillages(ZDB);
  if (!rows.length) { console.log('마을 0'); process.exit(1); }
  const { DatabaseSync } = require('node:sqlite');
  const q = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const V = rows.find((r) => r.id === FV) || rows[0];
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const errs = [];
  const enter = async (name, qs, vp) => {
    const pg = await (await browser.newContext({ viewport: vp || { width: 1600, height: 1200 } })).newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + String(e.message).slice(0, 160)));
    await pg.goto(`http://localhost:${CPORT}/${qs || ''}`, { waitUntil: 'domcontentloaded' });
    await sleep(2500); await pg.fill('#name', name);
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
    const w = await FX.waitInWorld(pg); if (!w.ok) { await pg.screenshot({ path: path.join(OUTDIR, `fail-${name}.png`) }); throw new Error('입장 실패 ' + name); }
    await pg.evaluate(() => { if (typeof sfxWake === 'function') sfxWake(); if (window.__terrain19) window.__terrain19.windOff = true; if (typeof uiCfg !== 'undefined' && uiCfg) uiCfg.firstLot = false; });
    return pg;
  };
  const tpOf = (pg) => async (x, y, ms) => { await pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 3500); };
  const sayOf = (pg) => (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  // 봇 = 불을 놓고 곁에 서 있는 사람(작은 창 · 그림 안 찍음)
  const bot = await enter('t2115bot', '', { width: 800, height: 600 });
  const btp = tpOf(bot), bsay = sayOf(bot);
  await btp(V.cx * 32 + 16, V.cy * 32 + 16, 5000);
  await bsay({ type: '__e2e_give', items: { wood: 60 } }); await sleep(800);
  const out = { V, tries: [] };
  let fire = null;
  // 한데 = 첫 마을 가운데에서 동쪽 · 남쪽으로 떨어진 맨땅(건물 · 지붕 0 인 자리)
  const TER = require(path.join(ROOT, 'server', 'terrain'));
  const wet = (x, y) => { for (let a = -16; a <= 16; a += 2) for (let b = -16; b <= 16; b += 2) if (TER.isWaterCellLocal('hanbando', x + a * 32, y + b * 32)) return true; return false; };
  for (const [dx, dy] of [[0, 40], [40, 0], [0, -40], [-40, 0], [30, 30], [-30, 30], [30, -30], [-30, -30]]) {
    const x = (V.cx + dx) * 32 + 16, y = (V.cy + dy) * 32 + 16;
    const near = q('SELECT COUNT(*) n FROM buildings WHERE x BETWEEN ? AND ? AND y BETWEEN ? AND ?', x - 20 * 32, x + 20 * 32, y - 20 * 32, y + 20 * 32)[0].n;
    if (near) { out.tries.push([dx, dy, 'near', near]); continue; }
    if (wet(x, y)) { out.tries.push([dx, dy, 'wet']); continue; }
    await btp(x, y + 32, 2500);
    await bsay({ type: 'build', buildType: 'campfire', floor: 0, atX: x, atY: y }); await sleep(1500);
    const f = q("SELECT id, x, y, data FROM buildings WHERE type = 'campfire' ORDER BY id DESC LIMIT 1")[0];
    out.tries.push([dx, dy, f ? f.id : 0]);
    if (f && Math.abs(f.x - x) < 32 && Math.abs(f.y - y) < 32) { fire = f; break; }
  }
  if (!fire) { console.log('@@' + JSON.stringify(out)); console.log('한데 불 못 놓음'); process.exit(1); }
  out.fire = { id: fire.id, x: fire.x, y: fire.y };
  await btp(fire.x + 32, fire.y + 16, 2000);   // 봇은 불 동쪽 곁 한 칸
  for (let k = 0; k < 40; k++) { await bsay({ type: 'fire_feed', id: 'b' + fire.id, item: 'wood' }); await sleep(150); }
  await sleep(1500);
  out.fireAfterFeed = JSON.parse(q('SELECT data FROM buildings WHERE id = ?', fire.id)[0].data).fire || null;
  // 사람 가장 많은 마을(㉰)
  const pop = q('SELECT id, name, cx, cy, population FROM villages ORDER BY population DESC, id');
  out.popTop = pop.slice(0, 3); out.popMin = pop[pop.length - 1].population;
  const B = pop.find((r) => r.id === BV) || pop.find((r) => r.id !== V.id);
  out.bigV = B;
  // 찍는 페이지(꼬리표 켬 · 팔은 손잡이로)
  const pg = await enter('t2115cam', '?T2110_FIRE_GLOW=1');
  const tp = tpOf(pg);
  const look = (tag) => pg.evaluate(([fid]) => {
    let fb = null; for (const cc of conns.values()) { const b = cc.buildings.get('b' + fid) || cc.buildings.get(fid); if (b) { fb = b; break; } }
    return { sky: gameTimeString(), dark: darknessLevel(), glow: window.__t2110Glow || null, fireClient: fb && fb.data ? (fb.data.fire || 'unmanaged') : null };
  }, [fire.id]);
  const dbFire = () => { const r = q('SELECT data FROM buildings WHERE id = ?', fire.id)[0]; try { return JSON.parse(r.data).fire || null; } catch (e) { return null; } };
  const waitDark = async (cap) => { const t0 = Date.now(); for (;;) { const d = await pg.evaluate(() => darknessLevel()); if (d >= 1 || Date.now() - t0 > cap) return { d, waitS: Math.round((Date.now() - t0) / 1000) }; await sleep(4000); } };
  out.shots = [];
  const shoot = async (spot, arm, g, door) => {
    await pg.evaluate(([a, b]) => window.__t2110Set(a, b), [g, door]);
    await sleep(1200);
    const L = await look(); const f = `t2115-${spot}-${arm}.png`;
    await pg.screenshot({ path: path.join(OUTDIR, f) });
    out.shots.push({ f, spot, arm, ...L, glow: g ? L.glow : null, fireDb: dbFire(), at: Date.now() });
  };
  const spots = [['가_20m', fire.x + 14 * 32, fire.y + 14 * 32], ['나_3m', fire.x + 2 * 32, fire.y + 2 * 32], ['다_큰마을', B.cx * 32 + 16, B.cy * 32 + 16]];
  // 안개(본 칸) — 갓 들어온 사람은 둘레를 본 적이 없어 멀리 칸이 검고(미탐사) 그 안의 불은 아예 안 그린다(판 1 · 2 의 ㉮ = 그린 불 0).
  //   제 불 곁을 한 번 다녀온 사람의 눈으로 찍는다(불 곁 → 중간 → ㉮) · ㉰ 는 마을 둘레를 한 바퀴 돈 뒤 가운데.
  const explore = { '가_20m': [[fire.x + 32, fire.y + 32], [fire.x + 7 * 32, fire.y + 7 * 32]], '나_3m': [],
    '다_큰마을': [[0, 9], [9, 0], [0, -9], [-9, 0]].map(([a, b]) => [(B.cx + a) * 32 + 16, (B.cy + b) * 32 + 16]) };
  for (const [spot, x, y] of spots) {
    for (const [ex, ey] of explore[spot]) await tp(ex, ey, 3500);
    await tp(x, y, SETTLE);
    out['dark_' + spot] = await waitDark(12 * 60000);
    await pg.keyboard.press('Escape'); await sleep(600);
    if (spot !== '다_큰마을') {   // 불이 다 탔으면 다시 넣고 찍는다(카드 — 꺼졌으면 다시)
      const fd = dbFire(); if (fd && fd.lit === false) { for (let k = 0; k < 10; k++) { await bsay({ type: 'fire_feed', id: 'b' + fire.id, item: 'wood' }); await sleep(150); } await sleep(2000); out.refed = (out.refed || 0) + 1; }
    }
    for (const [arm, g] of [['끔', 0], ['작게', 1], ['크게', 2]]) await shoot(spot, arm, g, 0);
    if (spot === '다_큰마을') {
      await shoot(spot, '작게_문빛', 1, 1);
      await shoot(spot, '크게_문빛', 2, 1);
      // ㉰ 둘레 건물 갈래 — 클라가 받은 것(불 갈래 표 대조)
      out.villageKinds = await pg.evaluate(([cx, cy]) => {
        const k = {}; let hutCarriers = 0, smallHuts = 0, bld = 0, shelter = 0;
        for (const cc of conns.values()) for (const b of cc.buildings.values()) {
          if (Math.abs(b.x - cx) > 40 * 32 || Math.abs(b.y - cy) > 40 * 32) continue;
          k[b.type] = (k[b.type] || 0) + 1;
          const d = b.data || {};
          if (b.type === 'floor' && Array.isArray(d.hut) && Math.floor(b.x / 32) === d.hut[2] && Math.floor(b.y / 32) === d.hut[3]) { hutCarriers++; if (d.small) smallHuts++; if (d.shelter) shelter++; }
          if (b.type === 'floor' && Array.isArray(d.bld) && Math.floor(b.x / 32) === d.bld[2] && Math.floor(b.y / 32) === d.bld[3]) bld++;
        }
        return { types: k, hutCarriers, smallHuts, shelter, bigHouses: bld };
      }, [B.cx * 32 + 16, B.cy * 32 + 16]);
    }
  }
  out.errs = errs.slice(-6);
  console.log('@@' + JSON.stringify(out));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
