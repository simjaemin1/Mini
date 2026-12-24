#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @nightly B   ← 야간 **세 밤** 분할(T238 · 소요로 균등) · `run-regress.sh --list "nightly B"`
// === scripts/e2e-preserve.js — 부패·보존 **실클라** E2E ===========================
//
// ★★레포 캐논: *"계약도 실행도 멀쩡한데 화면에서 도달 못 하는 층이 하나 더 있다"*(2026-08-02d).
//   `test-preserve` 58/0 은 곡선·수율·게이트가 **맞는지**를 잰다. 여기서 잴 것은 다르다:
//     방치한 것이 **화면에서 시들어 가는가** · 건조대를 **지어서 말릴 수 있는가** ·
//     다 되면 **받아지는가** · 상한 걸 먹으면 **탈이 났다고 말하는가** ·
//     그리고 상한 재료의 버튼이 **꺼져 있는가**(눌러 보고 거절당하면 화면이 거짓말한 것이다).
//
// ★★시간 모드 [머리 주석 규약]:
//   · **게임일은 안 건드린다**(기본 24분). 나이는 `__e2e_give` 의 `lots:[[나이,개수]]` 픽스처가
//     **취득일만** 과거로 적어서 만든다 — 서버 시계를 우회하지 않는다.
//   · **가공 소요일만** env 로 줄인다(`PRESERVE_DAYS_*`). `e2e-craft` 가 `CRAFT_TOOL_MS` 를
//     줄이는 것과 같은 결이고, 신선도·수율·가격에는 손대지 않는다.
//   · ★★[T778 2026-10-18 · 순간 로트 켬 기본] **입장 직후 존 날을 얼린다**(`__e2e_day_freeze` — 제품의 E2E 문 · 순간 시계가 그 날 0시에 선다).
//     순간 열쇠는 "같은 날 = 나이 0"을 깬다 — `[나이, 개수]` 픽스처는 그 날 0시에 적히고 **그 뒤 흐른 시간만큼 더 늙는다**.
//     ①③ 의 나이 역산(`stageAtAge` · `berryStageAt`)은 날 정수라, 늦은 시각 · 여름엔 시듦 픽스처가 상함으로 넘어간다
//     (fish_cooked 시듦 띠 = 노출 1.45 ~ 3.5 · 폭 2.05 < 여름 하루치 최대 2.16). 얼리면 서버 노출 = 하네스가 센 노출(날 정수 그대로).
//     값 단언은 그대로다 — 흐른 시간 몫만 뺀다. 게임일 **길이**는 여전히 안 건드린다. 끔 탐침(`T732_MOMENT_LOT=0`) 한 판이 맨 끝에 같은 줄을 다시 돈다.
//
// 실행: node scripts/e2e-preserve.js [--headed]
'use strict';
if (require.main === module) require('./lib-port').hold(3010, 3020);   // [T1288] 제품 고정 포트(존 설정 · central 기본) — 띄우는 동안 이 기계에서 혼자 쥔다(나란히 돌면 줄 선다 · `lib-port.hold`)
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const FB = require('./fixture-boot');   // ★T349 기동 기다리기 정본(사본 0)
const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.T778_PROBE ? '/tmp/e2e-preserve-shots-probe' : '/tmp/e2e-preserve-shots';   // ★[T778] 끔 탐침 판은 제 칸에(본 판 스크린샷을 안 덮는다)
fs.mkdirSync(SHOTS, { recursive: true });
const HEADED = process.argv.includes('--headed');
const T767 = process.env.T767_PRESERVE_CARRY !== '0';   // ★[T767] 보존 가공 개수 그대로 · 신선도 이어받기(서버 손잡이 — 이 하네스는 단언만 갈래) · ★[T778] 켬 기본(`=0` 이 끔)
const CPORT = 3010, ZPORT = 3020;
const CDB = `/tmp/e2e-pv-c-${process.pid}.db`, ZDB = `/tmp/e2e-pv-z-${process.pid}.db`;
const DAY_MS = 24 * 60 * 1000;            // 게임일 기본값(안 건드린다)
const DRY_DAYS = 0.0035;                  // ≈ 5.0초 — **시간 손잡이만** 줄인다
const DRY_MS = Math.round(DRY_DAYS * DAY_MS);

let pass = 0, fail = 0;
const shots = [];
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const pre = (c, m, x) => { if (!c) { fail++; console.log('  ✗ [상황] ' + m + (x !== undefined ? `  ${x}` : '')); } else console.log('  · [상황] ' + m + (x !== undefined ? `  ${x}` : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
function boot(name, file, env) {
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], {
    cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (b) => { const s = String(b); if (/up on/.test(s)) process.stdout.write(`  [${name}] ${s.trim().slice(0, 80)}\n`); });
  p.stderr.on('data', () => {});
  procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
async function waitHttp(u, n = 900) { for (let i = 0; i < n; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(5000) }); if (r.ok) return true; } catch (e) {} await sleep(1000); } return false; }

(async () => {
  console.log('\n=== 부패·보존 실클라 E2E (Chromium) ===');
  const Spoil = require(path.join(ROOT, 'server', 'spoil.js'));
  // ★★[T2314 2026-12-20] **하네스의 역산은 존과 같은 기온을 봐야 한다.** 나이 역산(`stageAtAge` · `berryStageAt`)은 이 프로세스의 `Spoil` 로 센다 —
  //   존은 기동 때 ㉠ 존 기후(`weather.applyZoneClimate` · T2147 평년값 켬 기본 = land1170)를 얹고 ㉡ 로트 부패 기온을 화면 달력 날로 민다
  //   (T2133 · `Spoil.setSeasonShift(_t2133Off)`). 하네스는 둘 다 안 해서 같은 7일 베리가 하네스 노출 7.24(상함) · 존 3.02(시듦)로 갈렸다(T2314 탐침) —
  //   main 0bcf5ceea 의 여덟 줄 빨강 뿌리. ⇒ ㉠ 는 존 기동 줄(zone.js 머리)과 같은 부름을 여기서도 · ㉡ 는 존에게 off 를 물어(`__e2e_t2133` · 테스트 문 · 값 무변) 같은 밂을 꽂는다.
  try { require(path.join(ROOT, 'server', 'weather')).applyZoneClimate('hanbando'); } catch (e) {}
  const { ZONES } = require(path.join(ROOT, 'server', 'zone-config'));
  const T = require(path.join(ROOT, 'server', 'terrain')); if (T.setZonesMeta) T.setZonesMeta(ZONES);
  const WOX = ZONES.hanbando.worldOffsetX || 0, WOY = ZONES.hanbando.worldOffsetY || 0;
  let site = null;
  for (let i = 0; i < 40000 && !site; i++) {
    const x = 3000 + (i * 977) % 54000, y = 3000 + (i * 1361) % 54000;
    let good = true;
    for (let dx = -160; dx <= 160 && good; dx += 32) for (let dy = -160; dy <= 160 && good; dy += 32)
      if (T.isWaterCellLocal('hanbando', x + dx, y + dy) || T.isRockCellLocal('hanbando', x + dx, y + dy)
        || T.getForestMultiplier('hanbando', x + dx, y + dy) > 1.5) good = false;
    if (good) site = { x, y };
  }
  console.log(`    빈터: ${site.x},${site.y} · 말리기 ${DRY_DAYS}일 = ${DRY_MS}ms · 생선 보관 ${Spoil.shelfOf('fish')}일`);

  const _central = boot('central', 'central.js', { PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  // ★★[T349 2026-09-21] 기동 증인은 **아이의 입**이다(정본 `fixture-boot.waitUp` · T344).
  //   포트 응답(`waitHttp(/zones)`)은 증인이 아니었다 — 앞 판 central 이 포트를 쥔 채면 새 central 은
  //   `EADDRINUSE` 로 즉시 죽는데 `waitHttp` 는 **앞 판의 central** 에게 200 을 받아 "떴다"고 답한다.
  //   ⚠**듣기는 여기서 시작한다**(`await` 는 아래 `ok` 자리에서) — 아이가 표식을 찍는 것은 ~120ms 뒤라
  //     그 사이 다른 `await` 를 지나면 줄을 놓친다. 띄운 **그 틱에** 귀를 붙인다.
  const _upP = FB.waitUp(_central, /central server up on/, { name: 'central' });
  const _zone = boot('zone', 'zone.js', { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    VILLAGE_MAX: '2', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    PRESERVE_DAYS_DRY: String(DRY_DAYS) });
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

  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: !HEADED, executablePath: require('playwright').chromium.executablePath() });
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  let _t2133Last = null;   // ★[T2314] 존의 달력 밂 답(`__e2e_t2133`) — 클라에 받는 자리가 없어 소켓 틀에서 줍는다(읽기만)
  page.on('websocket', (ws) => ws.on('framereceived', (f) => { const x = typeof f.payload === 'string' ? f.payload : ''; if (x.includes('"__e2e_t2133"')) { try { _t2133Last = JSON.parse(x); } catch (e) {} } }));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  const missing = [];
  page.on('response', (r) => { if (r.status() === 404) missing.push(r.url().replace(/^https?:\/\/[^/]+/, '')); });
  const snap = async (n) => { const f = path.join(SHOTS, n + '.png'); await page.screenshot({ path: f }); shots.push(f); return f; };
  const give = async (pl) => { await page.evaluate((p) => window.__sendPrimary(Object.assign({ type: '__e2e_give' }, p)), pl); await sleep(1200); };
  const subs = (col, item) => page.evaluate(([c, i]) => window.__ulSubs(c, i), [col, item]);
  const rows = (col) => page.evaluate((c) => window.__ulRows(c), col);
  const lots = () => page.evaluate(() => window.__lots());
  const inv = () => page.evaluate(() => window.__getInv());
  const fac = () => page.evaluate(() => window.__getFacility());
  const body = () => page.evaluate(() => window.__bodyState || null);
  const me = () => page.evaluate(() => window.__getMyAbs());

  await page.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500);
  // ★[T84] 로비 버튼은 글자가 아니라 **id**(`#enter`) 로 집는다 — 라벨이 바뀌어도 안 죽는다.
  const enter = await page.$('#enter');
  if (enter) await enter.click();
  for (let i = 0; i < 60 && !(await page.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  await sleep(2200);
  ok(!!(await me()), '존 입장');
  const warp = async (x, y) => { for (let i = 0; i < 20; i++) {
    await page.evaluate(([a, b]) => window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }), [x, y]);
    await sleep(800);
    const c = (await page.evaluate(() => (window.__getSrvAbs ? window.__getSrvAbs() : null))) || (await me());
    if (c && Math.hypot(c.x - (x + WOX), c.y - (y + WOY)) <= 200) return c; } return null; };
  await warp(site.x, site.y);
  // ★[T778] 존 날을 얼린다(머리 주석 · 시간 모드) — 순간 시계가 그 날 0시에 서서 픽스처 나이 = 날 정수(하네스 역산과 같은 노출)
  const nF = await page.evaluate(() => (window.__notices || []).length);
  await page.evaluate(() => window.__sendPrimary({ type: '__e2e_day_freeze', on: true }));
  await sleep(700);
  const fz = await page.evaluate((k) => (window.__notices || []).slice(k), nF);
  pre(fz.some((t) => /정지/.test(String(t))), '[T778] 존 날을 얼렸다(순간 시계가 그 날 0시에 선다 · 흐른 시간 몫 0)', (fz.find((t) => /게임일/.test(String(t))) || String(fz[0] || '알림 없음')).slice(0, 40));

  // ── ① 방치한 것이 화면에서 **시들고 상한다** ────────────────────────────
  console.log('\n① 방치 → 시듦 → 상함이 화면에 보인다');
  // ★[T2314] 존의 달력 밂을 물어 이 프로세스 `Spoil` 에 같은 밂을 꽂는다(끔 판 = off 0 = 안 꽂음 · 답이 없으면 [상황] 빨강 — 역산이 존과 갈린다)
  const syncShift = async () => {
    _t2133Last = null;
    await page.evaluate(() => window.__sendPrimary({ type: '__e2e_t2133' }));
    for (let i = 0; i < 600 && !_t2133Last; i++) await sleep(100);   // 답을 기다린다(조건) — 상한 60초는 판이 멈췄을 때만 끊는 바닥
    const off = _t2133Last && _t2133Last.on ? (+_t2133Last.off || 0) : 0;
    Spoil.setSeasonShift(off ? () => off : null); if (Spoil._cumReset) Spoil._cumReset();
    return _t2133Last ? off : null;
  };
  const off1 = await syncShift();
  pre(off1 !== null, '[T2314] 존의 부패 달력 밂을 받아 하네스 역산에 꽂았다(존 기후 평년값도 같이)', off1 === null ? '답 없음' : `off ${off1}일`);
  const SH = Spoil.shelfOf('fish_cooked');
  // ★★[부패 2차 2026-09-01] **나이를 노출로 역산한다.**
  //   온도 결합 전에는 "나이 = 노출"이라 `0.8 × 보관일` 이 곧 시듦이었다. 이제 아니다 —
  //   한여름엔 그 나이가 벌써 상함이고 한겨울엔 아직 신선이다(1차 실행이 실제로 그래서 빨개졌다).
  //   ⇒ 며칠을 되돌려야 그 단계가 되는지 **정본에게 물어서** 고른다. 곡선을 다시 짜지 않는다.
  const stageAtAge = (a) => {
    // 서버가 로트를 `today - a` 로 적는다 ⇒ 그 로트의 오늘 노출을 그대로 계산한다.
    const t = Spoil._day(Date.now() / DAY_MS);
    return Spoil.stageOf(Spoil.freshnessOf('fish_cooked', Spoil.exposureOf({ d: t - a, n: 1, e: 0, t: t - a, m: 1, w: 0 }, t)));
  };
  const findAge = (want, lo, hi) => { for (let a = lo; a <= hi; a++) if (stageAtAge(a) === want) return a; return null; };
  const AGE_W = findAge('wilt', 1, Math.ceil(SH) * 6) || Math.max(1, Math.round(SH * 0.8));
  const AGE_S = findAge('spoiled', AGE_W + 1, Math.ceil(SH) * 12) || (Math.ceil(SH) + 1);
  pre(stageAtAge(0) === 'fresh' && stageAtAge(AGE_W) === 'wilt' && stageAtAge(AGE_S) === 'spoiled',
    '픽스처 세 나이가 **세 단계에 실제로 떨어진다**(안 그러면 아래가 자명 통과)', `0 / ${AGE_W} / ${AGE_S}일`);
  await give({ lots: { fish_cooked: [[0, 2], [AGE_W, 2], [AGE_S, 2]] } });
  await page.evaluate(() => window.__openInv('ground'));
  await sleep(900);
  const L = await lots();
  ok(!!L.fish_cooked && L.fish_cooked.length === 3, '(상황) 로트 셋이 클라에 왔다', L.fish_cooked ? L.fish_cooked.length : 0);
  ok(L.fish_cooked.every((l) => typeof l.fresh === 'number' && l.stage),
    '★★① **서버가 신선도·단계를 실어 준다**(클라가 곡선을 다시 계산하지 않는다)',
    (L.fish_cooked || []).map((l) => `${l.ageDays}일:${l.stage}`).join(' '));
  const st = new Set((L.fish_cooked || []).map((l) => l.stage));
  ok(st.has('fresh') && st.has('wilt') && st.has('spoiled'), '★① 세 단계가 다 왔다', [...st].join(','));
  // 화면(DOM)에 실제로 글자가 찍혔나 — 내부 변수를 보면 자기 증명이다(통일 목록 규약)
  let sub = await subs('mine', 'fish_cooked');
  if (!sub.length || sub.every((s) => s.hidden)) { await page.evaluate(() => window.__ulToggle('mine', 'fish_cooked')); await sleep(500); sub = await subs('mine', 'fish_cooked'); }
  const txt = sub.map((s) => s.text).join(' | ');
  ok(/신선/.test(txt) && /시듦/.test(txt) && /상함/.test(txt),
    '★★① **펼치면 로트마다 신선도가 글자로 있다**(새 컴포넌트 0 — 파 둔 칸을 채웠다)', txt.slice(0, 110));
  await snap('pv-01-lots');

  // ── ② 건조대를 짓고 → 말리고 → 받는다 ──────────────────────────────────
  console.log('\n② 건조대 — 짓고 · 말리고 · 받는다');
  // ★★★[T59 2026-09-03] **픽스처를 `fish` 에서 어종으로 바꿨다 — 그게 이 하네스의 구멍이었다.**
  //   `fish` 는 econ 재화라 곳간·보상으로만 손에 온다. 낚시 v2 는 **어종 id**(`trout`·`salmon`…)를 준다.
  //   이 하네스가 `fish` 를 디버그로 쥐어 주는 바람에, **낚아서 말리는 정상 경로가 없다**는 사실을
  //   1년 동안 아무도 못 봤다(T17 이 회부로 잡아냈다 · 족보 (99)의 사례).
  //   ⇒ 이제 **실제로 손에 오는 것**을 준다. 어종 목록의 정본은 `fishing.js` 다(하네스가 표를 안 든다).
  const FISH_SP = require(path.join(ROOT, 'server', 'fishing.js')).speciesFor('forest')[0];
  //   ★[T1216-K2] 말린 것의 품목 = spoil 정본 레시피가 그 어종에 내는 것(T1128 어종별 가공품 · ★재민 11-03 문 9-a ㄱ · `PRESERVE.dry_fish.outBy` — 켬 기본).
  //     끔(`T1128_KCAL_TIDY=0` 이고 `T1192_FISH_SPECIES=0`)이면 `outBy` 가 안 서서 종전 `dried_fish` 그대로. 하네스는 표를 안 든다(정본을 읽는다).
  const DRIED = ((require(path.join(ROOT, 'server', 'spoil.js')).PRESERVE.dry_fish || {}).outBy || {})[FISH_SP] || 'dried_fish';
  await give({ items: { wood: 20, fiber: 20, meat_raw: 4 }, lots: { [FISH_SP]: [[0, 6]] } });
  ok(FISH_SP !== 'fish', '★★② 픽스처가 **낚시가 실제로 주는 어종**이다(디버그 전용 품목이 아니다)', FISH_SP);
  await page.evaluate(() => window.__sendPrimary({ type: 'build', buildType: 'drying_rack', floor: 0 }));
  await sleep(1600);
  const built = await page.evaluate(() => (window.__getAllBuildings ? window.__getAllBuildings() : []).filter((b) => b.type === 'drying_rack'));
  ok(built.length > 0, '★★② **건조대가 세워졌다**(통나무 2 · 풀 4 · 망치 없이)', `${built.length}채`);
  await snap('pv-02-rack');
  let f1 = null;
  for (let i = 0; i < 20 && !(f1 && f1.near && f1.near.kind === 'dry'); i++) { await sleep(700); f1 = await fac(); }
  ok(f1 && f1.near && f1.near.kind === 'dry', '★★② 건조대 앞 — **말리기 창**이 온다', f1 && f1.near ? f1.near.ko : '안 옴');
  const sd = await page.evaluate(() => window.__getActiveSide());
  ok(sd === 'facility', '★② 패널이 저절로 열린다(맥락 창 — 새 패널 0)', String(sd));
  const ptxt = await page.evaluate(() => window.__panelText());
  ok(/말리기/.test(ptxt), '★★② 목록에 **말리기**가 있다', (ptxt.match(/[^\n]{0,30}말리기[^\n]{0,30}/) || [''])[0].trim());
  ok(!/훈제|절임|도구/.test(ptxt), '★★② 그리고 **훈제·절임은 안 섞인다** — 시설의 창이지 대목록이 아니다');
  // ★[T767] 켬(`T767_PRESERVE_CARRY=1` · 서버에 그대로 넘어간다)이면 수율 칸이 걷히고 **나올 것의 신선도**가 그 자리에 선다 — 끄면 종전 단언 그대로
  if (T767) ok(/나오면/.test(ptxt) && !/수율/.test(ptxt) && /보관/.test(ptxt), '★② [T767 켬] 수율 대신 **나올 것의 신선도**·보관일이 미리 보인다(재료 선택 = 판단)',
    (ptxt.match(/[^\n]{0,40}나오면[^\n]{0,24}/) || [''])[0].trim());
  else ok(/수율/.test(ptxt) && /보관/.test(ptxt), '★② 재료 신선도·수율·보관일이 미리 보인다(재료 선택 = 판단)',
    (ptxt.match(/[^\n]{0,40}수율[^\n]{0,24}/) || [''])[0].trim());
  const inv0 = await inv();
  await page.evaluate(() => { const b = document.querySelector('[data-fmake="dry_fish"]'); if (b) b.click(); });
  await sleep(1500);
  const inv1 = await inv();
  ok((inv1[FISH_SP] || 0) === (inv0[FISH_SP] || 0) - 1, '★★② 입력이 나갔다 — **어종 그대로 말려졌다**',
    `${FISH_SP} ${inv0[FISH_SP]} → ${inv1[FISH_SP]}`);
  ok(!inv1[DRIED], '★★② 그리고 **즉석이 아니다** — 아직 손에 없다', `${DRIED} ${inv1[DRIED]}`);
  const qtxt = await page.evaluate(() => window.__panelText());
  ok(/초 남음|걸어 둔 것/.test(qtxt), '★★② 대기열에 걸렸다(오프라인에도 마른다)', (qtxt.match(/[^\n]{0,20}초 남음/) || [''])[0].trim());
  await sleep(DRY_MS + 2000);
  const dtxt = await page.evaluate(() => window.__panelText());
  ok(/다 됨|받기/.test(dtxt), '★★② 다 되면 화면이 그렇게 말한다', (dtxt.match(/[^\n]{0,24}다 됐다[^\n]{0,12}/) || [''])[0].trim());
  await page.evaluate(() => { const b = document.querySelector('[data-fcollect]'); if (b) b.click(); });
  await sleep(1400);
  const inv2 = await inv();
  ok((inv2[DRIED] || 0) >= 1, '★★② **건어물을 받았다**', `${DRIED} ${inv2[DRIED]}`);
  const L2 = await lots();
  ok(!!L2[DRIED] && L2[DRIED][0] && L2[DRIED][0].stage === 'fresh',
    T767 ? '★★② [T767 켬] 그리고 **신선도를 이어받았다** — 갓 잡은 걸 말린 건어물은 신선' : '★★② 그리고 **부패 시계가 리셋됐다** — 갓 만든 건어물은 신선', JSON.stringify(L2[DRIED] && L2[DRIED][0]));
  if (T767) ok((inv2[DRIED] || 0) === 1, '★★② [T767 켬] 넣은 1마리 → 건어물 **1**(개수 그대로)', `${DRIED} ${inv2[DRIED]}`);
  await snap('pv-03-dried');

  // ── ③ 상한 재료는 **버튼이 꺼져 있다**(화면이 거짓말하지 않는다) ────────
  console.log('\n③ 상한 재료 — 버튼이 꺼져 있다');
  // ⚠1차 실행이 여기서 **선행 assert 에 걸렸다**: 생선으로 검사했는데 ②에서 준 성한 생선 5마리가
  //   남아 있어 "전부 상함"이 아니었다(성한 게 섞이면 버튼은 당연히 켜져 있다 — 검사가 무의미).
  //   ⇒ **아직 하나도 안 가진 품목**(과실)으로 옮기고, 상한 것만 준다. 선행 assert 가 그걸 못 박는다.
  const invPre = await inv();
  pre(!(invPre.berry > 0), '과실을 **아직 하나도 안 갖고** 있다(성한 게 섞일 여지 0)', String(invPre.berry));
  // ★★[T476 ⓪ 2026-09-28] **과실 나이도 노출로 역산한다**(① 과 같은 규약 · 곡선은 안 건드린다).
  //   옛 줄 `ceil(shelf) + 2`(= 8일)는 **나이 = 노출**을 가정했다. 서버는 로트 단계를 노출(온도 결합 · 부패 2차)로 낸다 —
  //   게임일 24분이라 계절이 벽시계로 몇 시간마다 돈다: 같은 8일 베리가 2026-09-27 14시(UTC)까지는 상함(노출 6.8 ≥ 6)이고
  //   16시부터 시듦(5.98)이었다. 그래서 `8121ccb4`(초록이던 밤의 커밋)도 지금 돌리면 24/6 이다 — 코드 회귀가 아니라 자의 글자.
  await syncShift();   // ★[T2314] ③ 앞에서 다시(① 뒤로 흐른 시간 동안 밂이 바뀌었을 수 있다)
  const berryStageAt = (a) => { const t = Spoil._day(Date.now() / DAY_MS);
    return Spoil.stageOf(Spoil.freshnessOf('berry', Spoil.exposureOf({ d: t - a, n: 1, e: 0, t: t - a, m: 1, w: 0 }, t))); };
  let AGE_B = null; for (let a = Math.ceil(Spoil.shelfOf('berry')); a <= Math.ceil(Spoil.shelfOf('berry')) * 12 && AGE_B == null; a++) if (berryStageAt(a) === 'spoiled') AGE_B = a;
  if (AGE_B == null) AGE_B = Math.ceil(Spoil.shelfOf('berry')) * 12; else AGE_B += 1;   // 하루 여유(서버가 로트를 적는 순간까지 벽시계가 흐른다 · 나이가 많을수록 노출은 단조 증가)
  pre(berryStageAt(AGE_B) === 'spoiled', '줄 과실이 **정말 상함**이다(오늘 노출로 · 서버와 같은 식)', `${AGE_B}일 → ${berryStageAt(AGE_B)}`);
  await give({ lots: { berry: [[AGE_B, 3]] } });
  const Lr = await lots();
  pre((Lr.berry || []).length > 0 && (Lr.berry || []).every((l) => l.stage === 'spoiled'),
    '가진 과실이 **전부 상함**이다', (Lr.berry || []).map((l) => `${l.ageDays}일:${l.stage}`).join(' '));
  await page.evaluate(() => window.__sendPrimary({ type: 'facility_ask' }));
  await sleep(1200);
  const enabledCtl = await page.evaluate(() => { const b = document.querySelector('[data-fmake="dry_fish"]'); return b ? b.disabled : null; });
  ok(enabledCtl === false, '(대조) 성한 생선이 있는 말리기 버튼은 **켜져 있다**(늘 꺼져 있는 게 아니다)', String(enabledCtl));
  const disabled = await page.evaluate(() => { const b = document.querySelector('[data-fmake="dry_fruit"]'); return b ? b.disabled : null; });
  ok(disabled === true, '★★③ 상한 과실뿐이면 **만들기 버튼이 꺼진다**(눌러 보고 거절당하지 않는다)', String(disabled));
  const ftxt = await page.evaluate(() => window.__panelText());
  ok(/성한 것/.test(ftxt), '★③ 그리고 **무엇이 모자란지** 말한다', (ftxt.match(/[^\n]{0,40}성한 것[^\n]{0,16}/) || [''])[0].trim());
  await snap('pv-04-disabled');

  // ── ④ 상한 걸 먹으면 **탈이 난다** — T705 축(식중독 지수 P → 배탈 지수 B · 잠복) ─────────────
  //   ★★[T776 2026-10-16] 옛 계약은 "먹은 자리에서 부상 축(`injury`)이 오른다 + 화면이 '탈이 났다'"였다(T56 · T705 이전).
  //   T705(PM 10-13 켬 기본 · 재민 10-12 "먹는 즉시 체력이 까이는 게 아니다")는 상한 걸 먹으면 **독(kg × 개수 × (1 − f))을 몸의 P 에 얹고**
  //   즉시 부상은 없다(`zone.doEat` — 켬이면 `Spoil.illnessFor` 줄을 안 탄다 · 끔 `T705_FOOD_SICK=0` 이면 옛 줄). 그래서 ④ 를 그 축으로 다시 쓴다.
  //   P 는 몸 틱마다 닫힌 해로 줄어든다(`sick.step` · a/게임시간) — 먹은 직후 읽은 P 는 [얹은 값 × e^(−a·h), 얹은 값] 사이다(h = 읽기까지 흐른 게임시간 상한).
  //   화면은 지금 배탈을 따로 그리지 않는다(T705 회부 "클라 무들") — 화면이 말하는 것은 "상한 걸 먹었다 · 허기 0"까지다.
  console.log('\n④ 상한 걸 먹으면 탈이 난다(T705 — 독이 몸에 얹힌다 · 잠복) — HP 는 안 깎인다');
  // ★③이 준 상한 과실을 그대로 먹는다(같은 픽스처 재사용 — 중복 지급이 상황을 흐리지 않게).
  // ★HP 는 **화면(DOM)에서** 읽는다 — `__getMyAbs()` 엔 hp 가 없어 1차 실행이 `null → null` 로
  //   **자명 통과**했다(레포가 못 박은 그 함정). HUD 의 `#hpText` 가 진짜 화면 값이다.
  const Sick = require(path.join(ROOT, 'server', 'sick.js'));
  const Wt = require(path.join(ROOT, 'server', 'weights.js'));
  const readHp = () => page.evaluate(() => (document.getElementById('hpText') || {}).textContent || null);
  const sickP = (b) => (b && b.sick && Number(b.sick.P)) || 0;
  const b0 = await body();
  const hp0 = await readHp();
  pre(!!hp0 && /\d/.test(hp0), 'HUD 에서 **HP 숫자를 실제로 읽었다**(null 이면 아래가 자명 통과)', String(hp0));
  pre(Sick.ON, '배탈 손잡이 켬(`T705_FOOD_SICK` 기본 · 끔 판이면 이 절의 계약이 다르다)', String(Sick.ON));
  pre(sickP(b0) === 0, '먹기 전 식중독 지수 P = 0(오르는 것이 이 한 끼 때문이다)', String(sickP(b0)));
  const L4 = await lots(), f0 = Math.max(0, ...((L4.berry || []).map((l) => Number(l.fresh) || 0)));   // 먹기 직전 서버가 낸 신선도 — 먹을 때는 이것보다 더 시들었다(f 는 시간에 단조 감소)
  const n0 = await page.evaluate(() => (window.__notices || []).length);
  const tEat = Date.now();
  await page.evaluate(() => window.__sendPrimary({ type: 'eat', item: 'berry' }));
  await sleep(1500);
  const b1 = await body();
  const tRead = Date.now();
  const said = await page.evaluate((k) => (window.__notices || []).slice(k), n0);
  const kgB = Wt.kgOfOrDefault('berry'), hMax = Sick.hoursOf((tRead - tEat) / 1000, DAY_MS), P1 = sickP(b1);
  //   얹은 독 = 무게 × 1 개 × 독 몫(f_먹을 때) ∈ [무게 × 독 몫(f0), 무게](T2355) · 읽을 때까지 틱 감쇠 ≤ e^(−a·h) — 그 사이에 있어야 한다(느슨함 0 · 몸 칸은 소수 넷째 자리).
  const lo = kgB * Sick.toxShare(f0) * Math.exp(-Sick.PARAM.a * hMax), hi = kgB;
  ok(P1 > 0 && P1 >= lo - 1e-4 && P1 <= hi + 1e-4,
    '★★④ **식중독 지수 P 가 올랐다** — 상한 과실 1 개의 독(무게 × 독 몫)이 몸에 얹혔다', `${sickP(b0)} → ${P1} ∈ [${lo.toFixed(4)}, ${hi}](f0 ${f0.toFixed(4)} · 흐른 ${hMax.toFixed(3)} 게임시간)`);
  ok(!!b1 && ((b1.injury || 0) === ((b0 && b0.injury) || 0)),
    '★★④ 먹은 자리에서 **부상은 없다**(T705 — 잠복이 있다 · 즉시 부상 줄은 끔 판에만)', `${(b0 && b0.injury) || 0} → ${b1 && b1.injury}`);
  ok(said.some((t) => /상함/.test(t)), '★★④ 그리고 화면이 **상한 걸 먹었다**고 말한다', (said.find((t) => /상함/.test(t)) || '').slice(0, 50));
  ok(said.some((t) => /허기 \+?0(?![0-9])/.test(t)), '★④ 회복은 0 이었다', (said.find((t) => /허기/.test(t)) || '').slice(0, 46));
  const hp1 = await readHp();
  ok(!!hp0 && hp1 === hp0, '★★④ **HP 는 안 깎인다**(아사 폐지 캐논과 같은 결) — 화면 HUD 로 확인', `${hp0} → ${hp1}`);
  await snap('pv-05-ill');

  // ── ⑤ 자산·예외 ─────────────────────────────────────────────────────────
  const jsErrs = errs.filter((e) => !/Failed to load resource/.test(e));
  ok(jsErrs.length === 0, '클라 JS 예외 0', jsErrs.slice(0, 2).join(' | '));
  const miss = missing.filter((u) => /assets|icons/.test(u));
  ok(miss.length === 0, '★⑤ 자산 404 없음 — **무엇이** 없는지까지 적는다(새 아이콘 7종 포함)', miss.slice(0, 4).join(' '));

  console.log(`\n  스크린샷: ${shots.join(' ')}`);
  await browser.close();
  for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  for (const f of [CDB, ZDB]) { try { fs.unlinkSync(f); } catch (e) {} }
  // ★[T778] 끔 탐침 — 같은 하네스를 순간 로트 끔(`T732_MOMENT_LOT=0` · 날 문법)으로 한 번 더(아이 판 · 탐침은 한 번만 · 서버가 내려간 뒤 같은 포트)
  if (!process.env.T778_PROBE) {
    await sleep(3000);
    let r = '';
    try { r = require('child_process').execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T732_MOMENT_LOT: '0', T778_PROBE: '1' }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 }); }
    catch (e) { r = String((e && e.stdout) || '') + String((e && e.message) || ''); }
    const m = r.match(/=== 결과: (\d+) PASS \/ (\d+) FAIL ===/);
    ok(!!m && +m[2] === 0 && +m[1] === pass, '[T778 끔 탐침] 순간 로트 끔(`T732_MOMENT_LOT=0`)으로 같은 하네스 — 같은 줄 수 다 통과', m ? `${m[1]} / ${m[2]}` : r.slice(-160));
  }
  console.log(`\n=== 결과: ${pass} PASS / ${fail} FAIL ===`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('  ✗ E2E 예외:', e && e.message); process.exit(1); });
