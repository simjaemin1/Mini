#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1961 ② 탐침 · 제품 무변) 봇 플레이어 하나 · 원자 모드(도적 점검 문을 참으로 · T1806 꼴) · 하루 60초 ·
//   날이 바뀐 직후 행동 넷(ⓐ 곳간 거래 · ⓒ 집터 의뢰 냄 + 게시판 납품 · ⓓ 나무 치기 · 상자 넣기 · ⓑ 캐러밴 · 장 손님과 사고팖 = 플레이어 문 없음 → 못 함)
//   → 날 한가운데 존 SIGKILL → 다시 띄움 → 품목마다 (플레이어 가방 + 마을 곳간 + 상자) 합 · 의뢰 칸 · 나무를 죽기 직전과 견준다.
// 쓰는 법: T1903_SNAP_CHEAP=1|2 node 계측/T1961_2026-12-09/t1961-probe.js <판 폴더> [판 수]   (env 그대로 존에)
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const WebSocket = require(path.join(ROOT, 'node_modules', 'ws'));
const CPORT = 3010, HPORT = 3020, DDIR = process.argv[2] || '/tmp/t1961-probe', N = +(process.argv[3] || 1), VID = 1, DAY = 60000;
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
// 원자 모드(T1806 꼴) — 도적 점검 문을 참으로(villages 는 부를 때마다 exports 에서 읽는다)
const BD=require(${JSON.stringify(path.join(ROOT, 'server', 'bandits'))}); BD.t1544NeedsCheckpoint=()=>true;
const VM=require(${JSON.stringify(path.join(ROOT, 'server', 'villages.js'))});
const Zm=require(${JSON.stringify(path.join(ROOT, 'server', 'zone.js'))});
const D=process.env.PROBE_DIR, VID=+process.env.PROBE_VID; let H=null;
const num=(o)=>{const r={}; for(const k of Object.keys(o||{})){const v=o[k]; if(typeof v==='number'&&Number.isFinite(v)) r[k]=+v.toFixed(6);} return r;};
function look(q){ H=H||Zm.__testBind(); const V=H.SimVillages; const vil=V.villageByDbId(VID); if(!vil||!vil.econ) return {nov:true};
  const o={ wday: V.__t1440 ? V.__t1440.state().world.day : null, ready: true, storage: num(vil.econ.storage), cash: +(((vil.econ.treasury||{})._cash)||0).toFixed(6),
    psite: vil._psite ? { cx: vil._psite.cx, cy: vil._psite.cy, stage: vil._psite.stage, owner: vil._psite.owner || vil._psite.pid || null } : null,
    psiteN: (()=>{ let n=0; for(const b of H.buildings.values()) if(b.type==='hut_site'&&b.data&&b.data.psite===1) n++; return n; })(),
    boards: (()=>{ const o={}; for(const vid of [1,2]){ try { const r=V.villageBoard(vid, 0, 0); o[vid]=r&&r.rows?r.rows.map((x)=>({item:x.item,qty:x.qty,remain:x.remain,filled:x.filled,give:x.give})):(r&&r.err||null); } catch(e){ o[vid]={err:e.message}; } } return o; })(),
    vils: [1,2].map((vid)=>{ const v=V.villageByDbId(vid); return v?{vid,ccx:v.ccx,ccy:v.ccy,storage:num(v.econ.storage)}:null; }),
    chests: [...H.buildings.values()].filter((b)=>b.type==='chest').map((b)=>({id:b.id,dbId:b.dbId,owner:b.owner_id||b.ownerId||null,items:num(b.data)})),
    stat: V.__t1903 ? V.__t1903.stat() : null };
  if(q.pid){ for(const p of H.players.values()) if(p.playerId===q.pid){ o.inv=num(p.inventory); o.inv.wood=p.wood!=null?p.wood:o.inv.wood; o.pos={x:p.x,y:p.y}; } }
  if(q.tree){ let best=null,bd=1e18; const P=q.tree; for(const r of H.resources.values()){ if(!r||!/tree/.test(String(r.type||''))||r.hp<=0) continue; const d=(r.x-P.x)**2+(r.y-P.y)**2; if(d<bd){bd=d;best=r;} } o.tree=best?{id:best.id,x:best.x,y:best.y,hp:best.hp,type:best.type,dbId:best.dbId||null}:null; }
  if(q.house){ const ts=vil._terrSet?[...vil._terrSet]:[]; o.houseCand=[]; for(const k of ts){ const [x,y]=k.split(',').map(Number); if(x%2||y%2) continue; const d=Math.hypot(x-vil.ccx,y-vil.ccy); if(d<17||d>24) continue; o.houseCand.push({x:x*32+16,y:y*32+16,d}); } o.houseCand.sort((a,b)=>a.d-b.d); o.houseCand=o.houseCand.filter((c,i)=>i%7===0).slice(0,40); }
  if(q.treeId!=null){ const r=H.resources.get(q.treeId); o.treeNow=r?{hp:r.hp}:null; }
  if(q.place){ for(const p of H.players.values()) if(p.playerId===q.place.pid){ p.x=q.place.x; p.y=q.place.y; p.vx=0; p.vy=0; if(p.inputQueue) p.inputQueue.length=0; o.placed=true; } }
  return o; }
setInterval(()=>{ const a=D+'/ask'; if(!fs.existsSync(a)) return; let q={}; try{q=JSON.parse(fs.readFileSync(a,'utf8'));}catch(e){} try{fs.unlinkSync(a);}catch(e){}
  let o; try{o=look(q);}catch(e){o={err:e.message,st:e.stack};} fs.writeFileSync(D+'/mem.tmp',JSON.stringify(o)); fs.renameSync(D+'/mem.tmp',D+'/mem.json'); },100).unref();`;

async function trip(k) {
  const R = { k, acts: {} };
  const a = await open(`username=&name=t1961_${k}_${process.env.T1903_SNAP_CHEAP || 'd'}&color=%23ffffff`);
  const pid = a.welcome.playerId, tok = a.welcome.guestToken; R.pid = pid;
  // 날이 막 바뀐 때를 기다린다(행동 · 죽임이 같은 날 · 하루 한가운데)
  let d0 = (await look({})).wday; for (let i = 0; i < 400; i++) { await sleep(250); const d = (await look({})).wday; if (d !== d0) { d0 = d; break; } }
  R.day = d0; const T0 = Date.now(); await sleep(2000);
  send(a, { type: '__e2e_give', kgs: { fish: [1.7, 1.2, 0.9] }, items: { pillar: 6, rafter: 8, thatch: 8, plank: 16 }, tools: ['hammer', 'axe'], quiet: true }); await sleep(1000);
  R.S0 = await look({ pid });
  R.Tpre = await look({ pid });
  // ⓐ 곳간 거래(물고기 1 → 곳간에 재고 있는 것 1)
  send(a, { type: 'village_trade', vid: VID }); await sleep(700);
  let deal = null; const b0 = a.board;
  if (b0 && Array.isArray(b0.rows)) for (const r of b0.rows.filter((r) => r.res !== 'fish' && r.stock > 1)) { const before = a.board;
    send(a, { type: 'village_trade_exec', vid: VID, give: 'fish', take: r.res, qty: 1 }); await sleep(700);
    if (a.board !== before) { deal = { take: r.res }; break; } }
  R.acts.trade = deal ? deal : '못 함 — ' + (a.notices.slice(-1)[0] || '').slice(0, 60);
  R.Tpost = await look({ pid });
  // ⓒ-1 의뢰 냄(집터 의뢰 · 재료 선납)
  //   집터는 큰집 마당(r ≥ 16.5칸) 밖 · 사람 400 px 안 — 영토 칸 가운데 17 ~ 24칸 띠의 후보마다 곁으로 옮겨(정본 텔레포트 문) 맡긴다
  let hdone = null; const HC = (await look({ house: true })).houseCand || []; const hn = [];
  for (const c of HC) { send(a, { type: 'teleport_debug', x: c.x - 96, y: c.y }); await sleep(500); const n0 = a.notices.length;
    send(a, { type: 'request_village_house', atX: c.x, atY: c.y }); await sleep(400); const t = a.notices.slice(n0).join(' | '); hn.push(t.slice(0, 50));
    if (/집 짓기를 맡겼습니다/.test(t)) { hdone = c; break; } }
  R.acts.house = hdone ? { at: hdone, tries: hn.length } : '못 함 — ' + [...new Set(hn)].join(' | ').slice(0, 240);
  // ⓒ-2 게시판 납품(걸린 의뢰 하나 · 그 품목을 받아 1 개 낸다)
  const LB = await look({}); let dv = null, row = null;
  for (const vv of LB.vils || []) { const rows = (LB.boards || {})[vv && vv.vid]; const r0 = Array.isArray(rows) && rows.find((r) => r.remain > 0 && Array.isArray(r.give) && r.give.length); if (r0) { dv = vv; row = r0; break; } }
  if (row) { send(a, { type: 'teleport_debug', x: dv.ccx * 32 + 16 + 64, y: dv.ccy * 32 + 16 }); await sleep(800); const it = row.give[0]; send(a, { type: '__e2e_give', items: { [it]: 3 }, quiet: true }); await sleep(600); const n0 = a.notices.length;
    send(a, { type: 'village_deliver', vid: dv.vid, item: it, want: 1 }); await sleep(900); R.acts.deliver = { vid: dv.vid, item: it, req: row.item, note: a.notices.slice(n0).join(' | ').slice(0, 100) }; }
  else R.acts.deliver = '못 함 — 걸린 의뢰 없음';
  // ⓓ-1 상자(짓고 넣기)
  send(a, { type: 'craft_building', recipe: 'item_chest' }); await sleep(700);
  send(a, { type: 'build', buildType: 'chest', floor: 0 }); await sleep(1200);
  const mc = await look({}); const ch = mc && mc.chests && mc.chests.find((c) => c.owner === pid);
  if (ch) { const n0 = a.notices.length; send(a, { type: 'chest_put', buildingId: ch.id, item: 'plank', amount: 3 }); await sleep(700); R.acts.chest = { id: ch.id, note: a.notices.slice(n0).join(' | ').slice(0, 100), items: (((await look({})).chests || []).find((c) => c.id === ch.id) || {}).items }; } else R.acts.chest = '못 함 — 상자가 안 섬 ' + a.notices.slice(-4).join(' | ').slice(0, 160);
  // ⓓ-2 나무(가까운 나무 곁으로 자리만 옮기고 '가 gather' 정본 문으로 열 번)
  const L = await look({ pid }); const tr = (await look({ tree: L.pos })).tree;
  if (tr) { const n0 = a.notices.length; send(a, { type: 'teleport_debug', x: Math.round(tr.x - 20), y: Math.round(tr.y) }); await sleep(1500); send(a, { type: 'equip', tool: 'axe' }); await sleep(500);
    { const t2 = (await look({ tree: (await look({ pid })).pos })).tree; if (t2) Object.assign(tr, t2); } for (let i = 0; i < 10; i++) { send(a, { type: 'gather' }); await sleep(450); }
    R.acts.tree = { id: tr.id, type: tr.type, hp0: tr.hp, hp1: ((await look({ treeId: tr.id })).treeNow || {}).hp, pos: (await look({ pid })).pos, note: [...new Set(a.notices.slice(n0))].join(' | ').slice(0, 160) }; } else R.acts.tree = '못 함 — 나무 없음';
  await sleep(1500);
  R.S1 = await look({ pid }); R.S1.row = rowInv(await rowOf(pid));
  // 하루 한가운데 — 날 머리 40 ~ 70 % 안에서 끊는다
  const el = Date.now() - T0; if (el < 0.45 * DAY) await sleep(0.45 * DAY - el);
  R.killAtFrac = +((Date.now() - T0) / DAY).toFixed(3); R.S1b = await look({ pid }); R.sameDay = R.S1b.wday === R.day;
  await downP(Z, 'SIGKILL'); Z = null; await close(a);
  R.dbAtKill = dbRead(R.pid);
  await sleep(800); await upZ(); await sleep(4000);
  R.S2w = await look({ treeId: R.acts.tree && R.acts.tree.id });
  const b = await open(`username=&name=t1961_${k}&color=%23ffffff&guest_token=${encodeURIComponent(tok)}`); await sleep(1500);
  R.S2 = await look({ pid }); R.S2.row = rowInv(await rowOf(pid)); R.S2.treeNow = R.S2w.treeNow;
  await close(b);
  return R;
}
function dbRead(pid) {   // 죽은 뒤 — 존 DB(다시 뜨면 읽힐 값): 마을1 행 곳간 · 메타 날 · 내 상자 행
  const db = new (require('node:sqlite').DatabaseSync)(`${DDIR}/w-han.db`);
  try { const o = {}; const row = db.prepare('SELECT econ_state, day FROM villages WHERE id = ?').get(VID); o.rowDay = row && row.day;
    try { const e = JSON.parse(row.econ_state); const st = e.storage || (e.v && e.v.storage) || null; o.storage = {}; if (st) for (const [k, v] of Object.entries(st)) if (typeof v === 'number') o.storage[k] = +v.toFixed(6); else o.keys = Object.keys(e).slice(0, 20); } catch (er) { o.err = er.message; }
    try { const m = db.prepare('SELECT day FROM world_meta LIMIT 1').get(); o.metaDay = m && m.day; } catch (er) {}
    o.chests = db.prepare("SELECT id, data FROM buildings WHERE type = 'chest' AND owner_id = ?").all(pid).map((b) => { let d = {}; try { d = JSON.parse(b.data); } catch (er) {} const it = {}; for (const [k, v] of Object.entries(d)) if (typeof v === 'number' && !/^_/.test(k)) it[k] = v; return { id: b.id, it }; });
    return o; } finally { db.close(); }
}
(async () => {
  fs.rmSync(DDIR, { recursive: true, force: true }); fs.mkdirSync(DDIR, { recursive: true });
  fs.writeFileSync(WRAP, WRAPSRC);
  await upC(); await upZ(); await sleep(2000);
  const db = new (require('node:sqlite').DatabaseSync)(`${DDIR}/w-han.db`);
  const v = db.prepare('SELECT id, name, cx, cy FROM villages WHERE id = ?').get(VID); db.close();
  SQ = { x: v.cx * 32 + 16, y: v.cy * 32 + 16 };
  await downP(Z, 'SIGTERM'); Z = null; await upZ(); await sleep(3000);
  // 게시판 의뢰가 서도록 부족 픽스처(`__e2e_village_short` · 테스트 전용 문) 뒤 며칠 돌린다(하루 60초)
  await sleep(130000);
  { const w = await open('username=&name=t1961warm&color=%23ffffff'); await sleep(1000); send(w, { type: '__e2e_village_short', vid: VID }); await sleep(1000); console.log('[부족 픽스처]', w.notices.slice(-1)[0]); await close(w); }
  for (let i = 0; i < +(process.env.T1961_WARM || 80) / 10; i++) { await sleep(10000); const L = await look({}); if (L && L.boards && Object.values(L.boards).some((r) => Array.isArray(r) && r.length)) { console.log('[게시판]', JSON.stringify(L.boards)); break; } }
  console.log(`[T1961 탐침] T1903_SNAP_CHEAP=${process.env.T1903_SNAP_CHEAP || '(기본)'} · T1942_SNAP_LEAN=${process.env.T1942_SNAP_LEAN || '(기본)'} · 마을 ${v.name}`);
  const out = [];
  for (let k = 1; k <= N; k++) { let r; try { r = await trip(k); } catch (e) { r = { k, err: e.message }; if (!Z) await upZ().catch(() => {}); } out.push(r); fs.writeFileSync(`${DDIR}/result.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify({ k: r.k, err: r.err, acts: r.acts, kill: r.killAtFrac, sameDay: r.sameDay })); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
