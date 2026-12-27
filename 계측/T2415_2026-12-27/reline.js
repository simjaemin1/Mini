#!/usr/bin/env node
// T2415 — 진짜 화면(크로미움)에서 다시 일으키기: 줄을 던짐 → ㉠ 존이 14초 멎음(SIGSTOP · T2409 꼴) ㉡ 화면 소켓만 끊김 → 저절로 다시 붙은 뒤 30초 동안 찌와 입질을 적는다
// 쓰는 법: node reline.js <존 사본의 뿌리 | .> <그림 폴더>   (앞 = git worktree 로 받은 origin/main)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const HERE = path.join(__dirname, '..', '..'), ROOT = path.resolve(process.argv[2] || HERE), SHOT = process.argv[3] || '/tmp/t2415-shots'; fs.mkdirSync(SHOT, { recursive: true });
const FB = require(path.join(HERE, 'scripts', 'fixture-boot')), { ZONES } = require(path.join(HERE, 'server', 'zone-config')), T = require(path.join(HERE, 'server', 'terrain')), F = require(path.join(HERE, 'server', 'fishing'));
T.setZonesMeta && T.setZonesMeta(ZONES);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), Z = 'hanbando', CP = 3010, ZP = 3020, dbs = ['c', 'z'].map((k) => `/tmp/t2415-reline-${process.pid}-${k}.db`), procs = [];
process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} for (const d of dbs) for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(d + s); } catch (e) {} });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.log = ''; p.stdout.on('data', (b) => { p.log += b; }); p.stderr.on('data', () => {}); procs.push(p); return p; };
function spots(n) { const out = []; for (let y = 3000; y < ZONES[Z].zoneHeight && out.length < n; y += 977) for (let x = 3000; x < ZONES[Z].zoneWidth && out.length < n; x += 197) { if (!T.isWaterCellLocal(Z, x, y)) continue; const sp = F.spotAt(T, Z, x, y); if (!sp.water || sp.kind === 'lake') continue;
  for (const [dx, dy] of [[64, 0], [-64, 0], [0, 64], [0, -64]]) if (!T.isWaterCellLocal(Z, x + dx, y + dy) && !T.isRockCellLocal(Z, x + dx, y + dy)) { out.push([x + dx, y + dy]); break; } } return out; }
(async () => {
  const c = boot('central.js', { PORT: String(CP), DB_PATH: dbs[0], PUBLIC_HOST: 'localhost', ENABLED_ZONES: Z }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: String(ZP), ZONE_ID: Z, DB_PATH: dbs[1], CENTRAL_URL: `http://localhost:${CP}`, ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', FISH_WAIT_MIN_MS: '20000', FISH_WAIT_MAX_MS: '20000' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 }); if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const br = await require('playwright').chromium.launch(), pg = await br.newPage({ viewport: { width: 900, height: 640 }, deviceScaleFactor: 2 });
  await pg.goto(`http://localhost:${CP}/`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('#enter'); await sleep(1500); await pg.click('#enter');
  await pg.waitForFunction(() => window.__getMyAbs && window.__getMyAbs(), null, { timeout: 60000 }); await sleep(2500);
  const S = (o) => pg.evaluate((o) => window.__sendPrimary(o), o), st = () => pg.evaluate(() => (window.__fishState ? window.__fishState.state : null)), n = (re) => (z.log.match(re) || []).length;
  await S({ type: '__e2e_give', items: { twig: 4, fiber: 8 } }); await sleep(500); await S({ type: 'craft', recipe: 'crude_rod' }); await sleep(700); await S({ type: 'equip', tool: 'crude_rod' }); await sleep(700);
  const cast = async () => { for (const [x, y] of SP) { await S({ type: 'teleport_debug', x, y }); await sleep(900); await S({ type: 'fish_cast', seen: 1 }); for (let i = 0; i < 10; i++) { await sleep(150); if (await st()) return true; } } return false; }, SP = spots(12);
  for (const [k, name] of [['stall', '존이 14초 멎음'], ['cut', '화면 소켓만 끊김']]) {
    const threw = await cast(), a0 = n(/몸 승계/g), j0 = n(/게스트 접속/g); await sleep(1000);
    if (k === 'stall') { z.kill('SIGSTOP'); await sleep(14000); z.kill('SIGCONT'); } else await pg.evaluate(() => conns.get(primaryZoneId).ws.close());
    for (let i = 0; i < 100 && n(/게스트 접속/g) === j0; i++) await sleep(200); await sleep(4000);
    const right = await st(); await pg.screenshot({ path: path.join(SHOT, `${k}.png`) }); let bite = false; const seen = [];
    for (let i = 0; i < 300; i++) { const s = await st(); if (seen[seen.length - 1] !== s) seen.push(s); if (s === 'bite') bite = true; if (bite && s == null) break; await sleep(100); }
    console.log(`${name} | 던짐 ${threw} · 다시 붙음 ${n(/게스트 접속/g) - j0} · 몸 승계 ${n(/몸 승계/g) - a0} | 붙은 4초 뒤 화면 찌 ${right || '없음'} | 그 뒤 30초 입질 ${bite ? '옴' : '안 옴'} · 찌 ${seen.map((x) => x || '없음').join(' → ')}`);
    await S({ type: 'fish_reel' }); await sleep(2500);
  }
  await br.close(); process.exit(0);
})().catch((e) => { console.error('예외', e); process.exit(1); });
