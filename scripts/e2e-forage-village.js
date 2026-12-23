#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly B   ← 야간 **세 밤** 분할(T238 · 소요로 균등) · `run-regress.sh --list "nightly B"`
// === scripts/e2e-forage-village.js — 옛 채집 사막 마을에서 **걸어서** 첫 도끼까지 ============
//
// ★[재민 확정 2026-08-29] 감사 표가 51/51 이 됐다고 끝이 아니다 — 이 레포가 배치마다 배운 것은
//   **표는 멀쩡한데 화면에서 도달 못 하는 층이 하나 더 있다**는 것이다.
//   그래서 **옛 사막 마을 하나**(기본 농촌10 — 수리 전 잔가지 0 · 자갈 0 · 풀 0 · 식수 960px 밖,
//   51곳 중 가장 순수한 사막)에 진짜 Chromium 을 떨어뜨리고 **직접 걸어서** 밟는다:
//     마을 중심 → 걸어서 세 재료 채집 → 조잡한 돌도끼 자작 → 둠벙에서 물 마시기.
//
// ★★거리로 적는다(족보 60) — "몇 초 걸었다"가 아니라 "마을 중심에서 몇 px 안이었다".
//   걸음 배율은 짐 무게·신체로 바뀐다. 감사 기준도 **거리**(960px)지 초가 아니다.
//   실제 소요 시간은 **재되, 판정하지 않는다**(기계·경로 의존).
//
// ★자리는 정본에게 묻는다 — 지형은 `server/forage.js`, 개체는 `server/chunk.js`,
//   개체가 무엇을 주는지는 `zone.__testBind().lootOfResource`. 하네스가 규칙을 다시 짜지 않는다.
//
// ★★[T2356 2026-12-23] 판 둘 — 산딸기 철(판정 130 · 132 · land1203 켬 기본)에 따라 풀이 나는 자리가 다르다. 날은 `__e2e_clock` 으로 못 박는다
//   (종전엔 하루 0.5초 판이라 재는 동안에도 달이 흘러 철이 판마다 달랐다):
//     철 밖(3월 11일) — 덤불은 잔가지만 준다. 잔가지 · 자갈은 종전 그대로 960px 안, 풀은 「지금 할 일」 칸 글("걸어서 닿는 갈대 물가는 ○으로 n걸음입니다")만 보고
//       키보드로 갈대 물가까지 걸어가 [E]. 걸음 한도 = T2334 표의 그 마을 걸음 × 여유(`REED_SLACK`).
//     철 안(6월 15일) — 종전 뜻 그대로: 세 재료가 다 960px 안.
//   `T2261_BERRY_SEASON=0`(끔)이면 두 판 다 철 안과 같다(철이 있나 · 지금 달이 철인가는 화면이 받은 값 `uiCfg.berryMo` 로 가른다 — 하네스 상수 0).
//
// 실행: node scripts/e2e-forage-village.js [--village 농촌10] [--season out|in|both] [--headed]
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)
const argv = process.argv.slice(2);
const val = (f, d) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : d; };
const VILNAME = val('--village', '농촌10');
const HEADED = argv.includes('--headed');
const SEASON = val('--season', 'both');
const ARMS = [{ key: 'out', ko: '철 밖(3월)', day: 10 }, { key: 'in', ko: '철 안(6월)', day: 106 }].filter((a) => SEASON === 'both' || SEASON === a.key);   // [T2356] 날 = 달력 1년 3월 11일 · 6월 15일
if (!ARMS.length) { console.error('--season out|in|both'); process.exit(2); }
//   [T2356] 마을 가운데 → 가장 가까운 갈대 물가 걸음 = T2334 표(`계측/T2334_2026-12-22/갈대표.md` · 서버 길 찾기 칸 수). 표에 없는 마을(--village)은 가장 먼 광산1 값.
const REED_STEPS = { 농촌10: 363 }[VILNAME] || 424;
//   여유 — 다리는 마을 가운데가 아니라 앞 재료를 주운 자리(960px = 30걸음 안)에서 시작하고 · 칸 글은 여덟 쪽 낱말이라 곧은 길보다 톱니로 걷는다
const REED_SLACK = 1.35, REED_CAP = Math.round(REED_STEPS * REED_SLACK);

const ROOT = path.join(__dirname, '..');
const SHOTS = '/tmp/e2e-forage-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const CPORT = 3010, ZPORT = 3020;
const dbs = (arm) => ({ CDB: `/tmp/e2e-fv-central-${process.pid}-${arm}.db`, ZDB: `/tmp/e2e-fv-zone-${process.pid}-${arm}.db` });
const wipe = (D) => { for (const f of [D.CDB, D.ZDB]) for (const x of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + x); } catch (e) {} } };

let pass = 0, fail = 0;
const shots = [];
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (b) => { const s = String(b); if (/up on|시딩 완료/.test(s)) process.stdout.write(`  [${name}] ${s.trim().slice(0, 90)}\n`); });
  p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
//   [T2356] 판 사이 — 아이 둘이 실제로 끝난 뒤에 다음 판을 띄운다(포트를 쥔 채면 새 판이 죽는다)
async function downAll() {
  const ps = procs; procs = [];
  for (const p of ps) { try { p.kill('SIGKILL'); } catch (e) {} }
  for (const p of ps) if (p.exitCode === null && p.signalCode === null) await new Promise((r) => { p.once('exit', r); setTimeout(r, 5000); });
}

// ── 자리 찾기 — 전부 정본에게 ───────────────────────────────────────────────
// ★[T1240] 빈손 판의 재료 자리는 **맨손이 캐는 자리**만 — T1065(`fd4d7c61` · 11-02) 도구 문 켬(기본)부터 나무 개체는 맨손 E 가 안 벤다(벌목 문 · 바위 곁 자갈은 맨손 — 표의 힌트).
//   그 전에 태어난 이 판은 가장 가까운 잔가지 자리로 나무(141px)를 골라 +0 이었다(보충 줍기는 다른 자리에서 채웠다). 술어는 서버 정본 글자를 그대로 읽는다(사본 0).
const _ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const _gateM = _ZSRC.match(/const _t1065ResKind = (\(r\) => \{[^\n]*\});/);
const gateKind = _gateM ? new Function('return ' + _gateM[1])() : null;
const GATE_ON = process.env.T1065_TOOL_GATE !== '0';
function plan() {
  process.env.ZONE_ID = process.env.ZONE_ID || 'hanbando';
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
  const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const F = require(path.join(ROOT, 'server', 'forage'));
  const CH = require(path.join(ROOT, 'server', 'chunk'));
  const v = (T.getZoneVillages('hanbando') || []).find((a) => a.name === VILNAME);
  if (!v) throw new Error(`마을 ${VILNAME} 없음`);
  const ctx = { forestMult: (x, y) => T.getForestMultiplier('hanbando', x, y),
                isRock: (x, y) => T.isRockCellLocal('hanbando', x, y),
                isWater: (x, y) => T.isWaterCellLocal('hanbando', x, y) };
  // 개체가 무엇을 주는지 — zone 정본(조용한 적재)
  const _l = console.log, _w = console.warn, _e = console.error;
  process.env.PORT = String(require('./lib-port').port(36800)); process.env.DB_PATH = `/tmp/e2e-fv-inproc-${process.pid}.db`;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const lootOf = require(path.join(ROOT, 'server', 'zone.js')).__testBind().lootOfResource;
  console.log = _l; console.warn = _w; console.error = _e;

  const R = 960, CS = CH.CHUNK_SIZE;
  // ★자리를 **여럿** 모은다 — 파괴형 채집(덤불·나무·바위)은 한 번 캐면 사라진다.
  //   한 자리만 잡아 두면 "재료 하나 더"가 영영 안 온다(1차 실행이 fiber 1/2 로 그렇게 멈췄다).
  const cand = { twig: [], pebble: [], fiber: [] }, pool = { d: Infinity, x: 0, y: 0 };
  const put = (k, x, y, how) => { const d = Math.hypot(x - v.x, y - v.y); if (d <= R) cand[k].push({ x, y, d, how }); };
  for (let cy = Math.floor((v.y - R) / CS); cy <= Math.floor((v.y + R) / CS); cy++)
    for (let cx = Math.floor((v.x - R) / CS); cx <= Math.floor((v.x + R) / CS); cx++)
      for (const e of (CH.generateChunkResources('hanbando', ZONES.hanbando.biome, cx, cy, CS, null) || [])) {
        if (e.type === 'water_pool') { const d = Math.hypot(e.x - v.x, e.y - v.y);
          if (d <= R && d < pool.d) { pool.d = d; pool.x = e.x; pool.y = e.y; } continue; }
        //   ★[T1240] 벌목 문(나무 · 묘목 — T1065)에 걸린 개체는 맨손 자리가 아니다(맨손 E = 그 자리 줍기 · 이 마을 나무 곁엔 잔가지 0 — 첫 판 +0).
        //     채석 문(바위)은 남긴다 — 서버 표가 「자갈은 바위 곁에서 맨손으로 주울 수 있습니다」(T1065_NEED.quarry.hint)고 하고 실제로 +1 이다.
        if (GATE_ON && gateKind({ type: e.type }) === 'chop') continue;
        const l = lootOf({ type: e.type, r: e.r });
        for (const k of ['twig', 'pebble', 'fiber']) if ((l[k] || 0) > 0) put(k, e.x, e.y, `${e.type} 개체`);
      }
  for (let dy = -R; dy <= R; dy += 32) for (let dx = -R; dx <= R; dx += 32) {
    if (Math.hypot(dx, dy) > R) continue;
    const x = v.x + dx, y = v.y + dy;
    if (ctx.isWater(x, y) || ctx.isRock(x, y)) continue;
    const s = F.sourceAt(x, y, ctx);
    if (s) put(s.kind, x, y, `지형(${s.where})`);
  }
  const ZM = ZONES.hanbando;
  const best = {};
  for (const k of ['twig', 'pebble', 'fiber']) {
    cand[k].sort((a, b) => a.d - b.d);
    // 같은 자리 중복 제거(개체와 지형이 겹칠 수 있다)
    const seen = [];
    cand[k] = cand[k].filter((c) => { if (seen.some((s2) => Math.hypot(s2.x - c.x, s2.y - c.y) < 40)) return false; seen.push(c); return true; }).slice(0, 8);
    best[k] = cand[k][0] || null;
  }
  return { v, best, cand, pool, WOX: ZM.worldOffsetX || 0, WOY: ZM.worldOffsetY || 0 };
}

async function arm(A, P) {
  const { v, best, cand, pool, WOX, WOY } = P;
  const D = dbs(A.key), CDB = D.CDB, ZDB = D.ZDB; wipe(D);
  console.log(`\n── ${A.ko} 판 ──`);
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_VILLAGES: '1', VILLAGE_DAY_MS: '1440000', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1' });
  //   ★[T2356] 종전 판은 위 `plan()` 이 제 env 에 적은 `ENABLE_VILLAGES=0` 이 존으로 새어 마을이 하나도 안 선 빈 들이라 「지금 할 일」 칸이 비었다 — 온 마을을 세우고(존 설정 그대로) 이 마을을 골라 들어간다. 하루 24분(라이브) — 재는 동안 마을 사람이 둘레를 비우지 않게.
  // ★★[T355 2026-09-22] 존 기동도 **아이의 입**으로 듣는다(정본 `fixture-boot.waitUp` · T344·T349).
  //   포트 응답은 증인이 아니다 — 앞 판 존이 포트를 쥔 채면 새 존은 `EADDRINUSE` 로 죽고 폴링은
  //   **앞 판의 존**에게 200 을 받는다. 존은 하네스마다 **세계가 다르므로**(다른 DB·다른 래퍼)
  //   남의 존에 붙으면 세계가 통째로 바뀐 채로 재게 된다 — central 보다 더 나쁘다.
  //   ⚠실측(이 카드 · 3판): 존 기동은 **78.8~83.1초**가 걸리고 아이의 입과 1초 폴링의 차는
  //     **177~306ms** 뿐이다 — central 때처럼 "우연히 벌어 주던 1초"가 **여기엔 없다**(재는 값 무변).
  //   ⚠듣기는 **띄운 그 틱에** 시작한다(T349 ⑧ 함정) — `await` 만 아래로 내린다.
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  const _seedP = FB.waitUp(_zone, /마을 시딩 완료/, { name: 'zone', capMs: 300000 });   // ★[T2356] 마을이 서야 시작 마을을 고르고 칸이 말한다
  const _up = await _upP;
  ok(_up.ok, 'central 기동', _up.ok ? `${_up.ms}ms · 아이가 제 입으로 말했다` : _up.why);
  ok(await (await _zp).ok, 'zone 기동');
  const seeded = await _seedP;
  ok(seeded.ok, '마을 시딩 완료', seeded.ok ? '' : seeded.why);
  //   ★[T2356] 날을 못 박는다 — 화면이 들어오기 **전에**(달력은 welcome · 날 바뀜에만 실린다) 심부름 손님 하나가 붙어 `__e2e_clock` 을 보내고 나간다.
  await new Promise((res, rej) => {
    const WebSocket = require('ws'), q = new URLSearchParams({ username: 'fvclock', password: 'pw-fvclock', name: 'fvclock', color: '#5a9ae0' });
    const ws = new WebSocket(`ws://localhost:${ZPORT}/?${q}`), to = setTimeout(() => rej(new Error('시계 심부름 시간초과')), 90000);
    ws.on('message', (raw) => { let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome') ws.send(JSON.stringify({ type: '__e2e_clock', day: A.day, night: false }));
      if (m.type === 'notice' && /시계 세움/.test(m.text || '')) { clearTimeout(to); ws.close(); res(); } });
    ws.on('error', rej);
  });

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: !HEADED, executablePath: require('playwright').chromium.executablePath() });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  const snap = async (n) => { const f = path.join(SHOTS, `${A.key}-${n}.png`); await page.screenshot({ path: f }); shots.push(f); return f; };
  const inv = () => page.evaluate(() => window.__getInv());
  const me = () => page.evaluate(() => window.__getMyAbs());

  await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500);
  // ★[T84] 로비 버튼은 글자가 아니라 **id**(`#enter`) 로 집는다 — 라벨이 바뀌어도 안 죽는다.
  //   ★[T2356] 시작 마을로 이 마을을 고른다(로비 `__onbPick` = 목록에서 누르는 그 함수)
  let picked = false;
  for (let i = 0; i < 40 && !picked; i++) { picked = await page.evaluate((nm) => { const r = ((typeof onbInfo !== 'undefined' && onbInfo && onbInfo.villages) || []).find((x) => x.name === nm); return !!r && window.__onbPick(r.vid) === r.vid; }, VILNAME).catch(() => false); if (!picked) await sleep(500); }
  ok(picked, `시작 마을로 ${VILNAME} 을 골랐다`);
  const enter = await page.$('#enter');
  if (enter) await enter.click();
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  await sleep(2000);
  ok(!!(await me()), '존 입장 — 내 좌표 수신');

  // ⚠좌표계: `teleport_debug` 는 **존 로컬**, `__getMyAbs()` 는 **월드 절대**(족보 64).
  const warp = async (x, y, tol = 200) => {
    let cur = null;
    for (let i = 0; i < 20; i++) {
      await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
      await sleep(800);
      // ★[핫픽스 2026-08-31 · 족보 ㊹] 도착은 **서버 권위**로 — 예측은 재접속 뒤 낡을 수 있다.
      cur = (await page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null))) || (await me());
      if (cur && Math.hypot(cur.x - (x + WOX), cur.y - (y + WOY)) <= tol) return cur;
    }
    return cur;
  };
  // ★★진짜 걷는다 — **키보드로**. 도착은 **거리**로 판정한다(족보 60).
  //   ⚠⚠[2026-08-29 B-3 귀속] 1·2차 실장은 `__sendPrimary({type:'input'})` 를 손으로 쏘았다.
  //     그건 **클라 자기 루프와 싸운다** — 클라는 키가 안 눌린 동안 33ms마다 **정지 입력**을
  //     보내기 때문에(`if (!moving && now-lastInputSentAt>33) sendStepInput(seq,0,0)`),
  //     내 입력과 정지 입력이 번갈아 들어가 **절반 속도**로 걷거나(30px/s) 아예 안 걸었다(0px/s).
  //     ⇒ 탐침으로 갈랐다: **키보드로 걸으면 65.1px/s = 정본 64 의 102%**(빈손 배율 1.0 · rAF 47fps).
  //     즉 "실측 걸음이 정본의 47%"는 **세계의 사실이 아니라 계측기의 사실**이었다.
  //     감사 기준 960px = 도보 15초는 **그대로 맞다.**
  const KEY = { E: 'KeyD', W: 'KeyA', S: 'KeyS', N: 'KeyW' };
  let _held = new Set();
  const setKeys = async (want) => {
    for (const k of [..._held]) if (!want.has(k)) { await page.keyboard.up(k); _held.delete(k); }
    for (const k of want) if (!_held.has(k)) { await page.keyboard.down(k); _held.add(k); }
  };
  const walkTo = async (x, y, capMs = 60000) => {
    const t0 = Date.now();
    const tx = x + WOX, ty = y + WOY;
    let cur = await me(), start = cur, left = Infinity;
    let ck = { t: Date.now(), x: cur ? cur.x : 0, y: cur ? cur.y : 0 }, jam = 0;   // ★[T2356] 집 · 울타리에 막혀 2초에 16px 도 못 갔으면 옆으로 비켜선다(번갈아 · 점점 길게) — 사람이 벽을 돌아가는 몫
    while (Date.now() - t0 < capMs) {
      cur = await me();
      if (!cur) break;
      const dx = tx - cur.x, dy = ty - cur.y;
      left = Math.hypot(dx, dy);
      if (left <= 40) break;
      const want = new Set();
      if (dx > 12) want.add(KEY.E); else if (dx < -12) want.add(KEY.W);
      if (dy > 12) want.add(KEY.S); else if (dy < -12) want.add(KEY.N);
      if (Date.now() - ck.t > 2000) {
        if (Math.hypot(cur.x - ck.x, cur.y - ck.y) < 16) {
          jam++;
          const side = Math.abs(dx) > Math.abs(dy) ? [KEY.N, KEY.S] : [KEY.E, KEY.W];
          await setKeys(new Set([side[jam % 2]])); await sleep(700 * Math.min(6, jam));
          cur = await me();
        }
        ck = { t: Date.now(), x: cur.x, y: cur.y }; continue;
      }
      await setKeys(want);
      await sleep(180);
    }
    await setKeys(new Set());
    await sleep(400);
    cur = await me();
    left = cur ? Math.hypot(cur.x - tx, cur.y - ty) : Infinity;
    const straight = start && cur ? Math.hypot(cur.x - start.x, cur.y - start.y) : 0;
    return { sec: (Date.now() - t0) / 1000, left, moved: straight };
  };

  //   ★[T2356] 선 자리 = 게임이 새 손님을 내려놓은 자리 그대로(마을 한복판은 회관 벽 안이라 걸어 나올 수 없다). 재료 거리는 종전대로 마을 중심에서 잰다.
  const arr = await me(), START = { x: arr.x - WOX, y: arr.y - WOY };
  const home = Math.hypot(START.x - v.x, START.y - v.y);
  ok(home <= 1920, `도착 자리가 ${VILNAME} 곁이다`, `마을 중심에서 ${Math.round(home)}px`);
  //   ★[T2356] 철이 있나 · 지금 철 밖인가 = 화면이 받은 값(welcome `berryMo` · 서버 달력). 받은 덤불의 철 칸(`bsOff`)이 그 말과 맞을 때까지 기다린다(달이 바뀐 방송).
  const season = () => page.evaluate(() => {
    const mo = (typeof uiCfg !== 'undefined' && uiCfg && uiCfg.berryMo) || null, m = (typeof myCalendar !== 'undefined' && myCalendar) ? myCalendar.month : null;
    const c = conns.get(primaryZoneId); let n = 0, off = 0; for (const r of c.resources.values()) if (r && r.type === 'berry_bush') { n++; if (r.bsOff) off++; }
    return { mo, m, n, off, out: !!(mo && m != null && mo.indexOf(m) < 0) };
  });
  const wantMonth = require(path.join(ROOT, 'server', 'events')).calendarOf(A.day).month;
  let sea = await season();
  for (let i = 0; i < 40 && !(sea.m === wantMonth && sea.n > 0 && (sea.out ? sea.off === sea.n : sea.off === 0)); i++) { await sleep(500); sea = await season(); }
  ok(sea.m === wantMonth && sea.n > 0 && (sea.out ? sea.off === sea.n : sea.off === 0), `★전제 — 날이 ${A.ko}에 섰고 덤불이 그 철이다`,
    `${sea.m}월 · 덤불 ${sea.n} · 철 밖 ${sea.off} · 산딸기 철 ${sea.mo ? sea.mo.join(',') + '월' : '없음(끔)'}`);
  const OUT = sea.out;
  const inv0 = await inv();
  const sum0 = Object.entries(inv0 || {}).filter(([k]) => !['floor', 'tribe_id', 'sim', 'kind'].includes(k))
    .reduce((n, [, x]) => n + (Number(x) || 0), 0);
  ok(sum0 === 0, `★★① ${VILNAME} 에 **빈손으로** 섰다`, `합계 ${sum0}`);
  await snap('fv-01-center');

  // ── ② 걸어서 세 재료 ───────────────────────────────────────────────────────
  //   ★[T2356] 철 밖 풀 — 「지금 할 일」 칸의 글만 읽고 키보드로 걷는다(서버 답 · 자리 좌표를 하네스가 안 읽는다). 칸이 "○으로 n걸음"이면 그 쪽 키 · "여기가 갈대 물가"면 [E].
  const cellTxt = () => page.evaluate(() => { const e = document.getElementById('onbNext'), g = document.getElementById('onbNextGuide'); return e && g && !e.classList.contains('hidden') ? g.innerText.replace(/\s+/g, ' ').trim() : ''; });
  //     방위말은 화면 쪽이다(`public/dir-word.js` — "북쪽" = 화면 위 = W · "해 뜨는 쪽" = 화면 오른쪽 = D).
  const DIRKEY = { '해 뜨는 쪽': ['KeyD'], '해 지는 쪽': ['KeyA'], 남쪽: ['KeyS'], 북쪽: ['KeyW'], '해 뜨는 북쪽': ['KeyW', 'KeyD'], '해 지는 북쪽': ['KeyW', 'KeyA'], '해 뜨는 남쪽': ['KeyS', 'KeyD'], '해 지는 남쪽': ['KeyS', 'KeyA'] };
  const REED = { px: 0, said: 0, first: null, firstSteps: null, last: '', here: 0, stuck: 0, sec: 0 };
  const reedLeg = async (need) => {
    const t0 = Date.now(), capMs = REED_CAP * 32 / 64 * 1000 * 1.5 + 300000;   // 벽시계는 멎음 막이일 뿐(칸의 첫 답 — 먼 찾기 — 을 기다리는 몫 300초 더함) — 판정은 걸은 거리(`REED.px`)
    const has = async () => ((await inv()).fiber || 0);
    let p0 = await me(), chk = { t: Date.now(), x: p0.x, y: p0.y }, side = 0, lastDir = null;
    while (Date.now() - t0 < capMs && REED.px / 32 <= REED_CAP && (await has()) < need) {
      const p = await me(); REED.px += Math.hypot(p.x - p0.x, p.y - p0.y); p0 = p;
      const g = await cellTxt(); if (g !== REED.last && process.env.FV_LOG) console.log(`      [${((Date.now() - t0) / 1000).toFixed(0)}초 ${(REED.px / 32).toFixed(0)}걸음] ${g}`); REED.last = g;
      if (!REED.said && Date.now() - t0 > 60000) break;   // 1분이 지나도 칸이 갈대를 안 가리킴
      const w = g.match(/갈대 물가[은는이가] (?:바로 앞, )?([^.,]*?쪽)으로 (?:돌아 )?(\d+)걸음/);
      if (/갈대 물가/.test(g)) { REED.said++; if (!REED.first) REED.first = g; }
      if (w && DIRKEY[w[1]]) lastDir = w[1];
      if (/여기가 갈대 물가입니다|갈대 물가가 바로 앞입니다/.test(g) || (w && +w[2] <= 1)) {
        await setKeys(new Set()); await sleep(300); REED.here++;
        const f0 = await has(); await page.keyboard.press('KeyE'); await sleep(1000);
        if ((await has()) > f0) continue;
        //   "바로 앞"인데 아직 손이 안 닿으면 오던 쪽으로 반 걸음씩 더 붙는다(물이 막아 선다) · 세 번 헛손이면 옆 쪽도
        const toward = DIRKEY[lastDir] || ['KeyS'], ring = Object.values(DIRKEY);
        await setKeys(new Set(REED.here % 4 ? toward : ring[(REED.here / 4) % ring.length])); await sleep(300); await setKeys(new Set()); continue;
      }
      if (!w || !DIRKEY[w[1]]) { await setKeys(new Set()); await sleep(300); continue; }   // 칸이 아직 갈대를 안 가리킴(답을 기다림)
      if (REED.firstSteps == null) { REED.firstSteps = +w[2]; REED.wait = (Date.now() - t0) / 1000; }
      await setKeys(new Set(DIRKEY[w[1]])); await sleep(200);
      if (Date.now() - chk.t > 2500) {   // 2.5초에 반 칸도 못 갔으면 옆으로 한 번 비켜선다(나무 · 벽 모서리)
        const q = await me();
        if (Math.hypot(q.x - chk.x, q.y - chk.y) < 16) { REED.stuck++; const ks = Object.values(DIRKEY).filter((a) => a.length === 1 && !DIRKEY[w[1]].includes(a[0])); await setKeys(new Set(ks[side++ % ks.length])); await sleep(700); }
        chk = { t: Date.now(), x: q.x, y: q.y };
      }
    }
    await setKeys(new Set()); REED.sec += (Date.now() - t0) / 1000;
    return has();
  };
  const legs = [], used = [];
  for (const k of OUT ? ['twig', 'pebble'] : ['twig', 'pebble', 'fiber']) {
    //   ★[T1240] 앞 다리가 캔 자리는 건너뛴다 — 덤불(파괴형)이 잔가지 · 풀을 둘 다 주면 두 다리가 한 자리를 가리켜 둘째가 +0 이었다(나무를 빼고 생긴 겹침)
    const t = cand[k].find((c) => !used.some((u) => Math.hypot(u.x - c.x, u.y - c.y) < 40)) || best[k];
    used.push(t);
    const before = { ...(await inv()) };
    const w = await walkTo(t.x, t.y);
    let got = 0;
    for (let i = 0; i < 8 && !got; i++) {
      await page.keyboard.press('KeyE'); await sleep(1000);
      const cur = await inv();
      got = (cur[k] || 0) - (before[k] || 0);
    }
    const spd = w.moved / Math.max(0.01, w.sec);
    legs.push({ k, d: Math.round(t.d), how: t.how, sec: w.sec.toFixed(1), left: Math.round(w.left), got, spd });
    console.log(`    ${k}: 마을 중심에서 ${Math.round(t.d)}px [${t.how}] → 걸어서 ${w.sec.toFixed(1)}초 · 실제 이동 ${Math.round(w.moved)}px(${spd.toFixed(0)}px/s) → +${got}`);
  }
  ok(legs.every((l) => l.d <= 960), `★★② ${OUT ? '잔가지 · 자갈이' : '세 재료가 전부'} **감사 기준 반경(960px) 안**이었다`,
    legs.map((l) => `${l.k} ${l.d}px`).join(' · '));
  ok(legs.every((l) => l.got > 0), `★★② **걸어가서 실제로 주웠다**(${OUT ? '잔가지 · 자갈 — 풀은 아래 갈대 물가' : '셋 다'})`,
    legs.map((l) => `${l.k}+${l.got}`).join(' '));
  const spd = legs.reduce((a, l) => a + l.spd, 0) / legs.length;
  console.log(`    ※실측 소요 ${legs.map((l) => l.sec + '초').join(' + ')} · 평균 걸음 ${spd.toFixed(0)}px/s(정본 64px/s의 ${(spd / 64 * 100).toFixed(0)}%) — 판정 아님(기계·경로 의존)`);
  await snap('fv-02-gathered');

  // ── ③ 조잡한 돌도끼 자작 ──────────────────────────────────────────────────
  const invG = await inv();
  console.log(`    손에 든 것: ` + ['twig', 'pebble', 'fiber'].map((k) => `${k} ${invG[k] || 0}`).join(' · '));
  // 모자란 만큼만 더 줍는다(같은 자리를 다시 밟는다 — 픽스처 아님)
  const NEED = { pebble: OUT ? 3 : 2, twig: 1, fiber: 2 };   // ★[T2356] 철 밖 — 칸이 말하는 조잡한 돌괭이 몫(자갈 3)까지 채워야 칸이 다음 모자란 것(풀)을 말한다
  for (const k of Object.keys(NEED)) {
    if (k === 'fiber' && OUT) continue;              // ★[T2356] 철 밖 덤불은 풀을 안 준다 — 아래 갈대 물가
    for (const c of cand[k]) {                       // ★다음 자리로 옮겨 간다(캔 자리는 사라졌다)
      if (((await inv())[k] || 0) >= NEED[k]) break;
      await walkTo(c.x, c.y, 40000);
      for (let i = 0; i < 6 && ((await inv())[k] || 0) < NEED[k]; i++) { await page.keyboard.press('KeyE'); await sleep(900); }
    }
    console.log(`    보충 ${k}: ${(await inv())[k] || 0}/${NEED[k]}`);
  }
  if (OUT) {
    //   칸이 재료를 말하게 하는 길 = 손님이 하는 그대로: 앞에서 바위 곁 맨손 [E] 를 눌렀으니 칸이 조잡한 돌괭이 재료(자갈 3 · 잔가지 1 · 풀 2)를 말한다 —
    //   자갈 · 잔가지를 채우면(위 `NEED`) 남는 것은 풀 하나라 칸이 풀 나는 곳(철 밖 = 갈대 물가)을 말해야 한다. 풀 2 는 돌도끼 몫과 같다.
    //   몸 값만 세운다(배고픔 · 목마름이 급하면 칸 맨 위가 그 걸음이라 — 이 판이 재는 것은 재료 길이다).
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_body', thirst: 100, hunger: 100, quiet: true }));
    const f = await reedLeg(NEED.fiber), st = REED.px / 32;
    console.log(`    풀(철 밖): 칸이 말한 걸음 ${REED.firstSteps} · 걸은 거리 ${Math.round(st)}걸음(${REED.sec.toFixed(0)}초) · 첫 답까지 ${(REED.wait || 0).toFixed(0)}초 · 비켜섬 ${REED.stuck} · 풀 ${f}/${NEED.fiber}`);
    console.log(`    칸 글(처음): ${REED.first || '없음'}\n    칸 글(끝): ${REED.last}`);
    ok(REED.firstSteps != null, '★★② 철 밖 — 「지금 할 일」 칸이 **갈대 물가의 쪽과 걸음을 말한다**', REED.first ? '' : `칸 글 "${REED.last}"`);
    ok(f >= NEED.fiber && st <= REED_CAP, '★★② 철 밖 — 칸 글만 보고 **걸어서 갈대 물가에 닿아 풀을 벴다**', `${Math.round(st)}걸음 ≤ 한도 ${REED_CAP}(표 ${REED_STEPS} × ${REED_SLACK}) · 풀 ${f}/${NEED.fiber}`);
    await snap('fv-02b-reed');
  }
  const invR = await inv();
  ok(Object.keys(NEED).every((k) => (invR[k] || 0) >= NEED[k]), `★★③ 조잡한 돌도끼 재료를 **${OUT ? '이 마을에서 걸어서' : '이 마을 안에서'}** 다 모았다`,
    Object.keys(NEED).map((k) => `${k} ${invR[k] || 0}/${NEED[k]}`).join(' '));
  await page.evaluate(() => document.querySelector('#sidebar .sb-icon[data-side="craft"]').click());
  await sleep(800);
  const clicked = await page.evaluate(() => {
    const t = [...document.querySelectorAll('button, .cr-item, [data-craft]')].find((b) => /조잡한 돌도끼/.test(b.textContent || ''));
    if (t) { t.click(); return true; } return false;
  });
  if (!clicked) await page.evaluate(() => window.__sendPrimary({ type: 'craft', recipe: 'crude_axe' }));
  await sleep(1400);
  const tools = await page.evaluate(() => window.__getTools());
  ok(tools.some((t) => t.type === 'crude_axe'), '★★③ **조잡한 돌도끼가 만들어졌다** — 옛 사막 마을에서, 걸어서 모은 재료로',
    tools.map((t) => `${t.type} ${t.d}/${t.max}`).join(' ') || '없음');
  await snap('fv-03-axe');

  // ── ④ 식수 — 둠벙에서 물을 마신다 ────────────────────────────────────────
  if (Number.isFinite(pool.d)) {
    await warp(START.x, START.y);
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_body', thirst: 40 }));
    await sleep(800);
    const w = await walkTo(pool.x, pool.y);
    const th0 = await page.evaluate(() => window.__getGauges().thirst);
    await page.keyboard.press('KeyE'); await sleep(1200);
    const th1 = await page.evaluate(() => window.__getGauges().thirst);
    console.log(`    둠벙: 중심에서 ${Math.round(pool.d)}px → 걸어서 ${w.sec.toFixed(1)}초 · 갈증 ${th0} → ${th1}`);
    ok(pool.d <= 960, '★★④ **식수가 감사 기준 반경 안**에 있다', `${Math.round(pool.d)}px`);
    ok(th1 > th0, '★★④ 그리고 **실제로 마셔진다**(둠벙이 그림이 아니다)', `${th0} → ${th1}`);
    await snap('fv-04-water');
  }

  const jsErrs = errs.filter((e) => !/Failed to load resource/.test(e));
  ok(jsErrs.length === 0, '클라 JS 예외 0', jsErrs.slice(0, 2).join(' | '));
  await browser.close(); await downAll(); wipe(D);
}

(async () => {
  console.log(`\n=== 옛 채집 사막 마을 실클라 E2E — ${VILNAME} (Chromium) ===`);
  const P = plan(), { v, best, cand, pool } = P;
  console.log(`    마을 ${v.name}(${v.x},${v.y}) · 자리: ` +
    ['twig', 'pebble', 'fiber'].map((k) => `${k} ${best[k] ? Math.round(best[k].d) + 'px[' + best[k].how + ']' : '없음'}`).join(' · ') +
    ` · 둠벙 ${Number.isFinite(pool.d) ? Math.round(pool.d) + 'px' : '없음'}`);
  console.log(`    후보 수: ` + ['twig', 'pebble', 'fiber'].map((k) => `${k} ${cand[k].length}곳`).join(' · '));
  ok(typeof gateKind === 'function' && gateKind({ type: 'tree' }) === 'chop' && gateKind({ type: 'berry_bush' }) === null,
    '★전제 — 도구 문 술어를 서버 정본에서 읽었다(나무 = 벌목 · 덤불 = 맨손 · ★[T1240] 자명 통과 금지 — 술어가 실제로 가른다)');
  ok(['twig', 'pebble', 'fiber'].every((k) => best[k]), '★전제 — 감사 반경(960px) 안에 세 재료가 다 있다');

  for (const A of ARMS) await arm(A, P);
  console.log(`\n  스크린샷: ${shots.join(' ')}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('E2E 예외:', e); process.exit(1); });
