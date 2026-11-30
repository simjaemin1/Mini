#!/usr/bin/env node
'use strict';
// (@regress 없음 — 러너 밖 · 판 도구 · T1526 · 제품 코드 · 있던 스크립트 손 0)
// =============================================================================
// scripts/t1526-rig.js — 실시계 판 한 마디(≤ 38분): 중앙 + 존 하나 + ws 봇 여덟 [T1526 · 계측 카드]
//   `t1503-rig.js` 의 boot 모드(봇 · 걷기 · 요청 · 핑)를 베껴 고쳤다(그 파일 손 0). 다른 것:
//     · 시계 밀기 · 경계 맞추기 없음 — 벽시계 그대로(봇 · 존 · 귀가 같은 `Date.now()` 축 · 귀의 hrtime 은 `--cpu-prof` 축).
//     · 존 env = 제품 기본(도적 · 길 켬 — T1503 판의 `ENABLE_BANDITS=0` · `ENABLE_ROADS=0` 을 뺐다) + 하네스 문(`E2E_GIVE` · `ONB_ENABLE` · `MEMBER_N`) + 라이브 env `T565_MAP_LIVE=0`.
//       `VILLAGE_MAX` 는 안 준다(한반도 51 · 닛폰 36) · 하루 길이는 부르는 쪽 env `VILLAGE_DAY_MS`(60000 · 없으면 제품 기본 24분).
//     · 마디 판: DB(중앙 · 존)는 `T1526_STATE` 폴더에 — 그 폴더에 DB 가 있으면 저장에서 다시 뜬 세계(앞 마디가 SIGTERM 곱게 내림 = 종료 저장)다.
//       끝에 존 · 중앙에 SIGTERM → 존 종료 저장(T728) → 끝 표시. 끝 표시가 있는 마디는 판 스크립트가 건너뛴다.
//     · 봇 여덟: 걷기 셋(깨끗한 가로 길 · 틱 쪽지 사이 50 ms 넘는 틈마다 한 줄) + 요청 다섯(`/인출` · 기부 · 거래 · 채팅 · 마을 화면 번갈아 · 요청마다 한 줄 — ms = 서버가 처음 답한 때 · 마감 중 거절 알림도 답으로 · `refused` 표)
//       · 모두 250 ms 핑(40 ms 넘는 왕복만 한 줄 · 나머지는 수만). 봇 7 은 `T1526_FENCE`(예 `p@600,r@1500` = 봇 들어온 뒤 600초에 울타리 놓기 · 1500초에 허물기)를 한다.
//     · 존 귀 `t1526-probe.js` 를 맨 앞 `--require` 로(T1503 회부 13) · `T1526_PROF=1` 이면 존을 `--cpu-prof`(1 ms 샘플)로 띄운다(끝날 때 파일 하나).
//       `T1526_PROBE=0` = 귀도 샘플러도 없음(관찰기 무변 대조 — 그 판은 제품 `/perf` 의 틱 기록 · 루프 지연과 봇 쪽 수만 남는다).
//     · `/perf?reset=1` 를 5초마다 읽는다(제품 관측 — 33 ms 넘은 게임 틱 `events[kind=tick]` · 루프 지연 최대) — 귀가 있든 없든 같다.
//   env: T1526_OUT · T1526_STATE · T1526_ZONE(hanbando|nippon) · T1526_SECS(봇 도는 초) · T1526_CAP(마디 벽시계 상한 초 · 2280) · T1526_TAG · T1526_ARM · T1526_SEG · T1526_FENCE
// =============================================================================
if (require.main === module) require('./lib-port').hold(3010, 3020, 3021);   // [T1288] 제품 고정 포트(central 기본 · 한반도 · 닛폰) — 판은 이름공간 안이지만 린트 ⑯a 대로 쥔다
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const WebSocket = require('ws');
const ROOT = path.join(__dirname, '..');
const E = process.env;
const OUT = E.T1526_OUT || '/tmp/t1526rig'; fs.mkdirSync(OUT, { recursive: true });
const ST = E.T1526_STATE || path.join(OUT, 'state'); fs.mkdirSync(ST, { recursive: true });
const TAG = E.T1526_TAG || 'run', ARM = E.T1526_ARM || 'off', SEG = +(E.T1526_SEG || 1);
const Z = require(path.join(ROOT, 'server', 'zone-config'));
const ZONES = Z.ZONES;
const PROBE = E.T1526_PROBE !== '0', PROF = PROBE && E.T1526_PROF === '1';
const SECS = +(E.T1526_SECS || 2100), CAP = +(E.T1526_CAP || 2280);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const now = () => Date.now();
const procs = [];
const T00 = now();
const log = (s) => console.log(`[rig ${new Date().toISOString().slice(11, 19)}] ${s}`);
const put = (f, o) => { try { fs.appendFileSync(path.join(OUT, f), JSON.stringify(o) + '\n'); } catch (e) { /* */ } };
const META = { tag: TAG, arm: ARM, seg: SEG, probe: PROBE, prof: PROF, started: T00, dayMs: +(E.VILLAGE_DAY_MS || 1440000), knobs: { DIST_KEEP: E.T1503_DIST_KEEP || '', CLOSE_SLICE: E.T1503_CLOSE_SLICE || '', WAR_FIXTURE: E.WAR_FIXTURE || '' } };
const saveMeta = () => { try { fs.writeFileSync(path.join(OUT, 'meta.json'), JSON.stringify(META, null, 1)); } catch (e) { /* */ } };
process.on('exit', () => { for (const p of procs) { try { if (p._exit == null) p.kill('SIGKILL'); } catch (e) { /* */ } } });

// ── 서버 띄우기 ─────────────────────────────────────────────────────────────────────
const ZLOG = /T731\]|T1503\]|T728\]|마을 시뮬 준비|zone server up|central server up|econ day \d+:|전쟁 day|다리 완공|flush 완료|받음 — 상태|Error|오류|실패/;
function boot(name, file, env, pre) {
  const p = spawn(process.execPath, (pre || []).concat([path.join(ROOT, 'server', file)]), { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p._name = name; p._waiters = []; p._nlog = 0;
  let buf = '';
  const onData = (b) => {
    buf += String(b); let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      const t = now();
      if (ZLOG.test(line) && p._nlog < 40000) { p._nlog++; try { fs.appendFileSync(path.join(OUT, `zlog-${name}.txt`), `${t}\t${line.slice(0, 600)}\n`); } catch (e) { /* */ } }
      for (const w of p._waiters.slice()) if (w.re.test(line)) { w.res({ t, line }); p._waiters.splice(p._waiters.indexOf(w), 1); }
    }
  };
  p.stdout.on('data', onData); p.stderr.on('data', onData);
  p.on('exit', (c, sig) => { p._exit = c == null ? sig : c; p._exitAt = now(); for (const w of p._waiters.splice(0)) w.res(null); });
  procs.push(p); return p;
}
const waitLine = (p, re, ms) => new Promise((res) => { const w = { re, res }; p._waiters.push(w); setTimeout(() => { const i = p._waiters.indexOf(w); if (i >= 0) { p._waiters.splice(i, 1); res(null); } }, ms); });
const waitExit = async (p, ms) => { const t0 = now(); while (p._exit == null && now() - t0 < ms) await sleep(200); return p._exit != null; };
async function jget(u, ms) { try { const r = await fetch(u, { headers: { connection: 'close' }, signal: AbortSignal.timeout(ms || 8000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
async function villagesOf(z) {
  for (let i = 0; i < 300; i++) { const j = await jget(`http://localhost:${ZONES[z].port}/startinfo`); if (j && j.ok && j.villages && j.villages.length) return j.villages.map((v) => ({ vid: v.vid, name: v.name, cx: v.cx, cy: v.cy })); await sleep(2000); }
  return null;
}

// ── 봇 ────────────────────────────────────────────────────────────────────────
function bot(name, port, opt) {
  opt = opt || {};
  return new Promise((res) => {
    const ws = new WebSocket(`ws://localhost:${port}/?username=&name=${encodeURIComponent(name)}&color=%23a0a0a0`);
    const B = { name, ws, port, welcome: false, pid: null, notices: [], listeners: [], closed: false, byUs: false, pos: null, seq: 0, dir: 0, lastTick: 0, ticks: 0, gaps: opt.gaps };
    ws.on('message', (d) => {
      let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
      const t = now();
      if (m.type === 'welcome' && !B.welcome && !m.observer) {
        B.welcome = true; B.welAt = t; B.pid = m.pid != null ? m.pid : (m.you && m.you.pid);
        B.keep = setInterval(() => { if (!B.dir) { try { ws.send(JSON.stringify({ type: 'input', seq: ++B.seq, vx: 0, vy: 0 })); } catch (e) { /* */ } } }, 500);
        res(B);
      }
      if (m.type === 'tick') {
        if (B.lastTick && B.gaps && t - B.lastTick > 50) put('bots.jsonl', { k: 'gap', bot: B.i, at: t, ms: t - B.lastTick });
        B.lastTick = t; B.ticks++;
        if (Array.isArray(m.players)) for (const pp of m.players) if (pp.pid === B.pid && pp.x != null) { B.pos = { x: pp.x, y: pp.y }; break; }
      }
      if (m.type === 'notice') { B.notices.push({ t, text: String(m.text || '') }); if (B.notices.length > 200) B.notices.splice(0, 100); }
      for (const f of B.listeners.slice()) f(m, t);
    });
    ws.on('error', () => res(B));
    ws.on('close', () => { B.closed = true; B.closedAt = now(); clearInterval(B.keep); clearInterval(B.walkIv); });
    setTimeout(() => res(B), 30000);
  });
}
const send = (B, m) => { try { B.ws.send(JSON.stringify(m)); } catch (e) { /* */ } };
const bye = (B) => { if (!B) return; B.byUs = true; try { clearInterval(B.keep); clearInterval(B.walkIv); B.ws.close(); } catch (e) { /* */ } };
const door = (v) => ({ x: v.cx * 32 + 16, y: v.cy * 32 + 16 });
const closingText = (t) => /장부를 닫는 중/.test(t);
// 깨끗한 가로 길(물 · 바위 · 생성 개체 없음) — `t1503-rig` 와 같은 길
let TER = null, CH = null;
function terr() {
  if (!TER) { TER = require(path.join(ROOT, 'server', 'terrain')); if (TER.setZonesMeta) TER.setZonesMeta(ZONES); CH = require(path.join(ROOT, 'server', 'chunk')); }
  return TER;
}
function blockedL(z, lx, ly) { const T = terr(), Zc = ZONES[z]; if (lx < 0 || ly < 0 || lx >= Zc.zoneWidth || ly >= Zc.zoneHeight) return true; return !!(T.isWaterCellLocal(z, lx, ly) || T.isRockCellLocal(z, lx, ly)); }
function entsL(z, x0, y0, x1, y1) {
  terr(); const Zc = ZONES[z], CS = CH.CHUNK_SIZE; let n = 0;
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
function startWalk(B, vx, vy) { clearInterval(B.walkIv); B.dir = vx > 0 ? 1 : vx < 0 ? -1 : (vy ? 2 : 0); B.walkIv = setInterval(() => send(B, { type: 'input', seq: ++B.seq, vx, vy }), 33); }
function stopWalk(B) { clearInterval(B.walkIv); B.dir = 0; send(B, { type: 'input', seq: ++B.seq, vx: 0, vy: 0 }); }
async function teleport(B, x, y, tries) {
  for (let i = 0; i < (tries || 6); i++) { send(B, { type: 'teleport_debug', x: Math.round(x), y: Math.round(y) }); await sleep(600); if (B.pos && Math.hypot(B.pos.x - x, B.pos.y - y) < 64) return true; }
  return false;
}

// ── 울타리(봇 7) — 놓기 · 허물기(제품 문 `place_building` · `dismantle_building`) ──────────────
const FENCES = path.join(ST, 'fences.json');
const loadF = () => { try { return JSON.parse(fs.readFileSync(FENCES, 'utf8')); } catch (e) { return []; } };
async function fencePlace(B, z, V) {
  const s = walkSegment(z, V, 9 + SEG);
  if (!s) { put('bots.jsonl', { k: 'fence', act: 'place', at: now(), ok: false, err: 'no spot' }); return; }
  await teleport(B, s.x, s.y);
  send(B, { type: '__e2e_give', items: { item_fence: 3 } }); await sleep(400);
  let got = null;
  const f = (m) => { if (m.type === 'building_added' && m.building && m.building.type === 'fence' && !got) got = m.building; };
  B.listeners.push(f);
  const tries = [[64, 0], [96, 0], [128, 0], [64, 64], [64, -64], [160, 0]];
  let at = null;
  for (const [dx, dy] of tries) {
    at = now();
    send(B, { type: 'place_building', itemType: 'item_fence', atX: s.x + dx, atY: s.y + dy, floor: 0 });
    for (let w = 0; w < 30 && !got; w++) await sleep(50);
    if (got) break;
  }
  B.listeners = B.listeners.filter((x) => x !== f);
  const rec = { k: 'fence', act: 'place', at, ok: !!got, id: got ? got.id : null, x: got ? got.x : null, y: got ? got.y : null, notices: B.notices.slice(-2).map((n) => n.text.slice(0, 40)) };
  put('bots.jsonl', rec);
  if (got) { const F = loadF(); F.push({ id: got.id, x: got.x, y: got.y, tag: TAG, at }); fs.writeFileSync(FENCES, JSON.stringify(F)); }
}
async function fenceRaze(B) {
  const F = loadF(); const fe = F.find((x) => !x.razed);
  if (!fe) { put('bots.jsonl', { k: 'fence', act: 'raze', at: now(), ok: false, err: 'none' }); return; }
  await teleport(B, fe.x - 48, fe.y);
  let gone = false;
  const f = (m) => { if (m && (m.type === 'building_removed' || m.type === 'building_dismantled') && (m.id === fe.id || m.buildingId === fe.id)) gone = true; };
  B.listeners.push(f);
  const at = now();
  send(B, { type: 'dismantle_building', buildingId: fe.id });
  for (let w = 0; w < 40 && !gone; w++) await sleep(50);
  B.listeners = B.listeners.filter((x) => x !== f);
  put('bots.jsonl', { k: 'fence', act: 'raze', at, ok: gone, id: fe.id, notices: B.notices.slice(-2).map((n) => n.text.slice(0, 40)) });
  fe.razed = at; fs.writeFileSync(FENCES, JSON.stringify(F));
}

// ── 한 마디 ────────────────────────────────────────────────────────────────────
async function main() {
  const z = E.T1526_ZONE || 'hanbando';
  const zdb = path.join(ST, `z-${z}.db`), cdb = path.join(ST, 'c.db');
  const resumed = fs.existsSync(zdb);
  Object.assign(META, { zone: z, resumed, secs: SECS, cap: CAP }); saveMeta();
  const central = boot('central', 'central.js', { PORT: '3010', DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: z });
  const cu = await waitLine(central, /central server up on/, 60000);
  if (!cu) { META.err = 'central'; saveMeta(); return; }
  const zenv = { PORT: String(ZONES[z].port), ZONE_ID: z, DB_PATH: zdb, CENTRAL_URL: 'http://localhost:3010', PUBLIC_HOST: 'localhost', E2E_GIVE: '1', ONB_ENABLE: '1', MEMBER_N: '3', T565_MAP_LIVE: '0' };
  if (PROBE) { zenv.NODE_OPTIONS = `--require ${path.join(ROOT, 'scripts', 't1526-probe.js')}`; zenv.T1526_EAR = path.join(OUT, `p-${z}`); }   // ★맨 앞(맨 안) 귀 — T1503 회부 13
  else zenv.NODE_OPTIONS = '';
  const pre = PROF ? ['--cpu-prof', `--cpu-prof-dir=${path.join(OUT, 'prof')}`, '--cpu-prof-interval', '1000'] : [];
  const spawnAt = now();
  const zp = boot(z, 'zone.js', zenv, pre);
  const wSim = waitLine(zp, /마을 시뮬 준비/, 900000), wUp = waitLine(zp, /zone server up on/, 900000);
  const up = await wUp; META.spawn = spawnAt; META.up = up ? up.t : null;
  if (!up) { META.err = 'zone up'; saveMeta(); return; }
  const sim = await Promise.race([wSim, sleep(5000).then(() => null)]); META.simReady = sim ? sim.t : null;
  META.bootMs = (META.simReady || META.up) - spawnAt; saveMeta();
  log(`존 ${z} 떴다 · 부팅 ${META.bootMs}ms · ${resumed ? '저장에서 다시 뜸' : '갓 뜬 세계'} · 마디 ${SEG}`);
  const V = await villagesOf(z); META.villages = V ? V.length : 0; saveMeta();
  if (!V) { META.err = 'villages'; saveMeta(); return; }
  // /perf 5초마다(제품 관측 — 귀와 무관 · 모든 판 같다)
  const stopRef = { stop: false };
  (async () => {
    const seen = new Set(); let lastKey = '';
    while (!stopRef.stop) {
      const t0 = now(); const j = await jget(`http://localhost:${ZONES[z].port}/perf?reset=1`, 15000);
      if (j) {
        const ticks = (j.events || []).filter((e) => e.kind === 'tick' && !seen.has(e.t + ':' + e.ms)).map((e) => { seen.add(e.t + ':' + e.ms); return [e.t, e.ms]; });
        const L = j.econTick && j.econTick.last;
        const lk = L ? `${L.day}:${L.at}` : '';
        put('perf.jsonl', { at: t0, rt: now() - t0, loop: j.loop || null, ticks, last: lk !== lastKey && L ? { day: L.day, at: L.at, wall: L.wall, total: L.total, frameMax: L.frameMax, maxChunk: L.maxChunk } : undefined });
        lastKey = lk;
      }
      await sleep(5000);
    }
  })();
  // 봇 여덟
  const NB = 8, NW = 3;
  const bots = [];
  for (let i = 0; i < NB; i++) { const B = await bot(`tb${i}`, ZONES[z].port, { gaps: i < NW }); B.i = i; bots.push(B); await sleep(120); }
  META.botsIn = bots.filter((b) => b.welcome).length; META.botsAt = now(); saveMeta();
  log(`봇 ${META.botsIn}/${NB}`);
  const tEnd = Math.min(now() + SECS * 1000, T00 + CAP * 1000 - 150000);
  META.tEndPlan = tEnd; saveMeta();
  const reqTypes = ['withdraw', 'donate', 'trade', 'chat', 'view'];
  const FPLAN = String(E.T1526_FENCE || '').split(',').map((x) => /^([pr])@(\d+)$/.exec(x.trim())).filter(Boolean).map((m) => ({ act: m[1], at: META.botsAt + (+m[2]) * 1000, done: false }));
  const runReq = async (B, i) => {
    const v = V[(i * 5 + 1) % V.length]; const d = door(v);
    await teleport(B, d.x, d.y);
    send(B, { type: '__e2e_give', items: { wood: 400 } });
    await sleep(rnd(300, 900));
    let k = i;
    while (!B.closed && now() < tEnd) {
      if (i === 7) for (const F of FPLAN) if (!F.done && now() >= F.at) { F.done = true; if (F.act === 'p') await fencePlace(B, z, V); else await fenceRaze(B); await teleport(B, d.x, d.y); }
      const type = reqTypes[k++ % reqTypes.length];
      const sent = now(); let reply = null, closingAt = null;
      const f = (m, t) => {
        if (reply != null) return;
        if (m.type === 'notice' && closingText(String(m.text || ''))) { if (closingAt == null) closingAt = t; return; }
        if ((type === 'withdraw' || type === 'donate') && m.type === 'notice') reply = t;
        else if (type === 'trade' && (m.type === 'village_trade' || m.type === 'notice')) reply = t;
        else if (type === 'view' && (m.type === 'village_view' || m.type === 'notice')) reply = t;
        else if (type === 'chat' && m.type === 'chat' && m.pid === B.pid) reply = t;
      };
      B.listeners.push(f);
      if (type === 'withdraw') send(B, { type: 'chat', text: '/인출' });
      else if (type === 'donate') send(B, { type: 'village_donate', vid: v.vid, want: { wood: 1 } });
      else if (type === 'trade') send(B, { type: 'village_trade', vid: v.vid });
      else if (type === 'view') send(B, { type: 'village_view', vid: v.vid });
      else send(B, { type: 'chat', text: `안녕 ${k}` });
      while (reply == null && now() - sent < 90000 && !B.closed && !(closingAt != null && now() - closingAt > 3000)) await sleep(10);
      B.listeners = B.listeners.filter((x) => x !== f);
      // ms = 서버가 처음 답한 때(진짜 답 · 없으면 "장부를 닫는 중" 거절 알림) · refused = 진짜 답 없이 마감 거절만(3초 더 기다림)
      put('bots.jsonl', { k: 'req', bot: i, type, at: sent, ms: reply != null ? reply - sent : (closingAt != null ? closingAt - sent : null), closing: closingAt != null, refused: reply == null && closingAt != null });
      if (type === 'view') send(B, { type: 'village_view_close' });
      await sleep(rnd(400, 900));
    }
  };
  const runWalk = async (B, i) => {
    const s = walkSegment(z, V, i);
    if (!s) { put('bots.jsonl', { k: 'walkseg', bot: i, err: 'no segment' }); return; }
    const ok = await teleport(B, s.x, s.y);
    put('bots.jsonl', { k: 'walkseg', bot: i, seg: s, ok });
    await sleep(800);
    let dir = 1;
    while (!B.closed && now() < tEnd) {
      startWalk(B, dir, 0);
      const t0 = now(); while (now() - t0 < 4000 && !B.closed) await sleep(50);
      dir = -dir;
    }
    stopWalk(B);
  };
  const runPing = async (B, i) => {
    let n = 0, sum = 0, mx = 0, lost = 0;
    while (!B.closed && now() < tEnd) {
      const sent = now(); let got = null;
      const f = (m, t) => { if (m.type === 'pong' && got == null) got = t; };
      B.listeners.push(f); send(B, { type: 'ping', t: Date.now() });
      while (got == null && now() - sent < 60000 && !B.closed) await sleep(10);
      B.listeners = B.listeners.filter((x) => x !== f);
      if (got == null) lost++; else { const ms = got - sent; n++; sum += ms; if (ms > mx) mx = ms; if (ms > 40) put('bots.jsonl', { k: 'ping', bot: i, at: sent, ms }); }
      await sleep(250);
    }
    put('bots.jsonl', { k: 'pings', bot: i, n, sum, max: mx, lost });
  };
  await Promise.all([...bots.map((B, i) => (i < NW ? runWalk(B, i) : runReq(B, i))), ...bots.map((B, i) => runPing(B, i))]);
  for (const [i, B] of bots.entries()) put('bots.jsonl', { k: 'bot', bot: i, walker: i < NW, welcome: B.welcome, closed: B.closed && !B.byUs, ticks: B.ticks });
  await sleep(6000); stopRef.stop = true;
  bots.forEach(bye);
  await sleep(1500);
  // 곱게 내림 — 존 종료 저장 → 중앙
  const t0 = now(); META.stopAt = t0; saveMeta();
  try { zp.kill('SIGTERM'); } catch (e) { /* */ }
  const zx = await waitExit(zp, 150000); META.zoneExit = zp._exit; META.zoneStopMs = now() - t0;
  if (!zx) { META.err = 'zone did not exit'; try { zp.kill('SIGKILL'); } catch (e) { /* */ } }
  try { central.kill('SIGTERM'); } catch (e) { /* */ }
  await waitExit(central, 20000);
  META.centralExit = central._exit;
  saveMeta();
}

(async () => {
  log(`T1526 마디 · 팔 ${ARM} · 귀 ${PROBE ? '있음' : '없음'} · 샘플러 ${PROF ? '있음' : '없음'}`);
  const cap = setTimeout(() => { META.err = (META.err || '') + ' cap'; saveMeta(); for (const p of procs) { try { p.kill('SIGTERM'); } catch (e) { /* */ } } setTimeout(() => process.exit(3), 20000); }, CAP * 1000);
  await main();
  clearTimeout(cap);
  META.ended = now(); saveMeta();
  fs.writeFileSync(path.join(OUT, 'rig.done'), String(now()));
  await sleep(500);
  process.exit(0);
})().catch((e) => { console.error(e); META.err = String(e && e.stack || e).slice(0, 400); saveMeta(); process.exit(1); });
