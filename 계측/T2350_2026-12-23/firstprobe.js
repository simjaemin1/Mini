#!/usr/bin/env node
// [T2350] 산을 처음 그릴 때 — 산 GL 문맥의 부름마다 ms · 프레임마다 묶음. `--split` 이면 단계 뒤마다 1화소를 읽어(밀린 일을 거기서 치르게) 어느 단계의 몫인지 가른다.
// 쓰는 법: bash run.sh <이름> firstprobe.js <세계 db> <날> [--root <나무>] [--split] [--only 숲,산]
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

const SPLIT = process.argv.includes('--split');
function hook(SPLIT) {
  const S = window.__fp = { ev: [], fr: 0, t0: performance.now() };
  let p0 = performance.now(); S.dt = {}; const tick = () => { const n = performance.now(); S.dt[S.fr] = +(n - p0).toFixed(1); p0 = n; S.fr++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const g0 = HTMLCanvasElement.prototype.getContext; let made = 0;
  HTMLCanvasElement.prototype.getContext = function (k, o) {
    const gl = g0.apply(this, arguments); if (!gl || !/webgl/.test(k) || gl.__fp) return gl; gl.__fp = 1;
    const id = this.width === 128 && this.height === 128 && o && o.premultipliedAlpha === false && o.depth === false ? 'mt' : 'gl' + (++made);
    const px = new Uint8Array(4), names = ['compileShader', 'getShaderParameter', 'linkProgram', 'getProgramParameter', 'texImage2D', 'generateMipmap', 'bufferData', 'drawArrays', 'readPixels', 'clear', 'getAttribLocation', 'getUniformLocation'];
    if (id === 'mt') S.ev.push([S.fr, 'getContext', 0, '', performance.now() - S.t0]);
    for (const n of names) { const f = gl[n].bind(gl); gl[n] = function (...a) { const t = performance.now(), r = f(...a), d = performance.now() - t; let e = 0;
      if (SPLIT && id === 'mt' && /texImage2D|generateMipmap|linkProgram|drawArrays|compileShader/.test(n)) { const q = performance.now(); rp(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); e = performance.now() - q; }
      if (id === 'mt' ? (d + e > 0.3 || n === 'readPixels') : d + e > 5) S.ev.push([S.fr, id + '.' + n, +(d + e).toFixed(1), n === 'readPixels' ? a[2] + 'x' + a[3] : '', +(t - S.t0).toFixed(0)]); return r; }; if (n === 'readPixels') var rp = f; }
    return gl; };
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
  await pg.addInitScript(hook, SPLIT);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2350'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패'); await sleep(4000);
  const show = async (nm) => { const dt = await pg.evaluate(() => { const d = __fp.dt; __fp.dt = {}; return d; }), long = Object.entries(dt).sort((a, b) => b[1] - a[1]).slice(0, 5); console.log('== ' + nm + ' 가장 긴 프레임', long.map((q) => q[0] + ':' + q[1]).join(' ')); const ev = await pg.evaluate(() => { const e = __fp.ev; __fp.ev = []; return e; }), F = {}; for (const e of ev) (F[e[0]] || (F[e[0]] = [])).push(e);
    console.log('==', nm, '부름', ev.length); const rows = Object.entries(F).map(([f, q]) => [f, q.reduce((a, b) => a + b[2], 0), q]); const top = rows.slice(0, 2).concat([...rows].sort((a, b) => b[1] - a[1]).slice(0, 4));
    for (const [f, m, q] of top) console.log(' 프레임', f, m.toFixed(1), 'ms(프레임 길이', dt[f], ')', q.slice(0, 40).map((e) => e[1] + (e[3] ? '(' + e[3] + ')' : '') + ' ' + e[2]).join(' · ')); return ev; };
  const R = {}; R.enter = await show('접속');
  const V = await pg.evaluate(() => conns.get(primaryZoneId).simVillages.map((v) => [v.name, v.cx, v.cy]));
  for (const nm of ['임업1', '광산4']) { const v = V.find((q) => q[0] === nm); await pg.evaluate((x) => window.__sendPrimary(x), { type: 'teleport_debug', x: v[1] * 32 + 16, y: (v[2] + 2) * 32 + 16 }); await sleep(8000); R[nm] = await show(nm); }
  fs.writeFileSync(OUTF, JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
