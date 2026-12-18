#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2206 봇 · 값 무변) T2197 bot97 + 먹고 마심: 허기 45 밑이면 가방의 버섯 · 나물 · 꿀을 먹고, 갈증 45 밑이면 가까운 물웅덩이에서 마신다. 한 시간 딴 수는 따기마다 합.
//   쓰는 법: T450_WILD_GROVES=1 T2197_VIL=임업1 T2197_MIN=60 T2054_SEED_DB=<넷 켬 날 100 db> T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 node 계측/T2206_2026-12-13/bot06.js <출력 폴더>
//   ★가방은 손님 기본 그대로(ZONE_TEST_INV 안 줌) · 군락은 AOI(800 px) 안에서만 보이니 안 보이면 나선으로 걷는다.
'use strict';
// [T2222] bot17 + `T2222_DAY`(서버 철 시계 `__e2e_clock` · 존 E2E_GIVE=1) · 철 밖(`wsOff`) 군락은 안 노림(사람 눈에 안 보이거나 꿀이 안 참).
// [T2217] bot06 + 밭 id · 자리 · 체력 · 걸은 몫 · 딴 자리가 다시 섰나. 쓰는 법은 bot06 과 같음(T2197_VIL · T2197_MIN · T2054_SEED_DB).
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const VIL = process.env.T2197_VIL || '임업1';
const OUT = path.resolve(process.argv[2] || '/home/user/t2206/bot'); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2197_MIN || 60);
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
      else if (m.type === 'gauges') { C.hunger = m.hunger; if (m.thirst != null) C.thirst = m.thirst; if (m.ate) C.ate = (C.ate | 0) + 1; }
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



// ★숲 마을은 줄기 충돌(줄기 ≤ 9 + 몸 6 px · 바위 14 + 6)이 촘촘해 곧게 못 간다 → 받은 개체(나무 · 바위 · 광석)로 8 px 칸 A* 를 짓고 마디를 따라 걷는다(봇 쪽 길찾기 · 서버 무변).
function pathTo(C, x, y) {
  const G = 8, sx = C.me.x, sy = C.me.y, pad = 240;
  const x0 = Math.min(sx, x) - pad, y0 = Math.min(sy, y) - pad, W = Math.ceil((Math.abs(x - sx) + 2 * pad) / G), H = Math.ceil((Math.abs(y - sy) + 2 * pad) / G);
  if (W * H > 400000) return null;
  const bl = new Uint8Array(W * H);
  for (const r of C.res.values()) { const R = r.type === 'tree' ? 17 : (r.type === 'rock' || r.type === 'ore') ? 22 : 0; if (!R) continue; if (r.x < x0 - R || r.y < y0 - R || r.x > x0 + W * G + R || r.y > y0 + H * G + R) continue;
    for (let gx = Math.floor((r.x - R - x0) / G); gx <= Math.ceil((r.x + R - x0) / G); gx++) for (let gy = Math.floor((r.y - R - y0) / G); gy <= Math.ceil((r.y + R - y0) / G); gy++) { if (gx < 0 || gy < 0 || gx >= W || gy >= H) continue; if (Math.hypot(x0 + gx * G - r.x, y0 + gy * G - r.y) < R) bl[gy * W + gx] = 1; } }
  const s = Math.round((sx - x0) / G) + Math.round((sy - y0) / G) * W, gx = Math.round((x - x0) / G), gy = Math.round((y - y0) / G); bl[s] = 0;
  const prev = new Int32Array(W * H).fill(-1), dist = new Float64Array(W * H).fill(Infinity); dist[s] = 0; const open = [[0, s]]; let goal = -1, it = 0;
  while (open.length && it++ < 300000) { let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i; const [, u] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    const ux = u % W, uy = (u / W) | 0; if (Math.hypot(ux - gx, uy - gy) * G < 30) { goal = u; break; }
    for (const [dx, dy, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) { const vx = ux + dx, vy = uy + dy; if (vx < 0 || vy < 0 || vx >= W || vy >= H) continue; const v = vy * W + vx; if (bl[v]) continue; const nd = dist[u] + c; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; open.push([nd + Math.hypot(vx - gx, vy - gy), v]); } } }
  if (goal < 0) return null; const pts = []; for (let u = goal; u !== s && u >= 0; u = prev[u]) pts.push([x0 + (u % W) * G, y0 + ((u / W) | 0) * G]); pts.reverse();
  const out = []; for (let i = 0; i < pts.length; i += 3) out.push(pts[i]); if (pts.length) out.push(pts[pts.length - 1]); return out;
}
async function goTo(C, x, y, near, capMs) {
  const t0 = Date.now(); let d = Math.hypot(x - C.me.x, y - C.me.y);
  for (let tries = 0; tries < 3 && d > near && Date.now() - t0 < capMs; tries++) {
    const P = pathTo(C, x, y); if (!P) return walkTo(C, x, y, near, capMs - (Date.now() - t0));
    for (const [px, py] of P) { await walkTo(C, px, py, 6, 4000); if (Date.now() - t0 > capMs) break; }
    d = await walkTo(C, x, y, near, 3000);
  }
  return d;
}

const K = require(path.join(ROOT, 'server/kcal.js'));
const t00 = Date.now();
const mark = (C, what, extra) => { const s = { what, min: +((Date.now() - t00) / 60000).toFixed(2), hunger: C.hunger, ...(extra || {}) }; rec.steps.push(s); save(); console.log('STEP', JSON.stringify(s)); };
const WILD = { mushroom_patch: 'mushroom', greens_patch: 'vegetable', beehive: 'honey' };
async function eat(C, item) { const h0 = C.hunger; const n0 = C.notices.length; send(C, { type: 'eat', item, amount: 1 }); await sleep(900); return { item, h0, h1: C.hunger, said: C.notices.slice(n0).map((x) => x[1]).join(' | ').slice(0, 160) }; }

async function care(C) {
  if (C.hunger != null && C.hunger < 45) { for (const it of ['honey', 'vegetable', 'mushroom']) { while ((+C.inv[it] || 0) > 0 && C.hunger < 80) { const e = await eat(C, it); (rec.ate = rec.ate || []).push([it, +((Date.now() - t00) / 60000).toFixed(1), e.h0, e.h1]); if (e.h1 === e.h0) break; } if (C.hunger >= 80) break; } }
  if (C.thirst != null && C.thirst < 45) {
    let w = null, wd = 1e9; for (const r of C.res.values()) { if (r.type !== 'water_pool') continue; const d = Math.hypot(r.x - C.me.x, r.y - C.me.y); if (d < wd) { wd = d; w = r; } }
    const t0 = Date.now(); if (w) await goTo(C, w.x, w.y, 40, 90000);
    for (let k = 0; k < 6 && C.thirst < 90; k++) { send(C, w ? { type: 'gather', resId: w.id } : { type: 'gather' }); await sleep(900); }
    (rec.drank = rec.drank || []).push([+((Date.now() - t00) / 60000).toFixed(1), w ? Math.round(wd) : null, C.thirst, Math.round((Date.now() - t0) / 1000)]);
  }
}
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined, E2E_GIVE: '1' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const V = (info.villages || []).find((v) => v.name === VIL); if (!V) throw new Error('마을 없음 ' + VIL);
  const C = await connect(V.vid); await sleep(4000);
  if (process.env.T2222_DAY) { send(C, { type: '__e2e_clock', day: +process.env.T2222_DAY, night: false }); await sleep(3000); rec.day = +process.env.T2222_DAY; }
  //   ★startinfo 의 마을 칸(cx · cy) 곁으로 디버그 워프(T2193 bot93 꼴 · 손님은 계정 복원 자리에 뜰 수 있다)
  send(C, { type: 'teleport_debug', x: V.cx * 32 + 40, y: V.cy * 32 + 40 }); await sleep(4000);
  for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(500);
  const types = () => [...C.res.values()].reduce((o, r) => (o[r.type] = (o[r.type] | 0) + 1, o), {});
  rec.start = { me: C.me && [Math.round(C.me.x), Math.round(C.me.y)], inv: Object.assign({}, C.inv), types: types() };
  mark(C, '접속', { types: rec.start.types });
  const inv0 = Object.assign({}, C.inv); const done = new Set(); var WALK = { ms: 0, search: 0 }; const firsts = {}; rec.picks = [];
  let ang = 0, rad = 300; const sx = C.me.x, sy = C.me.y;
  while (Date.now() - t00 < MIN * 60000) {
    await care(C);
    let best = null, bd = 1e9; for (const r of C.res.values()) { if (!WILD[r.type] || done.has(r.id) || r.wsOff) continue; const d = Math.hypot(r.x - C.me.x, r.y - C.me.y); if (d < bd) { bd = d; best = r; } }
    if (!best) { ang += 0.9; rad += 120; const _w1 = Date.now(); await goTo(C, sx + Math.cos(ang) * rad, sy + Math.sin(ang) * rad, 60, 30000); WALK.ms += Date.now() - _w1; WALK.search++; continue; }
    done.add(best.id); const _w0 = Date.now(); const d = await goTo(C, best.x, best.y, 40, 60000); WALK.ms += Date.now() - _w0; if (d > 50) { console.log('FAR', best.type, Math.round(d), Math.round(bd)); (rec.far = rec.far || []).push(Math.round(d)); continue; }
    const it = WILD[best.type]; const b0 = +C.inv[it] || 0; const n0 = C.notices.length;
    for (let k = 0; k < 12; k++) { send(C, { type: 'gather', resId: best.id }); await sleep(1000); if (!C.res.has(best.id) || (+C.inv[it] || 0) > b0) { if (!C.res.has(best.id)) break; } }
    const got = (+C.inv[it] || 0) - b0; console.log('PICK', best.type, Math.round(d), got, JSON.stringify(C.notices.slice(n0).map((x) => x[1]).slice(0, 2))); rec.picks.push({ id: best.id, x: Math.round(best.x), y: Math.round(best.y), hp0: best.hp, maxHp: best.maxHp, type: best.type, got, min: +((Date.now() - t00) / 60000).toFixed(2), said: C.notices.slice(n0).map((x) => x[1]).slice(0, 2) });
    if (got > 0 && !firsts[it]) { firsts[it] = true; const e = await eat(C, it); mark(C, '첫 ' + it + ' 먹음', { eat: e, kcal: K.kcalOf(it) }); }
  }
  // [T2217] 걸은 몫 · 딴 밭 수 · 딴 자리가 판 안에 다시 섰나(같은 id 또는 같은 자리 32 px 안)
  rec.walk = { ms: WALK.ms, search: WALK.search, pct: +(100 * WALK.ms / (Date.now() - t00)).toFixed(1) };
  const ids = new Set(rec.picks.filter((p) => p.got > 0).map((p) => p.id)); rec.patches = ids.size;
  rec.backInView = [...C.res.values()].filter((r) => ids.has(r.id) || rec.picks.some((p) => p.got > 0 && Math.hypot(p.x - r.x, p.y - r.y) < 32 && r.type === p.type)).map((r) => ({ id: r.id, type: r.type, hp: r.hp, maxHp: r.maxHp }));
  const picked = {}; for (const p of rec.picks) { const it = WILD[p.type]; picked[it] = (picked[it] | 0) + p.got; }
  const pk = Object.entries(picked).reduce((s2, [k, n]) => s2 + K.kcalOf(k) * n, 0); rec.picked = { got: picked, kcal: Math.round(pk), dayPerHour: +(pk / 2450 / ((Date.now() - t00) / 3600000)).toFixed(2) };
  const gotAll = {}; for (const it of Object.values(WILD)) { const dlt = (+C.inv[it] || 0) - (+inv0[it] || 0) + (firsts[it] ? 1 : 0); if (dlt > 0) gotAll[it] = dlt; }
  const kcal = Object.entries(gotAll).reduce((s, [k, n]) => s + K.kcalOf(k) * n, 0); const hr = (Date.now() - t00) / 3600000;
  if (process.env.T2222_END_FLIP) { send(C, { type: '__e2e_clock', day: +process.env.T2222_END_FLIP, night: false }); await sleep(12000); rec.endFlip = +process.env.T2222_END_FLIP; }   // 철 바꾸는 날 한 번 — 훑기 ms 는 hook22 가 적는다
  rec.hour = { min: +((Date.now() - t00) / 60000).toFixed(1), got: gotAll, kcal: Math.round(kcal), dayPerHour: +(kcal / 2450 / hr).toFixed(2), seen: types() };
  mark(C, '판 끝', { hour: rec.hour, picked: rec.picked, drank: (rec.drank || []).length, ate: (rec.ate || []).length });
  rec.notices = [...new Set(C.notices.map((x) => x[1]))].slice(-40);
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
