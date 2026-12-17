#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2133 봇 판 · 제품 무변) 실제 접속 길(central + 존 · 계정 이름/비밀번호 소켓 · 새 세계 · 하루 길이 기본 24분 · worldEpoch 0)
//   팔: off(손잡이 없음) · on(`T2133_ONE_CALENDAR=1`). 봇: 빈 들로 걸음 → ⓐ 날 0: 화면 달력 · 판정 재료(`__e2e_t2133`) · 상추 심기
//   → ⓑ 켠 채 벽시계 +30날(깸 날 뜀 T2120) → ⓒ 우아하게 끄고 같은 벽시계로 다시 띄움 → ⓓ 켠 채 벽시계를 화면 12월까지(+280날 더) · 자리 옮겨 상추 심기
// 쓰는 법: node 계측/T2133_2026-12-12/cal-bot.js <출력 폴더> <off|on> <포트 바탕>
// ★덧 판(addon-bot.js): 끔 새 세계에서 화면 12월(+280날 · 존 자로는 가을)에 상추 · 보리를 심고 끔 → 그 DB 를 끔 · 켬 두 팔로 다시 띄워 +40 · +100 · +140날 뒤 밭 칸 · 거둠
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'off', PBASE = +process.argv[4] || 42230, SRC = process.argv[5] || null;
const D = 24 * 60000, JF = path.join(OUT, 'jump.txt'), CJ = path.join(ROOT, 'scripts', 'clock-jump.js');
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(JF, '0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (SRC) for (const [a, b] of [['c.db', CDB], ['z.db', ZDB]]) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(path.join(SRC, a) + s, b + s); } catch (e) {} }
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, PBASE)], ZP = CP + 1;
const procs = []; let bootN = 0;
const PIN = path.join(__dirname, 'shift-pin.cjs');
function boot(file, env, shift) {
  const e = Object.assign({}, process.env, env, { T2104_JUMP_FILE: JF, T2133_SHIFT_MS: String(shift || 0), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + PIN + ' --require ' + CJ).trim() });
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const INV = 'seed_lettuce:6,seed_barley:6';
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
  ZONE_TEST_INV: INV, E2E_GIVE: '1', ...(ARM === 'on' ? { T2133_ONE_CALENDAR: '1' } : {}) };
const rec = { arm: ARM, rows: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2133', password: 'pw2133pw', color: '#205aa0' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, me: null, notices: [], W: null, probe: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; C.W = { calendar: m.calendar }; clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === '__e2e_t2133') C.probe = m;
      else if (m.type === 'sim_village_day' && m.calendar) C.W = Object.assign({}, C.W, { calendar: m.calendar });
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function walk(C, TX, TY) {
  let q = 0;
  for (let leg = 0; leg < 8; leg++) {
    const d = Math.hypot(TX - C.me.x, TY - C.me.y); if (d < 40) break;
    const n = Math.min(450, Math.ceil(d / (64 / 30 * 0.4)));
    for (let i = 0; i < n; i++) { send(C, { type: 'input', seq: ++q, vx: (TX - C.me.x) / d, vy: (TY - C.me.y) / d }); await sleep(1000 / 30); }
    for (let i = 0; i < 20; i++) { send(C, { type: 'input', seq: ++q, vx: 0, vy: 0 }); await sleep(1000 / 30); }
    await sleep(800); close(C); await sleep(2500); C = await connect();
  }
  return C;
}
async function probe(C, name, plant) {
  C.probe = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.probe, 8000);
  let planted = null;
  if (plant) { const n0 = C.notices.length; send(C, { type: 'plant', crop: 'lettuce' }); await waitFor(() => C.notices.length > n0, 8000); await sleep(800); planted = C.notices.slice(n0).slice(0, 3); }
  const p = C.probe || {}, cal = (p.hud || (C.W && C.W.calendar) || {});
  const row = { name, hud: cal.label || null, hudSeason: cal.season || null, zoneDay: p.zoneDay, econDay: p.econDay, off: p.off, cropSeason: p.cropSeason, sowLettuce: p.sowLettuce,
    coldSeason: p.coldSeason, seasonCold: p.seasonCold, spoilDayExp: p.spoilDayExp, planted };
  rec.rows.push(row); save(); console.log(JSON.stringify(row)); return row;
}
const { DatabaseSync } = require('node:sqlite');
const fields = () => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare("SELECT data FROM buildings WHERE type = 'farmland'").all().map((r) => { let x = {}; try { x = JSON.parse(r.data || '{}'); } catch (e) {} return x; }).filter((x) => x.crop).map((x) => ({ crop: x.crop, p: x.plantedDay, ready: x.ready, st: x.farmStage, q: x.q, w: x.w })); } finally { d.close(); } };
async function harvest(C, name) { const n0 = C.notices.length; send(C, { type: 'harvest', confirm: false }); await waitFor(() => C.notices.length > n0, 8000); await sleep(800); const r = { name, notices: C.notices.slice(n0).slice(0, 3) }; rec.rows.push(r); save(); console.log(JSON.stringify(r)); }
async function stopAll(c, z) { z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); c.kill('SIGTERM'); await new Promise((r) => c.exitCode != null ? r() : c.on('exit', r)); }
(async () => {
  if (!SRC) {   // 끔 새 세계 — 화면 12월(+280날)에 심고 끔
    let c = boot('central.js', CENV, 280 * D); let cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
    let z = boot('zone.js', ZENV, 280 * D); let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
    await sleep(3000); let C = await connect(); C = await walk(C, 31280, 60976);
    await probe(C, '심기 앞', false);
    for (const [crop, dx] of [['lettuce', 0], ['barley', 96]]) { if (dx) C = await walk(C, C.me.x + dx, C.me.y); const n0 = C.notices.length; send(C, { type: 'plant', crop }); await waitFor(() => C.notices.length > n0, 8000); await sleep(800); rec.rows.push({ name: '심기 ' + crop, notices: C.notices.slice(n0).slice(0, 2) }); }
    C = await walk(C, C.me.x - 96, C.me.y); rec.me = C.me;
    close(C); await sleep(1500); await stopAll(c, z); rec.fields0 = fields(); save(); console.log(JSON.stringify(rec.fields0)); console.log('RC=0'); process.exit(0);
  }
  // 그 DB 를 이 팔(끔 · 켬)로 다시 띄움 — 벽시계는 심은 때 그대로 시작
  let c = boot('central.js', CENV, 280 * D); await FB.waitUp(c, /central server up on/, { name: 'central' });
  let z = boot('zone.js', ZENV, 280 * D); await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); await sleep(5000);
  let C = await connect(); rec.fieldsA = fields();
  const spots = (() => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare("SELECT x, y, data FROM buildings WHERE type = 'farmland' AND owner_id = 'botT2133'").all().map((r) => ({ x: r.x + 16, y: r.y + 16, crop: (JSON.parse(r.data || '{}').crop) })); } finally { d.close(); } })();
  rec.spots = spots; save();
  for (const k of [0, 40, 100, 140]) { if (k) { fs.writeFileSync(JF, String(k * D)); await sleep(20000); close(C); await sleep(1000); C = await connect(); }
    for (const sp of spots) { C = await walk(C, sp.x, sp.y + 40); await sleep(2000); await harvest(C, '+' + k + ' ' + sp.crop + ' 거둠'); }
    const r = await probe(C, '+' + k + '날', false); r.fields = fields(); save(); }
  close(C); await stopAll(c, z); rec.fieldsEnd = fields(); save(); console.log('RC=0'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
