#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2072-k-tool-share.js — ⓚ₂ marg 가 더한 일꾼의 도구 묽힘을 읽게 `T2072_K_TOOL_SHARE` · 출생 쪽 그날 K `T2072_K_BIRTH_NOW`(둘 다 끔 기본) ===
//
// ★왜 [T2072 · T2067 고침 꼴 ㈏ · ㈎]
//   ⓚ₂ marg(`_t1763` 의 `_fl(m)`)는 빈 식량 자리에 m 명을 더할 때 밭 채움 곱(`t1783FieldMul` — 지금 일꾼의 도구 배수)을 그대로 써서,
//   더한 사람도 도구를 쥔다고 읽었다(T2067: 농촌18 날 50 marg 117 → 도구 바닥 뒤 날 70 14.6). 켜면 "도구 수 그대로 · 쓸 사람 m 늘어난" 몫으로 읽는다.
//
// ★★이 하네스가 지키는 것
//   ⓐ 끔(기본) = 종전: 손잡이 거짓 · 미설정 = '0' 같은 판 · 생산 줄 `toolBoostShared` 를 함수(`t2072ToolMix`)로 옮긴 것이 종전 글자(다섯 줄)와 30날 궤적 같음
//   ⓑ 단위: `t2072ToolMix`(도구 10 · 쓸 사람 10 · 석기 1.4 → 1.4 · 쓸 사람 40 → (10 × 1.4 + 30 × 0.25) ÷ 40 · 철 · 청동 먼저 · 쓸 사람 0 → 1) · `t2072Added`(도구 쓰는 일만 · 줄어든 일은 0)
//   ⓒ 켬 ㈏: 같은 마을(20명) 첫 날 marg K(`T1748_K_LAG` 의 prodRaw) — 석기 5 이면 켬 < 끔(맨손 몫만큼 줆) · 석기 1,000 이면 켬 = 끔(도구 넉넉)
//   ⓓ 켬 ㈎: 손잡이 참 · 30날 판이 돈다(사람 > 0) · 출생 쪽 곱 자리 한 곳
//   ⓔ 자리: 손잡이 읽기 둘 · ㈏ 줄 하나(`_farmC *= _t1777Mul` 바로 뒤) · ㈎ 자리 하나(`t1769ModF` 부름) · 생산 줄이 `t2072ToolMix` 를 부름 · 번들 · 랩 두 벌 인라인
//   ⓕ 미끼: ㈏ 줄을 뺀 v1 사본 → 석기 5 에서도 켬 = 끔 ⇒ ⓒ 빨강 · `t2072ToolMix` 맨손 배수를 0.5 로 바꾼 사본 → ⓐ 궤적 다름 ⇒ ⓐ 빨강
//
// 실행: node scripts/test-t2072-k-tool-share.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');

if (process.env.T2072_CHILD === '1') {
  const Module = require('module'); const _c = Module.prototype._compile;
  const MUT = process.env.T2072_MUT ? JSON.parse(process.env.T2072_MUT) : null;
  Module.prototype._compile = function (content, filename) {
    if (filename === SIM && MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const E = require(SIM);
  const out = { K: [E.T2072_K_TOOL_SHARE, E.T2072_K_BIRTH_NOW, E.T2072_K_GATE_NOW] };
  try {
    if (typeof E.t2072ToolMix === 'function') {
      out.mix = [E.t2072ToolMix({ tool: 10 }, 10, 1.4).tb, E.t2072ToolMix({ tool: 10 }, 40, 1.4).tb, E.t2072ToolMix({ tool: 10, iron_tool: 2, bronze_tool: 3 }, 20, 1.4).tb, E.t2072ToolMix({ tool: 10 }, 0, 1.4).tb];
      out.add = [E.t2072Added({ farmer: 13, fisher: 2, cook: 4 }, { farmer: 10, fisher: 3, cook: 1 }), E.t2072Added({ farmer: 10 }, { farmer: 10 })];
    }
    const v = E.createVillage({ name: '시험', initialPop: 20, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
    v.storage.tool = +process.env.T2072_TOOLS; v.storage.iron_tool = 0; v.storage.bronze_tool = 0;
    E.tickVillage(v, 100); const L = E.t1748Last ? E.t1748Last() : null; out.r1 = L && L.prodRaw; out.k1 = v._dpDebug && v._dpDebug.K;
    for (let d = 101; d < 130; d++) E.tickVillage(v, d);
    out.traj = [v.npcs.length, +(v.storage.food || 0).toFixed(6), +(v.housing || 0).toFixed(6), JSON.stringify(v.counts)];
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 300); }
  console.log = log; process.stdout.write(JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, extra) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (extra !== undefined && extra !== '' ? `  ${extra}` : '')); };
function child(env, tools, mut) {
  const e = Object.assign({}, process.env, { T2072_CHILD: '1', T1748_K_LAG: '1', T2072_TOOLS: String(tools), T1769_K_FOOD_MARG: '1', T1769_BIRTH_IN_K: '1', T1783_K_FIELD_FULL: '1' });
  for (const k of ['T2072_K_TOOL_SHARE', 'T2072_K_BIRTH_NOW', 'T2072_MUT']) delete e[k];
  Object.assign(e, env); if (mut) e.T2072_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch (er) { return { err: (r.stderr || '').slice(-300) }; }
}
const S = fs.readFileSync(SIM, 'utf8');
const cnt = (s, x) => s.split(x).length - 1;
const near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 1e-9;
const SHARE_LINE = "    if (T2072_K_TOOL_SHARE && _t1783 && JOBS.farmer.toolDependent) { const _ad = t2072Added(_cf, v.counts); if (_ad > 0) _farmC *= t2072ToolMix(v.storage, toolDeps + _ad, _stoneToolBoost).tb / toolBoostShared; }";
const PROD_NEW = "    const { tb: _tb, ni, nb, ns, nn } = t2072ToolMix(v.storage, toolDeps, _stoneToolBoost);";
const PROD_OLD = [
  '    const ni = Math.min(toolDeps, v.storage.iron_tool || 0);',
  '    const nb = Math.min(toolDeps - ni, v.storage.bronze_tool || 0);',
  '    const ns = Math.min(toolDeps - ni - nb, v.storage.tool || 0);',
  '    const nn = toolDeps - ni - nb - ns;',
  '    const _tb = (ni * 1.8 + nb * 1.4 + ns * _stoneToolBoost + nn * 0.25) / toolDeps;'].join('\n');
const BARE = '  return { tb: (ni * 1.8 + nb * 1.4 + ns * stoneQ + nn * 0.25) / deps, ni, nb, ns, nn };';

console.log('\nⓐ 끔(기본) = 종전');
const U = child({}, 5), Z = child({ T2072_K_TOOL_SHARE: '0', T2072_K_BIRTH_NOW: '0' }, 5);
ok(!U.err && U.K[0] === false && U.K[1] === false && Z.K[0] === false, 'ⓐ 손잡이 둘 거짓(미설정 · =0)', U.err || '');
ok(!!U.traj && JSON.stringify(U.traj) === JSON.stringify(Z.traj) && near(U.r1, Z.r1), 'ⓐ 미설정 = =0(30날 궤적 · 첫 날 marg)');
const OLD = child({}, 5, [PROD_NEW, PROD_OLD]);
ok(cnt(S, PROD_NEW) === 1 && !!OLD.traj && JSON.stringify(OLD.traj) === JSON.stringify(U.traj) && near(OLD.r1, U.r1), 'ⓐ 생산 줄을 종전 글자 다섯 줄로 되돌린 사본 = 지금(함수로 옮김 값 같음)', OLD.err || OLD.mutErr || '');

console.log('\nⓑ 단위');
ok(!!U.mix && near(U.mix[0], 1.4) && near(U.mix[1], (10 * 1.4 + 30 * 0.25) / 40) && near(U.mix[2], (2 * 1.8 + 3 * 1.4 + 10 * 1.4 + 5 * 0.25) / 20) && U.mix[3] === 1, 'ⓑ t2072ToolMix: 1.4 · 0.5375 · 철 · 청동 먼저 · 쓸 사람 0 → 1', JSON.stringify(U.mix));
ok(!!U.add && U.add[0] === 3 && U.add[1] === 0, 'ⓑ t2072Added: 도구 쓰는 일의 늘어난 몫만(농 +3 · 어 −1 은 0 · 요리 제외)', JSON.stringify(U.add));

console.log('\nⓒ 켬 ㈏ — 첫 날 marg K');
const ON5 = child({ T2072_K_TOOL_SHARE: '1' }, 5), ON1k = child({ T2072_K_TOOL_SHARE: '1' }, 1000), OFF1k = child({}, 1000);
ok(ON5.K && ON5.K[0] === true && ON5.r1 < U.r1 - 1e-6, 'ⓒ 석기 5 — 켬 marg < 끔 marg(더한 일꾼은 맨손)', `켬 ${ON5.r1} · 끔 ${U.r1}`);
ok(near(ON1k.r1, OFF1k.r1) && JSON.stringify(ON1k.traj) === JSON.stringify(OFF1k.traj), 'ⓒ 석기 1,000 — 켬 = 끔(도구 넉넉 · 30날 궤적까지)', `${ON1k.r1} · ${OFF1k.r1}`);

console.log('\nⓓ 켬 ㈎');
const BN = child({ T2072_K_TOOL_SHARE: '1', T2072_K_BIRTH_NOW: '1' }, 5);
ok(!BN.err && BN.K[1] === true && BN.traj && BN.traj[0] > 0, 'ⓓ 출생 쪽 그날 K 켬 — 30날 판이 돈다', BN.err || `사람 ${BN.traj && BN.traj[0]}`);

console.log('\nⓔ 자리');
ok(cnt(S, "process.env.T2072_K_TOOL_SHARE === '1'") === 1 && cnt(S, "process.env.T2072_K_BIRTH_NOW === '1'") === 1, 'ⓔ 손잡이 읽기 둘');
ok(cnt(S, SHARE_LINE) === 1 && S.indexOf(SHARE_LINE) - S.indexOf('    if (_MX || _t1783) _farmC *= _t1777Mul;') < 120 && S.indexOf(SHARE_LINE) > S.indexOf('    if (_MX || _t1783) _farmC *= _t1777Mul;'), 'ⓔ ㈏ 줄 하나(`_farmC *= _t1777Mul` 바로 뒤)');
ok(cnt(S, 't1769ModF(_s, _homeN, T2072_K_BIRTH_NOW ? Math.min(K, Math.max(POP_MIN, _prodKraw)) : K)') === 1, 'ⓔ ㈎ 자리 하나(출생 쪽 `t1769ModF`)');
ok(cnt(S, PROD_NEW) === 1 && cnt(S, 'toolBoostShared = _tb;') === 1, 'ⓔ 생산 줄이 `t2072ToolMix` 를 부름');
const BUN = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(cnt(BUN, SHARE_LINE) === 1 && cnt(BUN, PROD_NEW) === 1, 'ⓔ 번들이 같은 줄을 싣는다');
for (const lab of ['마을실험실.html', '전쟁실험실.html']) { const p = path.join(ROOT, 'lab', lab); const L = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; ok(cnt(L, SHARE_LINE) === 1 && cnt(L, PROD_NEW) === 1, `ⓔ 랩 ${lab} 인라인 = 번들`); }

console.log('\nⓖ T2076 계측 팔 `T2072_K_BIRTH_NOW=gate`(문 K 먹을 것 몫 = min(EMA, 그날 값))');
const GT = child({ T2072_K_TOOL_SHARE: '1', T2072_K_BIRTH_NOW: 'gate' }, 5);
ok(!GT.err && GT.K[1] === true && GT.K[2] === true && U.K[2] === false && BN.K[2] === false, 'ⓖ gate = 출생 쪽 그날 K 켬 + 문 K 켬 · 미설정 · =1 은 문 K 끔', GT.err || JSON.stringify([GT.K, U.K, BN.K]));
ok(cnt(S, "process.env.T2072_K_BIRTH_NOW === 'gate'") === 2 && cnt(S, '  const prodK = T2072_K_GATE_NOW ? Math.min(v._prodKema, Math.max(POP_MIN, _prodKraw)) : v._prodKema;') === 1, 'ⓖ gate 읽기 · prodK 줄 하나');
ok(!!GT.traj && GT.traj[0] > 0 && Number.isFinite(GT.k1) && Number.isFinite(BN.k1) && GT.k1 <= BN.k1 + 1e-9, 'ⓖ gate 30날 판이 돌고 첫 날 문 K ≤ =1 의 문 K', `gate ${GT.k1} · =1 ${BN.k1}`);

console.log('\nⓕ 미끼');
//   ★바꾼 자리 = 찾을 글자가 정본 파일에 있는 수(1 이 아니면 사본이 엉뚱한 줄을 바꾼다)
const nShare = cnt(S, SHARE_LINE), nBare = cnt(S, BARE);
const B1 = child({ T2072_K_TOOL_SHARE: '1' }, 5, [SHARE_LINE, '']);
ok(nShare === 1 && !!B1.K && B1.K[0] === true && near(B1.r1, U.r1), 'ⓕ 미끼 [자명 통과 금지] ㈏ 줄을 뺀 사본 — 석기 5 에서도 켬 = 끔 ⇒ ⓒ 빨강', `바꾼 자리 ${nShare} · 켬 ${B1.r1} · 끔 ${U.r1}`);
const B2 = child({}, 5, [BARE, BARE.replace('nn * 0.25', 'nn * 0.5')]);
ok(nBare === 1 && !!B2.traj && JSON.stringify(B2.traj) !== JSON.stringify(U.traj), 'ⓕ 미끼 [자명 통과 금지] 맨손 배수를 바꾼 `t2072ToolMix` 사본 — 끔 궤적이 달라짐 ⇒ ⓐ 빨강(생산 줄이 이 함수를 부른다)', `바꾼 자리 ${nBare}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
