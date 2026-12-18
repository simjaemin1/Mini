#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @regress-alone   ← [T1400] 러너 -j 판에서 맨 먼저 혼자 돈다 · ⑥ 캐러밴 조각 상한 · ⑨ 알갱이 최악(32노드)이 **조각 예산(ms) 그 자체**를 잰다(재는 계약이 시간 예산 — 셈으로 못 바꾼다) — -j4 3/3 빨강(⑥ 106 ~ 619ms · ⑨ 732 ~ 1,243ms · T1364) · 혼자 0/5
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
// ★[T2220 · T2211 표] 1판 하루 — 길 규칙 켬의 다시 파기 줄(T1952)은 마감 없는 틱에만 돈다. 3초 하루는 마감이 이어 붙어 줄이 하나도 안 빠진다(다시 팜 0 · 줄 85 ~ 152 · T2211)
//   ⇒ 1판만 하루를 못 박는다(판정 밖 · 픽스처 · 20초 하루 = 줄이 그날 안에 빔 · T2211 두 판 다시 팜 6/6). `ROUTE_DAY1_MS` 로 바꿈.
const DAY1_MS = parseInt(process.env.ROUTE_DAY1_MS || '', 10) || Math.max(DAY_MS, 20000);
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
  while (R.t1952.q > 0 && Date.now() - t0 < 400000) { await sleep(2000); R = await jget(`http://localhost:${ZPORT}/routedbg`); }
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
  if (!await up(false, { VILLAGE_DAY_MS: String(DAY1_MS) })) { console.log('  ✗ 1판 기동 실패'); process.exit(1); }
  console.log(`  [T2220] 1판 하루 ${DAY1_MS}ms(판정 밖 · 픽스처 — 다시 파기 줄이 빠지는 하루)`);
  const P1 = await runDays(DAYS);
  const Q1 = await waitT1952('1판 감사 앞');
  const R1 = await jget(`http://localhost:${ZPORT}/routedbg`);
  const A1 = await jget(`http://localhost:${ZPORT}/routedbg?audit=8`);
  const pr1 = P1 && P1.econTick ? P1.econTick.probe : {};
  console.log(`\n  1판(첫 부팅)  콜드 ${pr1.routeCold} · 적중 ${pr1.routeHit} · 최대 ${pr1.routeMax}ms · 캐시 메모리 ${R1.mem} · DB ${R1.db}`);
  ok(pr1.routeCold >= 5, '① [상황] 첫 부팅에서 콜드 A* 가 실제로 일어난다', `${pr1.routeCold}회`);
  //   ★[T2220] 길 규칙 켬은 막힌 쌍을 버리고(`_t1440Flush`) 다음 출발이 같은 쌍을 다시 콜드로 판다 — DB 는 쌍마다 한 줄이라 "서로 다른 콜드 쌍"과 견준다(다시 판 횟수는 표)
  //     한 번 훑기(㉰)가 버린 쌍은 DB 줄도 지운다 — 그래서 "지금 캐시에 남은 서로 다른 콜드 쌍"이 모두 DB 에 있어야 한다(같은 순간에 잼)
  const CK = R1.cold || {};
  ok((CK.keys | 0) >= 5 && (CK.live | 0) > 0 && (CK.liveNoDb | 0) === 0 && R1.db >= (CK.live | 0), '① 콜드로 판 길이 **DB 에 남는다**(캐시에 남은 서로 다른 콜드 쌍이 다 DB 에)',
    `DB ${R1.db}행 ≥ 캐시에 남은 콜드 쌍 ${CK.live | 0} · 그 가운데 DB 에 없음 ${CK.liveNoDb | 0}`);
  console.log(`    ↳ ① 표(판정 아님) — 콜드 ${CK.n | 0}회 · 서로 다른 쌍 ${CK.keys | 0}(버린 뒤 다시 판 ${(CK.n | 0) - (CK.keys | 0)}회) · 지금 캐시에 남은 쌍 ${CK.live | 0}(버려진 쌍 ${(CK.keys | 0) - (CK.live | 0)})`);
  ok(A1.audit && A1.audit.n >= 5, '① [상황] 감사가 실제로 돌았다(재계산 표본)', `${A1.audit ? A1.audit.n : 0}쌍`);
  if (!Q1) {   // 끔 — 종전 글자 그대로
    ok(A1.audit && A1.audit.mismatch === 0, '③ ★★캐시 경로가 재계산과 **비트 동일**',
      A1.audit ? `불일치 ${A1.audit.mismatch}/${A1.audit.n}${A1.audit.first ? ' · 첫 사례 ' + A1.audit.first : ''}` : '감사 실패');
  }
  //   ★★[T2220 · PM 결정 족보 1343 ① · 1644] 길 규칙 켬 — 이미 난 길은 그대로 둔다(곁 구조물이 바뀐 뒤 지금 새로 판 길과 달라도 된다 · ⑧ 켬 꼴과 같은 뜻).
  //     ⓐ 지금 지도에서 재개형 = 동기 문(바이트) ⓑ 캐시 길이 지금 규칙에 맞음(step1ok) ⓒ 캐시 길이 지금 걸음 2 표에서 안 막힘 · 캐시 ≠ 지금 새로 판 길은 표
  const _p3 = (tag, P) => {
    ok((P.n | 0) >= 5, `${tag} [상황] 캐시 길 감사가 실제로 돌았다(자명 통과 금지)`, `${P.n | 0}쌍(사라진 쌍 ${P.miss | 0})`);
    ok(P.sync === 0, `${tag} ★★ⓐ 지금 지도에서 **재개형 = 동기 문**(바이트 같음 · 전 쌍)`, `불일치 ${P.sync}/${P.n}${P.syncFirst ? ' · 첫 사례 ' + P.syncFirst : ''}`);
    ok(P.rule === 0, `${tag} ★★ⓑ 캐시 길 전 쌍이 **지금 규칙에 맞는다**(step1ok — 처음 길 × 3 안)`, `어긋남 ${P.rule}/${P.n}${P.ruleFirst ? ' · 첫 사례 ' + P.ruleFirst : ''}`);
    ok(P.blk === 0, `${tag} ★★ⓒ 캐시 길이 지금 **걸음 2 표에서 안 막힌다**(막힌 칸 0)`, `막힌 쌍 ${P.blk}/${P.n}${P.blkFirst ? ' · 첫 사례 ' + P.blkFirst : ''}`);
    console.log(`    ↳ ${tag} 표(판정 아님) — 캐시 길 ≠ 지금 새로 판 길 ${P.diff}/${P.n}${P.diffFirst ? ' · 첫 ' + P.diffFirst : ''}(곁 구조물이 바뀐 뒤 — 이미 난 길은 그대로)`);
  };
  if (Q1) {
    _p3('③', (await jget(`http://localhost:${ZPORT}/routedbg?persist=2000`, 600000)).persist || {});
    //   ③b 규칙이 그 자리에서 고친 쌍 — 줄(T1952)이 그 쌍을 실제로 처음부터 다시 팠고 줄이 비었다 · 그 쌍들도 위 ⓐ ~ ⓒ
    const A3b = await jget(`http://localhost:${ZPORT}/routedbg?persist=1&persistFixed=1`, 300000);
    const B = A3b.persist || {}, T = A3b.t1952 || {};
    ok(Q1.q === 0 && (B.n | 0) > 0 && (T.add | 0) > 0 && (T.dug | 0) > 0, '③b [상황] 길 규칙이 그 자리에서 고친 쌍이 있었고 · 다시 파는 줄에 들어가 처음부터 파였고 · 줄이 비었다(★[T1952] 미끼 noq = 줄에 안 넣는 사본 → 빨강)',
      `고친 쌍 ${B.n | 0}(사라진 쌍 ${B.miss | 0}) · 줄에 넣음 ${T.add | 0} · 다시 팜 ${T.dug | 0} · 줄 ${Q1.q}`);
    _p3('③b', B);
  } else console.log('  ③b 끔 — 해당 없음(길 규칙 끔 · 고친 쌍 줄 없음)');
  // ★★[T42-b] **기본값이 안전한가**를 여기서 한 번 못 박는다(이 판은 오버라이드가 없다).
  //   ⑦ 은 재기 좋게 예산을 줄여 잰다 — 그러면 "실제로 배포되는 값"은 아무도 안 본 채 지나간다.
  //   0 이면 T42 1차의 그 동작(매 프레임 쉼 없이)으로 돌아간다. 그 회귀를 이 한 줄이 막는다.
  console.log(`  기본 예산  간격 ${R1.warmGapMs}ms · 유예 ${R1.warmIdleMs}ms · 선계산 ${R1.warmOn ? '켬' : '끔'}`);
  ok(R1.warmGapMs >= 100 && R1.warmIdleMs >= 20000, '① ★★기본 예산이 안전하다(간격 ≥100ms · 유예 ≥20초)',
    `간격 ${R1.warmGapMs}ms · 유예 ${R1.warmIdleMs}ms`);
  // ★★유예는 **시계 하나로는 모자랐다**(러너에서 부재 창이 13초라 꼬리에 데우기가 끼어들었다).
  //   그래서 시계 말고 **일 자체**를 본다: `savePlayer` 가 돌려주는 Promise 를 세는 술어.
  //   그 배선이 빠지면 유예가 조용히 시계 하나로 되돌아간다 — 이 줄이 그걸 막는다.
  ok(typeof R1.ioBusy === 'boolean' && typeof R1.ioQuietMs === 'number',
    '① ★★날아가는 central 쓰기 술어가 실제로 배선돼 있다(빠지면 유예가 시계 하나로 되돌아간다)',
    `ioBusy=${R1.ioBusy} · 마지막 착지 뒤 ${R1.ioQuietMs}ms`);
  const dbAfter1 = R1.db;
  await down();

  // ── 2판: 같은 DB 로 재기동 — 복원되는가 ─────────────────────────────────
  if (!await up()) { console.log('  ✗ 2판 기동 실패'); process.exit(1); }
  const R2boot = await jget(`http://localhost:${ZPORT}/routedbg`);
  console.log(`  2판(재기동 직후)  캐시 메모리 **${R2boot.mem}** · DB ${R2boot.db}   ← 부팅하자마자 차 있어야 한다`);
  ok(R2boot.primed >= dbAfter1, '② ★★재기동 직후 **DB 에서 물려받았다**', `물려받은 ${R2boot.primed}쌍 ≥ 1판 DB ${dbAfter1}`);
  const P2 = await runDays(DAYS);
  const R2 = await jget(`http://localhost:${ZPORT}/routedbg`);
  const pr2 = P2 && P2.econTick ? P2.econTick.probe : {};
  console.log(`  2판(${DAYS}일 뒤)  콜드 ${pr2.routeCold}(그 중 물려받은 쌍 ${pr2.routeColdPrimed}) · 적중 ${pr2.routeHit}`);
  ok(pr2.routeHit > 0, '② 복원된 캐시가 실제로 **적중한다**', `적중 ${pr2.routeHit}`);
  // ★"콜드가 줄었다"로는 못 잰다 — 세계가 계속 굴러 **다른 쌍**이 열리므로 두 판의 기간이 같은 기간이 아니다
  //   (첫 판에서 52 → 80 이 나왔다). 정확히 물을 수 있는 것은 이것이다: **물려받은 쌍을 다시 팠는가.**
  ok(pr2.routeColdPrimed === 0, '② ★★물려받은 쌍은 **한 번도 다시 안 판다**(영속이 헛일이 아니다)',
    `다시 판 물려받은 쌍 ${pr2.routeColdPrimed}/${R2boot.primed}`);

  // ── ④ 무효화가 둘 다 비우는가(진짜 훅을 부른다) ─────────────────────────
  //   ★★[T1033] 무효화 → 다시 읽기 사이에 **서버가 새 길을 적었으면**(`/perf` 셈 — 콜드 완주 `routeCold` · 다시 파기 `routeRedigChanged` · 서버 권위)
  //     뒤 읽기의 0 아닌 수는 무효화를 잰 것이 아니다 — 캐러밴이 그 사이 새로 판 길이다(고친 트리 묶은 상자 2/10 "102 → 1" · "98 → 1" · 야간 10-18 "85 → 2").
  //     종전 꼴은 세 요청을 잇달아 보내고 그 사이를 벽시계에 맡겼다. 이제 창마다 서버 셈을 앞뒤로 읽는다:
  //       · 뒤 읽기가 둘 다 0 이면 그 창으로 잰다(무효화가 비웠고 그 뒤 새로 든 것도 없다 — 셈이 0 이 아니어도 무효화 앞뒤 몫이라 상관없다).
  //       · 0 이 아닌데 그 창에 새로 적은 길이 0 이면 그 창으로 잰다(새 길 탓이 아니다 — 아래 두 줄이 그대로 빨갛다 · 무는 힘 그대로).
  //       · 0 이 아닌데 새로 적은 길이 있으면 무효화를 다시 하고 다시 읽는다(최대 3번 · T1002 ⑧ U 의 꼴 · 판정 줄 · 문턱 무변). 셋 다 그러면 마지막 창으로 잰다.
  let before = null, after = null, _wrote = null; const _w4 = [];
  for (let k = 0; k < 3; k++) {
    const _p0 = ((await jget(`http://localhost:${ZPORT}/perf`)).econTick || {}).probe || {};
    const b = await jget(`http://localhost:${ZPORT}/routedbg`);
    await jget(`http://localhost:${ZPORT}/routedbg?invalidate=1`);
    const a = await jget(`http://localhost:${ZPORT}/routedbg`);
    const _p1 = ((await jget(`http://localhost:${ZPORT}/perf`)).econTick || {}).probe || {};
    const wrote = ((_p1.routeCold | 0) - (_p0.routeCold | 0)) + ((_p1.routeRedigChanged | 0) - (_p0.routeRedigChanged | 0));
    if (!before) before = b;
    after = a; _wrote = wrote; _w4.push(`${a.mem}/${a.db}(새 길 ${wrote})`);
    if ((a.mem === 0 && a.db === 0) || wrote === 0) break;
  }
  ok(before.mem > 0 && before.db > 0, '④ [상황] 무효화 전에 캐시가 실제로 차 있다', `메모리 ${before.mem} · DB ${before.db}`);
  ok((after.mem === 0 && after.db === 0) || _wrote === 0, '④ [상황] 잰 창이 캐러밴에 안 물들었다(뒤 읽기가 비었거나 · 그 창에 서버가 새로 적은 길 0 — 콜드 완주 · 다시 파기 셈)',
    `창 ${_w4.length} · 뒤 읽기 메모리/DB(새로 적은 길) ${_w4.join(' · ')}`);
  ok(after.mem === 0, '④ 무효화가 **메모리**를 비운다', `${before.mem} → ${after.mem}`);
  ok(after.db === 0, '④ ★★무효화가 **DB 도** 비운다(한쪽만 지우면 다음 부팅에 썩은 길이 살아난다)', `${before.db} → ${after.db}`);
  await down();

  // ── ⑤ 세계 서명 — ★[T619 ②] 교역로 입력의 **내용 해시** · 다른 칸·mtime 은 안 버린다 · 입력이 다르면 통째로 버린다 ──
  //   종전(T42): 서명 = 두 파일 크기·mtime → mtime 만 밀어도 "한 쌍도 안 물려받는다"가 판정이었다. 이제 그건 **물려받아야** 맞다.
  //   ⓐ 순수 함수 — 다른 존 지형 절 · 후보 마을 이름 · 다른 존 설정을 바꿔도 같은 서명 / 다리 한 칸 · 호수 한 점 · 해안 물 한 칸이면 다른 서명
  {
    const V = require(path.join(ROOT, 'server', 'villages.js'));
    const terr = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'hanbando-terrain.json'), 'utf8'));
    const ZC = require(path.join(ROOT, 'server', 'zone-config')).ZONES;
    const zc = JSON.parse(JSON.stringify(ZC.hanbando));
    const water = (tiles) => ({ size: tiles.length, forEachTile: (fn) => { for (const [x, y] of tiles) fn(x, y); } });
    const W0 = water([[1, 2], [3, 4]]), base = V.routeWorldSig('hanbando', terr, zc, W0);
    const t1 = JSON.parse(JSON.stringify(terr));
    for (const z of Object.keys(t1)) if (z !== 'hanbando') t1[z] = { changed: true };   // 다른 존 지형 절
    if (Array.isArray(t1.hanbando.villages) && t1.hanbando.villages[0]) t1.hanbando.villages[0].name = '바뀐이름';   // 후보 마을 이름
    const z1 = Object.assign({}, zc, { name: '바뀐 존 이름' });   // 이 존의 교역로 밖 칸
    ok(V.routeWorldSig('hanbando', t1, z1, W0) === base, '⑤ ★[T619] 다른 존 지형 · 후보 이름 · 존 이름을 바꿔도 **서명이 같다**(교역로가 남는다)', base);
    const z2 = Object.assign({}, zc, { bridges: (zc.bridges || []).concat([1, 1]) });
    const t2 = JSON.parse(JSON.stringify(terr)); const lk = t2.hanbando.lakes && t2.hanbando.lakes[0];
    if (lk) t2.hanbando.lakes[0] = JSON.parse(JSON.stringify(lk).replace(/(\d+)(\.\d+)?/, (m) => String(+m + 1)));
    const diff = [V.routeWorldSig('hanbando', terr, z2, W0) !== base, !lk || V.routeWorldSig('hanbando', t2, zc, W0) !== base,
      V.routeWorldSig('hanbando', terr, zc, water([[1, 2], [3, 5]])) !== base];
    ok(diff.every(Boolean), '⑤ ★[T619] 다리 한 칸 · 호수 한 점 · 해안 물 한 칸을 바꾸면 **서명이 다르다**', diff.map((d) => (d ? '다름' : '같음')).join(' · '));
  }
  if (!await up()) { console.log('  ✗ 3판 기동 실패'); process.exit(1); }
  await runDays(2);
  const R3 = await jget(`http://localhost:${ZPORT}/routedbg`);
  ok(R3.db > 0, '⑤ [상황] 서명 검사 전에 캐시가 다시 쌓였다', `DB ${R3.db}`);
  await down();
  const TF = path.join(ROOT, 'server', 'hanbando-terrain.json'), CF = path.join(ROOT, 'server', 'zone-config.js');
  const st0 = fs.statSync(TF), sc0 = fs.statSync(CF);
  fs.utimesSync(TF, st0.atime, new Date(st0.mtimeMs + 60000));   // ★내용은 그대로 — **mtime 만** 민다(종전 서명이면 통째로 버리던 일)
  fs.utimesSync(CF, sc0.atime, new Date(sc0.mtimeMs + 60000));
  try {
    if (!await up()) { console.log('  ✗ 4판 기동 실패'); process.exit(1); }
    const R4 = await jget(`http://localhost:${ZPORT}/routedbg`);
    console.log(`  4판(mtime 만 바뀜)  물려받은 ${R4.primed} · 마을 칸 달라 버린 ${R4.stale} · 서명 ${String(R4.sig).slice(0, 60)}…`);
    //   ★[T1410 · 야간 11-20 · nightly-known] 서명 견줌은 **파일 몫**만 — `T1327_ROUTE_FIX` 켬(land1084 기본) 판의 서명 끝에는 도랑 지문(`fix:T1327:<8>` · `_t1327DitchSig` — 지금 세계의
    //     환호 칸)이 붙고, 환호가 다시 실리면 비웠다가 다시 센다(`_t1327DitchRedig`). 이 줄이 재는 것은 "파일 내용이 같으면(mtime 만 바뀜) 서명이 같다"이고 도랑은 판 사이 세계 상태라
    //     그 토막을 뺀다 — 혼자 판 5/5 빨강(물려받은 38/38 · 42/42 · 44/44 = 다 물려받았는데 서명 끝 토막만 다름). 도랑이 바뀐 길을 버리는 것은 ⑥ · 제품 몫(T1327).
    const fileSig = (sg) => String(sg).split('|').filter((p) => !/^fix:T1327:/.test(p)).join('|');
    //     또 `/routedbg` 의 서명 칸은 `state._routeSig || null` 이라, 적재 뒤 환호가 다시 실리면(`_t1327DitchRedig` 가 비움) 다음에 셀 때까지 null 이다(이 판 실측).
    //     적재 문(`_routePrime`)은 **지금 서명과 같은 행만** 싣는다 — 물려받은 수 = DB 행 수가 곧 "서명 같음"의 증거다. 서명 칸이 서 있으면 파일 몫도 견준다.
    ok(R4.primed === R3.db && R3.db > 0 && (R4.sig == null || fileSig(R4.sig) === fileSig(R3.sig)), '⑤ ★★[T619] 파일 mtime 만 바뀌면 옛 경로를 **다 물려받는다**(내용 해시 — 적재 문은 서명이 같은 행만 싣는다)', `물려받은 ${R4.primed}/${R3.db}쌍 · 서명 칸 ${R4.sig == null ? 'null(환호 다시 실림이 비움 · T1327)' : (fileSig(R4.sig) === fileSig(R3.sig) ? '파일 몫 같음' : '파일 몫 다름')}`);
    await down();
  } finally {
    fs.utimesSync(TF, st0.atime, st0.mtime);   // ★원상 복구 — 레포 파일을 바꾼 채로 두지 않는다
    fs.utimesSync(CF, sc0.atime, sc0.mtime);
  }
  ok(Math.round(fs.statSync(TF).mtimeMs) === Math.round(st0.mtimeMs) && Math.round(fs.statSync(CF).mtimeMs) === Math.round(sc0.mtimeMs), '⑤ [정리] 두 파일 mtime 을 되돌렸다');
  //   ⓒ 서명이 다르면(길 규칙 판이 다른 판 — `T619_LOCAL_H` 켬은 서명에 `h:T619` 를 붙인다) 한 쌍도 안 물려받는다(종전 ⑤ 의 뜻 그대로)
  {
    if (!await up(false, { T619_LOCAL_H: '1' })) { console.log('  ✗ 4b판 기동 실패'); process.exit(1); }
    const R5 = await jget(`http://localhost:${ZPORT}/routedbg`);
    console.log(`  4b판(서명 바뀜)  물려받은 ${R5.primed} · 서명 ${String(R5.sig).slice(0, 60)}…`);
    ok(R5.primed === 0 && R5.sig !== R3.sig, '⑤ ★★세계 서명이 다르면 옛 경로를 **한 쌍도 안 물려받는다**', `물려받은 ${R5.primed}쌍`);
    await down();
  }

  // ── ⑥⑦ 선계산 — 사람이 없을 때 스스로 데우되, **루프를 놓아 가며** 데운다 ──
  // ★간격은 줄여서(60ms) 완주를 재고, **유예는 오히려 넉넉히**(90초) 잡는다.
  //   왜 넉넉히: 유예는 **큐가 선 순간**부터 흐르는데 기동이 30초 걸리는 판이 있어서,
  //   짧게 잡으면 하네스가 들여다보기도 전에 창이 닫힌다(실측 — 관측 0회로 떨어졌다).
  //   기본값(250 / 30,000)은 ① 이 따로 확인한다.
  const WGAP = 60, WIDLE = 90000;
  const _cw = _closeWallSteady();
  let DAY5 = Math.max(DAY_MS, Math.ceil(2 * _cw.max));   // ★[T1301] 위 `_closeSeen` 머리 주석
  console.log(`  [T1301] 5판 하루 ${DAY5}ms — 앞 판 마감(판마다 첫날 뺌 ${_cw.n}번) 최대 벽시계 ${_cw.max}ms × 2 와 ${DAY_MS}ms 중 큰 것(판정 밖 · 픽스처)`);
  // ★[T2121 잡일 · 픽스처만] 상자가 한가하면 앞 판 마감이 4.5 ~ 5.8초로 짧게 잡혀 5판 하루가 9 ~ 11.7초가 되고, 그러면 ⑥ 이
  //   "13 ~ 300쌍 남은 채 60초째 안 줆"으로 빨갰다(PM land1146 로그 다섯 판 중 셋 · 이 상자 하루 10초 못 박은 판 남은 13/594 · ioBusy 0/71).
  //   마감이 하루의 절반을 넘은 판이 아니다(같은 env 재보기 판 마감 최대 3.9 ~ 4.0초). 하루 16 ~ 17초 판은 늘 초록(PM 둘 · 이 상자 16.4초 65/0).
  //   읽음(판으로 확인 안 함): 마감 틱에 선계산이 얼면 그 쌍의 떠 있는 일을 다른 문이 버려(`_t1026` "주인이 앞 틱에 안 부른 일은 버린다") 긴 쌍이 날마다 처음부터 —
  //   마감 밖 몫이 가장 긴 쌍보다 짧으면 끝이 안 난다. ⇒ 5판 하루에 바닥 16초를 둔다(실제 하루 24분에는 없는 픽스처 꼴). 단언 · 문턱은 그대로.
  {
    const DAY5_MIN = 16000;
    if (DAY5 < DAY5_MIN) { console.log(`  [T2121] 5판 하루 ${DAY5}ms → 바닥 ${DAY5_MIN}ms(판정 밖 · 픽스처)`); DAY5 = DAY5_MIN; }
    if (+process.env.ROUTE_DAY5_MS > 0) { DAY5 = +process.env.ROUTE_DAY5_MS; console.log(`  [T2121] 5판 하루 못 박음 ${DAY5}ms(ROUTE_DAY5_MS · 흔들림 재현용 · 판정 밖)`); }
  }
  ok(_cw.n >= 3 && _cw.max > 0, '⑥ [상황] 앞 판에서 하루 마감 길이를 실제로 쟀다(0 이면 5판 하루가 붐빔을 모른다)', `${_cw.n}번 · 최대 ${_cw.max}ms`);
  if (!await up(true, { VILLAGE_DAY_MS: String(DAY5), VILLAGE_ROUTE_WARM_GAP_MS: String(WGAP), VILLAGE_ROUTE_WARM_IDLE_MS: String(WIDLE) })) {
    console.log('  ✗ 5판 기동 실패'); process.exit(1);
  }
  // ★유예 시계는 **큐가 선 순간**부터 흐른다(`_routeWarmBuild`). /health 가 뜬 시각이 아니다 —
  //   마을 시뮬 init 이 더 늦게 끝나므로, 부팅 시각으로 재면 판정이 기동 속도에 흔들린다.
  let W0 = await jget(`http://localhost:${ZPORT}/routedbg`);
  for (let i = 0; i < 60 && !(W0.warmTotal > 0); i++) { await sleep(500); W0 = await jget(`http://localhost:${ZPORT}/routedbg`); }
  const tQ = Date.now();
  ok(W0.warmTotal > 20, '⑥ [상황] 데울 쌍이 실제로 잡혔다(마을마다 가까운 N곳)', `${W0.warmTotal}쌍 · 남은 ${W0.warmLeft}`);
  ok(W0.warmGapMs === WGAP && W0.warmIdleMs === WIDLE, '⑦ [상황] 이 판의 예산이 실제로 먹혔다(사본이 아니라 서버가 말한다)',
    `간격 ${W0.warmGapMs}ms · 유예 ${W0.warmIdleMs}ms`);

  // ── ⑦b **부팅 유예** — 큐가 선 직후에는 한 쌍도 안 데운다.
  //   ★★[T89] 유예의 **뜻이 좁아졌다**: 종전엔 "마지막 사람이 나간 지"였고 지금은 "**부팅한 지**"다.
  //     T42-b 가 그 유예에 준 이유는 두 갈래였다 — ① 막 나간 사람이 곧바로 돌아온다 ② 재기동 = 접속이 몰리는 때.
  //     ①은 한 걸음이 2.4초일 때만 아팠고 T85 뒤 31ms 다 ⇒ 지워졌다. ②는 여전히 참이라 남았다.
  //   ★★밖에서 시계로 재면 안 된다 — 유예는 **큐가 선 순간**부터 흐르는데 그 순간을 밖에서 모른다
  //     (`up()` 가 /health 를 기다린 뒤 마을 init 이 더 걸린다). 한 판이 그것 때문에 1쌍 차이로 떨어졌다.
  //     ⇒ 서버가 **남은 유예**(`warmIdleLeftMs`)를 그대로 말하고, 그게 남아 있는 동안만 판정한다.
  let idleN = 0, idleBad = 0, idleWorst = '';
  for (let i = 0; i < 80; i++) {
    const W = await jget(`http://localhost:${ZPORT}/routedbg`);
    if (!(W.warmIdleLeftMs > 1000)) break;      // 유예가 곧 끝난다 — 여기서 멈춘다
    idleN++;
    if (W.warmLeft !== W.warmTotal) { idleBad++; if (!idleWorst) idleWorst = `남은 ${W.warmLeft}/${W.warmTotal} (유예 ${W.warmIdleLeftMs}ms 남았는데)`; }
    await sleep(400);
  }
  ok(idleN >= 8, '⑦ [상황] 유예 창을 실제로 여러 번 들여다봤다(자명 통과 금지)', `${idleN}회 · 간격 400ms`);
  ok(idleN * 400 / WGAP > 30, '⑦ [상황] 그 창이 충분히 넓다(유예가 없었다면 수십 쌍은 데워졌을 창)',
    `${idleN * 400}ms ÷ ${WGAP}ms = 약 ${Math.round(idleN * 400 / WGAP)}쌍`);
  ok(idleBad === 0, '⑦ ★★부팅 유예가 지켜진다 — 그 창 안에서는 **한 쌍도 안 데운다**',
    idleBad ? `${idleBad}/${idleN}회 위반 · 첫 사례 ${idleWorst}` : `${idleN}회 전부 0쌍`);

  // ── ★★[T89 2026-09-04 재민 확정] ⑦d **접속 중에도 데운다** ─────────────────────
  //   T42-b 는 *"사람이 있으면 멈춘다"* 였다 — 한 걸음이 최대 2,393ms 라 사람이 붙어 있을 때 데우면
  //   경계 스파이크를 평시 스파이크로 바꾸는 것뿐이었기 때문이다. T85 가 그 전제를 없앴다(최악 31ms).
  //   ⇒ 이 절은 그 정책 변경이 **실제로 일어났는지**를 잰다. 자명 통과 금지가 이 절의 전부다:
  //     ⓐ 사람이 **정말로** 붙어 있는지(서버가 `humans` 로 말한다 — 하네스가 세지 않는다)
  //     ⓑ 그 창 안에서 남은 쌍이 **실제로 줄었는지**(종전 정책이면 0이다 — 그게 대조다)
  //     ⓒ 그러는 동안 한 조각이 **예산 안**인지(T85 가 산 그것을 여기서도 지키는지)
  //   ⚠부팅 유예가 끝나기를 **먼저** 기다린다 — 유예 안에서 재면 "안 데운다"가 정책 때문인지
  //     유예 때문인지 갈리지 않는다(그러면 이 절이 ⑦b 를 두 번 재는 꼴이다).
  for (let i = 0; i < 300; i++) {
    const W = await jget(`http://localhost:${ZPORT}/routedbg`);
    if (!(W.warmIdleLeftMs > 0)) break;
    await sleep(Math.min(2000, W.warmIdleLeftMs + 100));
  }
  let wsA = null;
  try { wsA = await connectWs('name=%EB%8D%B0%EC%9A%B0%EA%B8%B0%EC%86%90%EB%8B%98'); } catch (e) { wsA = null; }
  // ★[T1033] 서버가 **사람이 있다**고 말할 때까지(`/routedbg` humans · 서버 권위) · 종전 1.5초 잠 · 상한 = 접속 welcome 상한과 같은 20초(그물 · 아래 [상황] 이 이름을 댄다)
  if (wsA) { const _t0 = Date.now(); while (Date.now() - _t0 < 20000) { const W = await jget(`http://localhost:${ZPORT}/routedbg`); if ((W.humans | 0) >= 1) break; await sleep(100); } }
  ok(!!(wsA && wsA.welcome), '⑦d [상황] 사람 하나가 **실제로 접속했다**(가짜 플래그가 아니라 진짜 ws)',
    wsA && wsA.welcome ? `pid ${wsA.welcome.pid || wsA.welcome.playerId || '?'}` : '접속 실패');
  const Wc0 = await jget(`http://localhost:${ZPORT}/routedbg`);
  ok((Wc0.humans | 0) >= 1, '⑦d [상황] 서버도 **사람이 있다**고 말한다(그래야 아래가 뜻을 갖는다)', `humans=${Wc0.humans}`);
  ok(Wc0.warmLeft > 20, '⑦d [상황] 아직 데울 쌍이 넉넉히 남아 있다', `남은 ${Wc0.warmLeft}/${Wc0.warmTotal}`);
  //   ★§0-ⓑ 표를 여기서 만든다 — "접속 중 워밍의 비용"은 데운 쌍 수만으로는 못 읽는다.
  //     `ioBusy` 가 참인 비율(=정책이 아니라 **일**이 멈춘 비율)과 `pathDrop`(다른 탐색이 슬롯을 뺏은 수)을
  //     같이 재야 왜 느린지가 갈린다. 서버가 말하는 값만 쓴다(하네스가 세지 않는다 · 사본 금지).
  const P0c = await jget(`http://localhost:${ZPORT}/perf?reset=1`);   // ★[T185] 창을 열기 직전에 **서버 루프 히스토그램 영점**
  const pr0 = (P0c.econTick && P0c.econTick.probe) || {};
  const tC = Date.now();
  let Wc = Wc0, humanSeen = 0, look = 0, busySeen = 0;
  let hcMax = 0, hcLast = Date.now(), hcN = 0, hcStop = false;
  const hcPing = (async () => {
    while (!hcStop) {
      try { await fetch(`http://localhost:${ZPORT}/health`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(30000) });
        const t = Date.now(); hcN++; if (t - hcLast > hcMax) hcMax = t - hcLast; hcLast = t; } catch (e) {}
      await sleep(100);
    }
  })();
  //   ★[T1301] 창은 **하루 하나를 통째로 품는다** — 하루 마감 하나가 창 안에 들고(아래 "서버가 계속 대답한다" 는 창 안 가장 무거운 작업 = 마감과 견주는 판정이다 ·
  //     창에 마감이 없으면 틱 하나와 루프 최대를 견주게 된다 — 뜻 없는 비교), 창 길이 ≥ max(30초, 5판 하루)(마감 몫과 마감 밖 몫을 둘 다 — 선계산은 마감 밖에서만 돈다).
  //     종전 창(30초)은 3초 하루의 열 날이었다. 5판 하루가 붐빔 때문에 길어지면(위 `DAY5`) 30초 창은 마감 하나(두 코어 부하 판 벽시계 ~22초)에 거의 다 먹혀
  //     "데운 쌍 0" 이 정책이 아니라 창 탓으로 났다(T1301 재현 — 하루 45초 판 32초 창 0쌍). 종전 일찍 끝(20쌍)은 그대로(마감이 든 뒤).
  //     대조는 그대로 산다 — "사람 있으면 멈춘다" 정책이면 하루를 통째로 기다려도 0쌍이다(미끼로 잰다).
  let closeIn = false;
  const WIN_C = Math.max(30000, DAY5);
  for (let i = 0; (Date.now() - tC) < WIN_C + DAY5; i++) {
    await sleep(400);
    Wc = await jget(`http://localhost:${ZPORT}/routedbg`);
    look++; if ((Wc.humans | 0) >= 1) humanSeen++; if (Wc.ioBusy) busySeen++;
    if (!closeIn) { const Pq = await jget(`http://localhost:${ZPORT}/perf`); closeIn = ((Pq && Pq.events) || []).some((e) => e && e.kind === 'econ_day' && e.t >= tC); }
    if (closeIn && (Wc0.warmLeft - Wc.warmLeft >= 20 || (Date.now() - tC) >= WIN_C)) break;
  }
  ok(closeIn, '⑦d [상황] 창 안에 하루 마감이 실제로 들었다(아래 "계속 대답한다" 가 견줄 무거운 작업)', `창 ${Math.round((Date.now() - tC) / 1000)}초 · 5판 하루 ${DAY5}ms`);
  hcStop = true; await hcPing;
  const warmedWithHuman = Wc0.warmLeft - Wc.warmLeft;
  const secC = Math.max(1, Math.round((Date.now() - tC) / 1000));
  const P1c = await jget(`http://localhost:${ZPORT}/perf`);
  const prC = (P1c.econTick && P1c.econTick.probe) || {};
  // ★★[T185 2026-09-12] **증인을 바꿨다 — 하네스 시계 → 서버 자신의 눈.**
  //   종전 판정은 하네스가 `/health` 를 100ms 마다 찔러 **응답 간격**을 재고 1500ms 를 문턱으로 삼았다.
  //   그 수에는 서버가 막힌 시간뿐 아니라 **하네스 제 이벤트 루프 지연·fetch 왕복**이 섞인다 —
  //   2코어 상자에서 러너가 돌면 그게 커져서, 09-12 야간 전수에서 **1506ms 로 6ms 차이로** 빨갰다
  //   (단독 실행은 472ms · 같은 코드 · 같은 정책). 정책은 멀쩡한데 자가 흔들린 것이다(족보 ⑩).
  //
  //   ⇒ 이제 **서버가 제 이벤트 루프 지연을 말한다**(`/perf` 의 `loop` — 창을 열 때 `?reset=1` 로 영점).
  //   문턱도 지어내지 않는다: 같은 창에서 서버가 기록한 **가장 무거운 작업**(`events` 링의 최대 ms)과 견준다.
  //     · 조각나 있으면 → 루프가 한 번에 막힌 최대는 그 작업 하나보다 **작다**.
  //     · 슬라이서를 빼면(= 종전 "한 걸음") → 그 작업이 통째로 루프를 막으므로 둘이 **같아진다**.
  //   실측(단독 · 조용한 판): 루프 max 288ms vs 가장 무거운 작업 econ_day 2217ms — 8배 차이.
  const _lp = P1c.loop || {};
  const _ev = (P1c.events || []).filter((e) => e && e.t >= tC);
  const _evMax = _ev.reduce((m, e) => Math.max(m, e.ms || 0), 0);
  const _evTop = _ev.slice().sort((a, b) => (b.ms || 0) - (a.ms || 0)).slice(0, 3).map((e) => `${e.kind} ${e.ms}ms`).join(' · ');
  console.log(`      서버 루프 지연 p50 ${_lp.p50} · p95 ${_lp.p95} · p99 ${_lp.p99} · max ${_lp.max} (n=${_lp.n}) · sliceMs ${P1c.sliceMs}`);
  console.log(`      창 안 무거운 작업 ${_ev.length}건 · 최대 ${_evMax}ms · 상위 ${_evTop || '없음'}`);
  console.log(`      (참고) 하네스가 잰 /health 응답 간격 최대 ${hcMax}ms — **판정이 아니라 관측**이다(부하를 탄다)`);
  console.log(`  §0-ⓑ 접속 중 워밍 — ${secC}초 · 데운 쌍 ${warmedWithHuman} (${(warmedWithHuman / secC).toFixed(2)}쌍/초)`);
  console.log(`      ioBusy 참 ${busySeen}/${look} (${Math.round(busySeen / Math.max(1, look) * 100)}%) · pathJobs +${(prC.pathJobs | 0) - (pr0.pathJobs | 0)} · pathDrop +${(prC.pathDrop | 0) - (pr0.pathDrop | 0)}`);
  console.log(`      /health 응답 간격 최대 ${hcMax}ms (${hcN}회) — 종전 T42-b 실측 2,687ms`);
  // ⚠**내내**로 잰다(느슨하게 풀지 않는다). 한때 39/44 로 떨어졌는데 원인은 정책이 아니라
  //   조용한 손님이 30초 만에 쫓겨난 것이었다(`connectWs` 의 심장박동 주석) — 그 자리를 고쳤다.
  ok(humanSeen === look && look >= 5,
    '⑦d [상황] 재는 **내내** 사람이 붙어 있었다(중간에 끊겼으면 이 절은 헛것이다)',
    `${humanSeen}/${look}회`);
  ok(warmedWithHuman > 0, '★★⑦d **접속 중에도 데운다** — 종전 정책이었다면 0이다(T42 회부 2 종결)',
    `${secC}초 동안 ${warmedWithHuman}쌍 (남은 ${Wc0.warmLeft} → ${Wc.warmLeft})`);
  ok(_evMax > 0 && (_lp.max | 0) >= 0,
     '⑦d [상황] 창 안에서 서버가 **무거운 작업을 실제로 했다**(0이면 아래가 자명 통과다)',
     `가장 무거운 ${_evMax}ms · 루프 max ${_lp.max}ms`);
  ok(_evMax > 0 && _lp.max < _evMax,
     '★★⑦d 사람이 붙어 있는 동안 **서버가 계속 대답한다** — 가장 무거운 작업조차 루프를 한 번에 그만큼 막지 않는다(조각 · 종전 한 걸음 2,687ms)',
     `루프 max ${_lp.max}ms < 가장 무거운 작업 ${_evMax}ms`);
  {
    const Pc = await jget(`http://localhost:${ZPORT}/perf`);
    const pr = (Pc.econTick && Pc.econTick.probe) || {};
    const slice = Pc.sliceMs | 0;
    ok((pr.pathJobs | 0) > 0, '⑦d [상황] 재개형으로 판 길이 실제로 있다', `${pr.pathJobs}쌍`);
    ok((pr.pathSliceMax | 0) <= slice + (pr.pathChunkMax | 0) + 20,
      '★⑦d 접속 중에도 **한 조각이 예산 안**이다(T85 가 산 것을 정책이 안 깎았다)',
      `한 조각 최대 ${pr.pathSliceMax}ms ≤ 예산 ${slice}ms + 알갱이 ${pr.pathChunkMax}ms + 20ms`);
  }
  // ⑦e ★`ioBusy` 술어는 **그대로다** — 지금 밀려 있는 쓰기가 있으면 손을 뗀다.
  //   (정책을 풀면서 이것까지 풀면 `e2e-rumor ⑦`("부재 0일")이 되돌아온다.)
  {
    const src = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
    const body = (() => { const i = src.indexOf('function _routeWarmStep'); if (i < 0) return '';
      const j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j > 0 ? j : src.length); })();
    ok(body.length > 300, '⑦e [상황] `_routeWarmStep` 본문을 통째로 잡았다(창이 짧으면 아래가 헛것이다)', `${body.length}자`);
    ok(/d\.ioBusy && d\.ioBusy\(\)/.test(body), '★★⑦e `ioBusy` 술어가 **살아 있다** — 밀려 있는 쓰기가 있으면 손을 뗀다');
    ok(!/isNpc\)\s*\{[^}]*return/.test(body), '★⑦e 사람 존재로 **멈추는 줄이 없다**(정책이 실제로 풀렸다 — 주석이 아니라 코드로)');
    ok(/ROUTE_WARM_GAP_MS/.test(body) && /ROUTE_WARM_IDLE_MS/.test(body),
      '⑦e 두 수(유예·간격)는 **그대로 쓰인다** — 새 손잡이 0');
  }
  if (wsA) await closeWs(wsA);

  // ── ⑦c 데우는 동안 **서버가 계속 대답하는가**. /health 를 100ms 로 두드려 응답 간격 최대를 잰다.
  //   ⚠한 걸음(A*) 동안은 어차피 막힌다 — 못 줄인다(정본 수술 금지 · 재개 가능 A* 는 회부).
  //   그래서 판정은 "**걸음보다 오래** 막히지 않는다" 다: 걸음이 끝나면 곧바로 대답해야 한다.
  let hMax = 0, hLast = Date.now(), hN = 0;
  let hStop = false;
  const hPing = (async () => {
    while (!hStop) {
      try { await fetch(`http://localhost:${ZPORT}/health`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(30000) }); const t = Date.now(); hN++; if (t - hLast > hMax) hMax = t - hLast; hLast = t; }
      catch (e) { /* 막혀서 실패한 것도 간격에 그대로 잡힌다 */ }
      await sleep(100);
    }
  })();
  const tWarm = Date.now();
  let W1 = W0;
  // ★★[T340 2026-09-21 · T322 문법] **예산이 아니라 조건으로 기다린다.**
  //   종전은 `for (i<150) sleep(2000)` = 300초 예산이었다. 09-20 야간 러너에서 ⑥이 빨갰고
  //   (남은 562/579 — 선계산이 **거의 안 돈** 모양), 단독 재현은 초록이었다(완주 66초).
  //   ⇒ 예산을 늘리는 건 같은 병을 키우는 것이다. **진전이 있는 한 기다리고, 멈추면 그 이유를 말한다.**
  //   멈추는 이유는 코드가 이미 갖고 있다 — `_routeWarmStep` 의 문 셋:
  //     ⓐ `ioBusy` 가 참이면 손을 뗀다(러너 부하에서 날아가는 central 쓰기가 몰리면 여기서 굶는다)
  //     ⓑ 부팅 유예가 안 지났다   ⓒ 걸음 사이 쉼이 안 지났다
  //   어디서 멈췄는지가 곧 결함의 이름이다(T322 e2e-conn ② 와 같은 꼴 · 상한 600초는 **표에만**).
  // ★★[T2244 · 족보 1670 PM 결정 = 제품은 그대로] ⑥ 완주는 **제품이 실제로 하는 것**을 셈한다.
  //   판 도중 선계산 줄이 다시 서면(`_routeWarmBuild` — 길 막혀 캐시 쌍 버림 · 무효화) 부팅 유예(이 판 WIDLE 90초)가 한 번 더 돈다
  //   (T2230 뿌리 · 고침 초안 둘은 정본 1020 을 날 366 에서 갈라 안 받음). 그래서 기다림의 몫 = (N + 1) × 유예 + 데우는 몫이다.
  //     ⓐ 유예 문 안(서버가 말하는 `warmIdleLeftMs` > 0)은 멈춤이 아니다 — 제품이 이름 붙인 기다림
  //     ⓑ 멈춤(STALL 60초) · 상한(데우는 몫 510초 + (N + 1) × 유예)은 그 밖의 시간에만
  //     ⓒ 다시 섬이 비정상이면(같은 쌍이 R6_REQ_MAX 번 넘게 다시 줄에 듦 · 또는 N > R6_N_MAX) 빨강 그대로 — 되풀이해 버려지는 꼴
  //   N 은 서버 셈(`warmDbg.t2244.builds` · 폴링 사이 다시 섬도 놓치지 않음).
  const R6_REQ_MAX = 3, R6_N_MAX = 12, R6_WORK_MS = 600000 - WIDLE;
  const _b0 = ((W0.warmDbg || {}).t2244 || {}).builds | 0;
  const r6Judge = (o) => {   // ★[T2244] ⑥ 판정 식 하나(아래 미끼 표본도 같은 식을 지난다)
    const lim = (o.n + 1) * o.widle + R6_WORK_MS;
    const bad = o.maxReQ > R6_REQ_MAX || o.n > R6_N_MAX;
    return { ok: o.left === 0 && !bad && o.ms <= lim, lim, bad };
  };
  let r6 = { n: 0, maxReQ: 0, maxReKey: '' };
  {
    const STALL_MS = 60000;                  // 유예 문 밖에서 이만큼 **한 쌍도 안 줄면** 멈춘 것으로 본다
    let lastLeft = W0.warmLeft, lastMove = Date.now(), busyN = 0, pollN = 0, idleWaitN = 0;
    for (;;) {
      await sleep(2000);
      W1 = await jget(`http://localhost:${ZPORT}/routedbg`);
      pollN++;
      if (W1.ioBusy) busyN++;
      const T = (W1.warmDbg || {}).t2244 || {};
      const n = Math.max(0, (T.builds | 0) - _b0);
      if (n !== r6.n) { r6.n = n; lastLeft = W1.warmLeft; lastMove = Date.now(); }   // 줄이 다시 섰다 = 새 줄의 남은 수부터
      r6.maxReQ = T.maxReQ | 0; r6.maxReKey = T.maxReKey || '';
      if (W1.warmLeft < lastLeft) { lastLeft = W1.warmLeft; lastMove = Date.now(); }
      if ((W1.warmIdleLeftMs | 0) > 0 && W1.warmLeft > 0) { idleWaitN++; lastMove = Date.now(); }   // ⓐ
      if (W1.warmLeft <= 0) break;
      if (r6.maxReQ > R6_REQ_MAX || r6.n > R6_N_MAX) { console.log(`    ↳ ⚠다시 섬이 비정상 — 줄 다시 섬 ${r6.n}번 · 같은 쌍 최다 ${r6.maxReQ}번(${r6.maxReKey})`); break; }   // ⓒ
      if (Date.now() - tWarm > (r6.n + 1) * WIDLE + R6_WORK_MS) { console.log(`    ↳ ⚠상한 — ${Math.round((Date.now() - tWarm) / 1000)}초 > (N ${r6.n} + 1) × ${WIDLE / 1000}초 + ${R6_WORK_MS / 1000}초 · 남은 ${W1.warmLeft}`); break; }   // ⓑ
      if (Date.now() - lastMove > STALL_MS) {
        console.log(`    ↳ ⚠선계산이 유예 문 밖에서 ${Math.round((Date.now() - lastMove) / 1000)}초째 **한 쌍도 안 줄었다** — 남은 ${W1.warmLeft}/${W1.warmTotal}`);
        console.log(`      ↳ 멈춘 자리: ioBusy ${W1.ioBusy} (폴링 ${busyN}/${pollN} 회에서 참) · ioQuietMs ${W1.ioQuietMs} · 유예 ${W1.warmIdleMs}ms(남은 ${W1.warmIdleLeftMs}ms) · 간격 ${W1.warmGapMs}ms · 줄 다시 섬 ${r6.n}번`);
        break;
      }
    }
    const L = ((W1.warmDbg || {}).t2244 || {}).log || [];
    console.log(`    ↳ 조건 대기 — 폴링 ${pollN}회 · 그중 ioBusy 참 ${busyN}회(${pollN ? Math.round(100 * busyN / pollN) : 0}%) · 유예 문 안 ${idleWaitN}회 · 줄 다시 섬 ${r6.n}번(같은 쌍 최다 ${r6.maxReQ}번) · 선 때(초 · 쌍) ${L.slice(_b0 ? _b0 - 1 : 0).map((r) => Math.round(r[0] / 1000) + '·' + r[1]).join(' ')}`);
  }
  const warmMs = Date.now() - tWarm;
  hStop = true; await hPing;
  // ★선계산의 **대가**도 같이 적는다 — A* 한 번이 100~2,400ms 라 그 걸음 동안은 루프가 막힌다.
  //   그래서 사람이 없고 + 유예가 지나고 + 걸음 사이를 쉰 뒤에만 돈다. 숨기지 않고 수치로 남긴다.
  const WP = await jget(`http://localhost:${ZPORT}/perf`);
  const wRouteMax = (WP.econTick && WP.econTick.probe) ? (WP.econTick.probe.routeMax | 0) : 0;
  console.log(`  5판(선계산)  ${W0.warmTotal}쌍 중 남은 ${W1.warmLeft} · 캐시 메모리 ${W1.mem} · DB ${W1.db} · 완주 ${(warmMs / 1000).toFixed(0)}초`);
  console.log(`    ↳ 데우는 동안 이벤트 루프 최대 막힘 ${WP.loop ? WP.loop.max : '?'}ms (p99 ${WP.loop ? WP.loop.p99 : '?'}) · 한 걸음 최대 ${wRouteMax}ms`);
  console.log(`    ↳ /health 응답 간격 최대 ${hMax}ms (${hN}회 두드림) — **걸음보다 오래 막히면 안 된다**`);
  console.log(`    ↳ 폴링 재시도 ${_netRetry}회 (끊긴 소켓 재접속 — 0이 정상, 러너 부하에서만 는다)`);
  { const J = r6Judge({ left: W1.warmLeft, n: r6.n, ms: warmMs, maxReQ: r6.maxReQ, widle: WIDLE });
    ok(J.ok, '⑥ ★★선계산이 **완주한다**(★[T89] 접속 여부와 무관하게 · ★[T2244] 줄이 다시 선 만큼 유예를 셈)',
      `남은 ${W1.warmLeft}/${W1.warmTotal} · 줄 다시 섬 N ${r6.n}번(같은 쌍 최다 ${r6.maxReQ}번 ≤ ${R6_REQ_MAX}) · 걸린 ${Math.round(warmMs / 1000)}초 ≤ (N+1) × ${WIDLE / 1000} + ${R6_WORK_MS / 1000} = ${Math.round(J.lim / 1000)}초`);
    // ★[T2244] 미끼(바꾼 자리 = 판정 식에 넣는 표본 하나씩) — 선계산을 끈 꼴(남은 = 처음 총수 · 다시 섬 0) · 같은 쌍이 되풀이해 버려지는 꼴 → 둘 다 빨강이어야
    const bOff = r6Judge({ left: W0.warmTotal, n: 0, ms: warmMs, maxReQ: 0, widle: WIDLE });
    const bRep = r6Judge({ left: 0, n: 5, ms: warmMs, maxReQ: R6_REQ_MAX + 1, widle: WIDLE });
    ok(!bOff.ok && !bRep.ok, '⑥ ★미끼 off · rep(바꾼 자리 하나씩 — 남은 쌍 그대로 / 같은 쌍 다시 줄에 4번) → 같은 판정 식이 둘 다 빨강', `off ${bOff.ok ? '초록(✗)' : '빨강'} · rep ${bRep.ok ? '초록(✗)' : '빨강'}`); }
  ok(warmMs >= W0.warmTotal * WGAP * 0.7, '⑦ ★간격이 실제로 지켜진다(걸음 사이를 쉬었다)',
    `완주 ${warmMs}ms ≥ ${W0.warmTotal}쌍 × ${WGAP}ms × 0.7 = ${Math.round(W0.warmTotal * WGAP * 0.7)}ms`);
  ok(hN > 100, '⑦ [상황] /health 를 실제로 여러 번 두드렸다(자명 통과 금지)', `${hN}회`);
  ok(wRouteMax > 0, '⑦ [상황] 데우는 동안 A* 가 실제로 돌았다(자명 통과 금지)', `한 걸음 최대 ${wRouteMax}ms`);
  ok(hMax <= wRouteMax + 1500, '⑦ ★★데우는 동안에도 서버가 대답한다 — **한 걸음보다 오래 막히지 않는다**',
    `응답 간격 최대 ${hMax}ms ≤ 걸음 ${wRouteMax}ms + 1500ms`);
  ok(W1.mem >= W0.warmTotal, '⑥ 데운 만큼 캐시에 들어갔다', `메모리 ${W1.mem} ≥ ${W0.warmTotal}`);
  const A6 = await jget(`http://localhost:${ZPORT}/routedbg?audit=8`);
  ok(A6.audit && A6.audit.mismatch === 0, '⑥ ★선계산한 경로도 재계산과 **비트 동일**', A6.audit ? `불일치 ${A6.audit.mismatch}/${A6.audit.n}` : '감사 실패');
  // ★그리고 그 뒤 게임일 경계에서는 팔 길이 없어야 한다 — 이 배치의 목적 그 자체다.
  //   ⚠`routeCold` 는 **누계**다(선계산이 판 579 가 들어 있다) — 완주 시점부터의 **증분**으로 잰다.
  //   누계로 재면 "선계산이 판 것"을 "경계에서 판 것"으로 오독한다(첫 판이 그랬다: 585 회).
  const P6a = await jget(`http://localhost:${ZPORT}/perf`);
  const cold0 = (P6a.econTick && P6a.econTick.probe) ? P6a.econTick.probe.routeCold : 0;
  const day0 = (P6a.econTick && P6a.econTick.days) ? P6a.econTick.days : 0;
  const _seen6 = new Map();   // ★[T884] 선계산 뒤 날마다의 `last`(아래 캐러밴 조각 표)
  const _lastDay0 = (P6a.econTick && P6a.econTick.last) ? P6a.econTick.last.day : null;
  const P6 = await runDays(day0 + 3, _seen6);
  const pr6 = P6 && P6.econTick ? P6.econTick.probe : {};
  const dCold = (pr6.routeCold || 0) - cold0;
  console.log(`  5판(선계산 뒤 3일)  콜드 증분 **${dCold}** (누계 ${cold0} → ${pr6.routeCold}) · 적중 ${pr6.routeHit}`
    + ` · 조각 최대 ${P6 && P6.econTick.last ? P6.econTick.last.maxChunk + 'ms(' + P6.econTick.last.maxChunkAt + ')' : '?'}`);
  ok(dCold <= 5, '⑥ ★★선계산 뒤 경계에서 **거의 안 판다**', `3일 동안 새로 판 길 ${dCold}쌍`);
  { const CA = ((await jget(`http://localhost:${ZPORT}/routedbg`)).warmDbg || {}).coldAfter || {};   // ★[T2230] 표(판정 아님) — 선계산이 끝난 뒤 콜드로 판 쌍이 데울 쌍 안(그 뒤 길이 막혀 버려진 쌍 · 족보 1343 ①)인가 밖(마을마다 가까운 N 곳 밖)인가
    console.log(`    ↳ ⑥ 표(판정 아님) — 선계산 뒤 콜드: 데울 쌍 안 ${CA.warmSet | 0}(그때 다시 데울 줄에 있던 것 ${CA.queued | 0}) · 밖 ${CA.outside | 0}${CA.keys && CA.keys.length ? ' · ' + CA.keys.slice(0, 20).join(' ') : ''}(쌍:w안/o밖:날[:q줄에 있었음]:re다시 줄에 든 수)`); }
  // ★★[T797 2026-10-18] 이 줄은 **콜드 A\* 가 가장 큰 조각이던 시절**(T42 — 캐러밴 조각 242~482ms)의 증인이었다.
  //   지금은 선계산 뒤 조각이 모두 예산 근처(16~67ms)이고 '캐러밴' 꼬리표 아래엔 A* 말고도 일이 있다
  //   (몸 장부 `_t681Day` · 어장 상한 `refreshAllFishSustain` · 캐러밴 동기). 그래서 **꼬리표가 무엇이냐**는 벽시계 경주다 —
  //   단독 판 착지 앞(`1e22aa3b`) 2/7 · 뒤(`1d10c0cf`) 3/7 · 머지 점마다 0~1/3~4 · T661·T681 을 꺼도 빨강(16ms caravan · 보고/T797).
  //   ⇒ 뜻(캐러밴 조각이 크다 = 그 조각이 A* 를 팠다)을 **벽시계 아닌 셈**으로 잰다: 하루를 더 돌려 그 하루가 낀 창의
  //     콜드 증분(`routeCold` — 위 줄과 같은 셈)을 읽고, 그날 가장 큰 조각이 캐러밴이면 그 창의 콜드가 0 이어야 한다
  //     (A* 를 안 팠으면 그 조각은 A* 가 아니다). 창은 앞 읽기 뒤 ~ 이 읽기까지라 그날을 반드시 덮는다 — 콜드가 다른 날에 났어도
  //     빨강 쪽으로 센다(무르게 만들지 않는다). 새 수 0 — 날 하나 · `routeCold` · `maxChunkAt` 는 이 하네스가 이미 읽는 값.
  const _d6 = P6 && P6.econTick ? P6.econTick.days : 0;
  const P6L = await runDays(_d6 + 1, _seen6);
  const _prL = P6L && P6L.econTick ? P6L.econTick.probe : {};
  const dLast = (_prL.routeCold || 0) - (pr6.routeCold || 0);
  //   ★[T910 ⓪] 콜드(`routeCold`)는 **다 판 길**만 센다(`_routeStore` — 다 파인 그 자리 · T85). 재개형 일이 슬롯을 서로 버리면(T896 끔의 되살림 줄)
  //     A* 를 계속 파는데도 콜드는 0 이다 — 이 줄이 그때 자명 통과였다. ⇒ 그 창에 **시작한 교역로 일**(`pathJobs` — 같은 `/perf` 칸 · 새 수 0)도 같이 센다(더 엄하게).
  const dJobs = (_prL.pathJobs || 0) - (pr6.pathJobs || 0);
  const _mAt = P6L && P6L.econTick.last ? P6L.econTick.last.maxChunkAt : null;
  //   ★[T828] 캐러밴 조각은 속 이름 셋(`caravan_body` · `caravan_fish` · `caravan_sync`)으로 갈렸다 — 셋 = 종전 `caravan`(단언 무변).
  //   ★[T851] `caravan_sync` 안은 다시 셋(`caravan_sync:cold` · `:resume` · `:spawn`) — 넷 다 종전 `caravan_sync`(단언 무변).
  const _isCar = (s) => s === 'caravan' || s === 'caravan_body' || s === 'caravan_fish' || s === 'caravan_sync' || /^caravan_sync:/.test(s || '');
  //   ★★[T933 2026-10-26 · T929 회부 1 · ★PM 10-26 ⓑ] **⑥ 은 캐러밴 조각의 크기로 본다**(꼬리표 경주 → 크기) — 단언은 아래 ⑥ 표 자리(날마다 칸을 다 읽은 뒤).
  //     T929 로 도착 귀환 길 동기 A* 가 사라지자 남은 캐러밴 조각은 다 예산 크기(14~25ms)가 됐다. 그러자 종전 셈(그날 가장 큰 조각이 캐러밴 꼬리표 +
  //     그 창 콜드 · 교역로 일 시작 — T797 · T910)이 다시 T797 의 벽시계 경주가 됐다 — 재개형 일(먼 쌍 새 출발 · 재라우팅 · 귀환)이 그 창에 하나라도 오고
  //     예산 크기 조각끼리의 경주에서 캐러밴이 이기면 빨강(T929 켬 10판 중 1판 · 20ms 출발 조각 · 보고/T929 §2).
  //     ⇒ 이 줄이 지키는 것(캐러밴 조각이 A* 를 통째로 판 **큰 조각**)을 크기로 직접 잰다: 선계산 뒤 날마다(`P6a` 다음 날 ~ `P6L` 날 · 아래 ⑥ 표의 그 날들)
  //       캐러밴 조각 **전부**(속 이름 `caravan_body` · `caravan_fish` · `caravan_sync` · `caravan_sync:*` — T828 · T851 · `stages['<이름>·max']` · T513 칸 ·
  //       그리고 그날 가장 큰 조각이 캐러밴 꼬리표면 그 값)의 최대가 ⑦d 식 상한(`sliceMs + pathChunkMax + 20` — ⑥ 표가 이미 찍던 값 · 새 수 0) 안이어야 한다.
  //     더 엄한 쪽: 종전엔 마지막 하루(`P6L` 날)의 **가장 큰** 조각만 봤다 — 이제 선계산 뒤 본 날 전부 · 캐러밴 조각 전부를 본다(동기 A* 가 둘째 날에 와도 문다).
  //     더 무른 쪽: 상한 안의 재개형 조각(그 창의 콜드 · 일 시작 > 0)은 이제 초록이다 — PM 10-26 ⓑ 가 고른 뜻 그대로(T929 끔 빨강 139 · 182 · 64ms 는 상한 45~48 밖 · 켬 빨강 20ms 는 49 안).
  //     콜드 · 일 시작은 그 단언 줄에 그대로 찍는다(판정 아님 · 읽는 값 무변).
  // ★★[T884 2026-10-23 · ★PM 10-23 ⓑ] **캐러밴 조각 표 — 판정 아님(출력만).** T854 가 이 자리에 세운 한 조각 상한 줄은
  //   오늘 main 12판 중 8판 빨강이었다(넘는 것은 전부 `caravan_sync` · 보고/T854). `caravan_sync` 를 깎는 카드(T851)가 끝날 때까지
  //   ⑥ 은 위 종전 단언 그대로이고, 상한 줄은 **표로만** 남긴다: 선계산 뒤 날마다(`P6a` 다음 날 ~ `P6L` 날) 속 이름 셋
  //   (`caravan_body` · `caravan_fish` · `caravan_sync` — T828) 각각의 가장 큰 조각(`stages['<이름>·max']` · T513 칸)과
  //   ⑦d 식 상한(`sliceMs + pathChunkMax + 20`) · 64ms(PM 10-22 카드 T854 글자 · 표의 눈금일 뿐) 를 넘은 날. 빨강 0 · `ok` 0.
  //   ★[T933] 이제 ⑥ 단언이 이 날들 · 이 상한을 쓴다(위 ★[T933] 주석 · 단언은 표 앞 한 덩이) — 표 줄 자체는 그대로 출력만(64ms 눈금 포함).
  {
    if (P6L && P6L.econTick && P6L.econTick.last) _seen6.set(P6L.econTick.last.day, P6L.econTick.last);
    const CAR = ['caravan_body', 'caravan_fish', 'caravan_sync'];
    const cap = ((P6L && P6L.sliceMs) | 0) + (_prL.pathChunkMax | 0) + 20;
    const lastL = P6L && P6L.econTick.last ? P6L.econTick.last.day : null;
    const days = [], miss = [];
    if (_lastDay0 != null && lastL != null) for (let d = _lastDay0 + 1; d <= lastL; d++) (_seen6.has(d) ? days : miss).push(d);
    const best = {}, over64 = [], overCap = [];
    //   ★[T933] 속 이름 조각(`caravan_sync:cold` · `:resume` · `:spawn` — T851)은 `caravan_sync·max` 에 안 든다(그 조각은 속 이름 칸에만 선다 · 드레인 `js`) — 날마다 그 칸도 읽는다
    for (const d of days) for (const k of Object.keys(_seen6.get(d).stages || {})) { const m = /^(caravan_sync:.+)·max$/.exec(k); if (m && CAR.indexOf(m[1]) < 0) CAR.push(m[1]); }
    for (const d of days) {
      const st = _seen6.get(d).stages || {};
      for (const s of CAR) {
        const v = st[s + '·max']; if (v == null) continue;
        if (!best[s] || v > best[s].v) best[s] = { v, d };
        if (v > 64) over64.push(`day ${d} ${s} ${v}ms`);
        if (v > cap) overCap.push(`day ${d} ${s} ${v}ms`);
      }
    }
    // ★★[T933] ⑥ 단언 — 본 날마다 캐러밴 조각 전부(속 이름 포함 · 위 주석)의 최대 ≤ ⑦d 식 상한 · 마지막 하루(`P6L` 날)는 반드시 본 날에 든다 · 캐러밴 칸이 실제로 있다(자명 통과 금지)
    {
      let top = { v: -1, at: null, d: null }, nCar = 0;
      for (const d of days) {
        const L = _seen6.get(d), st = L.stages || {};
        for (const k of Object.keys(st)) { const m = /^(.+)·max$/.exec(k); if (!m || !_isCar(m[1])) continue; nCar++; if (st[k] > top.v) top = { v: st[k], at: m[1], d }; }
        if (L.maxChunkAt && _isCar(L.maxChunkAt) && L.maxChunk > top.v) top = { v: L.maxChunk, at: L.maxChunkAt, d };   // 속 이름 칸이 없는 캐러밴 조각(`caravan`)도 놓치지 않게
      }
      ok(!!_mAt && lastL != null && days.indexOf(lastL) >= 0 && nCar > 0 && top.v <= cap,
        '⑥ ★★캐러밴 조각이 더는 **큰 조각이 아니다**(★[T933] 선계산 뒤 본 날 전부 · 캐러밴 조각 전부 ≤ ⑦d 식 상한 · 속 이름 포함)',
        `캐러밴 최대 ${top.v}ms(${top.at} · day ${top.d}) · 상한 ${cap}ms · 본 날 ${days.length}(못 본 날 ${miss.length}) · 캐러밴 칸 ${nCar} · 마지막 날 가장 큰 조각 ${P6L && P6L.econTick.last ? P6L.econTick.last.maxChunk : '?'}ms(${_mAt}) · 그 창 콜드 ${dLast} · 교역로 일 시작 ${dJobs}`);
    }
    console.log(`  ⑥ 표(판정 아님) — 선계산 뒤 ${days.length}일(day ${days.length ? days[0] + '~' + days[days.length - 1] : '?'} · 못 본 날 ${miss.length ? miss.join(',') : 0}) 캐러밴 조각 최대:`
      + CAR.map((s) => ` ${s} ${best[s] ? best[s].v + 'ms(day ' + best[s].d + ')' : '0'}`).join(' ·'));
    console.log(`    ↳ 64ms 넘은 날 ${over64.length ? over64.join(', ') : '0'} · ⑦d 식 상한 ${cap}ms(예산 ${(P6L && P6L.sliceMs) | 0} + 알갱이 ${_prL.pathChunkMax | 0} + 20) 넘은 날 ${overCap.length ? overCap.join(', ') : '0'}`);
  }

  // ── ★★[T85 2026-09-03] ⑧ 재개 가능 A* — **정본 시드 세계 전 쌍이 비트 동일** ──────────────
  //   ★왜 여기인가: 579쌍은 **이 세계가 실제로 쓰는 쌍**이다(선계산 큐가 세운 그것).
  //     합성 격자로 재면 그건 다른 세계를 잰 것이다(족보: 계측기도 사본 금지).
  //     `sim/_path-core-test.js`(→ `scripts/test-path-core.js`)가 커널의 **형태**를 재고,
  //     여기서는 **이 세계의 전 쌍**을 잰다. 둘이 짝이다.
  //   ★`budget=1` = 한 노드마다 놓았다 이어 간다 = 순서 보존의 가장 센 증거.
  await waitT1952('⑧ 앞');
  {
    const RS = await jget(`http://localhost:${ZPORT}/routedbg?resume=${W0.warmTotal + 50}&budget=1`, 900000);
    const R = RS.resume || {};
    ok((R.n | 0) >= W0.warmTotal, '⑧ [상황] 전 쌍을 실제로 다시 팠다(표본이 아니다)', `${R.n}쌍 / 선계산 ${W0.warmTotal}쌍`);
    ok((R.maxSlices | 0) > 100, '⑧ [상황] 예산 1노드가 실제로 잘게 쪼갰다 — 한 번에 끝났으면 자명 통과다',
      `한 쌍 최대 ${R.maxSlices}조각 · 합 ${R.slices}조각`);
    if (R.syncMismatch === undefined) {   // 끔 — 종전 글자 그대로
      ok(R.mismatch === 0, '★★⑧ **전 쌍이 비트 동일** — 재개형이 동기 문과 같은 길을 낸다',
        `불일치 ${R.mismatch}/${R.n}${R.first ? ' · 첫 사례 ' + R.first : ''}`);
    } else {   // ★[T1959] 길 규칙 켬 — 이미 난 길은 그대로 둔다(곁에 집이 서도 안 옮긴다 · PM 결정). 재개형 ↔ 동기 문은 같은 규칙 판에서 둘 다 새로 파 견주고, 캐시 길은 "지금 규칙에 맞음"으로 본다
      ok(R.syncMismatch === 0, '★★⑧ 켬 **전 쌍이 비트 동일** — 같은 규칙 판에서 재개형이 동기 문과 같은 길을 낸다',
        `불일치 ${R.syncMismatch}/${R.n}${R.syncFirst ? ' · 첫 사례 ' + R.syncFirst : ''}`);
      ok((R.ruleN | 0) >= W0.warmTotal && R.ruleBad === 0, '★★⑧ 켬 캐시 길 **전 쌍이 지금 규칙에 맞는다**(step1ok — 처음 길 × 3 안)',
        `어긋남 ${R.ruleBad}/${R.ruleN}${R.ruleFirst ? ' · 첫 사례 ' + R.ruleFirst : ''}`);
      console.log(`    ↳ ⑧ 표(판정 아님) — 캐시 길 ≠ 지금 새로 판 길 ${R.mismatch}/${R.n}(곁 구조물이 바뀐 뒤 — 이미 난 길은 그대로)`);
    }
  }

  // ── ⑨ 한 조각이 **예산 안**에 든다 — 이 카드의 수(數) ────────────────────────
  {
    const P9 = await jget(`http://localhost:${ZPORT}/perf`);
    const pr = (P9.econTick && P9.econTick.probe) || {};
    const slice = P9.sliceMs | 0;
    ok((pr.pathJobs | 0) > 0, '⑨ [상황] 재개형으로 판 길이 실제로 있다(자명 통과 금지)', `${pr.pathJobs}쌍`);
    ok(pr.pathStepNodes > 0, '⑨ [상황] 노드 알갱이가 배선돼 있다', `${pr.pathStepNodes}노드마다 시계`);
    // ★한 조각(=재개형 한 번의 체류)의 상한 = 예산 + **알갱이 하나**. 알갱이 하나는 따로 잰다(아래).
    //   ⚠`0` 이면 재개형이 한 번도 양보 안 한 것 = 이 검사가 뜻이 없다 ⇒ 위 상황 assert 가 그걸 막는다.
    ok((pr.pathChunkMax | 0) <= 60, '⑨ 알갱이 하나(32노드)의 최악이 작다 — 이게 초과분의 전부다',
      `알갱이 최대 ${pr.pathChunkMax}ms`);
    ok((pr.pathSliceMax | 0) <= slice + (pr.pathChunkMax | 0) + 20, '★★⑨ 재개형 A* 의 **한 조각이 예산 안**이다(종전 1,265~1,695ms)',
      `한 조각 최대 ${pr.pathSliceMax}ms ≤ 예산 ${slice}ms + 알갱이 ${pr.pathChunkMax}ms + 20ms`);
    ok((pr.pathDrop | 0) >= 0, '⑨ (계측) 슬롯을 뺏겨 버린 중간 상태', `${pr.pathDrop}회`);
  }

  // ── ⑩ **동시 둘 금지**가 소스에 서 있다 ────────────────────────────────────
  //   격자 scratch 는 하나(gen-스탬프 하나 · `came` 는 스탬프도 없음)라 두 탐색이 번갈아 쓰면 깨진다
  //   (`sim/_path-core-test.js ④b` 가 그 깨짐을 실측으로 보인다). ⇒ 슬롯이 하나여야 한다.
  {
    const src = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
    const slots = (src.match(/let _pathJob\b/g) || []).length;
    ok(slots === 1, '⑩ ★재개형 슬롯이 **하나**다(`_pathJob`)', `선언 ${slots}개`);
    //   ★[T458 ⓪] 서명은 T364(`d6081024`)가 `extraBlk`(행군로가 숲을 본다) 하나를 늘렸다 — 자의 글자만 따라간다.
    //     버리는 한 줄 검사는 그대로다(그 줄을 지우면 이 칸이 빨개진다).
    //   ★[T578] 서명이 `plain`(새 규칙이 상한에 걸리면 종전 규칙으로 다시 판다) 하나를 늘렸다 — 글자만 따라간다.
    //   ★[T1327] 서명이 `noEdge`(켬 · 새 규칙 · 종전 규칙 둘 다 상한이면 이웃 잇기 없이 셋째) 하나를 늘렸다 — 글자만 따라간다.
    ok(/_routeBegin\(x0, y0, x1, y1, extraBlk(?:, plain(?:, noEdge)?)?\) \{[\s\S]{0,900}?if \(_pathJob\) \{ _probe\.pathDrop\+\+; _pathJob = null; \}/.test(src),
      '★★⑩ **새 탐색이 시작되면 세워 둔 것을 버린다** — 동기 문(전쟁·귀환·감사)이 30Hz 로 끼어들어도 안 섞인다');
    //   ★[T578] 격자 scratch 를 쓰는 재개형 문만 하나여야 한다 — 캐러밴 걷기의 '다리까지 돌아가기'(`_walkResume`)는 scratch 없이
    //     Map 백엔드로 연다(상태가 그 탐색 안에만 있어 번갈아 돌려도 안전 — path-core 머리 주석). 그래서 밖의 호출은 `scratch` 를 못 넘긴다.
    const _outside = src.replace(/function _routeBegin[\s\S]*?\n\}/, '').match(/PathCore\.routePathBegin\([^)]*\)/g) || [];
    ok(_outside.every((c) => !/scratch/.test(c)),
      '⑩ 재개형 문을 여는 자리가 `_routeBegin` **하나**다(사본 0 · 격자 scratch 를 쓰는 문)', `밖의 scratch 없는 문 ${_outside.length}`);
  }
  await down();

  // ── ★[T1952] 미끼 — 고친 쌍을 줄에 안 넣는 사본(`T1952_BAIT=noq`) → ③b 가 빨개야 한다(켬 env 만 · 끔은 해당 없음) ──
  if (Q1) {
    cp(SEED_C, CDB); cp(SEED_Z, ZDB);
    if (!await up(false, { T1952_BAIT: 'noq' })) { ok(false, '③b 미끼 판 기동'); }
    else {
      await runDays(DAYS);
      await sleep(5000);
      const A = await jget(`http://localhost:${ZPORT}/routedbg?persist=1&persistFixed=1`, 300000), B = A.persist || {}, T = A.t1952 || {};
      ok((B.n | 0) > 0 && (T.add | 0) === 0 && (T.dug | 0) === 0, '③b ★미끼 noq(바꾼 자리 하나 — 고친 쌍을 줄에 안 넣음) → 고친 쌍이 있는데 처음부터 다시 판 쌍 0(③b 상황 줄이 빨강)', `고친 쌍 ${B.n | 0} · 줄에 넣음 ${T.add | 0} · 다시 팜 ${T.dug | 0}`);
      await down();
    }
  }
  // ── ★[T1959] 미끼 둘(켬 env 만) — 'res' 재개형이 한 칸 틀린 사본 → ⑧ 켬 재개형 = 동기 문 줄이 빨개야 · 'long' 규칙에 어긋난 길(처음 길 × 5)을 캐시에 남기는 사본 → ⑧ 켬 step1ok 줄이 빨개야 ──
  if (Q1) {
    cp(SEED_C, CDB); cp(SEED_Z, ZDB);
    if (!await up(false, { T1959_BAIT: 'res,long' })) { ok(false, '⑧ 켬 미끼 판 기동'); }
    else {
      await runDays(DAYS);
      await sleep(5000);
      const R = (await jget(`http://localhost:${ZPORT}/routedbg?resume=40&budget=50`, 600000)).resume || {};
      ok((R.n | 0) > 0 && R.syncMismatch > 0, '⑧ ★미끼 res(바꾼 자리 하나 — 재개형 끝 길 가운데 점 한 칸) → 재개형 ≠ 동기 문(빨강)', `불일치 ${R.syncMismatch | 0}/${R.n | 0}`);
      ok(R.ruleBad > 0, '⑧ ★미끼 long(바꾼 자리 하나 — 고친 길을 처음 길 × 5 로 캐시에) → 규칙에 어긋난 캐시 길(빨강)', `어긋남 ${R.ruleBad | 0}/${R.ruleN | 0}`);
      const P = (await jget(`http://localhost:${ZPORT}/routedbg?persist=2000`, 600000)).persist || {};   // ★[T2220] 같은 미끼가 ③ ⓐ · ⓑ 도 빨갛게 한다
      ok(P.sync > 0 && P.rule > 0, '③ ★미끼 res · long(바꾼 자리 둘 — 위 두 줄) → ③ ⓐ 재개형 ≠ 동기 · ⓑ 규칙에 어긋난 캐시 길(빨강)', `ⓐ ${P.sync | 0} · ⓑ ${P.rule | 0} / ${P.n | 0}`);
      await down();
    }
  }
  // ── ★[T2220] 미끼 blk(켬 env 만) — 캐시 길 한 쌍 가운데 칸에 막는 조각을 길 표에만 세운다(캐시는 안 버림) → ③ ⓒ 가 빨개야 ──
  if (Q1) {
    cp(SEED_C, CDB); cp(SEED_Z, ZDB);
    if (!await up(false, { T1959_BAIT: 'blk' })) { ok(false, '③ ⓒ 미끼 판 기동'); }
    else {
      await runDays(1);
      const P = (await jget(`http://localhost:${ZPORT}/routedbg?persist=2000`, 600000)).persist || {};
      ok((P.n | 0) > 0 && P.blk > 0, '③ ★미끼 blk(바꾼 자리 하나 — 캐시 길 가운데 칸에 막는 조각) → ⓒ 캐시 길이 걸음 2 표에서 막힘(빨강)', `막힌 쌍 ${P.blk | 0}/${P.n | 0}`);
      await down();
    }
  }

  console.log(`\n=== ${pass} 통과 / ${fail} 실패 ===\n`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
