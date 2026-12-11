#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2060 봇 · 제품 무변) 플레이어가 혼자 모으는 빠르기 — 10분 판 하나씩(가짜 소켓 · 화면 반복 채집과 같은 1초 한 타)
//   쓰는 법: T2060_ARM=<wood|stone|forage|fish> T2060_VIL=<마을> T2054_SEED_DB=<날 100 db> node 계측/T2060_2026-12-11/bot60g.js <출력 폴더>
//   wood = 조잡한 돌도끼로 가까운 나무 · stone = 조잡한 곡괭이로 가까운 바위(+ 자갈) · forage = 먹을 것 자연물(덤불 · 나물 · 버섯 · 벌집 · 열매 나무) · fish = 막대 낚싯대로 물가에서 던지고 입질에 챔
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const ARM = process.env.T2060_ARM || 'wood', VIL = process.env.T2060_VIL || '임업1';
const OUT = path.resolve(process.argv[2] || `/home/user/t2060/g-${ARM}`); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2060_MIN || 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { arm: ARM, vil: VIL, min: MIN, err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
const FOOD_RES = new Set(['berry_bush', 'herb', 'mushroom_patch', 'greens_patch', 'beehive', 'wild_vine']);
const want = (r) => ARM === 'wood' ? r.type === 'tree' : ARM === 'stone' ? r.type === 'rock' : ARM === 'forage' ? (FOOD_RES.has(r.type) || (r.type === 'tree' && r.fruit)) : false;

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

async function gatherArm(C) {
  const black = new Set(); const t0 = Date.now(); const A = { targets: 0, hits: 0, walkMs: 0, byType: {} };
  while (Date.now() - t0 < MIN * 60000) {
    let best = null, bd = 1e9;
    for (const r of C.res.values()) { if (black.has(r.id) || !want(r)) continue; const d = Math.hypot(r.x - C.me.x, r.y - C.me.y); if (d < bd) { bd = d; best = r; } }
    if (!best) { A.none = (A.none | 0) + 1; await sleep(2000); continue; }
    black.add(best.id); A.targets++;
    const tw = Date.now(); const d = await walkTo(C, best.x, best.y, 40, Math.min(60000, MIN * 60000 - (Date.now() - t0))); A.walkMs += Date.now() - tw;
    if (d > 47) { A.unreach = (A.unreach | 0) + 1; (A.unreachD = A.unreachD || []).push(Math.round(d)); continue; }
    const i0 = invSnap(C); let still = 0;
    for (let k = 0; k < 40 && Date.now() - t0 < MIN * 60000; k++) {
      const before = JSON.stringify(C.inv);
      if (ARM === 'forage' && best.type === 'tree') send(C, { type: 'pick_fruit', resId: best.id }); else send(C, { type: 'gather', resId: best.id });
      A.hits++; await sleep(1000);
      if (!C.res.has(best.id)) break;
      if (JSON.stringify(C.inv) === before) { if (++still >= 3) break; } else still = 0;
    }
    const dd = delta(i0, invSnap(C)); const bt = A.byType[best.type] = A.byType[best.type] || { n: 0, got: {} }; bt.n++; for (const [k, v] of Object.entries(dd)) bt.got[k] = +(((bt.got[k] || 0) + v)).toFixed(3);
  }
  return A;
}
async function fishArm(C) {
  // 물가 찾기 — 자리를 넓혀 가며 던져 본다(서버가 "물에 닿지 않습니다"면 옮김)
  const A = { casts: 0, strikes: 0, moves: 0 }; const t0 = Date.now(); let ang = 0, rad = 200;
  while (Date.now() - t0 < MIN * 60000) {
    const n0 = C.notices.length; C.fish = null; send(C, { type: 'fish_cast' }); A.casts++; await sleep(700);
    const said = C.notices.slice(n0).map((x) => x[1]).join(' ');
    if (!C.fish || C.fish.state !== 'wait') {
      A.moves++; ang += 1.1; rad += 60; const cx = C.me.x + Math.cos(ang) * rad, cy = C.me.y + Math.sin(ang) * rad;
      if (/낚싯대/.test(said)) { A.rods = (A.rods | 0) + 1; if (A.rods > 30) { A.noRod = said; break; } send(C, { type: 'craft', recipe: 'crude_rod' }); await sleep(1200); send(C, { type: 'equip', tool: 'crude_rod' }); await sleep(800); continue; }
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

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    ZONE_TEST_INV: 'twig:60,fiber:90,pebble:30' });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const V = (info.villages || []).find((v) => v.name === VIL); if (!V) throw new Error('마을 없음 ' + VIL);
  const C = await connect(V.vid); await sleep(4000);
  rec.start = { me: C.me && [Math.round(C.me.x), Math.round(C.me.y)], res: C.res.size, types: [...C.res.values()].reduce((o, r) => (o[r.type] = (o[r.type] | 0) + 1, o), {}) };
  const tool = ARM === 'wood' ? 'crude_axe' : ARM === 'stone' ? 'crude_pick' : ARM === 'fish' ? 'crude_rod' : null;
  if (tool) { send(C, { type: 'craft', recipe: tool }); await sleep(1500); send(C, { type: 'equip', tool }); await sleep(1500); }
  rec.prep = C.notices.map((x) => x[1]).slice(-5);
  { const p0 = C.me && [C.me.x, C.me.y]; for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(300); rec.moveTest = [p0, C.me && [C.me.x, C.me.y], C.me && C.me.hp]; save(); }
  const i0 = invSnap(C); const t0 = Date.now(), n0 = C.notices.length;
  rec.A = ARM === 'fish' ? await fishArm(C) : await gatherArm(C);
  rec.sec = Math.round((Date.now() - t0) / 1000); rec.got = delta(i0, invSnap(C));
  rec.perHour = Object.fromEntries(Object.entries(rec.got).map(([k, v]) => [k, +(v * 3600 / rec.sec).toFixed(1)]));
  rec.fishKg = C.notices.slice(n0).reduce((s2, x) => { const m = /^\S+ ([\d.]+)kg ×(\d+)/.exec(x[1]); return s2 + (m ? +m[1] * +m[2] : 0); }, 0); rec.fishN = C.notices.slice(n0).filter((x) => /kg ×\d/.test(x[1])).length;
  rec.notices = [...new Set(C.notices.slice(n0).map((x) => x[1]))].slice(0, 40);
  save(); console.log('DONE', JSON.stringify(rec.perHour)); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
