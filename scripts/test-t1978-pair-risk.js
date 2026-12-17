#!/usr/bin/env node
// @regress unit
// @bait 3
'use strict';
// T1978 — 마을이 길의 도적 위험을 "그 짝에서 실제로 털린 일"(짝 장부)로 읽는다 · 손잡이 `T1978_PAIR_RISK`(끔 기본 · =1 안 털린 짝 0 · =2 떠나는 마을 위험 기억 바탕).
//   ⓐ 끔(미설정 · `0` · banana) = 같은 답 · 훅 설치 0 · 소굴 원 읽기 그대로(길목 표 짝 0.6 · 원 가점 0.15)
//   ⓑ 끔 = 옛 코드 글자: 제품 두 파일에서 T1978 줄을 걷어 내면 T1978 앞 가지(2dd237ecc · main 7df3f4e16 합침) 글자와 같다
//   ⓒ =1: 털린 짝만 손실이 오르고(그 짝 위험 기억 r = 마을 `_banditRisk` 피해 줄 +0.15) 곁 짝(같은 단이 길목 표에 있는 짝 포함)은 바탕 그대로
//   ⓓ 두 끝이 같은 장부(A 의 캐러밴 털림 · B 의 캐러밴 털림이 한 줄에 쌓이고 A→B · B→A 가 같은 값)
//   ⓔ 삭음 = 마을 기억 삭음 줄(×0.985) · `daily` 에서 부름
//   ⓕ =2: 안 털린 짝은 떠나는 마을의 `_banditRisk` 를 바탕으로(곁 짝이 오름 · 맞은편 마을 쪽은 그 마을 기억)
//   ⓖ 랩(훅 없는 세계 · 단 없음) 값 = 켬 · 끔 같음 · 브라우저 엔진 묶음에 설치 줄 없음
//   미끼 둘(바꾼 자리): 털림 장부 줄을 지운 bandits 사본 → ⓒ 빨강 · econ 의 짝 장부 읽기 줄을 지운 사본 → ⓒ 빨강.
//   ⓗ [T1987 덧] 짝 장부가 도적 저장 줄(T1544 칸)에 실려 죽었다 뜬 세계에서 같은 짝 위험 · 끔 = 칸 없음 · 미끼: 되살림 줄을 지운 사본 → ⓗ 빨강.
const assert = require('assert'), cp = require('child_process'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
function check(name, fn) { fn(); console.log('✓ ' + name); }
function run(flag, bait = '') {
  const env = { ...process.env, T1978_BAIT: bait, T1978_SOURCE_REF: '' };
  if (flag === undefined) delete env.T1978_PAIR_RISK; else env.T1978_PAIR_RISK = flag;
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 't1978-pair-child.cjs')], { env, encoding: 'utf8', timeout: 60000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr);
  const line = r.stdout.split('\n').find((l) => l.startsWith('T1978JSON '));
  assert(line, 'child output'); return JSON.parse(line.slice(10));
}
const off = run('0'), on1 = run('1'), on2 = run('2');
const BASE = off.before.AD;   // 길목 표에 없는 짝 = 바탕(RAID_BASE + 거리 항)
function onlyRaided(r) {
  assert(r.after1.AB > BASE, 'raided pair loss must rise');
  assert.strictEqual(r.after1.AB, Math.max(BASE, 0.15), 'raided pair = max(base, 0.15)');
  assert.strictEqual(r.after1.AC, BASE, 'side pair stays at base');
}
check('ⓐ 끔(0 · banana) = 같은 답 · 설치 0 · 원 읽기 그대로 · ★[T2027] 미설정 = 켬 1 과 같은 답', () => {
  for (const f of ['banana']) assert.deepStrictEqual(run(f), off);
  assert.deepStrictEqual(run(undefined), on1);   // [T2027] 도적 묶음 켬 기본 — 미설정은 이제 =1
  assert.strictEqual(off.installed, false); assert.deepStrictEqual(off.ledger, []);
  assert.strictEqual(off.before.AB, 0.6); assert.strictEqual(off.before.AC, 0.6); assert.strictEqual(off.before.route, 0.15);
  assert.deepStrictEqual(off.after2Leg.AC, 0.6);
});
check('ⓑ 끔 = 옛 코드 글자(T1978 줄을 걷으면 T1978 앞 가지 글자와 같다 · ★[T2027] 켬 기본 머리 줄과 묶음 일곱 손잡이 줄은 견주기에서 뺀다)', () => {
  const REF = '2dd237ecc';   // 이 가지의 T1978 앞(main 7df3f4e16 을 합친 자리)
  const strip = (s) => s.split('\n').filter((l) => !/T1978|_t1978/.test(l) && !/\[T2027|\[T2077|\[T2093\] 켬 = |_t2027Env|^const (T1404_DEN_ROUTE|T1404_GANG_FORAGE|T1404_GANG_SIZE|T1404_RAID_LURK|T1431_RAID_BATTLE|T1460_DEN_LAND|T1469_DEN_MOVE) = /.test(l) && !/\[T1551\] day \$\{_d\} 길목 표/.test(l)).join('\n');   // ★[T1992] land1127(길 규칙) 이 그 뒤에 바꾼 길목 표 로그 두 줄은 견주기에서 뺀다(T1978 무관)
  for (const rel of ['server/bandits.js', 'sim/economy-sim-v2.js']) {
    const now = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    let cut = now.replace(/\/\/ ★★\[T1978 [\s\S]*?\nconst T1978_PAIR_RISK[^\n]*\n/, '').replace(/\/\/ ★★\[T1978 [\s\S]*?\n\}\n(?=function _legRiskV2)/, '');
    cut = cut.replace(', t2077: gangs.filter(g=>g._t1404M).map(g=>[g,g._t1404M])', '');   // ★[T2077 · 2026-12-12] 원자 저장의 단 통행 기억 칸(되살림 줄은 위 strip 의 `[T2077` 로 빠진다)
    cut = cut.replace(/module\.exports = \{ tickSubsistence,   \/\/ ★\[T2093\][^\n]*\n/, 'module.exports = {\n');   // ★[T2093 · land1145] 자급 인출 손잡이 두 줄(당김 건너뜀 줄은 위 strip · 내보내기 머리는 여기서 종전 글자로)
    cut = cut.replace(/\/\/ ★★\[T2112 [\s\S]*?\n\}\)\(\);\n/, '').split('\n').filter((l) => !/T2112_SUBSIST_NO_DUP/.test(l)).join('\n');   // ★[T2112 · 2026-12-12] 두 번 잡히던 살림 몫 손잡이(머리 묶음 · 건너뜀 줄 · 내보내기 줄)
    cut = cut.replace(/function _t1725Subs\(v, r, subs\) \{ if \(v1\.T2177_WOOD_AHEAD[^\n]*\n  return _t1725Subs0\(v, r, subs\); \}\nfunction _t1725Subs0\(/, 'function _t1725Subs(').split('\n').filter((l) => !/★\[T2179\]/.test(l)).join('\n');   // ★[T2179 · 2026-12-13] 나무 미리 읽기 손잡이(끔 기본) — 목표 갈래 겹 · 마을 몸통 한 줄
    cut = cut.replace(/function _t1978Hit[\s\S]*?\n\}\nfunction _t1978Decay[\s\S]*?\n\}\n/, '');
    cut = cut.replace(/  if \(T1978_PAIR_RISK\) world\.banditPairRisk = [\s\S]*?\n  \};\n/, '');
    cut = cut.replace(' if (T1978_PAIR_RISK) S.t1978 = new Map();', '').replace(/module\.exports = \{ t1978: [^\n]*?pairs: \(\) => S\.pairs \}, /, 'module.exports = { ');
    //   ★[T2095 · S9] econ 쪽은 T1625(들은 것만 안다 · T2052 합침)가 귀환 짐 고르기 고리를 다시 짜(`_departRetSideBV2(b, r, _k)` 로 `_k` 를 꿴 줄 · 파는 마을 값 `_bP`)
    //     T1978 앞 글자(REF)와 줄 단위로 견줄 수 없다 → econ 은 "T1978 이 표지 단 자리에만 있다"(걷은 글자에 T1978 낱말 0 · 머리 덩이가 있었고 걷힘)로 본다. 도적 쪽은 종전대로 REF 글자 견줌.
    if (rel === 'sim/economy-sim-v2.js') {
      const rest = strip(cut);
      assert.ok(!/T1978|_t1978|banditPairRisk/.test(rest), rel + ' — 걷은 글자에 T1978 낱말이 남음');
      assert.ok(now.length - cut.length > 0 && /\/\/ ★★\[T1978 /.test(now) && !/\/\/ ★★\[T1978 /.test(cut), rel + ' — T1978 머리 덩이를 걷지 못함');
      continue;
    }
    let old = cp.execFileSync('git', ['show', `${REF}:${rel}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 });
    // ★[T2038] 가지째 착지(batch/bronze-chain-why-1206)에는 T1978 뒤의 T1995 · T2000(연장 쓰는 값 바닥 · 끔 기본) v2 줄이 있다 — T1978 무관이라 견주기 전에 걷는다.
    //   T1995 줄이 없는 main 에서는 아무것도 안 걷는다(각 걷기는 그 글자가 있을 때만 · 있으면 꼭 한 번 맞아야 함).
    if (rel === 'sim/economy-sim-v2.js' && /T1995_TOOL_USE_FLOOR/.test(cut)) {
      const cut1995 = (re, s) => { const m = s.match(re); assert(m, 'T1995 걷기 자리 못 찾음: ' + re); return s.replace(re, ''); };
      cut = cut1995(/\/\/ ★★\[T1995 [\s\S]*?\nfunction _t1995Px[\s\S]*?\n\}\n/, cut);   // 머리 주석 · 손잡이 · _t1995Floor · t1995SellPx · _t1995Px
      cut = cut1995(/\/\/ ★\[T1995\] 바닥 X 를 건 곡선[\s\S]*?\nfunction _t1995Buy[\s\S]*?\n\}\n/, cut);
      // T1995 가 `_impactBuyV2` 의 s1 닫힌형을 `_impactSolveS1` 로 뽑았다 — 함수 몸이 옛 줄과 같은지 보고(글자 그대로) 옛 쪽을 한 줄 부름으로 맞춘다.
      const fn = cut.match(/\/\/ 예산 C 로 s0 에서 파고들어 닿는 재고 s1[^\n]*\nfunction _impactSolveS1\(P, S, s0, budget\) \{\n([\s\S]*?)\n\}\n/);
      assert(fn, '_impactSolveS1 자리'); cut = cut.replace(fn[0], '');
      const oldRe = /  const Ft = F0 - budget;\n  let s1;\n  if \(Ft <= 0\) s1 = 0;\n([\s\S]*?)\n  \} else s1 = S\.sHi \+ \(Ft - _impactF\(P, S, S\.sHi\)\) \/ S\.pHi;\n/;
      const om = old.match(oldRe); assert(om, '옛 s1 닫힌형 자리');
      const norm = (s) => s.replace(/\b(return|s1 =) /g, '').replace(/^\s+|\s+$/gm, '').replace(/;$/gm, '').replace(/\belse /g, '');
      const body = fn[1].replace(/^  const Ft = _impactF\(P, S, s0\) - budget;\n  if \(Ft <= 0\) return 0;\n/, '');
      assert.strictEqual(norm(body), norm(om[1] + '\n  } else s1 = S.sHi + (Ft - _impactF(P, S, S.sHi)) / S.pHi;').replace(/\n\} /g, '\n}\n'), '_impactSolveS1 몸 = 옛 닫힌형');
      old = old.replace(oldRe, '  const s1 = _impactSolveS1(P, S, s0, budget);\n');
    }
    const strip2 = (s) => strip(s).split('\n').filter((l) => !/T1995|_t1995/.test(l)).join('\n');
    assert.strictEqual(strip2(cut), strip2(old), rel);
  }
});
check('ⓒ =1 털린 짝만 오름 · 곁 짝은 바탕', () => { onlyRaided(on1); assert.strictEqual(on1.before.AB, BASE); assert.strictEqual(on1.before.route, 0); assert.strictEqual(on1.after2Leg.AD, BASE); });
check('ⓓ 두 끝이 같은 장부', () => {
  assert.deepStrictEqual(on1.ledger, [['A마을|B마을', 0.15, 1, 10]]);
  assert.strictEqual(on1.after2[0][2], 2); assert.strictEqual(on1.after2Leg.AB, on1.after2Leg.BA);
  assert(Math.abs(on1.after2[0][1] - (0.15 * 0.985 + 0.15)) < 1e-4);
});
check('ⓔ 삭음 = 마을 기억 삭음 줄 · daily 에서 부름', () => {
  assert(Math.abs(on1.decay1[0][1] - 0.15 * 0.985) < 1e-4);
  const src = fs.readFileSync(path.join(ROOT, 'server/bandits.js'), 'utf8');
  const daily = src.slice(src.indexOf('function daily(day)'), src.indexOf('function daily(day)') + 20000);
  assert(/if \(T1978_PAIR_RISK\) _t1978Decay\(\);/.test(daily), 'decay is called in daily');
});
check('ⓕ =2 안 털린 짝은 떠나는 마을 기억 바탕', () => {
  assert.strictEqual(on2.after1.AB, Math.max(BASE, 0.15));
  assert.strictEqual(on2.after1.AC, Math.max(BASE, on2.after1.riskA)); assert.strictEqual(on2.after1.CA, BASE);
  assert.strictEqual(on2.after2Leg.AC, Math.max(BASE, on2.after2Leg.riskA));
});
check('ⓖ 랩 값 무변 · 엔진 묶음에 설치 줄 없음', () => {
  assert.strictEqual(on1.lab.AB, off.lab.AB); assert.strictEqual(on2.lab.AB, off.lab.AB); assert.strictEqual(off.lab.AB, BASE);
  const bundle = fs.readFileSync(path.join(ROOT, 'sim/economy-engine.browser.js'), 'utf8');
  assert(bundle.includes('function _t1978Loss('), 'bundle carries the econ read');
  assert(!/world\.banditPairRisk\s*=/.test(bundle), 'lab never installs the pair ledger');
});
check('미끼 · 바꾼 자리: 털림 장부 줄을 지운 bandits 사본 = ⓒ 빨강', () => assert.throws(() => onlyRaided(run('1', 'nohit')), assert.AssertionError));
check('미끼 · 바꾼 자리: econ 짝 장부 읽기 줄을 지운 사본 = ⓒ 빨강', () => assert.throws(() => onlyRaided(run('1', 'noread')), assert.AssertionError));
// ★[T1987 덧] 짝 장부를 도적 저장 줄(T1544 칸)에 — 죽었다 뜬 세계(저장 줄 → 빈 장부 → 되살림)에서 짝 위험이 같다 · 끔은 칸 없음
function reloadSame(r) {
  assert(r.reload.mid.leg.AB < r.reload.before.leg.AB, 'reload: emptied ledger drops the raided pair (the probe sees the ledger)');
  assert.deepStrictEqual(r.reload.after.ledger, r.reload.before.ledger, 'reload: ledger');
  assert.deepStrictEqual(r.reload.after.leg, r.reload.before.leg, 'reload: pair risk');
}
check('ⓗ [T1987 덧] =1 · =2 죽었다 뜬 세계 = 같은 짝 장부 · 같은 짝 위험(T1544 저장 줄 `t1544.t1978`) · 끔 = 저장 줄에 칸 없음', () => {
  for (const r of [on1, on2]) { reloadSame(r); assert(JSON.parse(r.reload.data).t1544.t1978.length === 1); }
  assert(!/t1978/.test(off.reload.data), 'off: no slot'); assert.deepStrictEqual(off.reload.after, off.reload.before);
});
check('미끼 · 바꾼 자리: 저장 줄의 짝 장부 되살림 줄을 지운 bandits 사본 = ⓗ 빨강', () => assert.throws(() => reloadSame(run('1', 'noload')), (e) => e instanceof assert.AssertionError && /reload: ledger/.test(e.message)));
console.log('T1978 pair risk: all green');
