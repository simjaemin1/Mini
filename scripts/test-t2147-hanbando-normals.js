#!/usr/bin/env node
// @regress
// @bait 1
// === scripts/test-t2147-hanbando-normals.js — 한반도 평년값(부여 1991~2020) 켬 기본 손잡이 `T2147_HANBANDO_NORMALS` (T2147 · T2303 판정 129 뒤집기) ==========
// ★왜 [T484 ② · 족보 426] 존별 평년값 표 `server/climate-normals.js` 에서 한반도만 `apply: false`("켜기는 재민") — 재민 "청동기 한반도 고증하라"(#89)
//   뒤 PM T2147: 표 칸은 그대로 두고 읽는 문 한 곳(`weather.applyZoneClimate`)에 손잡이를 단다. T2303(재민 판정 129): 미설정 = 켬 · `=0` = 종전 비트.
// 판(아이 프로세스 · 존 기동과 같은 부름 `applyZoneClimate(zoneId)`):
//   ① `'0'` = 한반도 안 바뀜(changed false · econ CLIMATE 12 / 12 / 5 · coldFrac 없음 · 1월 밤 기온 종전 값)
//   ② 미설정 = 부여 평년값 유도(12.43 / 13.41 / 5.82) · 달력 켬이면 최한 위상 coldFrac 도 얹힘 · 1월 밤이 더 춥다
//   ③ 켬이어도 표 `apply` 칸은 false 그대로 · 다른 존(중원북)은 손잡이와 무관하게 같은 값
//   ④ `'1'` = 미설정과 같은 값
// 미끼: ㉠ 손잡이를 늘 끈 사본(옛 끔 기본) → ② 빨강
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const WFILE = path.join(ROOT, 'server', 'weather' + '.js');
const BAITS = { b1: [["process.env.T2147_HANBANDO_NORMALS === '0'", 'true']] };
function child(arm, zone) {
  const pairs = BAITS[arm];
  if (pairs) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === WFILE) for (const [a, b] of pairs) { if (LB.count(content, a) !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: a.slice(0, 40) }) + '\n'); process.exit(3); } content = content.split(a).join(b); }
      return _c.call(this, content, filename);
    };
  }
  const _l = console.log; console.log = () => {};
  const W = require(path.join(ROOT, 'server', 'weather'));
  const N = require(path.join(ROOT, 'server', 'climate-normals')).CLIMATE_NORMALS;
  const r = W.applyZoneClimate(zone);
  const E = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
  console.log = _l;
  // 1월 15일 밤(해 몫 0.95) — 달력 날 셈
  const C = require(path.join(ROOT, 'server', 'calendar'));
  let d = 0; for (; d < 800; d++) { const a = C.dateOf(d); if (a.year === 2 && a.month === 1 && a.dom === 15) break; }
  process.stdout.write('@@' + JSON.stringify({ changed: !!(r && r.changed), C: Object.assign({}, E.CLIMATE), janNight: W.tempAtT(d + 0.95, 0, 0.95), apply: N.hanbando.apply, calOn: !!C.ON }) + '\n');
}
if (process.argv[2] === 'child') { child(process.argv[3], process.argv[4]); return; }

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
function run(arm, zone, val) {
  const env = Object.assign({}, process.env); delete env.T2147_HANBANDO_NORMALS; delete env.T484_PALEO; if (val != null) env.T2147_HANBANDO_NORMALS = val;
  const r = spawnSync(process.execPath, [__filename, 'child', arm, zone], { cwd: ROOT, env, encoding: 'utf8', timeout: 120000, maxBuffer: 16 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  return line ? JSON.parse(line.slice(2)) : { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
}
const r2 = (x) => Math.round(x * 100) / 100;
console.log('\n=== 한반도 평년값 켬 기본 손잡이 (T2147 · T2303) ===');
const O = run('main', 'hanbando', null), Z1 = run('main', 'hanbando', '1'), U = run('main', 'hanbando', '0');
const J0 = run('main', 'jungwon_n', null), J1 = run('main', 'jungwon_n', '1');
ok(!U.err && !O.err && !Z1.err, '[전제] 아이 셋이 돌았다', [U.err, O.err, Z1.err].filter(Boolean).join(' | '));
ok(U.changed === false && U.C.zoneLatBase === 12 && U.C.annualAmp === 12 && U.C.diurnalAmp === 5 && U.C.coldFrac == null, "① `'0'` = 한반도 안 바뀜(12 / 12 / 5 · coldFrac 없음)", JSON.stringify(U.C));
ok(O.changed === true && r2(O.C.zoneLatBase) === 12.43 && r2(O.C.annualAmp) === 13.41 && r2(O.C.diurnalAmp) === 5.82, '② 미설정 = 부여 평년값 12.43 / 13.41 / 5.82', `${r2(O.C.zoneLatBase)} · ${r2(O.C.annualAmp)} · ${r2(O.C.diurnalAmp)}`);
ok(O.calOn ? (O.C.coldFrac > 0.04 && O.C.coldFrac < 0.07) : O.C.coldFrac == null, '② 달력 켬이면 최한 위상(coldFrac ≈ 1월 21일)도 얹힘', `달력 ${O.calOn} · ${O.C.coldFrac}`);
ok(O.janNight < U.janNight - 1, '② 1월 15일 밤이 1 ℃ 넘게 춥다', `${r2(U.janNight)} → ${r2(O.janNight)} ℃`);
ok(O.apply === false, '③ 표 `apply` 칸은 false 그대로(읽는 문만)', String(O.apply));
ok(!J0.err && J0.changed && JSON.stringify(J0.C) === JSON.stringify(J1.C), '③ 다른 존(중원북)은 손잡이와 무관', `${r2(J0.C.zoneLatBase)} = ${r2(J1.C.zoneLatBase)}`);
ok(JSON.stringify(Z1.C) === JSON.stringify(O.C) && Z1.janNight === O.janNight, "④ `'1'` = 미설정과 같은 값", '');
console.log('\n미끼');
const k1 = LB.count(fs.readFileSync(WFILE, 'utf8'), BAITS.b1[0][0]);
const M1 = run('b1', 'hanbando', null);
ok(k1 === 1 && !M1.err && !M1.baitErr && M1.changed === false, '미끼 ㉠ — 바꾼 자리 1곳(손잡이 늘 끔) → ② 빨강', `${k1} · changed ${M1.changed}`);
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
