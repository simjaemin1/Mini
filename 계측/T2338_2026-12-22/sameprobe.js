#!/usr/bin/env node
// [T2338] 앞 ↔ 뒤 화소 맞대기 — 다 자란 세계의 자리 여섯 × 낮 · 밤(안개 가장자리 = 미탐사 가장자리 · 강가는 본 칸을 안 채워 안개가 걸침) + 물 층만 걷는 꼴 16장
// 쓰는 법: node sameprobe.js --base <세계 db> --day 319 --out <json> [--shots]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base'), D = +arg('--day', '319'), HOLD = +arg('--hold', '2.5') * 1000, OUTF = arg('--out', '/tmp/t2338.json'), ONLY = arg('--only', '').split(',').filter(Boolean);
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2338-'));
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(OUTF + '.' + path.basename(f) + '.log'); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
function findSites() {   // 존 좌표 — 마을 가운데 · 강가 · 바닷가 · 물 먼 들 · 숲 · 미탐사 가장자리
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, ZM = zonesMeta[primaryZoneId], NX = Math.floor(ZM.zoneWidth / 32), NY = Math.floor(ZM.zoneHeight / 32), Zid = primaryZoneId;
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), sea = (x, y) => sfxSeaAt(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y));
  const V = c.simVillages, o = {}; let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const v = V.find((q) => q.name === '임업1') || V[0]; o['마을 가운데'] = [v.cx, v.cy + 2];
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let fb = -1;
  const far = (x, y, R) => { for (let a = -R; a <= R; a += 2) for (let b = -R; b <= R; b += 2) if (wat(x + a, y + b) || isStreamAtAbs(...A(x + a, y + b))) return false; return true; };
  // 바닷가 = 해안 물 칸 표에서 곧바로(존 안쪽 바다 칸은 드물어 무작위로는 못 찾는다)
  { const S = [...(waterTilesByZone[Zid] || [])]; window.__seaN = S.length; for (let i = 0; i < 60000 && S.length && !o['바닷가']; i++) { const [x, y] = S[Math.floor(rnd() * S.length)].split('_').map(Number); if (x < 12 || y < 12 || x > NX - 12 || y > NY - 12) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (e) o['바닷가'] = [x + e[0], y + e[1]]; } }
  for (let i = 0; i < 60000 && !(o['강가'] && o['바닷가']); i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!wat(x, y)) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (!e) continue; if (sea(x, y)) { if (!o['바닷가']) o['바닷가'] = [x + e[0], y + e[1]]; } else if (!o['강가']) { let n = 0; for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) { if (sea(x + a, y + b)) n = -1e9; if (wat(x + a, y + b)) n++; } if (n > 60) o['강가'] = [x + e[0], y + e[1]]; } }
  for (let i = 0; i < 4000 && !o['물 먼 들']; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!bad(x, y) && !sea(x, y) && far(x, y, 72)) o['물 먼 들'] = [x, y]; }
  for (let i = 0; i < 6000; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (bad(x, y)) continue; const f = Terrain.getForestMultiplier(Zid, x * 32, y * 32); if (f > fb && !sea(x, y)) { fb = f; o['숲 속'] = [x, y]; } }
  for (let i = 0; i < 4000 && !o['미탐사 가장자리']; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!bad(x, y) && !sea(x, y) && V.every((q) => Math.hypot(q.cx - x, q.cy - y) > 200)) o['미탐사 가장자리'] = [x, y]; }
  for (const k in o) o[k] = [o[k][0] * 32 + 16, o[k][1] * 32 + 16]; o.__forest = fb; o.__sea = window.__seaN; return o;
}
const fillSeen = () => { const qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32), S = window._seenChunks || (window._seenChunks = new Map()); for (let ax = qx - 70; ax <= qx + 70; ax++) for (let ay = qy - 70; ay <= qy + 70; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); } };
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(TMP, 'z.db'); for (const s of ['', '-wal']) if (fs.existsSync(BASE + s)) fs.copyFileSync(BASE + s, Z + s);
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ...(process.argv.includes('--allzones') ? {} : { ENABLED_ZONES: 'hanbando' }) }   // --allzones = 존 표 전부(바다 존이 있어야 해안 물 칸이 구워진다 — 바닷가 자리)
   , PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, D > 270 ? { T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' } : {}, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2338'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await pg.evaluate(() => { window.__fr = []; let p = performance.now(); const f = () => { const n = performance.now(); window.__fr.push(n - p); p = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await sleep(5000);
  const SM = require(path.join(ROOT, 'scripts', 'lib-t2338-same.js')); await SM.install(pg);
  const R = { day: D, sites: await pg.evaluate(findSites), rows: [] }, say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m); let bad = 0;
  for (const [site, p] of Object.entries(R.sites)) {
    if (!Array.isArray(p) || (ONLY.length && !ONLY.some((q) => site.startsWith(q)))) continue;
    await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 90, thirst: 90, cold: 0 }); await say({ type: 'teleport_debug', x: p[0], y: p[1] }); await sleep(5000);
    if (site !== '미탐사 가장자리' && site !== '강가') await pg.evaluate(fillSeen);
    if (process.argv.includes('--shots')) await pg.evaluate(() => { window.__t2338Png = true; });
    for (const [nm, sh] of [['낮', 0.25], ['밤', 0.8]]) { const r = await SM.scene(pg, sh); if (r.png) { fs.writeFileSync(OUTF.replace('.json', '-' + site.replace(' ', '') + '-' + nm + '.png'), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; } R.rows.push({ site, nm, ...r }); if (r.same[0] || r.self[0]) bad++; console.log(site, nm, JSON.stringify(r)); }
    if (D > 270) { await say({ type: '__e2e_snow', snow: 1, snowCm: 7 }); await sleep(2500); const r = await SM.scene(pg, 0.25, 200); delete r.png; R.rows.push({ site, nm: '눈 7 cm', ...r }); if (r.same[0] || r.self[0]) bad++; console.log(site, '눈', JSON.stringify(r)); await say({ type: '__e2e_snow', snow: 0, snowCm: 0 }); }
    const l = await SM.layer(pg, 8, 180); R.rows.push({ site, nm: '층', ...l }); if (l.bad || l.texBad) bad++; console.log(site, '층', JSON.stringify(l));
  }
  console.log('어긋난 줄', bad, '쪽 오류', [...new Set(errs)]); R.bad = bad; fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
