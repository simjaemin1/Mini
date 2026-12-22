#!/usr/bin/env node
// [T2338] 물 그림을 걸음마다 쪼개 재기 — 자리 여섯(T2331 sweepprobe 의 자리 고르기 그대로) · 부르는 함수는 다 제품 것
//   ① 프레임 4초(자 없음): 프레임 ms · 물 그림 몫(`_waterAcc`)   ② 물 층 하나씩: GL 셈 · 셰이더 부름 · 2D 로 옮기기 · 물가 단면 · 물가 풀
//   --walk = 마을 가운데(산 곁) 걷기만 · ③ 굽기: `_buildFlowTex` 첫 번(칸 캐시 빔) · 한 칸 옮김 · 안쪽 몫(물 물음 · 흐름 · 위상)   ④ `_mt3Field` 첫 번 · 둘째 번
// 쓰는 법: node waterprobe.js --base <세계 db> --day 319 --out <json> [--root <나무>] [--only 자리,자리]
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
function parts() {
  const med = (a) => { a.sort((x, y) => x - y); return +(a[a.length >> 1] || 0).toFixed(3); }, now = () => performance.now(), o = {};
  const cam = w2i(myAbsRender.x, myAbsRender.y), cx = cam.x, cy = cam.y, N = 25, A = { all: [], gl: [], draw: [], copy: [], prism: [], shore: [] };
  const on = _drawWaterLayer(ctx, W, H, cx, cy, 3); o.on = on; o.rect = _wfCache.rect && _wfCache.rect.slice(); o.half = uiCfg.waterHalf; o.cheap = uiCfg.waterCheap;
  const gl = _wgl.gl, da = gl.drawArrays, di = CanvasRenderingContext2D.prototype.drawImage; let td = 0, tc = 0;
  gl.drawArrays = function () { const a = now(); da.apply(gl, arguments); td += now() - a; };
  ctx.drawImage = function () { const a = now(); di.apply(ctx, arguments); tc += now() - a; };
  for (let i = 0; i < N; i++) { td = tc = 0; const a = now(); _drawWaterLayer(ctx, W, H, cx, cy, 3 + i / 30); const d = now() - a; A.all.push(d); A.draw.push(td); A.copy.push(tc); A.gl.push(d - td - tc); }
  delete gl.drawArrays; delete ctx.drawImage;
  const toS = (ix, iy) => ({ x: Math.round(ix - cx + W / 2), y: Math.round(iy - cy + H / 2) });
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const ix of [cx - W / 2, cx + W / 2]) for (const iy of [cy - H / 2, cy + H / 2]) { const x = (2 * iy + ix) / 2, y = (2 * iy - ix) / 2; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
  for (let i = 0; i < N; i++) { const a = now(); o.nPrism = _drawPrisms(ctx, toS, Math.floor(a0 / 32) - 1, Math.floor(b0 / 32) - 1, Math.ceil(a1 / 32) + 1, Math.ceil(b1 / 32) + 1); A.prism.push(now() - a); }
  for (const k in A) o[k] = med(A[k]);
  // 굽기 — 첫 번(칸 캐시 빔) → 남은 칸이 없을 때까지 → 따뜻한 한 칸 옮김
  __wfReset(); const ox = _wfCache.ox, oy = _wfCache.oy, B = [];
  for (let i = 0; i < 40; i++) { const a = now(), t = _buildFlowTex(null, ox, oy); B.push({ ms: +(now() - a).toFixed(1), wet: +__wfWetMs.toFixed(1), flow: +(__wfFlowMs - __wfPhiMs).toFixed(1), phi: +__wfPhiMs.toFixed(1), pend: t.pending }); if (!t.pending) break; }
  o.bake = { n: B.length, sum: +B.reduce((s, b) => s + b.ms, 0).toFixed(1), max: Math.max(...B.map((b) => b.ms)), first: B[0], last: B[B.length - 1], wetN: _wfPrev.wet.reduce((s, v) => s + (v === 1), 0) };
  o.bakeWarm = med([1, 2, 3, 4, 5].map(() => { const a = now(); _buildFlowTex(null, ox, oy); return now() - a; }));
  _wfCache.key = null;
  // 산 높이장 — 둘레 덩이마다 첫 번 · 둘째 번
  const gx0 = Math.floor(myAbsRender.x / 32 / MT3_CH), gy0 = Math.floor(myAbsRender.y / 32 / MT3_CH), F = []; _rockCellCache.clear(); _mt3Rock0C.clear(); _mt3RockC.clear();
  for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) { let a = now(); const f = _mt3Field(primaryZoneId, gx0 + c, gy0 + b); const d1 = now() - a; a = now(); _mt3Field(primaryZoneId, gx0 + c, gy0 + b); F.push([d1, now() - a, f ? 1 : 0]); }
  o.field = { coldMax: +Math.max(...F.map((f) => f[0])).toFixed(1), coldSum: +F.reduce((s, f) => s + f[0], 0).toFixed(1), warmMax: +Math.max(...F.map((f) => f[1])).toFixed(1), rocky: F.filter((f) => f[2]).length };
  return o;
}
function walk() {   // 산 곁을 걷는 꼴 — 카메라를 판마다 6px 씩 300판 옮기며 제품 `_mt3Collect` 를 부른다(판 사이는 안 쉼) · 네 쪽
  const F0 = _mt3Field, now = () => performance.now(), o = {}; let fm = [];
  _mt3Field = function () { const a = now(), r = F0.apply(null, arguments); fm.push(now() - a); return r; };
  for (const off of (typeof _t2338Warm === 'function' ? [true, false] : [true])) {
    if (off) _t19.t2338Off = true; else delete _t19.t2338Off; const all = []; fm = [];
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      _rockCellCache.clear(); _mt3Rock0C.clear(); _mt3RockC.clear(); _mt3Chunk.clear(); _mt3Jobs.clear(); let x = myAbsRender.x, y = myAbsRender.y;
      for (let i = 0; i < 4000; i++) { needsRedraw = false; _mt3Collect([], x, y); if (!needsRedraw) break; }          // 도착 굽기가 가라앉음
      for (let i = 0; i < 120; i++) _mt3Collect([], x, y);
      fm = fm.filter((v) => v < 0); const keep = [];
      for (let i = 0; i < 300; i++) { x += dx * 6; y += dy * 6; const a = now(), n0 = fm.length; _mt3Collect([], x, y); keep.push([now() - a, fm.length > n0 ? fm[fm.length - 1] : 0]); }
      all.push(...keep);
    }
    const T = all.map((v) => v[0]).sort((a, b) => b - a), G = all.map((v) => v[1]).filter((v) => v).sort((a, b) => b - a);
    o[off ? 'off' : 'on'] = { field: G.length, fieldMax: +(G[0] || 0).toFixed(1), field5: G.slice(0, 5).map((v) => +v.toFixed(1)), over16: G.filter((v) => v > 16).length, panMax: +T[0].toFixed(1), sum: +T.reduce((s, v) => s + v, 0).toFixed(0) };
  }
  _mt3Field = F0; delete _t19.t2338Off; return o;
}
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(TMP, 'z.db'); for (const s of ['', '-wal']) if (fs.existsSync(BASE + s)) fs.copyFileSync(BASE + s, Z + s);
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: path.join(TMP, 'c.db'), PUBLIC_HOST: 'localhost', ...(process.argv.includes('--allzones') ? {} : { ENABLED_ZONES: 'hanbando' }) }   // --allzones = 존 표 전부(바다 존이 있어야 해안 물 칸이 구워진다 — 바닷가 자리)
   , PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, D > 270 ? { T2261_BERRY_SEASON: '1', T2316_WINTER_TWIG: '1' } : {}, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio', ...(process.argv.includes('--gc') ? ['--js-flags=--trace-gc'] : [])] });
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); pg.setDefaultTimeout(600000);
  if (process.argv.includes('--gc')) pg.on('console', (m) => { if (/FIELD_SLOW/.test(m.text())) console.log(m.text()); }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2338'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await pg.evaluate(() => { window.__fr = []; let p = performance.now(); const f = () => { const n = performance.now(); window.__fr.push(n - p); p = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await sleep(5000);
  await pg.addScriptTag({ content: walk.toString() });
  const R = { day: D, root: ROOT, sites: await pg.evaluate(findSites), rows: [] }, say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m); console.log('자리', JSON.stringify(R.sites));
  // --arrive = 도착 굽기 풀이: 높이장 하나하나의 ms 와 그 안 바위 술어 부른 수 · ms(정본 `Terrain.isRockCellLocal`)
  if (process.argv.includes('--arrive')) await pg.evaluate(() => { const F0 = _mt3Field, T = window.Terrain, r0 = T.isRockCellLocal; let n = 0, ms = 0, mx = 0; const A = window.__arr = [];
    T.isRockCellLocal = function () { const a = performance.now(), v = r0.apply(T, arguments), d = performance.now() - a; n++; ms += d; if (d > mx) mx = d; return v; };
    _mt3Field = function () { n = ms = mx = 0; const a = performance.now(), r = F0.apply(null, arguments); if (performance.now() - a > 60) console.log('FIELD_SLOW ' + (performance.now() - a).toFixed(0) + ' at ' + performance.now().toFixed(0)); A.push({ ms: +(performance.now() - a).toFixed(1), n, rock: +ms.toFixed(1), one: +mx.toFixed(1), at: [arguments[1], arguments[2]] }); return r; }; });
  for (const [site, p] of Object.entries(R.sites)) {
    if (!Array.isArray(p) || (ONLY.length && !ONLY.some((q) => site.startsWith(q)))) continue;
    await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 90, thirst: 90, cold: 0 });
    await pg.evaluate(() => { __fr.length = 0; window.__wfBuildMax = 0; }); await say({ type: 'teleport_debug', x: p[0], y: p[1] }); await sleep(6000);
    if (process.argv.includes('--arrive')) { const a = await pg.evaluate(() => { const a = __arr.slice().sort((x, y) => y.ms - x.ms); __arr.length = 0; return { n: a.length, sum: +a.reduce((s, v) => s + v.ms, 0).toFixed(0), over16: a.filter((v) => v.ms > 16).length, top: a.slice(0, 4) }; }); R.rows.push({ site, arrive: a }); console.log(JSON.stringify({ site, arrive: a })); continue; }
    const arr = await pg.evaluate(() => ({ frMax: Math.round(Math.max(...__fr)), buildMax: +(window.__wfBuildMax || 0).toFixed(1) }));
    if (site !== '미탐사 가장자리') await pg.evaluate(fillSeen); await sleep(1000);
    const fr = []; for (let i = 0; i < 2; i++) { await pg.evaluate(() => { __fr.length = 0; window._waterAcc = 0; window._tileFrames = 0; window.__t0 = performance.now(); }); await sleep(HOLD);
      fr.push(await pg.evaluate(() => { const f = __fr.slice().sort((a, b) => a - b), s = performance.now() - __t0; return { n: f.length, mean: +(s / f.length).toFixed(1), p50: +(f[f.length >> 1] || 0).toFixed(1), max: Math.round(f[f.length - 1] || 0), water: +(_waterAcc / Math.max(1, _tileFrames)).toFixed(2), renders: _tileFrames, share: +(_waterAcc / s * 100).toFixed(0) }; })); }
    if (process.argv.includes('--walk')) { await pg.evaluate(() => console.log('WALK')); const r = { site, walk: await pg.evaluate(() => walk()) }; R.rows.push(r); console.log(JSON.stringify(r)); break; }   // 산 걷기는 따로 한 판(페이지를 몇십 초 붙들어 연결이 끊긴다)
    const q = await pg.evaluate(parts); const r = { site, arr, fr, parts: q }; R.rows.push(r); console.log(JSON.stringify(r)); fs.writeFileSync(OUTF, JSON.stringify(R));
  }
  R.errs = [...new Set(errs)]; console.log('쪽 오류', R.errs); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
