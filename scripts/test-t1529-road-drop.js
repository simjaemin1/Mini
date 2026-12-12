#!/usr/bin/env node
// @regress
// @bait 4
// === scripts/test-t1529-road-drop.js — 길 둘레 켬 기본(T1448 · T1493) · 버림 · 닳아 내린 길 · 접속 첫 묶음(T1529_WELCOME_BOX) · 끔 = 종전 바이트 [T1529 · S2] ==========
//
// ★무엇을 재나 — 지시 T1529 할 일 1 · 2 · 3 · 5(정해진 것 1 ~ 4 · 코너 케이스):
//   ⓤ 길 모듈 하나(아이 프로세스 · 임시 DB · 정본 함수 — 존 없이 · 날은 econ 날 함수로 손에 쥔다):
//      켬(deps `boxCast`) — 하루 경계 번호(`seq`)가 그날 끝 방송에 실린다 · 아무도 안 밟아 닳아 내린 칸(등급 1 → 0 · 2 → 1)이 그날 바뀐 칸 **뒤에** 붙는다
//      (같은 칸이 둘 다면 뒤 = 오늘 값이 이긴다 · `S.sent` 도 그 차례로) · 그날 바뀐 칸이 없어 묶음이 안 선 날은 경계에서 바로 · 끔(deps 없음) = 종전 방송 글자 그대로(닳음 0 · `seq` 0)
//   Ⓐ 끔(`T1448_ROAD_GRID=0` · `T1493_ROAD_BOX=0`) = 종전 바이트 — welcome 길 = DB 칸 행(제품 읽기 글자 · 그 차례)의 등급 칸 글자 그대로 ·
//      걸어도 `road_drop` · 청크 몫 0 · 그날 끝 방송 = 모두에게 같은 글자(`seq` 없음) · DB = 칸 행(구역 행 0)
//   Ⓑ 켬 기본(두 손잡이 env 없음 — 빈 값 = 켬): 버림 — 둘레(5 × 5 청크 = 접속 때 싣는 그 둘레) 밖으로 나간 청크마다 `road_drop` → 클라 장부(받은 쪽지를 클라처럼 적용)가
//      틱마다 지금 둘레 안 청크만 쥔다(남은 청크 0) · 버린 청크로 돌아오면 그때 값으로 다시 온다(빈 틈 0) · 청크 경계 왔다 갔다(여섯 번 — 버림 · 다시 받음 바이트 · 빈 틈)
//   Ⓒ 빈 틈 0 — 틱마다 화면 창(±1,540 px) · 둘레 5 × 5 가 다 들었다: 걷기 · 돌아오기 · 먼 순간 이동 · 청크 넷 모서리 · 다시 접속 · 관측 걷기 · 존 넘어옴(관측 소켓 승격)
//   Ⓓ 닳아 내린 길 — 아무도 안 밟은 칸(사흘째 문턱 밑 · 1 → 0 · 2 → 1)이 그날 끝에 **그 청크를 지금 받는 소켓에만**(같은 청크를 받는 둘 다) · 안 받는 소켓 0(온 존 방송 0) ·
//      통째 소켓(`t1453full=1`)은 다 · 날 경계 → 받기 초(사라짐 초)
//   Ⓔ 값 같음 — 끝에 둘레 소켓이 든 청크마다 칸 · 등급 = 통째 소켓(F — 통째 welcome + 방송 다)
//   Ⓖ `T1529_WELCOME_BOX=1`(★[T1609] 이제 켬 기본 — 이 판은 명시 `'1'` 로 띄운다 · 기본 · `'0'` 은 test-t1553-welcome-box) — welcome 건물 = 둘레 청크 건물만(통째 소켓의 그 청크 건물과 같은 id) · 짐승 = 첫 틱 원(AOI) 안만 ·
//      지형 = 서명(`hf`)이 이 존 파일 절과 같으면 빼고 `hfHit` · 없거나 다르면 통째(통째 소켓과 글자 같음 — 큰 지도 · 미니맵이 존 지형을 통째로 쓴다)
//   미끼 넷(이 파일 안 — 존 아이 프리로드가 컴파일 직전 글자를 바꾼다 · 파일 무변 · 바꾼 자리 정확히 1):
//      ① 버린 청크를 적바림에서 안 빼는 사본(클라는 버렸는데 돌아와도 길이 안 온다) → Ⓑ "돌아오면 다시" 빨강
//      ② 닳은 길을 온 존에 방송하는 사본(존 방송 갈래를 모두에게로) → Ⓓ "안 받는 소켓 0" 빨강
//      ③ 지형을 줄였더니 큰 지도가 비는 사본(서명 없는 클라에게도 지형을 뺀다) → Ⓖ "없으면 통째" 빨강
//      ④ `'0'` 에서 옛 바이트와 다른 사본(`'0'` 이 칸 배열을 안 끈다) → Ⓐ "DB = 칸 행 · welcome 글자" 빨강
// ★자명 통과 금지 — 견준 칸 > 0 · 넘은 청크 > 0 · 버림 쪽지 > 0 · 닳은 칸이 실제로 왔다 · 미끼마다 빨강.
// 실행: node scripts/test-t1529-road-drop.js   (존 기동 일곱 · 약 6분)
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(central · hanbando)
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const J = JSON.stringify;
const DK = 0.995, T1 = 8, T2 = 28;   // 길 문턱 · 하루 감쇠(아래 ⓢ 가 `server/roads.js` 정본 글자와 맞댄다)

// ══ ⓤ 아이 — 길 모듈 하나(존 없이) ══════════════════════════════════════════════════════════════════════════════
if (process.env.T1529U) {
  const out = { box: process.env.T1529U === 'box', casts: [], err: null };
  try {
    const vp = require.resolve(path.join(ROOT, 'server/villages.js'));   // 마을 문 대역 — 조각 예산 1 ms · 하루 마감 쉼 없음(길 모듈은 캐시 칸만 본다)
    require.cache[vp] = { id: vp, filename: vp, loaded: true, exports: { tickSliceMs: () => 1, villagesBusy: () => false }, children: [], paths: [] };
    const l0 = console.log; console.log = () => {};
    const DB = require(path.join(ROOT, 'server/zone-local-db.js'));
    const R = require(path.join(ROOT, 'server/roads.js'));
    const W = 400, H = 400, k = (cx, cy) => cy * W + cx;
    //   칸: a = 사흘 뒤(날 104) 1 → 0 · b = 2 → 1 · e = 날 103 에 밟혀 2 가 되고(그날 바뀐 칸) 날 104 에 1 로 닳는다(둘 다 — 뒤가 이긴다) · f = 날 103 에 밟혀 그대로 1(그날 바뀐 칸만) · g = 날 106 에 1 → 0(그날 바뀐 칸 0 — 바로)
    const rows = [[k(10, 10), 8 / Math.pow(DK, 3.5), 100], [k(11, 10), 28 / Math.pow(DK, 3.5), 100], [k(12, 10), 27.1 / Math.pow(DK, 3), 100], [k(13, 10), 8.5, 100], [k(14, 10), 8 / Math.pow(DK, 5.5), 100]];
    DB.db.exec('BEGIN'); for (const [kk, v, d] of rows) DB.upsertRoadCell('uz', kk, v, d); DB.db.exec('COMMIT');
    let DAY = 100; R.setEconDay(() => DAY);
    const BC = [];
    R.init(Object.assign({ zoneId: 'uz', cellsW: W, cellsH: H, epoch: 0, dayMs: 600000, broadcast: (m) => BC.push(J(m)) }, out.box ? { boxCast: true } : {}));
    const S = R._S; out.ready = S.ready; out.t1448 = R.T1448;
    const roll = (d) => { DAY = d; R.dayTick(); for (let i = 0; i < 400; i++) R.onGameTick(Date.now()); };
    roll(101); roll(102); roll(103);
    R.stampCell(12, 10); R.stampCell(13, 10);
    const n0 = BC.length; roll(104); out.d104 = BC.slice(n0); out.sentE = S.sent.get(k(12, 10)) || 0; out.sentA = S.sent.get(k(10, 10)) || 0; out.sentB = S.sent.get(k(11, 10)) || 0;
    const n1 = BC.length; roll(105); out.d105 = BC.slice(n1);
    const n2 = BC.length; DAY = 106; R.dayTick(); out.d106sync = BC.slice(n2); for (let i = 0; i < 400; i++) R.onGameTick(Date.now()); out.d106 = BC.slice(n2);
    out.rollSeq = R.rollSeq ? R.rollSeq() : null;
    console.log = l0;
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 800); }
  process.stdout.write('@@U ' + J(out) + '\n');
  process.exit(0);
}

// ══ 어미 ══════════════════════════════════════════════════════════════════════════════════════════════════════
const WebSocket = require('ws');
const FB = require('./fixture-boot');
const { ZONES, WORLD } = require(path.join(ROOT, 'server', 'zone-config'));
const Z = ZONES.hanbando, ZID = 'hanbando', CPORT = 3010, ZPORT = Z.port;
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), RSRC = fs.readFileSync(path.join(ROOT, 'server', 'roads.js'), 'utf8');
const NSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '30-n-net.js'), 'utf8'), KSRC = fs.readFileSync(path.join(ROOT, 'public', 'client', '00-const.js'), 'utf8');
const DSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone-local-db.js'), 'utf8');
const CS = +((fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8').match(/const CHUNK_SIZE = (\d+);/) || [])[1] || 0);   // 청크 px(정본 글자)
const CAR = +((ZSRC.match(/const CHUNK_ACTIVE_RADIUS = (\d+);/) || [])[1] || 0);   // 청크 구독 반지름 px(정본 글자)
const AOI = +((ZSRC.match(/const AOI_RADIUS = (\d+);/) || [])[1] || 0);   // 틱 짐승 원(정본 글자)
const VR = +((fs.readFileSync(path.join(ROOT, 'public', 'client', '34-m-renderloop.js'), 'utf8').match(/const TILE_RENDER_RADIUS = (\d+);/) || [])[1] || 0) + 40;   // 화면 길 창
const GETSQL = (DSRC.match(/const stmtGetRoadCells = db\.prepare\('([^']+)'\);/) || [])[1] || '';   // 끔 부팅이 칸 행을 읽는 글자(차례의 정본)
const NC = CS / 32, RR = Math.ceil(CAR / CS);
const W = Math.ceil(Z.zoneWidth / 32), H = Math.ceil(Z.zoneHeight / 32);
const DAY_MS = 15000;   // 길의 하루(시험) — 사흘째 닳는 칸을 45 ~ 60초 안에 본다
const WD = fs.mkdtempSync(path.join(os.tmpdir(), 't1529-'));

let pass = 0, fail = 0;
const say = (s) => console.log(s);
const ok = (c, m, d) => { if (c) pass++; else fail++; say(`  ${c ? '✓' : '✗'} ${m}${d !== undefined && d !== '' ? '  ' + d : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 심을 길 ─────────────────────────────────────────────────────────────────────────────────────
const SQ = Z.mainSquare;
const ckOf = (px, py) => [Math.floor(px / CS), Math.floor(py / CS)];
const [C0x, C0y] = ckOf(SQ.x, SQ.y);
const VB = (() => { const l = console.log; console.log = () => {}; try { return require('./t1446-synth').villageCenters(); } finally { console.log = l; } })();
const free = (x, y) => !VB.blocked(x, y);
const lineFree = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8); for (let i = 0; i <= n; i++) if (!free(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
function nearFree(gx, gy, pred) { for (let r = 0; r < 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (pred(gx + dx, gy + dy)) return [gx + dx, gy + dy]; } return null; }
const cfree = (gx, gy) => free(gx * CS + CS / 2, gy * CS + CS / 2);
//   걷기 — 광장에서 청크 셋 반 곧은 길(동 · 서 · 남 · 북 중 다 설 수 있는 첫 줄) · 돌아오기는 같은 줄 거꾸로
const WALK = (() => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let o = 0; o <= 8 * 32; o += 32) for (const sg of [1, -1]) {
  const x0 = SQ.x + (dy ? sg * o : 0), y0 = SQ.y + (dx ? sg * o : 0), x1 = x0 + dx * 3.5 * CS, y1 = y0 + dy * 3.5 * CS;
  if (lineFree(x0, y0, x1, y1)) return { x0, y0, x1, y1, dx, dy }; } return null; })();
const SPOT = {
  far1: nearFree(C0x + 12, C0y + 6, cfree), far2: nearFree(C0x - 9, C0y + 14, cfree),
  corner: nearFree(C0x + 12, C0y - 8, (gx, gy) => lineFree(gx * CS - 48, gy * CS - 48, gx * CS + 48, gy * CS + 48)),
  obs: nearFree(C0x + 4, C0y + 22, (gx, gy) => lineFree(gx * CS + CS / 2, gy * CS + CS / 2, gx * CS + CS / 2 + 4 * CS, gy * CS + CS / 2)),
  ycell: nearFree(C0x + 8, C0y, cfree),   // 닳는 칸 Y 청크(광장 둘레 밖 — C 소켓이 선다)
};
//   왔다 갔다 — 걷기 줄 위 첫 청크 경계(설 수 있는 ±48 px)
const PING = WALK ? (() => { const bx = WALK.dx ? (Math.floor(WALK.x0 / CS) + (WALK.dx > 0 ? 1 : 0)) * CS : WALK.x0, by = WALK.dy ? (Math.floor(WALK.y0 / CS) + (WALK.dy > 0 ? 1 : 0)) * CS : WALK.y0;
  return lineFree(bx - 48 * Math.abs(WALK.dx), by - 48 * Math.abs(WALK.dy), bx + 48 * Math.abs(WALK.dx), by + 48 * Math.abs(WALK.dy)) ? { bx, by } : null; })() : null;
const XCK = [C0x + 1, C0y];   // 닳는 칸 X 청크(광장 둘레 안 — D · E 소켓이 선다)
//   문턱 밑 줄(v 7.95 · 등급 0) — 끔 판에서 몸이 걸어 밟으면 등급 1 이 되어 그날 끝 방송에 든다(방송 글자 맞대기 — T1493 꼴)
const STRIP = (() => { for (let r = 0; r <= 3; r++) for (let ly = 0; ly < NC; ly++) for (const sx of [0, -1, 1, -2, 2]) {
  const cy = (C0y + (r % 2 ? -1 : 1) * Math.ceil(r / 2)) * NC + ly, cx0 = (C0x + sx) * NC - 4, cx1 = cx0 + 20;
  if (Math.floor(cy / NC) === XCK[1] && (Math.floor(cx0 / NC) === XCK[0] || Math.floor(cx1 / NC) === XCK[0])) continue;
  let okR = true; for (let cx = cx0; cx <= cx1 && okR; cx++) okR = free(cx * 32 + 16, cy * 32 + 16);
  if (okR) return { cy, cx0, cx1 };
} return null; })();
const onStrip = (cx, cy) => !!STRIP && cy === STRIP.cy && cx >= STRIP.cx0 && cx <= STRIP.cx1;
const SPOTS_OK = !!(WALK && PING && STRIP && Object.values(SPOT).every(Boolean) && SPOT.ycell[0] - C0x > 2 * RR + 1);
function seedChunks() {
  const S = new Set(), add = (cx, cy, r) => { for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) S.add(`${cx + dx}_${cy + dy}`); };
  if (!SPOTS_OK) return S;
  add(C0x, C0y, 6); add(...ckOf(WALK.x1, WALK.y1), RR + 1);
  for (const k of ['far1', 'far2', 'corner']) add(SPOT[k][0], SPOT[k][1], RR + 1);
  for (let i = 0; i <= 4; i++) add(SPOT.obs[0] + i, SPOT.obs[1], RR + 1);
  return S;
}
const TRUTH = new Map(), SEEDROWS = [];
const DECAY = new Map();   // 칸 키 → { ck: 'X'|'Y', lv0, lv1 } — 사흘째(부팅 날 + 3)에 문턱 밑(1 → 0 · 2 → 1)
const ROWS_DECAY = [];
{
  for (const key of seedChunks()) {
    const [gx, gy] = key.split('_').map(Number);
    for (let ly = 0; ly < NC; ly++) for (let lx = 0; lx < NC; lx++) {
      const cx = gx * NC + lx, cy = gy * NC + ly;
      if (cx < 0 || cy < 0 || cx >= W || cy >= H || onStrip(cx, cy)) continue;
      if ((cx * 7 + cy * 13) % 11 !== 0) continue;
      const lv = (cx + cy) % 3 === 0 ? 2 : 1;
      TRUTH.set(cx + ',' + cy, lv); SEEDROWS.push([cy * W + cx, lv === 2 ? 60 : 15, 2147483647]);   // 날 = 부팅이 오늘로 죈다(t1453-seed 와 같은 꼴)
    }
  }
  if (SPOTS_OK) for (const [tag, [gx, gy]] of [['X', XCK], ['Y', SPOT.ycell]]) {
    let n = 0;
    for (let ly = 0; ly < NC && n < 40; ly++) for (let lx = 0; lx < NC && n < 40; lx++) {
      const cx = gx * NC + lx, cy = gy * NC + ly;
      if ((cx * 7 + cy * 13) % 11 !== 5 || onStrip(cx, cy)) continue;
      const two = n % 2 === 1; n++;
      DECAY.set(cx + ',' + cy, { ck: tag, lv0: two ? 2 : 1, lv1: two ? 1 : 0 });
      ROWS_DECAY.push([cy * W + cx, (two ? T2 : T1) / Math.pow(DK, 2.5), 2147483647]);   // 부팅 날 b → b + 3 에 처음 문턱 밑
    }
  }
  if (STRIP) for (let cx = STRIP.cx0; cx <= STRIP.cx1; cx++) SEEDROWS.push([STRIP.cy * W + cx, 7.95, 2147483647]);
}
function seedDb(db, withDecay) {
  const rows = withDecay ? SEEDROWS.concat(ROWS_DECAY) : SEEDROWS, tmp = path.join(WD, 'seed.json'); fs.writeFileSync(tmp, J(rows));
  const code = `const D = require(${J(path.join(ROOT, 'server', 'zone-local-db.js'))}); const R = JSON.parse(require('fs').readFileSync(${J(tmp)}, 'utf8'));
    D.db.exec('BEGIN'); for (const [k, v, d] of R) D.upsertRoadCell(${J(ZID)}, k, v, d); D.db.exec('COMMIT'); console.log(R.length);`;
  const r = spawnSync(process.execPath, ['-e', code], { env: { ...process.env, DB_PATH: db, ZONE_ID: ZID }, encoding: 'utf8' });
  return +String(r.stdout || '').trim().split('\n').pop() || 0;
}

// ── 띄우기 ──────────────────────────────────────────────────────────────────────────────────────
const procs = [];
function sp(file, env) { const p = spawn(process.execPath, (env._pre ? ['-r', env._pre] : []).concat([path.join(ROOT, 'server', file)]), { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._o = ''; p.stdout.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); p.stderr.on('data', (b) => { if (p._o.length < 4e6) p._o += b; }); procs.push(p); return p; }
async function stopAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; await sleep(800); }
function baitPre(b) {
  const f = path.join(WD, `bait-${Math.random().toString(36).slice(2, 7)}.cjs`);
  fs.writeFileSync(f, `'use strict';const M=require('module'),_c=M.prototype._compile,F=${J(b.from)},T=${J(b.to)},S=${J(path.join(ROOT, 'server', b.file))};
M.prototype._compile=function(c,fn){if(fn===S)c=c.replace(F,T);return _c.call(this,c,fn);};`);
  return f;
}
//   손잡이 env 는 판이 준 것만 — 어미 env 의 손잡이(야간 · 사람)를 지우고 시작한다(켬 기본 판은 env 없음 = 제품 기본)
const KNOBS = ['T1448_ROAD_GRID', 'T1493_ROAD_BOX', 'T1529_WELCOME_BOX', 'T1453_VIEW_SEND', 'T1163_WELCOME_SIG', 'T688_ROAD_DAY'];
let SEEDED = 0, DBP = null;
async function boot(env, bait, o) {
  await stopAll();
  const D = path.join(WD, 'run-' + Math.random().toString(36).slice(2, 7)); fs.mkdirSync(D);
  DBP = path.join(D, 'w.db'); SEEDED = seedDb(DBP, !!(o && o.decay));
  const c = sp('central.js', { PORT: String(CPORT), DB_PATH: path.join(D, 'central.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: ZID });
  const cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) return { ok: false, why: 'central ' + cu.why };
  const zenv = Object.assign({ PORT: String(ZPORT), ZONE_ID: ZID, DB_PATH: DBP, CENTRAL_URL: `http://localhost:${CPORT}`, PUBLIC_HOST: 'localhost',
    ENABLE_VILLAGES: (o && o.villages) ? '1' : '0', ENABLE_WILDLIFE: (o && o.villages) ? '1' : '0', ENABLE_BANDITS: '0', VILLAGE_DAY_MS: String(DAY_MS),
    T990_ECON_DAY: '0',   // econ 날 대신 벽시계(15초) — 길의 하루 경계를 시험 안에 본다(T1001 되돌림 꼴)
    _pre: bait ? baitPre(bait) : '' }, env);
  const z = spawn(process.execPath, (zenv._pre ? ['-r', zenv._pre] : []).concat([path.join(ROOT, 'server', 'zone.js')]), { cwd: ROOT, env: (() => { const e = Object.assign({}, process.env, zenv); for (const k of KNOBS) if (!(k in env)) delete e[k]; return e; })(), stdio: ['ignore', 'pipe', 'pipe'] });
  z._o = ''; z.stdout.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); z.stderr.on('data', (b) => { if (z._o.length < 4e6) z._o += b; }); procs.push(z);
  const zu = await FB.waitUp(z, /zone server up on/, { name: ZID, capMs: 300000 });
  return { ok: zu.ok, why: zu.why, z };
}

// ── 날 소켓 — 받은 쪽지를 클라처럼 적용(`road_cells` 등급 0 = 지움 · `road_drop` = 그 청크 칸 다 버림) ─────────────
function sock(q, opts) {
  const ws = new WebSocket(`ws://127.0.0.1:${ZPORT}/?${q}`, { perMessageDeflate: false });
  const S = { ws, roads: new Map(), pid: null, pos: null, wel: null, welStr: '', welBytes: 0, rc: [], rcRaw: [], rcBytes: 0, drops: [], dropBytes: 0, bsp: [], ticks: 0, firstMobs: null, chk: null, obs: !!(opts && opts.obs) };
  ws.on('message', (d) => {
    const str = String(d); let m; try { m = JSON.parse(str); } catch (e) { return; }
    if (m.type === 'welcome' && !S.wel) {
      S.wel = m; S.welStr = str; S.pid = m.pid || null; S.welBytes = Buffer.byteLength(str);
      if (Array.isArray(m.roads)) for (let i = 0; i < m.roads.length; i += 3) S.roads.set(m.roads[i] + ',' + m.roads[i + 1], m.roads[i + 2]);
      S.welRoads = new Map(S.roads);
    } else if (m.type === 'welcome' && m.promoted) { S.pid = m.pid || S.pid; S.obs = false; S.promoted = true; S.proRoads = 'roads' in m; }
    else if (m.type === 'road_cells') {
      S.rc.push({ t: Date.now(), cells: m.cells || [] }); S.rcRaw.push(str); S.rcBytes += Buffer.byteLength(str);
      const c = m.cells || []; for (let i = 0; i < c.length; i += 3) { const k = c[i] + ',' + c[i + 1]; if (c[i + 2]) S.roads.set(k, c[i + 2]); else S.roads.delete(k); }
    } else if (m.type === 'road_drop') {
      S.drops.push({ t: Date.now(), ch: m.ch || [], n: m.n }); S.dropBytes += Buffer.byteLength(str);
      const ch = m.ch || [], n = m.n || NC;
      for (let i = 0; i + 1 < ch.length; i += 2) for (let cy = ch[i + 1] * n; cy < (ch[i + 1] + 1) * n; cy++) for (let cx = ch[i] * n; cx < (ch[i] + 1) * n; cx++) S.roads.delete(cx + ',' + cy);
    } else if (m.type === 'buildings_spawn') S.bsp.push(...(m.buildings || []));
    else if (m.type === 'tick') {
      S.ticks++;
      if (!S.firstMobs && Array.isArray(m.mobs)) S.firstMobs = m.mobs.map((x) => x.mid);
      if (!S.obs && S.pid != null && Array.isArray(m.players)) { const me = m.players.find((p) => p.pid === S.pid); if (me) S.pos = [me.x, me.y]; }
      if (S.chk) S.chk(S);
    }
  });
  ws.on('error', () => {});
  S.ready = (async () => { for (let k = 0; k < 400 && !(S.wel && (S.obs || S.pos)); k++) await sleep(50); return !!S.wel; })();
  S.send = (o) => { try { ws.send(J(o)); } catch (e) {} };
  const iv = setInterval(() => S.send({ type: 'ping', t: Date.now() }), 5000);   // 존은 30초 동안 입력 · ping 없는 소켓을 끊는다(`STALE_WS_MS`)
  ws.on('close', () => clearInterval(iv));
  S.close = () => { clearInterval(iv); try { ws.close(); } catch (e) {} };
  return S;
}
const ringOf = (px, py) => { const [cx, cy] = ckOf(px, py), out = []; for (let dx = -RR; dx <= RR; dx++) for (let dy = -RR; dy <= RR; dy++) out.push([cx + dx, cy + dy]); return out; };
const ringSet = (px, py) => new Set(ringOf(px, py).map((g) => g.join('_')));
const truthIn = (gx, gy) => { const out = []; for (let ly = 0; ly < NC; ly++) for (let lx = 0; lx < NC; lx++) { const k = (gx * NC + lx) + ',' + (gy * NC + ly), lv = TRUTH.get(k); if (lv) out.push([k, lv]); } return out; };
const chunkOfKey = (k) => { const i = k.indexOf(','); return `${Math.floor(+k.slice(0, i) / NC)}_${Math.floor(+k.slice(i + 1) / NC)}`; };
const held = (S) => { const s = new Set(); for (const k of S.roads.keys()) s.add(chunkOfKey(k)); return s; };
function gapAt(S, px, py, only) {   // only = 견줄 청크(없으면 그 자리 둘레 전부)
  let win = 0, winMiss = 0, ring = 0, ringMiss = 0;
  for (const [gx, gy] of ringOf(px, py)) { if (only && !only.has(gx + '_' + gy)) continue; for (const [k, lv] of truthIn(gx, gy)) {
    const [cx, cy] = k.split(',').map(Number), inWin = Math.abs(cx * 32 + 16 - px) <= VR && Math.abs(cy * 32 + 16 - py) <= VR, got = S.roads.get(k) === lv;
    ring++; if (!got) ringMiss++;
    if (inWin) { win++; if (!got) winMiss++; }
  } }
  return { win, winMiss, ring, ringMiss };
}
//   틱마다 — 빈 틈(창 · 둘레) · 남은 청크(둘레 밖에 쥔 청크 — 몸 소켓만: 버림 쪽지와 틱 자리가 같은 틱 · 같은 차례)
function watch(S, posOf, opt) {
  const G = { ticks: 0, gapTicks: 0, ringLateTicks: 0, staleTicks: 0, cells: 0, chunks: new Set(), first: null };
  S.chk = () => { const p = posOf(S); if (!p) return; const r = gapAt(S, p[0], p[1], opt && opt.only ? opt.only() : null); G.ticks++; G.cells += r.win; G.chunks.add(ckOf(p[0], p[1]).join('_'));
    if (r.winMiss) { G.gapTicks++; if (!G.first) G.first = `창 빈 칸 ${r.winMiss}/${r.win} @(${p[0] | 0},${p[1] | 0})`; }
    if (r.ringMiss) { G.ringLateTicks++; if (!G.first) G.first = `둘레 빈 칸 ${r.ringMiss}/${r.ring} @(${p[0] | 0},${p[1] | 0})`; }
    if (!(opt && opt.noStale)) { const R = ringSet(p[0], p[1]); let st = 0; for (const g of held(S)) if (!R.has(g)) st++; if (st) { G.staleTicks++; if (!G.first) G.first = `둘레 밖 남은 청크 ${st} @(${p[0] | 0},${p[1] | 0})`; } } };
  return G;
}
function postJSON(p, body) {
  return new Promise((res) => { const d = J(body); const r = require('http').request({ host: '127.0.0.1', port: ZPORT, path: p, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(d) } },
    (s) => { let b = ''; s.on('data', (c) => { b += c; }); s.on('end', () => res({ st: s.statusCode, b: b.slice(0, 200) })); }); r.on('error', (e) => res({ st: 0, b: String(e.message) })); r.end(d); });
}
async function tp(S, x, y) { S.send({ type: 'teleport_debug', x, y }); for (let k = 0; k < 60; k++) { await sleep(25); if (S.pos && Math.abs(S.pos[0] - x) < 1 && Math.abs(S.pos[1] - y) < 1) return true; } return false; }
async function walkTo(S, x1, y1, step) {
  const [x0, y0] = S.pos || [x1, y1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (step || 32)));
  let okN = 0; for (let i = 1; i <= n; i++) { if (await tp(S, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) okN++; await sleep(40); }
  return okN === n;
}
//   밟기는 걸어야 선다(몸 길 도장은 이동 문 안 — 순간 이동은 안 밟는다) — 입력으로 줄을 따라 걷는다 · 막히면(1.2초 제자리) 3칸 건너뛴다
async function walkInput(S, x1, y1, maxMs) {
  let seq = S.seq || 0, last = S.pos ? S.pos.slice() : [0, 0], moved = Date.now(); const t0 = Date.now();
  while (Date.now() - t0 < maxMs && S.pos) {
    const dx = x1 - S.pos[0], dy = y1 - S.pos[1], d = Math.hypot(dx, dy); if (d < 10) break;
    S.send({ type: 'input', seq: ++seq, vx: dx / d, vy: dy / d }); await sleep(33);
    if (Math.hypot(S.pos[0] - last[0], S.pos[1] - last[1]) > 2) { last = S.pos.slice(); moved = Date.now(); }
    else if (Date.now() - moved > 1200) { await tp(S, S.pos[0] + Math.sign(dx) * 96, y1); last = S.pos.slice(); moved = Date.now(); }
  }
  for (let i = 0; i < 6; i++) { S.send({ type: 'input', seq: ++seq, vx: 0, vy: 0 }); await sleep(33); }
  S.seq = seq; return !!S.pos && Math.hypot(x1 - S.pos[0], y1 - S.pos[1]) < 40;
}
const cpx = (g) => g * CS + CS / 2;
const dbRows = (db) => { const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(db, { readOnly: true });
  const ch = d.prepare("SELECT 1 AS x FROM sqlite_master WHERE type='table' AND name='road_chunks'").get() ? d.prepare('SELECT COUNT(*) AS n FROM road_chunks WHERE zone = ?').get(ZID).n : 0;
  const rows = GETSQL ? d.prepare(GETSQL).all(ZID).map((r) => [r.cell_key, r.v, r.d]) : []; d.close(); return { ch, rows }; };

// ── 판 ─────────────────────────────────────────────────────────────────────────────────────────
async function runOff(bait) {   // Ⓐ 끔 = 종전 바이트
  const R = { why: null };
  const bt = await boot({ T1448_ROAD_GRID: '0', T1493_ROAD_BOX: '0' }, bait); if (!bt.ok) { R.why = bt.why; return R; }
  const B = sock('name=t1529b&color=%23aa5533'), F = sock('name=t1529f&color=%23aa5533&t1453full=1');
  await B.ready; await F.ready; await sleep(300);
  const db0 = dbRows(DBP);   // 부팅 직후 — 끔 부팅은 행을 안 바꾼다(되돌릴 구역 행 없음)
  const exp = []; for (const [k, v] of db0.rows) { const lv = v >= T2 ? 2 : (v >= T1 ? 1 : 0); if (lv) exp.push(k % W, (k / W) | 0, lv); }   // 심은 날 = 부팅 날로 죈 날(감쇠 하루 0.5 % — 문턱에서 먼 값)
  R.welSame = J(B.wel && B.wel.roads) === J(exp.length ? exp : null) && J(F.wel && F.wel.roads) === J(exp.length ? exp : null);
  R.welN = exp.length / 3; R.welRoadBytes = Buffer.byteLength(J(B.wel && B.wel.roads)); R.rowsN = db0.rows.length; R.ch0 = db0.ch;
  const rc0 = B.rc.length; await tp(B, WALK.x0, WALK.y0); await walkTo(B, WALK.x1, WALK.y1, 64);
  R.walkRc = B.rc.length - rc0; R.walkDrops = B.drops.length;
  //   그날 끝 방송 — B 가 문턱 밑 줄(7.95)을 걸어 밟는다(8.95 = 등급 1) → 날 경계를 넘기면 그 칸이 방송에 든다 · B · F 가 받은 쪽지 글자를 맞댄다
  await tp(B, STRIP.cx0 * 32 + 16, STRIP.cy * 32 + 16); await sleep(150); R.stamped = await walkInput(B, STRIP.cx1 * 32 + 16, STRIP.cy * 32 + 16, 30000);
  const tw = Date.now(); while (Date.now() - tw < DAY_MS * 2 + 4000 && !B.rcRaw.some((x) => x.includes(`${STRIP.cx0 + 10},${STRIP.cy},1`))) await sleep(200);
  await sleep(800);
  R.castSame = J(B.rcRaw) === J(F.rcRaw); R.castN = B.rcRaw.length; R.stripCast = B.rcRaw.some((x) => x.includes(`${STRIP.cx0 + 10},${STRIP.cy},1`)); R.castSeq = B.rcRaw.concat(F.rcRaw).some((s) => s.includes('"seq"'));
  const db1 = dbRows(DBP); R.ch1 = db1.ch; R.rows1 = db1.rows.length;
  R.drops = B.drops.length + F.drops.length;
  B.close(); F.close(); return R;
}
async function runOn(bait, opt) {   // Ⓑ ~ Ⓔ 켬 기본(env 없음)
  const R = { why: null };
  const bt = await boot({}, bait, { decay: true }); if (!bt.ok) { R.why = bt.why; return R; }
  R.log = (bt.z._o.match(/\[T1448\][^\n]*/g) || []).slice(0, 2);
  const F = sock('name=t1529f&color=%23aa5533&t1453full=1'); await F.ready;
  const D = sock('name=t1529d&color=%23aa5533'); await D.ready;   // 광장 — X 청크를 받는다
  const E = sock('name=t1529e&color=%23aa5533'); await E.ready;   // 광장 — X 청크를 같이 받는다(같은 청크를 여럿이)
  const C = sock('name=t1529c&color=%23aa5533'); await C.ready; await tp(C, cpx(SPOT.ycell[0]), cpx(SPOT.ycell[1]));   // Y 청크 — X 는 안 받는다
  const castWatch = { D: D.rc.length, E: E.rc.length, C: C.rc.length, F: F.rc.length };
  R.setup = { dHoldsX: held(D).has(XCK.join('_')) || ringSet(SQ.x, SQ.y).has(XCK.join('_')), cHoldsY: ringSet(cpx(SPOT.ycell[0]), cpx(SPOT.ycell[1])).has(SPOT.ycell.join('_')), cHoldsX: ringSet(cpx(SPOT.ycell[0]), cpx(SPOT.ycell[1])).has(XCK.join('_')) };
  const B = (opt && opt.decayOnly) ? null : sock('name=t1529b&color=%23aa5533');
  if (B) {
    await B.ready; await sleep(300);
    // Ⓑ 걷기 · 버림 · 돌아오기
    const GB = watch(B, (S) => S.pos);
    const tp0 = await tp(B, WALK.x0, WALK.y0); await sleep(200);
    const ringS = ringSet(B.pos[0], B.pos[1]), d0 = B.drops.length;
    const walkOk = tp0 && (await walkTo(B, WALK.x1, WALK.y1, 32)); await sleep(300);
    const ringE = ringSet(B.pos[0], B.pos[1]), heldE = held(B), gone = [...ringS].filter((g) => !ringE.has(g));
    const dropped = new Set(); for (const d of B.drops.slice(d0)) for (let i = 0; i + 1 < d.ch.length; i += 2) dropped.add(d.ch[i] + '_' + d.ch[i + 1]);
    R.walk = { walkOk, drops: B.drops.length - d0, dropped: dropped.size, goneN: gone.length, goneDropped: gone.filter((g) => dropped.has(g)).length, heldOut: [...heldE].filter((g) => !ringE.has(g)).length, cellsNow: B.roads.size };
    const backOk = await walkTo(B, WALK.x0, WALK.y0, 32); await sleep(300);
    const back = gapAt(B, B.pos[0], B.pos[1]); let backGot = 0; for (const g of gone) { const [gx, gy] = g.split('_').map(Number); backGot += truthIn(gx, gy).filter(([k, lv]) => B.roads.get(k) === lv).length; }
    let backN = 0; for (const g of gone) { const [gx, gy] = g.split('_').map(Number); backN += truthIn(gx, gy).length; }
    R.back = { backOk, ring: back.ring, ringMiss: back.ringMiss, backN, backGot };
    R.gapWalk = { ...GB, chunks: GB.chunks.size };
    if (opt && opt.dropOnly) { B.close(); D.close(); E.close(); C.close(); F.close(); return R; }
    // 경계 왔다 갔다 — 여섯 번(±48 px · 버림 · 다시 받음 바이트)
    const GP = watch(B, (S) => S.pos);
    const b0 = B.rcBytes + B.dropBytes, dd0 = B.drops.length, rr0 = B.rc.length;
    const ax = PING.bx - 48 * Math.abs(WALK.dx), ay = PING.by - 48 * Math.abs(WALK.dy), bx2 = PING.bx + 48 * Math.abs(WALK.dx), by2 = PING.by + 48 * Math.abs(WALK.dy);
    let pOk = await tp(B, ax, ay); for (let i = 0; i < 6; i++) { pOk = (await tp(B, bx2, by2)) && pOk; await sleep(120); pOk = (await tp(B, ax, ay)) && pOk; await sleep(120); }
    await sleep(200);
    R.ping = { ...GP, chunks: GP.chunks.size, pOk, bytes: B.rcBytes + B.dropBytes - b0, drops: B.drops.length - dd0, rcs: B.rc.length - rr0 };
    // 먼 순간 이동 둘 · 모서리
    const GT = watch(B, (S) => S.pos);
    const tpOk = [await tp(B, cpx(SPOT.far1[0]), cpx(SPOT.far1[1]))]; await sleep(400);
    tpOk.push(await tp(B, SPOT.corner[0] * CS, SPOT.corner[1] * CS)); await sleep(400);
    await walkTo(B, SPOT.corner[0] * CS + 40, SPOT.corner[1] * CS + 40, 16); await walkTo(B, SPOT.corner[0] * CS - 40, SPOT.corner[1] * CS - 40, 16); await sleep(300);
    tpOk.push(await tp(B, cpx(SPOT.far2[0]), cpx(SPOT.far2[1]))); await sleep(400);
    R.gapTp = { ...GT, chunks: GT.chunks.size, tpOk };
    B.chk = null;
  }
  // Ⓓ 닳아 내린 길 — 부팅 날 + 3 경계 뒤(늦어도 부팅 + 4일) · D · E · C · F 가 받은 것
  const t0 = Date.now(); let arrived = false;
  while (Date.now() - t0 < DAY_MS * 5) { if ([...DECAY.keys()].filter((k) => DECAY.get(k).ck === 'X').every((k) => (D.roads.get(k) || 0) === DECAY.get(k).lv1)) { arrived = true; break; } await sleep(100); }
  await sleep(1500);
  const got = (S, from) => { const out = { X: 0, Y: 0, xs: 0, ys: 0, t: null }; for (const m of S.rc.slice(from)) for (let i = 0; i < m.cells.length; i += 3) { const d = DECAY.get(m.cells[i] + ',' + m.cells[i + 1]); if (!d) continue; if (d.lv1 === m.cells[i + 2]) { out[d.ck]++; if (out.t === null) out.t = m.t; } } return out; };
  const nX = [...DECAY.values()].filter((d) => d.ck === 'X').length, nY = DECAY.size - nX;
  const gD = got(D, castWatch.D), gE = got(E, castWatch.E), gC = got(C, castWatch.C), gF = got(F, castWatch.F);
  const lag = gD.t ? (gD.t - (WORLD.worldEpoch || 0)) % DAY_MS : null;   // 날 경계(벽시계 · 길의 날 = 벽시계 15초) → 받기 ms
  R.decay = { arrived, nX, nY, D: gD, E: gE, C: gC, F: gF, lagMs: lag, setup: R.setup,
    dState: [...DECAY.entries()].filter(([, d]) => d.ck === 'X').every(([k, d]) => (D.roads.get(k) || 0) === d.lv1) };
  if (opt && opt.decayOnly) { D.close(); E.close(); C.close(); F.close(); return R; }
  // 다시 접속 · 관측 걷기 · 존 넘어옴
  if (B) {
    // Ⓔ 값 같음 — B 가 든 청크 = F
    { const h = held(B); let n = 0, diff = 0, first = null;
      const fBy = new Map(); for (const [k, lv] of F.roads) if (h.has(chunkOfKey(k))) fBy.set(k, lv);
      for (const [k, lv] of fBy) { n++; if (B.roads.get(k) !== lv) { diff++; if (!first) first = `${k} F ${lv} · B ${B.roads.get(k)}`; } }
      for (const [k, lv] of B.roads) if (!fBy.has(k)) { diff++; if (!first) first = `${k} B ${lv} · F 없음`; }
      R.same = { chunks: h.size, n, diff, first, bCells: B.roads.size, fCells: F.roads.size, bBytes: B.rcBytes + B.dropBytes + Buffer.byteLength(J(B.wel.roads || null)), fBytes: F.rcBytes + Buffer.byteLength(J(F.wel.roads || null)) }; }
    B.close(); await sleep(400);
    const B2 = sock('name=t1529b&color=%23aa5533'); await B2.ready; await sleep(200);
    const G2 = watch(B2, (S) => S.pos); await tp(B2, cpx(SPOT.far2[0]) + 300, cpx(SPOT.far2[1]) - 200); await sleep(400);
    R.gapRe = { ...G2, chunks: G2.chunks.size, welGap: B2.wel ? gapAt({ roads: B2.welRoads }, SQ.x, SQ.y) : null };
    const ox = cpx(SPOT.obs[0]), oy = cpx(SPOT.obs[1]);
    const O = sock(`observer=1&vx=${ox}&vy=${oy}`, { obs: true }); await O.ready; await sleep(300);
    const owel = O.wel ? gapAt({ roads: O.welRoads }, ox, oy) : null;
    //   보는 자리는 틱에 안 돌아온다 — 보낸 자리(sent)와 60 ms 지난 자리(view)를 같이 쥐고, 둘 다의 둘레에 든 청크만 견준다
    //   (서버가 새 자리를 받은 틱에 옛 자리 둘레 끝 줄을 버린다 — 하네스가 아직 옛 자리를 보면 그 줄은 이미 버려졌다 · 새 줄은 다음 틱에 견준다)
    let view = [ox, oy], sent = [ox, oy]; const GO = watch(O, () => view, { noStale: true, only: () => { const a = ringSet(view[0], view[1]), b = ringSet(sent[0], sent[1]); return new Set([...a].filter((g) => b.has(g))); } });
    const od0 = O.drops.length;
    for (let i = 1; i <= 4 * NC; i++) { const v = [ox + i * 32, oy]; sent = v; O.send({ type: 'viewport_update', x: v[0], y: v[1] }); setTimeout(() => { view = v; }, 60); await sleep(45); }
    await sleep(300);
    const oRing = ringSet(view[0], view[1]); R.gapObs = { ...GO, chunks: GO.chunks.size, welGap: owel, drops: O.drops.length - od0, heldOut: [...held(O)].filter((g) => !oRing.has(g)).length };
    O.chk = null;
    const tok = `t1529${process.pid}${Math.random().toString(36).slice(2, 8)}`, at = view.slice();
    R.prep = await postJSON('/handoff_prepare', { token: tok, name: 't1529o', player_id: 'anon_t1529o', x: at[0], y: at[1], vx: 0, vy: 0 });
    O.send({ type: 'promote_to_primary', token: tok });
    for (let k = 0; k < 160 && !(O.promoted && O.pos); k++) await sleep(50);
    const proGap = O.pos ? gapAt(O, O.pos[0], O.pos[1]) : null;
    const GPr = watch(O, (S) => S.pos);
    let pOk = !!(O.promoted && O.pos);
    if (pOk) { pOk = await tp(O, cpx(SPOT.far1[0]), cpx(SPOT.far1[1])); await sleep(400); }
    if (pOk) { pOk = await tp(O, SPOT.corner[0] * CS, SPOT.corner[1] * CS); await sleep(400); }
    if (pOk) { pOk = await tp(O, cpx(SPOT.far2[0]), cpx(SPOT.far2[1])); await sleep(400); }
    R.gapPro = { ...GPr, chunks: GPr.chunks.size, promoted: !!O.promoted, proRoads: !!O.proRoads, pOk, proGap, prep: R.prep && R.prep.st };
    B2.close(); O.close();
  }
  D.close(); E.close(); C.close(); F.close();
  return R;
}
async function runWb(bait) {   // Ⓖ T1529_WELCOME_BOX=1
  const R = { why: null };
  const bt = await boot({ T1529_WELCOME_BOX: '1' }, bait, { villages: true }); if (!bt.ok) { R.why = bt.why; return R; }
  R.log = (bt.z._o.match(/\[T1529\][^\n]*/g) || []).slice(0, 2);
  await sleep(8000);   // 마을 시딩 · 몸 스폰이 청크를 켤 때까지
  const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'hanbando-terrain.json'), 'utf8'));
  try { require(path.join(ROOT, 'server', 'region-profiles')).restoreBakeOff(all); } catch (e) {}
  const sig = require(path.join(ROOT, 'public', 'terrain-sig.js')).terrainSig(all[ZID]);   // 존이 견주는 그 서명(제품 함수 — `_t1163FileSig` 와 같은 길)
  //   둘레 밖 켜진 청크 — 다른 사람(P)이 먼 마을에 서서 그 청크를 켠다(사람 둘레 청크만 켜진다 — 혼자면 켜진 청크 = 내 둘레)
  const far = VB.vils.map((v) => [Math.floor((v.cx * 32 + 16) / CS), Math.floor((v.cy * 32 + 16) / CS), v]).filter(([gx, gy]) => Math.max(Math.abs(gx - C0x), Math.abs(gy - C0y)) >= 2 * RR + 2 && cfree(gx, gy))
    .sort((a, b) => Math.hypot(a[0] - C0x, a[1] - C0y) - Math.hypot(b[0] - C0x, b[1] - C0y))[0];
  const P = sock('name=t1529p&color=%23aa5533'); await P.ready;
  R.pAt = far ? [far[0], far[1], far[2].name] : null; R.pTp = far ? await tp(P, cpx(far[0]), cpx(far[1])) : false; await sleep(1500);
  const F = sock('name=t1529f&color=%23aa5533&t1453full=1'), Wn = sock('name=t1529w&color=%23aa5533'); await F.ready; await Wn.ready;   // 같은 때(건물 · 짐승이 그 사이 안 움직이게)
  const Hs = sock(`name=t1529h&color=%23aa5533&hf=${encodeURIComponent(sig)}`); await Hs.ready;
  const Xs = sock('name=t1529x&color=%23aa5533&hf=zz'); await Xs.ready;
  await sleep(500);
  const tJ = (S) => J(S.wel && S.wel.hardcodedTerrain);
  R.terr = { hHit: Hs.wel.hfHit === 1, hNone: !('hardcodedTerrain' in Hs.wel), wFull: tJ(Wn) === tJ(F) && tJ(F).length > 100000, xFull: tJ(Xs) === tJ(F), fRivers: (F.wel.hardcodedTerrain && F.wel.hardcodedTerrain.rivers || []).length,
    wRivers: (Wn.wel.hardcodedTerrain && Wn.wel.hardcodedTerrain.rivers || []).length, hBytes: Hs.welBytes, wBytes: Wn.welBytes, fBytes: F.welBytes };
  const ring0 = ringSet(SQ.x, SQ.y), bCk = (b) => ckOf(b.x, b.y).join('_');
  const fIn = (F.wel.buildings || []).filter((b) => ring0.has(bCk(b))).map((b) => b.id).sort(), wIds = (Wn.wel.buildings || []).map((b) => b.id).sort();
  const fOutCk = new Map(); for (const b of (F.wel.buildings || [])) { const g = bCk(b); if (!ring0.has(g)) { if (!fOutCk.has(g)) fOutCk.set(g, []); fOutCk.get(g).push(b.id); } }
  R.bld = { fN: (F.wel.buildings || []).length, wN: wIds.length, out: (Wn.wel.buildings || []).filter((b) => !ring0.has(bCk(b))).length, same: J(fIn) === J(wIds), fOutCk: fOutCk.size };
  //   짐승 — 손님은 광장에 선다(짐승이 없을 수 있다) ⇒ 짐승 많은 자리에 섰다가 나가고 같은 열쇠(`guest_token`)로 다시 들어온다(그 자리에서 welcome — 재로그인 정상 갈래)
  const fm = F.wel.mobs || []; let best = null, bn = -1;
  for (const m of fm) { if (!free(m.x, m.y)) continue; const n = fm.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) <= AOI * 0.6).length; if (n > bn) { bn = n; best = m; } }
  const M0 = sock('name=t1529m&color=%23aa5533'); await M0.ready; const gtok = M0.wel && M0.wel.guestToken;
  const mTp = best ? await tp(M0, best.x, best.y) : false; await sleep(800); M0.close(); await sleep(2500);
  const M = sock(`name=t1529m&color=%23aa5533${gtok ? '&guest_token=' + encodeURIComponent(gtok) : ''}`); await M.ready; await sleep(400);
  const wp = M.pos || [0, 0], wm = M.wel.mobs || [];
  R.mob = { fN: fm.length, wN: wm.length, far: wm.filter((m) => Math.hypot(m.x - wp[0], m.y - wp[1]) > AOI + 1).length, mTp, at: best ? [best.x | 0, best.y | 0] : null, pos: [wp[0] | 0, wp[1] | 0],
    tickHas: M.firstMobs ? wm.filter((m) => M.firstMobs.includes(m.mid)).length : -1, tickN: M.firstMobs ? M.firstMobs.length : -1 };
  M.close();
  //   둘레 밖 켜진 청크(건물 있음) 가운데 하나로 — 그 청크 건물이 그 소켓에만 온다(T1453 `lack` 문)
  let farOk = null;
  const tgt = [...fOutCk.entries()].sort((a, b) => b[1].length - a[1].length).find(([g]) => { const [gx, gy] = g.split('_').map(Number); return cfree(gx, gy); });
  if (tgt) { const [gx, gy] = tgt[0].split('_').map(Number), n0 = Wn.bsp.length; const t = await tp(Wn, cpx(gx), cpx(gy)); await sleep(600);
    const got = new Set(Wn.bsp.slice(n0).map((b) => b.id)); farOk = { t, want: tgt[1].length, got: tgt[1].filter((id) => got.has(id)).length }; }
  R.far = farOk;
  F.close(); Wn.close(); Hs.close(); Xs.close(); P.close();
  return R;
}
function unit(box) {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename], { cwd: ROOT, env: (() => { const e = { ...process.env, T1529U: box ? 'box' : 'off', DB_PATH: path.join(WD, `u-${box ? 'b' : 'o'}.db`), ZONE_ID: 'uz' }; for (const k of KNOBS) delete e[k]; return e; })(), encoding: 'utf8', maxBuffer: 1 << 24 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@U ')); return line ? JSON.parse(line.slice(4)) : { err: String(r.stderr || '').slice(-600) };
}

(async () => {
  say('\n=== T1529 — 길 둘레 켬 기본 · 버림 · 닳아 내린 길 · 접속 첫 묶음 · 끔 = 종전 바이트 ===');
  say(`  자: 청크 ${CS} px(${NC}칸) · 둘레 반지름 ${RR}청크 · 화면 길 창 ±${VR} px · 짐승 원 ${AOI} px · 심은 칸 ${TRUTH.size.toLocaleString()} · 닳는 칸 ${DECAY.size}`);
  ok(CS === 1024 && RR === 2 && VR > 1000 && AOI > 0 && GETSQL.length > 10, '[전제] 자의 수 · 칸 행 읽기 글자는 정본 글자에서', `${CS} · ${RR} · ${VR} · ${AOI} · ${GETSQL}`);
  ok(SPOTS_OK && DECAY.size >= 60, '[전제] 시험 자리를 다 골랐다(걷기 · 왔다 갔다 경계 · 순간 이동 · 모서리 · 관측 길 · 닳는 칸 X(광장 둘레 안) · Y(둘레 밖))', J({ walk: !!WALK, ping: PING, spots: SPOT, decay: DECAY.size }));
  // ⓢ 글자
  ok(/const T1448 = process\.env\.T1448_ROAD_GRID !== '0';/.test(RSRC) && /const T1493_ROAD_BOX = process\.env\.T1493_ROAD_BOX !== '0' && !!Roads\.T1448;/.test(ZSRC)
    && /const T1529_WELCOME_BOX = process\.env\.T1529_WELCOME_BOX !== '0' && T1493_ROAD_BOX;/.test(ZSRC)
    && /const T1 = 8, T2 = 28, VMAX = 120, DK = 0\.995;/.test(RSRC),
  'ⓢ 손잡이 셋 — T1448 · T1493 · T1529(★T1609) 켬 기본(`=0` 만 끔 · 빈 값 = 켬 · T1529 는 T1493 켬 위에서만) · 길 문턱 · 감쇠 글자 = 이 하네스의 수');
  ok(/const drop = T1493_ROAD_BOX \? _t1529Drop\(V, keys\) : null;/.test(ZSRC) && /send\(ws, \{ type: 'road_drop', n: chunkManager\.chunkSize \/ 32, ch: drop \}\)/.test(ZSRC)
    && /boxCast: T1493_ROAD_BOX,/.test(ZSRC) && /if \(s !== undefined && !\(seq !== undefined && s >= seq\)\)/.test(ZSRC)
    && /msg\.type === 'road_drop'/.test(NSRC) && /_dropBox\(cx0, cy0, n, out\)/.test(KSRC),
  'ⓢ 버림 한 자리(둘레 = `_t1453Keys` 그 둘레) · 클라 받는 자리 · 닳음 방송 deps · 하루 경계 번호 거르기');

  try {
    // ⓤ 길 모듈
    say('\nⓤ 길 모듈 하나(존 없이 · 날 100 → 106)');
    const UB = unit(true), UO = unit(false);
    const lastOf = (strs) => strs.map((s) => JSON.parse(s)).filter((m) => m.type === 'road_cells');
    const ub = UB.err ? [] : lastOf(UB.d104 || []), uo = UO.err ? [] : lastOf(UO.d104 || []);
    const W4 = 400, kc = (cx, cy) => [cx, cy];
    const cellsOf = (m) => { const o = []; for (let i = 0; i < m.cells.length; i += 3) o.push(m.cells.slice(i, i + 3)); return o; };
    const ubc = ub.length ? cellsOf(ub[ub.length - 1]) : [], uoc = uo.length ? cellsOf(uo[uo.length - 1]) : [];
    const idxE = ubc.map((c, i) => (c[0] === 12 && c[1] === 10 ? i : -1)).filter((i) => i >= 0);
    ok(!UB.err && UB.ready && UB.t1448 && ub.length === 1 && ub[0].seq === 4 && J(ubc) === J([[12, 10, 2], [13, 10, 1], [10, 10, 0], [11, 10, 1], [12, 10, 1]]),
      'ⓤ ★켬 — 날 104 끝 방송 하나: 그날 바뀐 칸(e 2 · f 1) 뒤에 닳아 내린 칸(a 0 · b 1 · e 1) · 경계 번호 4(네 번째 경계)',
      UB.err || J({ n: ub.length, seq: ub[0] && ub[0].seq, cells: ubc }));
    ok(!UB.err && idxE.length === 2 && ubc[idxE[1]][2] === 1 && UB.sentE === 1 && UB.sentA === 0 && UB.sentB === 1, 'ⓤ ★같은 칸(e)은 뒤가 이긴다 — 클라 차례 · `S.sent`(다음 견줌)도 오늘 값',
      J({ e: idxE.map((i) => ubc[i][2]), sentE: UB.sentE, sentA: UB.sentA, sentB: UB.sentB }));
    const s106 = UB.err ? [] : lastOf(UB.d106sync || []);
    ok(!UB.err && lastOf(UB.d105 || []).length === 0 && s106.length === 1 && s106[0].seq === 6 && J(s106[0].cells) === J([14, 10, 0]),
      'ⓤ ★그날 바뀐 칸이 없는 날(106)은 경계에서 바로 — 닳은 칸(g 0) · 번호 6 · 바뀐 것 없는 날(105) 방송 0', J({ d105: (UB.d105 || []).length, d106: s106 }));
    ok(!UO.err && uo.length === 1 && !('seq' in uo[0]) && J(UO.d104.filter((s) => s.includes('road_cells'))) === J([J({ type: 'road_cells', cells: [12, 10, 2, 13, 10, 1] })])
      && lastOf(UO.d106 || []).length === 0 && UO.rollSeq === 0,
      'ⓤ ★끔(deps 없음) = 종전 방송 글자 그대로 — 그날 바뀐 칸만 · 닳음 0 · 번호 0', UO.err || J({ d104: UO.d104, d106: UO.d106, seq: UO.rollSeq }));

    // Ⓐ 끔
    say('\nⒶ 끔(`T1448_ROAD_GRID=0` · `T1493_ROAD_BOX=0`) = 종전 바이트');
    const A = await runOff(null);
    ok(!A.why && A.rowsN === SEEDROWS.length && A.welN > 20000, '[전제] 존 기동 · 칸 행 심음 · 끔 부팅은 행 그대로', `행 ${A.rowsN}/${SEEDROWS.length} · 등급 칸 ${A.welN}${A.why ? ' · ' + A.why : ''}`);
    ok(!A.why && A.welSame && A.ch0 === 0, 'Ⓐ ★welcome 길 = DB 칸 행(읽기 차례 그대로)의 등급 칸 — 글자 같음(통째 · 둘레 소켓 둘 다) · 구역 행 0', `${A.welN}칸 · ${(A.welRoadBytes / 1024).toFixed(0)} KB · 구역 행 ${A.ch0}`);
    ok(!A.why && A.walkRc === 0 && A.drops === 0, 'Ⓐ 걸어도 청크 몫 0 · `road_drop` 0', `road_cells ${A.walkRc} · road_drop ${A.drops}`);
    ok(!A.why && A.stamped && A.stripCast && A.castN > 0 && A.castSame && !A.castSeq && A.ch1 === 0 && A.rows1 >= A.rowsN, 'Ⓐ ★그날 끝 방송(밟은 줄) = 둘에게 같은 글자(`seq` 없음) · 그 뒤 DB = 칸 행(구역 행 0)', `방송 ${A.castN}통 · 줄 칸 실림 ${A.stripCast} · 구역 행 ${A.ch1} · 칸 행 ${A.rows1}`);

    // Ⓑ ~ Ⓔ 켬 기본
    say('\nⒷ ~ Ⓔ 켬 기본(손잡이 env 없음) — 버림 · 빈 틈 0 · 닳아 내린 길 · 값 같음');
    const O = await runOn(null);
    ok(!O.why && /칸 행 \d+ → 구역 행/.test((O.log || []).join(' ')), '[전제] 켬 기본 존 기동 — 옛 DB(칸 행)를 첫 부팅이 구역 행으로 옮겼다(env 없이)', O.why || (O.log || []).join(' · '));
    const w = O.walk || {};
    ok(!O.why && w.walkOk && w.goneN >= 5 && w.drops > 0, '[전제] 걷기가 실제로 일었다 · 둘레 밖으로 나간 청크가 있다', J(w));
    ok(!O.why && w.goneDropped === w.goneN && w.heldOut === 0, 'Ⓑ ★버림 — 둘레 밖으로 나간 청크마다 `road_drop` · 클라 장부에 둘레 밖 청크 0', `나간 ${w.goneN} · 버림 받은 ${w.goneDropped} · 남은 ${w.heldOut} · 쥔 칸 ${w.cellsNow}`);
    const bk = O.back || {};
    ok(!O.why && bk.backOk && bk.backN > 500 && bk.backGot === bk.backN && bk.ringMiss === 0, 'Ⓑ ★버린 청크로 돌아오면 그때 값으로 다시 — 빠짐 0', `돌아온 청크 칸 ${bk.backGot}/${bk.backN} · 둘레 빠짐 ${bk.ringMiss}`);
    const gw = O.gapWalk || {};
    ok(!O.why && gw.ticks > 50 && gw.gapTicks === 0 && gw.ringLateTicks === 0 && gw.staleTicks === 0, 'Ⓒ ★걷기 · 돌아오기 — 틱마다 창 · 둘레 다 들었다 · 둘레 밖 남은 청크 0',
      `틱 ${gw.ticks} · 청크 ${gw.chunks} · 견준 칸 ${gw.cells} · 창 빈 ${gw.gapTicks} · 둘레 늦은 ${gw.ringLateTicks} · 남은 ${gw.staleTicks}${gw.first ? ' · ' + gw.first : ''}`);
    const pg = O.ping || {};
    ok(!O.why && pg.pOk && pg.drops >= 12 && pg.gapTicks === 0 && pg.ringLateTicks === 0 && pg.staleTicks === 0, 'Ⓑ ★경계 왔다 갔다 여섯 번 — 넘을 때마다 버림 · 다시 받음 · 빈 틈 0',
      `버림 ${pg.drops} · 길 묶음 ${pg.rcs} · 바이트 ${(pg.bytes / 1024).toFixed(1)} KB(넘기 12번 — 한 번 ${(pg.bytes / 12 / 1024).toFixed(1)} KB) · 틱 ${pg.ticks}${pg.first ? ' · ' + pg.first : ''}`);
    const gt = O.gapTp || {};
    ok(!O.why && (gt.tpOk || []).every(Boolean) && gt.chunks >= 4 && gt.gapTicks === 0 && gt.ringLateTicks === 0 && gt.staleTicks === 0, 'Ⓒ ★먼 순간 이동 둘 · 청크 넷 모서리 넘나들기 — 빈 틈 0 · 남은 청크 0',
      `틱 ${gt.ticks} · 청크 ${gt.chunks} · 창 빈 ${gt.gapTicks} · 둘레 늦은 ${gt.ringLateTicks} · 남은 ${gt.staleTicks}${gt.first ? ' · ' + gt.first : ''}`);
    const dc = O.decay || {};
    ok(!O.why && dc.setup && dc.setup.dHoldsX && dc.setup.cHoldsY && !dc.setup.cHoldsX && dc.arrived, '[전제] 닳는 칸이 실제로 닳았다(부팅 날 + 3) · D · E 는 X 청크를, C 는 Y 청크만 받는다', J(dc.setup || {}) + ` · 옴 ${dc.arrived}`);
    ok(!O.why && dc.D && dc.D.X === dc.nX && dc.E.X === dc.nX && dc.C.Y === dc.nY && dc.dState, 'Ⓓ ★닳아 내린 길 — 그 청크를 지금 받는 소켓(둘 다)에 그날 끝 방송으로 · 클라 장부에서 지워졌다(1 → 0) · 내려갔다(2 → 1)',
      `D X ${dc.D && dc.D.X}/${dc.nX} · E X ${dc.E && dc.E.X}/${dc.nX} · C Y ${dc.C && dc.C.Y}/${dc.nY}`);
    ok(!O.why && dc.D && dc.D.Y === 0 && dc.E.Y === 0 && dc.C.X === 0 && dc.F.X === dc.nX && dc.F.Y === dc.nY, 'Ⓓ ★안 받는 소켓 0(온 존 방송 0) · 통째 소켓은 다',
      `D Y ${dc.D && dc.D.Y} · E Y ${dc.E && dc.E.Y} · C X ${dc.C && dc.C.X} · F ${dc.F && dc.F.X}+${dc.F && dc.F.Y}`);
    ok(!O.why && dc.lagMs !== null && dc.lagMs < 3000, 'Ⓓ 사라짐 — 날 경계 → 받기(그날 끝 방송 · 틱 하나 남짓)', `${dc.lagMs} ms`);
    const s = O.same || {};
    ok(!O.why && s.chunks >= 20 && s.n > 2000 && s.diff === 0, 'Ⓔ ★값 같음 — 둘레 소켓이 든 청크 칸 · 등급 = 통째 소켓(닳음 · 버림 · 다시 받음 뒤)', `청크 ${s.chunks} · 칸 ${s.n} · 다름 ${s.diff}${s.first ? ' · ' + s.first : ''}`);
    say(`  · (기록) 받은 길 바이트 — 둘레 소켓(버림 포함) ${((s.bBytes || 0) / 1024).toFixed(0)} KB · 쥔 칸 ${s.bCells} ↔ 통째 ${((s.fBytes || 0) / 1024).toFixed(0)} KB · ${s.fCells}칸`);
    const re = O.gapRe || {};
    ok(!O.why && re.ticks > 5 && re.welGap && re.welGap.ringMiss === 0 && re.gapTicks === 0 && re.ringLateTicks === 0 && re.staleTicks === 0, 'Ⓒ ★다시 접속 직후 — welcome 둘레 다 · 순간 이동까지 빈 틈 0',
      `welcome 둘레 ${re.welGap && re.welGap.ring}칸 빠짐 ${re.welGap && re.welGap.ringMiss} · 틱 ${re.ticks}${re.first ? ' · ' + re.first : ''}`);
    const go = O.gapObs || {};
    ok(!O.why && go.ticks > 50 && go.chunks >= 4 && go.welGap && go.welGap.ringMiss === 0 && go.gapTicks === 0 && go.ringLateTicks === 0 && go.drops > 0 && go.heldOut === 0,
      'Ⓒ ★관측 소켓(이웃 존 보기) — 보는 자리로 청크 넷: 빈 틈 0 · 버림도 보는 자리를 따른다', `틱 ${go.ticks} · 청크 ${go.chunks} · 버림 ${go.drops} · 남은 ${go.heldOut}${go.first ? ' · ' + go.first : ''}`);
    const gp = O.gapPro || {};
    ok(!O.why && gp.prep === 200 && gp.promoted && !gp.proRoads && gp.pOk && gp.proGap && gp.proGap.ringMiss === 0 && gp.gapTicks === 0 && gp.ringLateTicks === 0 && gp.staleTicks === 0,
      'Ⓒ ★존 넘어옴(관측 소켓 승격 — 승격 welcome 엔 길이 없다) — 승격 자리 둘레 다 · 그 뒤 버림 · 받기가 몸을 따른다', `승격 ${gp.promoted} · 둘레 빠짐 ${gp.proGap && gp.proGap.ringMiss} · 틱 ${gp.ticks} · 남은 ${gp.staleTicks}${gp.first ? ' · ' + gp.first : ''}`);

    // Ⓖ welcome 둘레
    say('\nⒼ `T1529_WELCOME_BOX=1` — 접속 첫 묶음은 보이는 구역 · 클라가 아직 없는 것만');
    const G = await runWb(null);
    ok(!G.why && G.bld && G.bld.fN > 0 && G.bld.fOutCk > 0 && G.pTp && G.mob && G.mob.fN > 0 && G.mob.mTp && G.mob.wN > 0, '[전제] 마을 · 짐승 켠 존 기동 · 먼 마을에 선 사람(P)이 둘레 밖 청크를 켰다 · 짐승 많은 자리에서 다시 들어왔다',
      G.why || J({ p: G.pAt, bld: G.bld, mob: G.mob }));
    ok(!G.why && G.terr.hHit && G.terr.hNone && G.terr.wFull && G.terr.xFull && G.terr.fRivers > 10, 'Ⓖ ★지형 — 서명 같으면 뺌(`hfHit`) · 없거나 다르면 통째(글자 같음 · 강 줄 그대로 — 큰 지도가 안 빈다)',
      `강 F ${G.terr.fRivers} · 서명 없음 ${G.terr.wRivers} · welcome 서명 같음 ${(G.terr.hBytes / 1024).toFixed(0)} KB ↔ 없음 ${(G.terr.wBytes / 1024).toFixed(0)} KB ↔ 통째 ${(G.terr.fBytes / 1024).toFixed(0)} KB`);
    ok(!G.why && G.bld.out === 0 && G.bld.same && G.bld.wN <= G.bld.fN && G.bld.fOutCk > 0, 'Ⓖ ★건물 — 둘레 청크 건물만(통째 소켓의 그 청크 건물과 id 같음)', J(G.bld));
    ok(!G.why && G.far && G.far.t && G.far.want > 0 && G.far.got === G.far.want, 'Ⓖ ★둘레 밖 켜진 청크로 가면 그 건물이 그 소켓에 온다(T1453 문)', J(G.far));
    ok(!G.why && G.mob.far === 0 && G.mob.wN < G.mob.fN && G.mob.tickHas >= Math.ceil(G.mob.wN * 0.8), 'Ⓖ ★짐승 — 첫 틱 원 안만(밖 0 · 첫 틱이 보낸 짐승과 같은 무리)', J(G.mob));

    // 미끼
    say('\n미끼 넷(존 아이 프리로드 — 파일 무변 · 바꾼 자리 1)');
    { const from = "    V.r.delete(k); const i = k.indexOf('_');", to = "    const i = k.indexOf('_');";
      const n = LB.count(ZSRC, from), r = await runOn({ file: 'zone.js', from, to }, { dropOnly: true }), b2 = r.back || {}, g2 = r.gapWalk || {};
      ok(n === 1 && !r.why && (b2.backGot < b2.backN || g2.gapTicks > 0 || g2.ringLateTicks > 0), '미끼 ① 버린 청크를 적바림에서 안 빼는 사본(돌아와도 길이 안 온다) → Ⓑ 빨강',
        `바꾼 자리 ${n} · 돌아온 청크 칸 ${b2.backGot}/${b2.backN} · 창 빈 틱 ${g2.gapTicks}${r.why ? ' · ' + r.why : ''}`); }
    { const from = 'broadcast: T1493_ROAD_BOX ? _t1493Cast : broadcast,', to = 'broadcast: broadcast,';
      const n = LB.count(ZSRC, from), r = await runOn({ file: 'zone.js', from, to }, { decayOnly: true }), d2 = r.decay || {};
      ok(n === 1 && !r.why && d2.arrived && (d2.C.X > 0 || d2.D.Y > 0), '미끼 ② 닳은 길을 온 존에 방송하는 사본 → Ⓓ "안 받는 소켓 0" 빨강', `바꾼 자리 ${n} · C 가 받은 X ${d2.C && d2.C.X} · D 가 받은 Y ${d2.D && d2.D.Y}${r.why ? ' · ' + r.why : ''}`); }
    { const from = "  if (!want) return false;\n  const S = _t1163FileSig();", to = "  if (!want) return true;\n  const S = _t1163FileSig();";
      const n = LB.count(ZSRC, from), r = await runWb({ file: 'zone.js', from, to }), t2 = r.terr || {};
      ok(n === 1 && !r.why && !t2.wFull, '미끼 ③ 지형을 줄였더니 큰 지도가 비는 사본(서명 없는 클라에게도 지형을 뺀다) → Ⓖ 빨강', `바꾼 자리 ${n} · 서명 없음 강 ${t2.wRivers}/${t2.fRivers}${r.why ? ' · ' + r.why : ''}`); }
    { const from = "const T1448 = process.env.T1448_ROAD_GRID !== '0';", to = "const T1448 = process.env.T1448_ROAD_GRID !== 'off';";
      const n = LB.count(RSRC, from), r = await runOff({ file: 'roads.js', from, to });
      ok(n === 1 && !r.why && (!r.welSame || r.ch0 > 0 || r.ch1 > 0), "미끼 ④ `'0'` 에서 옛 바이트와 다른 사본(`'0'` 이 칸 배열을 안 끈다) → Ⓐ 빨강", `바꾼 자리 ${n} · welcome 글자 같음 ${r.welSame} · 구역 행 ${r.ch0}/${r.ch1}${r.why ? ' · ' + r.why : ''}`); }
  } finally { await stopAll(); try { fs.rmSync(WD, { recursive: true, force: true }); } catch (e) {} }
  say(`\n=== T1529: ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error(e); await stopAll(); process.exit(1); });
