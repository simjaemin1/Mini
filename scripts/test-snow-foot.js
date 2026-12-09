// =============================================================================
// test-snow-foot.js — 눈 온 뒤 발길: 칸마다 다진 눈(서버 `server/snow-foot.js`) [T1686 2026-12-06 · S3]
// @bait 2
//
// 무엇을 재나(카드 T1686 할 일 2 · 3 · 4 — 서버 몫):
//   ① 식 — ρ(0) = ρ₀ · 걸음마다 ρ_c 로 이어 다가간다(단조 · 한 걸음 차 ≤ a · (ρ_c − ρ₀) · 계단 0) ·
//      ★[T1963 · 판정 122] 깊이 비 = ρ₀/ρ · (1 − b)ⁿ 이 문턱 없이 0 으로 간다(많이 밟힌 칸 = 흙 · 몇 번 = 흰 채 조금 얇음)
//   ② 새 눈 — 다짐 · 흩어짐이 새 눈 몫만큼 풀린다(칸 깊이 비 = (W · r(n) + ΔW) / (W + ΔW) · 0 으로 뚝 끊지 않는다 · 남은 물이 0 이면 다 새 눈) · 녹음만이면 n 그대로
//   ③ 셈 — 눈이 없는 땅의 걸음은 안 센다 · 같은 칸 안 걸음은 한 번(칸이 바뀔 때만) · 플레이어 · 몸 같은 문(`Roads.stampEntityPx` 걸이)
//   ④ 싣기 — 눈 없는 날 · 발길 0 상자 = 안 싣는다(+0 B) · 상자 = 한 칸 한 바이트(BOX_N) · 차례 = 클라와 같은 식
//   ⑤ 저장 · 재기동 — 눈이 있는 채 다시 떠도 길이 남는다(world_meta 한 행)
//   ⑥ 끔 = 종전 — 길 모듈의 걸이는 기본 null(존이 켬에서만 건다) · 존은 켬에서만 이 모듈을 싣는다
// ★미끼(@bait) — 새 눈이 오면 다짐을 0 으로 끊는 사본(바꾼 자리 1) → ② "풀리되 끊지 않는다" 줄 빨강
// 사용: node scripts/test-snow-foot.js
// =============================================================================
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010 에 붙지 않게
const path = require('path');
const fs = require('fs');
const os = require('os');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); return !!c; };

function fakeMod(W) {   // 날마다 물 mm · 녹음 · 쌓임을 표로(W[d] = 날 d 의 물 mm · melt · acc)
  return { at: (d) => W[d] ? W[d].w : 0, meltOf: (d) => W[d] ? W[d].melt : 0, accOf: (d) => W[d] ? W[d].acc : 0 };
}
function run(SF, label) {
  const out = {};
  // ① 식
  const F = SF.FOOT;
  let mono = true, maxStep = 0, prev = SF.rhoOf(0);
  for (let n = 1; n <= 400; n++) { const r = SF.rhoOf(n); if (!(r > prev)) mono = false; maxStep = Math.max(maxStep, r - prev); prev = r; }
  //   ★[T1963] 깊이 비: 1 에서 단조로 줄고 · 한 걸음 차 ≤ 1 − 0.865(첫 걸음 · 계단 0) · 몇 번(4) = 흰 채(> 0.5) · 많이(100) = 흙(< 0.02) · 끝없이 = 0 으로
  let rMono = true, rStep = 0, rPrev = SF.depthRatio(0);
  for (let n = 1; n <= 400; n++) { const r = SF.depthRatio(n); if (!(r < rPrev) || !(r > 0)) rMono = false; rStep = Math.max(rStep, rPrev - r); rPrev = r; }
  for (let n = 0; n < 50; n += 0.25) if (!(SF.depthRatio(n + 0.25) < SF.depthRatio(n))) rMono = false;   // 소수 n(새 눈 뒤)도 이어짐
  out.f1 = SF.rhoOf(0) === F.RHO0 && mono && maxStep <= F.A * (F.RHO_C - F.RHO0) + 1e-9 && SF.depthRatio(0) === 1 && rMono && rStep < 0.14 &&
    SF.depthRatio(4) > 0.5 && SF.depthRatio(100) < 0.02 && SF.depthRatio(1e4) < 1e-9 && Math.abs(SF.nOfRatio(SF.depthRatio(37.5)) - 37.5) < 1e-6;
  out.f1x = `ρ(0) ${SF.rhoOf(0)} · ρ(400) ${prev.toFixed(1)} · 한 걸음 차 위 끝 ${maxStep.toFixed(2)} kg/m³ · 깊이 비 0/4/10/30/100/∞ ${[0, 4, 10, 30, 100, 1e4].map((n) => SF.depthRatio(n).toFixed(3)).join(' / ')} · 비 한 걸음 차 위 끝 ${rStep.toFixed(3)}`;
  // ② 새 눈 · 녹음
  let day = 0, cm = 5;
  const W = { 0: { w: 10, melt: 0, acc: 0 }, 1: { w: 10, melt: 3, acc: 0 }, 2: { w: 7, melt: 0, acc: 4 }, 3: { w: 11, melt: 11, acc: 6 }, 4: { w: 6, melt: 6, acc: 0 } };
  const saved = {};
  const db = { upsertWorldMeta: (k, d) => { saved[k] = d; }, getWorldMeta: (k) => saved[k] ? { data: saved[k] } : null };
  const mk = () => SF.make({ zoneId: 'z', cellsW: 100, cellsH: 100, mod: fakeMod(W), day: () => day, cmNow: () => cm, db });
  const A = mk();
  for (let i = 0; i < 20; i++) A.step(5, 5);
  const ent = {}; for (let i = 0; i < 5; i++) A.stepEntityPx(ent, 6 * 32 + 3, 5 * 32 + i);   // 같은 칸 안 걸음 다섯 = 한 번
  A.stepEntityPx(ent, 7 * 32, 5 * 32);
  const n0 = A.nAt(5, 5);
  out.f3 = A.nAt(6, 5) === 1 && A.nAt(7, 5) === 1;
  out.f3x = `같은 칸 걸음 다섯 → ${A.nAt(6, 5)} · 옆 칸 ${A.nAt(7, 5)}`;
  day = 2; A.dayTick();   // 날 0 → 1(녹음 0 · 쌓임 0) · 1 → 2(녹음 3 · 쌓임 0)
  const nMelt = A.nAt(5, 5);
  day = 3; A.dayTick();   // 날 2: 남은 7 + 새 눈 4
  const nNew = A.nAt(5, 5), rExp = (7 * SF.depthRatio(nMelt) + 4) / (7 + 4);   // ★[T1963] 칸 깊이 비 = (남은 눈 · 다짐 · 흩어짐 + 새 눈) ÷ 풀밭
  out.f2 = nMelt === n0 && nNew > 0 && nNew < n0 && Math.abs(SF.depthRatio(nNew) - rExp) < 1e-6;
  out.f2x = `걸음 20 → n ${n0} · 녹음만 ${nMelt} · 새 눈(남은 7 mm + 4 mm) ${nNew.toFixed(3)}(깊이 비 ${SF.depthRatio(nNew).toFixed(4)} · 섞인 비 ${rExp.toFixed(4)})`;
  // 남은 물 0 + 새 눈 → 다 새 눈(n 0)
  day = 4; A.dayTick();   // 날 3: 남은 0 + 새 6
  out.f2b = A.nAt(5, 5) === 0;
  // ③ 눈 없는 땅
  cm = 0; const s0 = A.steps(); A.step(9, 9); out.f3b = A.steps() === s0 && A.nAt(9, 9) === 0; cm = 5;
  // ④ 싣기
  const B = mk(); day = 0;
  out.f4a = B.box(50, 50) === null;   // 발길 0
  B.step(50, 50); B.step(51, 50);
  const bx = B.box(50, 50); cm = 0; const bNo = B.box(50, 50); cm = 5;
  let idx = -1; SF.eachBox((dx, dy, i) => { if (dx === 1 && dy === 0) idx = i; });
  const raw = bx ? Buffer.from(bx.b, 'base64') : null;
  out.f4 = !!bx && bNo === null && raw.length === SF.BOX_N && raw[idx] === 1 && raw.reduce((a, b) => a + b, 0) === 2;
  out.f4x = `상자 ${SF.BOX_N}칸 = ${raw ? raw.length : '-'} B(base64 ${bx ? bx.b.length : '-'} 자) · 눈 없는 날 ${bNo === null ? '안 실음' : '실음'} · 발길 0 ${out.f4a ? '안 실음' : '실음'}`;
  // ⑤ 저장 · 재기동
  B.save(); const C = mk(); const nl = C.load();
  out.f5 = nl === 2 && C.nAt(51, 50) === 1;
  out.f5x = `다시 실은 칸 ${nl}`;
  return out;
}

console.log('=== 눈 발길(서버) — T1686 ===');
const SF = require(path.join(ROOT, 'server', 'snow-foot.js'));
const R = run(SF);
ok(R.f1, '① 식 — ρ(0) = ρ₀ · 걸음마다 ρ_c 로 이어 다가간다(단조 · 한 걸음 ≤ a(ρ_c − ρ₀)) · ★[T1963] 깊이 비가 문턱 없이 0 으로(몇 번 = 흰 채 · 많이 = 흙)', R.f1x);
ok(R.f2, '② 새 눈 — 다짐 · 흩어짐이 새 눈 몫만큼 풀린다(줄되 0 아님 · 섞인 깊이 비 그대로) · 녹음만이면 n 그대로', R.f2x);
ok(R.f2b, '② 남은 물 0 위 새 눈 = 다 새 눈(n 0)');
ok(R.f3, '③ 같은 칸 안 걸음은 한 번(칸이 바뀔 때만)', R.f3x);
ok(R.f3b, '③ 눈 없는 땅의 걸음은 안 센다');
ok(R.f4a && R.f4, '④ 싣기 — 한 칸 한 바이트 · 발길 0 상자 · 눈 없는 날 = 안 싣는다(+0 B)', R.f4x);
ok(R.f5, '⑤ 저장 · 재기동 — 눈이 있는 채 다시 떠도 발길이 남는다', R.f5x);
// ⑥ 끔 = 종전
const zsrc = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), rsrc = fs.readFileSync(path.join(ROOT, 'server', 'roads.js'), 'utf8');
ok(/const SnowFoot = T487_SNOW \? require\('\.\/snow-foot'\) : null;/.test(zsrc) && /let _stepHook = null;/.test(rsrc) && (zsrc.match(/setStepHook\(/g) || []).length === 1,
  '⑥ 끔 = 종전 — 존은 켬에서만 이 모듈을 싣고 길 걸이를 건다(걸이 기본 null)');
const Roads = require(path.join(ROOT, 'server', 'roads.js'));
{ let hit = 0; Roads.setStepHook(() => hit++); Roads.stampEntityPx({}, 64, 64); Roads.setStepHook(null); Roads.stampEntityPx({}, 96, 64);
  ok(hit === 1, '③ 발길 도장 `Roads.stampEntityPx` 가 걸이를 부른다(길 장부가 꺼져 있어도 · 걸이를 거두면 0)', `부름 ${hit}`); }
// ★미끼 — 새 눈이 다짐을 0 으로 끊는 사본
{
  const src = fs.readFileSync(path.join(ROOT, 'server', 'snow-foot.js'), 'utf8');
  const from = 'const n2 = nOfRatio((rem * depthRatio(n) + dW) / (rem + dW));';
  const n = src.split(from).length - 1;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't1686-bait-'));
  fs.mkdirSync(path.join(dir, 'server'));
  fs.writeFileSync(path.join(dir, 'server', 'snow-foot.js'), src.replace(from, 'const n2 = 0;').replace("require('./snow')", `require(${JSON.stringify(path.join(ROOT, 'server', 'snow.js'))})`));
  const B = run(require(path.join(dir, 'server', 'snow-foot.js')));
  ok(n === 1 && !B.f2 && R.f2, '★미끼 — 새 눈이 다짐을 0 으로 끊는 사본 → ② 줄 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 ${B.f2x}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
// ★[T1963] 미끼 — 흩어짐을 뺀 사본(b 0 = T1686 바닥 27 % 식) → ① "많이 밟힌 칸 = 흙" 줄 빨강
{
  const src = fs.readFileSync(path.join(ROOT, 'server', 'snow-foot.js'), 'utf8');
  const from = 'A: 0.045, B: 0.03,';
  const n = src.split(from).length - 1;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 't1963-bait-'));
  fs.mkdirSync(path.join(dir, 'server'));
  fs.writeFileSync(path.join(dir, 'server', 'snow-foot.js'), src.replace(from, 'A: 0.045, B: 0,').replace("require('./snow')", `require(${JSON.stringify(path.join(ROOT, 'server', 'snow.js'))})`));
  const B = run(require(path.join(dir, 'server', 'snow-foot.js')));
  ok(n === 1 && !B.f1 && R.f1, '★미끼 — 흩어짐을 뺀 사본(b 0 · 바닥 27 %) → ① 줄 빨강(정본 초록)', `바꾼 자리 ${n} · 사본 ${B.f1x}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`\n=== 눈 발길(서버): 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
