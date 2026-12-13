#!/usr/bin/env node
// (no-regress)   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// (no-regress)-alone   ← [T1400] 러너 -j 판에서 맨 먼저 혼자 돈다 · ⑥ 캐러밴 조각 상한 · ⑨ 알갱이 최악(32노드)이 **조각 예산(ms) 그 자체**를 잰다(재는 계약이 시간 예산 — 셈으로 못 바꾼다) — -j4 3/3 빨강(⑥ 106 ~ 619ms · ⑨ 732 ~ 1,243ms · T1364) · 혼자 0/5
// === scripts/test-route-persist.js — 교역로 캐시 영속 ==============================
//
// ★왜 [재민 확정 2026-09-01 · T42 ①]
//   T41 뒤 남은 **조각 최대**는 캐러밴 한 대의 콜드 A* 였다(실측 1,265~1,695ms · 조각 최대 242~482ms).
//   슬라이서는 조각보다 잘게 못 자르고, 계산 자체를 싸게 만들려면 `sim/path-core.js`(랩·서버 공용
//   정본)를 째야 한다 — 금지다. ⇒ **일어나지 않게** 한다: 한 번 판 길은 재기동해도 남는다.
//
// ★★"같은 답을 더 싸게"임을 증명하는 방법이 이 하네스의 핵심이다.
//   `path-core` 머리 주석이 이미 보증한다 — *"같은 두 점·같은 세계면 재계산이 같은 복도를
//   결정론으로 재현"*. 하지만 **보증은 밟아 봐야 검사가 된다**(T41 단조성 감사와 같은 규약).
//   ⇒ `?audit=N` 이 캐시에 든 경로를 **실제로 다시 계산해** 비교한다. 불일치 0 이어야 한다.
//
// 검사:
//   ① [상황] 첫 부팅에서 콜드 A* 가 실제로 일어나고 캐시가 쌓인다(아니면 아래가 자명 통과)
//   ② ★★재기동하면 **DB 에서 복원**된다 — 메모리 캐시가 부팅 직후부터 차 있다
//   ③ ★★감사 — 캐시 경로가 재계산과 **비트 동일**
//   ④ 무효화가 **메모리와 DB 를 둘 다** 비운다(한쪽만 지우면 다음 부팅에 썩은 길이 살아난다)
//   ⑤ 세계 서명 = 교역로 입력 내용 해시(T619) — mtime·다른 칸은 남고 · 서명이 다르면 통째로 버린다
//   ⑥ 선계산이 사람 없을 때 완주하고, 그 뒤 경계에서 거의 안 판다 · ★[T884] 그 뒤 캐러밴 조각 표(판정 아님) · ★[T933] 캐러밴 조각은 ⑦d 식 상한 안(크기 · 속 이름 포함)
//   ⑦ ★★[T42-b] 선계산이 **루프를 놓아 준다** — 유예(사람이 나간 뒤)와 간격(걸음 사이)이 실제로 지켜진다
//
// ★★⑦ 이 왜 생겼나 [T42-b 2026-09-01]
//   T42 1차의 선계산은 "사람이 없으면" 매 프레임 한 쌍씩 쉬지 않고 돌았다. 실측하니 걸음 하나가
//   최대 2,393ms 이고 그게 30Hz 로 이어져 **루프가 70초 동안 사실상 100% 막혔다**.
//   그 사이 `savePlayer` 의 central 쓰기가 소켓으로 나가지도 못했고, `e2e-rumor ⑦`(복귀 브리핑)이
//   "부재 0일"로 깨졌다 — 이 하네스는 그걸 **못 잡았다**(사람이 없는 판만 재고 있었으니까).
//   ⇒ 배운 것: **사람이 없다 ≠ 할 일이 없다.** ⑦ 이 그 문장을 검사로 만든다.
//
// 실행: node scripts/test-route-persist.js
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)

const ROOT = path.join(__dirname, '..');
const CPORT = 3010, ZPORT = 3020;
const DAY_MS = parseInt(process.env.ROUTE_DAY_MS || '', 10) || 3000;
const DAYS = parseInt(process.env.ROUTE_DAYS || '', 10) || 5;
// ★★[T160 2026-09-07] 씨앗 경로·시딩은 `scripts/slicer-seed.js` 가 **정본**이다 — 옮겨 적지 않는다.
//   종전엔 이 두 줄이 경로를 **사본**으로 갖고, 없으면 "`test-tick-slicer` 를 먼저 돌려라"며 죽었다.
//   러너는 이름순이라 그 말이 성립하지 않는다(아래 ★). T49 가 `test-site-memo` 에서 이미
//   같은 자리를 고쳐 뒀고, 이 카드는 남은 둘을 그 정본에 붙인다(사본 −2).
const { SEED_C, SEED_Z, ensureSeed } = require('./slicer-seed.js');
const CDB = '/tmp/routep-c.db', ZDB = '/tmp/routep-z.db';

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'],
  });
  const lg = fs.createWriteStream(`/tmp/routep-${env.ZONE_ID || 'central'}.log`, { flags: 'w' });
  p.stdout.pipe(lg); p.stderr.pipe(lg);
  procs.push(p); return p;
}
function killAll() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } procs.length = 0; }
process.on('exit', killAll);
async function waitHttp(u, n = 300) { for (let i = 0; i < n; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(5000) }); if (r.ok) return true; } catch (e) {} await sleep(1000); } return false; }
// ★★keep-alive 경합 때문에 러너 안에서 두 번 죽었다(`HeadersTimeoutError`).
//   왜: 서버 루프가 A* 한 걸음(최대 2.6초) 동안 막히면 node 의 keep-alive 시계(기본 5초)가 늦게 울려
//   **클라이언트가 막 쓴 소켓을 서버가 닫는다**. 그러면 그 요청은 답을 못 받고 undici 기본 300초를 기다린다.
//   ⇒ 폴링은 소켓을 **재사용하지 않는다**(`connection: close`) + 20초 상한 + 재시도.
//   ⚠판정을 무르게 만들지 않는다: 재시도해도 서버가 진짜 죽었으면 아래 ⑥ "선계산이 완주한다"가
//     그대로 떨어진다(루프가 150회를 다 돌고 warmLeft>0 으로 끝난다). 가리는 게 아니라 **끊긴 소켓만** 뺀다.
let _netRetry = 0;
// ★[T85] `ms` — 상한을 부르는 쪽이 정한다. 재개형 감사(⑧)는 579쌍을 **다시 파므로** 20초로는 모자란다
//   (그 한 번을 위해 폴링 상한을 통째로 늘리면 ⑥⑦ 의 '끊김 감지'가 무뎌진다 — 그래서 인자다).
async function jfetch(u, tries = 4, ms = 20000) {
  let last;
  for (let i = 0; i < tries; i++) {
    try { return await fetch(u, { headers: { connection: 'close' }, signal: AbortSignal.timeout(ms) }); }
    catch (e) { last = e; _netRetry++; await sleep(300); }
  }
  throw last;
}
const jget = async (u, ms) => (await jfetch(u, 4, ms)).json();
// ★★[T89] **진짜 접속 하나** — "접속 중에도 데운다"를 재려면 사람이 실제로 붙어 있어야 한다.
//   브라우저를 띄우지 않는다(이 하네스는 `test-*` 다) — `ws` 로 존에 그대로 들어간다
//   (`test-guest-identity` 와 같은 문법 · 서버가 보는 것은 똑같은 플레이어다).
const WebSocket = require('ws');
function connectWs(qs) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://localhost:${ZPORT}/?${qs}`);
    const st = { ws, welcome: null, hb: null };
    const t = setTimeout(() => reject(new Error('welcome timeout')), 20000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'welcome' && !st.welcome) { st.welcome = m; clearTimeout(t); resolve(st); }
    });
    ws.on('error', (e) => { clearTimeout(t); reject(e); });
    // ★★심장박동 — **없으면 30초 만에 쫓겨난다**(`zone.js`: "player: 30초간 input/ping 없으면 terminate").
    //   실측으로 걸렸다: 30초 창을 재는데 39/44 표본에서만 사람이 보였다 — 정책이 아니라
    //   **내 하네스 손님이 조용해서 쫓겨난 것**이었다. 진짜 클라도 ping 을 보낸다(사본 아님 · 같은 규약).
    st.hb = setInterval(() => { try { ws.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} }, 2000);
  });
}
const closeWs = (st) => new Promise((r) => { if (st.hb) clearInterval(st.hb); try { st.ws.on('close', r); st.ws.close(); } catch (e) { r(); } setTimeout(r, 1500); });
const cp = (src, dst) => { for (const sfx of ['', '-wal', '-shm']) { try { fs.copyFileSync(src + sfx, dst + sfx); } catch (e) { try { fs.unlinkSync(dst + sfx); } catch (e2) {} } } };

// ★DB 를 **지우지 않고** 다시 띄운다 — 그게 이 하네스의 주제(재기동해도 남는가)다.
// ★①~⑤ 는 **선계산을 끄고**(`VILLAGE_ROUTE_WARM=0`) 잰다. 안 끄면 무효화 직후 선계산이 곧바로
//   다시 채워서 "비웠는가"를 못 잰다(첫 판이 그랬다: 81 → 1). 선계산 자체는 ⑥에서 켜고 잰다.
async function up(warm, extra) {
  _board++;   // ★[T1301] 마감 표본을 판마다 가른다(`_closeWallSteady` — 판마다 첫 마감 뺌)
  const _central = boot('central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답은 증인이 아니다 — 앞 판 central 이 포트를 쥔 채면 새 central 은 `EADDRINUSE` 로 즉시
  //   죽는데 그 폴링은 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다(T344 가 두 번 재현).
  //   ⚠듣기는 **띄운 그 틱에** 시작한다 — `await` 만 아래로 내린다(표식은 ~120ms 뒤에 찍힌다).
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _up = await _upP;
  if (!_up.ok) { console.log(`  ★${_up.why}`); return false; }
  const _zone = boot('zone.js', Object.assign({
    PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_DAY_MS: String(DAY_MS), ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    VILLAGE_ROUTE_WARM: warm ? '1' : '0',
  }, extra || {}));
  // ★★[T355 2026-09-22] 존 기동도 **아이의 입**으로 듣는다(정본 `fixture-boot.waitUp` · T344·T349).
  //   포트 응답은 증인이 아니다 — 앞 판 존이 포트를 쥔 채면 새 존은 `EADDRINUSE` 로 죽고 폴링은
  //   **앞 판의 존**에게 200 을 받는다. 존은 하네스마다 **세계가 다르므로**(다른 DB·다른 래퍼)
  //   남의 존에 붙으면 세계가 통째로 바뀐 채로 재게 된다 — central 보다 더 나쁘다.
  //   ⚠실측(이 카드 · 3판): 존 기동은 **78.8~83.1초**가 걸리고 아이의 입과 1초 폴링의 차는
  //     **177~306ms** 뿐이다 — central 때처럼 "우연히 벌어 주던 1초"가 **여기엔 없다**(재는 값 무변).
  //   ⚠듣기는 **띄운 그 틱에** 시작한다(T349 ⑧ 함정) — `await` 만 아래로 내린다.
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  return (await _zp).ok;
}
// ★★[T1033] 판 사이 — 내 아이를 내리고 **그 몸이 내려갈 때까지**(아이의 'exit' · 듣던 포트도 풀린다 · `FB.stopKids`) · 종전 4초 잠(벽시계)
//   상한은 그물(`REAP_CAP_MS`) — 그래도 산 아이가 있으면 다음 판 `up()` 의 `waitUp` 이 `EADDRINUSE` 로 이름을 붙인다(조용한 빨강 0).
async function down() { await FB.stopKids(procs); procs.length = 0; await FB.waitFree([CPORT, ZPORT]); }   // ★[T1033] 몸이 내려갔고(exit) 포트가 실제로 풀렸다(bind 로 확인)
// ★[T884] `sink`(있으면) — 폴링마다 본 **그 하루**(`econTick.last`)를 날 번호로 모은다(⑥ 아래 캐러밴 조각 표 · 판정 아님).
// ★★[T1301 · T1291 회부 2] **하루 마감의 벽시계 길이**(`econ_day` 사건의 `wall` — 서버가 잰다 · 하네스는 최대만 모은다).
//   선계산(`_routeWarmStep`)은 마감이 없는 틱에만 돈다(`villages.js` `if (!state.tickJobs)` — 마감 먼저 · 제품 규칙 그대로).
//   이 하네스의 하루는 3초(`ROUTE_DAY_MS`)인데 상자가 붐비면 마감 하나가 3초를 넘는다(두 코어 부하 판: 마감 일 5,173ms) —
//   그러면 마감이 다음 마감에 바로 이어져 **마감 없는 틱이 0** 이 되고, 선계산은 한 쌍도 못 끝낸다(594 → 594 · ⑥ ⑦d ⑧ 이 같이 빨갛다).
//   그건 "접속 중에도 데운다"(⑦d) · "완주한다"(⑥)의 반대 증거가 아니라 **픽스처의 하루가 마감보다 짧아진 판**이다.
//   ⇒ 선계산 판(5판)의 하루를 앞 판들에서 잰 마감 최대 벽시계의 두 배 이상으로 둔다 — 하루의 절반은 마감 밖(조각 예산이 프레임의 절반 ·
//     `TICK_SLICE_MS` 16 / 33ms 인 것과 같은 결). 조용한 판에서 3초보다 짧으면 3초 그대로. 단언 · 문턱은 한 글자도 안 바뀐다.
//   ⚠판마다 **첫 마감은 뺀다** — 부팅 직후 첫날은 찬 세계를 한 번에 세운다(두 코어 부하 판 49,377ms · 그 뒤 날들은 수 초). 그 날을 넣으면 5판 하루가 98초가 된다.
let _board = 0;
const _closeSeen = new Map();   // 사건 시각 → [판, 벽시계 ms]
function _noteClose(j) { for (const e of ((j && j.events) || [])) if (e && e.kind === 'econ_day' && e.wall >= 0 && !_closeSeen.has(e.t)) _closeSeen.set(e.t, [_board, e.wall]); }
function _closeWallSteady() {
  const first = new Map();
  for (const [t, [b]] of _closeSeen) if (!first.has(b) || t < first.get(b)) first.set(b, t);
  let m = 0, n = 0; for (const [t, [b, w]] of _closeSeen) if (t !== first.get(b)) { n++; if (w > m) m = w; }
  return { max: m, n };
}
async function runDays(n, sink) {
  for (let i = 0; i < 400; i++) {
    await sleep(2000);
    const j = await jget(`http://localhost:${ZPORT}/perf`);
    _noteClose(j);
    if (sink && j.econTick && j.econTick.last) sink.set(j.econTick.last.day, j.econTick.last);
    if (j.econTick && j.econTick.days >= n) return j;
  }
  return null;
}

// ★[T1952] 길 규칙 켬 env — 규칙이 그 자리에서 고친 쌍은 뒤에서 처음부터 다시 판다(줄 `t1952`). 감사(③ · ⑧)는 **그 줄이 빈 뒤**에 본다.
//   끔이면 `/routedbg` 에 `t1952` 칸이 없다 — 기다림 0 · 아래 ③b 는 "끔 — 해당 없음"(종전 59 줄 그대로).
async function waitT1952(tag) {
  let R = await jget(`http://localhost:${ZPORT}/routedbg`);
  if (!R.t1952) return null;
  const t0 = Date.now();
  while (R.t1952.q > 0 && Date.now() - t0 < (+process.env.P1_WAIT || 120000)) { await sleep(2000); R = await jget(`http://localhost:${ZPORT}/routedbg`); }
  console.log(`    ↳ [T1952] ${tag} — 고친 쌍 줄 남은 ${R.t1952.q} · 고친 쌍 ${R.t1952.fixed} · 다시 판 ${R.t1952.dug}(바뀜 ${R.t1952.changed}) · 기다림 ${Math.round((Date.now() - t0) / 1000)}초`);
  return R.t1952;
}

(async () => {
  console.log('\n=== 교역로 캐시 영속 — 한 번 판 길은 재기동해도 남는다 ===');
  // ★씨앗이 없으면 **스스로 만든다**(족보 ㊾ 의 러너판 · T49 가 `test-site-memo` 에서 판 길).
  //   ⚠이 하네스는 러너 이름순에서 `test-tick-slicer` **앞**이다(70번 vs 80번) —
  //     그래서 신선한 기계의 전수에서는 **매번 반드시** 죽었다. 우연이 아니라 구조였다.
  // ★[T1033] 머리 — 앞 판(러너의 앞 하네스)의 몸이 아직 3010 · 3020 을 쥐고 내려가는 중이면 풀릴 때까지 기다린다(조건 · 상한 `REAP_CAP_MS` 그물)
  //   못 풀리면 그대로 간다 — 첫 부팅의 `waitUp` 이 `EADDRINUSE` 로 이름을 붙인다(남의 판은 안 죽인다 · T773)
  { const wf = await FB.waitFree([CPORT, ZPORT]); if (wf.ms > 200 || wf.held.length) console.log(`  · [T1033] 포트 ${[CPORT, ZPORT].join('·')} — ${wf.held.length ? '아직 쥐임 ' + wf.held.join('·') : '풀림'} (${wf.ms}ms 기다림)`); }
  { const r = await ensureSeed();
    if (!r.ok) { console.log(`  ✗ 씨앗 준비 실패 — ${r.why}`); process.exit(1); }
    if (r.built) console.log('  (이 판이 씨앗을 만들었다 — 다음 실행부터는 곧바로 시작한다)'); }
  cp(SEED_C, CDB); cp(SEED_Z, ZDB);

  // ── 1판: 첫 부팅 — 콜드가 쌓인다 ────────────────────────────────────────
  if (!await up()) { console.log('  ✗ 1판 기동 실패'); process.exit(1); }
  const P1 = await runDays(DAYS);
  const Q1 = await waitT1952('1판 감사 앞');
  const R1 = await jget(`http://localhost:${ZPORT}/routedbg`);
  const A1 = await jget(`http://localhost:${ZPORT}/routedbg?audit=8`);
  const pr1 = P1 && P1.econTick ? P1.econTick.probe : {};
  console.log(`\n  1판(첫 부팅)  콜드 ${pr1.routeCold} · 적중 ${pr1.routeHit} · 최대 ${pr1.routeMax}ms · 캐시 메모리 ${R1.mem} · DB ${R1.db}`);
  ok(pr1.routeCold >= 5, '① [상황] 첫 부팅에서 콜드 A* 가 실제로 일어난다', `${pr1.routeCold}회`);
  ok(R1.db >= pr1.routeCold, '① 콜드로 판 길이 **DB 에 남는다**', `DB ${R1.db}행 ≥ 콜드 ${pr1.routeCold}`);
  ok(A1.audit && A1.audit.n >= 5, '① [상황] 감사가 실제로 돌았다(재계산 표본)', `${A1.audit ? A1.audit.n : 0}쌍`);
  ok(A1.audit && A1.audit.mismatch === 0, '③ ★★캐시 경로가 재계산과 **비트 동일**',
    A1.audit ? `불일치 ${A1.audit.mismatch}/${A1.audit.n}${A1.audit.first ? ' · 첫 사례 ' + A1.audit.first : ''}` : '감사 실패');
  if (Q1) {   // ★[T1952] 켬 — 고친 쌍 전부가 처음부터 판 길과 바이트 같다(줄이 빈 뒤)
    const A3b = await jget(`http://localhost:${ZPORT}/routedbg?audit1952=1`, 300000);
    const B = A3b.audit1952 || {};
    ok(Q1.q === 0 && (B.n | 0) > 0, '③b [상황] 길 규칙이 그 자리에서 고친 쌍이 있었고 · 다시 파는 줄이 비었다(자명 통과 금지)', `고친 쌍 ${B.n | 0}(사라진 쌍 ${B.miss | 0}) · 줄 ${Q1.q}`);
    ok(B.mismatch === 0, '③b ★★고친 쌍은 줄이 비면 **처음부터 판 길과 바이트 같다**(★[T1952] 미끼 noq = 줄에 안 넣는 사본 → 빨강)', `불일치 ${B.mismatch}/${B.n}${B.first ? ' · 첫 사례 ' + B.first : ''}`);
  } else console.log('  ③b 끔 — 해당 없음(길 규칙 끔 · 고친 쌍 줄 없음)');
  const AA = await jget(`http://localhost:${ZPORT}/routedbg?audit=2000`, 600000); console.log('P1 auditAll ' + JSON.stringify(AA.audit)); if (process.env.P1_DUMP) { const DD = await jget(`http://localhost:${ZPORT}/routedbg?dump=2000`, 1200000); require('fs').writeFileSync(process.env.P1_DUMP, JSON.stringify(DD.dump, null, 1)); console.log('P1 dump rows ' + (DD.dump ? DD.dump.rows.length : 'X')); }
  const _cw = _closeWallSteady(); const R9 = await jget(`http://localhost:${ZPORT}/routedbg`);
  console.log('P1 ' + JSON.stringify({ close: _cw, t1952: R9.t1952, cold: pr1.routeCold, mem: R1.mem, primed: R1.primed, R9: Object.fromEntries(Object.entries(R9).filter(([k, v]) => typeof v !== 'object')) }));
  if (process.env.P1_OUT) try { require('fs').copyFileSync('/tmp/routep-hanbando.log', process.env.P1_OUT); } catch (e) {}
  await down(); console.log(`P1 pass ${pass} fail ${fail}`); process.exit(0);
})();
