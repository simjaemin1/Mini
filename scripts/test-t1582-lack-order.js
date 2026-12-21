#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t1582-lack-order.js — 켬(T1529_WELCOME_BOX)의 `lack` 차례 · 이어 붙인 통 · 쪽지 앞 · 깨어날 자리 미리 보냄 · 되돌림 · 끔 [T1582 · S2] ====================
//
// ★무엇을 재나 — T1582: 켬에서 둘레 밖 켜진 먼 마을로 한 번에 옮겨지면(되살아남 · 순간 이동) 새 둘레의 `lack` 이 `buildings_spawn` 한 묶음으로 **쪽지 뒤에** 갔다.
//   이 하네스는 서버 판(ws 클라 · 브라우저 없음 · 마을 켠 한반도 · 임시 DB 에 길 심음)에서 보내는 **차례**를 잰다(받은 쪽지마다 도착 번호 · 시각을 적는다):
//   Ⓐ 켬(기본 — env 없음 · ★[T1609] 켬 기본 · 기본 T1582 · 작은 세계라 `T1125_BIG=8192`) — 관측 소켓 둘이 먼 마을 청크를 켜 둔 채 접속한 사람이 그 안으로 `teleport_debug`:
//      1 이어 붙인 통 — 한 청크가 두 통에 안 갈라지고 · 같은 id 두 번 0 · 통 도착 차례 · 통 안 건물 차례로 청크 차례를 이으면 상자 안 L1 → 상자 밖 L1 · 마지막 두 통(쪽지 앞 마지막 · 밖 마지막)만 빼고 통 글자 ≥ `T1125_BIG` · 2 그리기 상자(`T1582_NEAR` = 1,900 px 체비쇼프) 안 청크 + 둘레 길이 전부 "🌀 텔레포트" 쪽지 **앞** ·
//      3 상자 안 청크는 L1 거리 차례(같으면 키 차례) · 4 상자 밖 청크는 쪽지 **뒤** · 틱마다 한 통(두 통 사이 `tick` ≥ 1) · L1 차례 ·
//      5 다 받은 건물 id = 통째 소켓(`t1453full=1`)의 그 청크 건물 id(빠짐 0) · 같은 id 두 번 0.
//   Ⓑ 같은 서버 · 진짜 죽음 길 — 깨어날 자리의 `lack`(그 마을은 관측 소켓이 켜 둠 · 접속한 몸은 먼 야생): 쓰러짐 → `respawn_choice`(포기) → `down_wake` →
//      깨어남까지 틱마다 한 통씩(이어 붙인 통) **미리** 간다(`player_respawn` 보다 1초 넘게 앞 · 그 뒤로 0).
//   Ⓒ 되돌림(`T1582_LACK_ORDER=0`) — Ⓐ 와 같은 순간 이동: 새 둘레 `lack` 이 쪽지 **뒤** 한 통(T1553 그대로 · 길도 뒤).
//   Ⓓ 끔(`T1529_WELCOME_BOX=0` — ★[T1609] 켬 기본이라 끔은 명시) — 길은 쪽지 **뒤**(옛 차례 · `_t1582Jump` 무동작) · 쪽지와 사이에 `buildings_spawn` 0.
//   Ⓔ 글자 약속 — 서버 `T1582_NEAR = 1500 + 400` · 클라 `TILE_RENDER_RADIUS = 1500` · `T1446_BPAD = 400`.
//   미끼 둘(이 파일 안 · 바꾼 자리 정확히 1 · 사본은 존 아이 프리로드가 컴파일 직전 글자를 바꾼다 — 파일 무변):
//      ① 끔에서 다른 사본(`T1582_LACK_ORDER` 가 `T1493_ROAD_BOX` 를 봐 끔에서도 켜짐) → Ⓓ "길은 쪽지 뒤" 빨강
//      ② 미리 보냄을 안 부르는 사본(`_t1453ViewTick` 의 `_t1582Pre` 줄 뺌) → Ⓑ "player_respawn 보다 1초 앞 · 그 뒤 0" 빨강
// ★자명 통과 금지 — 도착한 `lack` 청크 ≥ 3 · 상자 안 ≥ 2 · 밖 ≥ 1 · 상자 안 통 ≥ 2 · 밖 통 ≥ 2 · 심은 길 > 0 · 미리 보낸 청크 ≥ 3 · 미끼마다 어느 단언이 빨강인지 센다.
// 실행: node scripts/test-t1582-lack-order.js   (존 기동 다섯 · 약 8분)
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(central · hanbando)
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, spawnSync } = require('child_process');
const WebSocket = require('ws');
const LB = require('./lib-bait');
const FB = require('./fixture-boot');
const ROOT = path.join(__dirname, '..');
const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
const J = JSON.stringify;
const Z = ZONES.hanbando, ZID = 'hanbando', CPORT = 3010, ZPORT = Z.port, SQ = Z.mainSquare;
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const RSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '34-m-renderloop.js'), 'utf8'), CSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '00-const.js'), 'utf8');
const CS = +((fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8').match(/const CHUNK_SIZE = (\d+);/) || [])[1] || 0);   // 청크 px(정본 글자)
const NEAR = +((ZSRC.match(/const T1582_NEAR = (\d+) \+ (\d+);/) || [])[1] || 0) + +((ZSRC.match(/const T1582_NEAR = (\d+) \+ (\d+);/) || [])[2] || 0);   // 상자 반 폭 px(정본 글자)
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1582-'));
const BIG = 8192;   // 작은 세계(목적지 건물 724채 · 약 140 KB)라 압축 문턱(`T1125_BIG` 기본 65,536)이면 통이 한두 개 — 통이 여럿 나오게 Ⓐ · Ⓑ 판에만 낮춘다
const NC = CS / 32, W = Math.ceil(Z.zoneWidth / 32), H = Math.ceil(Z.zoneHeight / 32);
const KNOBS = ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG', 'T1582_LACK_ORDER'];

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, d) => { if (c) pass++; else fail++; say(`  ${c ? '✓' : '✗'} ${m}${d !== undefined && d !== '' ? '  ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 자리 고르기 ──────────────────────────────────────────────────────────────────────
const ckOf = (px, py) => [Math.floor(px / CS), Math.floor(py / CS)];
const [C0x, C0y] = ckOf(SQ.x, SQ.y);
const VB = (() => { const l = console.log; console.log = () => {}; try { return require('./t1446-synth').villageCenters(); } finally { console.log = l; } })();
const free = (x, y) => !VB.blocked(x, y);
const free9 = (x, y) => { for (const dx of [-40, 0, 40]) for (const dy of [-40, 0, 40]) if (!free(x + dx, y + dy)) return false; return true; };
const vpx = (v) => [v.cx * 32 + 16, v.cy * 32 + 16];
const cheb = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
//   먼 마을 — 광장 청크에서 체비쇼프 12 청크 넘게(둘레 · 옮긴 상자가 접속 둘레와 안 겹친다) 가장 가까운 것
const FARV = VB.vils.map((v) => ({ v, c: ckOf(...vpx(v)) })).filter((e) => cheb(e.c, [C0x, C0y]) >= 12).sort((a, b) => cheb(a.c, [C0x, C0y]) - cheb(b.c, [C0x, C0y]))[0] || null;
//   야생 자리(Ⓑ) — 광장 · 먼 마을에서 멀고 어느 마을 중심에서도 3,500 px 넘게 떨어진 설 수 있는 곳
const WILD = (() => { for (let r = 9; r <= 30; r++) for (const [sx, sy] of [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
  const gx = C0x + sx * r, gy = C0y + sy * r, x = gx * CS + CS / 2, y = gy * CS + CS / 2;
  if (!free9(x, y) || (FARV && cheb([gx, gy], FARV.c) < 8)) continue;
  if (VB.vils.some((v) => Math.hypot(vpx(v)[0] - x, vpx(v)[1] - y) < 3500)) continue;
  return { x, y }; } return null; })();
//   심을 길 — 먼 마을 둘레 ±5 청크의 성긴 칸(켜진 둘레 · 순간 이동 상자가 길을 받는지 본다)
const SEEDROWS = [];
if (FARV) for (let gx = FARV.c[0] - 5; gx <= FARV.c[0] + 5; gx++) for (let gy = FARV.c[1] - 5; gy <= FARV.c[1] + 5; gy++) for (let ly = 0; ly < NC; ly++) for (let lx = 0; lx < NC; lx++) {
  const cx = gx * NC + lx, cy = gy * NC + ly; if (cx < 0 || cy < 0 || cx >= W || cy >= H || (cx * 7 + cy * 13) % 23 !== 0 || !free(cx * 32 + 16, cy * 32 + 16)) continue;
  SEEDROWS.push([cy * W + cx, 15, 2147483647]); }
function seedDb(db) {
  const tmp = path.join(WD, 'seed.json'); fs.writeFileSync(tmp, J(SEEDROWS));
  const code = `const D = require(${J(path.join(ROOT, 'server', 'zone-local-db.js'))}); const R = JSON.parse(require('fs').readFileSync(${J(tmp)}, 'utf8'));
    D.db.exec('BEGIN'); for (const [k, v, d] of R) D.upsertRoadCell(${J(ZID)}, k, v, d); D.db.exec('COMMIT'); console.log(R.length);`;
  const r = spawnSync(process.execPath, ['-e', code], { env: { ...process.env, DB_PATH: db, ZONE_ID: ZID }, encoding: 'utf8' });
  return +String(r.stdout || '').trim().split('\n').pop() || 0;
}

// ── 띄우기 ──────────────────────────────────────────────────────────────────────────
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
async function stopAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; await sleep(800); }
function baitPre(b) {
  const f = path.join(WD, `bait-${Math.random().toString(36).slice(2, 7)}.cjs`);
  fs.writeFileSync(f, `'use strict';const M=require('module'),_c=M.prototype._compile,F=${J(b.from)},T=${J(b.to)},S=${J(path.join(ROOT, 'server', b.file))};
M.prototype._compile=function(c,fn){if(fn===S)c=c.replace(F,T);return _c.call(this,c,fn);};`);
  return f;
}
//   손잡이 env 는 판이 준 것만 — 어미 env 의 손잡이를 지우고 시작한다(env 없음 = 제품 기본)
async function boot(env, bait) {
  await stopAll();
  const D = path.join(WD, 'run-' + Math.random().toString(36).slice(2, 7)); fs.mkdirSync(D);
  const dbp = path.join(D, 'w.db'), seeded = seedDb(dbp);
  const c = sp('central.js', { PORT: String(CPORT), DB_PATH: path.join(D, 'central.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: ZID });
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) return { ok: false, why: 'central ' + cu.why };
  const zenv = Object.assign({ PORT: String(ZPORT), ZONE_ID: ZID, DB_PATH: dbp, CENTRAL_URL: `http://localhost:${CPORT}`, PUBLIC_HOST: 'localhost',
    ENABLE_VILLAGES: '1', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', _pre: bait ? baitPre(bait) : '' }, env);
  const e = Object.assign({}, process.env, zenv); for (const k of KNOBS) if (!(k in env)) delete e[k]; delete e._pre;
  const args = (zenv._pre ? ['-r', zenv._pre] : []).concat([path.join(ROOT, 'server', 'zone.js')]);
  const z = spawn(process.execPath, args, { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  z._o = ''; z.stdout.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); z.stderr.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); procs.push(z);
  const zu = await FB.waitUp(z, /zone server up on/, { name: ZID, capMs: 300000 });
  return { ok: zu.ok, why: zu.why, z, seeded };
}

//   ★[T2318 · 하네스만] 마을 시딩이 끝났다는 존의 말(\`마을 시딩 완료\` · villages.js 정본 줄)을 기다린다 — 종전 고정 8초는 CI 짐에서 모자랐다(먼 마을 건물이 덜 선 채 자리를 골라 전제 빨강).
//     말이 이미 났으면 바로 · 상한 240초 · 그 뒤 1초(청크 켜짐 한 틱).
async function seedWait(bt) { const t0 = Date.now(); while (bt.z && !/마을 시딩 완료/.test(bt.z._o) && Date.now() - t0 < 240000) await sleep(500); bt.seedMs = Date.now() - t0; await sleep(1000); }

// ── 소켓 — 받은 쪽지마다 도착 번호(i) · 시각(t) · 종류 · 청크 · 건물 id ────────────────────────────────
const bck = (b) => Math.floor(b.x / CS) + '_' + Math.floor(b.y / CS);   // 건물 좌표(존 로컬 px) → 청크 키(서버 `chunkManager` 와 같은 칸 · 청크 1,024 px)
function sock(q, ping) {
  const ws = new WebSocket(`ws://127.0.0.1:${ZPORT}/?${q}`, { perMessageDeflate: false });
  const S = { ws, log: [], wel: null, pid: null, pos: null, token: null, held: new Set(), dup: 0, ticks: 0 };
  ws.on('message', (d) => {
    const str = String(d); let m; try { m = JSON.parse(str); } catch (e) { return; }
    const e = { i: S.log.length, t: Date.now(), type: m.type };
    if (m.type === 'welcome' && !S.wel) { S.wel = m; S.pid = m.pid || null; S.token = m.guestToken || null; for (const b of m.buildings || []) S.held.add(b.id); e.n = (m.buildings || []).length; }
    else if (m.type === 'buildings_spawn') { e.len = str.length; e.cks = new Set(); e.ids = []; for (const b of m.buildings || []) { e.cks.add(bck(b)); e.ids.push(b.id); if (S.held.has(b.id)) S.dup++; S.held.add(b.id); } }
    else if (m.type === 'road_cells') { e.n = (m.cells || []).length / 3; e.cks = new Set(); const c = m.cells || []; for (let j = 0; j < c.length; j += 3) e.cks.add(Math.floor(c[j] / NC) + '_' + Math.floor(c[j + 1] / NC)); }
    else if (m.type === 'notice') e.text = m.text;
    else if (m.type === 'player_respawn') e.rpid = m.pid;
    else if (m.type === 'player_down_state') { e.dpid = m.pid; e.isDown = m.isDown; }
    else if (m.type === 'down_wake') { e.x = m.x; e.y = m.y; e.wakeInMs = m.wakeInMs; }
    else if (m.type === 'tick') { S.ticks++; if (S.pid != null && Array.isArray(m.players)) { const me = m.players.find((p) => p.pid === S.pid); if (me) S.pos = [me.x, me.y]; } }
    S.log.push(e);
  });
  ws.on('error', () => {});
  S.ready = (async () => { for (let k = 0; k < 400 && !(S.wel && (S.pos || /observer=1/.test(q))); k++) await sleep(50); return !!S.wel; })();
  S.send = (o) => { try { ws.send(J(o)); } catch (e) {} };
  const iv = setInterval(() => S.send({ type: 'ping', t: Date.now() }), ping || 3000);   // 존은 입력 · ping 없는 소켓을 끊는다 · 관측 소켓도 같다
  ws.on('close', () => clearInterval(iv));
  S.close = () => { clearInterval(iv); try { ws.close(); } catch (e) {} };
  return S;
}
async function tp(S, x, y) { S.send({ type: 'teleport_debug', x, y }); for (let k = 0; k < 80; k++) { await sleep(25); if (S.pos && Math.abs(S.pos[0] - x) < 1 && Math.abs(S.pos[1] - y) < 1) return true; } return false; }
const cpx = (g) => g * CS + CS / 2;

// ── 서버가 쓰는 같은 자 — 자리에서 청크 사각까지(L1 · 체비쇼프) · 차례 = L1 → 키 글자 ─────────────────────────
function dist(x, y, k) {
  const [cx, cy] = k.split('_').map(Number), x0 = cx * CS, y0 = cy * CS;
  const dx = x < x0 ? x0 - x : (x > x0 + CS ? x - x0 - CS : 0), dy = y < y0 ? y0 - y : (y > y0 + CS ? y - y0 - CS : 0);
  return { k, l1: dx + dy, ch: Math.max(dx, dy) };
}
const cmp = (a, b) => a.l1 - b.l1 || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
const boxKeys = (x, y) => { const [cx, cy] = ckOf(x, y), s = []; for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) s.push((cx + dx) + '_' + (cy + dy)); return s; };
const byChunk = (blds) => { const m = new Map(); for (const b of blds) { const k = bck(b); if (!m.has(k)) m.set(k, []); m.get(k).push(b.id); } return m; };

// ── 판 하나: 먼 마을을 관측 소켓으로 켜 두고 → 접속 → 순간 이동 · 받은 쪽지 적기 ─────────────────────────────
async function runTele(env, bait, opts) {
  const R = { why: null }; opts = opts || {};
  const bt = await boot(env, bait); if (!bt.ok) { R.why = bt.why; return R; }
  R.seeded = bt.seeded;
  if (!FARV) { R.why = '먼 마을 없음'; return R; }
  await seedWait(bt);   // 마을 시딩이 끝날 때까지(★[T2318] 고정 8초 → 조건)
  const [vx, vy] = vpx(FARV.v), O1 = sock(`observer=1&vx=${vx}&vy=${vy}`);
  await O1.ready; await sleep(3500);
  const F1 = sock('name=t1582f1&t1453full=1'); await F1.ready; await sleep(500);
  //   ★[T2318 · 하네스만] 먼 마을 둘레 건물이 다 켜질 때까지 — 통째 소켓으로 두 번 잇달아 같은 수(> 0)가 나오면 선 것(상한 90초 · CI 12-18: 고정 잠에서 건물 209 · lack 청크 2 로 전제 빨강)
  let F1w = F1.wel, nPrev = (F1w.buildings || []).length; F1.close();
  for (let k = 0; k < 30; k++) { await sleep(3000); const Fx = sock('name=t1582f1&t1453full=1'); await Fx.ready; const n = ((Fx.wel && Fx.wel.buildings) || []).length; Fx.close(); if (Fx.wel) F1w = Fx.wel; if (n > 0 && n === nPrev) break; nPrev = n; }
  R.farN = (F1w.buildings || []).length;
  const cnt1 = byChunk(F1w.buildings || []), sz1 = new Map(); for (const b of F1w.buildings || []) sz1.set(bck(b), (sz1.get(bck(b)) || 0) + J(b).length + 1);
  //   순간 이동 자리 고르기 — 상자(±2)에 든 건물 청크 중 상자 안(≤ 1,900) · 밖(> 1,900)이 같이 있게(청크 모서리에서 10 px · 1,014 px 에 선다)
  let best = null;
  for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) for (const fx of [10, CS - 10]) for (const fy of [10, CS - 10]) {
    const gx = FARV.c[0] + dx, gy = FARV.c[1] + dy, x = gx * CS + fx, y = gy * CS + fy; if (!free9(x, y)) continue;
    const nl = [], fl = []; for (const k of boxKeys(x, y)) if (cnt1.has(k)) { const e = dist(x, y, k); (e.ch <= NEAR ? nl : fl).push(e); }
    const pack = (l) => { let n = 0, len = 0; for (const e of l.sort(cmp)) { len += sz1.get(e.k); if (len >= BIG) { n++; len = 0; } } return n + (len ? 1 : 0); };   // 서버가 이어 붙이는 같은 셈(통 수)
    const near = nl.length, far = fl.length, nm = pack(nl), fm = pack(fl);
    const sc = (near >= 2 && far >= 1 ? 500 : 0) + (nm >= 2 && fm >= 2 ? 500 : 0) + Math.min(near, 6) * 10 + Math.min(far, 6);
    if (!best || sc > best.sc) best = { x, y, gx, gy, sc };
  }
  R.cands = best && best.sc;
  if (!best) { R.why = '순간 이동 자리 없음'; return R; }
  const O2 = sock(`observer=1&vx=${cpx(best.gx)}&vy=${cpx(best.gy)}`);   // 옮겨 갈 상자를 통째 켜 둔다(옮겨 가며 새로 켜지는 청크가 없게)
  await O2.ready; await sleep(3500);
  const F2 = sock('name=t1582f2&t1453full=1'); await F2.ready; await sleep(500);
  const full = F2.wel.buildings || [], cnt = byChunk(full); R.fullN = full.length; R.ckMatch = full.every((b) => !b._chunkKey || b._chunkKey === bck(b)); R.fullHasXY = full.every((b) => Number.isFinite(b.x) && Number.isFinite(b.y));
  R.F = { cnt, roadsW: (F2.wel.roads || []).length / 3 }; F2.close();
  const C = sock('name=t1582c'); await C.ready; await sleep(1500);
  R.cWelIn = (C.wel.buildings || []).filter((b) => boxKeys(best.x, best.y).includes(bck(b))).length;   // 접속 때(광장) 이미 가진 목적지 상자 건물(0 이어야 — 전부 lack)
  R.dest = best;
  const mark = C.log.length, dupPre = C.dup, t0 = Date.now(); C.send({ type: 'teleport_debug', x: best.x, y: best.y });
  let arrived = false; for (let k = 0; k < 120 && !arrived; k++) { await sleep(25); arrived = !!(C.pos && Math.abs(C.pos[0] - best.x) < 1 && Math.abs(C.pos[1] - best.y) < 1); }
  R.arrived = arrived; await sleep(opts.settle || 4500);
  R.msgs = C.log.slice(mark); R.dupPre = dupPre; R.dup = C.dup - dupPre; R.held = C.held; R.t0 = t0; R.log = (bt.z._o.match(/\[T15[0-9][0-9]\][^\n]*/g) || []).slice(0, 2);   // ★[T2020] 겹침은 순간 이동 요청 뒤 것만 센다 — 접속 때(welcome 와 켜짐 방송이 광장 청크를 겹쳐 보내는 판 · 15판에 4번) 것은 이 하네스가 재는 차례가 아니다(제품 쪽 따로 회부) R.held = C.held; R.t0 = t0; R.log = (bt.z._o.match(/\[T15[0-9][0-9]\][^\n]*/g) || []).slice(0, 2);
  for (const S of [C, O1, O2]) S.close();
  return R;
}

// ── 판 풀이 — 도착 차례 · 쪽지 앞뒤 · 청크 ──────────────────────────────────────────────────────
function digest(R) {
  const d = R.dest, M = R.msgs, box = new Set(boxKeys(d.x, d.y));
  const nIdx = M.findIndex((m) => m.type === 'notice' && /텔레포트/.test(m.text || ''));
  //   ★[T2318 · 하네스만 · 단언 무변] \`buildings_spawn\` 은 통째 소켓(F2 · 순간 이동 앞)이 아는 건물을 하나라도 실은 통만 센다 — 쪽지 뒤 기다림(4.5초) 사이 마을 사람이 새로 낸
  //     밭 · 집(\`vb<rowid>\` 켜짐 방송 · 아는 id 0)이 짐 판에서 Ⓓ "통 0" 을 51 로(12-21 판) · Ⓒ "한 통" 을 2 로(CI 12-20) 만들었다. 뺀 통 수는 \`newBs\`(적기만).
  const KNOWN = new Set(); for (const ids of R.F.cnt.values()) for (const id of ids) KNOWN.add(id);
  const bsAll = M.filter((m) => m.type === 'buildings_spawn'), bs = bsAll.filter((m) => (m.ids || []).some((id) => KNOWN.has(id))), newBs = bsAll.length - bs.length, rc = M.filter((m) => m.type === 'road_cells');
  const exp = [...R.F.cnt.keys()].filter((k) => box.has(k)).map((k) => dist(d.x, d.y, k)).sort(cmp);   // 목적지 상자의 건물 있는 청크(통째 소켓 기준) — 차례대로
  const near = exp.filter((e) => e.ch <= NEAR), far = exp.filter((e) => e.ch > NEAR);
  const first = (k) => M.findIndex((m) => m.type === 'buildings_spawn' && m.cks.has(k) && bs.includes(m));   // ★[T2318] 아는 건물 실은 통만
  const arr = (list) => list.map((e) => ({ e, at: first(e.k) }));
  const one = bs.filter((m) => m.cks.size === 1);
  const roadBox = rc.filter((m) => [...m.cks].some((k) => box.has(k)));
  const ticksBetween = (a, b) => M.slice(a + 1, b).filter((m) => m.type === 'tick').length;
  return { M, nIdx, bs, newBs, rc, exp, near, far, nearA: arr(near), farA: arr(far), allOne: bs.length > 0 && one.length === bs.length, boxBs: bs.filter((m) => [...m.cks].some((k) => box.has(k))),
    roadBefore: roadBox.filter((m) => m.i < (M[nIdx] || { i: 1e9 }).i).reduce((s, m) => s + m.n, 0), roadAfter: roadBox.filter((m) => m.i > (M[nIdx] || { i: -1 }).i).reduce((s, m) => s + m.n, 0), ticksBetween, first, box };
}
const seqOf = (A) => A.slice().sort((a, b) => a.at - b.at).map((x) => x.e.k);
const sortedK = (list) => list.slice().sort(cmp).map((e) => e.k);

// Ⓐ 단언 모음 — 미끼가 쓰는 같은 판정(아이디 · 통과 · 글)
function judgeA(R) {
  const J2 = []; const add = (id, c, m, d) => J2.push({ id, c: !!c, m, d });
  const D = digest(R), nI = D.nIdx, nT = D.M[nI] ? D.M[nI].i : -1;
  const nearM = D.bs.filter((m) => m.i < nT), farM = D.bs.filter((m) => m.i > nT);   // 쪽지 앞 통 · 뒤 통(도착 차례)
  const flat = (ms) => { const o = []; for (const m of ms) for (const k of m.cks) if (!o.includes(k)) o.push(k); return o; };   // 통 도착 차례 · 통 안 건물 차례로 청크가 처음 나온 차례
  const seen = new Map(); for (const m of D.bs) for (const k of m.cks) seen.set(k, (seen.get(k) || 0) + 1);
  const split = [...seen.values()].filter((n) => n > 1).length;
  const lens = (ms) => ms.map((m) => m.len);
  const big = D.bs.filter((m) => !(m === nearM[nearM.length - 1] || m === farM[farM.length - 1])).every((m) => m.len >= BIG);   // 쪽지 앞 마지막 통 · 밖 마지막 통만 작을 수 있다
  const nearB = D.near.length >= 2 && D.nearA.every((x) => x.at >= 0 && D.M[x.at].i < nT), farB = D.far.length >= 1 && D.farA.every((x) => x.at >= 0 && D.M[x.at].i > nT);
  add('pre', !R.why && R.arrived && nI >= 0 && R.cWelIn === 0 && D.near.length >= 2 && D.far.length >= 1 && D.exp.length >= 3 && D.roadBefore + D.roadAfter > 0 && R.seeded > 1000 && nearM.length >= 2 && farM.length >= 2,
    '[전제] 순간 이동이 됐고 · 접속 때 목적지 상자 건물 0(전부 lack) · lack 청크 ≥ 3(상자 안 ≥ 2 · 밖 ≥ 1) · 심은 길이 왔다 · 상자 안 통 ≥ 2 · 상자 밖 통 ≥ 2(빈 통과 금지)', R.why || `lack 청크 ${D.exp.length} (안 ${D.near.length} · 밖 ${D.far.length}) · 통 안 ${nearM.length} 밖 ${farM.length} · 길 칸 ${D.roadBefore + D.roadAfter} · 접속 때 가진 ${R.cWelIn} · 자리 점수 ${R.cands}`);
  add('one', D.bs.length > 0 && split === 0 && R.dup === 0 && J(flat(D.bs)) === J(sortedK(D.near).concat(sortedK(D.far))) && big && D.exp.length >= 3,
    `Ⓐ ★1 이어 붙인 통 — 청크가 두 통에 안 갈라지고(갈라진 ${split}) · 같은 id 두 번 0 · 통 차례대로 이으면 상자 안 L1 → 밖 L1 · 마지막 두 통 빼고 통 글자 ≥ ${BIG}`, `안 통 글자 ${lens(nearM).join('/')} · 밖 통 글자 ${lens(farM).join('/')} · 청크 차례 ${flat(D.bs).join(' ')}`);
  add('beforeNote', nearB && D.roadBefore > 0 && D.roadAfter === 0, 'Ⓐ ★2 상자 안(≤ 1,900 px) lack 청크 전부 + 둘레 길이 "텔레포트" 쪽지 앞', `쪽지 앞 안 통 ${nearM.length} · 길 앞 ${D.roadBefore} · 뒤 ${D.roadAfter}`);
  add('nearOrder', nearB && J(flat(nearM)) === J(sortedK(D.near)), 'Ⓐ ★3 상자 안 청크는 (통 도착 차례 · 통 안 건물 차례로) L1 거리 차례(같으면 키 차례)', `받은 ${flat(nearM).join(' ')}`);
  let tickOk = farM.length >= 2; for (let j = 1; j < farM.length; j++) if (D.ticksBetween(D.M.indexOf(farM[j - 1]), D.M.indexOf(farM[j])) < 1) tickOk = false;
  add('farAfter', farB && J(flat(farM)) === J(sortedK(D.far)) && tickOk, 'Ⓐ ★4 상자 밖 청크는 쪽지 뒤 · 틱마다 한 통(두 통 사이 `tick` ≥ 1) · L1 차례', `쪽지 뒤 밖 통 ${farM.length} · 틱 간격 ${tickOk}`);
  const want = new Map(); for (const e of D.exp) want.set(e.k, new Set(R.F.cnt.get(e.k)));
  let miss = 0; for (const [, ids] of want) for (const id of ids) if (!R.held.has(id)) miss++;
  add('same', miss === 0 && R.dup === 0 && D.exp.length >= 3, 'Ⓐ ★5 다 받은 건물 = 통째 소켓의 그 청크 건물(빠짐 0) · 같은 id 두 번 0', `빠짐 ${miss} · 겹침 ${R.dup} · 목적지 건물 ${[...want.values()].reduce((s, x) => s + x.size, 0)}`);
  return { J2, D, nearM, farM };
}

// ── Ⓑ 판 — 깨어날 자리 미리 보냄 ────────────────────────────────────────────────────────
async function runWake(O) {   // O: { sock 이 쓸 서버 환경은 호출 쪽이 이미 띄움 }
  const R = { why: null };
  const O3 = sock(`observer=1&vx=${SQ.x}&vy=${SQ.y}`); await O3.ready; await sleep(3000);   // 광장 마을(깨어날 자리)을 켜 둔다
  const F3 = sock('name=t1582f3&t1453full=1'); await F3.ready; await sleep(500);
  R.F = { cnt: byChunk(F3.wel.buildings || []) }; F3.close();
  let B = sock('name=t1582b'); await B.ready; await sleep(800);
  R.token = B.token; if (!R.token || !WILD) { R.why = !WILD ? '야생 자리 없음' : '토큰 없음'; return R; }
  R.tpOk = await tp(B, WILD.x, WILD.y); await sleep(600);
  B.send({ type: '__e2e_body', hunger: 100, thirst: 100, quiet: true }); await sleep(900);   // 픽스처가 `savePlayer` 를 불러 이 자리를 적는다(재접속이 여기서 이어진다)
  B.close(); await sleep(2500);
  B = sock(`guest_token=${encodeURIComponent(R.token)}`); await B.ready; await sleep(2500);
  R.resumeAt = B.pos; R.resumeOk = !!(B.pos && Math.hypot(B.pos[0] - WILD.x, B.pos[1] - WILD.y) < 600);
  R.welIn = (B.wel.buildings || []).length;
  B.send({ type: '__e2e_body', hunger: 0, thirst: 0, hp: 3, quiet: true });
  let down = false; for (let k = 0; k < 800 && !down; k++) { await sleep(100); down = B.log.some((m) => m.type === 'player_down_state' && m.dpid === B.pid && m.isDown); }
  R.down = down; if (!down) { R.why = '안 쓰러짐'; B.close(); O3.close(); return R; }
  const mark = B.log.length, dupPre = B.dup; B.send({ type: 'respawn_choice' });
  let wake = null; for (let k = 0; k < 100 && !wake; k++) { await sleep(100); wake = B.log.slice(mark).find((m) => m.type === 'down_wake') || null; }
  R.wake = wake; if (!wake) { R.why = 'down_wake 없음'; B.close(); O3.close(); return R; }
  let resp = null; for (let k = 0; k < 250 && !resp; k++) { await sleep(100); resp = B.log.slice(mark).find((m) => m.type === 'player_respawn' && m.rpid === B.pid) || null; }
  R.resp = resp; await sleep(1000);
  R.msgs = B.log.slice(); R.mark = mark; R.dup = B.dup - dupPre; B.close(); O3.close();
  return R;
}
function judgeB(R) {
  const J2 = []; const add = (id, c, m, d) => J2.push({ id, c: !!c, m, d });
  if (R.why || !R.wake || !R.resp) { add('pre', false, '[전제] 몸이 먼 야생에서 이어 붙고 · 쓰러지고 · 포기해 `down_wake` 를 받고 · 깨어났다', R.why || `이어붙음 ${R.resumeOk} · 쓰러짐 ${R.down} · down_wake ${!!R.wake} · 깨어남 ${!!R.resp}`); return { J2 }; }
  const wx = R.wake.x, wy = R.wake.y, M = R.msgs, respI = R.resp.i;
  const N = [...R.F.cnt.keys()].map((k) => dist(wx, wy, k)).filter((e) => e.ch <= NEAR).sort(cmp);   // 깨어날 자리 그리기 상자 안 건물 있는 청크(통째 소켓 기준)
  const KB = new Set(); for (const ids of R.F.cnt.values()) for (const id of ids) KB.add(id);   // ★[T2318] 통째 소켓(F3)이 아는 건물 — 새로 난 밭 통은 안 셈(Ⓐ · Ⓓ 와 같은 까닭)
  const known = (m) => m.type === 'buildings_spawn' && (m.ids || []).some((id) => KB.has(id));
  const at = (k) => M.findIndex((m) => known(m) && m.cks.has(k));
  const got = N.map((e) => ({ e, at: at(e.k) })), got1 = got.filter((x) => x.at >= 0);
  const wakeI = M.findIndex((m) => m.type === 'down_wake' && m.i >= R.mark);
  const preAfterWake = got1.filter((x) => x.at > wakeI && x.at < respI), afterResp = got1.filter((x) => x.at > respI);
  const lastPre = preAfterWake.length ? Math.max(...preAfterWake.map((x) => M[x.at].t)) : 0, lead = lastPre ? (R.resp.t - lastPre) / 1000 : 0;
  add('pre', R.resumeOk && R.wake.wakeInMs > 3000 && N.length >= 3 && R.welIn >= 0, '[전제] 몸이 먼 야생에서 이어 붙었고 · 깨어날 자리 상자 안 lack 청크 ≥ 3 · 깨어남까지 3초 넘게', `깨어날 (${Math.round(wx)},${Math.round(wy)}) · lack 청크 ${N.length} · 기다림 ${R.wake.wakeInMs}ms · 이어붙은 자리 ${R.resumeAt && R.resumeAt.map(Math.round)}`);
  add('all', N.length >= 3 && got1.length === N.length, 'Ⓑ ★깨어날 자리 상자 안 lack 청크가 전부 왔다', `${got1.length}/${N.length}`);
  add('lead', N.length >= 3 && preAfterWake.length === N.length && lead >= 1, 'Ⓑ ★그 청크가 전부 `down_wake` 뒤 · `player_respawn` 보다 1초 넘게 앞서(미리 보냄)', `미리 ${preAfterWake.length}/${N.length} · 마지막이 깨어남보다 ${lead.toFixed(1)}초 앞`);
  add('none', afterResp.length === 0 && N.length >= 3, 'Ⓑ ★`player_respawn` 뒤에 그 청크 0(깨어나며 보낼 건물이 없다)', `뒤 ${afterResp.length}`);
  const seenB = new Map(); for (const m of M) if (known(m)) for (const k of m.cks) seenB.set(k, (seenB.get(k) || 0) + 1);
  const splitB = [...seenB.values()].filter((n) => n > 1).length, preMsgs = new Set(preAfterWake.map((x) => x.at));
  add('one', splitB === 0 && R.dup === 0 && preMsgs.size >= 1, 'Ⓑ 받은 `buildings_spawn` 에서 청크가 두 통에 안 갈라진다 · 같은 id 두 번 0', `갈라진 ${splitB} · 겹침 ${R.dup} · 미리 보낸 통 ${preMsgs.size} (글자 ${[...preMsgs].map((i) => M[i].len).join('/')})`);
  return { J2, N, lead, nMsgs: preMsgs.size };
}

// ── Ⓒ · Ⓓ 풀이 ──────────────────────────────────────────────────────────────────────
function judgeC(R) {
  const J2 = []; const add = (id, c, m, d) => J2.push({ id, c: !!c, m, d });
  //   ★[T2318 · 하네스만 · 단언 무변] 상자 통은 **lack 건물(통째 소켓이 본 목적지 상자 건물)을 실은 통**만 센다 — 쪽지 뒤 4.5초 사이 마을 사람이 상자 안에 새로 세운 것의
  //     켜짐 방송(통째 소켓에 없던 id 만 실은 한 통)이 "뒤 2통"으로 섞여 CI 에서 한 번 빨갰다(12-20 · 뒤 2통 5청크 · 첫 통이 청크 전부). 섞인 통은 \`new\` 로 적는다(읽기만).
  const D = digest(R), nI = D.nIdx;
  const LK = new Set(); for (const e of D.exp) for (const id of (R.F.cnt.get(e.k) || [])) LK.add(id);
  const lackBs = D.boxBs.filter((m) => (m.ids || []).some((id) => LK.has(id))), newBs = D.boxBs.filter((m) => !lackBs.includes(m));
  const boxBs = lackBs, before = boxBs.filter((m) => m.i < (D.M[nI] || { i: 1e9 }).i), after = boxBs.filter((m) => m.i > (D.M[nI] || { i: -1 }).i);
  add('pre', !R.why && R.arrived && nI >= 0 && D.exp.length >= 3 && D.roadBefore + D.roadAfter > 0, '[전제] 순간 이동이 됐고 · lack 청크 ≥ 3 · 심은 길이 왔다', R.why || `lack 청크 ${D.exp.length} · 길 ${D.roadBefore + D.roadAfter}`);
  add('single', before.length === 0 && after.length === 1 && after[0].cks.size === D.exp.length, 'Ⓒ ★되돌림 — 목적지 상자 건물은 쪽지 앞 0 · 쪽지 뒤 한 통에 청크 전부', `앞 ${before.length} · 뒤 ${after.length}통 ${after[0] ? after[0].cks.size + '청크' : ''} (lack ${D.exp.length}) · 새로 세운 것만 실은 통 ${newBs.length}${newBs.length ? ' (id ' + newBs.slice(0, 3).map((m) => (m.ids || []).slice(0, 3).join(',')).join(' / ') + ')' : ''}`);
  add('roadAfter', D.roadBefore === 0 && D.roadAfter > 0, 'Ⓒ 길도 쪽지 뒤(`_t1582Jump` 무동작 — T1553 그대로)', `앞 ${D.roadBefore} · 뒤 ${D.roadAfter}`);
  return { J2, D };
}
function judgeD(R) {
  const J2 = []; const add = (id, c, m, d) => J2.push({ id, c: !!c, m, d });
  const D = digest(R), nI = D.nIdx, M = D.M;
  const between = M.slice(0, nI < 0 ? 0 : nI).filter((m) => D.bs.includes(m)).length;
  add('pre', !R.why && R.arrived && nI >= 0 && D.roadAfter + D.roadBefore > 0, '[전제] 순간 이동이 됐고 · 심은 길이 왔다(길이 없으면 아래가 자명 통과다)', R.why || `길 뒤 ${D.roadAfter} · 앞 ${D.roadBefore}`);
  add('roads', D.roadBefore === 0 && D.roadAfter > 0, 'Ⓓ ★끔 — 새 둘레 길은 "텔레포트" 쪽지 뒤(옛 차례 · `_t1582Jump` 무동작)', `앞 ${D.roadBefore} · 뒤 ${D.roadAfter}`);
  add('noBs', between === 0 && D.bs.length === 0, 'Ⓓ 끔 — 순간 이동 뒤 `buildings_spawn` 0(통째로 이미 받음 · 청크 쪼갬 없음)', `통 ${D.bs.length} · 쪽지 앞 ${between} · 새로 세운 것만 실은 통(안 셈) ${D.newBs}`);
  return { J2, D };
}
const report = (arm, J2) => { for (const x of J2) if (x.id !== 'x') ok(x.c, x.m, x.d); };

(async () => {
  say('\n=== T1582 — 켬 `lack` 차례 · 이어 붙인 통 · 쪽지 앞 · 깨어날 자리 미리 보냄 · 되돌림 · 끔 ===');
  const nearN = NEAR; say(`  자: 청크 ${CS} px · 상자 반 폭 ${nearN} px · 먼 마을 ${FARV && FARV.v.name} (청크 ${FARV && FARV.c}) · 야생 자리 ${WILD && [WILD.x, WILD.y]} · 심을 길 ${SEEDROWS.length}칸`);
  ok(CS === 1024 && NEAR === 1900 && FARV && WILD && SEEDROWS.length > 1000, '[전제] 자의 수는 정본 글자에서 · 먼 마을 · 야생 자리 · 심을 길을 골랐다', `${CS} · ${NEAR} · ${!!FARV} · ${!!WILD} · ${SEEDROWS.length}`);
  // Ⓔ 글자 약속
  ok(/const T1582_NEAR = 1500 \+ 400;/.test(ZSRC) && /const TILE_RENDER_RADIUS = 1500;/.test(RSRC) && /const T1446_BPAD = 400;/.test(CSRC),
    'Ⓔ 글자 약속 — 서버 `T1582_NEAR = 1500 + 400` = 클라 `TILE_RENDER_RADIUS = 1500`(34-m-renderloop) + `T1446_BPAD = 400`(00-const) (한쪽만 바뀌면 빨강)');
  ok(/const T1582_LACK_ORDER = T1529_WELCOME_BOX && process\.env\.T1582_LACK_ORDER !== '0';/.test(ZSRC) && /_t1582Jump\(player\);/.test(ZSRC) && /_t1582Jump\(p\);/.test(ZSRC) && /_t1582Pre\(p\.ws, p\.ws\._t1453, p\._wakeSpot\.x, p\._wakeSpot\.y\);/.test(ZSRC),
    'ⓢ 손잡이 — 켬 안에서만(`T1529_WELCOME_BOX` 위 · `T1582_LACK_ORDER=0` 되돌림) · 옮김(teleport · `_wakeUp`) · 미리 보냄(`_t1453ViewTick`) 접점이 있다');
  try {
    // Ⓐ + Ⓑ — 같은 서버
    say('\nⒶ 켬 순간 이동 · Ⓑ 깨어날 자리 미리 보냄 — 기본(env 없음 = 켬 · T1609 · 같은 서버 · 쓰러짐 픽스처 켬)');
    const envAB = { E2E_GIVE: '1', DOWN_WAKE_GAMEMIN: '8', T88_WAKE_DIST: '0', T1125_BIG: String(BIG), BODY_EXTREME_HP_HUNGER: '600', BODY_EXTREME_HP_THIRST: '600', DOWN_RESCUE_WINDOW_MS: '60000' };
    const t0 = Date.now();
    const A = await runTele(envAB, null, {});
    const JA = judgeA(A); report('A', JA.J2);
    say(`  · [Ⓐ 수치] lack 청크 ${JA.D.exp.length} = 안 ${JA.D.near.length} + 밖 ${JA.D.far.length} · 통 안 ${JA.nearM.length} (글자 ${JA.nearM.map((m) => m.len).join('/')}) · 밖 ${JA.farM.length} (글자 ${JA.farM.map((m) => m.len).join('/')})`);
    const Bq = await runWake(null); const JB = judgeB(Bq); report('B', JB.J2);
    say(`  · [Ⓑ 수치] 미리 보낸 청크 ${JB.N ? JB.N.length : 0} · 통 ${JB.nMsgs} · 마지막이 깨어남보다 ${JB.lead !== undefined ? JB.lead.toFixed(1) : '-'}초 앞  (${((Date.now() - t0) / 1000).toFixed(0)}초)`);
    // Ⓒ 되돌림
    say('\nⒸ 되돌림 — 기본(켬) + `T1582_LACK_ORDER=0`');
    const C = await runTele({ T1582_LACK_ORDER: '0' }, null, {}); report('C', judgeC(C).J2);
    //   ★[T2318] 하네스 스스로 시험(존 기동 0) — Ⓒ 판 쪽지 뒤에 ㉠ 상자 안 새 밭 id 만 실은 한 통(마을 사람이 낸 밭 흉내)을 끼워도 "한 통" 초록 · ㉡ lack 건물 id 를 실은 통을 끼우면 빨강
    if (!C.why && C.msgs && C.dest) { const D0 = digest(C), k0 = D0.exp[0] && D0.exp[0].k, lid = k0 && C.F.cnt.get(k0)[0], last = C.msgs[C.msgs.length - 1];
      const mk = (id) => Object.assign({}, C, { msgs: C.msgs.concat([{ i: last.i + 1, t: last.t, type: 'buildings_spawn', len: 120, cks: new Set([k0]), ids: [id] }]) });
      const a = judgeC(mk('vb_t2318_noise')).J2.find((x) => x.id === 'single'), b = judgeC(mk(lid)).J2.find((x) => x.id === 'single');
      ok(!!k0 && a.c && !b.c, '[T2318] 스스로 시험 — 쪽지 뒤 새 밭 id 만 실은 통은 안 세고 · lack 건물 통을 하나 더 끼우면 갈린다', `㉠ ${a.c} · ㉡ ${b.c}`); }
    // Ⓓ 끔
    say('\nⒹ 끔 — `T1529_WELCOME_BOX=0`(★[T1609] 켬 기본 — 끔은 명시)');
    const Dd = await runTele({ T1529_WELCOME_BOX: '0' }, null, {}); report('D', judgeD(Dd).J2);

    // 미끼
    say('\n미끼 둘(파일 무변 · 바꾼 자리 1 · 어느 단언이 빨강인지)');
    { const from = 'const T1582_LACK_ORDER = T1529_WELCOME_BOX && ', to = 'const T1582_LACK_ORDER = T1493_ROAD_BOX && ';
      const n = LB.count(ZSRC, from), r = await runTele({ T1529_WELCOME_BOX: '0' }, { file: 'zone.js', from, to }, {}), j = judgeD(r).J2, red = j.filter((x) => !x.c).map((x) => x.id);
      ok(n === 1 && !r.why && j.find((x) => x.id === 'pre').c && red.includes('roads') && red.every((x) => x === 'roads' || x === 'noBs'),
        '미끼 ① 끔에서 다른 사본(`T1582_LACK_ORDER` 가 길 둘레 켬을 봐 끔에서도 켜짐) → Ⓓ "길은 쪽지 뒤" 빨강(전제는 초록)', `바꾼 자리 ${n} · 빨강 ${red.join(',') || '없음'}${r.why ? ' · ' + r.why : ''}`); }
    { const from = '_t1582Pre(p.ws, p.ws._t1453, p._wakeSpot.x, p._wakeSpot.y);', to = ';';
      const n = LB.count(ZSRC, from), bt = await boot(envAB, { file: 'zone.js', from, to });
      let r = { why: bt.why || null }; if (bt.ok) { await seedWait(bt); r = await runWake(null); }
      const j = judgeB(r).J2, red = j.filter((x) => !x.c).map((x) => x.id);
      ok(n === 1 && !r.why && j.find((x) => x.id === 'pre').c && red.includes('lead') && !red.includes('all'),
        '미끼 ② 미리 보냄을 안 부르는 사본(`_t1453ViewTick` 의 `_t1582Pre` 줄 뺌) → Ⓑ "깨어남보다 1초 앞" 빨강(전제 · 다 왔다는 초록 — 깨어나며 한꺼번에 간다)', `바꾼 자리 ${n} · 빨강 ${red.join(',') || '없음'}${r.why ? ' · ' + r.why : ''}`); }
  } finally { await stopAll(); try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {} }
  say(`\n=== T1582: ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await stopAll(); process.exit(1); });
