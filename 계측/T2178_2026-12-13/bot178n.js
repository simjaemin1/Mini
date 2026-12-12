#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2178 · 제품 무변) 빈손 새 손님 봇 — 게시판을 읽고 → 채울 수 있는 곡식 삯 부탁(돌 · 통나무 · 약초)의 것을 모으고
//   (돌괭이 · 돌도끼가 있어야 하면 덤불 · 바위 곁 줍기로 재료를 모아 만든다) → 내고 → 삯을 받고 → 먹는다. 마을 여럿을 한 존에서 나란히(손님 하나씩).
//   쓰는 법: T2178_VILS=농촌13,어촌1,광산6,임업4 T2178_MIN=60 T2054_SEED_DB=<날 100 db> node 계측/T2178_2026-12-13/bot178n.js <출력 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
process.chdir(ROOT);
require(path.join(ROOT, 'scripts/lib-port')).hold(3010, 3020);
const OBS = path.join(ROOT, '계측/T2036_2026-12-09/obs36.cjs');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const OUT = path.resolve(process.argv[2] || '/home/user/t2178/n'); fs.mkdirSync(OUT, { recursive: true });
const VILS = (process.env.T2178_VILS || '농촌13,어촌1,광산6,임업4').split(',');
const MIN = +(process.env.T2178_MIN || 60);
const WANT = new Set((process.env.T2178_ITEMS || 'stone,wood,herb').split(','));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
if (process.env.T2054_SEED_DB) for (const s of ['', '-wal', '-shm']) { try { fs.copyFileSync(process.env.T2054_SEED_DB + s, ZDB + s); } catch (e) {} }
const procs = [];
function boot(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, file + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; }
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const rec = { vils: VILS, min: MIN, per: {}, err: null };
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
const RECIPE = { crude_pick: { pebble: 3, twig: 1, fiber: 2 }, crude_axe: { pebble: 2, twig: 1, fiber: 2 } };
const TOOL_OF = { stone: 'crude_pick', wood: 'crude_axe' };
const RES_OF = { stone: 'rock', wood: 'tree', herb: 'herb' };

function connect(vid, name) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name, color: '#6a5a30' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WebSocket(`ws://localhost:3020/?${q}`, { maxPayload: 1 << 30 });
    const C = { ws, pid: null, me: null, inv: {}, notices: [], replies: [], res: new Map(), seq: 0, stat: {} };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 180000);
    const addR = (r) => { if (r && r.id != null) C.res.set(r.id, r); };
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      const t = Date.now();
      if (m.type === 'welcome') { C.pid = m.pid; for (const r of m.resources || []) addR(r); clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') C.notices.push([t, String(m.text || '')]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'self_stat') Object.assign(C.stat, m);
      else if (m.type === 'resources_spawn') for (const r of m.resources || []) addR(r);
      else if (m.type === 'resource_spawn' || m.type === 'resource_update') addR(m.resource || m);
      else if (m.type === 'resources_removed') for (const id of m.ids || []) C.res.delete(id);
      else if (m.type === 'resource_removed') C.res.delete(m.id);
      else if (m.type === 'tick') { for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); }
      else if (m.type && /village|trade|board/.test(m.type)) C.replies.push([t, m.type, m]);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
async function ask(C, msg, waitMs) { const n0 = C.notices.length, r0 = C.replies.length; send(C, msg); await sleep(waitMs || 1200); return { notices: C.notices.slice(n0).map((x) => x[1]), replies: C.replies.slice(r0).map((x) => x[2]) }; }
function anchorOf(vid) { try { const L = fs.readFileSync(path.join(OUT, 'obs.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { try { const o = JSON.parse(L[i]); if (o.anchors && o.anchors[vid]) return o.anchors[vid]; } catch (e) {} } } catch (e) {} return null; }
async function walkTo(C, x, y, near, capMs) {
  // 곧장 가다 막히면(2.5초 안 8 px 못 줄임) 아무 쪽으로 1.2초 비켜 가고 다시 곧장 — capMs 까지
  const t0 = Date.now(); let lastD = 1e9, lastAt = t0, det = 0;
  while (Date.now() - t0 < capMs && C.me) {
    const dx = x - C.me.x, dy = y - C.me.y, d = Math.hypot(dx, dy); if (d < near) break;
    if (d < lastD - 8) { lastD = d; lastAt = Date.now(); }
    else if (Date.now() - lastAt > 2500) { det++; const a = Math.random() * Math.PI * 2; const tEnd = Date.now() + 1200; while (Date.now() < tEnd) { send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33); } lastAt = Date.now(); lastD = 1e9; continue; }
    const a = Math.atan2(dy, dx); send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(33);
  }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(150);
  C.detours = (C.detours || 0) + det;
  return C.me ? Math.hypot(x - C.me.x, y - C.me.y) : 1e9;
}
const boardRows = (replies) => { for (const m of replies) { const b = m.board || m; const rows = (b && (b.rows || b.reqs || b.requests)) || null; if (Array.isArray(rows)) return rows; } return null; };

async function newbie(V) {
  const R = rec.per[V.name] = { vid: V.vid, ev: [], first: null, rewards: [], eat: [], quotes: [], stops: [] };
  const C = await connect(V.vid, '새손님' + V.vid); await sleep(4000);
  for (let i = 0; i < 60; i++) { send(C, { type: 'input', seq: ++C.seq, vx: 1, vy: 0 }); await sleep(33); }   // 첫 입력 깨우기
  const T0 = Date.now(); const min = () => +((Date.now() - T0) / 60000).toFixed(2);
  const ev = (k, x) => { R.ev.push([min(), k, x]); save(); };
  const left = () => MIN * 60000 - (Date.now() - T0);
  R.inv0 = Object.assign({}, C.inv); R.stat0 = Object.assign({}, C.stat);
  const anc = anchorOf(V.vid); const home = anc ? { x: anc[0], y: anc[1] } : { x: C.me.x, y: C.me.y };
  ev('집으로', Math.round(await walkTo(C, home.x, home.y, 90, 180000)));
  const black = new Set();
  const nearest = (type, from) => { let b = null, bd = 1e9; for (const r of C.res.values()) { if (black.has(r.id) || r.type !== type) continue; const d = Math.hypot(r.x - from.x, r.y - from.y); if (d < bd) { bd = d; b = r; } } return b; };
  // 자연물 하나를 지목해 캔다(바뀌지 않으면 셋에 그만)
  async function hitRes(r, until) {
    const d = await walkTo(C, r.x, r.y, 40, Math.min(60000, left())); if (d > 47) { black.add(r.id); return 0; }
    let still = 0, n = 0;
    for (let k = 0; k < 40 && left() > 0 && !until(); k++) { const before = JSON.stringify(C.inv); send(C, { type: 'gather', resId: r.id }); n++; await sleep(1000); if (!C.res.has(r.id)) break; if (JSON.stringify(C.inv) === before) { if (++still >= 3) break; } else still = 0; }
    black.add(r.id); return n;
  }
  // 바위 곁 맨손 줍기(지목 없이 · 문 걸린 바위는 건너뛰고 땅 줍기)
  async function pebbles(need) {
    R.pebbleSay = R.pebbleSay || [];
    for (let tries = 0; tries < 14 && (+C.inv.pebble || 0) < need && left() > 0; tries++) {
      const r = nearest('rock', C.me); if (!r) { R.stops.push([min(), '자갈 — 가까운 바위 없음']); return false; }
      black.add(r.id);
      for (const [ox, oy] of [[34, 0], [-34, 0], [0, 34], [0, -34]]) {
        if ((+C.inv.pebble || 0) >= need) break;
        const d = await walkTo(C, r.x + ox, r.y + oy, 14, 45000); if (d > 40) continue;
        let still = 0; for (let k = 0; k < 20 && (+C.inv.pebble || 0) < need; k++) { const b = +C.inv.pebble || 0; const n0 = C.notices.length; send(C, { type: 'gather' }); await sleep(1000); const say = C.notices.slice(n0).map((x) => x[1]).join(' / ').slice(0, 120); if ((+C.inv.pebble || 0) === b) { if (R.pebbleSay.length < 12) R.pebbleSay.push([min(), say]); if (++still >= 2) break; } else still = 0; }
      }
    }
    return (+C.inv.pebble || 0) >= need;
  }
  async function bushes(needTwig, needFiber) {
    for (let tries = 0; tries < 20 && ((+C.inv.twig || 0) < needTwig || (+C.inv.fiber || 0) < needFiber) && left() > 0; tries++) {
      const r = nearest('berry_bush', C.me) || nearest('sapling', C.me); if (!r) { R.stops.push([min(), '잔가지 · 풀 — 가까운 덤불 없음']); return false; }
      await hitRes(r, () => (+C.inv.twig || 0) >= needTwig && (+C.inv.fiber || 0) >= needFiber);
    }
    return (+C.inv.twig || 0) >= needTwig && (+C.inv.fiber || 0) >= needFiber;
  }
  const have = new Set();
  async function ensureTool(tool) {
    if (have.has(tool)) { send(C, { type: 'equip', tool }); await sleep(600); return true; }
    const cost = RECIPE[tool]; ev('도구 재료', tool);
    const okB = await bushes(cost.twig, cost.fiber); const okP = okB && await pebbles(cost.pebble);
    if (!okB || !okP) { ev('도구 못 만듦', { tool, inv: { twig: C.inv.twig, fiber: C.inv.fiber, pebble: C.inv.pebble }, say: (R.pebbleSay || []).slice(-3) }); return false; }
    const a = await ask(C, { type: 'craft', recipe: tool }, 1500); const b = await ask(C, { type: 'equip', tool }, 1000);
    ev('도구', { tool, say: a.notices.concat(b.notices).join(' / ').slice(0, 200) }); have.add(tool); return true;
  }
  if (process.env.T2178_SELLTEST === '1') {   // ★새 세계 갈래 — 줍기 것을 거래소에 팔 수 있나(견적 · 실행 한 번씩) · 게시판
    await bushes(6, 6); await pebbles(6);
    const hr = nearest('herb', C.me); if (hr) await hitRes(hr, () => false);
    await walkTo(C, home.x, home.y, 90, 180000);
    R.invSell = Object.assign({}, C.inv);
    const b = await ask(C, { type: 'village_board', vid: V.vid }, 1500); R.board0 = boardRows(b.replies); R.boardSay = b.notices.join(' / ').slice(0, 200);
    R.sell = [];
    for (const [give, n] of [['fruit', 3], ['berry', 3], ['herb', 1], ['stone', 3], ['pebble', 3], ['wood', 1], ['twig', 2], ['fiber', 2], ['hemp', 2]]) {
      const q = await ask(C, { type: 'village_trade_quote', vid: V.vid, give, take: 'food', qty: n }, 1000); const qr = q.replies.find((m) => /quote/.test(m.type)); const qq = qr && (qr.quote || qr);
      const f0 = +C.inv.food || 0; const x = await ask(C, { type: 'village_trade_exec', vid: V.vid, give, take: 'food', qty: n }, 1500);
      R.sell.push({ give, n, take: qq ? qq.take : null, err: (qq && (qq.err || qq.why)) || q.notices.join(' / ').slice(0, 120) || null, got: (+C.inv.food || 0) - f0, exec: x.notices.join(' / ').slice(0, 160) }); save();
    }
    R.min = min(); save(); try { clearInterval(C.beat); C.ws.close(); } catch (e) {} return;
  }
  const readBoard = async () => { const b = await ask(C, { type: 'village_board', vid: V.vid }, 1500); const rows = boardRows(b.replies); if (!rows) R.lastBoardSay = [Math.round(Math.hypot(C.me.x - home.x, C.me.y - home.y)), b.notices.join(' / ').slice(0, 120)]; return rows; };
  while (left() > 0) {
    if (Math.hypot(C.me.x - home.x, C.me.y - home.y) > 120) await walkTo(C, home.x, home.y, 90, 180000);
    const rows = await readBoard();
    if (!rows) { R.stops.push([min(), '게시판 못 읽음 · ' + JSON.stringify(R.lastBoardSay)]); await walkTo(C, home.x, home.y, 60, 120000); await sleep(3000); continue; }
    if (!R.board0) R.board0 = rows.map((r) => [r.item, r.remain, r.rewItem, r.rewQty]);
    const T = rows.filter((r) => r.rewItem === 'food' && r.remain > 0 && WANT.has(r.item)).sort((a, b) => (b.rewQty / b.qty) - (a.rewQty / a.qty));
    if (!T.length) { ev('채울 부탁 없음', rows.map((r) => [r.item, r.remain, r.rewItem, r.rewQty])); await sleep(60000); continue; }
    const t = T[0], item = t.item, want = Math.ceil(t.remain);
    ev('고름', [item, want, t.rewQty]);
    const tool = TOOL_OF[item];
    if (tool && !(await ensureTool(tool))) { R.stops.push([min(), '도구 · ' + tool]); WANT.delete(item); continue; }
    const g0 = +C.inv[item] || 0; let tries = 0;
    while ((+C.inv[item] || 0) < want && left() > 0 && tries < 30) { tries++; const r = nearest(RES_OF[item], C.me); if (!r) { R.stops.push([min(), `${item} — 가까운 ${RES_OF[item]} 없음`]); break; } await hitRes(r, () => (+C.inv[item] || 0) >= want); }
    ev('모음', [item, (+C.inv[item] || 0) - g0, (+C.inv[item] || 0)]);
    if ((+C.inv[item] || 0) < want) { R.stops.push([min(), `${item} ${C.inv[item] || 0}/${want} 모으다 멈춤 · ${C.notices.slice(-2).map((x) => x[1]).join(' / ').slice(0, 160)}`]); WANT.delete(item); continue; }
    await walkTo(C, home.x, home.y, 90, 180000);
    const q = await ask(C, { type: 'village_trade_quote', vid: V.vid, give: item, take: 'food', qty: want }, 1200);
    const qr = q.replies.find((m) => /quote/.test(m.type)); const qq = qr && (qr.quote || qr); R.quotes.push([min(), item, want, qq ? (qq.take != null ? qq.take : null) : null, (qq && (qq.err || qq.why)) || null]);
    const inv0 = Object.assign({}, C.inv);
    let d = await ask(C, { type: 'village_deliver', vid: V.vid, item, want }, 2000);
    for (let k = 0; k < 3 && /너무 멉니다/.test(d.notices.join(' ')); k++) { await walkTo(C, home.x, home.y, 50, 120000); d = await ask(C, { type: 'village_deliver', vid: V.vid, item, want }, 2000); }
    const got = {}; for (const k of new Set([...Object.keys(inv0), ...Object.keys(C.inv)])) { const x = (+C.inv[k] || 0) - (+inv0[k] || 0); if (x > 0) got[k] = x; }
    const say = d.notices.join(' / ').slice(0, 300);
    const m = /곡식 (\d+)/.exec(say); const grain = m ? +m[1] : 0;
    R.rewards.push([min(), item, want, grain, got, say]); if (grain > 0 && R.first == null) R.first = min();
    ev('냄', [item, want, grain]);
    if (grain > 0) { const foodKey = Object.keys(got).find((k) => k !== item) || 'food'; const e = await ask(C, { type: 'eat', item: foodKey, amount: 1 }, 1200); R.eat.push([min(), foodKey, e.notices.join(' / ').slice(0, 200)]); }
  }
  R.end = { detours: C.detours, inv: C.inv, stat: C.stat, notices: [...new Set(C.notices.map((x) => x[1]))].slice(-30) }; save();
  try { clearInterval(C.beat); C.ws.close(); } catch (e) {}
}

(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  const up = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: 'http://localhost:3010', T1517_WAR_SNAP: process.env.T2054_SEED_DB ? '0' : undefined,
    NODE_OPTIONS: `--require ${OBS}`, T2036_OBS: path.join(OUT, 'obs.jsonl') });
  const zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 900000 });
  await up; const zr = await zu; if (!zr.ok) throw new Error('zone 기동 실패 ' + zr.why);
  let info = null;
  for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.ok && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  rec.boot = Date.now();
  const vs = info.villages || [];
  await Promise.all(VILS.map(async (nm) => { const V = vs.find((v) => v.name === nm); if (!V) { rec.per[nm] = { err: '없음' }; return; } try { await newbie(V); } catch (e) { (rec.per[nm] = rec.per[nm] || {}).err = String(e && e.stack || e).slice(0, 400); save(); } }));
  save(); console.log('DONE'); process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.log('ERR', rec.err); process.exit(1); });
