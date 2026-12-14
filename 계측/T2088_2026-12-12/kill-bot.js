#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2088 판 자 · 제품 무변)
// T2088 — 강제 종료 때 플레이어가 무엇을 잃나: 운영 접속 길(소켓 · 계정 이름/비밀번호)의 봇이 여섯 일을 한 뒤 존만 SIGKILL → 같은 DB 로 다시 띄워 다시 접속 → 가방 · 지은 것 · 상자 · 불 · 땅 · 밭.
//   일: ㉠ 캐기(가까운 덤불 · 풀 · gather 셋 — 나무는 돌도끼가 있어야 벤다) ㉡ 벽 짓기(item_wall) ㉢ 상자 짓기 → 조약돌 3 넣기 → 1 꺼내기 ㉣ 모닥불 짓기 → 통나무 넣기(fire_feed · `T1565_FIRE_FUEL` 켬 판만 문이 있다)
//       ㉤ 땅에 조약돌 1 버리기 → 다시 줍기 → 잔가지 1 버리기(남김) ㉥ 상추 심기(seed_lettuce · 가을에 되는 씨 · 밭은 심기가 스스로 일군다)
//   죽이는 때: K5 = 마지막 일 5초 뒤 · K60 = 60초 뒤 · KP = 마지막 일 뒤 주기 저장(central 행이 바뀐 것)을 본 바로 뒤.
//   central 은 안 죽인다(SQLite 동기 쓰기 · 받은 행은 디스크에 있다) — 존만 죽인다.
// 쓰는 법: node 계측/T2088_2026-12-12/kill-bot.js <출력 폴더> <K5|K60|KP> [fire]   (central 3010 · zone 3020)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { DatabaseSync } = require('node:sqlite');
const OUT = path.resolve(process.argv[2]), KILL = process.argv[3] || 'K5', FIRE = process.argv[4] === 'fire';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
const procs = [];
let bootN = 0;
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const INV = 'item_wall:2,item_chest:1,item_campfire:1,pine_log:4,pebble:6,twig:4,seed_lettuce:4,plank:4';
const ZENV = { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', ZONE_TEST_INV: INV, ...(FIRE ? { T1565_FIRE_FUEL: '1' } : {}) };
const rec = { kill: KILL, fire: FIRE, inv: INV, steps: [], err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));

function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2088', password: 'pw2088pw', color: '#a05a20' });
    const ws = new WebSocket(`ws://localhost:3020/?${q}`);
    const C = { ws, pid: null, me: null, inv: {}, notices: [], bld: new Map(), gi: new Map(), seq: 0, types: {}, res: new Map(), added: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 90000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      C.types[m.type] = (C.types[m.type] | 0) + 1;
      if (Array.isArray(m.resources)) for (const r of m.resources) if (r && r.id != null) C.res.set(r.id, r);
      if (m.type === 'welcome') { const sf = m.self || m; C.pid = m.pid; C.welcome = { x: sf.x, y: sf.y, keys: Object.keys(m) }; C.me = { x: sf.x, y: sf.y }; if (m.inventory) C.inv = Object.assign({}, m.inventory); clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      if (m.type === 'welcome' || /init|snapshot|state/.test(m.type)) for (const k of ['buildings', 'groundItems', 'ground', 'items']) if (Array.isArray(m[k])) for (const o of m[k]) { if (o && o.item !== undefined && o.id) C.gi.set(o.id, o); else if (o && o.type && o.id != null) C.bld.set(o.id, o); }
      if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'building_added' && m.building) { C.bld.set(m.building.id, m.building); C.added.push(m.building); }
      else if (m.type === 'building_updated' && m.building) C.bld.set(m.building.id, Object.assign(C.bld.get(m.building.id) || {}, m.building));
      else if (m.type === 'building_removed') C.bld.delete(m.id != null ? m.id : m.buildingId);
      else if (m.type === 'resource_removed' || m.type === 'resources_removed') { for (const i of (m.ids || [m.id])) C.res.delete(i); }
      else if (m.type === 'ground_item_added') { const g = m.item || m.gi || m; if (g && g.id) C.gi.set(g.id, g); if (Array.isArray(m.items)) for (const x of m.items) C.gi.set(x.id, x); }
      else if (m.type === 'ground_item_removed') { const ids = m.ids || [m.id || m.giId]; for (const i of ids) C.gi.delete(i); }
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); }
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
const zq = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
const cq = (sql, ...a) => { const d = new DatabaseSync(CDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
const KEYS = ['item_wall', 'item_chest', 'item_campfire', 'pine_log', 'pebble', 'twig', 'seed_lettuce', 'plank', 'wood', 'stone', 'fiber', 'berry'];
const bag = (C) => { const o = {}; for (const k of KEYS) o[k] = +(C.inv[k] || 0); for (const [k, v] of Object.entries(C.inv)) if (!(k in o) && +v) o[k] = +v; return o; };
const world = (owner, near) => {   // 존 DB(디스크) — 봇의 건물 · 상자 안 · 불 · 밭
  const rows = zq('SELECT id, type, x, y, data FROM buildings WHERE owner_id = ?', owner);
  const out = { n: rows.length, by: {}, chest: null, fire: null, farm: [] };
  for (const r of rows) { out.by[r.type] = (out.by[r.type] | 0) + 1; let d = {}; try { d = JSON.parse(r.data || '{}') || {}; } catch (e) {}
    if (r.type === 'chest') out.chest = d.items || d.inv || d.contents || d;
    if (r.type === 'campfire') out.fire = d.fire || null;
    if (r.type === 'farmland') out.farm.push({ crop: d.crop || d.cropId || null, stage: d.stage, k: Object.keys(d).slice(0, 8) }); }
  if (near) { const R = zq('SELECT id, hp, max_hp, type FROM resources WHERE abs(x - ?) < 400 AND abs(y - ?) < 400', near.x, near.y); out.resHp = R.reduce((s, r) => s + r.hp, 0); out.resN = R.length; }
  try { out.soil = zq('SELECT COUNT(*) n FROM soil_cells')[0].n; } catch (e) {}
  return out;
};
const crow = (pid) => { try { const r = cq('SELECT * FROM players WHERE player_id = ?', pid)[0]; if (!r) return null; return { inv: r.inventory_json, wood: r.wood, stone: r.stone, seen: r.last_seen, x: r.last_x, y: r.last_y }; } catch (e) { return { err: e.message }; } };
async function step(C, name, fn) {
  const n0 = C.notices.length; const r = await fn(); await sleep(1500);
  const s = { name, r, notices: C.notices.slice(n0).slice(0, 6), bag: bag(C) }; rec.steps.push(s); save(); return s;
}
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error(cu.why);
  let z = boot('zone.js', ZENV);
  let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error(zu.why);
  await sleep(3000);
  let C = await connect(); await sleep(2000);
  // 나무 곁으로 걷기(일 앞 · 다시 접속으로 제 자리를 읽는다 — 끊을 때 저장되니 일 뒤에는 다시 접속하지 않는다)
  const isTree = (r) => /^(berry_bush|herb)$/.test(String(r.type || ''));   // 나무는 돌도끼(만들어 손에 듦)가 있어야 벤다(T1065 문) — 맨손으로 되는 덤불 · 풀을 캔다(저장 길은 같은 gatherResource → savePlayer)
  const near = () => [...C.res.values()].filter((r) => isTree(r) && r.x != null).map((r) => ({ r, d: Math.hypot(r.x - C.me.x, r.y - C.me.y) })).sort((u, v) => u.d - v.d);
  rec.spawn = { x: C.me.x, y: C.me.y }; rec.resN = C.res.size; rec.treeTypes = [...new Set([...C.res.values()].map((r) => r.type))].slice(0, 30);
  let tree = (near()[0] || {}).r || null; rec.tree = tree && { id: tree.id, type: tree.type, x: tree.x, y: tree.y }; rec.walk = []; let spd = 0.4;
  for (let t = 0; tree && t < 16; t++) {
    const d = Math.hypot(tree.x - C.me.x, tree.y - C.me.y); rec.walk.push({ x: Math.round(C.me.x), y: Math.round(C.me.y), d: Math.round(d) }); save();
    if (d < 40) break;
    const ux = (tree.x - C.me.x) / d, uy = (tree.y - C.me.y) / d;
    const n = Math.min(450, Math.ceil(Math.max(0, d - 26) / (64 / 30 * spd)));   // spd = 지난 걸음에서 잰 빠르기 몫(짐 무게 · 몸)
    const px = C.me.x, py = C.me.y;
    for (let i = 0; i < n; i++) { send(C, { type: 'input', seq: ++C.seq, vx: ux, vy: uy }); await sleep(1000 / 30); }
    for (let i = 0; i < 20; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(1000 / 30); }
    await sleep(800); close(C); await sleep(2500); C = await connect();
    if (!C.res.has(tree.id)) { tree = (near()[0] || {}).r || null; }
    { const mv = Math.hypot(C.me.x - px, C.me.y - py); if (mv > 8) spd = Math.max(0.1, Math.min(1.2, mv / (n * 64 / 30))); rec.walk[rec.walk.length - 1].spd = +spd.toFixed(3); }
  }
  await sleep(1500);
  const me0 = { x: C.me.x, y: C.me.y };
  rec.me0 = me0; rec.bag0 = bag(C); rec.world0 = world('botT2088', me0); rec.crow0 = crow('botT2088'); rec.welcomeKeys = C.welcome.keys; save();
  // 여섯 일
  await step(C, '㉠ 캐기', async () => { for (let i = 0; i < 3; i++) { const n0 = C.notices.length; send(C, tree ? { type: 'gather', resId: tree.id } : { type: 'gather' }); await waitFor(() => C.notices.length > n0, 8000); await sleep(600); } return tree && tree.id; });
  const used = new Set([Math.floor(me0.x / 32) + ',' + Math.floor(me0.y / 32)]);
  const OFFS = [[64, 0], [-64, 0], [0, 64], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64], [96, 32], [-96, 32], [32, 96], [32, -96]];
  async function place(item, type, extra) {
    for (const [dx, dy] of OFFS) {
      const x = me0.x + dx, y = me0.y + dy, key = Math.floor(x / 32) + ',' + Math.floor(y / 32); if (used.has(key)) continue;
      const a0 = C.added.length, n0 = C.notices.length; send(C, Object.assign({ type: 'place_building', itemType: item, floor: 0, atX: Math.round(x), atY: Math.round(y) }, extra || {})); await waitFor(() => C.added.slice(a0).some((o) => o.type === type) || C.notices.length > n0, 8000);
      const b = C.added.slice(a0).find((o) => o.type === type); if (b) { used.add(key); return { id: b.id, dx, dy }; }
    }
    return null;
  }
  let wallR = null, chestR = null, fireR = null;
  await step(C, '㉡ 벽', async () => { wallR = await place('item_wall', 'wall', { dir: 'N' }); return wallR; });
  await step(C, '㉢ 상자 짓기', async () => { chestR = await place('item_chest', 'chest'); return chestR; });
  await step(C, '㉢ 상자 넣기 3 · 꺼내기 1', async () => { if (!chestR) return 'no chest'; const i0 = JSON.stringify(C.inv); send(C, { type: 'chest_put', buildingId: chestR.id, item: 'plank', amount: 3 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); const i1 = JSON.stringify(C.inv); send(C, { type: 'chest_take', buildingId: chestR.id, item: 'plank', amount: 1 }); await waitFor(() => JSON.stringify(C.inv) !== i1, 8000); return chestR.id; });
  await step(C, '㉤ 버리기 · 줍기 · 버려 둠', async () => {
    const g0 = new Set(C.gi.keys()); send(C, { type: 'drop_item', item: 'pebble', amount: 1 });
    const g = await waitFor(() => [...C.gi.keys()].find((k) => !g0.has(k)), 8000); if (g) { send(C, { type: 'pickup_item', giId: g }); await waitFor(() => !C.gi.has(g), 8000); }
    const g1 = new Set(C.gi.keys()); send(C, { type: 'drop_item', item: 'twig', amount: 1 }); await waitFor(() => [...C.gi.keys()].some((k) => !g1.has(k)), 8000);
    return { picked: g || null, left: [...C.gi.keys()].find((k) => !g1.has(k)) || null };
  });
  await step(C, '㉥ 심기', async () => { const n0 = C.notices.length; send(C, { type: 'plant', crop: 'lettuce' }); await waitFor(() => C.notices.length > n0, 8000); });
  // ㉣ 는 맨 뒤 — 불 넣기는 가방을 바로 저장하지 않으니(doFireFeed) 뒤 일의 바로 저장이 가방을 덮지 않게 한다
  await step(C, '㉣ 모닥불 짓기', async () => { fireR = await place('item_campfire', 'campfire'); return fireR; });
  await step(C, '㉣ 통나무 넣기', async () => { if (!fireR) return 'no fire'; const n0 = C.notices.length; send(C, { type: 'fire_feed', id: fireR.id, item: 'pine_log' }); await waitFor(() => C.notices.length > n0, 8000); return fireR.id; });
  rec.bag1 = bag(C); rec.world1 = world('botT2088', me0); rec.crow1 = crow('botT2088'); rec.gi1 = [...C.gi.values()].map((g) => ({ id: g.id, item: g.item, count: g.count }));
  const tAct = Date.now(); save();
  // 죽이는 때
  if (KILL === 'K5') await sleep(5000);
  else if (KILL === 'K60') await sleep(60000);
  else { const c0 = JSON.stringify(crow('botT2088')); let n = 0; while (Date.now() - tAct < 120000) { await sleep(100); const c1 = JSON.stringify(crow('botT2088')); if (c1 !== c0) { n++; break; } } rec.kpWait = Date.now() - tAct; rec.kpSeen = n; }
  rec.crowK = crow('botT2088'); rec.worldK = world('botT2088', me0); rec.killAfterMs = Date.now() - tAct;
  z.kill('SIGKILL'); await new Promise((r) => z.on('exit', r)); close(C); save();
  // 다시 띄움
  await sleep(1500);
  z = boot('zone.js', ZENV);
  zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); rec.reboot = { ok: zu.ok, ms: zu.ms, why: zu.why };
  await sleep(5000);
  C = await connect(); await sleep(5000);
  rec.bag2 = bag(C); rec.world2 = world('botT2088', me0); rec.crow2 = crow('botT2088'); rec.gi2 = [...C.gi.values()].map((g) => ({ id: g.id, item: g.item, count: g.count })); rec.types2 = C.types; rec.me2 = C.me && { x: C.me.x, y: C.me.y };
  const zlog = fs.readFileSync(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log'), 'utf8');
  rec.rebootErr = zlog.split('\n').filter((l) => /uncaught|Error|✗✗/.test(l) && !/ExperimentalWarning/.test(l)).slice(0, 10);
  close(C); save();
  z.kill('SIGTERM'); await sleep(3000);
  console.log(JSON.stringify({ kill: KILL, fire: FIRE, bag0: rec.bag0, bag1: rec.bag1, bag2: rec.bag2, world0: rec.world0, world1: rec.world1, world2: rec.world2, gi1: rec.gi1, gi2: rec.gi2, rebootErr: rec.rebootErr, killAfterMs: rec.killAfterMs }, null, 0));
  process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
