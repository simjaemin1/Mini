#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · 판 도구 · T1551 · 판 도구 · t1543-rig.js 사본)
// =============================================================================
// scripts/t1551-rig.js — `t1543-rig.js` 사본: 첫 마감 뒤에도 날마다 이어 돌며 도적 길목 표(`S.pairs`)를 덤프한다 [T1551] · 끝 = 도적 하루 N 날 또는 `[T1551] … 다 섬` 로그 뒤 +2날
//   `t1526-rig.js` 의 존 띄우기(`boot`)를 베껴 줄였다(그 파일 손 0). 봇 · 요청 · 걷기 · 울타리 없음 — 도적 하루는 봇과 무관하다(보고 §8).
//   입력: T1543_SRC(체크포인트 `ck/` — DB 세 파일) → T1543_STATE 일터로 복사(저장본은 안 바뀐다) · T1543_ZONE · T1543_NDAYS(기다릴 도적 하루 수 · 기본 1)
//         T1543_JUMP(날 · 서버를 그만큼 내려 두었다 다시 켠 듯 존의 벽시계를 민다) · T1543_CAP(초) · T1543_EAR_OFF=1(길 찾기 귀 없이 — 관찰기 무변 대조)
//   벽시계 놓기: 저장 메타의 앵커(`world_meta` — 날 · 날 번호 g · 벽시계 at · 하루 길이)를 읽어 존의 시계(`t1543-clock.js`)를 "저장 순간 + 내려 둔 때"로 놓는다 —
//     ⓐ 저장의 하루 길이 = 지금 하루 길이면 econ 날이 g + 점프 로 뛴다(villages.js T728 ⑥ `_t728Restore`) ⓑ 다르면(하루 24분으로 되살림) 안 뛴다(앵커 시계 다름).
//     첫 마을 자정 창(동쪽 끝 마을 · 하루의 0.2834 앞)이 존이 뜬 뒤 `LEAD` 초쯤에 열리게 위상을 맞춘다 — 24분 하루에서 첫 마감을 최대 24분 기다리지 않게.
//   귀: `t1526-probe.js`(큰 일 · 마감 조각 · 날) + `t1543-ear.js`(도적 하루 안 길 찾기 한 건씩) + `t1543-clock.js`. 존 끝은 SIGTERM(종료 저장 — 일터 사본에만 쓴다).
// =============================================================================
if (require.main === module) require('./lib-port').hold(3010, 3020, 3021);
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
const E = process.env;
const OUT = E.T1543_OUT || '/tmp/t1543rig'; fs.mkdirSync(OUT, { recursive: true });
const ST = E.T1543_STATE || path.join(OUT, 'state'); fs.mkdirSync(ST, { recursive: true });
const SRC = E.T1543_SRC || '';
const TAG = E.T1543_TAG || 'run', ARM = E.T1543_ARM || 'off';
const Z = require(path.join(ROOT, 'server', 'zone-config'));
const zid = E.T1543_ZONE || 'hanbando';
const JUMP = +(E.T1543_JUMP || 0), NDAYS = +(E.T1543_NDAYS || 1), CAP = +(E.T1543_CAP || 1500), LEAD = +(E.T1543_LEAD || 100);
const EAR_OFF = E.T1543_EAR_OFF === '1';
const DONE_PLUS = +(E.T1551_DONE_PLUS || 2);   // 켬: '다 섬' 로그 뒤 더 돌 도적 하루 수
let DONE_AT = null;
const FENCE = +(E.T1543_FENCE || 0);   // 1 = 존이 뜬 뒤 봇 하나가 T1526 둘째 마디 저장과 같은 자리에 울타리를 놓는다(시도 수 = 그 수)
const KEEP = E.T1543_KEEP || '';   // 끝 저장 뒤 일터 DB 를 $RAW/save/d<이름>/ck 로 남긴다(다음 판의 저장본)
const RAWD = E.RAW || '/var/tmp/t1543w';
const F_EAST = +(E.T1543_FEAST || 0.2834);   // 동쪽 끝 마을 자정 창이 하루 경계보다 앞서는 몫(T731 로그 `동 광산1 0.2834`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now();
const procs = [];
const T00 = now();
const log = (s) => console.log(`[rig ${new Date().toISOString().slice(11, 19)}] ${s}`);
const META = { tag: TAG, arm: ARM, zone: zid, src: SRC, jump: JUMP, ndays: NDAYS, earOff: EAR_OFF, dayMs: +(E.VILLAGE_DAY_MS || Z.WORLD.dayLengthMs), started: T00,
  knobs: { DIST_KEEP: E.T1503_DIST_KEEP || '', CLOSE_SLICE: E.T1503_CLOSE_SLICE || '' } };
const saveMeta = () => { try { fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(META, null, 1)); } catch (e) { /* */ } };
process.on('exit', () => { for (const p of procs) { try { if (p._exit == null) p.kill('SIGKILL'); } catch (e) { /* */ } } });

const ZLOG = /T1551\]|T731\]|T1503\]|T728\]|마을 시뮬 준비|zone server up|econ day \d+:|도적 day|도적\] 부팅|Error|오류|실패|ECONN/;
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._name = name; p._waiters = []; p._nlog = 0;
  let buf = '';
  const onData = (b) => {
    buf += String(b); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      const t = now();
      if (p._name === 'zone' && /마을 econ day \d+:/.test(line)) ECON_N++;
      if (ZLOG.test(line) && p._nlog < 20000) { p._nlog++; try { fs.appendFileSync(path.join(OUT, `zlog-${name}.txt`), `${t}\t${line.slice(0, 700)}\n`); } catch (e) { /* */ } }
      for (const w of p._waiters.slice()) if (w.re.test(line)) { w.res({ t, line }); p._waiters.splice(p._waiters.indexOf(w), 1); }
    }
  };
  p.stdout.on('data', onData); p.stderr.on('data', onData);
  p.on('exit', (c, sig) => { p._exit = c == null ? sig : c; p._exitAt = now(); for (const w of p._waiters.splice(0)) w.res(null); });
  procs.push(p); return p;
}
const waitLine = (p, re, ms) => new Promise((res) => { const w = { re, res }; p._waiters.push(w); setTimeout(() => { const i = p._waiters.indexOf(w); if (i >= 0) { p._waiters.splice(i, 1); res(null); } }, ms); });
const waitExit = async (p, ms) => { const t0 = now(); while (p._exit == null && now() - t0 < ms) await sleep(200); return p._exit != null; };
let ECON_N = 0;
const countDays = () => {
  if (EAR_OFF) return ECON_N;   // 귀 없는 판 — 첫 마감이 끝났음을 존 로그 `마을 econ day N:` 줄로 센다
 try { return fs.readFileSync(path.join(OUT, 'ear.bandit.jsonl'), 'utf8').split('\n').filter((l) => l.indexOf('"k":"day"') > 0).length; } catch (e) { return 0; } };


// ── 울타리 봇 한 마리(T1526 `t1526-rig.js` 의 `bot` · `walkSegment` · `fencePlace` 를 베낌 — 그 판 d60-han 둘째 마디 저장은 울타리가 선 채였다) ──
const WebSocket = (() => { try { return require('ws'); } catch (e) { return null; } })();
async function jget(u, ms) { try { const r = await fetch(u, { headers: { connection: 'close' }, signal: AbortSignal.timeout(ms || 8000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function villagesOf(z) {
  for (let i = 0; i < 300; i++) { const j = await jget(`http://localhost:${Z.ZONES[z].port}/startinfo`); if (j && j.ok && j.villages && j.villages.length) return j.villages.map((v) => ({ vid: v.vid, name: v.name, cx: v.cx, cy: v.cy })); await sleep(2000); }
  return null;
}
function bot(name, port) {
  return new Promise((res) => {
    const ws = new WebSocket(`ws://localhost:${port}/?username=&name=${encodeURIComponent(name)}&color=%23a0a0a0`);
    const B = { name, ws, welcome: false, pid: null, listeners: [], closed: false, pos: null, seq: 0 };
    ws.on('message', (d) => {
      let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
      if (m.type === 'welcome' && !B.welcome && !m.observer) { B.welcome = true; B.pid = m.pid != null ? m.pid : (m.you && m.you.pid); B.keep = setInterval(() => { try { ws.send(JSON.stringify({ type: 'input', seq: ++B.seq, vx: 0, vy: 0 })); } catch (e) { /* */ } }, 500); res(B); }
      if (m.type === 'tick' && Array.isArray(m.players)) for (const pp of m.players) if (pp.pid === B.pid && pp.x != null) { B.pos = { x: pp.x, y: pp.y }; break; }
      for (const f of B.listeners.slice()) f(m);
    });
    ws.on('error', () => res(B)); ws.on('close', () => { B.closed = true; clearInterval(B.keep); });
    setTimeout(() => res(B), 30000);
  });
}
const send = (B, m) => { try { B.ws.send(JSON.stringify(m)); } catch (e) { /* */ } };
const door = (v) => ({ x: v.cx * 32 + 16, y: v.cy * 32 + 16 });
let TER = null, CH = null;
function terr() { if (!TER) { TER = require(path.join(ROOT, 'server', 'terrain')); if (TER.setZonesMeta) TER.setZonesMeta(Z.ZONES); CH = require(path.join(ROOT, 'server', 'chunk')); } return TER; }
function blockedL(z, lx, ly) { const T = terr(), Zc = Z.ZONES[z]; if (lx < 0 || ly < 0 || lx >= Zc.zoneWidth || ly >= Zc.zoneHeight) return true; return !!(T.isWaterCellLocal(z, lx, ly) || T.isRockCellLocal(z, lx, ly)); }
function entsL(z, x0, y0, x1, y1) {
  terr(); const Zc = Z.ZONES[z], CS = CH.CHUNK_SIZE; let n = 0;
  for (let cy = Math.floor(y0 / CS); cy <= Math.floor(y1 / CS); cy++) for (let cx = Math.floor(x0 / CS); cx <= Math.floor(x1 / CS); cx++) {
    if (cx < 0 || cy < 0 || cx * CS >= Zc.zoneWidth || cy * CS >= Zc.zoneHeight) continue;
    let a = []; try { a = (CH.generateChunkResources(z, Zc.biome, cx, cy, CS, null, 0) || []).concat(CH.overflowInto(z, Zc.biome, cx, cy, CS, null, 0) || []); } catch (e) { /* */ }
    for (const e of a) if (e.x >= x0 && e.x <= x1 && e.y >= y0 && e.y <= y1) n++;
  }
  return n;
}
function cleanLine(z, ax, ay, bx, by, pad, V) {
  const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(L / 12));
  for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; for (let d = -pad; d <= pad; d += 16) if (blockedL(z, x + (Math.abs(by - ay) > Math.abs(bx - ax) ? d : 0), y + (Math.abs(by - ay) > Math.abs(bx - ax) ? 0 : d))) return false; }
  if (entsL(z, Math.min(ax, bx) - pad - 32, Math.min(ay, by) - pad - 32, Math.max(ax, bx) + pad + 32, Math.max(ay, by) + pad + 32)) return false;
  if (V) for (const v of V) { const d = door(v); if (Math.hypot(d.x - (ax + bx) / 2, d.y - (ay + by) / 2) < 420) return false; }
  return true;
}
function walkSegment(z, V, k) {
  for (let j = 0; j < V.length; j++) {
    const v = V[(k * 7 + 3 + j * 11) % V.length], d = door(v);
    for (let r = 520; r <= 2400; r += 160) for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2 + k, x = d.x + Math.cos(ang) * r, y = d.y + Math.sin(ang) * r;
      if (cleanLine(z, x, y, x + 320, y, 48, V)) return { x: Math.round(x), y: Math.round(y), len: 320, near: v.vid, j };
    }
  }
  return null;
}
async function teleport(B, x, y, tries) {
  for (let i = 0; i < (tries || 6); i++) { send(B, { type: 'teleport_debug', x: Math.round(x), y: Math.round(y) }); await sleep(600); if (B.pos && Math.hypot(B.pos.x - x, B.pos.y - y) < 64) return true; }
  return false;
}
async function fencePlace(B, z, V, seg) {
  const s = walkSegment(z, V, 9 + seg);
  if (!s) return { ok: false, err: 'no spot' };
  await teleport(B, s.x, s.y);
  send(B, { type: '__e2e_give', items: { item_fence: 3 } }); await sleep(400);
  let got = null;
  const f = (m) => { if (m.type === 'building_added' && m.building && m.building.type === 'fence' && !got) got = m.building; };
  B.listeners.push(f);
  for (const [dx, dy] of [[64, 0], [96, 0], [128, 0], [64, 64], [64, -64], [160, 0]]) {
    send(B, { type: 'place_building', itemType: 'item_fence', atX: s.x + dx, atY: s.y + dy, floor: 0 });
    for (let w = 0; w < 30 && !got; w++) await sleep(50);
    if (got) break;
  }
  B.listeners = B.listeners.filter((x) => x !== f);
  return { ok: !!got, id: got ? got.id : null, x: got ? got.x : null, y: got ? got.y : null, spot: s };
}

// ── 저장 앵커 읽기 + 시계 놓기 ──────────────────────────────────────────────────────
function anchorOf(dbFile) {
  const Database = require('better-sqlite3');
  const db = new Database(dbFile, { readonly: false });
  try {
    const row = db.prepare('SELECT data, day FROM world_meta WHERE zone = ?').get(zid);
    if (!row) return null;
    const M = JSON.parse(row.data);
    return { day: M.anchor && M.anchor.day, g: M.anchor && M.anchor.g, at: M.anchor && M.anchor.at, dayMs: M.anchor && M.anchor.dayMs, epoch: M.anchor && M.anchor.epoch, metaDay: row.day };
  } finally { try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (e) { /* */ } db.close(); }
}
function shiftFor(A, dayMs) {
  // 존이 뜨고 LEAD 초 뒤에 동쪽 끝 마을 창이 열리게 — 창 W_k = (k − F_EAST)·dayMs · 존 시계가 W_k − LEAD 에서 시작
  const sameClock = A && A.dayMs === dayMs && A.epoch === 0;
  let k = Math.ceil(((A ? A.at : now()) + LEAD * 1000 + 30000) / dayMs + F_EAST);
  if (sameClock) k = Math.max(k, A.g + JUMP + 1);
  else if (JUMP) throw new Error('jump 는 저장의 하루 길이와 같을 때만 뜻이 있다');
  const vSpawn = Math.round((k - F_EAST) * dayMs - LEAD * 1000);
  return { shift: vSpawn - now(), k, vSpawn, sameClock };
}

async function main() {
  const zdb = path.join(ST, 'w.db');
  const files = fs.readdirSync(SRC).filter((n) => /^w\.db(-wal|-shm)?$/.test(n));
  if (!files.includes('w.db')) { META.err = 'no w.db in ' + SRC; saveMeta(); return; }
  for (const n of files) fs.copyFileSync(path.join(SRC, n), path.join(ST, n));
  let A = null; try { A = anchorOf(zdb); } catch (e) { META.anchorErr = String(e.message || e); }
  META.anchor = A;
  const sh = shiftFor(A, META.dayMs); META.shift = sh; saveMeta();
  log(`저장 앵커 ${JSON.stringify(A)} · 시계 밀기 ${(sh.shift / 3600000).toFixed(3)}시간 · 같은 시계 ${sh.sameClock} · 점프 ${JUMP}`);
  const zenv = { PORT: String(Z.ZONES[zid].port), ZONE_ID: zid, DB_PATH: zdb, CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', E2E_GIVE: '1', ONB_ENABLE: '1', MEMBER_N: '3', T565_MAP_LIVE: '0',
    T1526_EAR: path.join(OUT, 'p-' + zid), T1551_OUT: path.join(OUT, 'pairs'), T1543_EAR: EAR_OFF ? '' : path.join(OUT, 'ear'), T1543_SHIFT_MS: String(sh.shift) };
  const pre = ['--max-old-space-size=6144', '--require', path.join(ROOT, 'scripts', 't1526-probe.js')];
  if (!EAR_OFF) pre.push('--require', path.join(ROOT, 'scripts', 't1543-ear.js'));
  pre.push('--require', path.join(ROOT, 'scripts', 't1543-clock.js'));
  pre.push('--require', path.join(ROOT, 'scripts', 't1551-pairs.js')); pre.push('--require', path.join(ROOT, 'scripts', 't1578b-gc.js')); pre.push('--require', path.join(ROOT, 'scripts', 't1578b-roads.js'));
  zenv.NODE_OPTIONS = pre.join(' ');
  const spawnAt = now();
  const zp = boot('zone', 'zone.js', zenv);
  const up = await waitLine(zp, /zone server up on/, 900000);
  META.spawn = spawnAt; META.up = up ? up.t : null;
  if (!up) { META.err = 'zone up'; saveMeta(); return; }
  META.bootMs = META.up - spawnAt; saveMeta();
  log(`존 떴다 · 부팅 ${META.bootMs}ms`);
  if (FENCE) {
    const V = await villagesOf(zid); META.villages = V ? V.length : 0;
    if (!WebSocket || !V) { META.err = 'fence: ws/villages'; saveMeta(); }
    else {
      const B = await bot('tb7', Z.ZONES[zid].port);
      META.fence = B.welcome ? await fencePlace(B, zid, V, 1) : { ok: false, err: 'no welcome' }; saveMeta();
      log(`울타리 ${JSON.stringify(META.fence)}`);
      await sleep(3000); try { clearInterval(B.keep); B.ws.close(); } catch (e) { /* */ }
    }
  }
  const tEnd = now() + CAP * 1000;
  let _wd = null;
  while (now() < tEnd && countDays() < NDAYS && zp._exit == null) {
    await sleep(1000);
    if (_wd == null && ARM === 'on') { try { if (/기다리던 쌍 다 섬/.test(fs.readFileSync(path.join(OUT, 'zlog-zone.txt'), 'utf8'))) _wd = countDays(); } catch (e) { /* */ } }
    if (_wd != null && countDays() >= _wd + DONE_PLUS) break;
  }
  META.doneAtDay = _wd;
  META.days = countDays(); META.waitedMs = now() - up.t; saveMeta();
  log(`도적 하루 ${META.days}/${NDAYS} · 기다림 ${META.waitedMs}ms`);
  await sleep(4000);
  const t0 = now(); META.stopAt = t0;
  try { zp.kill('SIGTERM'); } catch (e) { /* */ }
  const zx = await waitExit(zp, 150000); META.zoneExit = zp._exit; META.zoneStopMs = now() - t0;
  if (!zx) { META.err = 'zone did not exit'; try { zp.kill('SIGKILL'); } catch (e) { /* */ } }
  if (KEEP && !META.err) {
    const K = path.join(RAWD, 'save', 'd' + KEEP); fs.rmSync(K + '.tmp', { recursive: true, force: true }); fs.mkdirSync(path.join(K + '.tmp', 'ck'), { recursive: true });
    for (const n of fs.readdirSync(ST)) if (/^w\.db(-wal|-shm)?$/.test(n)) fs.copyFileSync(path.join(ST, n), path.join(K + '.tmp', 'ck', n));
    fs.rmSync(K, { recursive: true, force: true }); fs.renameSync(K + '.tmp', K); fs.writeFileSync(path.join(K, 'ck', 'READY'), String(now())); META.kept = K;
  }
  saveMeta();
}

(async () => {
  log(`T1543 판 · 팔 ${ARM} · 저장 ${SRC} · 점프 ${JUMP} · 하루 ${META.dayMs}ms`);
  const cap = setTimeout(() => { META.err = (META.err || '') + ' cap'; saveMeta(); for (const p of procs) { try { p.kill('SIGTERM'); } catch (e) { /* */ } } setTimeout(() => process.exit(3), 20000); }, (CAP + 900) * 1000);
  await main();
  clearTimeout(cap);
  META.ended = now(); saveMeta();
  fs.writeFileSync(path.join(OUT, 'rig.done'), String(now()));
  await sleep(500);
  process.exit(META.err ? 1 : 0);
})().catch((e) => { console.error(e); META.err = String(e && e.stack || e).slice(0, 400); saveMeta(); process.exit(1); });
