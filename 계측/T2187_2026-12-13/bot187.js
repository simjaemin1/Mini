#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2187 봇) 빈손 손님이 어촌에서 낚싯대 → 낚기 → 모닥불 → 굽기 → 먹기까지 걸린 분 · 한 시간 열량 · 갯벌 전복 · 숲 버섯 줍기 → 먹기(진짜 소켓 · 실제 길)
//   쓰는 법: T2187_VIL=<어촌> T2054_SEED_DB=<넷 켬 날 100 db> T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 node 계측/T2187_2026-12-13/bot187.js <출력 폴더>
//   ★도구 재료(잔가지 · 풀 · 자갈)만 쥐여 준다(ZONE_TEST_INV — T2060 판과 같음) · 통나무는 손님 계정 복원이 덮어 직접 벤다
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const VIL = process.env.T2187_VIL || '어촌1';
const OUT = path.resolve(process.argv[2] || `/home/user/t2060/g-${ARM}`); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2187_MIN || 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { vil: VIL, min: MIN, err: null, steps: [] };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
const FOOD_RES = new Set(['berry_bush', 'herb', 'mushroom_patch', 'greens_patch', 'beehive', 'wild_vine']);

function connect(vid) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: '채집봇', color: '#3a7a30' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`, { maxPayload: 1 << 30 });
    const C = { ws, pid: null, me: null, inv: {}, notices: [], res: new Map(), seq: 0, fish: null };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    const addR = (r) => { if (r && r.id != null) C.res.set(r.id, r); };
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; for (const r of m.resources || []) addR(r); clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'resources_spawn') for (const r of m.resources || []) addR(r);
      else if (m.type === 'resource_spawn' || m.type === 'resource_update') addR(m.resource || m);
      else if (m.type === 'resources_removed') for (const id of m.ids || []) C.res.delete(id);
      else if (m.type === 'resource_removed') C.res.delete(m.id);
      else if (m.type === 'fish_state') C.fish = Object.assign({ at: t }, m);
      else if (m.type === 'gauges') { C.hunger = m.hunger; if (m.ate) C.ate = (C.ate | 0) + 1; }
      else if (m.type === 'building_added' && m.building && m.building.type === 'campfire') C.fire = m.building;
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
    if (d < lastD - 8) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 2500) { side = (side + 1) % 3; lastAt = Date.now(); if (side === 0) break; }
    const a = Math.atan2(dy, dx) + (side === 1 ? Math.PI / 2 : side === 2 ? -Math.PI / 2 : 0); send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33);
  }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(150);
  return C.me ? Math.hypot(x - C.me.x, y - C.me.y) : 1e9;
}
const invSnap = (C) => Object.assign({}, C.inv);
const delta = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (+b[k] || 0) - (+a[k] || 0); if (Math.abs(d) > 1e-9) o[k] = +d.toFixed(3); } return o; };


const K = require(path.join(ROOT, 'server/kcal.js'));
const t00 = Date.now();
const mark = (C, what, extra) => { const s = { what, min: +((Date.now() - t00) / 60000).toFixed(2), hunger: C.hunger, ...(extra || {}) }; rec.steps.push(s); save(); console.log('STEP', JSON.stringify(s)); };
const FISH = new Set(require(path.join(ROOT, 'server/fishing.js')).FISH_ITEMS);
const fishHeld = (C) => Object.entries(C.inv).filter(([k, v]) => FISH.has(k) && k !== 'fish' && v > 0);
async function fishUntil(C, wantN, capMs) {
  const A = { casts: 0, strikes: 0, moves: 0 }; const t0 = Date.now(); let ang = 0, rad = 200;
  while (Date.now() - t0 < capMs) {
    if (wantN && fishHeld(C).reduce((s, [, v]) => s + v, 0) >= wantN) break;
    const n0 = C.notices.length; C.fish = null; send(C, { type: 'fish_cast' }); A.casts++; await sleep(700);
    const said = C.notices.slice(n0).map((x) => x[1]).join(' ');
    if (!C.fish || C.fish.state !== 'wait') {
      A.moves++; ang += 1.1; rad += 60; const cx = C.me.x + Math.cos(ang) * rad, cy = C.me.y + Math.sin(ang) * rad;
      if (/낚싯대가 있어야|낚싯대/.test(said)) { A.rods = (A.rods | 0) + 1; if (A.rods > 8) break; send(C, { type: 'craft', recipe: 'crude_rod' }); await sleep(1200); send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(800); continue; }
      await walkTo(C, cx, cy, 30, 8000); continue;
    }
    rad = 200;
    const tw = Date.now(); while (Date.now() - tw < 30000 && !(C.fish && C.fish.state === 'bite')) await sleep(50);
    if (C.fish && C.fish.state === 'bite') { await sleep(250); send(C, { type: 'fish_strike' }); A.strikes++; }
    const tf = Date.now(); while (Date.now() - tf < 15000 && C.fish && C.fish.state !== 'idle') await sleep(100);
    await sleep(300);
  }
  return A;
}
async function chopWood(C, n, capMs) {
  const t0 = Date.now(); const black = new Set(); const n0 = C.notices.length; rec.chop = { trees: 0, far: [], hits: 0 };
  while (Date.now() - t0 < capMs && (C.inv.wood || 0) < n) {
    let best = null, bd = 1e9; for (const r of C.res.values()) { if (black.has(r.id) || r.type !== 'tree') continue; const d = Math.hypot(r.x - C.me.x, r.y - C.me.y); if (d < bd) { bd = d; best = r; } }
    if (!best) { await sleep(1500); continue; }
    black.add(best.id); rec.chop.trees++; const d = await walkTo(C, best.x, best.y, 40, 40000); if (d > 47) { rec.chop.far.push(Math.round(d)); continue; }
    let still = 0; for (let k = 0; k < 40 && (C.inv.wood || 0) < n; k++) { const b = JSON.stringify(C.inv); send(C, { type: 'gather', resId: best.id }); rec.chop.hits++; await sleep(1000); if (!C.res.has(best.id)) break; if (JSON.stringify(C.inv) === b) { if (++still >= 4) break; } else still = 0; }
  }
  rec.chop.said = [...new Set(C.notices.slice(n0).map((x) => x[1]))].slice(0, 12);
}
async function eat(C, item) { const h0 = C.hunger; const n0 = C.notices.length; send(C, { type: 'eat', item, amount: 1 }); await sleep(900); return { item, h0, h1: C.hunger, said: C.notices.slice(n0).map((x) => x[1]).join(' | ').slice(0, 160) }; }
async function cookAll(C) {
  const out = [];
  for (const [sp, n] of fishHeld(C)) for (let i = 0; i < n; i++) { const n0 = C.notices.length; send(C, { type: 'cook', recipe: 'grilled_' + sp }); await sleep(700); out.push({ sp, said: C.notices.slice(n0).map((x) => x[1]).join(' | ').slice(0, 140) }); }
  return out;
}
async function collectAll(C, capMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < capMs) { send(C, { type: 'craft_collect', buildingId: C.fire.id }); await sleep(3000); if (Object.keys(C.inv).some((k) => /^grilled_/.test(k) && C.inv[k] > 0) && !fishHeld(C).length) { await sleep(1500); send(C, { type: 'craft_collect', buildingId: C.fire.id }); await sleep(1500); break; } }
}
async function placeFire(C) {
  send(C, { type: 'craft_building', recipe: 'item_campfire' }); await sleep(1200);
  for (const [dx, dy] of [[48, 0], [-48, 0], [0, 48], [0, -48], [96, 0], [-96, 0], [0, 96], [0, -96], [96, 96], [-96, -96]]) { send(C, { type: 'place_building', itemType: 'item_campfire', atX: C.me.x + dx, atY: C.me.y + dy }); await sleep(900); if (C.fire) break; }
}
async function spiralGather(C, test, capMs) {   // 땅 채집(개체 없이) — 둘레를 넓혀 걸으며 E, 알림이 test 에 맞으면 멈춤
  const t0 = Date.now(); let ang = 0, rad = 64; const cx0 = C.me.x, cy0 = C.me.y;
  while (Date.now() - t0 < capMs) {
    const n0 = C.notices.length; send(C, { type: 'gather' }); await sleep(1100);
    const said = C.notices.slice(n0).map((x) => x[1]).join(' ');
    if (test(said)) return said;
    if (/갯벌\(/.test(said)) { const a = Math.random() * 6.28; await walkTo(C, C.me.x + Math.cos(a) * 36, C.me.y + Math.sin(a) * 36, 12, 2000); continue; }   // 갯벌 위 — 옆 칸으로만
    ang += 0.9; rad += 24; await walkTo(C, cx0 + Math.cos(ang) * rad, cy0 + Math.sin(ang) * rad, 24, 6000);
  }
  return null;
}

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    ZONE_TEST_INV: process.env.T2187_INV || 'twig:6,fiber:8,pebble:4' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const V = (info.villages || []).find((v) => v.name === VIL); if (!V) throw new Error('마을 없음 ' + VIL);
  const C = await connect(V.vid); await sleep(4000);
  for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(500);
  rec.start = { me: C.me && [Math.round(C.me.x), Math.round(C.me.y)], inv: Object.assign({}, C.inv), types: [...C.res.values()].reduce((o, r) => (o[r.type] = (o[r.type] | 0) + 1, o), {}) };
  mark(C, '접속');
  send(C, { type: 'craft', recipe: 'crude_rod' }); await sleep(1200); send(C, { type: 'craft', recipe: 'crude_axe' }); await sleep(1200); send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(1000);
  mark(C, '낚싯대 · 돌도끼 만듦', { inv: Object.assign({}, C.inv), said: C.notices.slice(-4).map((x) => x[1]) });
  const startX = C.me.x, startY = C.me.y;
  const fA = await fishUntil(C, 2, 12 * 60000); mark(C, '물고기 2 마리', { fish: Object.fromEntries(fishHeld(C)), A: fA });
  send(C, { type: 'equip', tool: 'crude_axe' }); await sleep(800);
  await chopWood(C, 3, 8 * 60000); mark(C, '통나무 3', { wood: C.inv.wood || 0 });
  await placeFire(C); if (!C.fire && (C.inv.item_campfire_t2187 || 0) > 0) {} if (!C.fire && process.env.T2187_FIRE_FALLBACK && (C.inv.item_campfire || 0) > 0) { rec.fireFallback = true; for (const [dx, dy] of [[48, 0], [-48, 0], [0, 48], [0, -48], [96, 0]]) { send(C, { type: 'place_building', itemType: 'item_campfire', atX: C.me.x + dx, atY: C.me.y + dy }); await sleep(900); if (C.fire) break; } }
  mark(C, '모닥불', { fire: !!C.fire, said: C.notices.slice(-3).map((x) => x[1]) });
  if (C.fire) { await walkTo(C, C.fire.x, C.fire.y, 40, 20000); rec.cook = await cookAll(C); mark(C, '불에 얹음', { cook: rec.cook });
    await collectAll(C, 6 * 60000); mark(C, '구운 것 받음', { grilled: Object.fromEntries(Object.entries(C.inv).filter(([k]) => /^grilled_/.test(k))) });
    rec.ateFish = []; for (const k of Object.keys(C.inv).filter((k) => /^grilled_/.test(k) && C.inv[k] > 0)) rec.ateFish.push(Object.assign(await eat(C, k), { kcal: K.kcalOf(k.replace('grilled_', '')) * 1.12 }));
    mark(C, '구운 생선 먹음(첫 끼)', { ate: rec.ateFish }); }
  const tidal = await spiralGather(C, (s) => /갯벌\(/.test(s) && /전복/.test(s), 7 * 60000); rec.tidal = tidal; mark(C, '갯벌', { said: tidal, abalone: C.inv.abalone || 0, oyster: C.inv.oyster || 0 });
  if ((C.inv.abalone || 0) > 0) rec.eatAbalone = await eat(C, 'abalone');
  rec.tidalSaid = [...new Set(C.notices.map((x) => x[1]).filter((t) => /갯벌|굴|전복|해조|물때|물이/.test(t)))].slice(0, 12);
  if ((C.inv.oyster || 0) > 0) rec.eatOyster = await eat(C, 'oyster');
  // 남은 시간: 낚기만(한 시간 열량 날치 = 낚은 종 열량 × 1.12 ÷ 2,450)
  send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(800);
  const fishLeft = Math.max(0, MIN * 60000 - (Date.now() - t00) - 6 * 60000);
  const inv0 = Object.assign({}, C.inv); const tF = Date.now(); const fB = await fishUntil(C, 0, fishLeft);
  const got = {}; for (const [k, v] of fishHeld(C)) { const d = v - (inv0[k] || 0); if (d > 0) got[k] = d; }
  const kcal = Object.entries(got).reduce((s, [k, n]) => s + K.kcalOf(k) * n * 1.12, 0); const hr = (Date.now() - tF) / 3600000;
  rec.fishHour = { min: +((Date.now() - tF) / 60000).toFixed(1), got, kcalCooked: Math.round(kcal), dayPerHour: hr > 0 ? +(kcal / 2450 / hr).toFixed(2) : null, A: fB };
  mark(C, '낚기 판 끝', { fishHour: rec.fishHour });
  // 갯벌 전복 · 숲 버섯(남은 몇 분)
  let mush = null, md = 1e9; for (const r of C.res.values()) { if (r.type !== 'mushroom_patch') continue; const d = Math.hypot(r.x - C.me.x, r.y - C.me.y); if (d < md) { md = d; mush = r; } }
  rec.mushDist = mush ? Math.round(md) : null;
  if (mush && md < 3000) { await walkTo(C, mush.x, mush.y, 40, 90000); for (let k = 0; k < 6 && !(C.inv.mushroom > 0); k++) { send(C, { type: 'gather', resId: mush.id }); await sleep(1000); } if (C.inv.mushroom > 0) rec.eatMush = await eat(C, 'mushroom'); }
  mark(C, '버섯', { mushDist: rec.mushDist, eat: rec.eatMush || null });
  rec.notices = [...new Set(C.notices.map((x) => x[1]))].slice(-60);
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
