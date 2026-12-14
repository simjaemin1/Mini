#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2145 실제 길 · 제품 무변) 손님이 잡은 고기가 가방 · 상자에서 실제 시간으로 얼마나 상하나(기본 env · 하루 24분 · 재는 동안 시계 안 밂)
//   새 세계 → 벽시계를 화면 철 한가운데(K날)로 한 번 밂(고기가 생기기 전 · 존이 다시 가벼워질 때까지 기다림) → 칼 · 망치 받음 → 사슴 둘을 곁에 세워 `attack` 으로 잡음
//   → `butcher`(정본 · 로트 k = 주검 생긴 순간) → 상자 · 모닥불을 지음(`build`) → 날고기 하나 상자에(`chest_put`) · 둘은 모닥불에 굽기(`cook`) → 구운 것 하나 상자에
//   → 실제 20분, 2분마다 `__e2e_lots`(가방 로트 · 상자 레코드 신선도) + 화면 달력. 어느 걸음이 막히면 그 걸음을 적고 `__e2e_give` 로 메움(rec.fallback).
// 쓰는 법: node 계측/T2145_2026-12-12/real-rot.js <출력 폴더> <K 화면 날> <포트 바탕>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2]), K = +process.argv[3] || 136, PBASE = +process.argv[4] || 42430;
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
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando', E2E_GIVE: '1' };
const rec = { K, steps: [], fallback: [], rows: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2145', password: 'pw2145pw', color: '#205aa0' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, inv: null, invN: 0, probe: null, hp: null, notices: [], corpses: [], blds: [], me: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === 'corpse_added' && m.corpse) C.corpses.push(m.corpse);
      else if (m.type === 'building_added' && m.building) C.blds.push(m.building);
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


async function lotsNow(C, item, bid) { C.lots = null; send(C, { type: '__e2e_lots', item, bid }); await waitFor(() => C.lots, 15000); return C.lots; }
async function probeNow(C) { C.probe = null; const t0 = Date.now(); send(C, { type: '__e2e_t2133' }); await waitFor(() => C.probe, 15000); return { p: C.probe, ms: Date.now() - t0 }; }
const step = (s, o) => { const r = Object.assign({ s, at: Date.now() }, o || {}); rec.steps.push(r); save(); console.log(JSON.stringify(r).slice(0, 400)); };
const say = (C, n0) => C.notices.slice(n0).slice(0, 4);
(async () => {
  wipe(); fs.writeFileSync(JF, '0');
  const c = boot('central.js', CENV, 0); const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  const z = boot('zone.js', ZENV, 0); const zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  await sleep(3000); let C = await connect();
  // ① 화면 철로 한 번 밂(고기 없음) → 존이 다시 가벼워질 때까지(물음 왕복 < 400ms 세 번 · 상한 10분)
  fs.writeFileSync(JF, String(K * D)); await sleep(5000);
  { let ok = 0; const T0 = Date.now(); while (ok < 3 && Date.now() - T0 < 600000) { const r = await probeNow(C); ok = (r.p && r.ms < 400) ? ok + 1 : 0; await sleep(2000); } step('철로 밂', { waitS: Math.round((Date.now() - T0) / 1000) }); }
  close(C); await sleep(1000); C = await connect();
  const pr = await probeNow(C); step('화면', { hud: pr.p && pr.p.hud, econDay: pr.p && pr.p.econDay, spoilDayExp: pr.p && pr.p.spoilDayExp, me: C.me });
  // ② 칼 · 망치 · 통나무 · 판자 받음 → 칼 손에
  send(C, { type: '__e2e_give', items: { wood: 3, plank: 4 }, tools: ['sword', 'hammer'] }); await sleep(1500);
  { const n0 = C.notices.length; send(C, { type: 'equip', tool: 'sword' }); await sleep(1000); step('칼 듦', { say: say(C, n0) }); }
  // ③ 사슴 둘을 곁에 세워 잡음
  for (let k = 0; k < 2; k++) {
    const c0 = C.corpses.length; send(C, { type: '__e2e_beast', kind: 'deer', n: 1, x: C.me.x + 30, y: C.me.y }); await sleep(800);
    let hits = 0; const n0 = C.notices.length;
    while (C.corpses.length === c0 && hits < 40) { send(C, { type: 'attack', aimX: 1, aimY: 0 }); hits++; await sleep(700); }
    const cp = C.corpses[C.corpses.length - 1];
    step('사슴 잡기 ' + k, { hits, corpse: C.corpses.length > c0 ? cp : null, say: say(C, n0) });
    if (C.corpses.length > c0) { const n1 = C.notices.length; send(C, { type: 'butcher', cid: cp.cid }); await sleep(1500); step('도살 ' + k, { say: say(C, n1), have: (C.inv && C.inv.inventory) ? C.inv.inventory.meat_game : null }); }
  }
  let inv = await invNow(C); let meat = (inv && inv.inventory && inv.inventory.meat_game) || 0;
  if (meat < 4) { rec.fallback.push('날고기 ' + meat + ' → 4 (모자란 몫 __e2e_give)'); inv = await invNow(C, { meat_game: 4 - meat }); }
  // ④ 상자 · 모닥불 짓기(망치 손에)
  { const n0 = C.notices.length; send(C, { type: 'equip', tool: 'hammer' }); await sleep(800);
    const b0 = C.blds.length; send(C, { type: 'build', buildType: 'chest', atX: C.me.x + 48, atY: C.me.y }); await sleep(1500);
    send(C, { type: 'build', buildType: 'campfire', atX: C.me.x - 48, atY: C.me.y }); await sleep(1500);
    step('짓기', { say: say(C, n0), blds: C.blds.slice(b0).map((b) => ({ id: b.id, type: b.type, x: b.x, y: b.y })) }); }
  const chest = C.blds.find((b) => b.type === 'chest');
  // ⑤ 굽기 둘(모닥불 앞) → 기다림(상한 4분)
  { const n0 = C.notices.length; send(C, { type: 'cook', recipe: 'meat_game_cooked' }); await sleep(600); send(C, { type: 'cook', recipe: 'meat_game_cooked' });
    const T0 = Date.now(); let got = 0; while (Date.now() - T0 < 240000) { const iv = await invNow(C); got = (iv && iv.inventory && iv.inventory.meat_game_cooked) || 0; if (got >= 2) break; await sleep(5000); }
    step('굽기', { got, s: Math.round((Date.now() - T0) / 1000), say: say(C, n0) });
    if (got < 2) { rec.fallback.push('구운 고기 ' + got + ' → 2 (모자란 몫 __e2e_give)'); await invNow(C, { meat_game_cooked: 2 - got }); } }
  // ⑥ 상자에 날 하나 · 구운 하나
  if (chest) { const n0 = C.notices.length; send(C, { type: 'chest_put', buildingId: chest.id, item: 'meat_game', amount: 1 }); await sleep(800); send(C, { type: 'chest_put', buildingId: chest.id, item: 'meat_game_cooked', amount: 1 }); await sleep(800); step('상자 넣기', { say: say(C, n0) }); }
  else rec.fallback.push('상자 못 지음 — 상자 줄 없음');
  // ⑦ 실제 20분 · 2분마다
  const T0 = Date.now();
  for (let i = 0; i <= 10; i++) {
    if (i) await sleep(Math.max(0, T0 + i * 120000 - Date.now()));
    const a = await lotsNow(C, 'meat_game', chest && chest.id), b = await lotsNow(C, 'meat_game_cooked', chest && chest.id), p = await probeNow(C);
    const row = { min: +((Date.now() - T0) / 60000).toFixed(2), hud: p.p && p.p.hud && p.p.hud.label, zoneMs: a && a.zoneMs,
      bagRaw: a && a.view, boxRaw: a && a.box, bagCooked: b && b.view, boxCooked: b && b.box };
    rec.rows.push(row); save(); console.log(JSON.stringify({ min: row.min, bag: (row.bagRaw || []).map((l) => l.fresh), box: (row.boxRaw || []).map((l) => l.fresh), bagC: (row.bagCooked || []).map((l) => l.fresh), boxC: (row.boxCooked || []).map((l) => l.fresh) }));
  }
  close(C); await sleep(800); await stopAll(c, z); console.log('RC=0'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
