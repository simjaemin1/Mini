#!/usr/bin/env node
// === 계측/T2118_2026-12-12/night2.js — T2116 night.js 를 고친 뒤 화면으로 다시(T2118): 같은 시드 · 같은 자리 · 같은 밤 + 배고픔 · 목마름 손님
//   (아래는 T2116 머리말) 불 꺼진 집 한 밤 화면 기록(T2116): 실제 시계 · 진짜 브라우저 손님 · 가장 추운 밤(기온 날 338) ===
//   존 env: VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0(카드 · S16 T2074) + 프리로드 hook.cjs(기온 날 밀기 · 플레이어 몸 ctx 줄) + lib-epoch-pin(현지 17:30 시작).
//   손님: A = 마을 밖 제 움집 · 바람 닿는 자리 · 침상 칸 / B = 마을 밖 제 움집 · 바람 0 자리 · 침상 칸 / C = A 집 안 화덕에서 가장 먼 구석(진단 — 화덕 100 px 밖) / D = 마을 안 제 움집(덧).
//   10 게임분(실제 10초)마다 손님마다: HUD 체력 · 날씨 칸 글 · 날씨 칸 풀이(title) · 무드 칸 · 그 사이 뜬 알림 · 쓰러짐 창 · 하늘 시각 · 어둠.
//   node 계측/T2116_2026-12-12/night.js --outdir DIR
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const EP = require(path.join(__dirname, 'lib-epoch-pin'));   // T2106 판(이 가지엔 todShift 앞 판뿐 — 사본 · 계측 전용)
const C = require(path.join(ROOT, 'server', 'zone-config'));
const Wind = require(path.join(ROOT, 'server', 'wind')), Terr = require(path.join(ROOT, 'server', 'terrain'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const OUTDIR = arg('--outdir', '/tmp/t2116'); fs.mkdirSync(OUTDIR, { recursive: true });
const TOD = arg('--tod', '17.5'), END_H = +arg('--end', 7.5), DSHIFT = arg('--dshift', '338');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/t2116-central-${process.pid}.db`, ZDB = `/tmp/t2116-zone-${process.pid}.db`, BODY = path.join(OUTDIR, 'body.jsonl');
try { fs.unlinkSync(BODY); } catch (e) {}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(OUTDIR, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const HZ = C.ZONES.hanbando || Object.values(C.ZONES)[0];
Wind.bindTerrain({
  isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; return Terr.isRockCellLocal('hanbando', Math.floor(x / 32) * 32 + 16, Math.floor(y / 32) * 32 + 16); },
  forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } },
});
// 마을 자리(fixture 시드 고정 — 앞 판 T2115 DB 의 51 마을과 같음) 는 부팅 뒤 DB 에서 다시 읽어 대조한다.
const VIL0 = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
const dry = (cx, cy) => { for (let a = -8; a <= 3; a++) for (let b = -6; b <= 4; b++) { const x = (cx + a) * 32 + 16, y = (cy + b) * 32 + 16; if (Terr.isWaterCellLocal('hanbando', x, y) || Terr.isRockCellLocal('hanbando', x, y)) return false; } return true; };
const far = (cx, cy) => VIL0.every((v) => Math.hypot(v.cx - cx, v.cy - cy) > 90);
const expAt = (cx, cy) => Math.min(Wind.exposureAt(cx * 32 + 16, cy * 32 + 16, 0, 0) || 0, Wind.exposureAt(cx * 32 + 16, cy * 32 + 16, 1, 0) || 0);
let best = null; const calm = [];
for (let cx = 300; cx < 2100; cx += 7) for (let cy = 300; cy < 3900; cy += 7) {
  if (!far(cx, cy) || !dry(cx, cy)) continue;
  const e = expAt(cx, cy);
  if (!best || e > best.e) best = { cx, cy, e };
  if (e === 0) calm.push({ cx, cy });
}
calm.sort((a, b) => Math.hypot(a.cx - best.cx, a.cy - best.cy) - Math.hypot(b.cx - best.cx, b.cy - best.cy));
const calmSpot = calm.find((c) => Math.hypot(c.cx - best.cx, c.cy - best.cy) > 30) || calm[0];
const REFX = HZ.worldOffsetX + best.cx * 32 + 16;
const PIN = EP.epochPinEnv(EP.todShift(TOD, REFX), (process.env.NODE_OPTIONS || '') + ' --require ' + path.join(__dirname, 'hook.cjs'));
const out = { windy: best, calm: calmSpot, tod: TOD, dshift: +DSHIFT, guests: {}, rows: [], shots: [], notices: {} };
console.log('자리', JSON.stringify({ windy: best, calm: calmSpot }));
(async () => {
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2116_DSHIFT: DSHIFT, T2116_OUT: BODY }, PIN));
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) { console.log('기동 실패'); process.exit(1); }
  const { rows } = await FX.waitVillages(ZDB);
  out.vilSame = rows.length === VIL0.length && rows.every((r) => VIL0.some((v) => v.id === r.id && v.cx === r.cx && v.cy === r.cy));
  const { DatabaseSync } = require('node:sqlite');
  const q = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const errs = [];
  const enter = async (name) => {
    const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
    pg.on('pageerror', (e) => errs.push(name + ': ' + String(e.message).slice(0, 160)));
    await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500); await pg.fill('#name', name);
    try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
    const w = await FX.waitInWorld(pg); if (!w.ok) { await pg.screenshot({ path: path.join(OUTDIR, `fail-${name}.png`) }); throw new Error('입장 실패 ' + name); }
    await pg.evaluate(() => {
      if (typeof sfxWake === 'function') sfxWake(); if (typeof uiCfg !== 'undefined' && uiCfg) uiCfg.firstLot = false;
      window.__t2116N = [];
      try { const o = showNotice; showNotice = function (t, ms, k) { try { window.__t2116N.push([typeof gameTimeString === 'function' ? gameTimeString() : '', String(t), k || '']); } catch (e) {} return o.apply(this, arguments); }; } catch (e) { window.__t2116N.push(['', 'showNotice 감쌈 실패', '']); }
    });
    return pg;
  };
  const tp = (pg, x, y) => pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
  const say = (pg, m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  const build = async (pg, name, cx, cy) => {
    await tp(pg, cx * 32 + 16, cy * 32 + 16); await sleep(3500);
    await say(pg, { type: '__e2e_give', items: { wood: 40, plank: 120, pillar: 6, rafter: 8, fiber: 6, thatch: 8 }, tools: ['pickaxe', 'hammer'] }); await sleep(800);
    for (const [dx, dy] of [[0, 0], [3, 0], [0, 3], [-3, 0], [0, -3], [6, 6]]) {
      const x = (cx + dx) * 32 + 16, y = (cy + dy) * 32 + 16;
      await tp(pg, x, y); await sleep(1500);
      const before = q("SELECT MAX(id) m FROM buildings")[0].m || 0;
      await say(pg, { type: 'hut_start', atX: x, atY: y }); await sleep(1200);
      const s = q("SELECT id, data FROM buildings WHERE type = 'hut_site' AND id > ? ORDER BY id DESC LIMIT 1", before)[0];
      if (!s) continue;
      for (let k = 0; k < 5; k++) { const r = q("SELECT id, type FROM buildings WHERE id = ?", s.id)[0]; if (!r || r.type !== 'hut_site') break; await say(pg, { type: 'hut_advance', buildingId: 'b' + s.id }); await sleep(1200); }
      const h = q("SELECT id, x, y, data FROM buildings WHERE type = 'hut' AND id > ? ORDER BY id DESC LIMIT 1", before)[0];
      if (h) { const d = JSON.parse(s.data); return { hutId: h.id, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 }; }
    }
    return null;
  };
  const cellPx = (x, y) => [x * 32 + 16, y * 32 + 16];
  const G = {};
  // A · B · C · D
  const pA = await enter('t2118A'), pC = await enter('t2118C'), pH = await enter('t2118H'), pW = await enter('t2118W');
  const hA = await build(pA, 'A', best.cx, best.cy), hB = { skip: 1 };
  // D: 바람 자리에서 가장 가까운 마을 둘레(가운데에서 남동 12 ~ 16칸)
  const VD = rows.slice().sort((a, b) => Math.hypot(a.cx - best.cx, a.cy - best.cy) - Math.hypot(b.cx - best.cx, b.cy - best.cy))[0];
  const hD = null;
  out.guests = { A: hA, VD };
  if (!hA || !hB) { console.log('@@' + JSON.stringify(out)); console.log('움집 못 지음'); process.exit(1); }
  // 침상 칸 = 앵커(x1, y1+2) + (−3, −4) = (x1−3, y1−2) · 진단 구석 = (x0, y0)
  const bed = (h) => cellPx(h.x1 - 3, h.y1 - 2);
  const place = [[pA, 'A', bed(hA)], [pC, 'C', cellPx(hA.x0, hA.y0)], [pH, 'H', cellPx(VD.cx, VD.cy + 2)], [pW, 'W', cellPx(VD.cx + 2, VD.cy + 2)]];
  for (const [pg, , [x, y]] of place) { await tp(pg, x, y); await sleep(500); }
  await sleep(4000);
  // 배고픔 · 목마름 손님(마을 가운데 — 추위 0): 그 축만 바닥 · 체력 60 에서 시작(배고픔 1 HP / 43초 · 목마름 1 HP / 22초)
  await say(pH, { type: '__e2e_body', hunger: 0, thirst: 100, hp: 60, quiet: true });
  await say(pW, { type: '__e2e_body', hunger: 100, thirst: 0, hp: 60, quiet: true });
  const stepHW = {};
  const pages = place.map(([pg, n]) => [pg, n]);
  const look = (pg) => pg.evaluate(() => {
    const t = (id) => { const e = document.getElementById(id); return e ? (e.innerText || e.textContent || '').trim() : null; };
    const wb = document.getElementById('wxBadge');
    const dp = document.getElementById('downPanel');
    const N = window.__t2116N.splice(0);
    return { sky: gameTimeString(), dark: +darknessLevel().toFixed(2), hp: t('hpText'), hpTip: (document.getElementById('hpText') || {}).title || '', weather: wb ? (wb.innerText || wb.textContent || '').trim() : null, weatherTip: wb ? wb.title : null,
      moods: t('moodles'), drain: [...document.querySelectorAll('#moodles [data-drain]')].map((e) => e.dataset.axis), cause: t('downCause'), down: dp && !dp.classList.contains('hidden') ? (dp.innerText || '').trim().slice(0, 300) : null, notices: N };
  });
  const flag = {}; const t0 = Date.now();
  for (let i = 0; ; i++) {
    const row = { i, at: Date.now() };
    for (const [pg, n] of pages) {
      let L; try { L = await look(pg); } catch (e) { L = { err: String(e).slice(0, 100) }; }
      row[n] = L;
      const hp = L.hp ? parseFloat(L.hp) : NaN; const f = flag[n] || (flag[n] = {});
      const shot = async (why) => { const fn = `${n}-${why}-${(L.sky || '').replace(':', '')}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); out.shots.push({ who: n, why, f: fn, sky: L.sky, hp: L.hp }); };
      if (i === 0) await shot('시작');
      if (!f.drop && L.notices && L.notices.some((x) => /몸이 상하고/.test(x[1]))) { f.drop = 1; await shot('처음깎임'); }
      if (!f.h50 && L.notices && L.notices.some((x) => /절반 아래/.test(x[1]))) { f.h50 = 1; await shot('50밑'); }
      if (!f.dead && L.down) { f.dead = 1; await shot('쓰러짐'); }
      if (n === 'A' && i % 12 === 6) await shot('두시간');
      if ((n === 'H' || n === 'W') && !L.down) { const st = stepHW[n] || 0; if (st === 0 && f.drop) { stepHW[n] = 1; await say(pg, { type: '__e2e_body', hp: 50, quiet: true }); } else if (st === 1 && f.h50) { stepHW[n] = 2; await say(pg, { type: '__e2e_body', hp: 1, quiet: true }); } }
    }
    out.rows.push(row);
    const sk = row.A && row.A.sky; const hh = sk ? +sk.split(':')[0] + (+sk.split(':')[1]) / 60 : 0;
    if ((hh >= END_H && hh < 12 && i > 20) || Date.now() - t0 > 22 * 60000) break;
    await sleep(Math.max(0, 10000 - (Date.now() - row.at)));
  }
  for (const [pg, n] of pages) { const fn = `${n}-아침.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); out.shots.push({ who: n, why: '아침', f: fn }); }
  out.errs = errs.slice(-8);
  fs.writeFileSync(path.join(OUTDIR, 'night.json'), JSON.stringify(out));
  console.log('@@done ' + out.rows.length);
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); try { fs.writeFileSync(path.join(OUTDIR, 'night.json'), JSON.stringify(out)); } catch (x) {} process.exit(1); });
