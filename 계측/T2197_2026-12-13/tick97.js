#!/usr/bin/env node
// (@regress 없음 · T2197 · 값 무변) 로컬 꼴 실제 시계 판 — T1879 live-d100b 저장본(하루 24분 · 몸 상한 없음 · 집 · 침상 켬)을 /dev/shm 에서 띄우고
//   손님 하나를 숲 마을(임업1)에 세워 오가게 한 채 MIN 분 동안 존 막힘(50 ms 넘음)을 센다. 군락 켬/끔은 부르는 쪽 env(T450_WILD_GROVES).
//   쓰는 법: [T450_WILD_GROVES=1] T2197_MIN=20 node 계측/T2197_2026-12-13/tick97.js <live-d100b ck 폴더> <출력 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const CK = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2197_MIN || 20), VIL = process.env.T2197_VIL || '임업1';
const SHM = fs.mkdtempSync('/dev/shm/t2197-'); const ZDB = path.join(SHM, 'z.db'), CDB = path.join(SHM, 'c.db');
for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(path.join(CK, 'w.db' + s), ZDB + s); } catch (e) {} }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = []; process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(SHM, { recursive: true, force: true }); } catch (e) {} });
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
const LAG = path.join(OUT, 'lag.jsonl'); try { fs.unlinkSync(LAG); } catch (e) {}
(async () => {
  const rec = { on: process.env.T450_WILD_GROVES === '1', min: MIN, vil: VIL };
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }); await FB.waitUp(c, /central server up on/, { name: 'central' });
  const tb = Date.now();
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: '0',
    VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T315_MAPBEDS: '1', T627_TRIP_DAY: '1', T941_BATTLE_DAY: '1', T1013_BAND_DAY: '1', T990_ECON_DAY: '1',
    NODE_OPTIONS: `--require ${path.join(__dirname, 'lag97.cjs')}`, T2197_LAG: LAG });
  const zr = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 1200000 }); if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  rec.bootS = Math.round((Date.now() - tb) / 1000);
  let info = null; for (let i = 0; i < 120; i++) { try { info = await (await fetch('http://localhost:3020/startinfo')).json(); if (info && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const V = info.villages.find((v) => v.name === VIL);
  const ws = new WebSocket(`ws://localhost:3020/?${new URLSearchParams({ name: '자봇', start_vid: String(V.vid) })}`, { maxPayload: 1 << 30 });
  const res = new Map(); let me = null, pid = null, seq = 0;
  ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
    if (m.type === 'welcome') { pid = m.pid; for (const r of m.resources || []) res.set(r.id, r.type); }
    else if (m.type === 'resources_spawn') for (const r of m.resources || []) res.set(r.id, r.type);
    else if (m.type === 'resource_spawn') { const r = m.resource || m; res.set(r.id, r.type); }
    else if (m.type === 'tick') for (const e of m.players || []) if (e.pid === pid) me = e; });
  await new Promise((r) => ws.on('open', r)); await sleep(3000);
  const send = (o) => { try { ws.send(JSON.stringify(o)); } catch (e) {} };
  const rd = () => (fs.existsSync(LAG) ? fs.readFileSync(LAG, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).filter((o) => o.pid === z.pid && o.main) : []); const lag0 = rd().pop() || null; rec.zonePid = z.pid; rec.lagAtJoin = lag0;
  const t0 = Date.now(); let dir = 1, k = 0;
  while (Date.now() - t0 < MIN * 60000) { send({ type: 'input', seq: ++seq, vx: dir, vy: 0.3 * Math.sin(k / 40) }); await sleep(33); if (++k % 300 === 0) dir = -dir; if (k % 30 === 0) send({ type: 'ping' }); }
  send({ type: 'input', seq: ++seq, vx: 0, vy: 0 });
  await sleep(61000);
  const L = rd(); const end = L[L.length - 1]; rec.others = [...new Set(fs.readFileSync(LAG, 'utf8').trim().split('\n').map((l) => { try { const o = JSON.parse(l); return o.pid !== z.pid ? o.pid + ':' + o.argv : null; } catch (e) { return null; } }).filter(Boolean))];
  rec.lagEnd = end; rec.window = lag0 ? { n50: end.n50 - lag0.n50, n100: end.n100 - lag0.n100, n500: end.n500 - lag0.n500, sec: end.s - lag0.s } : null;
  rec.seen = [...res.values()].reduce((o, t) => (o[t] = (o[t] | 0) + 1, o), {});
  fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1)); console.log('DONE', JSON.stringify(rec.window), JSON.stringify(rec.seen)); process.exit(0);
})().catch((e) => { console.log('ERR', e && e.stack || e); process.exit(1); });
