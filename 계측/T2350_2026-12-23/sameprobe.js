#!/usr/bin/env node
// [T2350] 산 GL 을 안 데우고 연 것 ↔ 데우고 연 것 — 자리 여덟에서 산을 다 다시 구워 화면 화소 맞대기 + 첫 청크 그리기 ms. 자리마다 산 GL 문맥을 새로 연다(앞 것은 버림).
// 쓰는 법: bash run.sh <이름> sameprobe.js <세계 db> <날> [--shots]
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
  const pn = performance.now.bind(performance), cam = [myAbsRender.x, myAbsRender.y], o = { at: [Math.floor(cam[0] / 32), Math.floor(cam[1] / 32)], first: {} };
  const fresh = (warm) => { if (_mgl.gl) { const e = _mgl.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
    Object.assign(_mgl, { cv: null, gl: null, pr: null, ok: null, uni: {}, hTex: null, rTex: null, gTex: null, vbo: null, buf: null, hKey: '', rb: null, id: null, sc: null, sg: null }); _mt3Chunk.clear(); _mt3Jobs.clear();
    if (warm && !_mt3GlWarm()) throw new Error('데우기 안 됨'); };
  const T = pn(), D = Date.now(), dn = Date.now, rn = Math.random, ft = _t19.freezeT; let s = 1; const seed = () => { s = 1; };
  const shot = (warm, nm) => { fresh(warm); if (warm) { const t = pn(); while (pn() - t < 400); } const g0 = _mt3GlDraw; let fst = null; _mt3GlDraw = function () { const t = pn(), r = g0.apply(this, arguments); if (fst == null) fst = +(pn() - t).toFixed(1); return r; };
    try { for (let i = 0; i < 6000; i++) { needsRedraw = false; _mt3Collect([], cam[0], cam[1]); if (!needsRedraw) break; } } finally { _mt3GlDraw = g0; }
    o.first[nm] = fst; for (let i = 0; i < 30; i++) render(); seed(); render(); return ctx.getImageData(0, 0, canvas.width, canvas.height).data; };
  const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++; return n; };
  performance.now = () => T; Date.now = () => D; Math.random = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; _t19.freezeT = 37.25;
  try { shot(false, '버림'); const a = shot(false, '안데움'), b = shot(true, '데움'); o.png = canvas.toDataURL('image/png'); const a2 = shot(false, '안데움2'); o.px = canvas.width * canvas.height; o.same = diff(a, b); o.self = diff(a, a2);
    _t19.mt3dOff = true; for (let i = 0; i < 5; i++) render(); seed(); render(); o.mtPx = diff(a2, ctx.getImageData(0, 0, canvas.width, canvas.height).data); delete _t19.mt3dOff;
  } finally { delete performance.now; Date.now = dn; Math.random = rn; _t19.freezeT = ft; }
  o.ok = _mgl.ok; return o;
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
  const enter = async () => { await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2350'); await sleep(2000); try { await (await pg.$('#enter')).click(); } catch (e) {}
    const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패'); await sleep(3000); };
  await enter(); const S = await pg.evaluate(sites), R = []; let bad = 0;
  const go = async (p) => { for (let i = 0; i < 6; i++) { try { await pg.evaluate((x) => { window.__sendPrimary({ type: '__e2e_body', hp: 100, quiet: true, hunger: 95, thirst: 95, cold: 0 }); window.__sendPrimary(x); }, { type: 'teleport_debug', x: p[0] * 32 + 16, y: p[1] * 32 + 16 }); } catch (e) {} await sleep(2000);
    if (await pg.evaluate((p) => { const c = conns.get(primaryZoneId); return !!(c && c.meta) && Math.hypot(myAbsRender.x - (c.meta.worldOffsetX || 0) - p[0] * 32, myAbsRender.y - (c.meta.worldOffsetY || 0) - p[1] * 32) < 200; }, p)) return true; } return false; };
  for (const [site, p] of Object.entries(S)) { if (ONLY.length && !ONLY.some((o) => site.replace(/ /g, '').startsWith(o))) continue;
    if (!(await go(p))) { await enter(); if (!(await go(p))) { bad++; console.log(site, '못 닿음'); continue; } }
    await sleep(1500); await pg.evaluate(fillSeen); const r = await pg.evaluate(test); if (process.argv.includes('--shots')) fs.writeFileSync(OUTF.replace('.json', '-' + site.replace(/ /g, '') + '.png'), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png;
    if (r.same || r.self || r.ok === false) bad++; R.push({ site, ...r }); console.log(site, JSON.stringify(r)); }
  console.log('어긋난 자리', bad); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
