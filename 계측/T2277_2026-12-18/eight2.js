#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2097 판 자 · 제품 무변)
// T2097 — 실제 접속 길(central + 존 · 계정 이름/비밀번호 소켓)에서 여덟 시간 껐다 켬: A 끔(종전 날 뜀) ↔ B 켬(`T2097_RESUME_AT_STOP=1`).
//   봇: 빈 들로 걸음 → 상추 심기(가을이라 조는 못 심음) → 상자 짓기 · 날고기 3 · 훈제육 3 넣기 → 모닥불 짓기 · 소나무 통나무 넣기(`T1565_FIRE_FUEL=1`)
//   → 존 · central 우아하게 끔(SIGTERM) → 여덟 시간 지난 것으로 다시 띄움(두 프로세스의 벽시계를 `phase-pin` 상수 옮김으로 +8시간 — lib-phase 한 자리)
//   → 다시 접속: welcome(달력 · 세계 시계) · 밭 · 불 · 상자(존 DB) · 상자에서 날고기 · 훈제 하나씩 꺼내 가방 로트(신선도) · 마을 곳간 · 사람(존 로그)
// [T2199] 판틀 바꿈: 빈 세계 대신 live-d100b(지금 main 세계 꼴 · 재민 npm start 꼴 env) 사본에서 · 켬 기본 나무(env 없음) · 벽시계는 shift-pin(T2133_SHIFT_MS)
// [T2277] 판틀 바꿈: 캐러밴 몸 상한 env(`VILLAGE_CARAVAN_MAX=0`)를 뺌(운영 무설정 = 머물던 캐러밴 몸이 선다) · 바닥 짐 표(`lot_floor_items` · 죽음 꾸러미 + 터 바닥 짐) · 캐러밴 장부 줄 · 군락 철 달을 앞뒤로 적음 · 값 무변
// 쓰는 법: node eight.js <출력 폴더> <ON|OFF> [코드 뿌리]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.resolve(process.argv[4] || '/home/user/ron');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { DatabaseSync } = require('node:sqlite');
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'A', SHIFT = 8 * 3600000;
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync('/home/user/t2156/live/ck/w.db' + s, ZDB + s); } catch (e) {} }
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, 42030)], ZP = CP + 1;
const PP = '/home/user/Mini/계측/T2133_2026-12-12/shift-pin.cjs';
const procs = []; let bootN = 0;
function boot(file, env, shift) {
  const e = Object.assign({}, process.env, env, { T2133_SHIFT_MS: String(shift || 0), NODE_OPTIONS: ((file === 'zone.js' ? '--max-old-space-size=6000 ' : '') + '--require ' + PP).trim() });
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const INV = 'item_chest:1,item_campfire:1,pine_log:3,meat_raw:3,smoked_meat:3,seed_lettuce:2';
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
  ZONE_TEST_INV: INV, T1565_FIRE_FUEL: '1', ENABLE_VILLAGES: '1', VILLAGE_DAY_MS: '1440000', VILLAGE_NPC_CAP: 'Infinity',
  T315_MAPBEDS: '1', T627_TRIP_DAY: '1', T941_BATTLE_DAY: '1', T1013_BAND_DAY: '1', T990_ECON_DAY: '1', T640_BOOT_SLICE: '0', T2019_DIST_CACHE: '/tmp/durango-dist-cache',
  ...(ARM === 'OFF' ? { T2097_RESUME_AT_STOP: '0' } : {}) };
const rec = { arm: ARM, inv: INV, steps: [], err: null };
// ★[T2102] 마을 곳간 — 존 DB villages.econ_state.storage 의 먹을 것(열량 정본 `server/kcal` isFoodRes) 합 · 곡식(3,500 kcal/kg) 환산 kg · 사람 합
const KC = require(path.join(ROOT, 'server/kcal'));
function granary() { const d = new DatabaseSync(ZDB, { readOnly: true }); try { let kcal = 0, food = 0, pop = 0, day = null, n = 0;
  for (const r of d.prepare('SELECT econ_state, population, day FROM villages').all()) { n++; pop += r.population | 0; day = r.day; let e = null; try { e = JSON.parse(r.econ_state); } catch (x) {} const st = e && e.storage || {};
    for (const [k, v] of Object.entries(st)) if (KC.isFoodRes(k) && v > 0) { kcal += v * KC.kcalPerKg(k); food += v; } }
  return { villages: n, pop, day, foodKg: +food.toFixed(1), grainEqKg: +(kcal / 3500).toFixed(1) }; } finally { d.close(); } }
function floor() { const d = new DatabaseSync(ZDB, { readOnly: true }); try { const t = d.prepare("SELECT name FROM sqlite_master WHERE name = 'lot_floor_items'").get(); if (!t) return { table: false };
  const rows = d.prepare('SELECT gid, j FROM lot_floor_items').all(); const kinds = {}; let death = 0, lot = 0;
  for (const r of rows) { let j = {}; try { j = JSON.parse(r.j); } catch (e) {} const k = j.item || j.type || j.it || '?'; kinds[k] = (kinds[k] || 0) + (+j.amount || +j.n || 1); const s = r.j; if (j.keep) death++; else lot++; }
  return { table: true, n: rows.length, death, lot, kinds, sample: rows.slice(0, 3).map((r) => r.j.slice(0, 240)) }; } finally { d.close(); } }
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2097', password: 'pw2097pw', color: '#a05a20' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, me: null, inv: {}, lots: null, notices: [], added: [], upd: [], W: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; if (m.inventory) C.inv = Object.assign({}, m.inventory);
        C.W = { calendar: m.calendar, worldClock: m.worldClock, lots: m.lots, simVillagesN: Array.isArray(m.simVillages) ? m.simVillages.length : null,
          simPop: Array.isArray(m.simVillages) ? m.simVillages.reduce((s, v) => s + (+v.pop || +v.population || (v.npcs ? v.npcs.length : 0) || 0), 0) : null,
          granStocks: m.granStocks ? JSON.stringify(m.granStocks).slice(0, 400) : null, mine: (m.buildings || []).filter((b) => b.ownerId === 'botT2097' || b.owner_id === 'botT2097' || b.ownerName === 'botT2097').map((b) => ({ id: b.id, type: b.type, data: b.data })) };
        clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === 'inventory') { C.inv = Object.assign({}, m.inventory || {}); if (m.lots) C.lots = m.lots; }
      else if (m.type === 'building_added' && m.building) C.added.push(m.building);
      else if (m.type === 'building_updated' && m.building) C.upd.push(m.building);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
const zq = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
const mine = () => zq('SELECT id, type, data FROM buildings WHERE owner_id = ?', 'botT2097').map((r) => { let d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) {} return { type: r.type, data: d }; });
const gday = (W) => W && W.worldClock ? { day: Math.floor((W.worldClock.serverNow - W.worldClock.epoch) / W.worldClock.dayLengthMs), epoch: W.worldClock.epoch } : null;
async function step(C, name, fn) { const n0 = C.notices.length; const r = await fn(); await sleep(1200); const s = { name, r, notices: C.notices.slice(n0).slice(0, 6), inv: Object.assign({}, C.inv) }; rec.steps.push(s); save(); return s; }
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
const zoneLogPop = (f) => { const s = fs.readFileSync(f, 'utf8'); const errs = s.split('\n').filter((l) => /Error|uncaught|unhandled|❌|FATAL/i.test(l)); const j = [...s.matchAll(/날 뜀 (\d+)/g)].map((m) => +m[1]); const t = (/T2097\] 멈춘 날에서 잇기 — [^\n]*/.exec(s) || [''])[0]; const car = [...s.matchAll(/캐러밴 실체 (\d+)\/(\d+)/g)].map((m) => [+m[1], +m[2]]); const per = (/재기동 영속 — [^\n]*/.exec(s) || [''])[0]; const fl = [...s.matchAll(/\[T22(24|55)[^\n]*/g)].map((m) => m[0].slice(0, 200)).slice(-6); return { car: car.length ? car[car.length - 1] : null, carFirst: car[0] || null, persist: per, floorLines: fl, jump: j.length ? j[j.length - 1] : null, t2097: t, unc: (s.match(/uncaughtException/g) || []).length, errN: errs.length, errs: errs.slice(0, 12) }; };
(async () => {
  let c = boot('central.js', CENV, 0);
  let cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  let z = boot('zone.js', ZENV, 0);
  let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  rec.boot1 = { ms: zu.ms }; await sleep(3000);
  let C = await connect();
  C = await walk(C, 31280, 60976);
  rec.me = C.me; rec.W0 = C.W; rec.g0 = gday(C.W);
  await step(C, '심기 상추', async () => { const n0 = C.notices.length; send(C, { type: 'plant', crop: 'lettuce' }); await waitFor(() => C.notices.length > n0, 8000); });
  const OFFS = [[64, 0], [-64, 0], [0, 64], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64]];
  const used = new Set();
  async function place(item, type) { for (const [dx, dy] of OFFS) { const k = dx + ',' + dy; if (used.has(k)) continue; const a0 = C.added.length, n0 = C.notices.length;
    send(C, { type: 'place_building', itemType: item, floor: 0, atX: Math.round(C.me.x + dx), atY: Math.round(C.me.y + dy) });
    await waitFor(() => C.added.slice(a0).some((o) => o.type === type) || C.notices.length > n0, 8000);
    const b = C.added.slice(a0).find((o) => o.type === type); if (b) { used.add(k); return b; } } return null; }
  let chest = null, fire = null;
  await step(C, '상자 짓기', async () => { chest = await place('item_chest', 'chest'); return chest && chest.id; });
  await step(C, '날고기 · 훈제 넣기', async () => { if (!chest) return 'no chest'; for (const it of ['meat_raw', 'smoked_meat']) { const i0 = JSON.stringify(C.inv); send(C, { type: 'chest_put', buildingId: chest.id, item: it, amount: 3 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); } });
  await step(C, '모닥불 짓기', async () => { fire = await place('item_campfire', 'campfire'); return fire && fire.id; });
  await step(C, '통나무 넣기', async () => { if (!fire) return 'no fire'; const n0 = C.notices.length; send(C, { type: 'fire_feed', id: fire.id, item: 'pine_log' }); await waitFor(() => C.notices.length > n0, 8000); });
  rec.before = mine(); rec.g1 = gday(C.W); save();
  await sleep(5000);
  close(C); await sleep(2000);
  z.kill('SIGTERM'); await new Promise((r) => z.on('exit', r)); c.kill('SIGTERM'); await new Promise((r) => c.on('exit', r));
  rec.z1 = zoneLogPop(path.join(OUT, 'zone.js.1.log')); rec.c1 = zoneLogPop(path.join(OUT, 'central.js.0.log')); rec.gran1 = granary(); rec.floor1 = floor(); rec.gran0 = rec.gran0 || null; save();
  await sleep(1500);
  // 여덟 시간 뒤
  c = boot('central.js', CENV, SHIFT); cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central2 ' + cu.why);
  z = boot('zone.js', ZENV, SHIFT); zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); rec.reboot = { ok: zu.ok, ms: zu.ms, why: zu.why };
  await sleep(8000);
  C = await connect(); rec.W2 = C.W; rec.g2 = gday(C.W); await sleep(15000);
  rec.after = mine(); rec.upd2 = C.upd.filter((b) => [fire && fire.id, chest && chest.id].includes(b.id)).map((b) => ({ id: b.id, data: b.data }));
  // 상자에서 하나씩 꺼내 가방 로트(신선도)를 본다
  if (chest) for (const it of ['meat_raw', 'smoked_meat']) { const n0 = C.notices.length, i0 = JSON.stringify(C.inv); send(C, { type: 'chest_take', buildingId: chest.id, item: it, amount: 1 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); await sleep(800); rec['take_' + it] = { notices: C.notices.slice(n0), inv: C.inv[it] }; }
  rec.lots2 = C.lots; rec.inv2 = C.inv; send(C, { type: 'facility_open', id: fire && fire.id });
  await sleep(2000); rec.notes2 = C.notices.slice(-10);
  close(C); save();
  rec.z2 = zoneLogPop(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log')); rec.c2 = zoneLogPop(path.join(OUT, 'central.js.' + (bootN - 2) + '.log'));
  z.kill('SIGTERM'); c.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); await sleep(1000);
  rec.gran2 = granary(); rec.floor2 = floor();
  save(); console.log(JSON.stringify({ arm: ARM, g1: rec.g1, g2: rec.g2, z2: rec.z2, gran1: rec.gran1, gran2: rec.gran2 }));
  process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
