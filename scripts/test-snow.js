#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-snow.js — 적설 정본 하네스 [T487 2026-09-28] ==========================
//
// ★대상: `server/snow.js`(적설 = 세계 상태) + `zone.js` 스냅 접점(`T487_SNOW` 손잡이 하나) +
//   클라 세 자리(지면·배지·눈발)가 **그 한 칸**만 읽는지 · 수관은 [T1629] 잎 철 끔(`T1629_LEAF_SEASON=0`)일 때만 그 칸을 본다(켬 기본 = 달력).
//   `test-weather` 옆에 선다(그건 하늘을 재고, 이건 땅에 남는 것을 잰다).
//
// ★★이 하네스는 **판정보다 표**가 본체다(카드 ① "헤드리스 자: 한 해 365일 snow 곡선 3시드 · 표").
//   곡선의 모양(겨울 적설 일수 · 최대 · 첫눈 · 녹는 날)은 **재는 것**이지 맞추는 것이 아니다 —
//   쌓임·녹음의 문턱과 계수는 물리와 단위에서 왔고(새 수 0), 그 결과가 무엇이든 그대로 적는다.
//   판정은 모양이 아니라 **계약**에 건다: 여름엔 0 · 값은 0..1 · 메모가 답을 안 바꾼다 · 끔은 비트 동일.
//
// ★자명 통과 금지 — 판정마다 **없으면 떨어질 반례**를 같이 잰다(아래 절마다 적었다).
//
// 실행: node scripts/test-snow.js
'use strict';

if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const fs = require('fs');
const path = require('path');
const R = (p) => path.join(__dirname, '..', p);
const { codeOnly } = require('./code-only');

const Snow = require(R('server/snow.js'));
const Ev = require(R('server/events.js'));

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra ? `  ${extra}` : '')); };

/** 씨앗을 갈아 끼운 **새 사본**을 적재한다 — `test-weather` `loadWeather` 와 같은 문법(원본 모듈 무접촉). */
function loadWeather(seed) {
  const p = require.resolve(R('server/weather.js'));
  const saved = process.env.WEATHER_SEED;
  delete require.cache[p];
  if (seed === undefined) delete process.env.WEATHER_SEED; else process.env.WEATHER_SEED = String(seed);
  let m;
  try { m = require(p); } finally {
    delete require.cache[p];
    if (saved === undefined) delete process.env.WEATHER_SEED; else process.env.WEATHER_SEED = saved;
  }
  return m;
}
// ★씨앗 — 랩 관례 3시드(1020·7·42 · `ab-longcurve`·`lab-happywork-ab` 의 그 셋) + **정본 씨앗**(배포 세계).
//   날씨의 씨앗은 `WEATHER_SEED` 하나라(econ 씨앗과 별개다) 그 자리에 셋을 넣어 잰다. 새 수 0.
const SEEDS = [['정본', 20260831], ['1020', 1020], ['7', 7], ['42', 42]];
const cal = (d) => Ev.calendarOf(d);
const dateOf = (d) => { if (d < 0) return '—'; const c = cal(d); return `${c.year}년 ${c.seasonKo} ${c.dayOfSeason}일`; };
// "한 해" 창 — **여름 첫날부터 365일**(겨울 하나가 통째로 든다 · 달력 해는 겨울을 가운데서 자른다).
//   여름 첫날은 달력 정본이 정한다(여기서 90 을 적지 않는다).
const YD = cal(0).yearDays;
let SUMMER0 = 0; while (cal(SUMMER0).season !== 'summer') SUMMER0++;

console.log('\n=== 적설 정본 하네스 (T487) ===\n');

// ─────────────────────────────────────────────────────────────────────────────
// ① 유도식 — 재료는 정본 둘(`precipAt`·`tempAt`) · 새 수 0 · 손잡이 0
//    ★기계가 읽는다. 주석이 아니라 **코드**에서 센다(`code-only` 정본).
// ─────────────────────────────────────────────────────────────────────────────
{
  const src = fs.readFileSync(R('server/snow.js'), 'utf8');
  const body = codeOnly(src);
  ok(/require\('\.\/weather'\)/.test(body), '① 재료는 날씨 **정본**이다(`./weather` 를 문다 · 사본 0)');
  ok(/W\.precipAt\(/.test(body) && /W\.tempAt\([^)]*true/.test(body) && /W\.tempAt\([^)]*false/.test(body),
    '①b 쌓임은 `precipAt` + **밤** 기온, 녹음은 **낮** 기온을 읽는다');
  ok(!/process\.env/.test(body), '①c 이 파일에 손잡이 0 — 켜고 끄는 것은 `zone.js` `T487_SNOW` 하나(카드 "손잡이 하나")');
  // 새 수 0 — 코드의 수 리터럴을 전부 모은다. 0·1 은 문턱(0℃)·눈금(상한 1)·단위 계수, 4 는 **표시 자릿수**(`precip` 과 같은 toFixed(4)).
  // ★[T1648 ②] 물 mm 판(`makeMm` · 켬만)은 카드가 "새 수 0 은 깨진다 · 들이는 수는 다 고증 값"이라 정했다 ⇒ 옛 판(`make`)만 새 수 0 · 새 판은 출처 표의 수 그대로인가를 ①e 가 잰다.
  const cut = body.indexOf('const PRECIP_MM'), bodyOld = cut > 0 ? body.slice(0, cut) : body, bodyMm = cut > 0 ? body.slice(cut) : '';
  const litsOf = (b) => [...new Set((b.match(/(?<![\w.$])\d+(?:\.\d+)?(?![\w$])/g) || []).map(Number))].sort((a, b) => a - b);
  const mmLits = litsOf(bodyMm), MM_OK = new Set([0, 0.5, 1, 1.24, 1.54, 2, 2.74, 4, 5, 10, 12, 20, 24.9, 30, 31.4, 37.6, 48, 50, 50.9, 51.8, 63.6, 85.3, 95, 97.5, 100, 126, 146, 157.1, 284.8, 295.7, 1000, 65536, 4294967296]);   // ★[T1673] + 95 · 126 = 약초 · 덤불 제 그림의 키 cm(`scripts/t1673-plant-h.js` 가 그림에서 다시 잰다)
  ok(bodyMm.length > 0 && mmLits.every((v) => MM_OK.has(v)), '①e ★[T1648 ②] 물 mm 판의 수는 출처 표의 것뿐(부여 R 열둘 · Jennings −1.54/1.24 · DDF 2.74 · ρ 100 · 면 h · 조각 48 · u 16비트)', `[${mmLits.join(', ')}]`);
  const lits = [...new Set((bodyOld.match(/(?<![\w.$])\d+(?:\.\d+)?(?![\w$])/g) || []).map(Number))].sort((a, b) => a - b);
  ok(lits.every((v) => v === 0 || v === 1 || v === 4), '①d ★새 수 0 — 코드의 수는 0·1(문턱·눈금·단위)과 4(표시 자릿수)뿐이다', `[${lits.join(', ')}]`);
  // ★자명 통과 금지 — 같은 자로 "수 하나 넣은 판"을 재면 잡는다
  const bait = body.replace('Math.max(0, tD - T0)', 'Math.max(0, tD - T0) * 0.35');
  const baitLits = [...new Set((bait.match(/(?<![\w.$])\d+(?:\.\d+)?(?![\w$])/g) || []).map(Number))];
  ok(bait !== body && !baitLits.every((v) => v === 0 || v === 1 || v === 4), '①e 자명 통과 금지 — 녹음에 계수 0.35 를 끼우면 **잡는다**', `[${baitLits.join(', ')}]`);
  console.log('     유도식: S(d+1) = min(1, max(0, S(d) − k·max(0, T낮(d) − T₀)·Δt) + [T밤(d) < T₀]·precipAt(d)) · S(0) = 0');
  console.log('             T₀ = 0℃(어는점) · Δt = 1 게임일 · k = 1 눈금/(1℃·1일) — 단위 셋이 전부 1 ⇒ 곱이 1(고른 수가 아니다)');
}

// ─────────────────────────────────────────────────────────────────────────────
// ② 한 걸음의 식 — 가짜 하늘로 **각 항이 제 일을 하는지** 본다(쌓임·녹음·상한·순서·비)
//    반례: 밤 기온이 0℃ 이상이면 같은 강수라도 **안 쌓인다**(그건 비다).
// ─────────────────────────────────────────────────────────────────────────────
{
  // 날 d 의 (강수, 낮 ℃, 밤 ℃)
  const SKY = [[0.5, 2.0, -3.0], [0, 0.3, -1.0], [0.9, -2.0, -1.0], [0.4, -0.5, 1.5], [0, 12.0, 4.0]];
  const W = { precipAt: (d) => SKY[d][0], tempAt: (d, night) => (night ? SKY[d][2] : SKY[d][1]) };
  const S = Snow.make(W);
  const v = [0, 1, 2, 3, 4, 5].map((d) => S.at(d));
  ok(Math.abs(v[1] - 0.5) < 1e-12, '② 눈 오는 밤(밤 −3℃) — **강수 강도 그대로** 쌓인다(낮 2℃ 가 먼저 녹일 게 없다)', `S(1) = ${v[1]}`);
  ok(Math.abs(v[2] - 0.2) < 1e-12, '②b 낮 0.3℃ 는 **0.3 눈금** 녹인다(℃ 비례 · k = 1)', `S(2) = ${v[2].toFixed(4)}`);
  ok(v[3] === 1, '②c 상한 1 — 0.2 + 0.9 는 1 에서 멈춘다', `S(3) = ${v[3]}`);
  ok(v[4] === 1, '②d 낮이 영하(−0.5℃)면 안 녹는다 · 밤이 영상(1.5℃)이면 **비라서 안 쌓인다**', `S(4) = ${v[4]}`);
  ok(v[5] === 0, '②e 낮 12℃ 는 다 녹인다(0 아래로 안 간다)', `S(5) = ${v[5]}`);
  // 순서 — 게임일 안에서 **낮이 먼저**다. 거꾸로(쌓고 녹이면) 첫날 값이 0 이 된다 ⇒ 이 식은 그걸 가른다.
  const rev = Math.min(1, Math.max(0, 0 + SKY[0][0] - SKY[0][1]));
  ok(rev === 0 && v[1] === 0.5, '②f 순서 — 낮(녹음) 다음 밤(쌓임). 거꾸로 셈하면 눈 온 다음 아침이 **맨땅**이 된다(반례 0)', `거꾸로 ${rev} · 이 식 ${v[1]}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ③ ★한 해 365일 곡선 — 3시드(+정본 씨앗) × 세 해 · **표가 답이다**
// ─────────────────────────────────────────────────────────────────────────────
const CURVE = [];
{
  console.log(`\n  ── 곡선 표 (창 = 여름 첫날부터 ${YD}일 · 값 = 그날 내내 보이는 적설 0..1)`);
  console.log('     씨앗      해   적설일  (겨울 안)  쌓인 밤  넘긴 날  최장  최대    최대 날            첫눈               마지막 적설          녹은 날');
  let summerSnow = 0, outOfRange = 0, noSnowRow = 0, badFirst = 0;
  for (const [name, seed] of SEEDS) {
    const S = Snow.make(loadWeather(seed));
    for (let y = 0; y < 3; y++) {
      const a = SUMMER0 + y * YD, b = a + YD;
      // 넘긴 날 = 전날 밤에 안 쌓였는데도 보이는 날(눈이 하루를 넘겨 남았다) · 최장 = 이어진 적설 일수의 최댓값
      let n = 0, nWin = 0, nAcc = 0, nCarry = 0, streak = 0, streakMax = 0, mx = 0, mxd = -1, first = -1, last = -1;
      for (let d = a; d < b; d++) {
        const v = S.at(d);
        if (!(v >= 0 && v <= 1)) outOfRange++;
        const c = cal(d);
        if (c.season === 'summer' && v !== 0) summerSnow++;
        if (v > 0) { n++; if (c.season === 'winter') nWin++; if (first < 0) first = d; last = d; if (!(S.accOf(d - 1) > 0)) nCarry++; streak++; if (streak > streakMax) streakMax = streak; } else streak = 0;
        if (v > mx) { mx = v; mxd = d; }
        if (S.accOf(d) > 0) nAcc++;
      }
      if (n === 0) noSnowRow++;
      if (first >= 0 && ['autumn', 'winter'].indexOf(cal(first).season) < 0) badFirst++;
      CURVE.push({ name, seed, y, n, nWin, nAcc, nCarry, streakMax, mx, mxd, first, last });
      console.log(`     ${name.padEnd(8)} ${String(y).padStart(2)}  ${String(n).padStart(6)}  ${String(nWin).padStart(8)}  ${String(nAcc).padStart(7)}  ${String(nCarry).padStart(7)}  ${String(streakMax).padStart(4)}  ${mx.toFixed(4)}  ${dateOf(mxd).padEnd(17)}  ${dateOf(first).padEnd(17)}  ${dateOf(last).padEnd(19)}  ${dateOf(last >= 0 ? last + 1 : -1)}`);
    }
  }
  const ns = CURVE.map((r) => r.nWin), ms = CURVE.map((r) => r.mx);
  let W0 = SUMMER0; while (cal(W0).season !== 'winter') W0++;
  console.log(`     ⇒ 겨울 적설 일수 ${Math.min(...ns)}~${Math.max(...ns)}일(겨울 ${cal(W0).seasonDays}일 중) · 최대 ${Math.min(...ms).toFixed(4)}~${Math.max(...ms).toFixed(4)}`
    + ` · 하루를 넘겨 남은 날 ${CURVE.reduce((a, r) => a + r.nCarry, 0)} · 이어진 적설 최장 ${Math.max(...CURVE.map((r) => r.streakMax))}일`);
  ok(noSnowRow === 0, '③ 모든 씨앗·모든 해에 **눈이 실제로 쌓인다**(자명 통과 방지 — 0 이면 아래 판정이 전부 빈말이다)', `${CURVE.length}줄 중 적설 0 인 줄 ${noSnowRow}`);
  ok(summerSnow === 0, '③b ★여름엔 **한 번도** 안 쌓여 있다(여름 낮 영상 ⇒ 전날 것까지 다 녹는다)', `여름 날 적설 > 0 : ${summerSnow}`);
  ok(outOfRange === 0, '③c 값은 늘 0..1(상한 1 · 음수 0)', `어긋남 ${outOfRange}`);
  ok(badFirst === 0, '③d 첫눈은 가을·겨울에 온다(봄·여름 첫눈 0)', `어긋남 ${badFirst}`);
}

// ─────────────────────────────────────────────────────────────────────────────
// ④ 결정론 · 관측자 무관 — 메모(하루 한 걸음)가 답을 바꾸지 않는다
//    반례: 순서를 흔들어도(앞으로 · 뒤로 · 건너뛰기) **0 일부터 메모 없이 재생한 값**과 비트까지 같다.
// ─────────────────────────────────────────────────────────────────────────────
{
  const W = loadWeather(20260831);
  const A = Snow.make(W), B = Snow.make(W);
  const days = [];
  for (let d = 0; d < 1500; d += 37) days.push(d);
  const fwd = days.map((d) => A.at(d));
  const back = days.slice().reverse().map((d) => B.at(d)).reverse();
  const rep = days.map((d) => A.replay(d));
  ok(JSON.stringify(fwd) === JSON.stringify(rep), '④ 하루씩 민 값 = 0 일부터 재생한 값(비트 동일)', `${days.length}점`);
  ok(JSON.stringify(back) === JSON.stringify(rep), '④b **뒤로** 물어도 같다(재시작·하네스 시계가 과거로 가도 답이 같다)');
  const C = Snow.make(W); C.at(1200);
  ok(C.at(640) === A.replay(640) && C.at(1201) === A.replay(1201), '④c 건너뛰어 물어도 같다(재시작한 존이 날 D 에서 처음 묻는 경우)');
  ok(fwd.some((v) => v > 0) && fwd.some((v) => v === 0), '④d (자명 통과 방지) 그 점들에 눈 있는 날도 없는 날도 있다',
    `적설 > 0 : ${fwd.filter((v) => v > 0).length}/${fwd.length}`);
  // 정본 사본 — 모듈이 내는 기본 계산기는 **배포 씨앗**에 묶여 있다(적재 경로가 하나다)
  ok(Snow.at(1000) === Snow.make(W).at(1000), '④e 기본 계산기 = 정본 씨앗 사본(`module.exports` 가 `./weather` 에 묶였다)');
  ok(Snow.snowAt(1000) === +Snow.at(1000).toFixed(4), '④f 스냅 값은 넷째 자리까지(다른 날씨 칸과 같은 문법)');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑤ ★끔 = 스냅 바이트 동일 — `zone.js` 의 세 자리가 **전부** 손잡이 안에 있다(구조로 자른다)
//    ⚠소스를 글자 수로 자르지 않는다(T62·T85) — 함수 끝까지 구조로 집는다.
// ─────────────────────────────────────────────────────────────────────────────
{
  const zsrc = codeOnly(fs.readFileSync(R('server/zone.js'), 'utf8'));
  const fnOf = (name) => { const at = zsrc.indexOf('\nfunction ' + name + '('); const end = zsrc.indexOf('\n}\n', at); return at >= 0 && end > at ? zsrc.slice(at, end + 3) : ''; };
  //   ★[T1980] 켬 기본으로 바뀜(PM 결정 · T1972 · T1980 켬 채비) — 미설정 = 켬 · `'0'` 만 끔
  ok(/const T487_SNOW = process\.env\.T487_SNOW !== '0';/.test(zsrc), "⑤ 손잡이 `T487_SNOW` — ★[T1980] 기본 **켬**(`'0'` 일 때만 끔)");
  const wn = fnOf('weatherNow');
  ok(wn.length > 0 && /hintOf\(/.test(wn), '⑤b 전제: `weatherNow` 본문을 통째로 집었다', `${wn.split('\n').length}줄`);
  const snowLines = wn.split('\n').filter((l) => /\bsnow\b|_snowNow|_snowWire/.test(l));
  ok(snowLines.length === 1 && /if \(T487_SNOW && v\) (v\.snow = |Object\.assign\(v, _snowWire\()/.test(snowLines[0]),
    '⑤c ★스냅의 `snow` 칸은 **한 줄**이고 그 줄은 손잡이 안이다 ⇒ 끔이면 스냅 객체가 종전과 같다', snowLines.map((l) => l.trim()).join(' | '));
  const wf = fnOf('weatherFor');
  ok(wf.length > 0 && !/snow/.test(wf), '⑤d `weatherFor`(초당 gauges)는 **안 고쳤다** — `weatherNow` 를 펼쳐 싣는 자리라 칸이 저절로 따라간다');
  // 결산 한 줄 · 테스트 문 — 둘 다 손잡이/E2E 안
  const settle = zsrc.split('\n').filter((l) => /(require\('\.\/snow'\)|_snowMod\(\))\.at\(/.test(l));   // ★[T1648 ②] 켬 = 물 mm 판(`_snowMod`)
  ok(settle.length === 1 && /if \(T487_SNOW\)/.test(settle[0]), '⑤e 게임일 결산 한 줄도 손잡이 안이다(끔 = 부르지도 않는다)', settle.map((l) => l.trim()).join(' | '));
  ok(/else if \(E2E_GIVE && msg\.type === '__e2e_snow'\)/.test(zsrc), '⑤f 적설을 세우는 문은 **테스트 전용**(`E2E_GIVE`)이다 — 기본 부팅엔 그 분기가 없다');
  // ★자명 통과 금지 — 같은 자로 "손잡이 없이 싣는 판"을 재면 잡는다
  const baitWn = wn.replace('if (T487_SNOW && v) v.snow = ', 'if (v) v.snow = ').replace('if (T487_SNOW && v) Object.assign(v, _snowWire(', 'if (v) Object.assign(v, _snowWire(');
  const baitLines = baitWn.split('\n').filter((l) => /\bsnow\b|_snowNow|_snowWire/.test(l));
  ok(!(baitLines.length === 1 && /if \(T487_SNOW && v\) (v\.snow = |Object\.assign\(v, _snowWire\()/.test(baitLines[0])), '⑤g 자명 통과 금지 — 손잡이를 벗기면 ⑤c 가 **빨개진다**');
  // `weather.js` 무접촉(T484 자리) — 이 카드가 날씨 정본에 `snow` 를 안 심었다
  const wsrc = codeOnly(fs.readFileSync(R('server/weather.js'), 'utf8'));
  ok(!/\bsnow\b/i.test(wsrc), '⑤h `weather.js` 에 적설 0 — 기온·강수는 **읽기만** 한다(T484 · 세션7 자리)');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑥ 표만 — **겨울 강수일 중 눈으로 그려지는 비율**(카드 ④ · 경계는 T484 가 옮길 자리라 안 건드린다)
//    그리는 쪽 문법 그대로: 클라 `37-r1-weather` 가 `wx.tempC < 0` 이면 눈, 아니면 비.
//    `tempC` 는 서버가 `tempAt(...).toFixed(1)` 로 싣는 그 수다(`hintOf`) — 같은 반올림으로 센다.
// ─────────────────────────────────────────────────────────────────────────────
{
  console.log('\n  ── 겨울(달력) 강수일 중 눈으로 그려지는 몫 — 세 해 합 · 낮/밤 따로(비는 한 날 두 판이다)');
  console.log('     씨앗      강수일   낮 눈      밤 눈      반나절 합');
  const rows = [];
  for (const [name, seed] of SEEDS) {
    const W = loadWeather(seed);
    let n = 0, dS = 0, nS = 0;
    for (let d = SUMMER0; d < SUMMER0 + 3 * YD; d++) {
      if (cal(d).season !== 'winter' || !(W.precipAt(d) > 0)) continue;
      n++;
      if (+W.tempAt(d, false, 0).toFixed(1) < 0) dS++;
      if (+W.tempAt(d, true, 0).toFixed(1) < 0) nS++;
    }
    rows.push({ name, n, dS, nS });
    const pct = (a, b) => (b ? (a / b * 100).toFixed(1) : '0.0') + '%';
    console.log(`     ${name.padEnd(8)} ${String(n).padStart(6)}   ${(dS + '/' + n).padStart(6)} ${pct(dS, n).padStart(6)}  ${(nS + '/' + n).padStart(6)} ${pct(nS, n).padStart(6)}  ${pct(dS + nS, 2 * n).padStart(7)}`);
  }
  ok(rows.every((r) => r.n > 0), '⑥ 모든 씨앗에 겨울 강수일이 있다(자명 통과 방지)', rows.map((r) => r.n).join('·'));
  ok(rows.every((r) => r.nS >= r.dS), '⑥b 밤 눈 ≥ 낮 눈 — 밤이 더 춥다(일교차 부호가 산다)', rows.map((r) => `${r.dS}/${r.nS}`).join(' '));
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑦ 클라 접점 — 세 자리(지면 · 배지 · 눈발)가 **그 한 칸**(`myWeather.snow`)만 본다 · 끔(칸 없음)이면 셋 다 종전 길
//    ★[T1629 2026-12-04 · ★재민 판정 114] 수관(넷째 자리)은 적설에서 갈라졌다 — 잎 철 손잡이 `T1629_LEAF_SEASON`(켬 기본)이면 달력에서만 읽고
//      적설 칸을 안 본다 · 끔(`=0`)이면 종전 그대로 이 칸을 본다(⑦f · ⑦f2 — 뜻이 바뀐 자리를 둘로 갈라 잰다 · 화소는 `e2e-leaf-season`).
//    ★구조로 자른다(함수 본문 · 분기) — 글자 수로 안 자른다. 화소로는 `e2e-snow`(@pixel)가 잰다.
// ─────────────────────────────────────────────────────────────────────────────
{
  const rd = (f) => codeOnly(fs.readFileSync(R('public/client/' + f), 'utf8'));
  const fnBody = (src, name) => { const at = src.indexOf('function ' + name + '('); if (at < 0) return ''; let i = src.indexOf('{', at), d = 0;
    for (let j = i; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return src.slice(at, j + 1); } } return ''; };
  const T = rd('10-r1-terrain.js'), C = rd('00-const.js'), L = rd('34-m-renderloop.js'), S = rd('40-r2-sprites.js'), H = rd('44-h-hud.js');
  const sn = fnBody(T, '_gtSnowNow'), sa = fnBody(T, '_gtSnowAlpha');
  ok(/myWeather\.snow > 0/.test(sn) && !/myCalendar|season|day/.test(sn), '⑦ 지면: 적설은 서버 값 하나를 **읽기만** 한다(날짜→눈 매핑 사본 0)', sn.replace(/\s+/g, ' ').slice(0, 90));
  ok(/road > 0/.test(sa), '⑦b 지면 제외 규칙 — 길(`road > 0`)은 안 칠한다', sa.replace(/\s+/g, ' ').slice(0, 90));
  const bake = fnBody(C, '_bakeGroundTile');
  const calls = bake.split('\n').filter((l) => /_gtSnowPaint\(/.test(l));
  // ★[T1648 ③] 땅 칸 눈은 `_gtSnowPaint` 한 함수 — 끔 · 깊이 없음이면 그 안에서 종전 줄(`_gtDiamond(g, sx, sy, ICE_COLOR, _gtSnowAlpha(st, wx, wy), gm)`) 그대로다.
  const gsp = fnBody(T, '_gtSnowPaint');
  // ★[T1630] 글자만 바뀐 단언 — 땅도 다른 층과 **같은 함수**(`_snowCover(자리)`)를 읽게 칸 가운데 세계 px(`cxw · cyw`)를 넘긴다
  //   (다음 자리: 불 곁 "덜 쌓임" · 존 이음매 보간이 자리를 읽는다). 뜻(두 자리 · `ICE_COLOR` · 값 = 적설)은 그대로 — 느슨하게 안 했다.
  ok(calls.length === 2 && calls.every((l) => /_gtSnowPaint\(g, sx, sy, _st, cxw, cyw, gm, X0, Y0\)/.test(l)) && /_gtDiamond\(g, sx, sy, ICE_COLOR, _gtSnowAlpha\(st, wx, wy\), gm\)/.test(gsp),
    '⑦c 지면 굽기에서 적설은 **두 자리**(산터·땅)뿐이고 색은 세계 리터럴 `ICE_COLOR`(판 토큰 0 · T66)', `${calls.length}자리`);
  // 물·바위 갈래에는 없다 — `if (isWater) {…} else if (isRock) {…} else {…}` 의 앞 둘을 잘라 본다
  const wAt = bake.indexOf('if (isWater) {'), rAt = bake.indexOf('} else if (isRock) {'), eAt = bake.indexOf('} else {', rAt);
  ok(wAt > 0 && rAt > wAt && eAt > rAt && !/_gtSnowAlpha/.test(bake.slice(wAt, eAt)), '⑦d 물·바위 갈래엔 적설이 **없다**(제외 규칙 표 그대로)');
  const kf = L.split('\n').filter((l) => /_gtSnowNow\(\)/.test(l));
  // ★[T1630 ④] 글자만 바뀐 단언 — 적설은 지문(`_kf`)에서 빠지고 **존 값이 바뀐 존**(넓이 + 섞는 띠)에 걸친 타일만 프레임 머리가 버린다
  //   (핸드오프 때 화면 전체를 다시 굽지 않게 · 값이 그대로면 다시 안 굽는다 — 뜻은 종전 그대로: 적설 0 · 끔이면 아무것도 안 버린다).
  const zt = fnBody(T, '_t1630ZoneTick'), fr = fnBody(T, '_t1630Frame');
  ok(kf.length === 0 && /prev\.get\(z\) !== v/.test(zt) && /_groundTiles\.delete\(k\)/.test(zt) && /_t1630ZoneTick\(\)/.test(fr),
    '⑦e 지문(`_kf`)엔 적설이 없다 — 존 적설이 바뀐 존에 걸친 타일만 다시 굽는다(그대로면 · 끔이면 안 버린다)');
  const sl = fnBody(S, '_seasonList');
  // ★[T1629] 켬 갈래(`if (W > 0) {…}` 블록 · W = `_t1629Days()` = welcome `uiCfg.leafSeason.days`)와 그 뒤 끔 갈래를 구조로 자른다(글자 수로 안 자른다)
  const blockEnd = (src, open) => { let d = 0; for (let j = open; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) return j; } } return -1; };
  const onAt = sl.indexOf('if (W > 0) {'), onEnd = onAt >= 0 ? blockEnd(sl, sl.indexOf('{', onAt)) : -1;
  const onPart = onEnd > onAt ? sl.slice(onAt, onEnd + 1) : '', offPart = onEnd > onAt ? sl.slice(onEnd + 1) : '';
  ok(onAt > 0 && /const W = _t1629Days\(\)/.test(sl.slice(0, onAt)) && /myCalendar/.test(onPart) && /_t1629Season\(/.test(onPart) && !/myWeather/.test(onPart),
    '⑦f 수관(켬 · `T1629_LEAF_SEASON` 기본): 철 판은 달력 정본(`myCalendar`)에서만 고른다 — 적설 칸(`myWeather`)을 **안 본다**', onPart.replace(/\s+/g, ' ').slice(0, 90));
  ok(/myWeather\.snow === undefined\) return null/.test(offPart) && /myCalendar\.season/.test(offPart),
    '⑦f2 수관(끔 · `T1629_LEAF_SEASON=0`): 종전 T487 길 그대로 — 적설 칸이 없으면 철 판을 안 본다 · 철은 달력 정본(`myCalendar.season`)', offPart.replace(/\s+/g, ' ').slice(0, 90));
  const ss = fnBody(S, '_t1629Season');
  ok(/dayOfSeason/.test(ss) && /seasonDays/.test(ss) && /hsh/.test(ss) && !/myWeather|Date\.now|Math\.random|performance\./.test(ss),
    '⑦f3 넘어가는 차례는 서버 달력 칸(`dayOfSeason` · `seasonDays`)과 나무 자리 해시뿐 — 적설 · 벽시계 · 주사위 0', ss.replace(/\s+/g, ' ').slice(0, 90));
  ok(!/_[fw]'|'_f|'_w|\+ '_/.test(S), '⑦g 수관: 클라가 접미(`_f`·`_w`)를 **안 읽는다** — 칸 이름으로만 고른다(T148-B)');
  const badge = H.split('\n').filter((l) => /const tR = /.test(l));
  ok(badge.length === 1 && /myWeather\.snow !== undefined/.test(badge[0]) && /myWeather\.tempC/.test(badge[0]), '⑦h 배지: ℃ 한 칸은 켬일 때만 · 수는 툴팁의 그 `tempC`', badge.map((l) => l.trim()).join(''));
  // 종 표 — 철 판 칸의 i 번째가 `sprites` 의 i 번째와 **같은 나무**(접미만 다르다) · 침엽엔 칸이 없다 · 잠금표에 전부 있다
  const TS = JSON.parse(fs.readFileSync(R('public/assets/trees/tree_species.json'), 'utf8')).species || {};
  const LK = JSON.parse(fs.readFileSync(R('public/assets/icons.lock.json'), 'utf8')).trees || {};
  const mis = [], noLock = [], seasoned = [];
  for (const [id, e] of Object.entries(TS)) for (const k of ['sprites_autumn', 'sprites_winter']) {
    if (!e[k]) continue;
    seasoned.push(`${id}:${k.slice(8)}${e[k].length}`);
    e[k].forEach((n, i) => { if (n.replace(/_[fw]$/, '') !== (e.sprites || [])[i]) mis.push(`${id}.${k}[${i}]=${n}`); if (!LK[n]) noLock.push(n); });
  }
  ok(seasoned.length > 0 && mis.length === 0, '⑦i 종 표 — 철 판의 i 번째는 성목판 i 번째와 **같은 그루**(자리 해시가 같은 나무를 고른다)', mis.join(' ') || seasoned.join(' '));
  ok(!TS.pine.sprites_autumn && !TS.pine.sprites_winter && !TS.jat.sprites_autumn && !TS.jat.sprites_winter, '⑦j 침엽(소나무·잣)은 철 판 칸이 **없다** = 사철 그대로');
  ok(noLock.length === 0, '⑦k 철 판 그림이 전부 잠금표(`trees`)에 있다', noLock.join(' '));
  const NA = JSON.parse(fs.readFileSync(R('public/assets/nature/nature_anchors.json'), 'utf8'));
  const frame = [];
  for (const e of Object.values(TS)) for (const k of ['sprites_autumn', 'sprites_winter']) (e[k] || []).forEach((n, i) => {
    const b = NA[e.sprites[i]], a = NA[n];
    if (!a || !b || a.w !== b.w || a.h !== b.h || a.ox !== b.ox || a.oy !== b.oy) frame.push(n);
  });
  ok(frame.length === 0, '⑦l ★철 판은 짝 성목판과 **틀이 같다**(배포 w·h·앵커 동일 ⇒ 그린 자리에서 줄기가 안 움직인다)', frame.join(' ') || '전수 일치');
}

// ─────────────────────────────────────────────────────────────────────────────
// ⑧ ★[T1997 2026-12-09 · S3] 먼 날 · 뒤로 물음 — 메모가 "늘 0 인 여름 첫날"부터 굴려도 **날 0 부터와 비트 같다**(늘 켬 · 값 무변)
//    ㉠ 날 0 ~ 스무 해 + 123만 날 앞뒤 두 해 — 날마다 `at(d)` = 날 0 부터 한 걸음씩 접은 값(= `replay`) · 앞으로 · 뒤로 · 뛰어서(두 모형 + 서리)
//    ㉡ 123만 날 · 8.8억 날 첫 물음 50 ms 밑(종전: 날 0 부터 → mm 판 19 초)
//    ㉣ 미끼 — 옮기는 날을 겨울 첫날로 바꾼 사본(바꾼 자리 1) → ㉠ 빨강
// ─────────────────────────────────────────────────────────────────────────────
{
  const W = require(R('server/weather.js'));
  const YRS = 20, N = Math.ceil(YRS * 365.25) + 1, FAR = 1230000, HALF = 2 * 366;
  /** 날 0 부터 한 걸음씩 접은 값(= `replay(d)` 정의 그대로) — [0, N) 와 [FAR − HALF, FAR + HALF] 두 창 */
  const refOf = (mk) => { const m = mk(W), a = new Float64Array(N), b = new Float64Array(2 * HALF + 1); let v = 0;
    for (let d = 0; d <= FAR + HALF; d++) { if (d < N) a[d] = v; if (d >= FAR - HALF) b[d - FAR + HALF] = v; v = m.stepOf(v, d); } return { m, a, b }; };
  const days = []; for (let d = 0; d < N; d++) days.push(d); for (let d = FAR - HALF; d <= FAR + HALF; d++) days.push(d);
  let seed = 1997; const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
  const jump = days.slice(); for (let i = jump.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = jump[i]; jump[i] = jump[j]; jump[j] = t; }
  const orders = { 앞으로: days, 뒤로: days.slice().reverse(), 뛰어서: jump };
  // ★[T2121 잡일 · 자만 줄임 · 값 무변] 세 차례 물음(뒤로 · 뛰어서)은 여름 첫날부터 수백 날을 다시 접어 같은 날씨를 수천 번 다시 셌다(자 137 ~ 167초 · CI 180초 상한).
  //   날씨는 날(과 시각)의 순수 함수다 ⇒ 물음 쪽 사본에만 날씨 메모를 끼운다(두 창 + 앞 한 해 · 그 밖과 고도 · phase 가 오면 정본 그대로).
  //   정답(`refOf`)은 정본 W 로 날 0 부터 접은 값 그대로 · 눈 모형(snow.js)은 메모를 모른다 — 견주는 날 · 값 · 미끼는 한 글자도 안 바뀐다.
  const WC = (() => { const inWin = (d) => (d >= 0 && d < N + 400) || (d >= FAR - HALF - 400 && d <= FAR + HALF + 1);
    const mP = new Map(), mN = new Map(), mD = new Map(), mT = new Map();
    const memo = (m, k, f) => { let v = m.get(k); if (v === undefined && !m.has(k)) { v = f(); m.set(k, v); } return v; };
    return Object.assign(Object.create(W), {
      precipAt: (day) => (inWin(day | 0) ? memo(mP, day | 0, () => W.precipAt(day)) : W.precipAt(day)),
      tempAt: (day, night, el) => (!el && Number.isInteger(day) && inWin(day) ? memo(night ? mN : mD, day, () => W.tempAt(day, night, el)) : W.tempAt(day, night, el)),
      tempAtT: (t, el, ph) => (!el && ph === undefined && inWin(Math.floor(t)) ? memo(mT, t, () => W.tempAtT(t, el, ph)) : W.tempAtT(t, el, ph)),
    }); })();
  /** 한 모형 사본(mk)을 세 차례로 물어 첫 어긋난 날을 낸다(없으면 null) */
  const check = (mk, ref) => { const out = {};
    for (const [nm, ord] of Object.entries(orders)) { const m = mk(WC); let bad = null, n = 0;
      for (const d of ord) { const want = d < N ? ref.a[d] : ref.b[d - FAR + HALF]; const got = m.at(d); n++; if (!Object.is(got, want)) { bad = { d, got, want }; break; } }
      out[nm] = { bad, n }; } return out; };
  const fmt = (o) => Object.entries(o).map(([k, r]) => `${k} ${r.bad ? `✗ 날 ${r.bad.d} ${r.bad.got}≠${r.bad.want}` : r.n + '날'}`).join(' · ');
  const t0 = Date.now(), R1 = refOf(Snow.make), R2 = refOf(Snow.makeMm);
  const c1 = check(Snow.make, R1), c2 = check(Snow.makeMm, R2);
  const allOk = (o) => Object.values(o).every((r) => !r.bad);
  ok(allOk(c1), `⑧㉠ 0..1 판 — 날 0 ~ ${YRS}해 + 123만 날 ±두 해 날마다 \`at(d)\` = 날 0 부터 접은 값(비트 같음)`, fmt(c1));
  ok(allOk(c2), `⑧㉠b 물 mm 판 — 같은 자`, fmt(c2));
  // replay 자체도 같은 접기인가(표본) — 접은 값이 `replay` 정의와 다르면 위 줄이 뜻을 잃는다
  const sm = [0, 1, 400, 2922, N - 1].every((d) => Object.is(R1.m.replay(d), R1.a[d]) && Object.is(R2.m.replay(d), R2.a[d]));
  ok(sm, '⑧㉠c 접은 값 = `replay(d)`(날 0 · 1 · 400 · 2,922 · 스무 해 끝)');
  // 서리 — 메모가 없다(`at` 을 쓴다) ⇒ 뛰어 물은 사본 = 앞으로 한 걸음씩 민 사본(종전 길 · 한 해 안 걸음이라 안 옮긴다)
  { const A = Snow.makeMm(WC), B = Snow.makeMm(WC), A1 = Snow.make(WC), B1 = Snow.make(WC); let bad = null;
    for (const d of days) { A.at(d); A1.at(d); }
    for (const d of jump) { for (const [night, ph] of [[true, 0], [false, 0.5]]) {
      if (!Object.is(A.frostAt(d, night, ph), B.frostAt(d, night, ph)) || !Object.is(A1.frostAt(d, night, ph), B1.frostAt(d, night, ph))) { bad = d; break; } } if (bad !== null) break; }
    ok(bad === null, '⑧㉠d 서리(두 판 · 밤 · 낮 반나절) — 뛰어 물은 사본 = 앞으로 민 사본', bad === null ? `${jump.length}날` : `✗ 날 ${bad}`); }
  console.log(`     (㉠ 자 ${((Date.now() - t0) / 1000).toFixed(1)}초 · 여름 첫날 = 해 안 날 ${Snow._t1997Doy()})`);
  // ㉡ 첫 물음 — 새 사본(메모 날 0)에 먼 날을 바로 묻는다 · 날씨는 이미 데워진 존과 같게(위에서 썼다)
  const ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; };
  const q = [];
  for (const mk of [Snow.make, Snow.makeMm]) for (const d of [FAR, 8.8e8]) { const m = mk(W); let v; const t = ms(() => { v = m.at(d); }); q.push({ u: mk === Snow.make ? '0..1' : 'mm', d, t, v }); }
  ok(q.every((r) => r.t < 50), '⑧㉡ 먼 날 첫 물음 50 ms 밑(123만 날 · 8.8억 날 · 두 판)', q.map((r) => `${r.u}@${r.d} ${r.t.toFixed(1)}ms=${r.v}`).join(' · '));
  // ㉣ 미끼 — 옮기는 날을 겨울 첫날로(바꾼 자리 1) · 같은 디렉터리 이름으로 컴파일(./weather · ./events 를 그대로 문다)
  { const file = R('server/snow.js'), src = fs.readFileSync(file, 'utf8');
    const pat = ".season !== 'summer'", n = src.split(pat).length - 1;
    const M = new (require('module'))(file + '.t1997bait', module); M.filename = file; M.paths = require('module')._nodeModulePaths(path.dirname(file));
    M._compile(src.replace(pat, ".season !== 'winter'"), file);
    const B = M.exports; const cb = check(B.makeMm, R2), cb1 = check(B.make, R1);
    ok(n === 1 && !allOk(cb) && !allOk(cb1) && allOk(c2), '★미끼 — 옮기는 날을 겨울 첫날로 바꾼 사본 → ⑧㉠ 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 여름 자리 = 해 안 날 ${B._t1997Doy()} · mm ${fmt(cb)}`); }
}

console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===\n`);
process.exit(fail ? 1 : 0);
