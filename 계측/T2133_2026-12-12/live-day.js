#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2137 로컬 꼴 하루 · 제품 무변) live-d100b(시드 1020 · 날 100 · 몸 상한 없음 · 집 행위 켬) 를 재민 로컬 꼴로 띄워 실제 시계 하루(24분)
//   팔: on(미설정 = 켬) · off(`T2133_ONE_CALENDAR=0`). 벽시계는 체크포인트 순간(phase-100.json V)에서 이어 흐른다(shift-pin) · 날 뜀 0.
//   잼: 마을 곳간 먹을 것 합 · 사람(존 DB villages) · 존 몸 농부(`npcStep`) 들씨 묻기 · 철 거절(들씨 null) · 거둠 · 새 밭(밭 칸 심은 날 ≥ 시작) · 채집 들씨 · 손님 하나(상추 심기 · 철 · 하루 부패)
// 쓰는 법: node 계측/T2133_2026-12-12/live-day.js <출력 폴더> <on|off> <포트 바탕> <풀린 live-d100b 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { DatabaseSync } = require('node:sqlite');
const KC = require(path.join(ROOT, 'server/kcal'));
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'on', PBASE = +process.argv[4] || 42730, SRC = path.resolve(process.argv[5]);
const RUN_MS = +(process.env.T2137_RUN_MS || 24 * 60000);
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
for (const s of ['', '-wal', '-shm']) fs.copyFileSync(path.join(SRC, 'ck', 'w.db') + s, ZDB + s);
const V = JSON.parse(fs.readFileSync(path.join(SRC, 'ck', 'phase-100.json'), 'utf8')).V;
const SHIFT = Math.round(V - Date.now());
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, PBASE)], ZP = CP + 1;
const PIN = path.join(__dirname, 'shift-pin.cjs'), OBS = path.join(OUT, 'obs.cjs'), OBSF = path.join(OUT, 'obs.json');
fs.writeFileSync(OBS, `'use strict';
const fs = require('fs'); if (!/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const C = require(${JSON.stringify(path.join(ROOT, 'server/crops'))}); const S = { npcAsk: 0, npcNull: 0, lootAsk: 0, lootSeed: 0, npcHarvest: 0 };
const who = () => { const s = new Error().stack || ''; return /npcStep/.test(s) ? 'npc' : (/lootOfResource/.test(s) ? 'loot' : ''); };
const w0 = C.wildSeedAt; C.wildSeedAt = function (cx, cy, d, ch) { const r = w0.apply(this, arguments); const k = who(); if (k === 'npc') { S.npcAsk++; if (!r) S.npcNull++; } else if (k === 'loot') { S.lootAsk++; if (r) S.lootSeed++; } return r; };
const h0 = C.harvestUnits; C.harvestUnits = function () { if (who() === 'npc') S.npcHarvest++; return h0.apply(this, arguments); };
const t = setInterval(() => { try { fs.writeFileSync(${JSON.stringify(OBSF)}, JSON.stringify(S)); } catch (e) {} }, 5000); t.unref && t.unref();
process.on('exit', () => { try { fs.writeFileSync(${JSON.stringify(OBSF)}, JSON.stringify(S)); } catch (e) {} });
`);
const procs = []; let bootN = 0;
function boot(file, env) {
  const e = Object.assign({}, process.env, env, { T2133_SHIFT_MS: String(SHIFT), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + PIN + (file === 'zone.js' ? ' --require ' + OBS : '')).trim() });
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
  VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T315_MAPBEDS: '1', T627_TRIP_DAY: '1', T941_BATTLE_DAY: '1', T1013_BAND_DAY: '1', T990_ECON_DAY: '1', T640_BOOT_SLICE: '0', T1517_WAR_SNAP: '0',
  E2E_GIVE: '1', ZONE_TEST_INV: 'seed_lettuce:4,meat_raw:3', ...(ARM === 'off' ? { T2133_ONE_CALENDAR: '0' } : {}) };
const rec = { arm: ARM, shift: SHIFT, rows: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function vill() { const d = new DatabaseSync(ZDB, { readOnly: true }); try { let kcal = 0, pop = 0, day = null, n = 0;
  for (const r of d.prepare('SELECT econ_state, population, day FROM villages').all()) { n++; pop += r.population | 0; day = r.day; let e = null; try { e = JSON.parse(r.econ_state); } catch (x) {} const st = e && e.storage || {};
    for (const [k, v] of Object.entries(st)) if (KC.isFoodRes(k) && v > 0) kcal += v * KC.kcalPerKg(k); }
  const fl = d.prepare("SELECT owner_id, data FROM buildings WHERE type = 'farmland'").all().map((r) => { let x = {}; try { x = JSON.parse(r.data || '{}'); } catch (e) {} return { o: r.owner_id, crop: x.crop, p: x.plantedDay }; });
  return { villages: n, pop, day, grainEqKg: +(kcal / 3500).toFixed(1), farmland: fl.length, planted: fl.filter((x) => x.crop).length, byCrop: fl.reduce((m, x) => { if (x.crop) m[x.crop] = (m[x.crop] | 0) + 1; return m; }, {}), maxP: Math.max(0, ...fl.map((x) => x.p || 0)), fl }; } finally { d.close(); } }
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2137', password: 'pw2137pw', color: '#20a05a' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, me: null, notices: [], W: null, probe: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 180000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; C.W = { calendar: m.calendar }; clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === '__e2e_t2133') C.probe = m; });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function probe(C, name, plant) {
  C.probe = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.probe, 8000);
  let planted = null; if (plant) { const n0 = C.notices.length; send(C, { type: 'plant', crop: 'lettuce' }); await waitFor(() => C.notices.length > n0, 8000); await sleep(800); planted = C.notices.slice(n0).slice(0, 2); }
  const p = C.probe || {}, cal = p.hud || {};
  const row = { name, at: Date.now(), hud: cal.label, hudSeason: cal.season, zoneDay: p.zoneDay, econDay: p.econDay, off: p.off, cropSeason: p.cropSeason, sowLettuce: p.sowLettuce, coldSeason: p.coldSeason, seasonCold: p.seasonCold, spoilDayExp: p.spoilDayExp, planted, me: C.me };
  rec.rows.push(row); save(); console.log(JSON.stringify(row)); return row;
}
(async () => {
  rec.v0 = vill(); delete rec.v0.fl; save();
  let c = boot('central.js', CENV); let cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  const t0 = Date.now(); let z = boot('zone.js', ZENV); let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  rec.bootMs = Date.now() - t0; save();
  await sleep(5000); let C = await connect(); await probe(C, '뜬 뒤', true);
  const tRun = Date.now();
  while (Date.now() - tRun < RUN_MS) { await sleep(60000); if (C.ws.readyState !== 1) { try { C = await connect(); } catch (e) {} } }
  await probe(C, '하루 뒤', false);
  close(C); await sleep(1000);
  z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); c.kill('SIGTERM'); await sleep(1500);
  rec.obs = JSON.parse(fs.readFileSync(OBSF, 'utf8'));
  const v1 = vill(), z0 = rec.rows[0] && rec.rows[0].zoneDay; rec.newFields = v1.fl.filter((x) => x.crop && z0 != null && x.p >= z0 && x.o !== 'botT2137').length; delete v1.fl; rec.v1 = v1;
  save(); console.log(JSON.stringify({ arm: ARM, v0: rec.v0, v1: rec.v1, obs: rec.obs, newFields: rec.newFields })); console.log('RC=0'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
