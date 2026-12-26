#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly A   ← 야간 **세 밤** 분할(T238 · 소요로 균등) · `run-regress.sh --list "nightly A"`
// === scripts/e2e-onboarding.js — 온보딩 v2 **실클라** 30분 대본 ================
//
// ★왜 이 하네스가 이 배치의 **심장**인가
//   `test-onboarding.js` 는 "도착 지점이 옳은가 · 첫 의뢰가 게시판에서 나오는가"를 잰다.
//   그런데 이 프로젝트가 배치 5 에서 배운 것은 **계약도 실행도 멀쩡한데 화면에서 도달 못 하는
//   층이 하나 더 있다**는 것이다(서버 E2E 56/0 이 통과하는 동안 플레이어는 노를 한 번도 못 지었다).
//   온보딩은 특히 그렇다 — 첫 30분은 **화면에서만** 존재한다.
//   여기서는 진짜 Chromium 을 띄우고 사람이 하듯:
//     시작 화면(근황 한 줄) → 추천 원클릭 → 도착 지점 스폰 · 마을을 바라보는 각 → 허기 →
//     걸어 들어가기 → 촌장 말풍선 + 첫 의뢰 → 납품 → 곳간 이펙트 + 보상 → 훅 대사 →
//     의뢰 3회 → 빈터 클레임.
//   그리고 **다른 유형 마을에서 한 벌 더** — 대본이 마을 불문 템플릿임을 실증한다(§9.4).
//
// ★★시간 모드(`e2e-events` 규약 그대로): **데울 땐 흐르고, 상호작용 땐 얼린다.**
//   소비EMA 를 데우려면 날이 빨라야 하는데, 그 속도면 게시판을 여는 사이 의뢰가 철회된다.
//   상호작용 구간은 `__e2e_day_freeze` 로 날을 멈추고 잰다.
//
// 실행: node scripts/e2e-onboarding.js [--headed]
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
process.env.T1392_FIRST_LOT = process.env.T1392_FIRST_LOT || '0';   // ★[T1428] 이 판은 한 칸 선포를 전제로 쓴다 — 첫 집터(-on 가지에서 돌봄과 같이 켬 기본 후보)는 글자로 끈다(제 하네스 test-t1392-first-lot · e2e-first30 이 잰다)
const path = require('path');
const NM = require('./lib-notice-mark');   // [T1367] 표지 뒤 알림 · 조건 기다림("마지막 알림 N줄" 대신)
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)

const ROOT = path.join(__dirname, '..');
const SHOTS = '/tmp/e2e-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const HEADED = process.argv.includes('--headed');
// ★★[T1353 · T1341 회부 7] 손잡이 따라 두 대본 — `T1341_OWN_HOUSE=1`(또는 `--own`)이면 켬 대본(제 집 줄기 · 의뢰 갚음 0), 아니면 종전 대본 그대로(끔 판 판정 무변).
//   켬 대본에서 갈리는 자리만 갈래를 둔다: ④ 첫 의뢰 말(갚음 0) · ⑤ 납품(짐 = 낸 것만 · 받아들임 · 촌장 "고맙네") · ⑥ 집터(빈터 선물 0 · 영토 안 거절 · 영토 밖 빈 들 선포) · ⑦ HUD("받아들임").
const OWN = process.env.T1341_OWN_HOUSE === '1' || process.argv.includes('--own');
const DEEDS_ON = !!require(path.join(__dirname, '..', 'server', 'deeds.js')).ON;   // ★[T1389] 사유지 돌봄 켬 여부(정본 손잡이 한 자리 · -on 가지는 켬 기본)
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-onb-central-${process.pid}.db`, ZDB = `/tmp/e2e-onb-zone-${process.pid}.db`;
for (const f of [CDB, ZDB, CDB + '-wal', ZDB + '-wal', CDB + '-shm', ZDB + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }

let pass = 0, fail = 0;
const shots = [];
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ═══ ★★[T192 2026-09-12] **소멸 진단** — "예외 0 · 종료 코드 0 · 조용히 사라짐"의 자리를 남긴다 ══
//   T181 이 걸음마다 찍게 만든 덕에 **어디서** 죽는지는 남았다(`village_start` 직후). 남은 물음은
//   **누가 끊었나**다: 이 프로세스가 스스로 나갔나(`exit`) · 루프가 말랐나(`beforeExit`) ·
//   누가 신호를 보냈나(SIGTERM/SIGKILL=OOM) · 아니면 **자식 서버**가 먼저 죽고 ws 만 남았나.
//   ⚠이 훅들은 **늘 켜 둔다** — 값이 싸고(문자열 몇 줄), 꺼 두면 다음에 또 못 잡는다.
//   ⚠`SIGKILL` 은 훅을 못 단다(규약상 잡을 수 없다) — 그래서 **바깥에서 종료 코드를 읽는 것**이
//     짝이다: `node scripts/e2e-onboarding.js; echo "종료=$?"` · **137 = 128+9 = OOM 킬러**.
const T0 = Date.now();
//   ★제 메모리만으로는 모자란다 — OOM 킬러는 **판 전체**를 보고 고른다. 남은 방(`MemAvailable`)을 같이 찍는다.
const sysAvailM = () => { try { const m = /MemAvailable:\s+(\d+) kB/.exec(fs.readFileSync('/proc/meminfo', 'utf8')); return m ? (m[1] / 1024) | 0 : -1; } catch (e) { return -1; } };
const mem = () => { const m = process.memoryUsage(); return `rss ${(m.rss / 1048576) | 0}M · heap ${(m.heapUsed / 1048576) | 0}M · 판에 남은 방 ${sysAvailM()}M`; };
const D = (s) => { try { process.stdout.write(`  ‼[진단 +${((Date.now() - T0) / 1000).toFixed(1)}s] ${s}\n`); } catch (e) {} };
let _exiting = false;
process.on('exit', (code) => { _exiting = true; D(`exit(${code}) · ${mem()}`); });
//   ★이것이 조용한 죽음의 1순위 용의자다: **아무도 안 죽였는데 할 일이 없어 나가는** 자리.
//     await 중이면 타이머가 루프를 붙잡으므로, 이 줄이 뜨면 붙잡던 핸들이 전부 풀렸다는 뜻이다.
process.on('beforeExit', (code) => { if (!_exiting) D(`★beforeExit(${code}) — 이벤트 루프가 말랐다(붙잡는 핸들 0) · ${mem()}`); });
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP', 'SIGQUIT', 'SIGABRT', 'SIGPIPE']) {
  try { process.on(sig, () => { D(`★신호 ${sig} 받음 · ${mem()} — 바깥이 끊었다`); shutdown(); process.exit(90); }); } catch (e) {}
}
process.on('uncaughtException', (e) => { D(`uncaught: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); });
process.on('unhandledRejection', (e) => { D(`rejection: ${e && e.message ? e.message : e}`); });

const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'],
  });
  // ★[T84] 서버 콘솔 줄은 **말**로 거른다(로그의 이모지가 빠지면 필터가 조용히 죽는다).
  p.stdout.on('data', (b) => { const s = String(b); if (/up on|시딩|마을 시뮬 준비|사건 장부|도착 지점/.test(s)) process.stdout.write(`  [${name}] ${s.trim().slice(0, 120)}\n`); });
  //   ★★[T192] **서버 stderr 를 버리지 않는다.** 여태 이 한 줄이 `() => {}` 여서, 존이 먼저 죽어도
  //     하네스는 아무 말도 못 했다. 존의 죽음은 이 하네스의 죽음과 **구별해야 하는 사건**이다.
  p.stderr.on('data', (b) => { const s = String(b).trim(); if (s) D(`[${name} stderr] ${s.slice(0, 300)}`); });
  p.on('exit', (code, sig) => { if (!_exiting) D(`★자식 [${name}] 이 먼저 나갔다 — code=${code} sig=${sig} (그 뒤 ws 는 그냥 닫힌다)`); });
  procs.push(p);
  return p;
}
function shutdown() { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } }
process.on('exit', shutdown);
async function waitHttp(url, tries = 900) {
  for (let i = 0; i < tries; i++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(5000) }); if (r.ok) return true; } catch (e) {} await sleep(1000); }
  return false;
}

(async () => {
  console.log('\n=== 온보딩 v2 실클라 30분 대본 (Chromium) ===');
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', {
    PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB,
    // ★[T319 2026-09-19] `?as=<이름>` 은 이제 **개발 손잡이 뒤**다(`zone.js` `_devAsGate` · 실서버엔 없다).
    //   이 하네스는 그 칸을 **쓰는 쪽**이라 손잡이를 켜고 띄운다 — 켜야 검사가 성립하고,
    //   안 켜지면 그 절이 조용히 자명 통과가 아니라 **빨개진다**(그게 맞는 신호다).
    DEV_AS: '1',
    CENTRAL_URL: `http://localhost:${CPORT}`,
    // 마을 4곳 — 성격이 갈리는 최소 수(대본은 마을 **수**가 아니라 **경로**를 잰다). 하루 0.5초 = 데우기.
    VILLAGE_MAX: '4', VILLAGE_DAY_MS: '500',
    ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    ENABLE_WILDLIFE: '0',   // 적대 개체 OFF — 검사 중 사망 모달이 화면을 덮는 사고를 막는다(2026-08-26 규약)
    E2E_GIVE: '1',
    SHELTER_BACKFILL_MS: '8000',   // ★[T62] 쉼터 백필 주기 — 4마을이라 금방 굽는다(값의 뜻은 안 바꿨다, 주기만)
    T1341_OWN_HOUSE: OWN ? '1' : '',   // ★[T1353] 손잡이는 하네스가 정한다(밖 env 를 그대로 물려받지 않는다 — 끔 판이 켬으로 새지 않게)
  });
  console.log(`    대본 = ${OWN ? '켬(T1341_OWN_HOUSE=1 — 제 집 줄기 · 의뢰 갚음 0)' : '끔(종전 — 의뢰 3건 → 빈터)'}`);
  // ★★[T355 2026-09-22] 존 기동도 **아이의 입**으로 듣는다(정본 `fixture-boot.waitUp` · T344·T349).
  //   포트 응답은 증인이 아니다 — 앞 판 존이 포트를 쥔 채면 새 존은 `EADDRINUSE` 로 죽고 폴링은
  //   **앞 판의 존**에게 200 을 받는다. 존은 하네스마다 **세계가 다르므로**(다른 DB·다른 래퍼)
  //   남의 존에 붙으면 세계가 통째로 바뀐 채로 재게 된다 — central 보다 더 나쁘다.
  //   ⚠실측(이 카드 · 3판): 존 기동은 **78.8~83.1초**가 걸리고 아이의 입과 1초 폴링의 차는
  //     **177~306ms** 뿐이다 — central 때처럼 "우연히 벌어 주던 1초"가 **여기엔 없다**(재는 값 무변).
  //   ⚠듣기는 **띄운 그 틱에** 시작한다(T349 ⑧ 함정) — `await` 만 아래로 내린다.
  const _zp = FB.waitUp(_zone, /zone server up on/, { name: 'zone', capMs: 300000 });
  const _up = await _upP;
  ok(_up.ok, 'central 기동', _up.ok ? `${_up.ms}ms · 아이가 제 입으로 말했다` : _up.why);
  ok(await (await _zp).ok, 'zone 기동');

  let zmap = null;
  for (let i = 0; i < 120; i++) {
    zmap = await (await fetch(`http://localhost:${CPORT}/zones`)).json();
    const z = zmap.zones && zmap.zones.hanbando;
    if (z && z.population !== null && z.population !== undefined && z.cap) break;
    await sleep(1000);
  }
  ok(!!(zmap.zones || {}).hanbando, '로비에 존이 살아 보인다');
  // ★★좌표계 — 이 프로젝트의 단골 함정. 서버·`/startinfo` 는 **존 로컬**, 클라 훅은 **절대 월드**다.
  //   (한반도는 오프셋이 40만 px 이라 안 접으면 판정이 통째로 헛것이 된다 — 1차에 실제로 그랬다.)
  const ZM = (zmap.zones || {}).hanbando || {};
  const OX = ZM.worldOffsetX || 0, OY = ZM.worldOffsetY || 0;
  const toAbs = (x, y) => ({ x: x + OX, y: y + OY });
  console.log(`    존 오프셋 (${OX}, ${OY}) — 로컬↔절대 환산`);

  // ── ⓪ 서버가 도착 지점을 낸다 ─────────────────────────────────────────────
  let info = null;
  for (let i = 0; i < 90; i++) {
    try { const r = await fetch(`http://localhost:${ZPORT}/startinfo`, { signal: AbortSignal.timeout(5000) }); if (r.ok) { const j = await r.json(); if (j && j.ok && j.villages && j.villages.length) { info = j; break; } } } catch (e) {}
    await sleep(2000);
  }
  ok(!!info, '/startinfo — 시작 화면이 읽을 마을 목록이 선다', info ? `${info.villages.length}곳 · 추천 ${info.recommendN}곳` : 'X');
  if (!info) { console.log('\n마을 목록 없음 — 중단'); shutdown(); process.exit(1); }
  ok(info.villages.every((v) => v.arrive && Number.isFinite(v.arrive.x)), '모든 마을이 도착 지점을 갖고 나온다');
  ok(info.villages.every((v) => typeof v.news === 'string' && v.news.length > 0), '★근황 한 줄이 붙어 온다 — 세계가 살아있다는 첫 증명(§9.1)',
    JSON.stringify(info.villages.map((v) => `${v.chEmo}${v.name}: ${v.news}`).slice(0, 2)));
  ok(info.recommend != null, '"아무 곳이나(추천)"가 가리킬 마을이 있다', `vid=${info.recommend}`);
  // ★★[T159 2026-09-07] 소속 칸 — `friendsHere`·`player` 와 **같은 문법**(서버가 세고 로비는 그린다).
  //   ⚠여기서 재는 것은 **칸이 있고 기본이 0** 이라는 것뿐이다. "소속이 실제로 1 이 되는가"는
  //     central·길드 판이 서 있어야 해서 `e2e-guild ⑦g` 가 잰다(그 하네스가 그 판을 이미 세운다).
  ok(info.villages.every((v) => typeof v.member === 'number'),
    '★[T159] 시작 화면의 **모든 줄에 소속 칸**이 있다');
  ok(info.villages.every((v) => v.member === 0),
    '★[T159] 아직 아무도 마을 사람이 아니다(자명 통과 금지 — 칸이 늘 1 이면 뜻이 없다)');

  // ═══ ★★★[T203 2026-09-12 재민 확정] **등록 계정의 생애 첫 접속도 도착이다** ═══════════
  //   T199 §0-ⓐ 가 #4·#5 를 **양쪽 마을에서 못 쟀다**고 적었다. 이유가 이것이다:
  //   `arriveFor` 는 "이 존에 좌표가 있나"로 `returning` 을 읽는데 central `/auth` 는 **가입 그 순간**
  //   `home_zone`·`last_zone`·좌표를 박는다 ⇒ **등록 계정은 생애 첫 접속이 이미 '이어하기'** 다.
  //   그래서 도착 지점(#3→#4)도 시작 허기(#5)도 등록한 사람에겐 **한 번도 안 걸렸다** — 게스트만 나루터에 왔다.
  //   ⇒ T203 이 "처음 온 사람"의 정본을 좌표가 아니라 `lastSeenDay`(T7)로 바꿨다.
  //   ★이 절이 재는 것 넷: ⓐ 등록 첫 접속 = 도착 + 허기 · ⓑ 같은 계정 둘째 접속 = 이어하기(자리 그대로)
  //     · ⓒ **게스트 경로 비트 동일** · ⓓ 자명 통과 금지(고치기 전이면 ⓐ 가 빨갛다).
  {
    const WS2 = require('ws');
    const ARR = info.villages.find((v) => v.arrive && Number.isFinite(v.arrive.x)) || info.villages[0];
    const conn = (q) => new Promise((res, rej) => {
      const ws = new WS2(`ws://localhost:${ZPORT}/?${q}`);
      const C = { ws, welcome: null, gauges: null, notices: [], msgs: [] };
      const to = setTimeout(() => rej(new Error('접속 시간초과 · ' + JSON.stringify(C.msgs.map((m) => m.type).slice(0, 8)))), 40000);
      ws.on('message', (raw) => { let m = null; try { m = JSON.parse(String(raw)); } catch (e) { return; }
        if (m.type === 'gauges') { if (!C.gauges) C.gauges = m; return; }
        if (m.type !== 'tick') { C.msgs.push(m); if (C.msgs.length > 80) C.msgs.shift(); }
        if (m.type === 'notice') C.notices.push(String(m.text || ''));
        if (m.type === 'welcome') { C.welcome = m; clearTimeout(to); res(C); } });
      ws.on('error', (e) => { clearTimeout(to); rej(e); });
      C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
    });
    const bye = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
    //   ★게이지는 **초당 한 번** 오는 것이라 붙자마자 없을 수 있다 — 세계가 말할 때까지 기다린다(픽스처 규약).
    const gaugesOf = async (C) => { for (let i = 0; i < 40; i++) { if (C.gauges) return C.gauges; await sleep(300); } return null; };
    //   ★자리는 **관전자의 눈**으로 읽는다(서버가 말하는 내 좌표 — 클라 예측이 아니다).
    const obs = await new Promise((res) => { const w = new WS2(`ws://localhost:${ZPORT}/?observer=1`); w.on('open', () => res(w)); w.on('error', () => res(null)); setTimeout(() => res(null), 8000); });
    const seen = new Map();
    if (obs) { obs.on('message', (raw) => { let m = null; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'tick' && Array.isArray(m.players)) for (const p of m.players) seen.set(p.pid, { x: p.x, y: p.y }); }); }
    const look = (x, y) => { try { obs && obs.send(JSON.stringify({ type: 'viewport_update', x, y, w: 2000, h: 2000 })); } catch (e) {} };
    //   ⚠**캐시를 먼저 비운다** — 안 비우면 옮기기 전 좌표를 읽는다(1차 실측: 워프 뒤에도 "도착에서 0px").
    //     `want` 를 주면 그 자리에 닿을 때까지 기다린다(정해진 초를 안 잔다 · 픽스처 규약).
    const posOf = async (C, at, want) => { const a = at || ARR.arrive;
      seen.delete(C.welcome.pid);
      for (let i = 0; i < 40; i++) { look(a.x, a.y); await sleep(300);
        const p = seen.get(C.welcome.pid);
        if (p && (!want || Math.hypot(p.x - want.x, p.y - want.y) <= 160)) return p; }
      return seen.get(C.welcome.pid) || null; };
    const dTo = (p) => (p ? Math.hypot(p.x - ARR.arrive.x, p.y - ARR.arrive.y) : Infinity);

    const uname = 'onb203_' + (Date.now() % 100000);
    const qReg = (vid) => new URLSearchParams({ username: uname, password: 'pw203', name: uname, color: '#5a9ae0', start_vid: String(vid) }).toString();
    // ⓐ 등록 계정 — **생애 첫 접속**
    const R1 = await conn(qReg(ARR.vid)).catch((e) => { ok(false, `★[T203] 등록 계정 첫 접속 — 못 붙었다: ${e.message}`); return null; });
    if (R1) {
      const p1 = await posOf(R1);
      const g1 = await gaugesOf(R1);
      ok(dTo(p1) <= 64, `★★★[T203] **등록 계정의 첫 접속이 도착 지점에 선다** — Δ${dTo(p1).toFixed(0)}px (${ARR.name} · ${ARR.arrive.kind}) · 종전엔 마을 광장이었다`,
        p1 ? `(${Math.round(p1.x)},${Math.round(p1.y)}) ↔ 도착 (${Math.round(ARR.arrive.x)},${Math.round(ARR.arrive.y)})`
           : '도착 지점 반경 안에 **없다** — 마을 광장에 발생했다(고치기 전의 그 답)');
      ok(!!(g1 && g1.hunger > 40 && g1.hunger < 70),
        `★★★[T203] 그리고 **여행자로 온다** — 허기 ${g1 ? Math.round(g1.hunger) : '?'}(§9.4 결핍 ① · 1단계 문턱 코앞) · 종전엔 100 이었다`);
      //   ★**자리를 옮겨 두고** 끊는다 — 그래야 "이어하기는 있던 자리"가 자명 통과가 아니다.
      const AWAY = { x: Math.round(ARR.arrive.x) + 900, y: Math.round(ARR.arrive.y) };
      for (let i = 0; i < 6; i++) { try { R1.ws.send(JSON.stringify({ type: 'teleport_debug', x: AWAY.x, y: AWAY.y })); } catch (e) {} await sleep(400);
        if (R1.notices.some((t) => /텔레포트 →/.test(t))) break; }
      const pAway = await posOf(R1, AWAY, AWAY);
      ok(!!pAway && Math.hypot(pAway.x - AWAY.x, pAway.y - AWAY.y) <= 96 && dTo(pAway) > 400,
        `★[T203] (상황) 끊기 전에 **도착 지점을 떠났다** — 도착에서 ${dTo(pAway).toFixed(0)}px`,
        pAway ? `(${Math.round(pAway.x)},${Math.round(pAway.y)})` : 'X');
      bye(R1); await sleep(3000);
      // ⓑ 같은 계정 **둘째 접속** — 이어하기(떠나 있던 자리 그대로 · 도착으로 다시 안 끌려간다)
      const R2 = await conn(qReg(ARR.vid)).catch(() => null);
      if (R2) {
        const p2 = await posOf(R2, AWAY);
        ok(!!p2 && dTo(p2) > 400 && Math.hypot(p2.x - AWAY.x, p2.y - AWAY.y) <= 160,
          `★★★[T203] **둘째 접속은 이어하기다** — 떠나 있던 자리로 돌아온다(도착에서 ${dTo(p2).toFixed(0)}px · 다시 안 끌려간다)`,
          p2 ? `(${Math.round(p2.x)},${Math.round(p2.y)})` : 'X');
        const g2 = await gaugesOf(R2);
        ok(!!(g2 && Math.round(g2.hunger) !== 100),
          `★[T203] (상황) 둘째 접속의 허기는 저장본이다 — ${g2 ? Math.round(g2.hunger) : '?'}(시작값을 다시 안 건다)`);
        bye(R2); await sleep(1500);
      } else ok(false, '★[T203] 같은 계정 둘째 접속을 못 했다');
    }
    // ⓒ 게스트 경로 — **비트 동일**(고치기 전과 같은 답이어야 한다)
    const G1 = await conn(new URLSearchParams({ name: '게스트203', color: '#5a9ae0', start_vid: String(ARR.vid) }).toString()).catch(() => null);
    if (G1) {
      const gp = await posOf(G1);
      ok(dTo(gp) <= 64, `★★[T203] **게스트 첫 접속은 종전 그대로** 도착 지점에 선다 — Δ${dTo(gp).toFixed(0)}px (이 절이 게스트를 안 깼다)`);
      const gg1 = await gaugesOf(G1);
      ok(!!(gg1 && gg1.hunger > 40 && gg1.hunger < 70),
        `★★[T203] 게스트 시작 허기도 종전 그대로 — ${gg1 ? Math.round(gg1.hunger) : '?'}`);
      const tok = G1.welcome && G1.welcome.guestToken;
      bye(G1); await sleep(2500);
      if (tok) {
        const G2 = await conn(new URLSearchParams({ name: '게스트203', color: '#5a9ae0', guest_token: tok, start_vid: String(ARR.vid) }).toString()).catch(() => null);
        if (G2) {
          const gg2 = await gaugesOf(G2);
          ok(!!(gg2 && Number.isFinite(gg2.hunger)),
            `★[T203] 돌아온 게스트도 종전 그대로 — 허기 ${gg2 ? Math.round(gg2.hunger) : '?'}(이어하기 · 시작값 재적용 0)`);
          bye(G2);
        }
      }
    } else ok(false, '★[T203] 게스트 접속을 못 했다');
    try { obs && obs.close(); } catch (e) {}
    await sleep(1500);
  }

  const browser = await require('./e2e-browser').launch({ headless: !HEADED });   // [T2362] 브라우저 고르기 env 하나(`E2E_BROWSER`) — 기본 chromium = 종전 그 launch 그대로

  // ── 한 사람의 30분을 통째로 도는 함수 — 두 유형 마을에 **같은 대본**을 먹인다 ──
  async function runScript(label, wantVid, full) {
    console.log(`\n──────── ${label} ────────`);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });   // 새 컨텍스트 = 새 신원(게스트 토큰 별개)
    const page = await ctx.newPage();
    const errs = [], notFound = [];
    page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    // ★404 는 **따로 센다** — 리소스 404 를 스크립트 예외와 한 통에 담으면 원인이 안 보인다.
    //   (1차에 그래서 "페이지 에러 0" 이 파비콘 하나로 실패했다.)
    page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
    const snap = async (n) => { const f = path.join(SHOTS, n + '.png'); await page.screenshot({ path: f }); shots.push(f); return f; };

    const tEnter = Date.now();
    const sessionSec = () => (Date.now() - tEnter) / 1000;
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(3000);

    // ── ① 시작 화면 ─────────────────────────────────────────────────────────
    const hasStart = await page.$('#onbStart');
    ok(!!hasStart, `[${label}] 시작 화면이 로비에 있다(#onbStart)`);
    let cinfo = null;
    for (let i = 0; i < 30 && !cinfo; i++) { cinfo = await page.evaluate(() => (window.__onbInfo ? window.__onbInfo() : null)); if (!cinfo) await sleep(700); }
    ok(!!cinfo && cinfo.villages.length === info.villages.length, `[${label}] 시작 화면이 마을 목록을 받았다`, cinfo ? `${cinfo.villages.length}곳` : 'X');
    const cardText = await page.evaluate(() => (document.getElementById('onbCard') || {}).textContent || '');
    ok(cardText.length > 0, `[${label}] 마을 카드가 그려졌다`, JSON.stringify(cardText.slice(0, 60)));
    if (full) await snap('onb-01-lobby');

    // 원클릭(추천) 또는 지도에서 고르기 — 둘 다 같은 문(§9.1 "선택은 문이지 벽이 아님")
    let targetVid;
    if (wantVid == null) {
      targetVid = cinfo.recommend;
      await page.evaluate(() => window.__onbAny());
      ok(true, `[${label}] "아무 곳이나(추천)" 원클릭으로 입장 — vid=${targetVid}`);
    } else {
      targetVid = wantVid;
      const picked = await page.evaluate((v) => window.__onbPick(v), targetVid);
      ok(picked === targetVid, `[${label}] 지도에서 마을을 골랐다`, `vid=${picked}`);
      const cardText2 = await page.evaluate(() => (document.getElementById('onbCard') || {}).textContent || '');
      // ★[T66] 화면 규칙 B — 성격을 이모지(🎣⛏️🌾)로 말하지 않는다. 서버가 준 **한글 이름**(`chKo`)이
      //   그 자리에 그대로 선다(`server/onboarding.js CHARS.ko` = 어촌·산촌·농촌). 뜻은 그대로다.
      ok(/어촌|산촌|농촌/.test(cardText2), `[${label}] 고른 마을의 성격·규모·근황이 카드에 뜬다`, JSON.stringify(cardText2.slice(0, 70)));
      await page.click('#enter');
    }
    // ★`__getMyAbs()` 는 `{0,0}` 로 시작해 **언제나 truthy** 다(00-const.js 경고). 자명 통과 금지 —
    //   서버 권위 좌표(`__getSrvAbs`)가 올 때까지 기다린다.
    for (let i = 0; i < 120 && !(await page.evaluate(() => !!(window.__getSrvAbs && window.__getSrvAbs()))); i++) await sleep(500);
    await sleep(2000);
    ok(await page.evaluate(() => !!(window.__getSrvAbs && window.__getSrvAbs())), `[${label}] 존 입장 — 서버 권위 좌표 수신`);
    if (full) await snap('onb-02-arrived');

    // ── ② 도착 — 어귀에 선다 · 마을을 바라본다 · 허기가 있다 ────────────────
    const V = info.villages.find((v) => v.vid === targetVid);
    const me = await page.evaluate(() => window.__getSrvAbs());
    const arrAbs = toAbs(V.arrive.x, V.arrive.y);
    const dArr = Math.hypot(me.x - arrAbs.x, me.y - arrAbs.y);
    ok(dArr <= 64, `[${label}] ★도착 지점에 섰다 — 임의 좌표가 아니다(§9.2)`, `Δ${dArr.toFixed(0)}px · ${V.arrive.kind}`);
    const lx = V.cx * 32 + 16, ly = V.cy * 32 + 16;          // 존 로컬(텔레포트·서버 계약이 쓰는 좌표)
    const cAbs = toAbs(lx, ly);                               // 절대(클라 훅이 쓰는 좌표)
    const ax = cAbs.x, ay = cAbs.y;
    const d0 = Math.hypot(me.x - ax, me.y - ay);
    ok(d0 > 200, `[${label}] 마을 한복판이 아니다 — 걸어 들어갈 거리가 있다`, `중심까지 ${d0.toFixed(0)}px`);
    let g = null;
    for (let i = 0; i < 20 && !(g && g.state); i++) { g = await page.evaluate(() => window.__onbGet()); if (!(g && g.state)) await sleep(700); }
    ok(!!(g && g.state), `[${label}] 대본 상태를 받았다`, g && g.state ? `vid=${g.state.vid} 기여 ${g.state.contrib}/${g.state.need}` : 'X');
    //   ★[T2408] 대본 상태는 서버가 먼저 밀 수도 있다(쉼터가 막 섰을 때 · 도착 자리 없음) — 물음의 답으로 몸을 돌린 표(`arrived`)까지 기다려 읽는다.
    //     끝내 안 돌면 처음 값(동쪽)이 읽혀 아래 단언이 빨갛다(단언 · 문턱 무변).
    for (let i = 0; i < 20 && !(g && g.arrived); i++) { await sleep(700); g = await page.evaluate(() => window.__onbGet()); }
    const dot = g && g.facing ? (g.facing.x * (ax - me.x) + g.facing.y * (ay - me.y)) / (Math.hypot(g.facing.x, g.facing.y) * Math.hypot(ax - me.x, ay - me.y) || 1) : -1;
    ok(dot > 0.85, `[${label}] ★마을을 바라보고 시작한다(첫 화면에 마을이 보이는 각)`, `cos=${dot.toFixed(3)}`);
    const gauges = await page.evaluate(() => window.__getGauges());
    ok(gauges.hunger > 40 && gauges.hunger < 70, `[${label}] ★여행자로 도착한다 — 허기가 1단계 문턱 코앞이다(결핍 ①)`, `허기 ${gauges.hunger.toFixed(1)}`);

    // ── ③ 걸어 들어간다 ─────────────────────────────────────────────────────
    //   ★"도착 지점에서 마을로 갈 수 있는가"는 좌표가 아니라 **걸음**으로만 증명된다.
    //   ⚠WASD 는 **화면 기준**이다(아이소 2:1). 월드 축으로 키를 고르면 옆으로 걷는다 —
    //     1차에 실제로 그래서 1045→1042px 였다. 그리고 화면 방향을 **한 번만** 고르면
    //     걷는 동안 각도가 돌아 또 빗나간다(2차에 KeyW 하나로 21px 만 갔다).
    //   ⇒ **닫힌 루프**로 걷는다: 매 번 화면 좌표를 다시 재고 키를 다시 고른다(사람이 하듯).
    const walkKeys = new Set();
    for (let step = 0; step < 8; step++) {
      const scr = await page.evaluate(([x, y]) => {
        const p = window.__w2s(x, y);
        const cv = document.getElementById('canvas');
        return { dx: p.px - cv.width / 2, dy: p.py - cv.height / 2 };
      }, [ax, ay]);
      const keys = [];
      if (Math.abs(scr.dx) > Math.abs(scr.dy) * 0.35) keys.push(scr.dx > 0 ? 'KeyD' : 'KeyA');
      if (Math.abs(scr.dy) > Math.abs(scr.dx) * 0.35) keys.push(scr.dy > 0 ? 'KeyS' : 'KeyW');
      for (const k of keys) { walkKeys.add(k); await page.keyboard.down(k); }
      await sleep(1300);
      for (const k of keys) await page.keyboard.up(k);
    }
    await sleep(900);
    const keys = [...walkKeys];
    // 남은 거리는 하네스의 도구로 좁힌다 — **게임 경로가 아니라 검사 도구**다(`e2e-events` 와 같은 규약).
    let near = null;
    for (let i = 0; i < 25 && !near; i++) {
      await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [lx, ly]);   // ★텔레포트는 **존 로컬**
      await sleep(1200);
      const d = await page.evaluate(() => window.__evDbg || null);
      if (d && d.seen > 0 && d.minD <= d.gate) near = d;
    }
    ok(!!near, `[${label}] 마을 중심에 닿았다(촌장 목소리가 닿는 거리)`, near ? `최단 ${near.minD}px` : 'X');

    // ── ④ 촌장이 먼저 말을 건다 + 첫 의뢰 ───────────────────────────────────
    let brief = null, quest = null;
    for (let i = 0; i < 30; i++) {
      const s = await page.evaluate(() => ({ b: window.__onbGreet || null, q: window.__onbQuest || null }));
      if (s.b && s.b.lines && s.b.lines.length) brief = s.b;
      if (s.q) quest = s.q;
      if (brief) break;
      await sleep(800);
    }
    ok(!!brief, `[${label}] ★접근만으로 촌장이 말을 건다(팝업·화살표 없음 · §9.5)`, brief ? JSON.stringify(brief.lines).slice(0, 140) : 'X');
    ok(!!(brief && brief.kind === 'greet'), `[${label}] 그 말이 온보딩 첫 마디다(인사 + 제안)`, brief ? String(brief.kind) : '');
    const dashy = (brief && brief.lines || []).some((l) => /\d+\.\d/.test(l));
    ok(!dashy, `[${label}] 촌장 대사에 소수점 수치가 없다(대시보드 톤 금지 · §3.2)`);
    const bub = await page.evaluate(() => (window.__evBubbles ? window.__evBubbles() : []));
    ok(bub.some((b) => b.vid === targetVid && b.lines && b.lines.length), `[${label}] 말풍선이 세계 안에 떠 있다(HUD 아님 · 기존 말풍선 재사용)`, JSON.stringify(bub.slice(0, 1)).slice(0, 120));
    if (full) await snap('onb-03-greet');
    // 첫 의뢰는 **게시판이 실제로 낸 것**이라 마을 사정에 따라 없을 수 있다 — 있으면 방향 언급이 있어야 한다.
    if (quest) {
      ok(!!quest.item, `[${label}] 촌장이 첫 의뢰를 제안했다`, `${quest.item} ${quest.remain} → ${quest.rewItem} ${quest.rewQty}${quest.meal ? ' (밥)' : ''}`);
      if (OWN) ok(quest.rewItem == null && !(quest.rewQty > 0) && (brief.lines || []).some((l) => /만 구해다 주면 고맙겠네\.$/.test(l)) && !(brief.lines || []).some((l) => /갚/.test(l)),
        `[${label}] ★[켬] 첫 의뢰에 갚음이 없다 — "…구해다 주면 고맙겠네"(갚는 말 0)`, JSON.stringify((brief.lines || []).slice(1, 2)));
      ok((brief.lines || []).some((l) => /쪽|강가|들로/.test(l)), `[${label}] 안내는 대사 속 방향뿐이다(마커 0)`,
        JSON.stringify((brief.lines || []).slice(-1)));
    } else {
      ok((brief.lines || []).some((l) => /모닥불|쉬게/.test(l)), `[${label}] 급한 일이 없으면 쉼터를 권한다(빈 의뢰를 지어내지 않는다)`);
    }
    if (!full) { await ctx.close(); return { errs }; }

    // ── ⑤ 납품 → 보상 + 곳간 이펙트 + 훅 대사 ───────────────────────────────
    const vid = targetVid;
    // ★★[T2307] 게시판은 **이번에 보낸 물음의 답**만 읽는다 — 종전엔 물음을 보내고 400ms 뒤 `__evLastBoard` 를 읽었다.
    //   상자가 붐벼 답이 늦으면 **앞 답**(방금 다 채운 의뢰 줄 "나무 0개를 …")을 읽고 "걸렸다"고 여겨 얼렸고, 빈 판에 냈다(라운드 하나 버림).
    async function freshBoard() {
      await page.evaluate((v) => { window.__evLastBoard = null; window.__sendPrimary({ type: 'village_board', vid: v }); }, vid);
      for (let t0 = Date.now(); Date.now() - t0 < 5000; await sleep(100)) {
        const b = await page.evaluate(() => window.__evLastBoard || null);
        if (b) return b;
      }
      return null;
    }
    //   ★★[T2307] 얼림 · 풂은 **서버 답("게임일 정지 · 재개")을 본 뒤**에 다음 걸음 — 보낸 것만으로는 날이 아직 흐르고 있을 수 있다.
    async function setFreeze(on) {
      const tg = await NM.mark(page);
      await page.evaluate((o) => window.__sendPrimary({ type: '__e2e_day_freeze', on: o }), !!on);
      await NM.waitLine(page, tg, on ? /게임일 정지/ : /게임일 재개/, { capMs: 5000 });
    }
    async function ensureBoard(tries) {
      // ★[T704] 부족을 **한 품목에 매달지 않는다.** 픽스처는 늘 소비EMA 최댓값 하나(`skip` 없으면)를 문턱 아래로 내리는데, 그 품목이
      //   하루 생산이 문턱의 10% 를 넘는 것(T661 켠 세계의 1번 마을 나무: 하루 +수 개 · 문턱 약 4)이면 다음 하루 마감 전에 다시 문턱 위라
      //   부족 래치가 안 서고 의뢰가 영영 안 걸린다. ⇒ 두 번 해도 안 걸리면 **그 품목을 `skip` 에 넣고 다음 품목**으로 간다
      //   (`skip` 은 T80 이 만든 종전 손잡이 · 제품 코드 0 · 값 0). 알림 줄 `<마을> <품목> a→b (문턱 …)` 에서 품목을 읽는다.
      const K = { skip: [], lastItem: null, same: 0 };
      for (let i = 0; i < (tries || 25); i++) {
        const b0 = await freshBoard();
        if (b0 && b0.rows && b0.rows.length) return b0;
        await sleep(400);
        await shortOnce(K);
      }
      return await page.evaluate(() => window.__evLastBoard || null);
    }
    //   부족 픽스처 한 번(위 ensureBoard 한 바퀴의 뒤 절반 — 사본 0) · K = skip 셈(부르는 쪽이 들고 있다)
    async function shortOnce(K) {
      const skip = K.skip;
      const tgS = await NM.mark(page);
      await page.evaluate(([v, sk]) => window.__sendPrimary({ type: '__e2e_village_short', vid: v, skip: sk }), [vid, skip.slice()]);
      //   [T1367] 종전 0.9초 뒤 고리의 마지막 "(문턱" 줄 — 앞 판이 남긴 줄을 읽을 수 있었다 · 표지 뒤 픽스처 답이 올 때까지(상한 5초)
      const nl = (await NM.waitLine(page, tgS, /\(문턱 |소비 품목이 없다|그런 마을/, { capMs: 5000 })).list.filter((t) => /\(문턱 /.test(t)).slice(-1)[0] || '';
      const m = /\s(\S+) [-\d.]+→[-\d.]+ \(문턱/.exec(nl);
      const it = m ? m[1] : null;
      if (it && it === K.lastItem) K.same++; else { K.lastItem = it; K.same = 1; }
      if (it && K.same >= 2 && !skip.includes(it)) { skip.push(it); K.lastItem = null; K.same = 0; }
    }
    let board = await ensureBoard(30);
    ok(!!(board && board.rows && board.rows.length), `[${label}] 게시판에 의뢰가 걸렸다`, board ? JSON.stringify((board.rows || []).map((r) => r.line)) : 'X');

    // ★★[T62] **쉼터가 선 뒤에** 납품을 시작한다 — 촌장의 훅 대사는 **첫 납품 한 번**뿐이라,
    //   그때 쉼터가 아직 없으면 그 줄은 영영 안 나온다(제품이 옳다: 없는 자리를 가리킬 수는 없다).
    //   ⇒ 하네스가 순서를 맞춘다. 기다린 사실 자체도 판정으로 남긴다(조용히 기다리지 않는다).
    let shRow = null;
    for (let i = 0; i < 40; i++) {
      try { const j = await (await fetch(`http://localhost:${ZPORT}/shelterdbg`, { signal: AbortSignal.timeout(5000) })).json();
            const r = j && j.rows ? j.rows.find((x) => x.vid === vid) : null;
            if (r && r.shelter) { shRow = r; break; } } catch (e) {}
      await sleep(2000);
    }
    ok(!!shRow, `[${label}] ★[T62] 납품을 시작하기 전에 **쉼터가 섰다**`, shRow ? `(${shRow.shelter.cx},${shRow.shelter.cy})` : '안 섰다');

    let contrib = 0, fxSeen = false, hookSeen = false, mealSeen = false, shelterSaid = '', gained = [], gave = 0;
    //   ★[T1353] 켬 — 상태의 `need` 는 인정 문턱(12)이다(빈터 3건 문턱은 안 탄다) · 대본은 의뢰 셋을 채워 받아들임이 쌓이는지를 본다.
    const need = OWN ? 3 : await page.evaluate(() => (window.__onbState || {}).need || 3);
    for (let round = 0; round < 8 && contrib < need; round++) {
      // 상호작용 구간은 얼린다 — 경제가 검사를 앞지르지 않게
      // ★[T704] 의뢰를 **세우는** 구간은 날이 흘러야 한다 — 얼린 날에는 부족 래치도 게시도 안 돈다(날 경계의 일). 걸린 뒤에 얼린다.
      //   ★★[T2307] **얼린 뒤에 읽은 판**에만 낸다 — 종전엔 흐르는 날에 의뢰를 본 뒤 얼렸다. 하루가 500ms 라 본 순간과 얼린 순간 사이에
      //     날이 넘어가면(붐비는 상자) 픽스처가 놓은 품목이 다시 차 의뢰가 거둬지고, 그 라운드는 빈 판으로 버려졌다(8 라운드 가운데 6 → 누적 1/3).
      //     ⇒ 얼림 답을 본 뒤 새 판을 읽고 · 비었으면 풀어서 픽스처 · 날을 조금 흘리고 다시 얼려 읽는다. 다 채운 줄(남은 몫 0 · 날 경계 전까지 판에 남음)은 안 친다.
      let b1 = null; const keep = { skip: [], lastItem: null, same: 0 };
      //     의뢰는 날 경계에 서고, 픽스처가 놓은 품목이 다시 차면 다음 날 경계에 거둬진다(하루 500ms 남짓 사는 줄) — 그래서 풂은 짧게(250ms) 잘게 하고
      //     매번 얼린 뒤에 읽는다. 픽스처는 두 바퀴에 한 번(종전 ensureBoard 한 바퀴 ≈ 1초에 한 번과 같은 빈도 · skip 셈 그대로).
      for (let k = 0; k < 28; k++) {
        await setFreeze(true);
        b1 = await freshBoard();
        if (b1 && b1.rows && b1.rows.some((r) => (r.give || [])[0] && r.remain > 0)) break;
        if (k % 2 === 0) await shortOnce(keep);
        await setFreeze(false);
        await sleep(250);
      }
      const row = b1 && b1.rows && b1.rows.find((r) => (r.give || [])[0] && r.remain > 0);
      if (!row) { await page.evaluate(() => window.__sendPrimary({ type: '__e2e_day_freeze', on: false })); await sleep(1500); continue; }
      const giveItem = (row.give || [])[0];
      if (!giveItem) { await page.evaluate(() => window.__sendPrimary({ type: '__e2e_day_freeze', on: false })); await sleep(1500); continue; }
      const want = Math.max(1, Math.ceil(row.remain)) + 5;
      await page.evaluate(([it, n]) => window.__sendPrimary({ type: '__e2e_give', items: { [it]: n } }), [giveItem, want]);
      await sleep(900);
      const invB = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
      const tgD = await NM.mark(page);
      await page.evaluate((v) => window.__sendPrimary({ type: 'village_deliver', vid: v }), vid);
      await sleep(1600);
      //   [T1367] 종전 1.6초 뒤 마지막 열두 줄 — 표지 뒤 납품 답("납품" · "바쳤습니다" · 거절)이 하나라도 올 때까지(상한 15초) · 읽는 것은 표지 뒤 전부
      await NM.waitSince(page, tgD, (l) => l.length > 0, { capMs: 15000 });
      //   ★[T2307] 바쳤다는 답이 왔으면 대본 상태(계량기)가 그 뒤에 따로 온다 — 계량기가 오른 것을 본 뒤 잰다(상한 5초 · 판정은 아래 그대로)
      if ((await NM.since(page, tgD)).some((t) => /바쳤습니다/.test(t))) {
        for (let t0 = Date.now(); Date.now() - t0 < 5000; await sleep(100)) {
          if ((await page.evaluate(() => ((window.__onbState || {}).contrib | 0))) > contrib) break;
        }
      }
      const st = await page.evaluate(() => ({ s: window.__onbState || null, fx: window.__onbFxN | 0,
        greet: (window.__onbGreet && window.__onbGreet.lines) ? window.__onbGreet.lines.slice() : [] }));
      st.notes = await NM.since(page, tgD);
      const invA = await page.evaluate(() => (window.__getInv && window.__getInv()) || {});
      if (st.fx > 0 || st.notes.some((t) => /곳간에 쌓였습니다/.test(t))) fxSeen = true;   // ★알림 링버퍼가 아니라 **상태**로 센다
      if (st.notes.some((t) => (OWN ? /고맙네\. 마을이 자네 손을 받아들였네/ : /빈터 하나 내어줌세|밥이라도/).test(t))) hookSeen = true;
      //   ★[T1353] 켬 — 짐 변화 = 낸 것만(늘어난 칸 0 · 갚음 0) · 이 판이 실제로 낸 것이 있을 때만 센다
      if (OWN) { let down = false; for (const k of new Set([...Object.keys(invB), ...Object.keys(invA)])) { const d = (invA[k] || 0) - (invB[k] || 0); if (d > 1e-9) gained.push(`${k}+${d}`); if (d < -1e-9) down = true; } if (down) gave++; }
      // ★★[T62] 쉼터 한 줄은 **말풍선에서** 잡는다 — `showNotice` 는 촌장 대사의 **첫 줄만** 띄운다
      //   (`70-lobby.js` `onbOnMessage`: `msg.lines[0]`). 쉼터는 둘째 줄이라 `__notices` 엔 영영 안 온다.
      //   ⇒ 클라가 이미 노출한 정본 훅 `window.__onbGreet.lines` 를 읽는다(클라 접점 0).
      //   ⚠루프 **안에서** 잡는다 — 다음 촌장 대사가 `__onbGreet` 를 덮어쓴다.
      if (!shelterSaid) { const m = (st.greet || []).concat(st.notes).find((t) => /쉼터/.test(t)); if (m) shelterSaid = m; }
      if (row.take && (invA[row.take] || 0) > (invB[row.take] || 0)) mealSeen = mealSeen || /cooked|food|fish|meat|berry|dried|smoked|pickled/.test(String(row.take));
      contrib = (st.s && st.s.contrib) || contrib;
      if (round === 0) {
        ok(st.notes.some((t) => /납품|바쳤습니다/.test(t)), `[${label}] 납품이 화면 알림으로 돌아온다`);
        ok(fxSeen, `[${label}] ★"곳간에 쌓였다" — 내 행동에 세계가 반응한다(반응 ②)`);
      }
      // 다음 의뢰가 서도록 날을 잠깐 흘린다(냉각 기간 · 재게시) — ★다 채웠으면 **얼린 채로 끝낸다**
      //   (아니면 하루 정산이 새 날로 넘어가 방금 낸 것이 안 보인다 — 정직한 동작이지만 검사는 못 한다)
      if (contrib < need) { await page.evaluate(() => window.__sendPrimary({ type: '__e2e_day_freeze', on: false })); await sleep(2500); }
    }
    ok(contrib >= need, `[${label}] 누적 기여 ${contrib}/${need} — 하나의 카운터로 쌓인다(T11 재사용 축)`);
    ok(hookSeen, OWN ? `[${label}] ★[켬] 훅 대사가 왔다 — "고맙네. 마을이 자네 손을 받아들였네."(밥 · 빈터 0)` : `[${label}] ★훅 대사가 왔다 — "며칠 일손을 보태면 빈터 하나"(목표 ③)`);
    if (OWN) {
      ok(gave >= need && gained.length === 0, `[${label}] ★[켬] 납품 ${gave}번 — 짐 변화는 낸 것만(늘어난 칸 0 = 갚음 0)`, gained.length ? JSON.stringify(gained.slice(0, 4)) : `낸 판 ${gave}`);
      const sN = await page.evaluate(() => window.__onbState || null);
      ok(!!sN && !sN.lotOk && (sN.contrib | 0) >= need && !!sN.own, `[${label}] ★[켬] 받아들임만 쌓인다 — 빈터 선물 0(lotOk 거짓) · 상태에 제 집 줄기 칸`, JSON.stringify(sN && { c: sN.contrib, lot: sN.lotOk, need: sN.need }));
    }

    // ── ★★[T62 2026-09-03] 공용 쉼터 — 사다리 1칸이 **말이 아니라 자리**가 됐는가 ────────
    //   §9.4: *"납품 → **밥 + 공용 쉼터**"*. 여태 이 자리엔 밥만 있었다(보고 T62 §0-ⓒ).
    //   ⚠문장만 보면 자명 통과다 — **좌표로 걸어가서 건물이 있는지**까지 본다(§3 의 요구).
    {
      let row = shRow;
      try { const j = await (await fetch(`http://localhost:${ZPORT}/shelterdbg`, { signal: AbortSignal.timeout(5000) })).json();
            row = (j && j.rows ? j.rows.find((r) => r.vid === vid) : null) || shRow; } catch (e) {}
      ok(!!(row && row.shelter), `[${label}] ★[T62] 이 마을에 **공용 쉼터가 서 있다**`,
        row && row.shelter ? `(${row.shelter.cx},${row.shelter.cy})` : '없음');
      ok(!!(row && row.inTerr), `[${label}] ★[T62] 그 자리는 마을 영토 안이다`);
      ok(!!(row && row.wake && row.wake.kind === 'shelter'),
        `[${label}] ★[T62] 마을 안에서 쓰러지면 **쉼터**에서 깨어난다(도착 지점 폴백이 아니다)`, row && row.wake ? row.wake.kind : '');
      // ★촌장의 말이 그 자리를 가리키는가 — 대사 정본은 온보딩이다
      ok(!!shelterSaid, `[${label}] ★[T62] 촌장이 **쉼터를 말한다** — 화살표 없이 말로(§9.5)`,
        String(shelterSaid).slice(0, 70));
      // ★★걸어가면 **그 자리에 건물이 있다** — 문장이 아니라 실체를 본다
      if (row && row.shelter) {
        const a = toAbs(row.shelter.x, row.shelter.y);
        await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x: x, y: y }), [row.shelter.x, row.shelter.y]);
        await sleep(2500);
        const n = await page.evaluate(([cx, cy]) => {
          const bs = (window.__getAllBuildings && window.__getAllBuildings()) || [];
          let k = 0;
          for (const b of bs) { if (Math.hypot((b.wx != null ? b.wx : b.x) - cx, (b.wy != null ? b.wy : b.y) - cy) <= 160) k++; }
          return k;
        }, [a.x, a.y]);
        ok(n > 0, `[${label}] ★★[T62] **걸어가 보면 그 자리에 건물이 있다** — 사다리 1칸이 실체다`, `반경 160px 안 ${n}조각`);
      } else ok(false, `[${label}] ★★[T62] 쉼터 좌표가 없어 실체를 못 봤다`);
    }
    console.log(`    보상에 먹을 것이 섞였나: ${mealSeen ? '예(납품 → 밥 성립)' : '아니오(이 마을 잉여에 먹을 것이 없었다)'}`);
    await snap('onb-04-delivered');

    // ── ⑥ 빈터 권리 → 클레임 ────────────────────────────────────────────────
    const stL = await page.evaluate(() => window.__onbState || null);
    if (OWN) ok(!!stL && !stL.lotOk, `[${label}] ★[켬] 빈터 권리는 의뢰로 안 선다(선물 0) — 집터는 영토 밖 빈 들에서 제 재료로`, JSON.stringify(stL && stL.lotOk));
    else ok(!!(stL && stL.lotOk && stL.lot), `[${label}] 빈터 권리가 섰다`, stL && stL.lot ? `(${Math.round(stL.lot.x)},${Math.round(stL.lot.y)}) r=${stL.lot.r}` : 'X');
    if (stL && stL.lot) {
      // ★★★클레임의 성사 여부는 **알림으로 세지 않는다.**
      //   `window.__notices` 는 **40칸 링버퍼**다 — 길이가 40에 붙으면 `slice(길이)` 가 늘 빈 배열이고,
      //   촌장 근접 틱·게시판이 계속 써 넣어 내 답을 밀어낸다. 이 하네스가 두 번 그렇게 헛짚었다
      //   (족보: "성사 여부를 알림 로그로 세지 마라 — **상태로** 세라" · 거래소 배치 2026-08-27).
      //   ⇒ **DB 의 claims 행 수**로 센다. 세우면 늘고, 거절되면 그대로다. 거짓말할 수 없는 신호다.
      const { DatabaseSync: DBS } = require('node:sqlite');
      const zdb = new DBS(ZDB);
      //   ★★[T192] 세는 것은 **이 사람의 땅**이다(`owner_id`). 전에는 표 전체를 셌는데, 그건
      //     "세상에 사유지가 하나도 없다"는 뜻이라 호 절이 제 마을을 세우는 순간 거짓이 된다.
      //     문장이 이미 *"아직 **내** 땅이 하나도 없다"* 였으니 이게 그 문장의 제 뜻이다(완화 아님 —
      //     아래 델타 둘도 같은 필터로 좁아져서 오히려 더 엄해진다).
      const MYPID = await page.evaluate(() => (window.__getPlayerId ? window.__getPlayerId() : null));
      const claimN = () => { try { return zdb.prepare('SELECT COUNT(*) AS n FROM claims WHERE owner_id = ?').get(String(MYPID || '')).n | 0; } catch (e) { return -1; } };
      const claimTry = async (x, y) => {
        await page.evaluate(([px, py]) => window.__sendPrimary({ type: 'teleport_debug', x: px, y: py }), [x, y]);
        await sleep(1500);
        const before = claimN();
        const tgC = await NM.mark(page);
        await page.evaluate(() => window.__sendPrimary({ type: 'claim', kind: 'personal' }));
        await sleep(1800);
        //   [T1367] 종전 1.8초 뒤 마지막 여섯 줄 — 칸 수가 바뀌었거나 표지 뒤 답(거절 까닭)이 올 때까지 더(상한 15초 · 판정은 부른 쪽 그대로)
        await NM.waitSince(page, tgC, (l) => l.length > 0 || claimN() !== before, { capMs: 15000 });
        return { before, after: claimN(), notes: (await NM.since(page, tgC)).join(' | ') };
      };
      await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { wood: 20, stone: 20 } }));
      await sleep(700);
      ok(claimN() === 0, `[${label}] (상황) 아직 내 땅이 하나도 없다 — 아래 델타가 자명 통과가 아니다`, `claims=${claimN()}`);
      if (OWN) {
        //   ★[T1353] 켬 — 문은 사유지 캐논(영토 밖 = 누구나 · 영토 안 = 인정 구성원) · 이 사람은 받아들임 3 · 미가입(인정 아님)
        const r1 = await claimTry(lx, ly);   // 마을 한복판 = 영토 안
        ok(r1.after === r1.before && /영토 안 집터는/.test(r1.notes), `[${label}] ★[켬] 영토 안은 인정 전이라 거절된다`, `claims ${r1.before}→${r1.after} · ${JSON.stringify(r1.notes.slice(-90))}`);
        //   도착 지점(어귀 밖 2셀 — 부팅 때의 경계)에서 시작해 마을 중심에서 멀어지는 쪽으로 4셀씩 — 영토가 자라 도착 지점을 덮은 마을이 있다(광산4 실측 · 회부)
        let r2 = null, out = 0;
        const ux = V.arrive.x - lx, uy = V.arrive.y - ly, ul = Math.hypot(ux, uy) || 1;
        for (let k = 0; k <= 10; k++) {
          r2 = await claimTry(Math.round(V.arrive.x + ux / ul * k * 128), Math.round(V.arrive.y + uy / ul * k * 128));
          if (r2.after === r2.before + 1) { out = k * 4; break; }
          if (!/영토 안 집터는/.test(r2.notes)) break;   // 영토 말고 다른 까닭이면 멈춘다(그대로 빨강)
        }
        ok(!!r2 && r2.after === r2.before + 1, `[${label}] ★[켬] 영토 밖 빈 들에 내 땅을 걸었다(빈터 권리 없이 · 미가입)`, `도착 지점에서 바깥으로 ${out}셀 · claims ${r2 && r2.before}→${r2 && r2.after} · ${JSON.stringify(r2 && r2.notes.slice(-90))}`);
      } else {
      // 구역 **밖**에서는 여전히 거절돼야 한다(게이트가 진짜 게이트인지)
      const r1 = await claimTry(stL.lot.x + stL.lot.r * 3, stL.lot.y);
      //   ★[T1389] 사유지 돌봄 켬(`T1305_DEEDS` — -on 가지 기본)이면 구역 밖 문은 사유지 캐논(영토 밖 빈 들 = 누구나 · 영토 안 = 인정 구성원 · `_t1305Gate`) — 걸리거나 영토 까닭으로만 거절
      if (DEEDS_ON) ok(r1.after === r1.before + 1 || (r1.after === r1.before && /영토 안 집터는/.test(r1.notes)), `[${label}] ★[돌봄 켬] 구역 밖은 사유지 캐논 — 빈 들이면 걸리고 영토 안이면 영토 까닭으로 거절`, `claims ${r1.before}→${r1.after} · ${JSON.stringify(r1.notes.slice(0, 90))}`);
      else ok(r1.after === r1.before, `[${label}] 구역 밖은 종전 규칙 그대로 거절된다`, `claims ${r1.before}→${r1.after} · ${JSON.stringify(r1.notes.slice(0, 90))}`);
      // 구역 **안**에서는 통과
      const r2 = await claimTry(stL.lot.x, stL.lot.y);
      ok(r2.after === r2.before + 1, `[${label}] ★마을 어귀 빈터에 내 땅을 걸었다(목표 ③ 도달)`, `claims ${r2.before}→${r2.after} · ${JSON.stringify(r2.notes.slice(0, 90))}`);
      }
      try { zdb.close(); } catch (e) {}
      await snap('onb-05-lot');
    }

    // ── ⑦ 하루 정산 한 줄 ───────────────────────────────────────────────────
    await page.evaluate(() => window.__sendPrimary({ type: 'onboarding_day' }));
    await sleep(1000);
    const dayLine = await page.evaluate(() => ({ d: window.__onbDay || null, hud: (document.getElementById('onbHud') || {}).textContent || '' }));
    ok(!!dayLine.d, `[${label}] 하루 정산이 온다(이력서 데이터 재사용)`, JSON.stringify(dayLine.d));
    ok(/의뢰|빈터|오늘/.test(dayLine.hud), `[${label}] HUD 한 줄에 실제로 그려졌다 — 새 패널 0(§9.5)`, JSON.stringify(dayLine.hud));
    if (OWN) ok(/받아들임 \d+/.test(dayLine.hud) && !/빈터/.test(dayLine.hud), `[${label}] ★[켬] HUD 계량기 — "받아들임 n"(빈터 문턱 0)`, JSON.stringify(dayLine.hud));

    // ── ⑧ 허기 1단계 — §9.4 "걷는 동안 허기 1단계"가 **화면에** 오는가 ──────────
    //   ★문턱은 `body.js` 정본에서 읽는다(하네스가 상수를 박으면 곡선이 바뀌는 날 조용히 틀린다).
    const Body = require(path.join(ROOT, 'server', 'body'));
    const thr = Body.STAGE_AT.hunger[0] + Body.CFG.STAGE_HYST;      // 심각도 문턱
    //   ★★[T242 2026-09-13] **도착 게이지로 잰다**(여기서 다시 읽지 않는다) — T202 ⑩ 문법: 재려는 순간을 제대로 잡는다.
    //     이 줄이 말하는 것은 *"**도착하자마자** 배고픈 게 아니다"* 인데, 종전엔 납품 루프·쉼터·하루 정산을
    //     **다 지난 뒤** 다시 읽었다. 실측: 도착 허기 56.0(T203 이 정한 시작값 · 판 불변) → ⑧ 시점 52.0,
    //     문턱은 51.0 — 여유가 **1.0** 뿐이라 앞 절이 조금만 길어지면 넘었다(T235 2판 `0.500 < 0.490`).
    //     도착값으로 재면 여유가 **5.0** 이고 시작값이 고정이라 판 흔들림이 0 이다.
    const sev0 = 1 - gauges.hunger / 100;
    ok(sev0 < thr, `[${label}] 시작은 문턱 **아래**다 — 도착하자마자 배고픈 게 아니다(도착 게이지)`, `심각도 ${sev0.toFixed(3)} < ${thr.toFixed(3)} · 도착 허기 ${gauges.hunger.toFixed(1)}`);
    //   ★남은 시간을 **계산하지 않는다**(감쇠는 구간별이라 손으로 옮겨 적으면 그게 사본이다) —
    //     실제로 뜰 때까지 **재고**, 그 시간이 §9.4 의 "첫 몇 분" 안인지를 본다.
    let hungerStage = 0, md = [];
    const tH = Date.now();
    for (let i = 0; i < 90 && hungerStage < 1; i++) {         // 최대 ~4.5분
      md = await page.evaluate(() => (window.__moodles ? window.__moodles() : []));
      hungerStage = (md.find((m) => m.axis === 'hunger') || {}).stage || 0;
      if (hungerStage < 1) await sleep(3000);
    }
    const hSec = (Date.now() - tH) / 1000;
    ok(hungerStage >= 1, `[${label}] ★허기 1단계가 실제로 떴다(결핍 ①이 화면에 있다)`, `단계 ${hungerStage} · 무들 ${JSON.stringify(md.map((m) => m.axis + m.stage))}`);
    console.log(`    입장부터 허기 1단계까지 대략 ${(sessionSec() + hSec).toFixed(0)}초 — §9.4 "0~3분" 대조`);
    await snap('onb-06-hunger');

    ok(errs.length === 0, `[${label}] 페이지 스크립트 에러 0`, errs.slice(0, 3).join(' | '));
    console.log(`    리소스 404: ${notFound.length ? [...new Set(notFound)].slice(0, 5).join(' ') : '없음'}`);
    await ctx.close();
    return { errs };
  }

  // ★★[T181 2026-09-12] **호를 대본보다 먼저 걷는다.** T174 가 잰 것이 이유다:
  //   대본이 수백 게임일을 돌린 뒤에는 **의뢰 줄이 없어** 기여가 안 쌓인다(게이트가 아니라 빈 판).
  //   ⇒ 판이 젊을 때 ①~⑤ 를 걷고, 그 뒤 대본이 제 두 사람을 걷고, 마지막에 ⑥~⑨ 를 마저 걷는다.
  //   ⚠이 순서가 대본을 밀지 않는 이유: ⑤까지는 **아무것도 시작 화면에 안 올린다**
  //     (`이방인 받기` 는 기본 꺼짐 — 유저 마을은 줄에 안 실린다 · T19 규약).
  // ═══ ★★[T174 2026-09-11] **온보딩 전체 호** — 세 카드가 각자 제 절만 재고 넘긴 그 호 ════════
  //   T128(빈터·건립·소개문) · T167(받기·시작 화면 줄·인사가 소개문) · T159(소속 표지·인출)이
  //   **한 판에서** 참인지 본다. 여기서는 브라우저를 안 쓴다 — 재는 것이 그림이 아니라 **계약**이고,
  //   호가 길어 실클라로 걸으면 30분 예산을 넘긴다(대본은 위에서 이미 실클라로 걸었다).
  //   ⚠**깨지는 자리는 고치지 않는다**(이 카드는 하네스만) — 걸음 표에 적고 회부한다.
  console.log('\n══ [T174] 온보딩 전체 호 — 기여 → 빈터 → 건립 → 인구 → 받기 → 시작 → 인사 → 인출 ══');
  const ARC = [];
  //   ★걸음은 **그 자리에서 찍는다** — 판이 중간에 죽어도 어디까지 갔는지가 남는다
  //     (1차 판이 표를 끝에만 찍었다가 프로세스가 조용히 죽어 아무것도 안 남았다).
  //   ★★[T192] 걸음마다 **메모리도** 찍는다 — 조용한 죽음이 OOM 이면 그 기울기가 증거다.
  //   ★네 번째 인자 `deleg` = **대리 초록**(이 판이 안 재고 다른 하네스를 가리키며 찍은 것).
  //     T192 가 그 네 줄을 전부 걷어냈으므로 이제 0 이어야 하고, 아래 판정이 그걸 지킨다.
  const step = (n, okv, note, deleg) => {
    const r = { n, ok: !!okv, note: note === undefined ? '' : String(note), deleg: !!deleg };
    ARC.push(r);
    console.log(`    ${r.ok ? '○' : '●'} ${r.n}${r.note ? '  — ' + r.note : ''}   [${mem()}]`);
    return !!okv;
  };
  {
    const WebSocket = require('ws');
    const wsConnect = (username, password, startVid, port) => new Promise((resolve, reject) => {
      const q = new URLSearchParams({ username, password, name: username, color: '#5a9ae0' });
      if (startVid != null) q.set('start_vid', String(startVid));
      const ws = new WebSocket(`ws://localhost:${port || ZPORT}/?${q}`);
      const C = { ws, username, pid: null, playerId: null, notices: [], msgs: [], closed: false };
      const to = setTimeout(() => reject(new Error(`${username} 접속 시간초과`)), 30000);
      ws.on('message', (raw) => {
        let m = null; try { m = JSON.parse(String(raw)); } catch (e) { return; }
        //   ★★틱은 담지 않는다 — 30Hz 짜리가 몇 분이면 수십만 개다. 1차 판이 여기서
        //     **조용히 죽었다**(표도 안 남기고). 나머지도 마지막 300개만 든다.
        if (m.type !== 'tick' && m.type !== 'gauges') { C.msgs.push(m); if (C.msgs.length > 300) C.msgs.shift(); }
        if (m.type === 'welcome') { C.pid = m.pid; C.playerId = m.playerId; clearTimeout(to); resolve(C); }
        else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      });
      ws.on('error', (e) => { clearTimeout(to); reject(e); });
      ws.on('close', () => { C.closed = true; });
      C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
      //   ★알림도 마지막 200줄만(같은 이유)
      C.trim = setInterval(() => { if (C.notices.length > 200) C.notices.splice(0, C.notices.length - 200); }, 5000);
    });
    const snd = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
    const chat = (C, t) => snd(C, { type: 'chat', text: t });
    const shut = (C) => { try { clearInterval(C.beat); clearInterval(C.trim); C.ws.close(); } catch (e) {} };
    const lastN = (C, n) => JSON.stringify(C.notices.slice(-(n || 1)));
    //   ★막힌 땅을 피해 가며 선다(e2e-friends 와 같은 규약 · 판정 자리에 이모지 0)
    //   ⚠후보를 **가까이** 둔다 — 초안은 한 걸음 37px 씩 밀어 24번째엔 900px 밖이었고,
    //     거기선 게시판 게이트(`_villageNear`)가 "마을 중심에서 너무 멀다"로 닫힌다(납품 0 의 원인).
    const WARP_RING = [[0, 0], [24, 0], [0, 24], [-24, 0], [0, -24], [24, 24], [-24, 24], [24, -24], [-24, -24],
                       [48, 0], [0, 48], [-48, 0], [0, -48], [48, 48], [-48, -48], [72, 0], [0, 72], [-72, 0], [0, -72]];
    const warp = async (C, x, y) => {
      for (const [dx, dy] of WARP_RING) {
        C.notices.length = 0;
        snd(C, { type: 'teleport_debug', x: Math.round(x) + dx, y: Math.round(y) + dy });
        await sleep(350);
        if (C.notices.some((t) => /텔레포트 →/.test(t))) return true;
      }
      return false;
    };
    const jget2 = async (u) => { try { const r = await fetch(u, { signal: AbortSignal.timeout(5000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
    const jpost2 = async (u, b) => { try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); return r.ok ? await r.json() : null; } catch (e) { return null; } };

    // ★★[T181 2026-09-12] **제 판**을 띄운다 — T174 가 잰 것이 곧 이유다: 대본 뒤 세계는
    //   수백 게임일이 지나 **의뢰 줄이 없다**(게이트가 아니라 빈 판이었다). 호 ①~⑤ 를 걸으려면
    //   **새 판**이 필요하다. 기동 문법은 `test-handoff-body` 의 두 번째 존 그대로다(새 픽스처 0):
    //   같은 central(3010) · 다른 포트(3021) · 다른 존 id(`nippon`) · 제 DB.

    //   ★★[T181 2026-09-12] **젊은 판 걷기는 손잡이 뒤에 둔다(`ARC_FIRST=1`).**
    //     실측: 이 절을 대본보다 먼저 두면 ①② 가 **초록**이 된다(기여 3/3 · 빈터 (14832,78704) r=320) —
    //     T174 회부 2("젊은 판이 필요하다")가 그렇게 닫혔다. 그런데 **이 상자(2코어)에서는**
    //     그 뒤가 못 버틴다: 건립을 부르면 하네스가 예외 없이 죽고(3판), 건립을 꺼도 곧 죽는다.
    //     ⇒ **기본은 끈다**(대본이 늘 돌아야 한다) · 메모리가 넉넉한 판에서 `ARC_FIRST=1` 로 켠다.
    let A = null, NEWVID = null, HALL = null, TID = null, V = null, NPC = [];
    //   ★★[T787 2026-10-18 · 길드 = 마을 · 켬 기본] 이 호의 "길드 팔"은 켬에서 **마을 팔**이다 — 길드를 central 에 세우지 않는다.
    //     ⓪d 소개 = 세운 사람(촌장)이 창설 **뒤에** 적는다 · ⑨b 잠금 = 촌장 · ⑪ 길드원 도착 = **부름**(`/초대` → `/수락`) ·
    //     ⑫b 재접속 = 다시 안 앉는다(길드 → 마을 다리 0) · ⑫c·⑫d 길드 탈퇴·해체 = 옛 문이 닫혔다(존이 안 연다). 끔(`T785_VILLAGE_ONLY=0`)은 종전 호 그대로.
    const KIN787 = process.env.T785_VILLAGE_ONLY !== '0';
    const INTRO = '돌칼 사람들은 강가에 산다';
    if (process.env.ARC_FIRST !== '1') {
      step('⓪b~② 젊은 판 걷기', false, '★`ARC_FIRST=1 ARC_FOUND=1` 로 켠다 — 켜면 **전수 초록**(T197 실측 · 한 판 ~6분 · 대본은 그대로 67/0)');
      step('⓪d 길드를 세우고 소개를 적었다', false, '손잡이 뒤 — 미측정');
      step('③ 건립(임시 4칸→village_start→advance×3)', false, '손잡이 뒤 — 미측정');
      step('③c ★창설 = 소속(픽스처 0)', false, '손잡이 뒤 — 미측정');
      step('④ 인구(곳간 식량→주민)', false, '손잡이 뒤 — 미측정');
      step('⑤ 곳간 3일치', false, '손잡이 뒤 — 미측정');
      step('⑥ /이방인 받기 · ⑦ 시작 화면', false, '손잡이 뒤 — 미측정');
      step('⑧ 소개문이 시작 화면과 인사에 뜬다', false, '손잡이 뒤 — 미측정');
      step('⑨ 꺼내기(세운 사람 = 촌장) · ⑨b 길드 곳간 잠금 걷음 · ⑨c 그 뒤에도 촌장은 꺼낸다', false, '손잡이 뒤 — 미측정');
      step('⑩ 무길드 대조 팔', false, '손잡이 뒤 — 미측정');
      step('⑪ 길드원 도착 → 소속(+비길드원 대조 · 옮김 여부)', false, '손잡이 뒤 — 미측정');
    } else {
    // ═══ 건립 한 벌 — ★[T197] **두 팔이 같은 함수를 쓴다**(길드 창설자 · 무길드 창설자 · 사본 0) ═══
    const CELL = 32;
    //   ★정확한 셀에 선다(사유지는 **선 셀**에 깔린다 — 워프 링이 밀면 엉뚱한 칸을 산다)
    const warpCell = async (C, X, Y) => {
      C.notices.length = 0;
      snd(C, { type: 'teleport_debug', x: X * CELL + 16, y: Y * CELL + 16 });
      await sleep(400);
      return C.notices.some((t) => /텔레포트 →/.test(t));
    };
    //   ★자리 찾기는 **서버에게 묻는다**(사본 금지). `tryVillageStart` 는 거리부터 보고(dryRun)
    //     그 다음에 사유지를 보므로, 땅 없이 쏴 보면 답이 자리를 알려 준다:
    //       `너무 가깝다` → 더 멀리 · `사유지` → **거리는 통과** · `물·바위` → 딴 쪽.
    const probe = async (C, X, Y) => {
      C.notices.length = 0;
      snd(C, { type: 'village_start', atX: X * CELL + 16, atY: Y * CELL + 16 });
      await sleep(700);
      return (C.notices.slice(-3).join(' | ') || '(답 없음)');
    };
    //   반환 { SITE, hall, vid, why } — 실패하면 hall 이 null 이고 why 가 그 이유다.
    const foundAt = async (C, baseCx, baseCy, centers, tag) => {
      //   ★재료 — 임시 사유지 4칸(통나무 1씩) + 회관 3단(돌 70 · 통나무 80) + 곡괭이(①② 가 5씩 닳는다).
      //     픽스처는 **물건만** 준다(캐는 사슬은 이 하네스가 재는 것이 아니다 · `E2E_GIVE` 게이트).
      //     ⚠**곡괭이는 `items` 가 아니라 `tools`** — 도구는 수량이 아니라 인스턴스다(T192 실측).
      snd(C, { type: '__e2e_give', items: { stone: 400, wood: 400 }, tools: ['pickaxe', 'pickaxe', 'pickaxe'] }); await sleep(900);
      const far = (X, Y, n) => centers.every((v) => Math.hypot(X - v.cx, Y - v.cy) >= n);
      let SITE = null, why = '';
      outer:
      for (const R of [60, 75, 95, 120, 150]) {
        for (const [ux, uy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const X = baseCx + Math.round(ux * R), Y = baseCy + Math.round(uy * R);
          if (X < 8 || Y < 8) continue;
          if (!far(X, Y, 58)) continue;
          if (!(await warpCell(C, X, Y))) { why = `워프 실패 (${X},${Y})`; continue; }
          const w = await probe(C, X, Y);
          if (/사유지/.test(w)) { SITE = { X, Y }; break outer; }
          why = w;
        }
      }
      if (!SITE) return { SITE: null, hall: null, vid: null, why: `자리 못 찾음 — ${why}` };
      //   ★임시 사유지 4칸 = 회관 발자국 2×2. 슬롯이 **정확히 4개**인 것이 이 경로의 설계다.
      let got = 0;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        if (!(await warpCell(C, SITE.X + dx, SITE.Y + dy))) continue;
        C.notices.length = 0;
        snd(C, { type: 'claim', kind: 'temporary' });
        await sleep(600);
        if (C.notices.some((t) => /사유지를 두었습니다/.test(t))) got++;   // ★[T1190 ①] 알림 문장
      }
      if (got < 4) return { SITE, hall: null, vid: null, why: `임시 사유지 ${got}/4 · ${lastN(C, 1)}` };
      await warpCell(C, SITE.X, SITE.Y);
      C.notices.length = 0; C.msgs.length = 0;
      console.log(`    · [${tag}] 착공 보냄 (${SITE.X},${SITE.Y})  [${mem()}]`);
      snd(C, { type: 'village_start', atX: SITE.X * CELL + 16, atY: SITE.Y * CELL + 16 });
      await sleep(1500);
      let site = null;
      for (let k = 0; k < 12 && !site; k++) {
        const m = C.msgs.slice().reverse().find((x) => x.type === 'building_added' && x.building && x.building.type === 'village_site');
        if (m) site = m.building; else await sleep(700);
      }
      if (!site) return { SITE, hall: null, vid: null, why: `착공 실패 · ${lastN(C, 2)}` };
      let hall = null;
      for (let k = 0; k < 12 && !hall; k++) {
        C.notices.length = 0; C.msgs.length = 0;
        snd(C, { type: 'village_advance', buildingId: site.id }); await sleep(1500);
        const hm = C.msgs.slice().reverse().find((x) => x.type === 'building_added' && x.building && x.building.type === 'village_hall');
        if (hm) hall = hm.building;
      }
      if (!hall) return { SITE, hall: null, vid: null, why: `건립 실패 · ${lastN(C, 2)}` };
      //   ★새 마을의 vid — **`/welcomedbg` 에서** 찾는다(`/startinfo` 는 `listable` 통과분만 싣는다).
      let vid = null;
      for (let k = 0; k < 20 && vid == null; k++) {
        const d = await jget2(`http://localhost:${ZPORT}/welcomedbg`);
        const rows = (d && Array.isArray(d.villages)) ? d.villages : [];
        const mine = rows.filter((r) => !centers.some((c) => (c.vid | 0) === (r.vid | 0)));
        if (mine.length) vid = mine[mine.length - 1].vid | 0; else await sleep(1000);
      }
      return { SITE, hall, vid, why: '' };
    };
    //   ★곳간 채우기 · 쉼터 · 받기 — 세 팔이 같은 줄을 쓴다(사본 0)
    const fillGranary = async (C, hall) => {
      for (let k = 0; k < 6; k++) {
        snd(C, { type: '__e2e_give', items: { food: 300 } }); await sleep(400);
        snd(C, { type: 'village_deposit', buildingId: hall.id, want: { food: 300 } }); await sleep(900);
      }
    };
    const buildShelterAndOpen = async (C, hall) => {
      const HX = Math.round(hall.x), HY = Math.round(hall.y);
      await warp(C, HX + 96, HY + 96);
      snd(C, { type: '__e2e_give', items: { pillar: 12, rafter: 16, fiber: 12, thatch: 16 } }); await sleep(700);
      C.msgs.length = 0; C.notices.length = 0;
      snd(C, { type: 'shelter_start', atX: HX + 96, atY: HY + 96 }); await sleep(1200);
      const sh = C.msgs.slice().reverse().find((m) => m.type === 'building_added' && m.building && m.building.type === 'shelter_site');
      for (let k = 0; k < 6 && sh; k++) { snd(C, { type: 'shelter_advance', buildingId: sh.building.id }); await sleep(1100); }
      const done = C.msgs.slice().reverse().some((m) => m.type === 'building_added' && m.building && m.building.type === 'shelter');
      await warp(C, HX + 40, HY + 40);
      C.notices.length = 0; chat(C, '/이방인 받기'); await sleep(1200);
      return done;
    };
    //   ★★[T197] `wantIntro` — 소개문은 **캐시로만** 답한다(guild.js 규약 ④: 시작 화면은 기다릴 수 없다).
    //     그래서 **첫 요청은 설계상 빈 칸**이고 그 요청이 채우기를 시작한다. 로비를 한 번 더 새로
    //     고치면 온다 — 하네스도 사람처럼 다시 물어야 한다(이게 규약을 존중하는 읽기다).
    const startLineOf = async (vid, wantIntro) => {
      let last = null;
      for (let k = 0; k < 30; k++) {
        const si = await jget2(`http://localhost:${ZPORT}/startinfo`);
        const r = si && si.ok && (si.villages || []).find((v) => (v.vid | 0) === (vid | 0));
        if (r) { last = r; if (!wantIntro || String(r.intro || '')) return r; }
        await sleep(1200);
      }
      return last;
    };
    //   ★등짐의 밥 — 인출이 **실제로 주는지**는 곳간이 아니라 여기서 잰다(T174 ⑦f2 가 배운 것:
    //     살아 있는 마을은 제 곳간을 저 혼자 축낸다 — 곳간의 감소는 인출의 증거가 못 된다).
    //   ★[T779 2026-10-18] 꺼내기 = 촌장 한 사람(길드 마을 = central 길드장 · 무길드 = 창설자) · 한도 없음 — 옛 하루 몫 · 길드 곳간 잠금은 걷었다.
    const packFood = (C) => { const m = C.msgs.slice().reverse().find((x) => x.type === 'inventory' && x.inventory); return m ? (+m.inventory.food || 0) : NaN; };
    const withdrawOnce = async (C, hall) => {
      await warp(C, Math.round(hall.x) + 40, Math.round(hall.y) + 40);
      C.msgs.length = 0; snd(C, { type: '__e2e_give', items: { stone: 1 } }); await sleep(700);
      const p0 = packFood(C);
      C.notices.length = 0; C.msgs.length = 0;
      //   ⚠품목 이름은 **재화의 우리말**이다(`ItemLabel.CATEGORY_KO.food = '🍞 식량'`) — 요리 이름(`밥`)이 아니다.
      chat(C, '/곳간 식량 20'); await sleep(1800);
      snd(C, { type: '__e2e_give', items: { stone: 1 } }); await sleep(700);
      const notes = lastN(C, 2), p1 = packFood(C);
      return { p0, p1, notes, gave: Number.isFinite(p0) && Number.isFinite(p1) && p1 > p0,
        //   ★[T779] 촌장 판정 거절 셋(촌장 아님 · 사람 촌장 없음 · central 못 물음) — 판정 자리 `membership._chiefNow` · `chiefCheck` 의 그 말
        chiefNo: /곳간은 촌장만 열 수 있습니다|사람이 열지 않습니다|촌장을 확인하지 못(했다|해)/.test(notes),
        //   ★[T202] **기근은 잠금이 아니다**(T159 의 다른 문 · 마을의 형편). 셋을 갈라 놓지 않으면
        //     대조 팔이 "곳간이 잠겼다"와 "마을이 굶는다"를 구별 못 하고 거짓 빨강이 난다(실측).
        famine: /마을이 굶고 있/.test(notes) };
    };
    //   ★★[T197] 한 번으로 판정하지 않는다 — 등짐 답(`inventory`)이 늦게 닿는 판이 있다(아래 고리 그대로).
    //     ★[T779] 옛 까닭 둘(길드 곳간문 캐시 · 하루 몫 1)은 걷혔다 — 남은 판정 불가는 없다 · 촌장 거절은 **그 자리에서** 돌려준다(기다려도 안 풀린다).
    const withdrawUntil = async (C, hall, want) => {
      let last = null;
      for (let k = 0; k < 8; k++) {
        const r = await withdrawOnce(C, hall);
        last = r;
        if (r.famine) return { ...r, n: k + 1 };            // 기근은 기다려도 안 풀린다 — 그 자리에서 돌려준다
        if (want === 'give' && r.gave) return { ...r, n: k + 1 };
        if (want === 'refuse' && r.chiefNo) return { ...r, n: k + 1 };
        if (want === 'give' && r.chiefNo) return { ...r, n: k + 1 };   // ★[T779] 촌장 거절도 기다려 안 풀린다
        await sleep(1200);
      }
      return { ...last, n: 8 };
    };
    //   ★[T779] 소속을 재는 자리 — `/소속`(마을 사람이면 형편을 되읊는다: "… 사람 — N일째" · 아니면 권함이 없다는 말).
    //     옛 자리 `/곳간`("아직 마을 사람이 아니다")은 걷혔다 — 곳간 형편 한 줄은 이제 누구에게나 선다(꺼내기는 촌장만).
    //     ⚠권함이 걸린 비소속에게 `/소속` 은 수락이다 — 이 호의 비소속 셋(⑪b 낯선 이 · ⑫a 탈퇴 직후)은 권함이 없다(`leave` 가 지운다 · 납품 0).
    const memberLine = async (C) => { C.notices.length = 0; chat(C, '/소속'); await sleep(1300); return C.notices.slice(-2).join(' | '); };
    const isMember = (line) => /사람 — .*일째/.test(line);

    try {
        let si0 = null;
        for (let i = 0; i < 180; i++) {
          si0 = await jget2(`http://localhost:${ZPORT}/startinfo`);
          if (si0 && si0.ok && si0.villages && si0.villages.length) break;
          await sleep(1000);
        }
        V = si0 && si0.ok && si0.villages.find((v) => !v.player);
        step('⓪b 제 판에 NPC 마을이 섰다', !!V, V ? `${V.name} (vid ${V.vid}) · ${si0.villages.length}곳` : '없다');
        if (!V) throw new Error('마을 없음');
        NPC = (si0.villages || []).map((v) => ({ cx: v.cx | 0, cy: v.cy | 0, vid: v.vid | 0, name: v.name }));

        A = await wsConnect('arcfounder', 'arcpw', V.vid | 0);
        await sleep(1500);
        step('⓪c 그 마을을 시작지로 접속', !!A.playerId, A.playerId);

        // ── ⓪d 길드 하나 — **종전 경로 그대로**(central `/tribe/create` → `tribe_set` → `/소개`) ──
        //   ★[T197] 이 줄이 있어야 ⑧ 이 잴 것이 생긴다. 픽스처가 아니라 `e2e-guild` 가 쓰는 그 문이다.
        if (!KIN787) {
        try {
          const r = await fetch(`http://localhost:${CPORT}/tribe/create`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ player_id: A.playerId, name: '돌칼' }) });
          const j = r.ok ? await r.json() : null;
          TID = j && j.ok ? j.tribe_id : null;
        } catch (e) {}
        if (TID) { snd(A, { type: 'tribe_set', tribeId: TID, tribeName: '돌칼' }); await sleep(900); }
        A.notices.length = 0; chat(A, `/소개 ${INTRO}`); await sleep(1500);
        step('⓪d 길드를 세우고 소개를 적었다', !!(TID && A.notices.some((t) => /소개를 적었습니다/.test(t))),
          `tribe ${TID} · ${lastN(A, 1)}`);
        } else {
          //   ★[T787] 켬 — 마을 사람이 아니면 소개를 못 쓴다(촌장 문) · 대조: 지금 쓰면 거절된다(아래 ③d 가 창설 뒤에 적는다)
          A.notices.length = 0; chat(A, `/소개 ${INTRO}`); await sleep(1300);
          step('⓪d [켬] 아직 마을 사람이 아니면 소개를 못 쓴다(촌장 문 · 창설 뒤에 적는다)', A.notices.some((t) => /마을 사람이 아닙니다/.test(t)), lastN(A, 1));
        }

        await warp(A, (V.cx | 0) * 32 + 16, (V.cy | 0) * 32 + 16);

        // ── ① 기여 3회 — 판이 새것이라 의뢰 줄이 열려 있다
        let done = 0;
        for (let k = 0; k < 60 && done < 3; k++) {
          A.msgs.length = 0; snd(A, { type: 'village_board', vid: V.vid | 0 }); await sleep(800);
          const bd = A.msgs.slice().reverse().find((m) => m.type === 'village_board' && m.board && Array.isArray(m.board.rows));
          const row = bd && bd.board.rows.find((r) => r && (r.remain | 0) > 0 && Array.isArray(r.give) && r.give.length);
          if (!row) { if (!bd) ARC._boardErr = (A.notices.slice(-1)[0] || '(답 없음)'); await sleep(1500); continue; }
          const give = row.give[0], n = Math.max(4, (row.remain | 0) * 4);
          snd(A, { type: '__e2e_give', items: { [give]: n } }); await sleep(500);
          A.notices.length = 0;
          snd(A, { type: 'village_deliver', vid: V.vid | 0, item: give, want: n });
          await sleep(1200);
          if (A.notices.some((t) => /납품|바쳤습니다/.test(t))) done++;
        }
        A.msgs.length = 0; snd(A, { type: 'onboarding_state' }); await sleep(900);
        const st1 = A.msgs.slice().reverse().find((m) => m.type === 'onboarding_state' && m.state);
        const contrib = st1 ? (st1.state.contrib | 0) : -1;
        step('① 기여 3회', contrib >= 3, `기여 ${contrib}/${st1 ? st1.state.need : '?'} · 납품성사 ${done}`
          + (contrib < 3 && ARC._boardErr ? ` · 게시판: ${ARC._boardErr}` : ''));
        const LOT = st1 && st1.state.lot ? st1.state.lot : null;
        step('② 빈터 권리', !!(st1 && st1.state.lotOk && LOT), LOT ? `(${Math.round(LOT.x)},${Math.round(LOT.y)}) r=${LOT.r}` : '없다');
        if (!LOT) throw new Error('빈터 없음');

        // ═══ ③ 건립 — ★[T192] 빈터는 **집터**다(어귀 10셀). 마을은 **53셀 밖**에 임시 4칸을 깔고 세운다 ═══
        if (process.env.ARC_FOUND !== '1') {
          step('③ 건립(임시 4칸→village_start→advance×3)', false, '`ARC_FOUND=1` 로 켠다');
          step('④ 인구(곳간 식량→주민)', false, '③ 뒤 — 미도달');
          step('⑤ 곳간 3일치', false, '③ 뒤 — 미도달');
        } else {
          const f1 = await foundAt(A, V.cx | 0, V.cy | 0, NPC, '길드팔');
          step('③ 건립(임시 4칸 → village_start → advance×3)', !!f1.hall,
            f1.hall ? `회관 ${f1.hall.id} · 셀 (${f1.SITE.X},${f1.SITE.Y}) · ${V.name} 에서 ${Math.round(Math.hypot(f1.SITE.X - (V.cx | 0), f1.SITE.Y - (V.cy | 0)))}셀` : f1.why);
          if (!f1.hall) throw new Error(f1.why);
          HALL = f1.hall; NEWVID = f1.vid;
          step('③b 새 마을이 세계에 등록됐다', NEWVID != null, NEWVID != null ? `vid ${NEWVID}` : '못 찾음');

          // ── ③c ★★[T197] **창설 = 소속** — 픽스처 없이, 세운 그 순간 제 마을 사람이다 ──
          A.msgs.length = 0; snd(A, { type: 'onboarding_state' }); await sleep(600);
          const memLine = await memberLine(A);   // ★[T779] 소속은 `/소속` 으로 잰다(위 `memberLine`)
          step('③c ★창설 = 소속(픽스처 0 — 기여 12 를 지어내지 않는다)', isMember(memLine), memLine);
          if (KIN787) {
            //   ★[T787] 켬 — 세운 사람 = 촌장(마을 칸) · 소개는 촌장이 적는다(central 무접촉)
            A.notices.length = 0; chat(A, `/소개 ${INTRO}`); await sleep(1500);
            step('③d [켬] 촌장(세운 사람)이 소개를 적었다', A.notices.some((t) => /소개를 적었습니다/.test(t)), lastN(A, 1));
          }

          await fillGranary(A, HALL);
          let elig = null;
          for (let k = 0; k < 90; k++) {
            const d = await jget2(`http://localhost:${ZPORT}/welcomedbg`);
            const row = d && d.villages && d.villages.find((r) => (r.vid | 0) === (NEWVID | 0));
            if (row) { elig = row; if ((row.pop | 0) >= 1 && (row.foodDays || 0) >= 3) break; }
            await sleep(1500);
          }
          step('④ 인구(주민이 깃든다)', !!(elig && (elig.pop | 0) >= 1), elig ? `인구 ${elig.pop}` : '관측창 못 읽음');
          step('⑤ 곳간 3일치(자립일수 ≥ 3)', !!(elig && (elig.foodDays || 0) >= 3), elig ? `자립 ${elig.foodDays}일` : '관측창 못 읽음');
        }
      } catch (e) {
        step('③~⑤ (제 판)', false, e.message);
      }
    // ═══ ⑥~⑩ — ★[T192] 대리 초록을 걷어낸 자리 · ★[T197] ⑧ 과 잠금·무길드 두 팔 ═══
    if (A && NEWVID != null && HALL) {
      try {
        // ── ⑥ 쉼터 + `/이방인 받기` ─────────────────────────────────────────
        //   ⚠`listable` 은 받기만으로 안 열린다: **쉼터**(이방인이 잘 자리) 도 자격이다(T62 규약).
        const shDone = await buildShelterAndOpen(A, HALL);
        step('⑥a 공용 쉼터(이방인이 잘 자리 — 받기 자격의 첫 항)', shDone, shDone ? '섰다' : lastN(A, 2));
        let wd = await jget2(`http://localhost:${ZPORT}/welcomedbg`);
        let row = wd && (wd.villages || []).find((r) => (r.vid | 0) === (NEWVID | 0));
        step('⑥ /이방인 받기 — 스위치가 켜졌다', !!(row && row.on),
          row ? `on=${row.on} · 인구 ${row.pop} · 자립 ${row.foodDays}일 · 쉼터 ${row.shelter}` : lastN(A, 2));

        // ── ⑦ 시작 화면 줄 — `listable` 을 통과해 **로비 목록에 실린다** ─────
        const sline = await startLineOf(NEWVID, true);
        step('⑦ 시작 화면에 뜬다(`?start_vid=` 가 가리킬 줄이 섰다)', !!sline,
          sline ? `${sline.name} · player=${sline.player} · 도착 (${sline.arrive && Math.round(sline.arrive.x)},${sline.arrive && Math.round(sline.arrive.y)})` : '안 뜬다');
        //   ★★[T203] 그 줄에 **창설자 이름**이 있다. T199 §0-ⓐ #19 실측: 마을 이름은 "◯◯의 마을"인데
        //     `founderName` 칸은 영영 빈 문자열이었다(`zone.js:8554` 가 넘긴 값을 `villages.js` 가
        //     이름 짓는 데만 쓰고 `econ` 에 안 앉혔다 — T178 `r.species` 와 같은 모양).
        step('⑦b [T203] 시작 화면에 **창설자 이름**이 있다', !!(sline && String(sline.founderName || '').length > 0),
          sline ? `founderName = ${JSON.stringify(sline.founderName)} · 마을 이름 ${JSON.stringify(sline.name)}` : '줄이 없다');

        // ── ⑧ ★★[T197] 소개문이 시작 화면과 **인사**에 뜬다 ──────────────────
        //   T192 는 여기가 **구조적으로** 빈다는 것을 쟀다: `introOfVillage` → `vil.econ._tribeId` 인데
        //   `_tribeId` 는 ⓐ `vil` 에 살고(econ 이 아니다) ⓑ 2×2 전부 길드 사유지일 때만 섰다 —
        //   플레이어 길드 사유지는 한 칸·길드당 하나라 **만들 수 없는 조건**이었다.
        //   T197 이 둘 다 고쳤다: 마을은 **세운 사람의 길드** 것이고, 읽는 자리는 `vil._tribeId` 다.
        let greetSaw = null, introCol = null;
        if (sline) {
          introCol = String(sline.intro == null ? '' : sline.intro);
          const B = await wsConnect('arcguest', 'arcpw', NEWVID | 0);
          await sleep(1500);
          B.msgs.length = 0; snd(B, { type: 'onboarding_greet' }); await sleep(1200);
          const gm = B.msgs.slice().reverse().find((m) => m.type === 'onboarding_quest' || m.type === 'onboarding_greet');
          greetSaw = gm && Array.isArray(gm.lines) ? gm.lines : B.notices.slice(-3);
          shut(B);
        }
        step('⑧ 소개문이 시작 화면과 인사에 뜬다',
          !!(introCol === INTRO && Array.isArray(greetSaw) && greetSaw.some((l) => String(l).includes(INTRO))),
          `시작 화면 intro = ${JSON.stringify(introCol)} · 인사 ${JSON.stringify(greetSaw)}`);

        // ── ⑨ 꺼내기 — **픽스처 소속 없이**, 세운 사람(= 길드장 = 촌장)이 제 곳간을 연다 ─────────
        const w1 = await withdrawUntil(A, HALL, 'give');
        step('⑨ 꺼내기 — 세운 사람(길드장 = 촌장)이 제 곳간을 연다(픽스처 0)', w1.gave, `등짐 밥 ${w1.p0} → ${w1.p1} · ${w1.n}판 · ${w1.notes}`);

        // ── ⑨b ★[T779] 길드 곳간 잠금(T159)은 걷었다 — 촌장 혼자 꺼내니 정할 문이 없다 · 명령은 한 줄로 답한다 ──
        A.notices.length = 0; chat(A, '/곳간 잠금'); await sleep(1800);
        const lockLine = A.notices.slice(-2).join(' | ');
        step('⑨b ★[T779] `/곳간 잠금` 은 한 줄로 답한다(길드 곳간 잠금 걷음 — "곳간은 촌장만 꺼낸다")',
          /곳간은 촌장만 열 수 있습니다/.test(lockLine) && !/잠갔다/.test(lockLine), lockLine);
        const w3 = await withdrawUntil(A, HALL, 'give');
        step('⑨c 그 뒤에도 촌장은 **그대로 꺼낸다**(잠근 문이 없다)',
          w3.gave, `등짐 밥 ${w3.p0} → ${w3.p1} · ${w3.n}판 · ${w3.notes}`);

        // ── ⑩ ★대조 팔 — **무길드 창설자**: 소개문 없이, 촌장(창설자)이 제 곳간을 연다 ────────
        //   ⑧ 이 자명 통과가 아님을 지키는 줄이다. 무길드는 죄가 아니다(T19) —
        //   `_tribeId` 가 null 이면 소개문은 빈 칸이고 촌장은 **창설자**다(central 을 안 묻는다 · T769).
        const D = await wsConnect('arcsolo', 'arcpw', V.vid | 0);
        await sleep(1200);
        const centers2 = NPC.concat([{ cx: 0, cy: 0, vid: NEWVID | 0 }]);
        const si2 = await jget2(`http://localhost:${ZPORT}/startinfo`);
        const mine1 = si2 && si2.ok && (si2.villages || []).find((v) => (v.vid | 0) === (NEWVID | 0));
        if (mine1) { centers2[centers2.length - 1] = { cx: mine1.cx | 0, cy: mine1.cy | 0, vid: NEWVID | 0 }; }
        const f2 = await foundAt(D, (V.cx | 0), (V.cy | 0), centers2, '무길드팔');
        step('⑩a 무길드 창설자도 마을을 세운다(길드는 건립의 조건이 아니다)', !!f2.hall,
          f2.hall ? `회관 ${f2.hall.id} · vid ${f2.vid}` : f2.why);
        if (f2.hall) {
          await fillGranary(D, f2.hall);
          await buildShelterAndOpen(D, f2.hall);
          const sline2 = await startLineOf(f2.vid, false);
          //   ★대조가 참이려면 **표가 데워져 있어야** 한다 — 길드 마을 줄이 여전히 소개문을 갖는지 같이 본다.
          const slineA = await startLineOf(NEWVID, false);
          const w4 = await withdrawUntil(D, f2.hall, 'give');
          //   ★재는 것은 **창설자가 촌장이다**(길드 칸이 없다 — 촌장 거절이 안 난다)는 것이다.
          //     밥이 실제로 나오느냐는 **마을의 형편**(T159 기근 문)이 따로 정한다 — 갓 선 마을은
          //     굶는 날이 있고, 그건 이 대조가 재는 것이 아니다(실측: `마을이 굶고 있다` 로 빨개졌었다).
          step('⑩ 무길드 마을 — **소개문은 빈 칸 · 창설자가 촌장이다**(대조: ⑧ 이 자명 통과가 아니다)',
            !!(sline2 && String(sline2.intro || '') === '' && !w4.chiefNo && (w4.gave || w4.famine) && slineA && String(slineA.intro || '') === INTRO),
            sline2 ? `무길드 intro=${JSON.stringify(sline2.intro)} · 같은 표에서 길드 마을 intro=${JSON.stringify(slineA && slineA.intro)} · 촌장 거절=${w4.chiefNo} · ${w4.gave ? `등짐 밥 ${w4.p0} → ${w4.p1}` : (w4.famine ? '기근(촌장 문 아님)' : w4.notes)}` : '줄이 안 떴다');
          //   뒷정리 — 이 마을도 받기를 끈다
          await warp(D, Math.round(f2.hall.x) + 40, Math.round(f2.hall.y) + 40);
          chat(D, '/이방인 막기'); await sleep(900);
        } else {
          step('⑩ 무길드 마을 — 소개문 빈 칸 · 곳간 열림', false, '⑩a 미도달');
        }
        shut(D);

        // ── ⑪ ★★[T202] **길드원은 제 길드 마을 사람이다** — 도착만으로, 픽스처 0 ──────
        //   세 팔을 한 판에서 잰다: 길드원 · 비길드원(대조) · 이미 남의 마을 사람인 길드원.
        //   ⚠길드는 **접속 전에** 들어야 한다 — `player.tribeId` 는 계정 행에서 서고(`initTribeId`),
        //     그 값이 있어야 도착 훅이 볼 것이 생긴다. 그래서 한 번 붙어 신원을 만들고,
        //     central 로 길드에 든 뒤 **다시 붙는다**(사람이 겪는 순서 그대로 · 픽스처 0).
        const HX2 = Math.round(HALL.x), HY2 = Math.round(HALL.y);
        const joinAndReconnect = async (name, seatFirstVid) => {
          let C = await wsConnect(name, 'arcpw', NEWVID | 0); await sleep(1200);
          if (KIN787) {
            //   ★[T787] 켬 — 길드에 드는 길이 없다 · 마을 사람이 **부르면** 든다(`/초대` → `/수락` · 기여 문턱 없이 · K-1: 이미 소속이면 안 든다)
            if (seatFirstVid != null) {
              snd(C, { type: '__e2e_body', member: { zone: 'hanbando', vid: seatFirstVid | 0, name: 'NPC마을', since: 0, wdDay: -1, wdUsed: 0 }, quiet: true });
              await sleep(700);
            }
            A.notices.length = 0; chat(A, `/초대 ${name}`); await sleep(1300);
            C.notices.length = 0; chat(C, '/수락'); await sleep(1500);
            return { C, joined: C.notices.some((t) => /에 들었습니다/.test(t)), said: C.notices.slice(-1)[0] || A.notices.slice(-1)[0] || '' };
          }
          if (seatFirstVid != null) {
            //   ★선행 조건만 픽스처로 세운다(T11 `__e2e_body` — `test-handoff-body` 가 쓰는 그 문).
            //     재는 것은 **그 뒤에 도착 훅이 무엇을 하는가**다.
            snd(C, { type: '__e2e_body', member: { zone: 'hanbando', vid: seatFirstVid | 0, name: 'NPC마을', since: 0 }, quiet: true });   // ★[T779] 하루 몫 칸 0
            await sleep(700);
          }
          const pid2 = C.playerId;
          const jr = await jpost2(`http://localhost:${CPORT}/tribe/join`, { player_id: pid2, tribe_id: TID });
          shut(C); await sleep(900);
          C = await wsConnect(name, 'arcpw', NEWVID | 0); await sleep(1600);
          return { C, joined: !!(jr && jr.ok) };
        };
        //   ⑪a 길드원 — 도착만으로 제 길드 마을 사람이다 · ★[T779] 곳간은 촌장(길드장)만 꺼낸다
        const E = await joinAndReconnect('arcmate', null);
        step(KIN787 ? '⑪a [켬] 마을 사람이 불러서 들었다(`/초대` → `/수락`)' : '⑪a 길드원이 길드에 들었다(종전 경로 · central `/tribe/join`)', E.joined, KIN787 ? E.said : `tribe ${TID}`);
        await warp(E.C, HX2 + 40, HY2 + 40);
        const mateLine = await memberLine(E.C);
        //   ★★[T235] **기근은 촌장 거절이 아니다** — 거절 까닭을 갈라 잰다(⑩ 이 배운 그 한 줄).
        const w5 = await withdrawUntil(E.C, HALL, 'refuse');
        step(KIN787 ? '⑪ ★[켬] 부름으로 든 사람은 그 마을 사람이다(픽스처 0) · 그래도 꺼내기는 촌장만 — 등짐 그대로' : '⑪ ★길드원은 **도착만으로** 제 길드 마을 사람이다(픽스처 0) · 그래도 꺼내기는 촌장(길드장)만 — 등짐 그대로',
          isMember(mateLine) && /곳간은 촌장만 열 수 있습니다/.test(w5.notes || '') && !w5.gave,
          `/소속 → ${mateLine} · 꺼내기 → ${w5.notes} · 등짐 밥 ${w5.p0} → ${w5.p1}`);
        //   ⑪b 대조 — 비길드원은 **기여 문** 그대로다(자명 통과 금지 — 권함이 없다)
        const F = await wsConnect('arcstranger', 'arcpw', NEWVID | 0); await sleep(1500);
        await warp(F, HX2 + 40, HY2 + 40);
        const strLine = await memberLine(F);
        step(KIN787 ? '⑪b 대조 — 안 불린 사람에겐 **기여 문**이 그대로 있다(촌장이 아직 권하지 않았다)' : '⑪b 대조 — 비길드원에겐 **기여 문**이 그대로 있다(촌장이 아직 권하지 않았다)',
          !isMember(strLine) && /촌장이 아직 마을 사람이 되라고 권하지 않았습니다/.test(strLine), strLine);
        shut(F);
        //   ⑪c ★이미 남의 마을 사람이던 길드원은 **안 끌려온다**(카드의 "옮긴다"를 안 했다 — 회부 1)
        //   ⚠재는 자리를 **NPC 마을 줄**로 잡는다: 유저 마을 줄은 `listable`(받기·쉼터·인구·곳간·활동)을
        //     통과해야 실리고 그 판정은 판이 늙으며 흔들린다 — 1차 판이 그래서 `undefined` 를 봤다(실측).
        //     NPC 마을 줄은 늘 실린다. **옮겨졌다면 거기가 0 이 된다** — 그 한 칸이면 판정에 충분하다.
        const G = await joinAndReconnect('arcbound', (V.vid | 0));
        const si3 = await jget2(`http://localhost:${ZPORT}/startinfo?as=${encodeURIComponent('arcbound')}`);
        const rowNpc = si3 && si3.ok && (si3.villages || []).find((v) => (v.vid | 0) === (V.vid | 0));
        step(KIN787 ? '⑪c ★[켬] 이미 소속이 있던 사람은 불러도 **그대로다**(K-1 · 한 사람 한 마을)' : '⑪c ★이미 소속이 있던 길드원은 **그대로다**(배경 규칙이 사람의 선택을 안 되돌린다 · 회부 1)',
          !!(rowNpc && rowNpc.member === 1) && (!KIN787 || !G.joined),
          `${V.name} 소속 칸 = ${rowNpc && rowNpc.member} (옮겨졌다면 0 이 된다)`);

        // ── ⑫ ★[T202 §0-ⓑ] **탈퇴·이적·해체 때 마을 소속은?** — 표를 만들 뿐, 아무것도 안 바꾼다 ──
        //   카드 §1: "탈퇴·이적·해체는 **표만**". 여기서는 **지금 코드가 하는 일을 잰다**.
        //   ★재는 자리는 `/소속` **문장**이다(★[T779] 옛 자리 `/곳간` 은 누구에게나 형편을 말한다 — 위 `memberLine`) — 사람이 실제로 보는 것이고,
        //     시작 화면 줄과 달리 `listable` 에 안 매인다(위 ⑪c 의 그 이유).
        const granaryLine = async (C) => { await warp(C, HX2 + 40, HY2 + 40); return memberLine(C); };
        //   ⑫a 마을 탈퇴(`/탈퇴`) — 소속은 사라지고 **기여는 남는다**
        E.C.notices.length = 0; chat(E.C, '/탈퇴'); await sleep(1300);
        const l1 = await granaryLine(E.C);
        step('⑫a 마을 `/탈퇴` → 소속은 사라진다(기여 문이 도로 선다)', !isMember(l1) && /촌장이 아직 마을 사람이 되라고 권하지 않았습니다/.test(l1), l1);
        //   ⑫b 재접속 — 도착 훅이 **빈자리**를 다시 앉힌다. 그게 이 규약의 얼굴이다:
        //     `/탈퇴` 는 "지금 이 판에서 빠진다"이고, 다음 접속에 제 길드 마을로 돌아온다.
        shut(E.C); await sleep(900);
        const E2 = await wsConnect('arcmate', 'arcpw', NEWVID | 0); await sleep(1600);
        const l2 = await granaryLine(E2);
        if (KIN787) {
          //   ★[T787] 켬 — 길드 → 마을 다리 0: 나간 사람은 다시 붙어도 **안 앉는다**(소속을 바꾸는 문은 마을 문뿐)
          step('⑫b [켬] 재접속해도 **다시 안 앉는다**(길드원 앉히기 다리 0)', !isMember(l2) && /촌장이 아직 마을 사람이 되라고 권하지 않았/.test(l2), l2);   // ★[T809] 말은 T779 의 `/소속` 문장
          //   ⑫c · ⑫d — 옛 길드 문(탈퇴 · 해체)은 존이 안 연다(닫힌 답 하나) · 마을 소속은 그 문과 무관하다
          const cr = await new Promise((res) => { const h = (raw) => { let m = null; try { m = JSON.parse(String(raw)); } catch (e) { return; } if (m && m.type === 'central_result' && m.door === 'tribe/leave') { E2.ws.off('message', h); res(m); } }; E2.ws.on('message', h); snd(E2, { type: 'central_call', door: 'tribe/leave' }); setTimeout(() => { E2.ws.off('message', h); res(null); }, 5000); });
          step('⑫c [켬] 옛 길드 탈퇴 문은 닫혔다(존이 central 을 안 부른다 · 한 줄 안내)', !!(cr && cr.ok === false && /마을/.test(String(cr.data && cr.data.error || ''))), JSON.stringify(cr && cr.data));
          shut(E2); shut(G.C); await sleep(600);
          const l4k = await granaryLine(A);
          step('⑫d [켬] 촌장(세운 사람)의 소속은 그대로다', isMember(l4k), l4k);
        } else {
        step('⑫b 재접속하면 **제 길드 마을로 돌아온다**(도착 훅이 빈자리를 앉힌다)', isMember(l2), l2);
        //   ⑫c **길드 탈퇴** — central 이 `players.tribe_id` 를 지운다. 마을 소속은 **안 건드린다**(코드 무접촉).
        await jpost2(`http://localhost:${CPORT}/tribe/leave`, { player_id: E2.playerId });
        snd(E2, { type: 'tribe_set', tribeId: null, tribeName: null }); await sleep(1200);
        const l3 = await granaryLine(E2);
        step('⑫c ★**길드를 나가도 마을 소속은 그대로다**(지금 코드 — 안 바꿨다 · 재민 판정 자리)', isMember(l3), l3);
        shut(E2);
        //   ⑫d **길드 해체** — 마지막 사람까지 나가면 central 이 길드 행을 지운다(`/tribe/leave` 안의 그 줄).
        //     마을의 `_tribeId` 는 **없는 길드**를 가리키게 된다 ⇒ 소개문은 `introOfTribe` 가 빈 줄을 주고
        //     곳간문은 "못 물어봤다 ⇒ 열림"(규약 ②)이 된다. **마을 소속은 안 건드린다** — 그걸 잰다.
        await jpost2(`http://localhost:${CPORT}/tribe/leave`, { player_id: G.C.playerId });
        snd(G.C, { type: 'tribe_set', tribeId: null, tribeName: null }); await sleep(600);
        shut(G.C); await sleep(600);
        await jpost2(`http://localhost:${CPORT}/tribe/leave`, { player_id: A.playerId });
        snd(A, { type: 'tribe_set', tribeId: null, tribeName: null }); await sleep(1400);
        const gone = await jget2(`http://localhost:${CPORT}/tribe_intros`);
        const stillThere = !!(gone && Array.isArray(gone.intros) && gone.intros.some((r) => r.id === TID));
        const l4 = await granaryLine(A);
        step('⑫d ★**길드가 해체돼도 마을 소속은 그대로다**(지금 코드 — 재민 판정 자리)',
          !stillThere && isMember(l4), `길드 행 남음=${stillThere} · ${l4}`);
        }
        //   ★★호가 끝나면 **세계를 원래대로 돌려 놓는다** — 받기를 다시 끈다.
        //     안 그러면 뒤따르는 실클라 대본의 로비에 마을이 더 뜨고(`시작 화면이 마을 목록을 받았다`),
        //     그건 대본이 깨진 게 아니라 **이 절이 남긴 자국**이다(T192 실측 · 5곳/4곳).
        await warp(A, Math.round(HALL.x) + 40, Math.round(HALL.y) + 40);
        chat(A, '/이방인 막기'); await sleep(1000);
        const wd2 = await jget2(`http://localhost:${ZPORT}/welcomedbg`);
        console.log(`    · 호 뒷정리 — 받기 ${JSON.stringify((wd2 && wd2.villages || []).map((r) => [r.vid, r.on]))}  [${mem()}]`);
      } catch (e) {
        step('⑥~⑩ (제 판)', false, e.message);
      }
    } else {
      step('⑥a 공용 쉼터(이방인이 잘 자리 — 받기 자격의 첫 항)', false, '③ 미도달 — 미측정');
      step('⑥ /이방인 받기 — 스위치가 켜졌다', false, '③ 미도달 — 미측정');
      step('⑦ 시작 화면에 뜬다(`?start_vid=` 가 가리킬 줄이 섰다)', false, '③ 미도달 — 미측정');
      step('⑧ 소개문이 시작 화면과 인사에 뜬다', false, '③ 미도달 — 미측정');
      step('⑨ 꺼내기 — 세운 사람(길드장 = 촌장)이 제 곳간을 연다(픽스처 0)', false, '③ 미도달 — 미측정');
      step('⑨b `/곳간 잠금` 은 한 줄로 답한다(길드 곳간 잠금 걷음)', false, '③ 미도달 — 미측정');
      step('⑨c 그 뒤에도 촌장은 그대로 꺼낸다', false, '③ 미도달 — 미측정');
      step('⑩ 무길드 마을 — 소개문 빈 칸 · 창설자가 촌장', false, '③ 미도달 — 미측정');
      step('⑪ 길드원은 도착만으로 제 길드 마을 사람이다 · 꺼내기는 촌장만', false, '③ 미도달 — 미측정');
    }
    }
    if (A) shut(A);
    A = null;
    //   ★자리를 비운다 — 뒤에 실클라 대본이 돈다(2코어 상자에서 이 한 줄이 브라우저를 살린다)
    await sleep(3000);
    if (global.gc) { try { global.gc(); } catch (e) {} }
    // ── 걸음 표 — 이 절의 산출물이다(카드 §2 ③: 깨진 자리는 고치지 말고 표)
    console.log('\n  ── [T174/T181] 호 걸음 표(위 줄들의 요약) ──');
    for (const r of ARC) console.log(`    ${r.ok ? '○' : '●'} ${r.n}`);
    const green = ARC.filter((r) => r.ok).length;
    console.log(`  ⇒ 호 ${ARC.length}걸음 중 ${green} 초록`);
    console.log('    ※ [T192] ○ = **이 판이 직접 쟀다** · ● = 이 판에서 못 걸었다(회부) — 대리(딴 하네스 가리키기)는 0 이다');
    ok(ARC.length >= 8, `★[T174] 호 ${ARC.length}걸음을 **표로 세웠다** — ${green} 초록 · ${ARC.length - green} 미검증(회부)`,
       `${green}/${ARC.length}`);
    //   ★★[T192 2026-09-12] **T174 의 "전부 초록이면 빨강" 을 뒤집는다**(카드 §2 ③).
    //     그 줄이 막으려던 것은 *"다 초록"* 자체가 아니라 **대리 초록** —
    //     "이건 다른 하네스가 잽니다" 하고 true 를 찍던 네 줄이었다(⑥⑦⑧⑨). 호의 뜻은
    //     *"한 판에서 이어지는가"* 인데, 다른 판의 초록을 빌려 오면 그 물음에 답한 적이 없다.
    //     T192 가 그 넷을 이 판에서 직접 걷게 만들었으므로, 이제 지킬 것은
    //     **"초록이 전부 이 판의 실측인가"** 다. 그래서 빨강의 수가 아니라 **대리의 수**를 센다.
    const deleg = ARC.filter((r) => r.deleg);
    ok(deleg.length === 0, '★[T192] 대리 초록 0 — 표의 모든 걸음을 **이 판이 직접 쟀다**(빌려 온 초록 금지)',
       deleg.length ? JSON.stringify(deleg.map((r) => r.n)) : `${ARC.length}걸음 전수 실측`);
  }


  // ── 첫 사람: 추천 원클릭(마을은 서버가 고른다) ────────────────────────────
  const t0 = Date.now();
  const r1 = await runScript('첫 사람 · 추천 원클릭', null, true);
  const t1 = Date.now();

  // ── 두 번째 사람: **다른 유형** 마을에서 같은 대본 ────────────────────────
  const recV = info.villages.find((v) => v.vid === info.recommend);
  const other = info.villages.find((v) => v.ch !== (recV && recV.ch)) || info.villages.find((v) => v.vid !== info.recommend);
  ok(!!other, '유형이 다른 마을이 세계에 있다', other ? `${other.chKo} ${other.name} (추천은 ${recV && recV.chKo})` : 'X');
  if (other) await runScript(`두 번째 사람 · ${other.chKo} ${other.name}`, other.vid, false);
  const t2 = Date.now();

  console.log(`\n── 풀런 시간 ──`);
  console.log(`  첫 사람(전 구간)  ${((t1 - t0) / 1000).toFixed(0)}초`);
  console.log(`  두 번째(도착~첫 의뢰) ${((t2 - t1) / 1000).toFixed(0)}초`);
  console.log(`  ★사람 기준 환산: 이 대본은 걷기·낚기·기다림이 실시간이라 30분 예산 안이다 —`);
  console.log(`    하네스는 워프·지급으로 그 시간을 건너뛴다(그래서 이 수는 예산이 아니라 **경로 길이**다).`);
  console.log(`  스크린샷: ${shots.join(' ')}`);

  await browser.close();
  shutdown();
  // ★★[T346 2026-09-22] **판정 수는 게이트가 아니다.** 이 대본의 판정 개수는 세계에 따라 사람마다 ±1 흔들린다:
  //     갈래 ⓐ 촌장에게 걸린 첫 의뢰가 있나 — 있으면 판정 둘(제안 + 방향), 없으면 하나(쉼터 권유)  ← 위 §④ 갈래
  //     갈래 ⓑ 첫 납품이 성립했나 — 성립하면 판정 둘(납품 알림 + 곳간 이펙트)이 **더** 붙는다      ← 위 §⑤ round 0
  //   둘 다 **게시판이 실제로 낸 의뢰**의 함수다(대본이 지어내지 않는다 — §④ 머리 주석).
  //   ⇒ 불변량은 **FAIL 0** 하나다. 절대 수("75/0")로 회귀를 판정하면 이 갈래를 결함으로 읽는다
  //     (T346 실측: 같은 대본이 66/5 · 74/0 · 75/0 을 다 냈다 — 앞의 하나만 진짜 빨강이었다).
  console.log(`\n── 판정 ${pass + fail}개(갈래 ⓐ 의뢰 유무 · ⓑ 첫 납품 성립에 따라 사람마다 ±1) — 게이트는 FAIL 0 하나다 ──`);
  console.log(`\n=== PASS ${pass} / FAIL ${fail} ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('하네스 예외:', e); shutdown(); process.exit(1); });
