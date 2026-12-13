#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2193 봇 · 값 무변) 약초 부탁이 있는 마을에서 약초 한 다발의 네 길 — 게시판 줄 · 거래소 견적(1 · 10 · 103) · 곳간에 열 다발 넣기 앞뒤 곳간 · 부탁 내기 1 다발 → 삯(진짜 소켓 · 관찰기 hook93 가 곳간 · 줄을 1초마다)
//   쓰는 법: T2193_VIL=<어촌> T2054_SEED_DB=<넷 켬 날 100 db> T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 node 계측/T2193_2026-12-13/bot187.js <출력 폴더>
//   ★도구 재료(잔가지 · 풀 · 자갈)만 쥐여 준다(ZONE_TEST_INV — T2060 판과 같음) · 통나무는 손님 계정 복원이 덮어 직접 벤다
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const VIL = process.env.T2193_VIL || '농촌8';
const OUT = path.resolve(process.argv[2] || `/home/user/t2060/g-${ARM}`); fs.mkdirSync(OUT, { recursive: true });
const MIN = +(process.env.T2193_MIN || 30);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { vil: VIL, err: null, steps: [] };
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
      else if (/quote|board|deliver|deposit|donate|trade/.test(m.type)) (C.replies = C.replies || []).push([t, m.type, m]);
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



const ask = async (C, o, ms) => { const n0 = C.notices.length, r0 = (C.replies || []).length; send(C, o); await sleep(ms || 1500); return { notices: C.notices.slice(n0).map((x) => x[1]), replies: (C.replies || []).slice(r0).map((x) => x[2]) }; };
const step = (what, x) => { rec.steps.push(Object.assign({ what, inv: { herb: 0 } }, x)); save(); console.log('STEP', what, JSON.stringify(x).slice(0, 300)); };
(async () => {
  const OBS = path.join(OUT, 'obs.jsonl'); try { fs.unlinkSync(OBS); } catch (e) {}
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    ZONE_TEST_INV: 'herb:30', NODE_OPTIONS: `--require ${path.join(__dirname, 'hook93.cjs')}`, T2193_OBS: OBS, T2193_VIL: VIL });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const V = (info.villages || []).find((v) => v.name === VIL); if (!V) throw new Error('마을 없음 ' + VIL);
  const { DatabaseSync } = require('node:sqlite'); const vr = new DatabaseSync(ZDB, { readOnly: true }).prepare('select cx,cy from villages where name=?').get(VIL);
  const C = await connect(V.vid); await sleep(3000);
  for (let i = 0; i < 40; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); } send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(400);
  await ask(C, { type: 'teleport_debug', x: vr.cx * 32 + 40, y: vr.cy * 32 + 40 }, 2500);
  const lastObs = () => { try { const L = fs.readFileSync(OBS, 'utf8').trim().split('\n'); return JSON.parse(L[L.length - 1]); } catch (e) { return null; } };
  step('처음', { me: C.me && [Math.round(C.me.x), Math.round(C.me.y)], inv: { herb: C.inv.herb || 0 }, obs: lastObs() });
  const b = await ask(C, { type: 'village_board', vid: V.vid }, 1500); step('게시판', { say: b.notices.slice(0, 3), board: JSON.stringify(b.replies).slice(0, 1500) });
  rec.quote = {};
  for (const n of [1, 10, 103]) { const q = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: 'herb', take: 'food', qty: n }, 1200); const qr = q.replies.find((m) => /quote/.test(m.type)); rec.quote[n] = { q: qr ? JSON.stringify(qr).slice(0, 600) : null, say: q.notices.slice(0, 2) }; }
  step('거래소 견적', { quote: rec.quote });
  const o0 = lastObs(); const d = await ask(C, { type: 'village_donate', vid: V.vid, want: { herb: 10 } }, 2500); const o1 = lastObs();
  step('곳간에 열 다발', { say: d.notices.slice(0, 3), before: o0 && o0.herb, after: o1 && o1.herb, inv: { herb: C.inv.herb || 0 } });
  const f0 = +C.inv.food || 0; const o2 = lastObs(); const dv = await ask(C, { type: 'village_deliver', vid: V.vid, item: 'herb', want: 1 }, 2500); const o3 = lastObs();
  step('부탁에 한 다발', { say: dv.notices.slice(0, 3), food: (+C.inv.food || 0) - f0, before: o2 && { herb: o2.herb, board: o2.board }, after: o3 && { herb: o3.herb, board: o3.board }, inv: { herb: C.inv.herb || 0 } });
  const f1 = +C.inv.food || 0; const x = await ask(C, { type: 'village_trade_exec', vid: V.vid, give: 'herb', take: 'food', qty: 10 }, 2000);
  step('거래소에 열 다발 실행', { say: x.notices.slice(0, 2), food: (+C.inv.food || 0) - f1, inv: { herb: C.inv.herb || 0 } });
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
