#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1965 덧 · 의뢰 낸 몫 `filled` 다시 만들기 · 제품 무변) 봇 플레이어 하나 · 원자 모드(도적 점검 문을 참으로 · T1806 꼴) · 하루 60초 ·
//   날이 바뀐 직후 행동 넷(ⓐ 곳간 거래 · ⓒ 집터 의뢰 냄 + 게시판 납품 · ⓓ 나무 치기 · 상자 넣기 · ⓑ 캐러밴 · 장 손님과 사고팖 = 플레이어 문 없음 → 못 함)
//   → 날 한가운데 존 SIGKILL → 다시 띄움 → 품목마다 (플레이어 가방 + 마을 곳간 + 상자) 합 · 의뢰 칸 · 나무를 죽기 직전과 견준다.
// 쓰는 법: T1903_SNAP_CHEAP=1|2 node 계측/T1961_2026-12-09/t1961-probe.js <판 폴더> [판 수]   (env 그대로 존에)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = process.env.T1965_ROOT || path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const CPORT = 3010, HPORT = 3020, DDIR = process.argv[2] || '/tmp/t1965-filled', N = +(process.argv[3] || 1), VID = 1, DAY = 60000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let C = null, Z = null, nLog = 0, SQ = null;
const boot = (file, env, tag) => { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(`${DDIR}/${tag}-${++nLog}.log`); p.stdout.pipe(lg); p.stderr.pipe(lg); return p; };
process.on('exit', () => { for (const p of [C, Z]) { try { if (p) p.kill('SIGKILL'); } catch (e) {} } });
const WRAP = `${DDIR}/zone-wrap.js`;
const ZENV = () => ({ PORT: String(HPORT), ZONE_ID: 'hanbando', DB_PATH: `${DDIR}/w-han.db`, E2E_GIVE: '1', CENTRAL_URL: `http://localhost:${CPORT}`,
  ENABLE_VILLAGES: '1', VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY), PROBE_DIR: DDIR, PROBE_VID: String(VID),
  WRAP_ZONE_PATCH: SQ ? JSON.stringify({ mainSquare: { x: SQ.x, y: SQ.y, name: '탐침 광장' } }) : '{}' });
async function upC() { C = boot(path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), DB_PATH: `${DDIR}/central.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, 'central');
  if (!(await FB.waitUp(C, /central server up on/, { name: 'central' })).ok) throw new Error('central 기동 실패'); }
async function upZ() { Z = boot(WRAP, ZENV(), 'zone'); if (!(await FB.waitUp(Z, /zone server up on/, { name: 'zone', capMs: 600000 })).ok) throw new Error('zone 기동 실패'); }
const downP = (p, sig) => new Promise((r) => { if (!p || p.exitCode !== null) return r(); p.once('exit', () => r()); try { p.kill(sig); } catch (e) { r(); } });
const jget = async (u) => (await (await fetch(u, { signal: AbortSignal.timeout(8000) })).json());
async function look(q) {
  try { fs.unlinkSync(`${DDIR}/mem.json`); } catch (e) {}
  fs.writeFileSync(`${DDIR}/ask`, JSON.stringify(q || {}));
  for (let i = 0; i < 150; i++) { await sleep(100); try { return JSON.parse(fs.readFileSync(`${DDIR}/mem.json`, 'utf8')); } catch (e) {} }
  return null;
}
function open(qs) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://localhost:${HPORT}/?${qs}`); const st = { ws, welcome: null, notices: [], board: null, vboard: null };
    const t = setTimeout(() => rej(new Error('welcome timeout')), 30000);
    ws.on('error', (e) => { clearTimeout(t); rej(e); });
    ws.on('message', (raw) => { let m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (m.type === 'welcome') { st.welcome = m; clearTimeout(t); res(st); }
      if (m.type === 'notice') st.notices.push(m.text);
      if (m.type === 'village_trade' && m.trade) st.board = m.trade;
      if (m.type === 'village_board' && m.board) st.vboard = m.board; });
    st.hb = setInterval(() => { try { ws.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} }, 3000);
  });
}
const send = (st, m) => { try { st.ws.send(JSON.stringify(m)); } catch (e) {} };
const close = (st) => new Promise((r) => { if (!st) return r(); clearInterval(st.hb); if (st.ws.readyState === 3) return r(); st.ws.once('close', r); try { st.ws.close(); } catch (e) { r(); } setTimeout(r, 2000); });
const rowOf = async (pid) => ((await jget(`http://localhost:${CPORT}/player/${encodeURIComponent(pid)}`)) || {}).player || null;
const rowInv = (row) => { if (!row) return null; let x = {}; try { x = JSON.parse(row.inventory_json || '{}'); } catch (e) {} return Object.assign({ wood: row.wood | 0, stone: row.stone | 0 }, x); };

const WRAPSRC = `'use strict';const path=require('path');const fs=require('fs');
const cfg=require(${JSON.stringify(path.join(ROOT, 'server', 'zone-config'))}); Object.assign(cfg.ZONES.hanbando,JSON.parse(process.env.WRAP_ZONE_PATCH||'{}'));
const BD=require(${JSON.stringify(path.join(ROOT, 'server', 'bandits'))}); BD.t1544NeedsCheckpoint=()=>true;
const VM=require(${JSON.stringify(path.join(ROOT, 'server', 'villages.js'))});
const LDB=require(${JSON.stringify(path.join(ROOT, 'server', 'zone-local-db.js'))});
const Zm=require(${JSON.stringify(path.join(ROOT, 'server', 'zone.js'))});
const D=process.env.PROBE_DIR, VID=+process.env.PROBE_VID; let H=null;
const led=()=>{ const L=VM.__t1494.setLedger(null); VM.__t1494.setLedger(L); return L; };
function look(q){ H=H||Zm.__testBind(); const V=H.SimVillages; const vil=V.villageByDbId(VID); const L=led(); if(!vil||!vil.econ||!L) return {nov:true};
  const o={ wday: V.__t1440 ? V.__t1440.state().world.day : null, vil:{ccx:vil.ccx,ccy:vil.ccy}, stat: V.__t1903 ? V.__t1903.stat() : null };
  if(q.open){ let pick=null; for(const [req,invs] of L.deliverable.items){ const dd=L.detOf(VID,req); if(dd&&Array.isArray(invs)&&invs.length&&!L.board(VID).some((r)=>r.item===req)){ dd.short=true; pick={req,inv:invs[0]}; break; } }
    if(pick){ const r={vid:VID,item:pick.req,qty:10,filled:0,rewItem:null,rewQty:0,day:o.wday|0}; o.opened=L.loadRequest(VID,r); LDB.upsertVillageRequest('hanbando',r); o.pick=pick; } }
  o.board=L.board(VID).map((r)=>({item:r.item,qty:r.qty,filled:r.filled,remain:r.remain}));
  if(q.pid){ for(const p of H.players.values()) if(p.playerId===q.pid){ o.inv=p.inventory; } }
  return o; }
setInterval(()=>{ const a=D+'/ask'; if(!fs.existsSync(a)) return; let q={}; try{q=JSON.parse(fs.readFileSync(a,'utf8'));}catch(e){} try{fs.unlinkSync(a);}catch(e){}
  let o; try{o=look(q);}catch(e){o={err:e.message,st:e.stack};} fs.writeFileSync(D+'/mem.tmp',JSON.stringify(o)); fs.renameSync(D+'/mem.tmp',D+'/mem.json'); },100).unref();`;
const dbReq = () => { const db = new (require('node:sqlite').DatabaseSync)(`${DDIR}/w-han.db`); try { return db.prepare('SELECT vid, item, qty, filled FROM village_requests WHERE vid = ?').all(VID); } finally { db.close(); } };
async function trip(k) {
  const R = { k };
  const a = await open(`username=&name=t1965_${k}&color=%23ffffff`); const pid = a.welcome.playerId; R.pid = pid;
  let d0 = (await look({})).wday; for (let i = 0; i < 400; i++) { await sleep(250); const d = (await look({})).wday; if (d !== d0) { d0 = d; break; } }
  R.day = d0; const T0 = Date.now(); await sleep(6000);
  const O = await look({ open: true }); R.open = { pick: O.pick, opened: O.opened, board: O.board };
  if (!O.pick) { R.err = '고를 의뢰 품목 없음'; await close(a); return R; }
  R.dbOpen = dbReq();
  send(a, { type: 'teleport_debug', x: O.vil.ccx * 32 + 16 + 64, y: O.vil.ccy * 32 + 16 }); await sleep(800);
  send(a, { type: '__e2e_give', items: { [O.pick.inv]: 5 }, quiet: true }); await sleep(700);
  const n0 = a.notices.length; send(a, { type: 'village_deliver', vid: VID, item: O.pick.req, want: 3 }); await sleep(1200);
  R.note = a.notices.slice(n0).join(' | ').slice(0, 160);
  R.S1 = await look({ pid }); R.dbAfter = dbReq();
  const el = Date.now() - T0; if (el < 0.45 * DAY) await sleep(0.45 * DAY - el);
  R.S1b = await look({}); R.sameDay = R.S1b.wday === R.day; R.killAtFrac = +((Date.now() - T0) / DAY).toFixed(3);
  await downP(Z, 'SIGKILL'); Z = null; await close(a);
  R.dbAtKill = dbReq();
  await sleep(800); await upZ(); await sleep(4000);
  R.S2 = await look({}); R.sameDay2 = R.S2.wday === R.day;
  const it = O.pick.req; const f = (b) => ((b || []).find((r) => r.item === it) || {}).filled;
  R.filled = { live: f(R.S1.board), dbAtKill: f(R.dbAtKill), restart: f(R.S2.board) };
  return R;
}
(async () => {
  fs.rmSync(DDIR, { recursive: true, force: true }); fs.mkdirSync(DDIR, { recursive: true });
  fs.writeFileSync(WRAP, WRAPSRC);
  await upC(); await upZ(); await sleep(2000);
  const db = new (require('node:sqlite').DatabaseSync)(`${DDIR}/w-han.db`);
  const v = db.prepare('SELECT id, name, cx, cy FROM villages WHERE id = ?').get(VID); db.close();
  SQ = { x: v.cx * 32 + 16, y: v.cy * 32 + 16 };
  await downP(Z, 'SIGTERM'); Z = null; await upZ(); await sleep(3000);
  console.log(`[T1965 의뢰 낸 몫] T1903_SNAP_CHEAP=${process.env.T1903_SNAP_CHEAP || '(기본)'} · 마을 ${v.name}`);
  const out = [];
  for (let k = 1; k <= N; k++) { let r; try { r = await trip(k); } catch (e) { r = { k, err: e.message, st: e.stack }; if (!Z) await upZ().catch(() => {}); } out.push(r); fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify({ k, note: r.note, filled: r.filled, sameDay: r.sameDay, err: r.err })); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
