#!/usr/bin/env node
// [T2348] 걷는 동안 한 번씩 멎는 프레임 — 산 마을 · 숲 마을에서 산 쪽(처음 보는 땅)으로 2분 걷기 + 물가 도착. 프레임마다 길이 · 임자 함수(제 몫 ms) · 두 자리(`_mt3Field` · `_buildFlowTex`) 몫.
//   클라 맨 위 함수를 다 감싼다(T2331 `sweepprobe` 의 감싸기 · 잘고 잦은 함수는 뺀다). 걸음은 진짜 자판 — 막히면(1초에 한 칸 못 감) 방향을 돌린다.
// 쓰는 법: bash run.sh <이름> walkprobe.js <세계 db> <날> [--root <나무>] [--walk 120] [--only 자리,자리] [--allzones]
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
const NAMES = []; { const d = path.join(ROOT, 'public', 'client'); for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.js'))) fs.readFileSync(path.join(d, f), 'utf8').split('\n').forEach((s) => { const m = /^ {0,2}function (\w+)\(/.exec(s); if (m) NAMES.push(m[1]); }); }

function install(NAMES) {
  const S = window.__pr = { F: [], cur: {}, call: {}, st: [], orig: {}, r: {}, on: false };
  for (const n of NAMES) {
    const f = window[n]; if (typeof f !== 'function' || S.orig[n] || /^(_mt3RockCell0?|_mtRockAt0?|isRockAtAbs|_t947Maybe|t947On|t926On|_cellBkPut|_cellHash|clientFindZoneAt|isWaterAtAbs|_flowAtCell|_mt3Tile|_mt3CellNoise|_mtIsCut|w2i)$/.test(n)) continue;   // 칸마다 부르는 잔 함수는 안 감싼다(감싸면 높이장 ms 가 부푼다)
    const r = S.r[n] = { n: 0, ms: 0 }, st = S.st;
    const w = function () { const e = { c: 0 }; st.push(e); const a = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - a; st.pop(); if (st.length) st[st.length - 1].c += d; r.n++; r.ms += d; const s = d - e.c; if (s > 0.2) S.cur[n] = (S.cur[n] || 0) + s; if (n === '_mt3Field' || n === '_buildFlowTex' || n === '_flowTexStep' || n === '_mt3FieldTiles') { const c = S.call[n] || (S.call[n] = []); c.push(+d.toFixed(1)); S['f' + n] = (S['f' + n] || 0) + d; } } };
    Object.assign(w, f); try { window[n] = w; if (window[n] === w) S.orig[n] = f; } catch (e) {}
  }
  S.prune = () => { let k0 = 0; for (const k in S.r) { const r = S.r[k]; if (r.n > 3000 && r.ms / r.n < 0.03) { window[k] = S.orig[k]; delete S.r[k]; k0++; } else { r.n = 0; r.ms = 0; } } return k0; };
  let p = performance.now();
  const tick = () => { const n = performance.now(), dt = n - p; p = n;
    if (S.on) { const top = dt > 50 ? Object.entries(S.cur).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, +v.toFixed(0)]) : null; S.F.push([+dt.toFixed(1), +((S.f_mt3Field || 0) + (S.f_mt3FieldTiles || 0)).toFixed(1), +((S.f_buildFlowTex || 0) + (S.f_flowTexStep || 0)).toFixed(1), top]); }
    S.cur = {}; S.f_mt3Field = S.f_buildFlowTex = S.f_flowTexStep = S.f_mt3FieldTiles = 0; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  S.reset = () => { S.F = []; S.call = {}; S.on = true; };
  S.take = () => { S.on = false; const o = { F: S.F, call: S.call }; S.F = []; S.call = {}; return o; };
  return Object.keys(S.orig).length;
}
function sites() {   // 존 좌표 — 마을 둘(문 앞) · 강가 셋 · 어촌 물가
  const c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0, Z = zonesMeta[primaryZoneId], NX = Math.floor(Z.zoneWidth / 32), NY = Math.floor(Z.zoneHeight / 32);
  const A = (x, y) => [ox + x * 32 + 16, oy + y * 32 + 16], wat = (x, y) => isWaterAtAbs(...A(x, y)), bad = (x, y) => isTerrainBlockedAtAbs(...A(x, y)), rock = (x, y) => isRockAtAbs(...A(x, y));
  const V = c.simVillages, o = {}, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const near = (x, y) => { for (let r = 0; r < 12; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!bad(x + a, y + b)) return [x + a, y + b]; return [x, y]; };
  const D8 = [[1, 1, 'D,S'], [1, -1, 'D,W'], [-1, 1, 'A,S'], [-1, -1, 'A,W'], [1, 0, 'D'], [-1, 0, 'A'], [0, 1, 'S'], [0, -1, 'W']];
  for (const [nm, vn] of [['숲 마을 걷기', '임업1'], ['산 마을 걷기', '광산4']]) { const v = V.find((q) => q.name === vn) || V[0], p = near(v.cx, v.cy + 2); let R = [0, 0, 0, 0], best = null;
    // 산이 가장 많은 쪽으로(화면 방향 → 세계 방향: 오른쪽 = +x−y · 아래 = +x+y)
    for (const [sx, sy, K] of D8) { const wx = sx + sy, wy = sy - sx, L = Math.hypot(wx, wy); let n = 0; for (let d = 25; d < 75; d += 2) for (let s = -20; s <= 20; s += 4) if (rock(Math.round(p[0] + (wx * d - wy * s) / L), Math.round(p[1] + (wy * d + wx * s) / L))) n++; if (!best || n > best[0]) best = [n, K]; }
    o[nm] = { p, dir: best[1], rock: best[0] }; }
  let s = 11; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let k = 0;
  for (let i = 0; i < 90000 && k < 3; i++) { const x = 80 + Math.floor(rnd() * (NX - 160)), y = 80 + Math.floor(rnd() * (NY - 160)); if (!wat(x, y)) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (e) o['물가 도착 ' + (++k)] = { p: [x + e[0], y + e[1]], dir: 'D' }; }
  const S = [...(waterTilesByZone[primaryZoneId] || [])]; for (let i = 0; i < 60000 && S.length && !o['바닷가 도착']; i++) { const [x, y] = S[Math.floor(rnd() * S.length)].split('_').map(Number); if (x < 12 || y < 12 || x > NX - 12 || y > NY - 12) continue; const e = N4.find(([a, b]) => !bad(x + a, y + b)); if (e) o['바닷가 도착'] = { p: [x + e[0], y + e[1]], dir: 'S' }; }
  return o;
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
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2348'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await sleep(4000); const S = await pg.evaluate(sites); console.log(JSON.stringify(S));
  console.log('감쌈', await pg.evaluate(install, NAMES)); for (let i = 0; i < 3; i++) { await sleep(3000); console.log('뺌', await pg.evaluate(() => __pr.prune())); }
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m), at = () => pg.evaluate(() => [myAbsPredicted.x, myAbsPredicted.y]), R = { day: D, root: ROOT, rows: [] };
  const ALL = ['D', 'D,S', 'S', 'A,S', 'A', 'A,W', 'W', 'D,W'];
  const press = async (k, dn) => { for (const q of k.split(',')) await (dn ? pg.keyboard.down('Key' + q) : pg.keyboard.up('Key' + q)); };
  const sum = (F, call) => { const o = F.filter((f) => f[0] > 50), T = {}; for (const f of o) if (f[3] && f[3][0]) { const t = T[f[3][0][0]] || (T[f[3][0][0]] = { n: 0, max: 0 }); t.n++; t.max = Math.max(t.max, f[3][0][1]); }
    return { frames: F.length, p50: F.map((f) => f[0]).sort((a, b) => a - b)[F.length >> 1], over50: o.length, max: Math.max(...F.map((f) => f[0])), fieldOver50: F.filter((f) => f[1] > 50).length, fieldMax: Math.max(...F.map((f) => f[1])), flowOver50: F.filter((f) => f[2] > 50).length, flowMax: Math.max(...F.map((f) => f[2])), fieldCalls: (call._mt3Field || []).length, flowCalls: (call._buildFlowTex || []).length, owner: Object.entries(T).sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, v]) => `${k} ${v.n}(${v.max})`), worst: F.map((f, i) => [i, ...f]).sort((a, b) => b[1] - a[1]).slice(0, 6) }; };
  for (const [site, q] of Object.entries(S)) {
    if (ONLY.length && !ONLY.some((o) => site.startsWith(o))) continue;
    await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 95, thirst: 95, cold: 0 });
    await pg.evaluate(() => __pr.reset()); await say({ type: 'teleport_debug', x: q.p[0] * 32 + 16, y: q.p[1] * 32 + 16 }); await sleep(8000);
    { const t = await pg.evaluate(() => __pr.take()), s = sum(t.F, t.call); R.rows.push({ site, ph: '도착', s, call: t.call }); console.log(site, '도착', JSON.stringify(s)); }
    const secs = site.includes('걷기') ? WALK : 15; let k = q.dir, p = await at(), len = 0, turn = 0; const home = q.dir;
    await pg.evaluate(() => __pr.reset()); await press(k, 1);
    for (let t = 0; t < secs; t++) { await sleep(1000); const n = await at(), d = Math.hypot(n[0] - p[0], n[1] - p[1]); len += d; p = n; if (t % 30 === 29) await say({ type: '__e2e_body', hp: 100, quiet: true, hunger: 95, thirst: 95, cold: 0 });
      let k2 = k; if (d < 32) { turn++; k2 = ALL[(ALL.indexOf(k) + (turn % 5 === 4 ? 3 : 1)) % 8]; } else if (k !== home && t % 6 === 5) k2 = home; if (k2 !== k) { await press(k, 0); k = k2; await press(k, 1); } }
    await press(k, 0); const t = await pg.evaluate(() => __pr.take()), s = sum(t.F, t.call); s.cells = Math.round(len / 32); R.rows.push({ site, ph: '걷기', s, call: t.call }); console.log(site, '걷기', JSON.stringify(s)); fs.writeFileSync(OUTF, JSON.stringify(R));
  }
  R.errs = [...new Set(errs)]; console.log('쪽 오류', R.errs); fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
