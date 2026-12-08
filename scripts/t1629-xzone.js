#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 코너 ③ 존 넘김 잰 자) 상주 서버(`ZONES=hanbando,nippon DAY=<가을 한가운데> node scripts/t1629-serve.js`) 위에서 한반도 → 닛폰 이음매를 걸어 넘는다.
// 시계: 두 존이 **같은 `worldEpoch`**(DAY 로 묶음 · `__e2e_clock` 을 안 쓴다 — 존마다 따로 서는 시험 문이라 넘은 뒤 어긋남을 스스로 만든다) · 마을 시뮬 0(달력 = 벽시계 파생).
// 위치는 서버 권위(`__getSrvAbs`)로 판정한다. 제품 코드 0줄 수정.   쓰는 법: node scripts/t1629-xzone.js <꼬리표 on|mixed>
'use strict';
process.env.WEATHER_SEED = process.env.WEATHER_SEED || '1020';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
const L = require('./t1629-lib'); const { sleep, D, kindOf } = L;
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
const CH = require(path.join(ROOT, 'server', 'chunk'));
const OUT = path.join(ROOT, '계측', 'T1629_2026-12-04'); const PICS = path.join(OUT, '맞물림');
const tag = process.argv[2] || 'on';
const HB = ZONES.hanbando, CS = CH.CHUNK_SIZE;
const W2L = (zid, wx, wy) => { const z = ZONES[zid]; return [wx - z.worldOffsetX, wy - (z.worldOffsetY || 0)]; };
const ownerAt = (wx, wy) => ['hanbando', 'nippon'].find((z) => { const Z = ZONES[z], x = wx - Z.worldOffsetX, y = wy - (Z.worldOffsetY || 0); return x >= 0 && y >= 0 && x < Z.zoneWidth && y < Z.zoneHeight; });
const blockedW = (wx, wy) => { const z = ownerAt(wx, wy); if (!z) return true; const [x, y] = W2L(z, wx, wy); return !!(T.isWaterCellLocal(z, x, y) || T.isRockCellLocal(z, x, y)); };
const _ent = new Map();
function entsOf(zid, cx, cy) { const k = `${zid}_${cx}_${cy}`; if (_ent.has(k)) return _ent.get(k); const Z = ZONES[zid]; let a = []; if (cx >= 0 && cy >= 0 && cx * CS < Z.zoneWidth && cy * CS < Z.zoneHeight) { try { a = (CH.generateChunkResources(zid, Z.biome, cx, cy, CS, null, 0) || []).concat(CH.overflowInto(zid, Z.biome, cx, cy, CS, null, 0) || []); } catch (e) { a = []; } } _ent.set(k, a); return a; }
function entsInBox(zid, x0, y0, x1, y1) { const Z = ZONES[zid], ox = Z.worldOffsetX, oy = Z.worldOffsetY || 0, out = []; for (let cy = Math.floor((y0 - oy) / CS); cy <= Math.floor((y1 - oy) / CS); cy++) for (let cx = Math.floor((x0 - ox) / CS); cx <= Math.floor((x1 - ox) / CS); cx++) for (const e of entsOf(zid, cx, cy)) { const ax = ox + e.x, ay = oy + e.y; if (ax >= x0 && ax <= x1 && ay >= y0 && ay <= y1) out.push(e); } return out; }
const WALK = 360;
function corridor() {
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
  const C = corridor(); if (!C) { console.log('걸을 길 없음'); process.exit(2); }
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const E = await L.enter(browser, { w: 1280, h: 720 }); const pg = E.page;
  const srv = () => pg.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null));
  const warpW = async (wx, wy) => { const zid = await pg.evaluate(() => window.__getPrimaryZoneId()); const [lx, ly] = W2L(zid, wx, wy); for (let i = 0; i < 20; i++) { await pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [lx, ly]); await sleep(800); const s = await srv(); if (s && Math.hypot(s.x - wx, s.y - wy) <= 120) return s; } return await srv(); };
  const s0 = await warpW(C.from, C.wy); await sleep(5000);
  const snap = () => pg.evaluate((nOff) => {
    const ui = (typeof uiCfg !== 'undefined' && uiCfg) ? uiCfg.leafSeason || null : null; const cal = myCalendar ? { day: myCalendar.day, season: myCalendar.season, dos: myCalendar.dayOfSeason, sd: myCalendar.seasonDays } : null;
    const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; const S = null;
    const rows = []; if (P) P.trees.forEach((t, i) => rows.push([t[0], Math.round(t[1]), Math.round(t[2]), P.dict[P.rows[i].charCodeAt(0) - 48], window.__treeSpriteFor(t[0], t[1], t[2], false) || '']));
    return { zone: window.__getPrimaryZoneId(), ui, cal, rows, conns: [...conns.keys()] };
  });
  const pre = await snap(); const calPre = await pg.evaluate(() => (document.getElementById('calBadge') || {}).textContent);
  const samples = []; let stop = false;
  const sampler = (async () => { while (!stop) { try { samples.push(await pg.evaluate(() => { const s = window.__getSrvAbs && window.__getSrvAbs(); return { t: Math.round(performance.now()), z: window.__getPrimaryZoneId(), sx: s && Math.round(s.x), cal: myCalendar ? myCalendar.day : null, ls: (uiCfg && uiCfg.leafSeason) ? uiCfg.leafSeason.days : null }; })); } catch (e) { } await sleep(100); } })();
  await pg.keyboard.down('d'); const t0 = Date.now(); let pz = 'hanbando';
  while (Date.now() - t0 < 60000) { await sleep(200); pz = await pg.evaluate(() => window.__getPrimaryZoneId()); if (pz === 'nippon' && samples.filter((q) => q.z === 'nippon').length > 40) break; }
  await pg.keyboard.up('d'); stop = true; await sampler; await sleep(1500);
  const sAfter = await srv();
  await L.waitPlates(pg); await sleep(1500);
  const post = await snap(); const calPost = await pg.evaluate(() => (document.getElementById('calBadge') || {}).textContent);
  const NOFF = ZONES.nippon.worldOffsetX;
  const zoneOf = (x) => (x >= NOFF ? 'nippon' : 'hanbando');
  const key = (r) => r[0] + '@' + r[1] + ',' + r[2];
  const preMap = new Map(pre.rows.map((r) => [key(r), r])), postMap = new Map(post.rows.map((r) => [key(r), r]));
  let common = 0, popped = 0; for (const [k, r] of preMap) { const q = postMap.get(k); if (q) { common++; if (q[3] !== r[3] || q[4] !== r[4]) popped++; } }
  const seasonNames = new Set(L.SEASON_ARR); const cnt = (rows, z) => { const R = rows.filter((r) => zoneOf(r[1]) === z); return { trees: R.length, broadleafAutumnDrawn: R.filter((r) => seasonNames.has(r[4])).length, picked: R.filter((r) => seasonNames.has(r[3])).length, conifer: R.filter((r) => kindOf(r[0]) === 'con').length, missPicksDrawn: R.filter((r) => r[3] !== r[4]).length }; };
  const out = {
    tag, scene: '날 ' + D.A_MID + '(가을 한가운데 · 월드 시계 DAY 로 묶음 · 두 존 같은 worldEpoch) · 한반도 → 닛폰 이음매 걷기',
    corridor: C, start: s0 && [Math.round(s0.x), Math.round(s0.y)], afterSrv: sAfter && [Math.round(sAfter.x), Math.round(sAfter.y)], seamX: C.seam,
    crossed: pz === 'nippon', serverXAfterCrossMin: Math.min(...samples.filter((q) => q.z === 'nippon').map((q) => q.sx)),
    walkedPastSeam: !!(sAfter && sAfter.x > C.seam),
    pre: { zone: pre.zone, ui: pre.ui, cal: pre.cal, calBadge: calPre, conns: pre.conns, hanbando: cnt(pre.rows, 'hanbando'), nippon: cnt(pre.rows, 'nippon') },
    post: { zone: post.zone, ui: post.ui, cal: post.cal, calBadge: calPost, conns: post.conns, hanbando: cnt(post.rows, 'hanbando'), nippon: cnt(post.rows, 'nippon') },
    sameTreesBothTimes: common, popped, calendarSame: JSON.stringify(pre.cal) === JSON.stringify(post.cal),
    calDaysSeen: [...new Set(samples.map((q) => q.cal))], leafDaysSeen: [...new Set(samples.map((q) => q.ls))], samples: samples.length, errs: pg._errs,
  };
  const jf = path.join(OUT, '맞물림-코너-c3.json'); let j = {}; try { j = JSON.parse(fs.readFileSync(jf, 'utf8')); } catch (e) { } j[tag] = out; fs.writeFileSync(jf, JSON.stringify(j, null, 1));
  const sharp = require('sharp'); await sharp(await pg.screenshot({ type: 'png' })).jpeg({ quality: 55 }).toFile(path.join(PICS, `c3-after-cross-${tag}.jpg`));
  console.log(JSON.stringify(out).slice(0, 1800));
  await browser.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
