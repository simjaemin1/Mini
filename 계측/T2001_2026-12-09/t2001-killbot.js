#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2001 ③ 죽였다 띄운 봇 판 · 제품 무변) 로컬 꼴 뜬 세계(live-d70b · ck 71)를 벽시계 그대로 띄우고(원자 모드 = 도적 점검 문 참 · T1979 판틀)
//   봇 하나가 그 마을 곳간과 팔기 · 사기 · 납품을 섞어 거래하다 KILL 번째 거래 뒤(사람 저장이 central 에 닿게 2초) 존을 SIGKILL → 같은 DB 로 다시 띄운다.
//   판정: ① 얹은 곳간(얹기가 쓴 행) = 죽은 DB 행 + 그 마을 일지 차 합(품목마다) ② 사람 행 가방(central) 죽기 전 = 다시 뜬 뒤.
// 쓰는 법: T1984_DOOR_JOURNAL=미설정(켬 · T2011)|0(끔) T2001_KILL=<번째> node 계측/T2001_2026-12-09/t2001-killbot.js <판 폴더> <ck 폴더>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const CPORT = 3010, HPORT = 3020, DDIR = path.resolve(process.argv[2] || '/tmp/t2001k'), CK = path.resolve(process.argv[3] || '/home/user/t1979/src/ck');
const KILL = +(process.env.T2001_KILL || 11), WIN = process.env.T2001_WIN === '1';   // WIN = 그 거래의 알림을 받자마자 죽임(사람 저장이 central 에 닿기 전 — 창 재현 · T2001_SLOW 와 함께)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let C = null, Z = null;
const boot = (args, env, tag) => { const p = spawn(process.execPath, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(`${DDIR}/${tag}.log`); p.stdout.pipe(lg); p.stderr.pipe(lg); return p; };
process.on('exit', () => { for (const p of [C, Z]) { try { if (p) p.kill('SIGKILL'); } catch (e) {} } });
const WRAP = `${DDIR}/t2001-zone.js`;   // 이름 끝이 zone.js — 관찰기 · 판 자 훅이 존 프로세스로 알아본다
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
const D=process.env.PROBE_DIR; let H=null;
// 얹기가 쓰는 행(그 행의 곳간 = 얹은 뒤 값)을 잡는다 — 부팅 전에 감싼다
{ const real=LDB.updateVillageState; const cap={}, side={}; LDB.updateVillageState=function(id,econ){ const r=real.apply(this,arguments); if(/_t2001Replay/.test(new Error().stack||'')){ try{ const s=JSON.parse(econ).storage||{}; const o={}; for(const k of Object.keys(s)) if(typeof s[k]==='number') o[k]=s[k]; cap[id]=o; fs.writeFileSync(D+'/replay-cap.json',JSON.stringify(cap)); const E1=JSON.parse(econ); side[id]={ hw: E1._t728HuntWk||null, keys: Object.keys(E1).sort() }; fs.writeFileSync(D+'/replay-side.json',JSON.stringify(side)); }catch(e){} } return r; }; }
// 사람 저장(central HTTP) — 부른 때 → 닿은 때 ms 를 적는다 · T2001_SLOW ms 만큼 늦춰 보낼 수 있다(창 재현)
{ const CC=require(${JSON.stringify(path.join(ROOT, 'server', 'central-client'))}); const realU=CC.updatePlayer; const SLOW=+(process.env.T2001_SLOW||0);
  CC.updatePlayer=function(id,patch){ const t0=Date.now(); const args=arguments; const go=()=>realU.apply(CC,args); const pr=SLOW?new Promise((r)=>setTimeout(r,SLOW)).then(go):go();
    return pr.then((x)=>{ try{ fs.appendFileSync(D+'/cw.jsonl',JSON.stringify({id,t0,ms:Date.now()-t0})+String.fromCharCode(10)); }catch(e){} return x; }); }; }
const Zm=require(${JSON.stringify(path.join(ROOT, 'server', 'zone.js'))});
const num=(o)=>{const r={}; for(const k of Object.keys(o||{})){const v=o[k]; if(typeof v==='number'&&Number.isFinite(v)) r[k]=v;} return r;};
const led=()=>{ const L=VM.__t1494.setLedger(null); VM.__t1494.setLedger(L); return L; };
function look(q){ H=H||Zm.__testBind(); const V=H.SimVillages; const L=led(); const W=V.__t1440?V.__t1440.state().world:null; if(!W||!L) return {nov:true};
  const o={ wday: W.day, atomic: !!(require(${JSON.stringify(path.join(ROOT, 'server', 'bandits'))}).t1544NeedsCheckpoint()), rep: V.__t1996 && V.__t1996.replay ? V.__t1996.replay() : null, st: V.__t1996 ? V.__t1996.stat() : null };
  if(q.vils){ o.vils=[]; for(const v of (V.__t1440.state().villages||[])){ if(!v||!v.econ||!Number.isFinite(v.dbId)) continue; const s=v.econ.storage||{}; o.vils.push({vid:v.dbId,ccx:v.ccx,ccy:v.ccy,food:+(s.food||0),n:Object.keys(s).filter((k)=>+s[k]>2).length}); } }
  if(q.stor){ const v=V.villageByDbId(q.stor); o.storage=v&&v.econ?num(v.econ.storage):null; }
  if(q.pid){ for(const p of H.players.values()) if(p.playerId===q.pid) o.inv=num(p.inventory); }
  if(q.open){ const VID=q.open; let pick=null; for(const [req,invs] of L.deliverable.items){ const dd=L.detOf(VID,req); if(dd&&Array.isArray(invs)&&invs.length&&!L.board(VID).some((r)=>r.item===req)){ dd.short=true; pick={req,inv:invs[0]}; break; } }
    if(pick){ const r={vid:VID,item:pick.req,qty:60,filled:0,rewItem:null,rewQty:0,day:W.day|0}; o.opened=L.loadRequest(VID,r); LDB.upsertVillageRequest(process.env.ZONE_ID||'hanbando',r); o.pick=pick; } }
  return o; }
setInterval(()=>{ const a=D+'/ask'; if(!fs.existsSync(a)) return; let q={}; try{q=JSON.parse(fs.readFileSync(a,'utf8'));}catch(e){} try{fs.unlinkSync(a);}catch(e){}
  let o; try{o=look(q);}catch(e){o={err:e.message,st:e.stack};} fs.writeFileSync(D+'/mem.tmp',JSON.stringify(o)); fs.renameSync(D+'/mem.tmp',D+'/mem.json'); },100).unref();`;
const OBS = path.join(ROOT, '계측', 'T1979_2026-12-09', 't1979-obs.cjs'), OUT = `${DDIR}/obs.jsonl`;
function zoneEnv() {
  process.env.T577_BODY = '1'; if (process.env.T745_VCLOCK == null) process.env.T745_VCLOCK = '0';
  const T577 = require(path.join(ROOT, 'scripts', 't577-server-run'));
  const S0 = JSON.parse(fs.readFileSync(path.join(CK, 'stop-71.json'), 'utf8'));
  const env = T577.kidEnv({ seed: 1020, port: HPORT, db: `${DDIR}/w.db`, out: `${DDIR}/run.json`, days: 600 });
  Object.assign(env, { CENTRAL_URL: `http://localhost:${CPORT}`, E2E_GIVE: '1', PROBE_DIR: DDIR, T1979_OUT: OUT, T577_STATE: `${DDIR}/state.json`,
    T577_RESUMED: '1', T740_FORCE_JUMP: '0', T1308_KEEP_IN: path.join(CK, 'keep-71.json'), T740_CLOCK_AT: String(S0.at) });
  env.NODE_OPTIONS = require(path.join(ROOT, 'scripts', 'lib-heap')).withHeap(['--require ' + OBS, '--require ' + path.join(ROOT, 'scripts', 't740-side-hook.js'), '--require ' + path.join(ROOT, 'scripts', 't1308-keep-hook.js')].join(' '));
  return env;
}
const rd = () => { try { return fs.readFileSync(OUT, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { return []; } };
const jget = async (u) => (await (await fetch(u, { signal: AbortSignal.timeout(8000) })).json());
const rowOf = async (pid) => ((await jget(`http://localhost:${CPORT}/player/${encodeURIComponent(pid)}`)) || {}).player || null;
const rowInv = (row) => { if (!row) return null; let x = {}; try { x = JSON.parse(row.inventory_json || '{}'); } catch (e) {} return x; };
const close = (st) => new Promise((r) => { if (!st) return r(); clearInterval(st.hb); if (st.ws.readyState === 3) return r(); st.ws.once('close', r); try { st.ws.close(); } catch (e) { r(); } setTimeout(r, 2000); });
const downP = (p, sig) => new Promise((r) => { if (!p || p.exitCode !== null) return r(); p.once('exit', () => r()); try { p.kill(sig); } catch (e) { r(); } });
function dbRead(VID) {   // 죽은 뒤 — 존 DB: 그 마을 행 곳간 · 일지 줄(그 마을) · 문별 차 합
  const db = new (require('node:sqlite').DatabaseSync)(`${DDIR}/w.db`);
  try { const o = { storage: {}, lines: 0, doors: {}, sum: {} }; const row = db.prepare('SELECT econ_state FROM villages WHERE id = ?').get(VID);
    try { const E0 = JSON.parse(row.econ_state); const s = E0.storage || {}; for (const [k, v] of Object.entries(s)) if (typeof v === 'number') o.storage[k] = v; o.hw = E0._t728HuntWk || null; o.keys = Object.keys(E0).sort(); } catch (e) {}
    const has = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='village_door_journal'").get(); o.table = has;
    if (has) for (const r of db.prepare('SELECT vid, door, data FROM village_door_journal ORDER BY vid, seq').all()) { if (r.vid !== VID) { o.other = (o.other || 0) + 1; continue; } o.lines++; o.doors[r.door] = (o.doors[r.door] || 0) + 1;
      const J = JSON.parse(r.data); for (const [k, ab] of Object.entries(J.s || {})) o.sum[k] = (o.sum[k] || 0) + ((ab[1] == null ? 0 : ab[1]) - (ab[0] == null ? 0 : ab[0])); }
    return o; } finally { db.close(); }
}
const sub = (a, b) => { const d = {}; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const x = ((a || {})[k] || 0) - ((b || {})[k] || 0); if (Math.abs(x) > 1e-9) d[k] = +x.toFixed(6); } return d; };
const add = (a, b) => { const d = Object.assign({}, a); for (const [k, x] of Object.entries(b || {})) d[k] = (d[k] || 0) + x; return d; };
(async () => {
  fs.rmSync(DDIR, { recursive: true, force: true }); fs.mkdirSync(DDIR, { recursive: true });
  for (const f of ['w.db', 'w.db-wal', 'w.db-shm', 'state.json']) if (fs.existsSync(path.join(CK, f))) fs.copyFileSync(path.join(CK, f), path.join(DDIR, f));
  fs.writeFileSync(WRAP, WRAPSRC);
  C = boot([path.join(ROOT, 'server', 'central.js')], Object.assign({}, process.env, { PORT: String(CPORT), DB_PATH: `${DDIR}/central.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), 'central');
  if (!(await FB.waitUp(C, /central server up on/, { name: 'central' })).ok) throw new Error('central 기동 실패');
  const upZ = async (tag) => { Z = boot(['-r', path.join(ROOT, 'scripts', 't577-server-hook.js'), WRAP], zoneEnv(), tag); if (!(await FB.waitUp(Z, /zone server up on/, { name: 'zone', capMs: 900000 })).ok) throw new Error('zone 기동 실패'); };
  const R = { knob: process.env.T1984_DOOR_JOURNAL == null ? 'unset(on)' : process.env.T1984_DOOR_JOURNAL, kill: KILL };
  await upZ('zone1');
  let L0 = null; for (let i = 0; i < 120; i++) { L0 = await look({ vils: true }); if (L0 && !L0.nov && L0.vils && L0.vils.length) break; await sleep(2000); }
  R.day0 = L0.wday; R.atomic = L0.atomic;
  const vil = (process.env.T2001_VID && L0.vils.find((x) => x.vid === +process.env.T2001_VID)) || L0.vils.slice().sort((a, b) => (b.n - a.n) || (b.food - a.food))[0]; R.vil = vil; const VID = vil.vid;   // ★[T2011] T2001_VID = 고른 마을(사냥꾼 작업 셀 `_t728HuntWk` 이 있는 마을)
  const VX = vil.ccx * 32 + 16 + 64, VY = vil.ccy * 32 + 16;
  const A = await open(`username=&name=t2001kill&color=%23ffffff`); const pid = A.welcome.playerId, tok = A.welcome.guestToken; R.pid = pid;
  send(A, { type: 'teleport_debug', x: VX, y: VY }); await sleep(1500);
  send(A, { type: '__e2e_give', kgs: { fish: Array(120).fill(1.2) }, items: { berry: 300 }, quiet: true }); await sleep(3000);
  R.inv0 = ((await look({ pid })) || {}).inv;   // 첫 거래(값 찾기 거래 포함) 앞 가방
  send(A, { type: 'village_trade', vid: VID }); await sleep(1500);
  const rows = (A.board && A.board.rows) || [];
  const findTake = async (give, not) => { const pref = ['food', 'grain', 'rice', 'barley', 'fruit', 'fish', 'meat', 'herb', 'hide', 'bone', 'stone', 'wood'];
    const cand = rows.filter((r) => r.res !== give && r.res !== not && r.stock > 3).sort((x, y) => ((pref.indexOf(x.res) + 1 || 99) - (pref.indexOf(y.res) + 1 || 99)));
    for (const r of cand.slice(0, 12)) { const b0 = A.board; send(A, { type: 'village_trade_exec', vid: VID, give, take: r.res, qty: 5 }); await sleep(2500); if (A.board !== b0 && !/바꿀 수 없|갖고 있지/.test((A.notices.slice(-1)[0] || [0, ''])[1])) return r.res; }
    return null; };
  R.takes = { sell: await findTake('fruit', null) }; R.takes.buy = await findTake('fruit', R.takes.sell);
  const O = await look({ open: VID }); R.req = O && O.pick;
  if (O && O.pick) { send(A, { type: '__e2e_give', items: { [O.pick.inv]: 40 }, quiet: true }); await sleep(1500); }
  //   스무 번 — 팔기 · 사기 · 납품을 섞어(차례 sell buy deliver …) · 거래마다 2.5초 · KILL 번째 뒤 2초(사람 저장이 central 에 닿게) SIGKILL
  const plan = []; for (let i = 0; i < 20; i++) plan.push(['sell', 'buy', 'deliver'][i % 3]);
  R.trades = [];
  for (let i = 0; i < 20; i++) {
    const door = plan[i] === 'deliver' && !(O && O.pick) ? 'sell' : plan[i]; const n0 = A.notices.length;
    if (door === 'deliver') send(A, { type: 'village_deliver', vid: VID, item: O.pick.req, want: 1 });
    else send(A, { type: 'village_trade_exec', vid: VID, give: 'fruit', take: door === 'sell' ? R.takes.sell : R.takes.buy, qty: 5 });
    if (WIN && i + 1 === KILL) { for (let w = 0; w < 100 && A.notices.length === n0; w++) await sleep(20); R.winNoteAt = Date.now(); R.before = { bag: rowInv(await rowOf(pid)), live: (await look({ pid, stor: VID })) }; R.trades.push({ i: i + 1, door, note: A.notices.slice(n0).map((x) => x[1]).join(' | ').slice(0, 70), inv: R.before.live.inv }); break; }
    await sleep(2500);
    R.trades.push({ i: i + 1, door, note: A.notices.slice(n0).map((x) => x[1]).join(' | ').slice(0, 70), inv: ((await look({ pid })) || {}).inv });
    if (i + 1 === KILL) break;
  }
  if (!WIN) await sleep(2000);
  if (!WIN) R.before = { bag: rowInv(await rowOf(pid)), live: (await look({ pid, stor: VID })) };
  R.cw = (() => { try { return fs.readFileSync(`${DDIR}/cw.jsonl`, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).ms); } catch (e) { return []; } })();
  R.obs1 = rd().filter((x) => x.k === 'sv').length;
  await downP(Z, 'SIGKILL'); Z = null; await close(A);
  R.db = dbRead(VID);
  await sleep(800); await upZ('zone2');
  let L2 = null; for (let i = 0; i < 120; i++) { L2 = await look({ stor: VID }); if (L2 && !L2.nov && L2.storage) break; await sleep(1000); }
  R.after = { rep: L2.rep, cap: (() => { try { return JSON.parse(fs.readFileSync(`${DDIR}/replay-cap.json`, 'utf8')); } catch (e) { return null; } })(), liveAt: L2.storage };
  const B2 = await open(`username=&name=t2001kill&color=%23ffffff&guest_token=${encodeURIComponent(tok)}`); await sleep(2500);
  R.after.bag = rowInv(await rowOf(pid)); R.after.inv = ((await look({ pid })) || {}).inv; R.samePid = B2.welcome.playerId === pid;
  await close(B2);
  // 판정
  const exp = add(R.db.storage, R.db.sum), got = R.after.cap ? R.after.cap[VID] : null;
  const SD = (() => { try { return JSON.parse(fs.readFileSync(`${DDIR}/replay-side.json`, 'utf8'))[VID]; } catch (e) { return null; } })();
  R.hw = SD ? { before: R.db.hw ? R.db.hw.length : 0, replay: SD.hw ? SD.hw.length : 0, same: JSON.stringify(SD.hw) === JSON.stringify(R.db.hw), keysOnlyBefore: (R.db.keys || []).filter((k) => !SD.keys.includes(k)), keysOnlyReplay: SD.keys.filter((k) => !(R.db.keys || []).includes(k)) } : null;
  R.check = {
    journal: R.db.lines, doors: R.db.doors,
    replayExact: got ? Object.keys(sub(got, exp)).length === 0 : (R.db.lines === 0 ? 'no-journal' : false), replayDiff: got ? sub(got, exp) : null,
    bagSame: Object.keys(sub(R.after.bag, R.before.bag)).length === 0, bagDiff: sub(R.after.bag, R.before.bag),
    memVsRow: R.before.live && R.before.live.inv ? sub(R.after.bag, R.before.live.inv) : null,   // 다시 뜬 사람 행 − 죽기 직전 존 메모리 가방(창 재현에서 그 거래 몫)
  };
  //   문 몫 보존: 일지에 든 거래(뒤에서 n 번) 동안의 가방 차 + 일지 곳간 차 = 0(품목마다 · 수수료 쌓임 1 미만)
  { const n = R.db.lines, T = R.trades, a = T.length - n - 1; const invA = a >= 0 ? T[a].inv : R.inv0, invB = T[T.length - 1].inv;
    const MAP = { berry: 'fruit' };   // 봇이 내는 낱 품목 → 곳간 칸(베리는 곳간에서 과일 칸)
    const mapK = (o) => { const r = {}; for (const [k, x] of Object.entries(o || {})) { const kk = MAP[k] || k; r[kk] = (r[kk] || 0) + x; } return r; };
    const s2 = add(mapK(sub(invB, n > T.length ? R.inv0 : invA)), R.db.sum); const big = Object.entries(s2).filter(([, x]) => Math.abs(x) >= 1); R.check.conserve = { n, sum: s2, big }; }
  fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(R, null, 1));
  fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify({ knob: R.knob, kill: KILL, vil: VID, atomic: R.atomic, takes: R.takes, req: R.req, trades: R.trades.length, sv1: R.obs1, check: R.check, rep: R.after.rep, hw: R.hw }));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
