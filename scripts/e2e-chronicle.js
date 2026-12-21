#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly C   ← 야간 **세 밤** 분할(T238 · 소요로 균등) · `run-regress.sh --list "nightly C"`
// === scripts/e2e-chronicle.js — 연대기(마을 연표) **실클라** E2E ================
//
// ★왜 [T18 2026-09-01]
//   `test-events` ㉖~㉛ 은 **장부 층**에서 연표 계약을 잰다(잘림·결정론·캐시·상한).
//   그런데 이 배치가 플레이어에게 약속하는 것은 그게 아니다:
//     *"마을에서 📜 를 열면 우리 마을이 겪은 일이 연·계절로 적혀 있고,
//       이웃 마을 일은 **며칠 뒤에** 거기 나타난다."*
//   그 문장은 **패널 등록(§8.2) + 서버 게이트 + 도달표 + 달력 정본**이 전부 맞물려야 참이 된다.
//   장부가 아무리 맞아도 탭이 안 열리면 플레이어에게는 없는 기능이다(배치 5 의 교훈).
//
// ★★문턱을 낮춰 돌린다 — 그리고 그 사실을 여기 적는다.
//   `EV_CHRON_SEV` 기본값 2.2 는 **밀도**의 문제이고 그건 `scripts/ev-density.js ⓔ` 가 재는 것이다.
//   이 검사가 재는 것은 **배선**이라, 픽스처가 만든 사건이 실제로 연표 코드를 밟아야 한다
//   (족보 (76) — 검사 품목이 그 코드를 밟는지 먼저 확인해라). 그래서 문턱을 내려 켠다.
//
// 실행: node scripts/e2e-chronicle.js [--headed]
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
const path = require('path');
const NM = require('./lib-notice-mark');   // [T1367] 표지 뒤 알림 · 조건 기다림("마지막 알림 N줄" 대신)
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)
const WD = require('./lib-wait-day');   // ★[T1339] 게임일 기다림 문(벽시계 폴링 수 대신 게임일 · 느린 판 = 유보 · 멈춘 시계 = 빨강)

const ROOT = path.join(__dirname, '..');
const SHOTS = '/tmp/e2e-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const HEADED = process.argv.includes('--headed');
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-ch-central-${process.pid}.db`, ZDB = `/tmp/e2e-ch-zone-${process.pid}.db`;
for (const f of [CDB, ZDB, CDB + '-wal', ZDB + '-wal', CDB + '-shm', ZDB + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }

let pass = 0, fail = 0;
const shots = [];
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'],
  });
  // ★[T84] 서버 콘솔 줄은 **말**로 거른다(로그의 이모지가 빠지면 필터가 조용히 죽는다).
  p.stdout.on('data', (b) => { const s = String(b); if (/up on|시딩|마을 시뮬 준비|사건 장부|연대기/.test(s)) process.stdout.write(`  [${name}] ${s.trim().slice(0, 130)}\n`); });
  p.stderr.on('data', () => {});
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
  console.log('\n=== 연대기(마을 연표) 실클라 E2E (Chromium) ===');
  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', {
    PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB,
    CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '3', VILLAGE_DAY_MS: '500',
    ENABLE_BANDITS: '0', ENABLE_ROADS: '0',
    E2E_GIVE: '1',
    // ★배선 검사용 문턱·상한(위 머리 주석). **밀도와 편집 방침은 여기서 재지 않는다** —
    //   문턱은 `ev-density ⓔ` 가, 계절 상한은 `test-events ㉚` 이 잰다.
    //   ⚠상한을 기본값(5/2)으로 두면 "그 사건이 도달했는가"가 **상한에 가려** 안 보인다 —
    //     1차 판이 정확히 그래서 ⑥이 150회 폴링 끝에 실패했고, ⑤는 같은 이유로 **자명 통과**였다.
    EV_CHRON_SEV: '0.05', EV_CHRON_FOREIGN_SEV: '0.05',
    EV_CHRON_PER_SEASON: '400', EV_CHRON_FOREIGN: '400',
    // ★★[T496 2026-09-28] 소문 시계도 **종전 거울(500)** 에 박는다 — 소문 분리가 기본 켬이 되자(T489 · 소문 = 몸 7,200 econ/일)
    //   마을 사이 소문이 전부 하루라 ⑤("얼린 순간 B 연표엔 아직 없다" · 얼리기까지 ≤3일)의 창이 닫힌다.
    //   이 검사가 재는 것은 배선이지 시계가 아니다 — 시계는 `test-events ⑲`(소문 = 몸)가 잰다.
    T489_RUMOR_SPLIT: '0',
  });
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
  // ★[T338 2026-09-20] 예산형(90×1000ms = 90초). 조건으로 돌지만 **상한에 걸려도 말이 없었다** —
  //   그러면 그 다음 절이 이유 없이 빨개진다. 상한은 표에만 두고, 걸리면 **이름을 붙여** 적는다.
  {
    const POP_CAP = 90000, tP = Date.now(); let popOk = false;
    while (Date.now() - tP < POP_CAP) {
      const zmap = await (await fetch(`http://localhost:${CPORT}/zones`)).json();
      const z = zmap.zones && zmap.zones.hanbando;
      if (z && z.population != null && z.cap) { popOk = true; break; }
      await sleep(1000);
    }
    console.log(`  [상황] 존 인구/정원 보고까지 ${Date.now() - tP}ms`
      + (popOk ? '' : ` — ★${(POP_CAP / 1000) | 0}초 상한까지 안 왔다(아래가 조용히 빨개지지 않게 이름을 붙인다)`)
      + ' (상한은 표에만 · 판정 아님)');
  }

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: !HEADED, executablePath: require('playwright').chromium.executablePath() });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  let page = await ctx.newPage();
  const errs = [];
  const wire = (pg) => {
    pg.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
  };
  wire(page);
  const snap = async (n) => { const f = path.join(SHOTS, n + '.png'); await page.screenshot({ path: f }); shots.push(f); return f; };

  async function enter() {
    await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
    await sleep(2500);
    // ★[T84] 로비 버튼은 글자가 아니라 **id**(`#enter`) 로 집는다 — 라벨이 바뀌어도 안 죽는다.
    const btn = await page.$('#enter');
    if (btn) await btn.click();
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
    // ★★[T50 2026-09-02 수리] 좌표를 받았다고 **마을을 아는 것은 아니다.**
    //   `warpTo` 는 `__evDbg`(근접 틱이 세운다)를 보는데, 그건 청크·마을 데이터가 앉은 뒤에 생긴다.
    //   단독 실행에선 2초면 앉지만 **러너 아래(앞 하네스 뒤 · 부하)에선 모자랐다** —
    //   ① 워프가 30초를 다 쓰고 실패했고, 그 뒤 ③ 넷이 줄줄이 빨개졌다(제품은 옳고 하네스가 성급했다).
    //   ⇒ 고정 sleep 대신 **근접 틱이 실제로 돌기 시작할 때까지 기다린다**(e2e-chronicle ⑦d 와 같은 교훈).
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!window.__evDbg)); i++) await sleep(500);
    await sleep(1500);
  }
  await enter();
  ok(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs())), '존 입장 — 내 좌표 수신');

  const { DatabaseSync } = require('node:sqlite');
  const zdb = new DatabaseSync(ZDB);
  const rows = zdb.prepare('SELECT id, name, cx, cy FROM villages WHERE zone = ?').all('hanbando');
  ok(rows.length >= 2, `마을이 2곳 이상 시딩됐다 (${rows.length}곳)`, rows.map((r) => r.name).join(' '));
  if (rows.length < 2) { console.log('\n마을 부족 — 중단'); await browser.close(); shutdown(); process.exit(1); }
  let A = rows[0], B = rows[1], bestD = Infinity;
  for (let i = 0; i < rows.length; i++) for (let j = i + 1; j < rows.length; j++) {
    const d = Math.hypot((rows[i].cx - rows[j].cx) * 32, (rows[i].cy - rows[j].cy) * 32);
    if (d < bestD) { bestD = d; A = rows[i]; B = rows[j]; }
  }
  console.log(`    A=${A.name} B=${B.name}`);

  const px = (v) => [v.cx * 32 + 16, v.cy * 32 + 16];
  async function warpTo(v, tries) {
    const [x, y] = px(v);
    for (let i = 0; i < (tries || 25); i++) {
      await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
      await sleep(1000);
      const d = await page.evaluate(() => window.__evDbg || null);
      const near = await page.evaluate(() => window.__evNearVid);
      if (d && d.seen > 0 && d.minD <= d.gate && near === v.id) return true;
    }
    return false;
  }
  const gameDay = async () => {
    for (let i = 0; i < 30; i++) { const d = await page.evaluate(() => window.__evGameDay | 0); if (d > 0) return d; await sleep(400); }
    return 0;
  };
  //   ★[T1339] 얼린 뒤 날이 가라앉기를 기다린다(`WD.settleDay` — e2e-rumor ④a 와 같은 자리 · 얼림 전에 연 마감이 하루를 더 낼 수 있다)
  const freeze = async (on) => { await page.evaluate((o) => window.__sendPrimary({ type: '__e2e_day_freeze', on: o }), on); await sleep(700);
    if (on) await WD.settleDay(() => page.evaluate(() => window.__evGameDay | 0), 1500, 15000); };
  // 사이드바 아이콘을 **실제로 눌러서** 연다 — 메시지만 보내면 §8.2 등록 3단계를 안 재게 된다.
  const openChron = async () => {
    // ★[T2321] 아이콘은 여닫기(toggleSide)다 — 이미 열린 연대기를 또 누르면 **닫힌다**. 종전엔 닫힌 판이 화면 밖에 낡은 본문을
    //   남겨 둬 "열었다"로 읽혔지만, T2312(land1175)부터 닫힌 판은 비운다 → 둘째 열기가 빈 본문("")으로 빨강(⑥d ⑥e ⑪f).
    //   ⇒ 열려 있으면 먼저 닫고 다시 연다 — 읽는 것은 늘 **새로 연** 판이다(단언 뜻 무변).
    if (await page.evaluate(() => document.querySelector('.sb-icon[data-side="chronicle"]').classList.contains('active'))) {
      await page.click('.sb-icon[data-side="chronicle"]');
      await sleep(200);
    }
    await page.evaluate(() => { window.__evLastChronicle = null; });   // ★위 주석 — 낡은 응답을 읽지 않는다
    await page.click('.sb-icon[data-side="chronicle"]');
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!window.__evLastChronicle)); i++) await sleep(250);
    await sleep(300);
    return await page.evaluate(() => ({
      title: (document.getElementById('spTitle') || {}).textContent || '',
      open: !!(document.getElementById('sidePanel') || {}).classList?.contains('open'),
      body: (document.getElementById('spBody') || {}).textContent || '',
      data: window.__evLastChronicle || null,
    }));
  };
  // ★★**응답을 기다린다 — 고정 sleep 으로 읽지 않는다.**
  //   `__evLastChronicle` 은 "마지막으로 받은 것"이라, 600ms 안에 답이 안 오면 **직전 응답을 읽는다.**
  //   그러면 "지난 해 목록"을 낡은 값으로 들고 "다음 해엔 비었나"를 물어 **없는 결함**을 보고한다
  //   (이 하네스가 두 번 그렇게 빨개졌다 — 부하가 아니라 하네스가 기다리지 않은 것이다).
  //   ⇒ 보내기 전에 칸을 비우고, 새 응답이 올 때까지 폴링한다.
  const askChron = async (vid, year) => {
    await page.evaluate(() => { window.__evLastChronicle = null; });
    await page.evaluate(([v, y]) => window.__sendPrimary({ type: 'village_chronicle', vid: v, year: y }), [vid, year == null ? null : year]);
    for (let i = 0; i < 30; i++) {
      await sleep(250);
      const c = await page.evaluate(() => window.__evLastChronicle || null);
      if (c) return c;
    }
    return null;
  };

  ok(await warpTo(A, 30), `① A(${A.name}) 마을 중심 도착`);

  // ── ② 탭이 실제로 열린다 — §8.2 등록 3단계(아이콘·제목표·renderSide)가 다 됐는가
  const p1 = await openChron();
  ok(p1.open, '② 사이드바 📜 를 누르면 패널이 열린다(아이콘 등록 ①)');
  ok(/연대기/.test(p1.title), '②b 제목이 한글이다 — 표에 없으면 영문 키가 뜬다(제목표 등록 ②)', JSON.stringify(p1.title));
  ok(!/^chronicle$/.test(p1.title.trim()), '②c (자명 통과 방지) 제목이 영문 키 그대로가 아니다');
  ok(p1.body.length > 0 && !/undefined/.test(p1.body), '②d 본문이 실제로 그려졌다(renderSide 분기 ③)', JSON.stringify(p1.body.slice(0, 60)));
  await snap('ch-01-panel');

  // ── ③ 서버가 연·계절을 만들어 보낸다(클라가 달력을 다시 짜지 않는다)
  const c1 = p1.data;
  ok(!!(c1 && c1.ok && c1.cal), '③ 응답에 달력 정본이 실려 온다(연·계절·일)',
    c1 && c1.cal ? `${c1.cal.year}년 ${c1.cal.seasonKo} ${c1.cal.dayOfSeason}일` : 'X');
  ok(!!(c1 && Array.isArray(c1.seasons) && c1.seasons.length), '③b 계절 칸이 서버에서 온다', c1 ? `${(c1.seasons || []).length}칸` : 'X');
  ok(!!(c1 && c1.seasons.every((b) => b.seasonKo && b.seasonKo !== b.season)), '③c 계절 이름이 한글이다(표기도 서버 정본)',
    c1 ? c1.seasons.map((b) => b.seasonKo).join(' ') : '');
  ok(!!(c1 && c1.vid === A.id && c1.name === A.name), '③d 연표는 **그 마을 것**이다', c1 ? `${c1.name}(${c1.vid})` : 'X');

  // ── ④ A 에서 큰 사건을 만든다 → A 연표에 **그날 바로** 적힌다
  const before = (c) => (c ? c.seasons.reduce((a, b) => a + b.items.length, 0) : 0);
  const n0 = before(c1);
  // ★★[T133 2026-09-06] **"줄이 늘었다"로 멈추면 안 된다 — `evA` 가 방금 난 줄이라는 보장이 없다.**
  //   연표는 계절당 상한이 있어 "가장 최신 값 유형 줄"이 **몇십 일 전 것**일 수 있다. 그걸 골라 놓고
  //   ⑤("아직 B 엔 없다")를 재면, 그 사건은 이미 B 에 도달해 있어서 **제품이 옳은데 하네스가 빨개진다.**
  //   실제로 그렇게 났다: T133 이 가짜 급등 20% 를 걷어내자 연표 구성이 바뀌면서 최신 값 줄이
  //   day51(얼린 날 67)로 밀렸다 — 베이스에선 day43(얼린 날 44)이라 우연히 통과하던 자리였다.
  //   ⇒ **이 픽스처가 만든 줄**(오늘 이후에 난 값 유형)이 나올 때까지 돈다. 조건을 assert 로 건다.
  const dayStart = await gameDay();
  const crossOf = (c) => [].concat(...((c && c.seasons) || []).map((b) => b.items))
    .filter((x) => x.from == null && !x.deed);
  let cA = null, addedA = 0, freshCross = [];
  //   ★[T1339] 연표를 **얼린 채** 읽는다 — 부하 10판 중 2판이 ⑤b2(얼린 날 − 사건일 ≤ 3)에서 4일로 빨갰다: 붐비면 연표 한 번 묻는 데 몇 초가 걸려
  //     줄을 찾은 뒤 아래 얼림까지 날이 더 갔다. ⇒ 하루 경계를 흘린 뒤 얼리고 묻는다 · 찾으면 언 채로 ⑤ 로(얼린 날 = 찾은 날) · 못 찾으면 녹여 다시.
  //     ⚠"하루 경계를 흘린다"는 벽시계(종전 1.2초 ≈ 0.5초/일 두 날)가 아니라 **게임일 둘**로(`WD.waitDay` — 붐빈 판에선 1.2초에 하루도 안 가
  //       새 줄 없이 그날 이미 있던 줄만 보고 멈췄다 · 부하 판 ④ `7 → 7줄`). 멈춤 조건도 "이 판이 더한 줄이 있다"(④ 의 판정 그대로)를 같이 본다.
  for (let i = 0; i < 30 && !(freshCross.length && addedA > 0); i++) {
    await page.evaluate((vid) => window.__sendPrimary({ type: '__e2e_village_short', vid }), A.id);
    { const dNow = await gameDay(); await WD.waitDay(() => gameDay(), dNow + 2, { capMs: 30000, pollMs: 100, stallMs: 20000 }); }
    await freeze(true);
    cA = await askChron(A.id, null);
    addedA = before(cA) - n0;
    freshCross = crossOf(cA).filter((x) => x.day >= dayStart);
    if (!(freshCross.length && addedA > 0)) await freeze(false);
  }
  ok(addedA > 0, '④ 사건이 나면 **그 마을 연표에 바로** 적힌다', `${n0} → ${before(cA)}줄`);
  const mineItems = [].concat(...((cA && cA.seasons) || []).map((b) => b.items)).filter((x) => x.from == null);
  ok(mineItems.length > 0, '④b 전제: 우리 마을 항목이 실제로 있다(자명 통과 방지)', `${mineItems.length}줄`);
  ok(mineItems.every((x) => x.heard === x.day), '④c 우리 마을 일은 도달 지연이 0이다(직접 목격)');
  // ★★[T50 2026-09-02] **넘어올 수 있는 줄을 고른다.**
  //   T50 부터 이웃 연표에는 아무거나 실리지 않는다 — 날씨·완공·첫 물건은 `EV_DEED_FOREIGN` 밖이라
  //   **설계상 절대 안 온다**(국지적이고 짧은 일은 남의 마을 연표에 적을 것이 못 된다).
  //   그걸 골라 놓고 "며칠 뒤 나타난다"를 기다리면 **제품이 옳은데 하네스가 150회 폴링 끝에 빨개진다**
  //   (실제로 그렇게 났다). ⇒ 여기서는 **값 유형**(넘어오는 줄)을 고른다.
  //   일 유형이 이웃 연표에서 걸러진다는 사실 자체는 `test-events ㉞e` 가 따로 검사한다.
  const crossable = mineItems.filter((x) => !x.deed);
  ok(crossable.length > 0, '④d 전제: 이웃까지 넘어갈 수 있는 줄(값 유형)이 있다', `${crossable.length}/${mineItems.length}줄`);
  // ★[T133] **이 판에서 난 줄**을 고른다(위 주석) — 없으면 아래 ⑤ 는 잴 수가 없다.
  ok(freshCross.length > 0,
    '④e 전제: 고른 줄이 **이 픽스처가 만든 줄**이다(연표 상한에 밀린 옛 줄이 아니다)',
    `기준일 ${dayStart} 이후 ${freshCross.length}줄 / 값 유형 전체 ${crossable.length}줄`);
  const evA = (freshCross.length ? freshCross : crossable).slice().sort((a, b) => b.day - a.day)[0];
  console.log(`    A 최신 항목: day${evA.day} · ${evA.line}`);

  // ── ⑤ 날을 얼리고 B 로 — **아직 B 연표엔 없다**
  await freeze(true);
  const frozenDay = await gameDay();
  ok(await warpTo(B, 30), `⑤a B(${B.name}) 마을 중심 도착`);
  const cB0 = await askChron(B.id, null);
  const keyOf = (x, viewer) => `${x.line}|${x.day}|${x.from || viewer}`;
  const allB0 = [].concat(...((cB0 && cB0.seasons) || []).map((b) => b.items));
  ok(!!(cB0 && cB0.ok), '⑤b B 연표를 받았다', cB0 ? `${allB0.length}줄` : 'X');
  const yearAtFreeze = cB0 ? (cB0.year | 0) : 0;
  const seen0 = allB0.some((x) => keyOf(x, B.name) === keyOf(evA, A.name));
  // ★자명 통과 방지 — "B 연표가 비어서 없는 것"이 아니라 **다른 것은 있는데 이것만 없다**를 보인다.
  ok(allB0.length > 0, '⑤c 전제: B 연표에 이미 다른 줄이 있다(빈 목록으로 인한 자명 통과가 아니다)', `${allB0.length}줄`);
  // ★[T133] **잴 수 있는 상황인지 먼저 못 박는다.** 사건이 난 지 오래면 이미 B 에 도달해 있고,
  //   그러면 아래는 제품이 아니라 픽스처의 지연을 재는 것이다(위 ④ 주석의 그 실패).
  ok(frozenDay - evA.day <= 3,
    '⑤b2 전제: 얼린 순간이 사건 직후다(소문이 아직 걸어올 시간이 없었다)',
    `얼린 날 ${frozenDay} − 사건일 ${evA.day} = ${frozenDay - evA.day}일`);
  ok(!seen0, '⑤ A 에서 난 일이 **B 연표에는 아직 없다**(도달 전 사건은 연표에도 없다)',
    `frozenDay=${frozenDay} · 사건일 ${evA.day} · 그 해 ${yearAtFreeze}년`);
  await snap('ch-02-before');

  // ── ⑥ 날을 녹이면 며칠 뒤 나타난다 — 그리고 "몇 일 걸려 닿았다"가 화면에 있다
  await freeze(false);
  let arrived = null, polls = 0;
  //   ★[T1339] 종전 "폴링 150번"(벽시계 · 0.5초/일이면 ≈ 150게임일) → 게임일 150일(그 날까지 안 오면 빨강 · 그 전에 상한 300초면 유보)
  const arrR = await WD.waitDay(() => gameDay(), evA.day + 150, { capMs: 300000, pollMs: 400, until: () => !!arrived, body: async () => {
    polls++;
    // ★**그 사건이 난 해**를 명시해 묻는다 — 기본값(올해)으로 물으면 폴링 중에 해가 넘어가는 순간
    //   찾던 줄이 화면에서 사라진다(그건 제품이 옳은 것이고 하네스가 틀린 것이다).
    const c = await askChron(B.id, yearAtFreeze);
    const all = [].concat(...((c && c.seasons) || []).map((b) => b.items));
    arrived = all.find((x) => keyOf(x, B.name) === keyOf(evA, A.name)) || null;
  } });
  WD.judge(ok, arrR, !!arrived, '⑥ 며칠 뒤 그 일이 **B 연표에 나타난다**(연표도 도달표 위에 선다)',
    arrived ? `day${arrived.day} → ${arrived.heard}일에 들었다 (${arrived.heard - arrived.day}일)` : `(${polls}회 폴링 뒤에도 미도착)`);
  if (arrived) {
    ok(arrived.from === A.name, '⑥b 출처 마을이 붙어 온다', `from=${arrived.from}`);
    ok(arrived.heard > arrived.day, '⑥c 이웃 마을 일은 **같은 날에 못 적힌다**');
  }
  if (arrived) {
    ok(arrived.heard - arrived.day === (await (async () => {
      // 도달 지연은 **도달표 그대로**여야 한다 — 화면이 제 마음대로 날짜를 적지 않는다.
      const c = await askChron(B.id, yearAtFreeze);
      const all = [].concat(...((c && c.seasons) || []).map((b) => b.items)).filter((x) => x.from === A.name);
      const lags = [...new Set(all.map((x) => x.heard - x.day))];
      return lags.length === 1 ? lags[0] : -1;
    })()), '⑥f A→B 지연이 모든 줄에서 같다(도달표는 사건마다 다르지 않다)', `${arrived.heard - arrived.day}일`);
    ok(arrived.heard > frozenDay, '⑥g 그 줄은 **얼어 있던 날 이후에** 도달했다(관측 구간 안에서 벌어진 일이다)',
      `heard ${arrived.heard} > 얼린 날 ${frozenDay}`);
  }
  // 화면에도 실제로 그려졌는가 — 페이로드만 보면 §8.2 층을 안 재게 된다
  const p2 = await openChron();
  ok(/일에 들음/.test(p2.body), '⑥d 화면에 "…일에 들었다"가 실제로 그려진다', JSON.stringify(p2.body.slice(0, 80)));
  ok(new RegExp(A.name).test(p2.body), '⑥e 화면에 출처 마을 이름이 보인다', A.name);
  await snap('ch-03-after');

  // ── ⑦ 연도 줄 · 지난 해 조회
  // ★★**여기서부터 날을 얼린다.** 하루가 0.5초라 "지금 몇 해인가"가 몇 초 만에 바뀐다 —
  //   앞 절에서 읽은 연도 목록을 그대로 들고 "다음 해엔 아무것도 없다"를 물으면,
  //   그 사이 해가 넘어가 **그 '다음 해'가 올해가 되어 107줄이 들어 있다.**
  //   1차 판이 정확히 그렇게 빨개졌다(제품은 옳고 하네스가 시계를 놓친 것 — 족보 ㊽).
  await freeze(true);
  const cNow = await askChron(B.id, null);
  ok(!!(cNow && Array.isArray(cNow.years) && cNow.years.length >= 1), '⑦ 연도 목록이 온다(연표 한 화면 = 한 해)',
    cNow ? JSON.stringify(cNow.years) : 'X');
  const yrs = (cNow && cNow.years) || [0];
  const oldest = yrs[yrs.length - 1], newest = yrs[0];
  const cOld = await askChron(B.id, oldest);
  ok(!!(cOld && cOld.ok && cOld.year === oldest), '⑦b 지난 해를 물으면 그 해로 답한다', cOld ? `year=${cOld.year}` : 'X');
  const nOld = (cOld.seasons || []).reduce((a, b) => a + b.items.length, 0);
  ok(yrs.length < 2 || nOld > 0, '⑦c 지난 해에도 실제로 기록이 있다(해를 넘겨 읽힌다)', `${oldest}년 ${nOld}줄`);
  const cFuture = await askChron(B.id, newest + 1);
  const nFut = (cFuture.seasons || []).reduce((a, b) => a + b.items.length, 0);
  ok(nFut === 0, '⑦d 아직 오지 않은 해에는 아무것도 없다(미래를 미리 적지 않는다)', `${newest + 1}년 ${nFut}줄`);

  // ── ⑧ 거리 게이트 — 멀어지면 연표도 못 읽는다(게시판과 같은 술어)
  {
    const [bx, by] = px(B);
    await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x: x + 5000, y: y + 5000 }), [bx, by]);
    await sleep(2500);
    const tg = await NM.mark(page);
    await page.evaluate((vid) => window.__sendPrimary({ type: 'village_chronicle', vid }), B.id);
    const note = (await NM.waitSince(page, tg, (l) => /너무 (멀|멉)/.test(l.join(' | ')), { capMs: 15000 })).list.join(' | ');   // [T1367] 종전 1.2초 뒤 마지막 두 줄
    ok(/너무 (멀|멉)/.test(note), '⑧ 멀리서 연표를 청하면 서버가 거절한다(260px 게이트 — 게시판과 같은 술어)', JSON.stringify(note));
  }

  // ── ⑨ 재접속 뒤에도 같은 연표 — 화면을 새로 그려도 역사는 그대로다
  const pKeep = await askChron(B.id, yearAtFreeze);
  const beforeReload = [].concat(...((pKeep && pKeep.seasons) || []).map((b) => b.items)).map((x) => keyOf(x, B.name)).sort().join(';');
  await page.close();
  await sleep(1500);
  page = await ctx.newPage();
  wire(page);
  await enter();
  await freeze(true);   // 재접속으로 얼음이 풀렸을 수 있다 — 다시 얼린다(멱등)
  ok(await warpTo(B, 30), '⑨a 재접속 뒤 다시 그 마을로');
  const p3 = await openChron();
  ok(p3.open && /연대기/.test(p3.title), '⑨a2 재접속 뒤에도 탭이 그대로 열린다', JSON.stringify(p3.title));
  const pAfter = await askChron(B.id, yearAtFreeze);
  const afterReload = [].concat(...((pAfter && pAfter.seasons) || []).map((b) => b.items)).map((x) => keyOf(x, B.name)).sort().join(';');
  ok(afterReload.includes(keyOf(arrived || evA, B.name)), '⑨ 재접속 뒤에도 그 일이 연표에 그대로 있다',
    `${afterReload.split(';').filter(Boolean).length}줄`);
  ok(beforeReload.split(';').filter(Boolean).every((k) => afterReload.includes(k)),
    '⑨b 재접속 전에 있던 줄이 하나도 사라지지 않았다(역사는 접속과 무관하다)');
  await snap('ch-04-reload');

  // ── ⑩ 영속 표 — 잘리지 않는 별도 표에 실제로 쌓인다
  const chronRows = zdb.prepare('SELECT COUNT(*) AS n FROM village_chronicle WHERE zone = ?').get('hanbando');
  const evRows = zdb.prepare('SELECT COUNT(*) AS n FROM village_events WHERE zone = ?').get('hanbando');
  ok((chronRows.n | 0) > 0, '⑩ 연대기 표(`village_chronicle`)에 행이 실제로 쌓인다(prune 없음)',
    `연표 ${chronRows.n}행 · 사건 ${evRows.n}행`);
  ok((chronRows.n | 0) <= (evRows.n | 0) + 1000, '⑩b 연표 행은 사건보다 많지 않다(사건 하나당 한 행)');

  // ── ★[T50 2026-09-02] ⑪ 세계의 "일"이 **자동으로** 연표까지 흐른다 ────────────────────
  //   이 배치가 한 일은 유형을 더한 것뿐이다 — 연표도 소문도 브리핑도 **한 줄도 안 고쳤다**.
  //   그 주장이 참인지는 새 유형 하나를 세계에 세워 보면 안다(사건을 심는 게 아니라 **날씨**를 부른다).
  {
    await freeze(false);
    ok(await warpTo(B, 30), '⑪a B 마을로(일을 낼 자리)');
    const dayNow = await gameDay();
    await page.evaluate((vid) => window.__sendPrimary({ type: '__e2e_village_deed', vid, kind: '가뭄' }), B.id);
    await sleep(1500);
    let deedRow = null, tries = 0, wxRows = [];
    for (; tries < 60 && !deedRow; tries++) {
      const c = await askChron(B.id, null);
      const all = [].concat(...((c && c.seasons) || []).map((b) => b.items));
      wxRows = all.filter((x) => x.type === 'WEATHER' && x.from == null && x.day >= dayNow);
      deedRow = wxRows[0] || null;
      if (!deedRow) await sleep(500);
    }
    ok(!!deedRow, '⑪ 세계에 가뭄이 들면 **연표에 저절로 적힌다**(유형만 늘렸지 연표는 안 고쳤다)',
      deedRow ? `day${deedRow.day} · ${deedRow.line}` : `(${tries}회 폴링 뒤에도 없음)`);
    // ★★★[T268 2026-09-13] **고정 문장을 기다리지 않는다 — 정본 표가 낼 수 있는 문장인지 본다.**
    //   종전 ⑪b 는 `/비가 통 안 오는군/`(가뭄 문장) 하나를 기다렸다. 그런데 여기서 집는 줄은
    //   **내가 심은 줄이 아닐 수 있다**: 이 창에는 econ 이 스스로 낸 날씨 줄이 같이 있다
    //   (실측: 같은 창에 우리 마을 날씨 줄이 3~12개까지 나온다).
    //   러너 청크에서 빨갰던 문장은 `요즘은 들에 나가면 손이 바쁘이`(**풍요**)였는데 픽스처
    //   (`villages.js:__e2eForceDeed`)는 **가뭄·폭풍 둘만** 만든다 ⇒ 내가 안 심은 줄이었고,
    //   그 문장은 **풍요에 맞는 옳은 문장**이다(`events.js:1277`) — 제품이 아니라 **자가 틀렸다**.
    //   재현: 단독 0/3 · 청크 1/3.
    //   ⚠종류(`item`)로 집을 수는 없다 — 서버가 화면에 줄 때 **`item` 을 안 싣는다**
    //     (`villages.js:5995` — `{line, day, heard, type, deed, sev, from}`). 실측으로 확인했다.
    //   ⇒ 이 절의 제 계약("촌장 말투 · 수치를 읊지 않는다")을 그대로 검사한다. 문장 표를 베끼지 않고
    //     **정본 `events.js` 에서 유도**한다: WEATHER 갈래의 종류 낱말을 소스에서 읽어
    //     `briefLine` 을 그대로 불러 **낼 수 있는 문장 집합**을 만든다(사본 0).
    const EvCanon = require(path.join(ROOT, 'server', 'events.js'));
    const _evSrc = require('fs').readFileSync(path.join(ROOT, 'server', 'events.js'), 'utf8');
    const _wxBlk = (_evSrc.split('WEATHER: (ev) =>')[1] || '').split('\n  },')[0];
    const _kinds = [...(_wxBlk.matchAll(/indexOf\('([^']+)'\)/g))].map((m) => m[1]);
    const WX_LINES = new Set(_kinds.map((k) => EvCanon.briefLine({ type: 'WEATHER', item: k }))
      .concat([EvCanon.briefLine({ type: 'WEATHER', item: '__없는종류__' })]));   // 폴백도 정본이 낸다
    if (deedRow) {
      ok(_kinds.length >= 3 && WX_LINES.size >= 4,
        '⑪b0 [전제] 정본에서 날씨 문장 집합을 실제로 읽었다(못 읽으면 아래가 자명 통과다)',
        `종류 ${_kinds.length}개 {${_kinds.join(',')}} · 문장 ${WX_LINES.size}개`);
      ok(wxRows.length >= 1, '⑪b0 [전제] 우리 마을 날씨 줄이 실제로 있다', `${wxRows.length}개`);
      const noNum = wxRows.filter((r) => /\d/.test(String(r.line)));
      ok(noNum.length === 0, '⑪b 촌장 말투로 적힌다 — **수치를 읊지 않는다**(§3.2 대시보드 톤 금지)',
        noNum.length ? JSON.stringify(noNum[0].line) : `${wxRows.length}줄 전부 숫자 0`);
      const offTable = wxRows.filter((r) => !WX_LINES.has(String(r.line)));
      ok(offTable.length === 0, '★★⑪b 그 줄들은 **정본 표가 낼 수 있는 문장**이다(하네스가 표를 안 베낀다)',
        offTable.length ? JSON.stringify(offTable[0].line)
                        : `${wxRows.length}줄 · 본 문장 {${[...new Set(wxRows.map((r) => r.line))].map((x) => JSON.stringify(x)).join(' ')}}`);
      // 자명 통과 금지 ① — 수치를 읊는 줄은 같은 자가 잡는다
      ok(/\d/.test('비옥도 0.7배로 떨어졌다'), '★⑪b 자명 통과 금지 — 수치를 읊는 줄은 같은 자가 잡는다');
      // 자명 통과 금지 ② — 표 밖 문장은 같은 자가 잡는다(한 글자만 바꿔도)
      ok(!WX_LINES.has(String(deedRow.line) + '.'), '★⑪b 자명 통과 금지 — 문장을 한 글자 바꾸면 표 밖이다');
      // 자명 통과 금지 ③ — 표가 상수가 아니다(종류마다 다른 문장)
      ok(WX_LINES.size >= _kinds.length, '★⑪b 자명 통과 금지 — 정본 표는 **종류마다 다른 문장**을 낸다',
        `종류 ${_kinds.length} → 문장 ${WX_LINES.size}`);
      ok(deedRow.deed === true, '⑪c 서버가 그 줄을 **"일"로 표시해** 보낸다(무게 축이 화면까지 온다)');
      ok(deedRow.heard === deedRow.day, '⑪d 우리 마을 일이라 도달 지연이 0이다');
      // ★이 줄은 **기본 문턱이었으면 안 실렸다** — 그래서 일 유형은 sev 문턱을 면제받는다.
      ok(deedRow.sev < 2.2, '⑪e ★이 줄의 sev 는 값 문턱(2.2)에 한참 못 미친다 — 문턱 면제가 없으면 연표에 못 온다',
        `sev=${deedRow.sev}`);
      const p4 = await openChron();
      // ★[T268] 고정 문장이 아니라 **그 줄이 실제로 들고 있는 문장**이 화면에 있는지 본다.
      ok(p4.body.indexOf(String(deedRow.line)) >= 0, '⑪f 실화면에 **그 줄의 문장**이 실제로 그려진다',
        `${JSON.stringify(deedRow.line)} · 화면 ${JSON.stringify(p4.body.slice(0, 60))}`);
      await snap('ch-05-deed');
    }
  }

  // ── ★[T55 2026-09-02] ⑫ 연표 아이콘이 **유형별로 갈린다** ────────────────────
  //   종전엔 전부 🕰️ 였다. T50 이 `type`·`deed` 를 실어 줬으니 화면이 그걸 쓴다.
  //   ★자명 통과 금지: "🕰️ 가 아니다" 로는 부족하다 — **두 유형이 서로 다른 그림**임을 잰다.
  {
    const p5 = await openChron();
    const shown = await page.evaluate(() => [...document.querySelectorAll('#spBody .craft-recipe')]
      .map((el) => ({
        // ★[T66] 아이콘이 이모지 글자에서 **선 아이콘 SVG** 로 바뀌었다 ⇒ 신원은 path 의 `d` 다
        //   (`textContent` 로는 전부 빈 문자열이라, 안 고치면 "모든 줄에 아이콘이 있다"가 거짓으로 빨개진다).
        icon: ((el.querySelector('.cr-icon svg path') || {}).getAttribute
          ? el.querySelector('.cr-icon svg path').getAttribute('d')
          : ((el.querySelector('.cr-icon') || {}).textContent || '').trim()),
        bold: /bold/.test(((el.querySelector('.cr-name') || {}).getAttribute('style') || '')),
        line: ((el.querySelector('.cr-name') || {}).textContent || '').trim().slice(0, 40),
      })));
    ok(shown.length >= 2, '⑫ (상황) 연표에 항목이 둘 이상 그려져 있다', `${shown.length}줄`);
    const icons = shown.map((x) => x.icon).filter(Boolean);
    ok(icons.length === shown.length, '⑫ 모든 줄에 아이콘이 있다', `${icons.length}/${shown.length}`);
    const uniq = [...new Set(icons)];
    ok(uniq.length >= 2, '★★⑫ **아이콘이 유형별로 다르다** — 두 종류 이상이 한 화면에 있다(전부 한 얼굴이던 자리)',
      `${shown.length}줄 중 ${uniq.length}종`);
    // ★[T66] 폴백은 🕰️ 가 아니라 선 아이콘 `scroll` 이다 — 그 하나로 덮이지 않았는지 본다.
    const fbD = await page.evaluate(() => (typeof UI_ICON_D !== 'undefined' ? UI_ICON_D.scroll : null));
    ok(!!fbD, '⑫ (상황) 폴백 아이콘(`scroll`)의 정본을 읽었다');
    ok(!(uniq.length === 1 && uniq[0] === fbD), '★⑫ 폴백 하나로 덮이지 않았다', `${uniq.length}종`);
    // ★"일"은 굵게 — 값이 움직인 줄과 갈린다
    const deeds = shown.filter((x) => x.bold);
    ok(deeds.length > 0, '★⑫ "일"로 표시된 줄은 **굵게** 그려진다(구분은 한 가지만)',
      deeds.length ? `${deeds.length}줄 · 예: ${deeds[0].icon} ${deeds[0].line}` : '(굵은 줄 0 — 위 ⑪ 의 가뭄이 이 화면에 있어야 한다)');
    // ★자명 통과 금지의 뒷면 — 굵지 않은 줄도 있어야 "구분"이다
    ok(deeds.length < shown.length, '★⑫ 그리고 굵지 않은 줄도 있다(전부 굵으면 구분이 아니다)',
      `굵은 ${deeds.length} / 전체 ${shown.length}`);
    await snap('ch-06-icons');
  }

  const fatal = errs.filter((e) => !/Failed to load resource/.test(e));
  ok(fatal.length === 0, `클라 JS 에러 0 ${fatal.length ? '— ' + fatal.slice(0, 3).join(' / ') : ''}`);

  await browser.close();
  shutdown();
  console.log(`\n  스크린샷: ${shots.join(' ')}`);
  console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
  for (const f of [CDB, ZDB, CDB + '-wal', ZDB + '-wal', CDB + '-shm', ZDB + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.exit(WD.rc(fail));   // ★[T1339] 빨강 1 · 유보만 75 · 0
})().catch((e) => { console.error('E2E 실패:', e); shutdown(); process.exit(1); });
