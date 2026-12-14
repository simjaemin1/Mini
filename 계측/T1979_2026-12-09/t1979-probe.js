#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1979 ① 탐침 · 제품 무변) 로컬 꼴 뜬 세계(live-d70b · ck 71)를 **벽시계 그대로**(가상 시계 끔 · T740_CLOCK_AT) 띄우고
//   봇 둘 — A 가 곳간에서 사고(물고기 냄) · 팔고(베리 냄) · 게시판 납품(장부에 의뢰 픽스처) · 집터 의뢰 · 연달아 열 번 거래, B 는 같은 존에서 걷기만 하며 틱 쪽지 사이 틈을 잰다.
//   존 쪽 관찰기 `t1979-obs.cjs`(원자 저장 한 번마다 ms · 마을 행 바이트 · 메타 바이트 · 이벤트 고리 멈춤).
// 쓰는 법: node 계측/T1979_2026-12-09/t1979-probe.js <판 폴더> <ck 폴더>   (env 그대로 존에 — 손잡이 팔은 env 로)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const CPORT = 3010, HPORT = 3020, DDIR = path.resolve(process.argv[2] || '/tmp/t1979'), CK = path.resolve(process.argv[3] || '/home/user/t1979/src/ck');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let C = null, Z = null;
const boot = (args, env, tag) => { const p = spawn(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(`${DDIR}/${tag}.log`); p.stdout.pipe(lg); p.stderr.pipe(lg); return p; };
process.on('exit', () => { for (const p of [C, Z]) { try { if (p) p.kill('SIGKILL'); } catch (e) {} } });
const WRAP = `${DDIR}/t1979-zone.js`;   // 이름 끝이 zone.js — 관찰기 · 판 자 훅이 존 프로세스로 알아본다
async function look(q) {
  try { fs.unlinkSync(`${DDIR}/mem.json`); } catch (e) {}
  fs.writeFileSync(`${DDIR}/ask`, JSON.stringify(q || {}));
  for (let i = 0; i < 300; i++) { await sleep(100); try { return JSON.parse(fs.readFileSync(`${DDIR}/mem.json`, 'utf8')); } catch (e) {} }
  return null;
}
function open(qs, onTick) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`ws://localhost:${HPORT}/?${qs}`); const st = { ws, welcome: null, notices: [], board: null };
    const t = setTimeout(() => rej(new Error('welcome timeout')), 60000);
    ws.on('error', (e) => { clearTimeout(t); rej(e); });
    ws.on('message', (raw) => { const now = Date.now(); let m; try { m = JSON.parse(raw); } catch (e) { return; }
      if (m.type === 'tick' && onTick) onTick(now);
      if (m.type === 'welcome') { st.welcome = m; clearTimeout(t); res(st); }
      if (m.type === 'notice') st.notices.push([now, m.text]);
      if (m.type === 'village_trade' && m.trade) { st.board = m.trade; st.boardAt = now; } });
    st.hb = setInterval(() => { try { ws.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} }, 3000);
  });
}
const send = (st, m) => { try { st.ws.send(JSON.stringify(m)); } catch (e) {} };
const WRAPSRC = `'use strict';const path=require('path');const fs=require('fs');
const VM=require(${JSON.stringify(path.join(ROOT, 'server', 'villages.js'))});
const LDB=require(${JSON.stringify(path.join(ROOT, 'server', 'zone-local-db.js'))});
const Zm=require(${JSON.stringify(path.join(ROOT, 'server', 'zone.js'))});
const D=process.env.PROBE_DIR; let H=null;
const led=()=>{ const L=VM.__t1494.setLedger(null); VM.__t1494.setLedger(L); return L; };
function look(q){ H=H||Zm.__testBind(); const V=H.SimVillages; const L=led(); const W=V.__t1440?V.__t1440.state().world:null; if(!W||!L) return {nov:true};
  const o={ wday: W.day, stat: V.__t1903 ? V.__t1903.stat() : null, atomic: !!(require(${JSON.stringify(path.join(ROOT, 'server', 'bandits'))}).t1544NeedsCheckpoint()) };
  if(q.vils){ o.vils=[]; for(const v of (V.__t1440.state().villages||[])){ if(!v||!v.econ||!Number.isFinite(v.dbId)) continue; const s=v.econ.storage||{}; o.vils.push({vid:v.dbId,ccx:v.ccx,ccy:v.ccy,food:+(s.food||0),fish:+(s.fish||0),n:Object.keys(s).filter((k)=>+s[k]>2).length}); } }
  if(q.open){ const VID=q.open; let pick=null; for(const [req,invs] of L.deliverable.items){ const dd=L.detOf(VID,req); if(dd&&Array.isArray(invs)&&invs.length&&!L.board(VID).some((r)=>r.item===req)){ dd.short=true; pick={req,inv:invs[0]}; break; } }
    if(pick){ const r={vid:VID,item:pick.req,qty:30,filled:0,rewItem:null,rewQty:0,day:W.day|0}; o.opened=L.loadRequest(VID,r); LDB.upsertVillageRequest(process.env.ZONE_ID||'hanbando',r); o.pick=pick; } }
  if(q.house){ const vil=V.villageByDbId(q.house); const ts=vil&&vil._terrSet?[...vil._terrSet]:[]; o.houseCand=[]; for(const k of ts){ const [x,y]=k.split(',').map(Number); if(x%2||y%2) continue; const d=Math.hypot(x-vil.ccx,y-vil.ccy); if(d<17||d>26) continue; o.houseCand.push({x:x*32+16,y:y*32+16,d}); } o.houseCand.sort((a,b)=>a.d-b.d); o.houseCand=o.houseCand.slice(0,40); }
  if(q.board){ o.board=L.board(q.board).map((r)=>({item:r.item,qty:r.qty,filled:r.filled})); }
  return o; }
setInterval(()=>{ const a=D+'/ask'; if(!fs.existsSync(a)) return; let q={}; try{q=JSON.parse(fs.readFileSync(a,'utf8'));}catch(e){} try{fs.unlinkSync(a);}catch(e){}
  let o; try{o=look(q);}catch(e){o={err:e.message,st:e.stack};} fs.writeFileSync(D+'/mem.tmp',JSON.stringify(o)); fs.renameSync(D+'/mem.tmp',D+'/mem.json'); },100).unref();`;
const OBS = path.join(__dirname, 't1979-obs.cjs'), OUT = `${DDIR}/obs.jsonl`;
function zoneEnv() {
  process.env.T577_BODY = '1'; if (process.env.T745_VCLOCK == null) process.env.T745_VCLOCK = '0';
  const T577 = require(path.join(ROOT, 'scripts', 't577-server-run'));
  const S0 = JSON.parse(fs.readFileSync(path.join(CK, 'stop-71.json'), 'utf8'));
  const env = T577.kidEnv({ seed: 1020, port: HPORT, db: `${DDIR}/w.db`, out: `${DDIR}/run.json`, days: 600 });
  Object.assign(env, { CENTRAL_URL: `http://localhost:${CPORT}`, E2E_GIVE: '1', PROBE_DIR: DDIR, T1979_OUT: OUT, T577_STATE: `${DDIR}/state.json`,
    T577_RESUMED: '1', T740_FORCE_JUMP: '0', T1308_KEEP_IN: path.join(CK, 'keep-71.json'), T740_CLOCK_AT: String(S0.at) });
  env.NODE_OPTIONS = require(path.join(ROOT, 'scripts', 'lib-heap')).withHeap(['--require ' + OBS, '--require ' + path.join(ROOT, 'scripts', 't740-side-hook.js'), ].concat(process.env.T1979_NOKEEP === '1' ? [] : ['--require ' + path.join(ROOT, 'scripts', 't1308-keep-hook.js')])   /* ★[T2031] T1979_NOKEEP=1 = keep 훅 뺌 */.concat(process.env.T1979_EXTRA_REQ ? ['--require ' + process.env.T1979_EXTRA_REQ] : []).join(' '));   // ★[T1996 덧] 덧 훅(미설정 = 종전)
  return env;
}
const rd = () => { try { return fs.readFileSync(OUT, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
(async () => {
  fs.rmSync(DDIR, { recursive: true, force: true }); fs.mkdirSync(DDIR, { recursive: true });
  for (const f of ['w.db', 'w.db-wal', 'w.db-shm', 'state.json']) if (fs.existsSync(path.join(CK, f))) fs.copyFileSync(path.join(CK, f), path.join(DDIR, f));
  fs.writeFileSync(WRAP, WRAPSRC);
  C = boot([path.join(ROOT, 'server', 'central.js')], Object.assign({}, process.env, { PORT: String(CPORT), DB_PATH: `${DDIR}/central.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), 'central');
  if (!(await FB.waitUp(C, /central server up on/, { name: 'central' })).ok) throw new Error('central 기동 실패');
  const T0 = Date.now();
  Z = boot(['-r', path.join(ROOT, 'scripts', 't577-server-hook.js'), WRAP], zoneEnv(), 'zone');
  if (!(await FB.waitUp(Z, /zone server up on/, { name: 'zone', capMs: 900000 })).ok) throw new Error('zone 기동 실패');
  const R = { bootS: (Date.now() - T0) / 1000, knob: process.env.T1979_KNOB || null, env: { T1903_SNAP_CHEAP: process.env.T1903_SNAP_CHEAP || null } };
  let L0 = null; for (let i = 0; i < 120; i++) { L0 = await look({ vils: true }); if (L0 && !L0.nov && L0.vils && L0.vils.length) break; await sleep(2000); }
  R.day0 = L0.wday; R.atomic = L0.atomic;
  const vil = L0.vils.slice().sort((a, b) => (b.n - a.n) || (b.food - a.food))[0]; R.vil = vil; const VID = vil.vid;
  const VX = vil.ccx * 32 + 16 + 64, VY = vil.ccy * 32 + 16;
  // 걷는 봇 B
  const ticks = []; const B = await open(`username=&name=t1979walk&color=%23ffffff`, (t) => ticks.push(t));
  send(B, { type: 'teleport_debug', x: VX + 400, y: VY + 200 }); await sleep(1500);
  let seq = 0, dir = 1; const wiv = setInterval(() => { seq++; if (seq % 60 === 0) dir = -dir; send(B, { type: 'input', seq, vx: dir, vy: 0 }); }, 33);
  // ★[T1984 덧] T1979_MODE=dayclose — 봇 하나만 걷고 날 경계 한 번을 넘긴다(그 뒤 90초) · 상한 30분
  if (process.env.T1979_MODE === 'dayclose') {
    R.calm = [Date.now() + 5000, Date.now() + 20000]; const lim = Date.now() + 40 * 60000; R.days = [];
    let dayAt = null, svAt = null;   // svAt = 존 시계와 탐침 시계가 달라 탐침이 처음 본 때로 잰다
    while (Date.now() < lim) { await sleep(10000); const o = await look({}); if (o) R.days.push([Date.now(), o.wday]); if (o && o.wday > R.day0 && !dayAt) dayAt = Date.now(); if (dayAt) { if (!svAt && rd().some((x) => x.k === 'sv')) svAt = Date.now(); if (svAt && Date.now() - svAt > 20000) break; if (Date.now() - dayAt > 600000) break; } }   // 날이 바뀐 뒤 원자 저장이 하나 나오고 20초 · 없으면 10분
    R.dayAt = dayAt; clearInterval(wiv); await sleep(1000);
    R.mark = []; R.ticks = ticks; R.obs = rd(); R.stat = ((await look({})) || {}).stat;
    fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(R));
    console.log(JSON.stringify({ bootS: R.bootS, day0: R.day0, dayAt: R.dayAt, days: R.days.slice(-3), ticks: ticks.length, sv: R.obs.filter((x) => x.k === 'sv').length }));
    process.exit(0);
  }
  const A = await open(`username=&name=t1979trade&color=%23ffffff`); const pid = A.welcome.playerId; R.pid = pid;
  send(A, { type: 'teleport_debug', x: VX, y: VY }); await sleep(1500);
  send(A, { type: '__e2e_give', kgs: { fish: Array(120).fill(1.2) }, items: { berry: 200, pillar: 6, rafter: 8, thatch: 8, plank: 16 }, tools: ['hammer'], quiet: true }); await sleep(3000);
  const mark = []; const at = (door, extra) => { const o = Object.assign({ door, t: Date.now() }, extra || {}); mark.push(o); return o; };
  const quiet = async (ms) => { const a = Date.now(); await sleep(ms); return [a, Date.now()]; };
  R.calm = await quiet(15000);   // 평소 틈 재는 창
  send(A, { type: 'village_trade', vid: VID }); await sleep(1500);
  const rows = (A.board && A.board.rows) || []; R.boardRows = rows.length;
  const takeOf = (give) => (rows.find((r) => r.res !== give && r.stock > 3) || {}).res;
  // 문 1 · 2 — 사기(물고기 냄) · 팔기(베리 냄) 다섯 번씩 3초 간격
  const findTake = async (give, not) => { const pref = ['food', 'grain', 'rice', 'barley', 'fruit', 'fish', 'meat', 'herb', 'hide', 'bone', 'stone', 'wood'];
    const cand = rows.filter((r) => r.res !== give && r.res !== not && r.stock > 3).sort((x, y) => ((pref.indexOf(x.res) + 1 || 99) - (pref.indexOf(y.res) + 1 || 99)));
    for (const r of cand.slice(0, 12)) { const b0 = A.board; send(A, { type: 'village_trade_exec', vid: VID, give, take: r.res, qty: 5 }); await sleep(2500); if (A.board !== b0 && !/바꿀 수 없|갖고 있지/.test((A.notices.slice(-1)[0] || [0, ''])[1])) return r.res; }
    return null; };
  R.takes = {};
  for (const [door, give, not] of [['sell', 'fruit', null], ['buy', 'fruit', 'fish']]) { const take = R.takes[door] = await findTake(give, door === 'buy' ? R.takes.sell : not); await sleep(4000);
    for (let i = 0; i < 5; i++) { const m = at(door, { give, take }); const n0 = A.notices.length; const b0 = A.board; send(A, { type: 'village_trade_exec', vid: VID, give, take, qty: 5 }); await sleep(3000); m.ok = A.board !== b0; m.note = (A.notices.slice(n0).map((x) => x[1]).join(' | ')).slice(0, 80); } }
  // 문 3 — 게시판 납품(장부에 의뢰 픽스처 · 래치 세움) 다섯 번
  const O = await look({ open: VID }); R.req = O && O.pick;
  if (O && O.pick) { send(A, { type: '__e2e_give', items: { [O.pick.inv]: 20 }, quiet: true }); await sleep(1500);
    for (let i = 0; i < 5; i++) { const m = at('deliver'); const n0 = A.notices.length; send(A, { type: 'village_deliver', vid: VID, item: O.pick.req, want: 1 }); await sleep(3000); m.note = (A.notices.slice(n0).map((x) => x[1]).join(' | ')).slice(0, 80); } }
  // 문 4 — 집터 의뢰(자리 규칙에 걸리면 다음 후보)
  const HC = ((await look({ house: VID })) || {}).houseCand || []; R.houseTries = 0; R.house = null;
  for (const c of HC) { send(A, { type: 'teleport_debug', x: c.x - 96, y: c.y }); await sleep(600); const n0 = A.notices.length; const m = at('house-try');
    send(A, { type: 'request_village_house', atX: c.x, atY: c.y }); await sleep(2500); R.houseTries++; const t = A.notices.slice(n0).map((x) => x[1]).join(' | '); m.note = t.slice(0, 80);
    if (/집 짓기를 맡겼습니다/.test(t)) { m.door = 'house'; R.house = c; break; } if (R.houseTries >= 25) break; }
  send(A, { type: 'teleport_debug', x: VX, y: VY }); await sleep(2000);
  // 연달아 열 번(0.1초 간격)
  { const take = R.takes.sell || takeOf('fruit'); const m = at('ten', { take }); for (let i = 0; i < 10; i++) { send(A, { type: 'village_trade_exec', vid: VID, give: 'fruit', take, qty: 5 }); await sleep(100); } const n0 = A.notices.length; await sleep(25000); m.end = Date.now(); m.notes = A.notices.filter((x) => x[0] >= m.t).map((x) => x[1].slice(0, 40)); }
  clearInterval(wiv); await sleep(1000);
  R.mark = mark; R.ticks = ticks; R.obs = rd(); R.stat = ((await look({})) || {}).stat;
  fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(R));
  console.log(JSON.stringify({ bootS: R.bootS, day0: R.day0, atomic: R.atomic, vil: R.vil, boardRows: R.boardRows, req: R.req, houseTries: R.houseTries, house: !!R.house, ticks: ticks.length, sv: R.obs.filter((x) => x.k === 'sv').length }));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
