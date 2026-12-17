#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2137 덧 · 제품 무변) 철마다 "몸에 지닌" 음식이 상하기까지 실제 분 — 실제 접속 길(central + 존 · 계정 소켓 · 새 세계 · 하루 24분)
//   팔: on(env 없음 = 켬 기본) · off(`T2133_ONE_CALENDAR=0`). 철마다 새 세계를 띄워 벽시계를 화면 달력 그 철 한가운데(+45 · +136 · +228 · +320날)로 한 번에 밀고
//   봇이 `__e2e_give` 로 날고기 · 익힌 고기 · 보리를 한 덩이씩 받는다 → 벽시계를 잘게 앞으로(clock-jump) 밀며 인벤 로트 펼침(`lots[item][].stage`)이
//   'spoiled' 가 되는 첫 걸음을 적는다(0.1날 = 2.4분 걸음 · 20날 상한). 상자(seal 0.7)는 실제 길로 못 옮겨 하네스 셈(spoil 모듈 · 같은 철 shift)으로 따로.
// 쓰는 법: node 계측/T2133_2026-12-12/spoil-bot.js <출력 폴더> <on|off> <포트 바탕>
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
const PIN = path.join(__dirname, 'shift-pin.cjs');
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
    const q = new URLSearchParams({ username: 'botT2137', password: 'pw2137pw', color: '#205aa0' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, inv: null, invN: 0, probe: null, hp: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'inventory') { C.inv = m; C.invN++; }
      else if (m.type === '__e2e_t2133') C.probe = m;
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
async function stopAll(c, z) { z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); c.kill('SIGTERM'); await new Promise((r) => c.exitCode != null ? r() : c.on('exit', r)); }
async function invNow(C, items) { const n0 = C.invN; send(C, { type: '__e2e_give', items: items || {} }); await waitFor(() => C.invN > n0, 8000); return C.inv; }
const ITEMS = ['meat_raw', 'meat_cooked'];   // ★보리는 뺌 — 벽시계를 밀면 존이 밀린 시간을 다 따라 돌아 하루에 약 2분 · 보리 200날은 판당 몇 시간(하네스 셈으로 따로)
const lotOf = (inv, item) => { const a = (inv && inv.lots && inv.lots[item]) || []; return a[a.length - 1] || null; };
(async () => {
  for (const K of [45, 136, 228, 320]) {
    wipe(); fs.writeFileSync(JF, '0');
    const c = boot('central.js', CENV, 0); const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
    const z = boot('zone.js', ZENV, 0); const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
    await sleep(3000); let C = await connect();
    fs.writeFileSync(JF, String(K * D)); await sleep(25000); close(C); await sleep(1000); C = await connect();
    C.probe = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.probe, 8000);
    const p = C.probe || {};
    const S = { K, hud: p.hud && p.hud.label, hudSeason: p.hud && p.hud.season, zoneDay: p.zoneDay, off: p.off, coldSeason: p.coldSeason, spoilDayExp: p.spoilDayExp, items: {}, trail: [] };
    rec.seasons.push(S); save();
    const inv0 = await invNow(C, { meat_raw: 1, meat_cooked: 1 });
    for (const it of ITEMS) { const l = lotOf(inv0, it); S.items[it] = { k0: l && l.k, f0: l && l.fresh, wiltMin: null, spoilMin: null }; }
    let t = 0; const left = () => ITEMS.filter((it) => S.items[it].spoilMin == null);
    while (left().length && t < 20) {
      const fine = S.items.meat_raw.spoilMin == null || S.items.meat_cooked.spoilMin == null;
      t = +(t + 0.1).toFixed(3); fs.writeFileSync(JF, String(Math.round((K + t) * D)));
      await sleep(250);
      const inv = await invNow(C);
      for (const it of ITEMS) { const s = S.items[it]; if (s.spoilMin != null) continue; const l = lotOf(inv, it);
        if (!l) { s.spoilMin = +(t * 24).toFixed(1); s.gone = true; continue; }
        if (s.wiltMin == null && l.stage !== 'fresh') s.wiltMin = +(t * 24).toFixed(1);
        if (l.stage === 'spoiled') { s.spoilMin = +(t * 24).toFixed(1); s.spoilDays = t; } }
      if (Math.abs(t - Math.round(t)) < 1e-6) { S.trail.push({ t, ...Object.fromEntries(ITEMS.map((it) => [it, (lotOf(inv, it) || {}).fresh])) }); save(); }
    }
    C.probe = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.probe, 8000); S.endHud = C.probe && C.probe.hud && C.probe.hud.label;
    save(); console.log(JSON.stringify({ K, hud: S.hud, items: S.items }));
    close(C); await sleep(800); await stopAll(c, z);
  }
  console.log('RC=0'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
