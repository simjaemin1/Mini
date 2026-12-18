#!/usr/bin/env node
// (@regress 없음 · T2234 · 제품 무변) 진짜 판 여름 → 가을 경계 — 철 시계를 안 세운다(`__e2e_clock` 없음). 새 세계 · 세계 시계 기점만 lib-epoch-pin 으로
//   "세계 날 --day(기본 183) · 그 날 안 몫 --want(기본 0.55)" 에 둔다 → 손님을 버섯밭 곁에 세우고 15초마다 화면 달력(`myCalendar.label`) · 둘레 버섯밭 철 칸(`wsOff`)을 적는다.
//   화면 달력 글자가 바뀌는 앞 · 뒤에 그림 한 장씩. 쓰는 법: T2222_WILD_SEASON=1 node 계측/T2234_2026-12-13/cal34.js <폴더> [--day 183] [--want 0.55] [--cap 40] [--dayms 1440000] [--every 15] — 빠른 날(--dayms 10000)이면 새 세계가 3월 1일에서 8월 31일까지 실제로 흘러간다(econ 날은 세계 기점과 따로 0 에서 셈)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = path.resolve(argv[2]); fs.mkdirSync(OUT, { recursive: true });
const DAY = C.WORLD.dayLengthMs, D = +arg('--day', '183'), WANT = +arg('--want', '0.55'), CAP = +arg('--cap', '40') * 60000, DAYMS = arg('--dayms', '1440000'), FRAME = argv.includes('--frame'), EVERY = +arg('--every', '15') * 1000;
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const SPOT = { x: 28549.98, y: 112867.70 };   // T2217 버섯밭 자리(존 px · 같은 씨라 새 세계에도 선다)
const procs = []; process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
(async () => {
  const refX = HZ.worldOffsetX + SPOT.x;
  const now0 = Date.now(), cur = C.localPhase(refX, now0), shift = Math.round((((WANT - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L0 = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L0) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ` -r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}`).trim() };
  const ZDB = path.join(OUT, 'z.db'), CDB = path.join(OUT, 'c.db');
  for (const f of [ZDB, CDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  if (arg('--base', null)) fs.copyFileSync(arg('--base', null), ZDB);   // ★[T2242] 가상 시계로 미리 떠 둔 세계(그 econ 날을 --day 로)
  const R = { D, WANT, DAYMS, EVERY, shift, epoch, season: process.env.T2222_WILD_SEASON || null, rows: [], shots: [] };
  const save = () => fs.writeFileSync(path.join(OUT, 'cal.json'), JSON.stringify(R, null, 1));
  const c = boot('central.js', Object.assign({ PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot('zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: DAYMS, T1517_WAR_SNAP: '0' }, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 })).ok) throw new Error('기동 실패');
  R.bootSec = Math.round((Date.now() - now0) / 1000);
  const { chromium } = require('playwright');
  const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage();
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await pg.fill('#name', 'cal34').catch(() => {});
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  const tp = async () => { for (let i = 0; i < 5; i++) { await pg.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [SPOT.x + 64, SPOT.y - 64]); await sleep(2000);
    const ok = await pg.evaluate(([X, Y]) => { const c = conns.get(primaryZoneId); const ox = (c && c.meta && c.meta.worldOffsetX) || 0, oy = (c && c.meta && c.meta.worldOffsetY) || 0; return Math.hypot(myAbsPredicted.x - ox - X, myAbsPredicted.y - oy - Y) < 160; }, [SPOT.x, SPOT.y]); if (ok) return true; } return false; };
  R.tp = await tp(); await sleep(8000);
  const read = () => pg.evaluate(() => { const c = conns.get(primaryZoneId); let n = 0, off = 0, hv = 0, hvOff = 0; if (c && c.resources) for (const r of c.resources.values()) { if (r.type === 'mushroom_patch') { n++; if (r.wsOff) off++; } if (r.type === 'beehive') { hv++; if (r.wsOff) hvOff++; } }
    return { cal: (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar.label : null, sky: (typeof gameTimeString === 'function') ? gameTimeString() : null, mush: n, mushOff: off, hive: hv, hiveOff: hvOff }; });
  const t0 = Date.now(); let prev = null, k = 0;
  while (Date.now() - t0 < CAP) {
    const r = Object.assign({ s: Math.round((Date.now() - t0) / 1000), wall: new Date().toISOString().slice(11, 19) }, await read()); R.rows.push(r);
    const sig = r.cal + '|' + r.mushOff;
    const pmo = prev ? prev.split('|')[1] : null;
    const near = new RegExp(arg('--near', '8월 (2[89]|3[01])일')).test(r.cal || '');
    if (k > 0 && prev && sig !== prev && (near || String(r.mushOff) !== pmo) && R.lastRow && fs.existsSync(path.join(OUT, 'last.png'))) { const f = `${String(++k).padStart(2, '0')}-앞-${(R.lastRow.cal || '').replace(/[^0-9가-힣]+/g, '_')}-버섯${R.lastRow.mush - R.lastRow.mushOff}보임.png`; fs.copyFileSync(path.join(OUT, 'last.png'), path.join(OUT, f)); R.shots.push([R.lastRow.s, f, R.lastRow]); }
    if (k === 0 || (prev && sig !== prev && (near || String(r.mushOff) !== pmo))) { const f = `${String(++k).padStart(2, '0')}-${(r.cal || '').replace(/[^0-9가-힣]+/g, '_')}-버섯${r.mush - r.mushOff}보임.png`; await pg.screenshot({ path: path.join(OUT, f) }); R.shots.push([r.s, f, r]); }
    if (FRAME && !R.frame && /7월/.test(r.cal || '') && r.mush > r.mushOff) {   // ★[T2242] 달력과 버섯밭이 한 틀에 — 철 안 버섯밭 곁에 서서 한 장
      const t = await pg.evaluate(() => { const c = conns.get(primaryZoneId); let b = null, bd = Infinity; const ox = (c.meta && c.meta.worldOffsetX) || 0, oy = (c.meta && c.meta.worldOffsetY) || 0;
        for (const q of c.resources.values()) if (q.type === 'mushroom_patch' && !q.wsOff) { const d = Math.hypot(ox + q.x - myAbsPredicted.x, oy + q.y - myAbsPredicted.y); if (d < bd) { bd = d; b = q; } } return b ? { x: b.x, y: b.y } : null; });
      if (t) { await pg.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [t.x + 40, t.y + 40]); await sleep(4000); const f = '한틀-' + (r.cal || '').replace(/[^0-9가-힣]+/g, '_') + '-버섯밭.png'; await pg.screenshot({ path: path.join(OUT, f) }); R.frame = [r.s, f, t]; await pg.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [SPOT.x + 64, SPOT.y - 64]); await sleep(2000); }
    }
    if (near) { await pg.screenshot({ path: path.join(OUT, 'last.png') }); R.lastRow = r; }
    prev = sig; save();
    if (new RegExp(arg('--stop', '9월 [3-9]일')).test(r.cal || '')) break;   // 바뀐 뒤 2분 더 보고 그침
    await sleep(EVERY);
  }
  // 바뀌기 바로 앞 그림은 위 "바뀜" 앞 줄이라 없음 → 첫 그림(01)이 앞 그림 · 바뀐 그림이 뒤 그림
  save(); await br.close(); console.log('DONE', JSON.stringify(R.shots.map((s) => s[1]))); process.exit(0);
})().catch((e) => { console.log('ERR', e && e.stack); process.exit(1); });
