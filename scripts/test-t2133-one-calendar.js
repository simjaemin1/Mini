#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2133-one-calendar.js — 한 해 안의 철을 묻는 문 셋이 화면 달력(econ 날) 철을 본다(T2133 · 2026-12-12) ==========
//
// ★왜: 존 날(`zoneGameDay` — 1970 부터의 24분 날 · `worldEpoch` 0)은 새 세계에서도 125만 날쯤이라, 화면 달력이 봄(3월 1일)인 날 플레이어 씨 뿌리기 · 추위 철 ·
//   가방 음식의 부패 기온이 겨울이었다(T2127 덧 · T2133 봇 표). 손잡이 `T2133_ONE_CALENDAR`(T2137 켬 기본 · `=0` 끔) 켬 = 철을 묻는 문 셋만 off(존 날 − 화면 달력 날)를 빼고 묻는다:
//   ⓐ 작물(`server/t2133-calendar.js wrapCrops` — 날 인자 −off · 날을 돌려주는 함수 +off) ⓑ 로트 부패 기온(`spoil.cumExposure` — `setSeasonShift`) ⓒ 추위 철(`seasonColdNow`).
//   저장 도장(심은 날 · 묵은 날 · 로트 나이)은 그대로 — 날 사이의 차 무변.
// 지키는 것: ① 글자(끔 = 종전 줄 · 켬 줄은 다 손잡이 뒤) ② 겉 = 원 모듈을 (날 − off)로 부른 것 · 날 차 무변 · off 0 이면 원 모듈과 같음 ③ 부패 누적표 — 밀면 하루치 = 화면 달력 날의 기온 · 풀면 종전 값
//   ④ 미끼 둘(글자 한 자리만 바꾼 사본): 겉이 심은 날을 안 옮김 ⇒ ② 빨강 · 누적표가 off 를 안 뺌 ⇒ ③ 빨강
// 실행: node scripts/test-t2133-one-calendar.js   (1초 안쪽 · 서버 안 띄움 — 실제 접속 길 봇 표는 계측/T2133_2026-12-12/cal-bot.js)
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const SPF = path.join(ROOT, 'server', 'spoil.js'), WCF = path.join(ROOT, 'server', 't2133-calendar.js');
const SP = fs.readFileSync(SPF, 'utf8'), WC = fs.readFileSync(WCF, 'utf8');
const TMP = require('./lib-tmp').dir('t2133');
const count = (s, a) => { let n = 0, i = -1; while ((i = s.indexOf(a, i + 1)) >= 0) n++; return n; };
const K = 1247957;   // 봇 표 날 0 의 off(존 날 1,247,957 ↔ 화면 달력 날 0)

console.log('\n=== T2133 철을 묻는 문 셋 = 화면 달력 철 ===');
console.log('\n① 글자');
ok(/const T2133_ONE_CALENDAR = process\.env\.T2133_ONE_CALENDAR !== '0';/.test(Z), '손잡이 켬 기본(`!== \'0\'` · T2137)');
ok(Z.includes("const Crops = T2133_ONE_CALENDAR ? require('./t2133-calendar').wrapCrops(require('./crops'), () => _t2133Off()) : require('./crops');"), 'ⓐ 존의 `Crops` — 끔 = 원 모듈 그대로 · 켬 = 겉');
ok(Z.includes('const day = T2133_ONE_CALENDAR ? zoneGameDay() - _t2133Off() : zoneGameDay();'), 'ⓒ 추위 철 — 끔 = 존 날 그대로');
ok(Z.includes('if (T2133_ONE_CALENDAR && !T2133_NO_SPOIL) Spoil.setSeasonShift(_t2133Off);'), 'ⓑ 부패 기온 — 켬에서만 꽂음(계측 `T2133_NO_SPOIL=1` 이면 뺌)');
ok(['SimVillages.cropDayTick(e, nong, day - o, key)', 'SimVillages.cropTaskOf(e, nong, today - o)', 'SimVillages.cropDoTask(e, nong, today - o)'].every((x) => Z.includes(x)) && Z.includes('function _t2133Ent(e, fn) { const o = _t2133Off(); if (!o) return fn(0); e.p -= o; e.td -= o; e.w -= o;'),
  'ⓐ 존 밭 → 마을 밭 상태기 셋(하루 틱 · 할 일 · 일하기) — 켬이면 칸 도장을 −off 로 옮겨 부르고 되돌림 · 끔 = 종전 줄');
ok(SP.includes('dayExposure(last - t.sh, t.e, t.w)') && SP.includes('dayExposure(d - t.sh, t.e, t.w)') && SP.includes("+ (sh ? `|${sh}` : '')"), 'ⓑ 누적표 — 밀 때만 열쇠 · 하루치가 off 를 뺌(끔 = sh 0 · 종전 열쇠)');

function load(file, src) { const f = path.join(TMP, path.basename(file)); fs.writeFileSync(f, src); const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src.replace(/require\('\.\/(\w[\w-]*)'\)/g, (a, n) => `require(${JSON.stringify(path.join(ROOT, 'server', n))})`), f); return m.exports; }
const Crops = require(path.join(ROOT, 'server', 'crops'));
function wrapCheck(W) {
  const F = W.wrapCrops(Crops, () => K), F0 = W.wrapCrops(Crops, () => 0), bad = [];
  const ids = ['lettuce', 'millet', 'barley', 'rice'].filter((id) => Crops.get(id));
  for (let d = 0; d < 400; d += 7) {
    if (F.seasonOfDay(K + d) !== Crops.seasonOfDay(d)) bad.push('season ' + d);
    if (F.monthOf(K + d) !== Crops.monthOf(d)) bad.push('month ' + d);
    if (JSON.stringify(F.sowableOn(K + d)) !== JSON.stringify(Crops.sowableOn(d))) bad.push('sowable ' + d);
    if (F.rainedOn(K + d) !== Crops.rainedOn(d)) bad.push('rain ' + d);
    if (F.wildSeedAt(3, 4, K + d, 1) !== Crops.wildSeedAt(3, 4, d, 1)) bad.push('wild ' + d);
    for (const id of ids) {
      if (F.canSowOn(id, K + d) !== Crops.canSowOn(id, d)) bad.push('sow ' + id + d);
      if (F.dormantAt(id, K + d) !== Crops.dormantAt(id, d)) bad.push('dorm ' + id + d);
      if (F.grownDays(id, K + d, K + d + 90) !== Crops.grownDays(id, d, d + 90)) bad.push('grown ' + id + d);
      if (F.isReady(id, K + d, K + d + 60) !== Crops.isReady(id, d, d + 60)) bad.push('ready ' + id + d);
      const r = Crops.readyDay(id, d, 900), rf = F.readyDay(id, K + d, 900); if ((r == null ? r : r + K) !== rf) bad.push('readyDay ' + id + d);
      if (F.vernalDay(id, K + d) !== Crops.vernalDay(id, d) + K) bad.push('vern ' + id + d);
      if (F0.grownDays(id, d + 5, d + 95) !== Crops.grownDays(id, d + 5, d + 95)) bad.push('off0 ' + id + d);
    }
  }
  return { bad, n: ids.length, spring: F.seasonOfDay(K), lettuce: F.canSowOn('lettuce', K), raw: Crops.seasonOfDay(K), T: F.T1243_FARM_ON === Crops.T1243_FARM_ON };
}
console.log('\n② 작물 겉(ⓐ)');
{ const r = wrapCheck(require(WCF));
  ok(r.spring === 'spring' && r.lettuce === true && r.raw !== 'spring', '[상황] 존 날 1,247,957(화면 달력 날 0 = 3월 1일) — 겉은 봄 · 상추 심음 · 원 모듈은 그 날을 다른 철로 봄', `겉 ${r.spring} · 원 ${r.raw}`);
  ok(!r.bad.length && r.T, `★★철 · 달 · 심을 것 · 비 · 들씨 · 심을 철 · 겨울 잠 · 자란 날 · 익음 · 익는 날(+off) · 춘화 날(+off) = 원 모듈을 (날 − off)로 부른 것 · off 0 = 원 모듈(작물 ${r.n} × 날 58)`, r.bad.slice(0, 5).join(',')); }

console.log('\n③ 부패 누적표(ⓑ)');
function checkSpoil(S) {
  S._cumReset(); S.setSeasonShift(null);
  const base = [], sh = [], bad = [];
  for (let d = 0; d < 365; d += 5) base.push(+(S.cumExposure(d + 1, 0, 0) - S.cumExposure(d, 0, 0)).toFixed(9));
  const e0 = [0, 40, 200].map((d) => S.dayExposure(d, 0, 0));
  S.setSeasonShift(() => K);
  for (let d = 0; d < 365; d += 5) sh.push(+(S.cumExposure(K + d + 1, 0, 0) - S.cumExposure(K + d, 0, 0)).toFixed(9));
  for (let i = 0; i < base.length; i++) if (Math.abs(base[i] - sh[i]) > 1e-6) bad.push(i * 5);
  const frac = Math.abs((S.cumExposure(K + 40.5, 0, 0) - S.cumExposure(K + 40, 0, 0)) - 0.5 * S.dayExposure(40, 0, 0)) < 1e-6;
  S.setSeasonShift(null);
  const back = []; for (let d = 0; d < 365; d += 5) back.push(+(S.cumExposure(d + 1, 0, 0) - S.cumExposure(d, 0, 0)).toFixed(9));
  const same0 = [0, 40, 200].every((d, i) => S.dayExposure(d, 0, 0) === e0[i]);
  return { bad, frac, back: JSON.stringify(back) === JSON.stringify(base), same0, spread: [Math.min(...base), Math.max(...base)].map((x) => +x.toFixed(3)) };
}
{ const r = checkSpoil(require(SPF));
  ok(!r.bad.length && r.frac, '★★밀면 존 날 (off + d) 의 하루치(소수 날 몫 포함) = 화면 달력 날 d 의 하루 노출(73 날)', `띠 ${r.spread.join('~')} · 어긋남 ${r.bad.slice(0, 5)}`);
  ok(r.back && r.same0, '풀면(끔) 종전 값 그대로 · econ 짐이 부르는 `dayExposure` 는 안 탐'); }

console.log('\n④ 미끼');
{ const A = "f.grownDays = (id, p, t) => raw.grownDays(id, sd(p), sd(t));", B = "f.grownDays = (id, p, t) => raw.grownDays(id, p, sd(t));";
  const n = count(WC, A); const W = load(WCF, WC.replace(A, B)); const r = wrapCheck(W);
  ok(n === 1 && r.bad.some((x) => /^grown/.test(x)), `미끼 겉이 \`grownDays\` 의 심은 날을 안 옮김 ⇒ ② 빨강(바꾼 자리 t2133-calendar.js 한 줄)`, r.bad.slice(0, 3).join(',')); }
{ const A = 'dayExposure(last - t.sh, t.e, t.w)', n = count(SP, A);
  const S = load(SPF, SP.replace(A, 'dayExposure(last, t.e, t.w)')); const r = checkSpoil(S);
  ok(n === 1 && r.bad.length > 0, `미끼 누적표가 off 를 안 뺌 ⇒ ③ 빨강(바꾼 자리 spoil.js 한 줄)`, `어긋난 날 ${r.bad.length}`); }

console.log(`\n=== T2133: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
