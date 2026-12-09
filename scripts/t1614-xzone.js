#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1614 코너 ② 존 넘기 · 잰 자)
// === scripts/t1614-xzone.js — 눈 쌓인 낮에 한반도 → 닛폰 경계를 걸어 넘는다 · 넘기 앞뒤 적설이 이어지나 [T1614 2026-12-04] ===
//
// 하네스가 아니다(판정 문턱 0 — 수를 적는다). 존 둘(한반도 · 닛폰)을 손잡이 셋 켠 채 띄운다(마을 시뮬 0 — 존 시계는 같은 `worldEpoch` 하나 · 시계 시험 문 `__e2e_clock` 을 **안 쓴다**:
// 그건 존마다 따로 서므로 넘은 뒤 새 존이 다른 날을 말하는 건 자기가 만든 어긋남이다). 날 655 · 위상 0.35(낮 · 눈 녹는 때) 를 `worldEpoch` 로 두 존에 똑같이 준다.
// 위치는 서버 권위(`__getSrvAbs`)로 판정한다(예측 `__getMyAbs` 가 아니라). 제품 코드 0줄 수정.
// 쓰는 법: node scripts/t1614-xzone.js [outDir]
'use strict';
process.env.WEATHER_SEED = '1020';
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
if (require.main === module) require('./lib-port').hold(3010, 3016, 3020, 3021);
const FB = require('./fixture-boot');
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
const CH = require(path.join(ROOT, 'server', 'chunk'));
const { PNG } = require('pngjs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = path.join(ROOT, '계측', 'T1614_2026-12-04');
const PICS = path.join(OUT, '맞물림'); fs.mkdirSync(PICS, { recursive: true });
const DAY = 655, PHASE = 0.35;
const HB = ZONES.hanbando, CS = CH.CHUNK_SIZE;
const procs = [];
const boot = (file, env) => { const p = spawn('node', [file], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); procs.push(p); return p; };
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } };
process.on('exit', killAll);
const W2L = (zid, wx, wy) => { const z = ZONES[zid]; return [wx - z.worldOffsetX, wy - (z.worldOffsetY || 0)]; };
const ownerAt = (wx, wy) => ['hanbando', 'nippon'].find((z) => { const Z = ZONES[z], x = wx - Z.worldOffsetX, y = wy - (Z.worldOffsetY || 0); return x >= 0 && y >= 0 && x < Z.zoneWidth && y < Z.zoneHeight; });
const blockedW = (wx, wy) => { const z = ownerAt(wx, wy); if (!z) return true; const [x, y] = W2L(z, wx, wy); return !!(T.isWaterCellLocal(z, x, y) || T.isRockCellLocal(z, x, y)); };
const _ent = new Map();
function entsOf(zid, cx, cy) { const k = `${zid}_${cx}_${cy}`; if (_ent.has(k)) return _ent.get(k); const Z = ZONES[zid]; let a = []; if (cx >= 0 && cy >= 0 && cx * CS < Z.zoneWidth && cy * CS < Z.zoneHeight) { try { a = (CH.generateChunkResources(zid, Z.biome, cx, cy, CS, null, 0) || []).concat(CH.overflowInto(zid, Z.biome, cx, cy, CS, null, 0) || []); } catch (e) { a = []; } } _ent.set(k, a); return a; }
function entsInBox(zid, x0, y0, x1, y1) { const Z = ZONES[zid], ox = Z.worldOffsetX, oy = Z.worldOffsetY || 0, out = []; for (let cy = Math.floor((y0 - oy) / CS); cy <= Math.floor((y1 - oy) / CS); cy++) for (let cx = Math.floor((x0 - ox) / CS); cx <= Math.floor((x1 - ox) / CS); cx++) for (const e of entsOf(zid, cx, cy)) { const ax = ox + e.x, ay = oy + e.y; if (ax >= x0 && ax <= x1 && ay >= y0 && ay <= y1) out.push(e); } return out; }
const WALK = 360;
function corridor() {   // 동쪽 이음매 양쪽 WALK px 가 물 · 바위 · 개체 없이 열린 가로줄
  const seam = HB.worldOffsetX + HB.zoneWidth;
  for (let k = 0; k < 120; k++) {
    const ly = Math.floor(HB.zoneHeight / 2) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 512, wy = (HB.worldOffsetY || 0) + ly;
    let clean = true;
    for (let x = seam - WALK - 64; x <= seam + WALK + 64 && clean; x += 16) for (let dy = -48; dy <= 48; dy += 16) if (blockedW(x, wy + dy)) { clean = false; break; }
    if (!clean) continue;
    for (const z of ['hanbando', 'nippon']) if (entsInBox(z, seam - WALK - 96, wy - 80, seam + WALK + 96, wy + 80).length) clean = false;
    if (clean) return { seam, wy, from: seam - WALK, to: seam + WALK };
  }
  return null;
}

(async () => {
  const wrap = '/tmp/zone-wrap-t1614x.js';
  fs.writeFileSync(wrap, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d; cfg.WORLD.worldEpoch=Date.now()-Math.round(d*(${DAY}+${PHASE}));
require(path.join(ROOT,'server','zone.js'));`);
  const tmp = `/tmp/t1614x-${process.pid}`; fs.mkdirSync(tmp, { recursive: true });
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: `${tmp}/c.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando,nippon' });
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const common = { CENTRAL_URL: 'http://localhost:3010', ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', E2E_GIVE: '1', T487_SNOW: '1', T500_WINTER_FX: '1', T492_SEASON_AMB: 'on', CHAR_SPRITE: 'on' };
  const ups = {};
  for (const z of ['hanbando', 'nippon']) ups[z] = FB.waitUp(boot(wrap, Object.assign({ PORT: String(ZONES[z].port), ZONE_ID: z, DB_PATH: `${tmp}/w-${z}.db` }, common)), /zone server up on/, { name: z, capMs: 600000 });
  for (const z of ['hanbando', 'nippon']) { const r = await ups[z]; if (!r.ok) { console.log('존 못 뜸', z, r.why); process.exit(2); } }
  const C = corridor(); if (!C) { console.log('걸을 길 없음'); process.exit(2); }
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const pg = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = [];
  pg.on('pageerror', (e) => errs.push(String(e.message).slice(0, 140)));
  await pg.goto('http://localhost:3010/');
  await pg.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
  await (await pg.$('#enter')).click();
  for (let i = 0; i < 120 && !(await pg.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs() && window.__getPrimaryZoneId && window.__getPrimaryZoneId()))); i++) await sleep(500);
  const srv = () => pg.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null));
  const warpW = async (wx, wy) => { const zid = await pg.evaluate(() => window.__getPrimaryZoneId()); const [lx, ly] = W2L(zid, wx, wy); for (let i = 0; i < 20; i++) { await pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [lx, ly]); await sleep(800); const s = await srv(); if (s && Math.hypot(s.x - wx, s.y - wy) <= 120) return s; } return await srv(); };
  const s0 = await warpW(C.from, C.wy); await sleep(4000);
  // 표본 — 걷는 동안 100 ms 마다: 서버 권위 위치 · 주 존 · 게이지 적설 · 서리 · 기온
  const samples = []; let stop = false;
  const sampler = (async () => { while (!stop) { try { samples.push(await pg.evaluate(() => { const w = window.__wx(), s = window.__getSrvAbs && window.__getSrvAbs(); return { t: Math.round(performance.now()), z: window.__getPrimaryZoneId(), sx: s && Math.round(s.x), sy: s && Math.round(s.y), snow: w ? w.snow : 'nowx', frost: w ? w.frost : 'nowx', tempC: w ? w.tempC : null }; })); } catch (e) { } await sleep(100); } })();
  const wx0 = await pg.evaluate(() => window.__wx());
  await pg.keyboard.down('d'); const t0 = Date.now(); let pz = 'hanbando';
  while (Date.now() - t0 < 60000) { await sleep(200); pz = await pg.evaluate(() => window.__getPrimaryZoneId()); const last = samples[samples.length - 1]; if (pz === 'nippon' && samples.filter((q) => q.z === 'nippon').length > 40) break; }
  await pg.keyboard.up('d'); stop = true; await sampler; await sleep(500);
  const wxAfter = await pg.evaluate(() => window.__wx()); const calAfter = await pg.evaluate(() => (document.getElementById('calBadge') || {}).textContent);
  const health = {}; for (const z of ['hanbando', 'nippon']) { try { health[z] = await (await fetch(`http://localhost:${ZONES[z].port}/health`)).text(); } catch (e) { health[z] = String(e.message); } }
  const shot = path.join(PICS, 'c2-after-cross.jpg');
  const sharp = require('sharp'); await sharp(await pg.screenshot({ type: 'png' })).jpeg({ quality: 55 }).toFile(shot);
  const before = samples.filter((q) => q.z === 'hanbando'), after = samples.filter((q) => q.z === 'nippon');
  const num = (q) => (typeof q.snow === 'number' ? q.snow : null);
  const all = samples.map((q) => num(q)); let maxJump = 0; for (let i = 1; i < all.length; i++) if (all[i] != null && all[i - 1] != null) maxJump = Math.max(maxJump, Math.abs(all[i] - all[i - 1]));
  const idx = samples.findIndex((q) => q.z === 'nippon');
  const out = {
    scene: `날 ${DAY} 위상 ${PHASE}(낮) · 존 둘 모두 손잡이 셋 켬 · 마을 시뮬 0 · 같은 worldEpoch`,
    corridor: { seam: C.seam, wy: C.wy, from: C.from, to: C.to },
    start: s0 && [Math.round(s0.x), Math.round(s0.y)], wxStart: { snow: wx0 && wx0.snow, frost: wx0 && wx0.frost, tempC: wx0 && wx0.tempC },
    crossed: pz === 'nippon', samples: samples.length, before: before.length, after: after.length,
    srvXrange: [Math.min(...samples.map((q) => q.sx)), Math.max(...samples.map((q) => q.sx))],
    srvXafterMin: after.length ? Math.min(...after.map((q) => q.sx)) : null,
    snowBefore: [...new Set(before.map(num))], snowAfter: [...new Set(after.map(num))], frostAfter: [...new Set(after.map((q) => q.frost))],
    nonNumericSnowSamples: samples.filter((q) => typeof q.snow !== 'number').length,
    maxSnowJumpBetweenSamples: maxJump,
    around: samples.slice(Math.max(0, idx - 3), idx + 4),
    wxAfterFull: wxAfter, calAfter, health: Object.fromEntries(Object.entries(health).map(([k, v]) => [k, String(v).slice(0, 400)])),
    errs, pic: path.relative(ROOT, shot),
  };
  fs.writeFileSync(path.join(OUT, '맞물림-코너-c2.json'), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out).slice(0, 1500));
  await browser.close(); killAll(); process.exit(0);
})().catch((e) => { console.error(e); killAll(); process.exit(1); });
