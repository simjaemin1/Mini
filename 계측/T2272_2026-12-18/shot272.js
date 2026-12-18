#!/usr/bin/env node
// shot272.js <팔 a|b> <outdir> — live-d100b 를 로컬 꼴 존으로 띄워(central + zone · E2E_GIVE) 광산6 회관 곁 둘레를 한 장(같은 시각 못 박음 · 같은 자리 · 큰 창)
//   b = 틀(stump272 · 광산6 80 m 고리 성목을 게임 벤 문으로 그루터기로) · a = 그대로. 안개는 둘레 네 자리를 먼저 다녀와 걷는다.
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = '/dev/shm/t2272w', ARM = process.argv[2], OUT = process.argv[3]; fs.mkdirSync(OUT, { recursive: true });
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), EP = require(path.join(ROOT, 'scripts', 'lib-epoch-pin'));
const C = require(path.join(ROOT, 'server', 'zone-config')); const HZ = C.ZONES.hanbando || Object.values(C.ZONES)[0];
const CPORT = 3010, ZPORT = 3020, TMP = `/dev/shm/t2272/shot-${ARM}`; fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
require('child_process').execSync(`tar -C ${TMP} -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz ck/w.db ck/w.db-wal ck/w.db-shm 2>/dev/null || tar -C ${TMP} -xzf /mnt/project-files/worlds/T1879/live-d100b.tgz ck/w.db`);
const ZDB = `${TMP}/ck/w.db`, CDB = `${TMP}/central.db`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const procs = [];
const boot = (file, env, log) => { const p = spawn(process.execPath, [file], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); const w = fs.createWriteStream(log); p.stdout.pipe(w); p.stderr.pipe(w); procs.push(p); return p; };
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
(async () => {
  const { DatabaseSync } = require('node:sqlite'); const d0 = new DatabaseSync(ZDB, { readOnly: true }); const V = d0.prepare("SELECT id, name, cx, cy FROM villages WHERE name = '광산6'").get(); d0.close();
  const hx = V.cx * 32 + 16, hy = V.cy * 32 + 16;
  const PIN = EP.epochPinEnv(EP.todShift(process.env.TOD || '12.0', HZ.worldOffsetX + hx), '');
  const base = Object.assign({}, process.env); for (const k of Object.keys(base)) if (/^(T\d|VILLAGE_|NODE_OPTIONS|ENABLE_|DB_PATH|PORT$|ZONE_ID|LIVE_OUT)/.test(k)) delete base[k];
  const zenv = Object.assign({}, base, { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`, E2E_GIVE: '1' }, PIN);
  if (ARM === 'b') { zenv.NODE_OPTIONS = (zenv.NODE_OPTIONS ? zenv.NODE_OPTIONS + ' ' : '') + '--require /tmp/t2183/obs83.cjs --require /home/user/t2272/stump272.cjs'; zenv.LIVE_OUT = `${TMP}/live.jsonl`; zenv.T2272_STUMP_V = '광산6'; zenv.T2272_STUMP_OUT = `${OUT}/stump-${ARM}.jsonl`; }
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({}, base, { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN), `${OUT}/central-${ARM}.log`);
  const cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot(path.join(ROOT, 'server', 'zone.js'), zenv, `${OUT}/zone-${ARM}.log`);
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 });
  if (!(await cu).ok || !(await zu).ok) { console.log('기동 실패'); process.exit(1); }
  await sleep(ARM === 'b' ? 15000 : 15000);
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 3200, height: 2200 }, deviceScaleFactor: 1 })).newPage();
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', '사진' + ARM);
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { await pg.screenshot({ path: `${OUT}/fail-${ARM}.png` }); console.log('입장 실패'); process.exit(1); }
  await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; if (typeof uiCfg !== 'undefined' && uiCfg) uiCfg.firstLot = false; });
  const tp = async (x, y, ms) => { await pg.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]); await sleep(ms || 3500); };
  for (const [dx, dy] of [[-1500, -1000], [1500, -1000], [1500, 1000], [-1500, 1000], [0, -1400], [0, 1400], [-1700, 0], [1700, 0]]) await tp(hx + dx, hy + dy, 3000);
  await tp(hx + 40, hy + 60, 8000); await pg.keyboard.press('Escape').catch(() => {});
  await pg.screenshot({ path: `${OUT}/광산6_${ARM}.png` });
  const info = await pg.evaluate(() => { const o = {}; try { o.hud = (document.querySelector('#hud') || document.body).innerText.slice(0, 300); } catch (e) {} return o; });
  fs.writeFileSync(`${OUT}/info-${ARM}.json`, JSON.stringify({ V, hx, hy, pin: PIN, info }, null, 1));
  console.log('찍음', ARM); await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
