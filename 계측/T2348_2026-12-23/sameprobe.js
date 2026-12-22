#!/usr/bin/env node
// [T2348] 산 높이장 옛 글 ↔ 지금 — 산 가장자리 넷 · 물가 넷에서 높이장 비트 · 덩이가 서는 차례 · 화면 화소 맞대기 + 첫 덩이 ms · 늦는 프레임 수 · 흐름 무늬 굽기 ms
// 쓰는 법: bash run.sh <이름> sameprobe.js <세계 db> <날> [--allzones] [--shots] [--only 자리,자리]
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
function install() {   // 옛 높이장 ↔ 지금 — 한 페이지 · 한 동기 덩이 · 시계와 난수 못 박음(셈 재기만 진짜 시계)
  const OLD = t2348OldField(), NEW = { f: _mt3Field, t: _mt3FieldTiles }, pn = performance.now.bind(performance), r1 = (v) => +v.toFixed(1);
  const use = (old) => { _mt3Field = old ? OLD._mt3Field : NEW.f; _mt3FieldTiles = old ? () => [] : NEW.t; };
  const cold = () => { _rockCellCache.clear(); OLD.clear(); _mt3Tiles.clear(); _mt3Chunk.clear(); _mt3Jobs.clear(); }, bake = () => { _mt3Chunk.clear(); _mt3Jobs.clear(); };
  window.__t2348 = () => {
    const o = { at: [Math.floor(myAbsRender.x / 32), Math.floor(myAbsRender.y / 32)] }, gx0 = Math.floor(myAbsRender.x / 32 / MT3_CH), gy0 = Math.floor(myAbsRender.y / 32 / MT3_CH), G = []; for (let b = -2; b <= 3; b++) for (let a = -2; a <= 3; a++) G.push([gx0 + a, gy0 + b]);
    // ① 높이장 36덩이 — 비트 맞대기 + 앞 · 뒤 ms(첫 덩이 · 이웃 덩이)
    const run = (f) => { cold(); const M = []; const F = G.map(([a, b]) => { const t = pn(), r = f(primaryZoneId, a, b); M.push(pn() - t); return r; }); return { F, first: r1(M[0]), nextMax: r1(Math.max(...M.slice(1))), sum: r1(M.reduce((x, y) => x + y, 0)) }; };
    run(OLD._mt3Field); run(NEW.f); const A = run(OLD._mt3Field), B = run(NEW.f); o.fieldBad = 0; o.rocky = 0;
    const eq = (p, q) => { if (!p !== !q) return false; if (!p) return true; for (let j = -2; j < p.N + 2; j++) for (let i = -2; i < p.N + 2; i++) if (!Object.is(p.hAt(i, j), q.hAt(i, j)) || p.isRock(i, j) !== q.isRock(i, j) || p.isCut(i, j) !== q.isCut(i, j)) return false; return p.N === q.N && p.i0 === q.i0 && p.j0 === q.j0; };
    A.F.forEach((f, i) => { if (f) o.rocky++; if (!eq(f, B.F[i])) o.fieldBad++; }); o.old = { first: A.first, nextMax: A.nextMax, sum: A.sum }; { const t = pn(); for (const [a, b] of G) NEW.f(primaryZoneId, a, b); o.asm = r1((pn() - t) / G.length); } o.new = { first: B.first, nextMax: B.nextMax, sum: B.sum };
    // ② 도착 — 칸 캐시까지 빈 데서 산이 다 설 때까지 몇 프레임 · 한 프레임 최대(높이장 몫) · 덩이가 서는 차례
    const cam = [myAbsRender.x, myAbsRender.y], arrive = (old) => { use(old); cold(); let fm = 0, cur = 0; const f0 = _mt3Field, t0 = _mt3FieldTiles; _mt3Field = (...a) => { const t = pn(), r = f0(...a); cur += pn() - t; return r; }; _mt3FieldTiles = (...a) => { const t = pn(), r = t0(...a); cur += pn() - t; return r; };
      const f1 = _mt3Field, ord = []; let n = 0, first = 0, over = 0; for (; n < 6000;) { needsRedraw = false; cur = 0; const k0 = _mt3Chunk.size; _mt3Collect([], cam[0], cam[1]); n++; if (cur > fm) fm = cur; if (cur > 50) over++; if (_mt3Chunk.size > k0) { const ks = [..._mt3Chunk.keys()]; for (const k of ks.slice(k0)) { ord.push(k); if (!first && _mt3Chunk.get(k).length) first = n; } } if (!needsRedraw) break; }
      use(false); return { n, first, max: r1(fm), over50: over, ord }; };
    const a1 = arrive(true), b1 = arrive(false); o.orderBad = JSON.stringify(a1.ord) === JSON.stringify(b1.ord) ? 0 : 1; o.chunks = a1.ord.length; delete a1.ord; delete b1.ord; o.arriveOld = a1; o.arriveNew = b1;
    // ③ 화면째 화소
    const T = pn(), D = Date.now(), dn = Date.now, rn = Math.random, ft = _t19.freezeT; let s = 1; const seed = () => { s = 1; }; performance.now = () => T; Date.now = () => D; Math.random = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; _t19.freezeT = 37.25;
    try { const shot = (old) => { use(old); bake(); for (let i = 0; i < 6000; i++) { needsRedraw = false; _mt3Collect([], cam[0], cam[1]); if (!needsRedraw) break; } for (let i = 0; i < 30; i++) render(); seed(); render(); return ctx.getImageData(0, 0, canvas.width, canvas.height).data; };
      const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++; return n; };
      const a = shot(true), b = shot(false); o.png = canvas.toDataURL('image/png'); const a2 = shot(true); o.px = canvas.width * canvas.height; o.same = diff(a, b); o.self = diff(a, a2);
      use(false); _t19.mt3dOff = true; for (let i = 0; i < 5; i++) render(); seed(); render(); o.mtPx = diff(b, ctx.getImageData(0, 0, canvas.width, canvas.height).data); delete _t19.mt3dOff;   // 산이 실제로 덮은 화소(0 이면 산 없는 자리)
    } finally { delete performance.now; Date.now = dn; Math.random = rn; _t19.freezeT = ft; use(false); }
    // ④ 물 흐름 무늬 — 칸 캐시가 다 빈 첫 번부터 미결 0 까지
    { const cold = () => { _waterCellCache.clear(); _flowCellCache.clear(); _flowCellOld.clear(); const x = _wfCache.ox, y = _wfCache.oy; __wfReset(); return [x, y]; }, settle = (f) => { const [x, y] = cold(); let n = 0, mx = 0, t = null, q; for (; n < 3000;) { const a = pn(); q = f(x + '_' + y, x, y); const d = pn() - a; n++; if (d > mx) mx = d; if (q) t = q; if (q && !q.pending) break; } return { n, mx: r1(mx), t }; };
      const O = settle((k, x, y) => _buildFlowTex(null, x, y)), N = settle((k, x, y) => _flowTexStep(k, x, y)); let bad = 0; for (let i = 0; i < O.t.msk.length; i++) if (O.t.msk[i] !== N.t.msk[i] || O.t.lin[i] !== N.t.lin[i]) bad++;
      o.flowBad = bad; o.flowOld = [O.n, O.mx]; o.flowNew = [N.n, N.mx]; o.wet = O.t.msk.filter((v, i) => (i & 3) === 3 && v).length; _wfCache.key = null; }
    return o;
  };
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
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const inst = async () => { await pg.addScriptTag({ path: path.join(__dirname, '..', '..', 'scripts', 'fixture-t2348-old-field.js') }); await pg.evaluate(install); };
  let once = false; const enter = async () => {
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.evaluate(() => { window.__fw = []; const n = typeof _flowTexStep === 'function' ? '_flowTexStep' : '_buildFlowTex', f = window[n]; window[n] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { __fw.push(+(performance.now() - a).toFixed(1)); } }; }); await pg.fill('#name', 't2348'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await sleep(4000); if (once) await inst(); once = true; };
  await enter();
  const first = await pg.evaluate(() => ({ frames: __fw.length, max: Math.max(...__fw), ms: __fw.slice(0, 12), sum1: window.__wfFirstMs })); console.log('첫 접속 무늬 굽기', JSON.stringify(first));
  await inst(); const S = await pg.evaluate(sites), R = { day: D, first, rows: [] }, say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m); let bad = 0;
  for (const [site, p] of Object.entries(S)) {
    if (ONLY.length && !ONLY.some((o) => site.replace(/ /g, '').startsWith(o))) continue;
    // 앞 자리에서 페이지를 수십 초 붙들어 연결이 끊겼을 수 있다 — 닿았는지 보고, 안 닿으면 새로 들어온다
    const go = async () => { for (let i = 0; i < 6; i++) { try { await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 95, thirst: 95, cold: 0 }); await say({ type: 'teleport_debug', x: p[0] * 32 + 16, y: p[1] * 32 + 16 }); } catch (e) {} await sleep(3000);
      const d = await pg.evaluate((p) => { const c = conns.get(primaryZoneId); return c && c.meta ? Math.hypot(myAbsRender.x - (c.meta.worldOffsetX || 0) - p[0] * 32, myAbsRender.y - (c.meta.worldOffsetY || 0) - p[1] * 32) : 1e9; }, p); if (d < 200) return true; } return false; };
    if (!(await go())) { await enter(); if (!(await go())) { console.log(site, '못 닿음'); bad++; continue; } }
    await sleep(2500); await pg.evaluate(fillSeen);
    const r = await pg.evaluate(() => __t2348()); if (process.argv.includes('--shots')) fs.writeFileSync(OUTF.replace('.json', '-' + site.replace(/ /g, '') + '.png'), Buffer.from(r.png.split(',')[1], 'base64')); delete r.png;
    R.rows.push({ site, ...r }); if (r.same || r.self || r.fieldBad || r.orderBad || r.flowBad) bad++; console.log(site, JSON.stringify(r)); fs.writeFileSync(OUTF, JSON.stringify(R));
  }
  R.bad = bad; console.log('어긋난 자리', bad, '쪽 오류', [...new Set(errs)]); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
