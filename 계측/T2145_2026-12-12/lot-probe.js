#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2145 가르기 · 제품 무변) 쥔 날고기 로트가 벽시계를 밀어도 안 상하는 까닭 — 서버 쪽 로트 날것을 걸음마다
//   새 세계(기본 env) · 봇이 `__e2e_give` 로 날고기 · 익힌 고기 한 덩이 → 벽시계를 0.1날씩 열 번 밂(clock-jump) → 걸음마다 `__e2e_lots`(서버 로트 k · d · e · t · 로트 시계 · 펼침) + 인벤 전문 펼침
// 쓰는 법: node 계측/T2145_2026-12-12/lot-probe.js <출력 폴더> <팔 이름> <포트 바탕>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'on', PBASE = +process.argv[4] || 42430;
const D = 24 * 60000, JF = path.join(OUT, 'jump.txt'), CJ = path.join(ROOT, 'scripts', 'clock-jump.js');
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(JF, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(100); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
const wipe = () => { for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} } };
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, PBASE)], ZP = CP + 1;
const procs = []; let bootN = 0;
const PIN = path.join(__dirname, '..', 'T2133_2026-12-12', 'shift-pin.cjs');
function boot(file, env, shift) {
  const e = Object.assign({}, process.env, env, { T2104_JUMP_FILE: JF, T2133_SHIFT_MS: String(shift || 0), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + PIN + ' --require ' + CJ).trim() });
  if (ARM === 'off') e.T2133_ONE_CALENDAR = '0'; else delete e.T2133_ONE_CALENDAR;
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando', E2E_GIVE: '1' };
const rec = { arm: ARM, seasons: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2145', password: 'pw2145pw', color: '#205aa0' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, inv: null, invN: 0, probe: null, hp: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'inventory') { C.inv = m; C.invN++; }
      else if (m.type === '__e2e_t2133') C.probe = m;
      else if (m.type === '__e2e_lots') C.lots = m;
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function stopAll(c, z) { z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); c.kill('SIGTERM'); await new Promise((r) => c.exitCode != null ? r() : c.on('exit', r)); }
async function invNow(C, items) { const n0 = C.invN; send(C, { type: '__e2e_give', items: items || {} }); await waitFor(() => C.invN > n0, 8000); return C.inv; }


const rec2 = { rows: [] };
async function lotsNow(C, item) { C.lots = null; send(C, { type: '__e2e_lots', item }); await waitFor(() => C.lots, 8000); return C.lots; }
(async () => {
  wipe(); fs.writeFileSync(JF, '0');
  const c = boot('central.js', CENV, 0); const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  const z = boot('zone.js', ZENV, 0); const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  await sleep(3000); const C = await connect();
  await invNow(C, { meat_raw: 1, meat_cooked: 1 });
  const t0 = Date.now();
  for (let i = 0; i <= 10; i++) {
    if (i) { fs.writeFileSync(JF, String(Math.round(i * 0.1 * D))); await sleep(1500); }
    const s0 = Date.now(); const inv = await invNow(C); const invMs = Date.now() - s0;
    const L = await lotsNow(C, 'meat_raw'); const L2 = await lotsNow(C, 'meat_cooked');
    const row = { i, jumpDays: +(i * 0.1).toFixed(1), wallS: Math.round((Date.now() - t0) / 1000), invMs, invLots: inv && inv.lots && inv.lots.meat_raw, raw: L && L.raw, view: L && L.view, zoneMs: L && L.zoneMs, lotMs: L && L.lotMs, zoneDay: L && L.zoneDay, cookedView: L2 && L2.view };
    rec2.rows.push(row); fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(rec2, null, 1));
    console.log(JSON.stringify({ i, invMs, zoneDay: row.zoneDay, zoneMs: row.zoneMs, lotMs: row.lotMs, raw: row.raw, view: row.view, invLots: row.invLots }));
  }
  close(C); await sleep(800); await stopAll(c, z); console.log('RC=0'); process.exit(0);
})().catch((e) => { rec2.err = String(e && e.stack || e); fs.writeFileSync(path.join(OUT, 'probe.json'), JSON.stringify(rec2, null, 1)); console.error(e); process.exit(1); });
