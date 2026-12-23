#!/usr/bin/env node
// [T2350] 갈대 물가 찾기 `onbReedNear` 첫 번 — 칸 캐시를 비운 뒤 ms(두 번 · 작은 쪽) · 물은 칸 수 · 물 / 막힘 물음 몫. 자리 = 산 가장자리 넷 · 물가 넷 · 마을 둘.
// 쓰는 법: bash run.sh <이름> reedprobe.js <세계 db> <날>
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base'), D = +arg('--day', '319'), WALK = +arg('--walk', '120'), OUTF = arg('--out', '/tmp/t2348.json'), ONLY = arg('--only', '').split(',').filter(Boolean);
const DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2348-'));
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(OUTF + '.' + path.basename(f) + '.log'); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
function sites() {   // 산 가장자리 넷(걸을 수 있는 칸 · 남동쪽 화면에 산이 많이 걸리는 자리) · 물가 넷(바닷가 하나 포함)
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, Z = zonesMeta[primaryZoneId], NX = Math.floor(Z.zoneWidth / 32), NY = Math.floor(Z.zoneHeight / 32), o = {};
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y)), rock = (x, y) => isRockAtAbs(...A(x, y)), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let s = 23, a = 0, b = 0; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, P = () => [80 + Math.floor(rnd() * (NX - 160)), 80 + Math.floor(rnd() * (NY - 160))];
  for (let i = 0; i < 90000 && a < 4; i++) { const [x, y] = P(); if (!rock(x, y)) continue; const e = N4.find(([p, q]) => !bad(x + p, y + q)); if (!e) continue; let n = 0; for (let d = 2; d < 30; d += 4) for (let q = -12; q <= 12; q += 4) if (rock(x + e[0] + d + q, y + e[1] + d - q)) n++; if (n > 20) o['산 가장자리 ' + (++a)] = [x + e[0], y + e[1]]; }
  for (let i = 0; i < 90000 && b < 3; i++) { const [x, y] = P(); if (!wat(x, y)) continue; const e = N4.find(([p, q]) => !bad(x + p, y + q)); if (e) o['물가 ' + (++b)] = [x + e[0], y + e[1]]; }
  const S = [...(waterTilesByZone[primaryZoneId] || [])]; for (let i = 0; i < 60000 && S.length && !o['바닷가']; i++) { const [x, y] = S[Math.floor(rnd() * S.length)].split('_').map(Number); if (x < 12 || y < 12 || x > NX - 12 || y > NY - 12) continue; const e = N4.find(([p, q]) => !bad(x + p, y + q)); if (e) o['바닷가'] = [x + e[0], y + e[1]]; }
  return o;
}
const fillSeen = () => { const qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32), S = window._seenChunks || (window._seenChunks = new Map()); for (let ax = qx - 70; ax <= qx + 70; ax++) for (let ay = qy - 70; ay <= qy + 70; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); } };

function test() {
  const c = conns.get(primaryZoneId), pn = () => performance.now();
  const cold = () => { _waterCellCache.clear(); _rockCellCache.clear(); onbReedMemo = null; };
  const go = (f) => { let m = 1e9, r; for (let i = 0; i < 2; i++) { cold(); const t = pn(); r = f(c); m = Math.min(m, pn() - t); } return [+m.toFixed(1), r ? JSON.stringify(r) : null, _waterCellCache.size, _rockCellCache.size]; };
  const inst = (f) => { cold(); const w = isWaterAtAbs, b = isTerrainBlockedAtAbs, o = { w: 0, wn: 0, b: 0, bn: 0 }; let dep = 0;
    isWaterAtAbs = (...a) => { if (dep) return w(...a); dep++; const t = pn(), r = w(...a); o.w += pn() - t; o.wn++; dep--; return r; }; isTerrainBlockedAtAbs = (...a) => { dep++; const t = pn(), r = b(...a); o.b += pn() - t; o.bn++; dep--; return r; };
    try { f(c); } finally { isWaterAtAbs = w; isTerrainBlockedAtAbs = b; } o.w = +o.w.toFixed(1); o.b = +o.b.toFixed(1); return o; };
  const a = go(onbReedNear); return { at: [Math.floor(myAbsRender.x / 32), Math.floor(myAbsRender.y / 32)], ms: a[0], cells: [a[2], a[3]], ans: a[1] && a[1].slice(0, 90), split: inst(onbReedNear) };
}
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(TMP, 'z.db'); for (const s of ['', '-wal']) if (fs.existsSync(BASE + s)) fs.copyFileSync(BASE + s, Z + s);
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ...(process.argv.includes('--allzones') ? {} : { ENABLED_ZONES: 'hanbando' }) }, PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); pg.setDefaultTimeout(600000);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2350'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패'); await sleep(3000);
  const S = await pg.evaluate(sites); Object.assign(S, await pg.evaluate(() => { const o = {}; for (const n of ['임업1', '광산4', '어촌1']) { const v = conns.get(primaryZoneId).simVillages.find((q) => q.name === n); if (v) o[n] = [v.cx, v.cy + 2]; } return o; }));
  let bad = 0; const R = [];
  for (const [site, p] of Object.entries(S)) { let ok = false; for (let i = 0; i < 6 && !ok; i++) { await pg.evaluate((x) => window.__sendPrimary(x), { type: 'teleport_debug', x: p[0] * 32 + 16, y: p[1] * 32 + 16 }); await sleep(1500); ok = await pg.evaluate((p) => { const m = conns.get(primaryZoneId).meta; return Math.hypot(myAbsRender.x - (m.worldOffsetX || 0) - p[0] * 32, myAbsRender.y - (m.worldOffsetY || 0) - p[1] * 32) < 200; }, p); }
    if (!ok) { bad++; console.log(site, '못 닿음'); continue; }
    const own = await pg.evaluate(test); await pg.evaluate(fillSeen); const r = await pg.evaluate(test); R.push({ site, own, all: r }); console.log(site, '본 칸만', JSON.stringify(own), '\n   다 봄', JSON.stringify(r)); }
  console.log('못 닿은 자리', bad); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
