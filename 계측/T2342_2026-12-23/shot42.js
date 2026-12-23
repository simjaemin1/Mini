#!/usr/bin/env node
// (@regress 없음 — T2342 그림 · 제품 글자 0) 몸 세계 체크포인트(가을)를 실제 시계 · 낮으로 띄우고, 덤불 많은 마을 둘레에 손님을 세워 한 장 찍는다.
//   node shot42.js --base <w.db 사본> --day 269 --out <폴더> [--min 4] [--from 10] · --at auto = 빈손 칸 셋 [--cport 3010 --zport 3020]
//   곁에 적는 것: 덤불 44 px 안에 선 마을 사람 수(표본 5초마다) · 존 바깥에서 본 수(화면이 받은 몸 · 덤불 자리)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = process.env.SHOT_ROOT || path.join(__dirname, '..', '..');   // 고치기 전 나무로도 찍어 견줌
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = +arg('--cport', '3010'), ZPORT = +arg('--zport', '3020'), D = +arg('--day', '269'), OUT = arg('--out'), MIN = +arg('--min', '4'), TAG = arg('--tag', 'on');
const HZ = C.ZONES.hanbando, DAY = C.WORLD.dayLengthMs, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(path.join(OUT, path.basename(file) + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const now0 = Date.now(), shift = Math.round((((0.2 - C.localPhase(XC, now0)) % 1) + 1) % 1 * DAY), nowS = now0 + shift, epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), PICK42: path.join(OUT, 'pick.txt'), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')} -r ${path.join(__dirname, 'pick-hook.cjs')} --max-old-space-size=8192` };
  const ZDB = arg('--base'), CDB = path.join(OUT, 'c.db'); for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(CDB + s); } catch (e) {} }
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    T577_BODY: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage(); pg.on('dialog', (d) => d.accept().catch(() => {}));
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2342'); await sleep(1500);
  await (await pg.$('#enter')).click(); const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  //   뜬 세계는 체크포인트의 날 머리(자정)에서 이어진다 — 하늘이 --from 시(낮)가 될 때까지 기다린다(실제 1초 = 게임 1분)
  for (const H = +arg('--from', '10'); ;) { const h = await pg.evaluate(() => parseInt(gameTimeString(), 10)); if (h >= H && h < 17) break; await sleep(5000); }
  //   --at auto = 빈손으로 당긴 번이 가장 많은 칸 셋(서로 30칸 넘게 떨어진 것 — 고치기 전 나무에서 고른다)
  let at = arg('--at'); if (at === 'auto') { const m = new Map(); for (const l of fs.readFileSync(path.join(OUT, 'pick.txt'), 'utf8').trim().split('\n')) { const [k, x, y] = l.split(' ').map(Number); if (!k) m.set(x + ',' + y, (m.get(x + ',' + y) || 0) + 1); }
    const T = []; for (const [k, n] of [...m].sort((a, b) => b[1] - a[1])) { const [x, y] = k.split(',').map(Number); if (T.every((t) => Math.hypot(t[0] - x, t[1] - y) > 30)) T.push([x, y, n]); if (T.length === 3) break; }
    at = T.map((t, i) => `칸${i + 1},${t[0] * 32 + 16},${t[1] * 32 + 16}`).join(';'); console.log('빈손 칸', JSON.stringify(T), '--at', JSON.stringify(at)); }
  const vils = at.split(';').map((s) => { const [n, x, y] = s.split(','); return { n, x: +x, y: +y }; });   // 이름,존 px x,y
  const look = () => pg.evaluate(() => { const c = conns.get(primaryZoneId), B = [], P = [];
    for (const r of c.resources.values()) if (r && r.type === 'berry_bush') B.push([r.x, r.y, r.bsOff ? 1 : 0]);
    for (const p of c.others.values()) if (p && p.simJob) P.push([p.x, p.y]);
    let near = 0, nearOff = 0; for (const p of P) { const b = B.find((b) => Math.hypot(b[0] - p[0], b[1] - p[1]) < 44); if (b) { near++; if (b[2]) nearOff++; } }
    return { npc: P.length, bush: B.length, near, nearOff, sky: gameTimeString() }; });
  const R = [];
  for (const v of vils) {
    for (const [dx, dy] of [[-300, -200], [300, 200], [0, 0]]) { await pg.evaluate((m) => window.__sendPrimary(m), { type: 'teleport_debug', x: v.x + dx, y: v.y + dy }); await sleep(2500); }
    const rows = []; const n = Math.max(4, Math.round(MIN * 60 / 5 / vils.length)); for (let i = 0; i < n; i++) { rows.push(await look()); await sleep(5000); }
    await pg.screenshot({ path: path.join(OUT, `${TAG}-${v.n}.png`), timeout: 30000 }); R.push({ v: v.n, rows });
    console.log(v.n, JSON.stringify(rows[0]), '·', JSON.stringify(rows[rows.length - 1]), '· 덤불 곁 몸 합', rows.reduce((a, r) => a + r.near, 0), '/ 표본', rows.length);
  }
  fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(R)); await br.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
