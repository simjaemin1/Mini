#!/usr/bin/env node
// @regress
// @bait 6
'use strict';
// === scripts/test-t1518-fuel-cold.js — T1518 땔감 → 집 화덕 → 집 안 몸의 추위 · 땔감이 모자라면 나무꾼을 두고 싶은 마음(연속) ===
//   손잡이 `T1518_FUEL_COLD`(끔 기본 · `'1'` 만 켬). 판(일꾼)마다 새 모듈 캐시 · 손잡이 · 미끼는 자식 프로세스 env 로(규약 ⑨).
//   ① 몸: `Body.coldTarget` 의 화덕 세기 `fireF` — 0 = 불 없는 집 · 1 = 불 곁 줄과 같은 값 · 사이 단조 · 연속(작은 Δf → 작은 Δt) · 칸 없으면 종전 값.
//      `Body.coldStep` = `Body.tick` 의 추위 몸통(같은 값 — 사본 0) · 겨울밤 마을 집 안 불 없는 목표점 < 극단 문턱(정본 규칙 그대로면 HP 0 — 회부 1 의 근거).
//   ② 마을 몸: `villages.t1518NpcColdStep` — 화덕 세기 = 그 마을 연료 단계 충당률(곳간 통나무가 아니라 탄 몫) · 땔감 0 인 집은 춥다 · 충당률 1 이면 불 곁 값.
//   ③ econ: 통나무 한 단의 땔감 몫(사람-날) 부호(충당률 ↑ → ↓ · 추위 ↑ → ↓) · 연속 · 값 단위를 바꿔도 같은 답 ·
//      켬 — 땔감이 모자란 기근 마을의 전환 문이 나무꾼을 안 빼낸다 · 기근 블록이 나무꾼을 고른다 · 충당률 1 이면 끈 판과 같은 답.
//   ④ 끔 — 세 저울(기회비용 · 후보 · 보류 문)과 기근 블록이 종전 식 그대로(손잡이 칸이 한 칸도 안 닿는다).
//   ⑤ [덧붙임 둘 · 12-01 PM] 맞바꿈 비 ρ = FUEL_HEALTH_W × HEALTH_POP_W × r × 죽기까지 날 = 0.4 × 0.4 × 0.04 × 14 = 0.0896(끔) —
//      굶는 마을(식량 0 · 밭 자리 열림 · 충당률 0 = 땔감 한 줌 없음)에서 식량(농부)이 나무꾼을 이긴다(나무꾼 후보 값 = 숲 × 나무꾼 하루 × 땔감 몫 × ρ).
//   미끼 여섯(제품 한 곳씩 · 바뀐 자리 1곳을 센다 · 어느 단언이 빨강인지 못 박는다):
//     warm0  땔감 0 인 집이 따뜻한 사본(마을 몸 화덕 세기를 1 로)          → ② "땔감 0 인 집은 불 없는 집 값"
//     stock  땔감이 화덕을 안 거치고 몸을 덥히는 사본(화덕 세기 = 곳간 통나무 있음/없음) → ② "곳간 통나무가 있어도 안 탄 화덕은 안 덥힌다"
//     pull   땔감이 모자란데 나무꾼을 빼내는 사본(기회비용에서 땔감 몫을 뺀다) → ③ "전환 문이 나무꾼을 안 빼낸다"
//     offdiff 끔에서 한 칸이라도 다른 사본(손잡이를 늘 켠다)                 → ④ "끔 = 종전 식"
//     step   문턱 사본(화덕 세기 0.5 에서 꺼짐 · 켜짐)                      → ① "작은 Δf → 작은 Δt"
//     ratio1 맞바꿈 비를 1 로(옛 "덥힌 하루 = 먹인 하루")                   → ⑤ "ρ = 0.0896 · 굶는 마을은 식량이 이긴다"
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

const BAITS = {
  warm0: { file: 'server/villages.js', from: "Object.assign({}, env, { nearFire: false, fireF: f, indoor: true })", to: "Object.assign({}, env, { nearFire: false, fireF: 1, indoor: true })" },
  stock: { file: 'server/villages.js', from: "return _lifeEcon().t1518HearthF(vil.econ);", to: "return ((vil.econ.storage && vil.econ.storage.wood) || 0) > 0 ? 1 : 0;" },
  pull: { file: 'sim/economy-sim.js', from: "return (L.wood || 0) * 0.3 * t1518WoodW(v, w) * sk;", to: "return (L.wood || 0) * 0.3 * w('wood') * sk;" },
  offdiff: { file: 'sim/economy-sim.js', from: "process.env.T1518_FUEL_COLD === '1'));", to: "true));" },   // ★[T2100] econ 상수 끝 갈래(옛 env 줄 · ECON 미설정) — 늘 켬
  ratio1: { file: 'sim/economy-sim.js', from: "return FUEL_HEALTH_W * HEALTH_POP_W * POP_GROWTH_RATE * t1197DieDays();", to: "return 1;" },
  step: { file: 'server/body.js', from: "t = t + _f * (Math.min(t, CFG.COLD_FIRE_TARGET) - t);", to: "t = _f >= 0.5 ? Math.min(t, CFG.COLD_FIRE_TARGET) : t;" },
};

if (process.argv.includes('--worker')) {
  const bait = process.env.T1518_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T1518_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const Body = require('../server/body');
  const E = require('../sim/economy-sim');
  const V = require('../server/villages');
  const out = {};
  // ── ① 몸 — 겨울(1월 중순 · 달력 날 0 = 3월 1일) 밤 · 마을 한복판 집 안 · 맨몸
  const day = 320, base = { day, night: true, warmth: 0, villageShelter: 1, indoor: true };
  out.tNo = Body.coldTarget(base);
  out.tFire = Body.coldTarget(Object.assign({}, base, { nearFire: true }));
  out.tF = []; for (let i = 0; i <= 100; i++) out.tF.push(Body.coldTarget(Object.assign({}, base, { fireF: i / 100 })));
  out.tFeps = [Body.coldTarget(Object.assign({}, base, { fireF: 0.5 - 1e-6 })), Body.coldTarget(Object.assign({}, base, { fireF: 0.5 + 1e-6 }))];
  out.extremeAt = Body.extremeAt('cold');
  { const ctx = Object.assign({}, base, { wet: 0, now: 1 }); const a = { hunger: 100, thirst: 100 }, b = { hunger: 100, thirst: 100 };
    Body.tick(a, 45, ctx); Body.coldStep(b, 45, ctx); out.tickCold = a.body.cold; out.stepCold = b.body.cold; }
  // ── ② 마을 몸 — 마을 하나(연료 단계 충당률 · 곳간 통나무를 손으로 둔다) · 긴 dt 로 평형까지
  const ST = V.__t1461.st();
  if (!ST.byDbId) ST.byDbId = new Map();
  const vil = { econ: { _fuelCov: 1, storage: { wood: 0 } } };
  ST.byDbId.set(7777, vil);
  const env = Object.assign({}, base, { wet: 0, now: 1, month: 1 });
  delete env.indoor;
  const houseCold = (fc, wood) => { vil.econ._fuelCov = fc; vil.econ.storage.wood = wood; const p = { simVillageId: 7777 }; const n = V.t1518NpcColdStep(p, 3600, env); return { cold: p.body.cold, n }; };
  out.h0 = houseCold(0, 0); out.h1 = houseCold(1, 0); out.hHalf = houseCold(0.5, 0); out.hStock = houseCold(0, 500);
  out.hNone = V.t1518NpcColdStep({ simVillageId: 123456 }, 60, env);
  // ── ③ ④ econ — 기근 마을(식량 0) · 나무꾼 둘 · 농부 넷 · 어부 하나(자리 남김)
  const mk = (fc, cs, nLJ) => {
    const v = E.createVillage({ name: 't1518', fertility: 0.5, wood: 0.6, water: 0.2, game: 0.2, stone: 0.3, ore: 0, size: 20 });
    for (const k in v.storage) if (k !== 'wood' && k !== 'tool') v.storage[k] = 0;
    const jobs = nLJ === 'open' ? ['farmer', 'lumberjack', 'lumberjack', 'fisher', 'forager', 'forager', 'hunter', 'hunter'] : nLJ === 3 ? ['farmer', 'farmer', 'farmer', 'farmer', 'lumberjack', 'lumberjack', 'fisher', 'lumberjack'] : ['farmer', 'farmer', 'farmer', 'farmer', 'lumberjack', 'lumberjack', 'fisher', 'farmer'];
    v.npcs.forEach((n, i) => { n.currentJob = jobs[i]; n.lastJobChangeDay = -999; n.skills = {}; });
    v.counts = {}; for (const n of v.npcs) v.counts[n.currentJob] = (v.counts[n.currentJob] || 0) + 1;
    v._fuelCov = fc; v._coldStress = cs; return v;
  };
  const wOf = (k) => (r) => k * (r === 'wood' ? 1.5 : r === 'food' ? 2 : r === 'fish' ? 2.5 : 1);
  const npcAs = (v, job) => Object.assign({}, v.npcs[0], { currentJob: job, skills: {} });
  out.fpw = {}; for (const fc of [0, 0.25, 0.5, 0.75, 1]) for (const cs of [0, 1]) out.fpw[fc + '|' + cs] = E.t1518FuelPerWood(mk(fc, cs));
  out.fpwEps = [E.t1518FuelPerWood(mk(0.4 - 1e-7, 0.5)), E.t1518FuelPerWood(mk(0.4 + 1e-7, 0.5))];
  out.oc = {};
  for (const fc of [0.2, 1]) for (const k of [1, 10]) { const v = mk(fc, 0.5); out.oc[fc + '|' + k] = { lj: E.opportunityCost(npcAs(v, 'lumberjack'), v, wOf(k)), farmer: E.opportunityCost(npcAs(v, 'farmer'), v, wOf(k)), fisher: E.opportunityCost(npcAs(v, 'fisher'), v, wOf(k)) }; }
  out.need = {}; for (const fc of [0.2, 1]) { const v = mk(fc, 0.5); out.need[fc] = E._needValueOf(v, 'lumberjack', wOf(1)); }
  out.pick = {}; for (const fc of [0.2, 0.6, 1]) { const v = mk(fc, 0.5); out.pick[fc] = E._pickDeficitJobRationalForTest(v, undefined); }
  // 전환 문(기근 · 나무꾼 자리 꽉(셋) → 필요 = 식량 일 · 값표는 호스트 값): 누가 빠지나
  out.sw = {};
  for (const fc of [0.2, 1]) {
    const v = mk(fc, 0.5, 3);
    const world = { picker: 'rational', priceFn: () => ({ wood: 1.5, food: 2, fish: 2.5 }) };
    const before = v.npcs.map((n) => n.currentJob);
    E._autoSwitchJobForTest(v, 100, world);
    const moved = []; v.npcs.forEach((n, i) => { if (n.currentJob !== before[i]) moved.push(before[i] + '>' + n.currentJob); });
    out.sw[fc] = moved; out.swNeed = out.swNeed || {}; out.swNeed[fc] = v._dbgSwitch && v._dbgSwitch.need;
  }
  // ── ⑤ ρ · 굶는 마을 식량이 이긴다(밭 자리 열림 · 충당률 0)
  out.rho = E.t1518Rho();
  { const v = mk(0, 0.5, 'open'); out.fam = { pick0: E._pickDeficitJobRationalForTest(v, undefined), farmerVal: v.land.fertility * 1.5,
      ljVal: E.JOBS.lumberjack.base * (v.land.wood || 0) * E.t1518WarmFood(v) * E.DAILY_FOOD_CONSUMPTION, warmFood: E.t1518WarmFood(v), fpw: E.t1518FuelPerWood(v) }; }
  out.on = E.T1518_FUEL_COLD;
  process.stdout.write('\n@@T1518@@' + JSON.stringify(out));
  process.exit(0);
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1518_FUEL_COLD; delete env.T1518_FUEL_ECON; delete env.T1518_BAIT;
  env.T1518_FUEL_COLD = flag || '0';   // ★[T2100] 끔 팔 = '0'(미설정은 이제 몸 추위 켬 · econ 끔)
  if (bait) env.T1518_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1518@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
// 단언 묶음 — 이름 → (켬 판 결과, 끔 판 결과) 를 보고 던진다. 미끼는 이 묶음을 그대로 다시 돌려 "그 이름"이 빨강인지 본다.
const A = {
  '① 칸 없으면 종전 값 · f=0 = 불 없는 집 · f=1 = 불 곁': (on) => {
    assert.strictEqual(on.tF[0], on.tNo); assert.strictEqual(on.tF[100], on.tFire);
    assert(on.tNo > on.tFire + 0.02, '불 없는 집이 불 곁보다 춥다');
  },
  '① 단조(f ↑ → 추위 ↓) · 작은 Δf → 작은 Δt(문턱 0)': (on) => {
    for (let i = 1; i <= 100; i++) assert(on.tF[i] <= on.tF[i - 1] + 1e-12, '단조 ' + i);
    const span = on.tNo - on.tFire;
    for (let i = 1; i <= 100; i++) assert(Math.abs(on.tF[i] - on.tF[i - 1]) <= span / 100 + 2e-4, '튀는 자리 ' + i);
    assert(Math.abs(on.tFeps[1] - on.tFeps[0]) <= 1e-4, 'f = 0.5 ± 1e-6 에서 튐');
  },
  '① coldStep = tick 의 추위(사본 0) · 겨울밤 마을 집 안 불 없음 < 극단 문턱': (on) => {
    assert.strictEqual(on.stepCold, on.tickCold);
    assert(on.tNo < on.extremeAt, `불 없는 집 ${on.tNo} < 극단 ${on.extremeAt}`);
  },
  '② 땔감 0 인 집은 불 없는 집 값 · 충당률 1 이면 불 곁 값 · 반이면 사이': (on) => {
    assert(Math.abs(on.h0.cold - on.tNo) < 0.002, `땔감 0 집 ${on.h0.cold} ≈ ${on.tNo}`);
    assert(Math.abs(on.h1.cold - on.tFire) < 0.002, `충당률 1 집 ${on.h1.cold} ≈ ${on.tFire}`);
    assert(on.hHalf.cold < on.h0.cold - 0.01 && on.hHalf.cold > on.h1.cold + 0.01, '반은 사이');
    assert.strictEqual(on.h0.n, 0, '정본 규칙 그대로면 HP 0'); assert.strictEqual(on.hNone, -1, '마을 없는 몸 = 종전 길');
  },
  '② 곳간 통나무가 있어도 안 탄 화덕은 안 덥힌다(길은 화덕 하나)': (on) => {
    assert(Math.abs(on.hStock.cold - on.h0.cold) < 1e-12, `곳간 500 · 충당률 0 ${on.hStock.cold} = 충당률 0 ${on.h0.cold}`);
  },
  '③ 통나무 땔감 몫 부호 · 연속': (on) => {
    assert.strictEqual(on.fpw['1|0'], 0); assert.strictEqual(on.fpw['1|1'], 0);
    assert(on.fpw['0|0'] > on.fpw['0.25|0'] && on.fpw['0.25|0'] > on.fpw['0.5|0'] && on.fpw['0.5|0'] > on.fpw['0.75|0'] && on.fpw['0.75|0'] > 0, '충당률 ↑ → ↓');
    assert(on.fpw['0.5|1'] < on.fpw['0.5|0'], '추위 ↑(한 사람 땔감 ↑) → 한 단이 덥히는 사람-날 ↓');
    assert(Math.abs(on.fpwEps[1] - on.fpwEps[0]) < 1e-4, '튀는 자리');
  },
  '③ 켬 — 땔감이 모자라면 나무꾼이 덜 빠진다 · 값 단위를 바꿔도 같은 답': (on) => {
    const a = on.oc['0.2|1'], b = on.oc['0.2|10'];
    assert(a.lj > a.farmer && a.lj > 0.6 * 0.3 * 1.5 + 1e-9, `모자란 마을 나무꾼 값 ${a.lj} > 농부 ${a.farmer} · 끈 값 0.27(ρ 로 낮춰도 끈 값보다는 높다 — 어부 ${a.fisher} 는 이제 못 이긴다)`);
    assert(Math.abs(b.lj / b.farmer - a.lj / a.farmer) < 1e-9, '값 ×10 에도 비 같음');
    assert(on.need['0.2'] > on.need['1'], '보류 문 값도 오른다');
    assert(on.sw['0.2'].length === 1 && !/^lumberjack>/.test(on.sw['0.2'][0]), '기근 전환 문이 나무꾼을 안 빼낸다: ' + JSON.stringify(on.sw['0.2']));
  },
  '③ 켬 — 기근 블록이 모자란 정도에 따라 나무꾼을 고른다 · 충당률 1 이면 끔과 같은 답': (on, off) => {
    assert.strictEqual(on.pick['0.2'], 'lumberjack', '모자람 0.8 → 나무꾼');
    assert.strictEqual(on.pick['1'], off.pick['1'], '충당률 1 = 끔과 같은 고르기');
    assert.strictEqual(on.oc['1|1'].lj, off.oc['1|1'].lj, '충당률 1 = 끔과 같은 기회비용');
    assert.deepStrictEqual(on.sw['1'], off.sw['1'], '충당률 1 = 끔과 같은 전환');
  },
  '⑤ ρ = FUEL_HEALTH_W × HEALTH_POP_W × r × 죽기까지 날 = 0.0896 · 굶는 마을(충당률 0)에서도 식량이 나무꾼을 이긴다': (on, off) => {
    assert(Math.abs(on.rho - 0.4 * 0.4 * 0.04 * 14) < 1e-12, 'ρ = ' + on.rho + ' ≈ 0.0896');
    assert(Math.abs(on.rho - 0.0896) < 1e-12);
    assert(Math.abs(on.fam.warmFood - on.fam.fpw * on.rho) < 1e-12, '먹인 사람-날 = 땔감 몫 × ρ');
    assert(on.fam.farmerVal > on.fam.ljVal, `식량(농부) ${on.fam.farmerVal} > 나무꾼 ${on.fam.ljVal} (충당률 0)`);
    assert.strictEqual(on.fam.pick0, 'farmer', '기근 블록이 농부를 고른다: ' + on.fam.pick0);
    assert.strictEqual(off.fam.pick0, 'farmer', '끔도 농부');
  },
  '④ 끔 — 손잡이 거짓 · 저울 셋 종전 식 · 기근 블록에 나무꾼 없음 · 전환 문 종전(나무꾼부터 빠진다)': (on, off) => {
    assert.strictEqual(off.on, false);
    const o = off.oc['0.2|1'];
    assert(Math.abs(o.lj - 0.6 * 0.3 * 1.5) < 1e-12, '기회비용 = 숲 × 0.3 × 통나무 값');
    assert(Math.abs(off.need['0.2'] - 0.9 * 0.6 * 1.5) < 1e-12, '보류 문 = 0.9 × 숲 × 통나무 값');
    assert.notStrictEqual(off.pick['0.2'], 'lumberjack');
    assert(off.sw['0.2'].length === 1 && /^lumberjack>/.test(off.sw['0.2'][0]), '끔은 나무꾼부터: ' + JSON.stringify(off.sw['0.2']));
  },
};
const ON = run('1'), OFF = run(null);
check('일꾼 둘 rc 0', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-400)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o));
// 미끼 — 바꾼 자리 1곳 · 그 이름의 단언이 빨강
const BAIT_EXPECT = {
  warm0: '② 땔감 0 인 집은 불 없는 집 값 · 충당률 1 이면 불 곁 값 · 반이면 사이',
  stock: '② 곳간 통나무가 있어도 안 탄 화덕은 안 덥힌다(길은 화덕 하나)',
  pull: '③ 켬 — 땔감이 모자라면 나무꾼이 덜 빠진다 · 값 단위를 바꿔도 같은 답',
  offdiff: '④ 끔 — 손잡이 거짓 · 저울 셋 종전 식 · 기근 블록에 나무꾼 없음 · 전환 문 종전(나무꾼부터 빠진다)',
  ratio1: '⑤ ρ = FUEL_HEALTH_W × HEALTH_POP_W × r × 죽기까지 날 = 0.0896 · 굶는 마을(충당률 0)에서도 식량이 나무꾼을 이긴다',
  step: '① 단조(f ↑ → 추위 ↓) · 작은 Δf → 작은 Δt(문턱 0)',
};
function baitRed(bait) {
  const r1 = run('1', bait), r0 = run(null, bait);
  assert(r1.stderr.includes('T1518_BAIT_SITES=1') && r0.stderr.includes('T1518_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  assert(r1.o && r0.o, '미끼 일꾼이 문법 오류로 죽지 않았다');
  let red = false; try { A[BAIT_EXPECT[bait]](r1.o, r0.o); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + BAIT_EXPECT[bait]);
}
check('미끼 warm0 — 바꾼 자리 1곳(마을 몸 화덕 세기 1): "땔감 0 인 집은 불 없는 집 값" 빨강', () => baitRed('warm0'));
check('미끼 stock — 바꾼 자리 1곳(화덕 세기 = 곳간 통나무 있음/없음): "안 탄 화덕은 안 덥힌다" 빨강', () => baitRed('stock'));
check('미끼 pull — 바꾼 자리 1곳(기회비용 땔감 몫 뺌): "나무꾼이 덜 빠진다" 빨강', () => baitRed('pull'));
check('미끼 offdiff — 바꾼 자리 1곳(손잡이 늘 켬): "끔 = 종전 식" 빨강', () => baitRed('offdiff'));
check('미끼 step — 바꾼 자리 1곳(화덕 세기 0.5 문턱): "작은 Δf → 작은 Δt" 빨강', () => baitRed('step'));
check('미끼 ratio1 — 바꾼 자리 1곳(맞바꿈 비 ρ 를 1 로): "ρ = 0.0896 · 굶는 마을은 식량이 이긴다" 빨강', () => baitRed('ratio1'));
console.log(`\n=== test-t1518-fuel-cold: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
