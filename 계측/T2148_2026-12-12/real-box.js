#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2148 실제 길 · 제품 무변) 잡은 사슴 고기를 날 · 구운 · 훈제로 가방 ↔ 상자에 두고 실제 시간으로 얼마나 가나(기본 env · 하루 24분 · 재는 동안 시계 안 밂)
//   새 세계 → (K) 고기가 생기기 전 벽시계를 화면 K날로 한 번 밂 → 빈 들로 걸음 → 칼 들고 사슴 잡아 `butcher` → 상자 · 모닥불(`place_building`) · 통나무 넣기(`fire_feed`)
//   → 굽기(`cook` meat_game_cooked) 둘 · 훈제(`preserve` smoke_meat · 하루 = 실제 24분) 둘 → `craft_collect` 로 받음 → 날 · 구운 · 훈제 하나씩 상자에(`chest_put`)
//   → 실제 WATCH 분 · 2분마다 `__e2e_lots`(가방 로트 · 상자 레코드 신선도). 막힌 걸음은 rec.fallback 에 적고 `__e2e_give` 로 메움("메움").
//   팔 A = 그 뒤 여덟 시간 껐다 켬(정상 종료 → 벽시계 +8h) 앞뒤 · N = 뜀 없음.
// 쓰는 법: node 계측/T2148_2026-12-12/real-box.js <출력 폴더> <A|N> <포트 바탕> <K> <WATCH 분>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { DatabaseSync } = require('node:sqlite');
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'A', SHIFT = 8 * 3600000, K = +process.argv[5] || 0, WATCH = +process.argv[6] || 0;
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, +process.argv[4] || 42030)], ZP = CP + 1;
const PIN = path.join(ROOT, '계측', 'T2133_2026-12-12', 'shift-pin.cjs'), CJ = path.join(ROOT, 'scripts', 'clock-jump.js'), JF = path.join(OUT, 'jump.txt'), D = 24 * 60000;
fs.writeFileSync(JF, '0');
const procs = []; let bootN = 0;
function boot(file, env, shift) {
  const e = Object.assign({}, process.env, env, { T2104_JUMP_FILE: JF, T2133_SHIFT_MS: String(shift || 0), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + PIN + ' --require ' + CJ).trim() });
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const INV = 'item_chest:1,item_campfire:1,pine_log:6,wood:6';
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
  ZONE_TEST_INV: INV, E2E_GIVE: '1', ...(ARM === 'B' ? { T2097_RESUME_AT_STOP: '1' } : {}) };
const rec = { arm: ARM, K, inv: INV, steps: [], fallback: [], err: null };
// ★[T2102] 마을 곳간 — 존 DB villages.econ_state.storage 의 먹을 것(열량 정본 `server/kcal` isFoodRes) 합 · 곡식(3,500 kcal/kg) 환산 kg · 사람 합
const KC = require(path.join(ROOT, 'server/kcal'));
function granary() { const d = new DatabaseSync(ZDB, { readOnly: true }); try { let kcal = 0, food = 0, pop = 0, day = null, n = 0;
  for (const r of d.prepare('SELECT econ_state, population, day FROM villages').all()) { n++; pop += r.population | 0; day = r.day; let e = null; try { e = JSON.parse(r.econ_state); } catch (x) {} const st = e && e.storage || {};
    for (const [k, v] of Object.entries(st)) if (KC.isFoodRes(k) && v > 0) { kcal += v * KC.kcalPerKg(k); food += v; } }
  return { villages: n, pop, day, foodKg: +food.toFixed(1), grainEqKg: +(kcal / 3500).toFixed(1) }; } finally { d.close(); } }
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2148', password: 'pw2148pw', color: '#a05a20' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, me: null, inv: {}, lots: null, notices: [], added: [], upd: [], W: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; if (m.inventory) C.inv = Object.assign({}, m.inventory);
        C.W = { calendar: m.calendar, worldClock: m.worldClock, lots: m.lots, simVillagesN: Array.isArray(m.simVillages) ? m.simVillages.length : null,
          simPop: Array.isArray(m.simVillages) ? m.simVillages.reduce((s, v) => s + (+v.pop || +v.population || (v.npcs ? v.npcs.length : 0) || 0), 0) : null,
          granStocks: m.granStocks ? JSON.stringify(m.granStocks).slice(0, 400) : null, mine: (m.buildings || []).filter((b) => b.ownerId === 'botT2148' || b.owner_id === 'botT2148' || b.ownerName === 'botT2148').map((b) => ({ id: b.id, type: b.type, data: b.data })) };
        clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === '__e2e_lots') C.L = m;
      else if (m.type === '__e2e_t2133') C.P = m;
      else if (m.type === 'corpse_added' && m.corpse) (C.corpses = C.corpses || []).push(m.corpse);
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
const mine = () => zq('SELECT id, type, data FROM buildings WHERE owner_id = ?', 'botT2148').map((r) => { let d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) {} return { type: r.type, data: d }; });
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
const zoneLogPop = (f) => { const s = fs.readFileSync(f, 'utf8'); const j = [...s.matchAll(/날 뜀 (\d+)/g)].map((m) => +m[1]); const t = (/T2097\] 멈춘 날에서 잇기 — [^\n]*/.exec(s) || [''])[0]; return { jump: j.length ? j[j.length - 1] : null, t2097: t, unc: (s.match(/uncaughtException/g) || []).length }; };

const IT = ['meat_game', 'meat_game_cooked', 'smoked_meat_game'];
async function L3(C, chest) { const o = {}; for (const it of IT) { C.L = null; send(C, { type: '__e2e_lots', item: it, bid: chest && chest.id }); await waitFor(() => C.L, 20000); const L = C.L || {};
  o[it] = { bag: (L.view || []).map((l) => +(+l.fresh).toFixed(5)), box: (L.box || []).map((l) => +(+l.fresh).toFixed(5)) }; }
  C.P = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.P, 20000); o.hud = C.P && C.P.hud && C.P.hud.label; o.econDay = C.P && C.P.econDay; return o; }
async function idle(C, cap) { let ok = 0; const T0 = Date.now(); while (ok < 3 && Date.now() - T0 < cap) { const t = Date.now(); C.P = null; send(C, { type: '__e2e_t2133' }); await waitFor(() => C.P, 15000); ok = (C.P && Date.now() - t < 400) ? ok + 1 : 0; await sleep(2000); } return Math.round((Date.now() - T0) / 1000); }
const have = (C, k) => (C.inv && C.inv[k]) || 0;
(async () => {
  let c = boot('central.js', CENV, 0); let cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  let z = boot('zone.js', ZENV, 0); let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  await sleep(3000);
  let C = await connect();
  if (K) { fs.writeFileSync(JF, String(K * D)); await sleep(5000); rec.idleK = await idle(C, 600000); }
  C = await walk(C, 31280, 60976); rec.me = C.me;
  rec.idle0 = await idle(C, 600000);
  // (T2148 판 1 · 2 에서 배움) ZONE_TEST_INV 의 wood 는 central 이 되살린 몸에 `wood: 0` 칸이 이미 있어 안 얹힌다(zone.js `!(k in inventory)`) → 훈제 땔감(wood 1/단위)은 칼과 함께 준다("메움: 땔감")
  if (have(C, 'wood') < 4) { rec.fallback.push('땔감 wood ' + have(C, 'wood') + ' → 4 (메움 · 훈제 부재료)'); }
  send(C, { type: '__e2e_give', items: have(C, 'wood') < 4 ? { wood: 4 - have(C, 'wood') } : {}, tools: ['sword'] }); await sleep(1200); send(C, { type: 'equip', tool: 'sword' }); await sleep(800);
  for (let k = 0; k < 2 && have(C, 'meat_game') < 6; k++) await step(C, '사슴 잡기 · 도살 ' + k, async () => { const c0 = (C.corpses || []).length; send(C, { type: '__e2e_beast', kind: 'deer', n: 1, x: C.me.x + 30, y: C.me.y }); await sleep(800);
    let hits = 0; while ((C.corpses || []).length === c0 && hits < 40) { send(C, { type: 'attack', aimX: 1, aimY: 0 }); hits++; await sleep(700); }
    const cp = (C.corpses || [])[(C.corpses || []).length - 1]; if ((C.corpses || []).length > c0) { send(C, { type: 'butcher', cid: cp.cid }); await sleep(1500); } return { hits, cid: (C.corpses || []).length > c0 ? cp.cid : null }; });
  if (have(C, 'meat_game') < 6) { rec.fallback.push('사냥 고기 ' + have(C, 'meat_game') + ' → 6 (메움)'); send(C, { type: '__e2e_give', items: { meat_game: 6 - have(C, 'meat_game') } }); await sleep(1500); }
  rec.meat0 = have(C, 'meat_game');
  const OFFS = [[64, 0], [-64, 0], [0, 64], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64]]; const used = new Set();
  async function place(item, type) { for (const [dx, dy] of OFFS) { const kk = dx + ',' + dy; if (used.has(kk)) continue; const a0 = C.added.length, n0 = C.notices.length;
    send(C, { type: 'place_building', itemType: item, floor: 0, atX: Math.round(C.me.x + dx), atY: Math.round(C.me.y + dy) });
    await waitFor(() => C.added.slice(a0).some((o) => o.type === type) || C.notices.length > n0, 8000);
    const b = C.added.slice(a0).find((o) => o.type === type); if (b) { used.add(kk); return b; } } return null; }
  let chest = null, fire = null;
  await step(C, '상자 짓기', async () => { chest = await place('item_chest', 'chest'); return chest && chest.id; });
  await step(C, '모닥불 짓기', async () => { fire = await place('item_campfire', 'campfire'); return fire && fire.id; });
  await step(C, '통나무 넣기', async () => { if (!fire) return 'no fire'; send(C, { type: 'fire_feed', id: fire.id, item: 'pine_log' }); await sleep(1000); });
  // 굽기 둘 · 훈제 둘 — 같은 모닥불 대기열
  await step(C, '굽기 둘', async () => { send(C, { type: 'cook', recipe: 'meat_game_cooked' }); await sleep(800); send(C, { type: 'cook', recipe: 'meat_game_cooked' }); await sleep(800); });
  await step(C, '훈제 둘', async () => { send(C, { type: 'preserve', recipe: 'smoke_meat', amount: 2 }); await sleep(1000); });
  // 받기 — 구운 것 둘 · 훈제 둘(상한 40분)
  { const T0 = Date.now(); while (Date.now() - T0 < 2400000 && (have(C, 'meat_game_cooked') < 2 || have(C, 'smoked_meat_game') < 2)) { send(C, { type: 'craft_collect', buildingId: fire && fire.id }); await sleep(20000); }
    await step(C, '받음', async () => ({ s: Math.round((Date.now() - T0) / 1000), cooked: have(C, 'meat_game_cooked'), smoked: have(C, 'smoked_meat_game') })); }
  for (const [k, n] of [['meat_game_cooked', 2], ['smoked_meat_game', 2]]) if (have(C, k) < n) { rec.fallback.push(k + ' ' + have(C, k) + ' → ' + n + ' (메움)'); send(C, { type: '__e2e_give', items: { [k]: n - have(C, k) } }); await sleep(1500); }
  await step(C, '상자에 하나씩', async () => { if (!chest) return 'no chest'; for (const it of IT) { const i0 = JSON.stringify(C.inv); send(C, { type: 'chest_put', buildingId: chest.id, item: it, amount: 1 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); } });
  rec.watch = []; rec.watch.push(Object.assign({ min: 0 }, await L3(C, chest))); save(); console.log(JSON.stringify(rec.watch[0]));
  const W0 = Date.now(); for (let i = 1; i <= Math.floor(WATCH / 2); i++) { await sleep(Math.max(0, W0 + i * 120000 - Date.now())); rec.watch.push(Object.assign({ min: +((Date.now() - W0) / 60000).toFixed(2) }, await L3(C, chest))); save(); console.log(JSON.stringify(rec.watch[rec.watch.length - 1])); }
  if (ARM === 'A') {
    rec.before = await L3(C, chest); save(); console.log('앞', JSON.stringify(rec.before));
    close(C); await sleep(2000);
    z.kill('SIGTERM'); await new Promise((r) => z.on('exit', r)); c.kill('SIGTERM'); await new Promise((r) => c.on('exit', r));
    fs.writeFileSync(JF, '0');
    c = boot('central.js', CENV, K * D + SHIFT); cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central2 ' + cu.why);
    z = boot('zone.js', ZENV, K * D + SHIFT); zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); rec.reboot = { ok: zu.ok, ms: zu.ms, why: zu.why };
    await sleep(8000); C = await connect(); rec.idle2 = await idle(C, 600000);
    rec.after = await L3(C, chest); rec.zlog = zoneLogPop(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log')); save(); console.log('뒤', JSON.stringify(rec.after), JSON.stringify(rec.zlog));
  }
  close(C); z.kill('SIGTERM'); c.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); await sleep(1000);
  save(); console.log('RC=0'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
