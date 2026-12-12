#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2152 봇 · 제품 무변) 플레이어 낚시 게임 하루(실제 시계) — 존 하나에 봇 여럿(마을 · 물 종류마다 하나) 동시
//   쓰는 법: T2152_VILS=<마을,…> T2152_ARMS=<마을:물,…(물 = sea|river|lake)> T2152_MIN=<분> T2054_SEED_DB=<db> [T2152_FISH_SAME_RULE=1] node 계측/T2152_2026-12-12/bot152.js <출력 폴더>
//   T2060 bot60g fish 팔 이어서(막대 낚싯대 만들어 듦 · 던짐 → 입질 → 0.25초 뒤 챔) · 봇마다 자리(물가 땅 칸)로 걸어가 거기서만 낚는다(옮기지 않음).
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'); process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2] || '/home/user/t2152/run'); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2152_MIN || 24), ARMS = (process.env.T2152_ARMS || '').split(',').filter(Boolean);
const ON = process.env.T2152_FISH_SAME_RULE === '1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const recs = {}; const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(recs, null, 1));
function connect(vid, name) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name, color: '#3a5a90' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`, { maxPayload: 1 << 30 });
    const C = { ws, pid: null, me: null, inv: {}, notices: [], seq: 0, fish: null, bites: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 180000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'fish_state') { C.fish = Object.assign({ at: t }, m); if (m.state === 'bite') C.bites.push(t); }
      else if (m.type === 'fish_catch') (C.catches = C.catches || []).push([t, m.item, m.kg]);
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); }
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
async function walkTo(C, x, y, near, capMs) {
  const t0 = Date.now(); let side = 0, lastD = 1e9, lastAt = t0;
  while (Date.now() - t0 < capMs && C.me) {
    const dx = x - C.me.x, dy = y - C.me.y, d = Math.hypot(dx, dy); if (d < near) break;
    if (d < lastD - 8) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 2500) { side = (side + 1) % 3; lastAt = Date.now(); }
    const a = Math.atan2(dy, dx) + (side === 1 ? Math.PI / 2 : side === 2 ? -Math.PI / 2 : 0); send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33);
  }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(150);
  return C.me ? Math.hypot(x - C.me.x, y - C.me.y) : 1e9;
}
async function arm(key, V, S) {
  const R = recs[key] = { key, vid: V.vid, spot: S, casts: 0, strikes: 0, noWater: 0, catches: [], waits: [], err: null };
  try {
    const C = await connect(V.vid, '낚시봇' + Object.keys(recs).length); await sleep(3000);
    for (let i = 0; i < 40; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(500);
    send(C, { type: 'craft', recipe: 'crude_rod' }); await sleep(1500); send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(1000);
    R.start = C.me && [Math.round(C.me.x), Math.round(C.me.y)];
    R.walkLeft = Math.round(await walkTo(C, S.sx, S.sy, 20, 240000)); R.at = C.me && [Math.round(C.me.x), Math.round(C.me.y)];
    const t0 = Date.now(); R.t0 = t0;
    while (Date.now() - t0 < MIN * 60000) {
      const n0 = C.notices.length; C.fish = null; const tc = Date.now(); send(C, { type: 'fish_cast' }); R.casts++; await sleep(700);
      if (!C.fish || C.fish.state !== 'wait') {
        const said = C.notices.slice(n0).map((x) => x[1]).join(' ');
        if (/낚싯대/.test(said)) { send(C, { type: 'craft', recipe: 'crude_rod' }); await sleep(1200); send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(800); R.rods = (R.rods | 0) + 1; continue; }
        R.noWater++; R.lastNo = said; if (R.noWater > 20) break; await walkTo(C, S.sx, S.sy, 12, 10000); continue;
      }
      const capWait = ON ? MIN * 60000 : 30000;
      const nb = C.bites.length; while (Date.now() - tc < capWait && C.bites.length === nb && Date.now() - t0 < MIN * 60000) await sleep(50);
      if (C.bites.length > nb) { R.waits.push(C.bites[C.bites.length - 1] - tc); await sleep(250); send(C, { type: 'fish_strike' }); R.strikes++; }
      const tf = Date.now(); while (Date.now() - tf < 15000 && C.fish && C.fish.state !== 'idle') await sleep(100);
      await sleep(300);
    }
    R.sec = Math.round((Date.now() - t0) / 1000);
    R.catches = (C.catches || []).filter((c) => c[0] >= t0).map((c) => [c[0] - t0, c[1], c[2]]);
    R.notices = [...new Set(C.notices.map((x) => x[1]))].slice(0, 30);
  } catch (e) { R.err = String(e && e.stack || e); }
  save();
}
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    ZONE_TEST_INV: 'twig:60,fiber:90,pebble:30', T2152_OUT: OUT, NODE_OPTIONS: '--require ' + path.join(__dirname, 'hook152.cjs') });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const SP = path.join(OUT, 'spots.json'); for (let i = 0; i < 120 && !fs.existsSync(SP); i++) await sleep(2000);
  const spots = JSON.parse(fs.readFileSync(SP, 'utf8')); recs._spots = spots; save();
  if (process.env.T2152_SPOTS_ONLY) { console.log('SPOTS', JSON.stringify(Object.fromEntries(Object.entries(spots).map(([k, v]) => [k, Object.fromEntries(Object.entries(v.kinds).map(([a, b]) => [a, b.d]))])))); process.exit(0); }
  const jobs = [];
  for (const a of ARMS) { const [vn, kind] = a.split(':'); const V = (info.villages || []).find((v) => v.name === vn); const S = spots[vn] && spots[vn].kinds[kind]; if (!V || !S) { recs[a] = { err: '자리 없음' }; continue; } jobs.push(arm(a, V, S)); await sleep(2000); }
  await Promise.all(jobs); await sleep(31000);
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { recs._err = String(e && e.stack || e); save(); console.log('ERR', recs._err); process.exit(1); });
