#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2203-subsist-no-wood.js — 자급 걸음의 나무 당김(사람 × 0.05)만 건너뛴다(T2203 · 손잡이 `T2203_SUBSIST_NO_WOOD`) · 정본 모듈 · 자식 판 · 미끼 하나
//
// ★왜 [T2191 글자 표] v2 `tickSubsistence` 가 날마다 곳간 나무에서 사람 × 0.05 를 뺀다 — 사람이 때는 나무는 v1 연료 단계가 이미 빼고 `_cons` 에 적는다.
//   둘째 몫은 화덕 · 추위 · 건강에 득이 없는 두 번 빼기(서버 1020 400날 곳간 셈 밖 나무의 68 % · T2179 덧).
//   ① [상황] 끔('0') = 종전: 나무 · 돌 · 꿀이 사람 × 사람당 하루만큼 빠짐
//   ② 켬('1') = 나무 인출 0 · 돌 · 꿀은 종전 · 나무 목표(`_targetV2`)는 끔과 같은 수(가장 작은 고침 — 목표는 안 건드림)
//   ③ `T1725_WOOD_NEED=1` 이 함께 켜지면 그쪽 그대로(나무 인출 0)
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): skip(v2 건너뛰는 줄이 없음 → ②)
// 실행: node scripts/test-t2203-subsist-no-wood.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2203_TB_MODE || '';
const MUT_SWAP = { skip: ['economy-sim-v2.js', "    if (r === 'wood' && T2203_SUBSIST_NO_WOOD) continue;", '    void 0;'] };
const KS = ['wood', 'stone', 'honey'];
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2203_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const E = require(path.join(ROOT, 'sim/economy-sim.js')), E2 = require(path.join(ROOT, 'sim/economy-sim-v2.js'));
  const S = E2.SUBSISTENCE_PER_NPC;
  const v = E.createVillage({ name: '시험마을', size: 20 }); for (const k of Object.keys(v.storage)) v.storage[k] = 0; delete v._priceCache;
  for (const k of KS) v.storage[k] = 100;
  const N = v.npcs.length, ctx = E2._targetCtxV2(v);
  const tg = +E2._targetV2(v, 'wood', ctx).target;
  E2.tickSubsistence(v, 1);
  const per = {}; for (const k of KS) per[k] = { took: +(100 - v.storage[k]).toFixed(6), want: +Math.min(100, N * (S[k] || 0)).toFixed(6) };
  process.stdout.write('@@' + JSON.stringify({ on: !!E2.T2203_SUBSIST_NO_WOOD, per, tg }) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    const E0 = Object.assign({}, process.env, { T2203_TB_MODE: '1', T2203_SUBSIST_NO_WOOD: '0', T1725_WOOD_NEED: '0' }, env); for (const k of Object.keys(E0)) if (E0[k] === null) delete E0[k];
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: E0, encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log(String(r.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const took = (A, ks) => !!A && ks.every((k) => near(A.per[k].took, A.per[k].want) && A.per[k].want > 0);
  const zero = (A, ks) => !!A && ks.every((k) => A.per[k].took === 0);
  const sh = (A) => A && Object.entries(A.per).map(([k, x]) => `${k} ${x.took}`).join(' · ');
  console.log("[① 끔('0') — 종전 인출]");
  const O = run({});
  ok(O && O.on === false, '손잡이 끔');
  ok(took(O, KS), '나무 · 돌 · 꿀이 사람 × 사람당 하루만큼 빠짐', sh(O));
  console.log("[② 켬('1') — 나무만 건너뜀 · 목표 그대로]");
  const A = run({ T2203_SUBSIST_NO_WOOD: '1' });
  ok(A && A.on === true, '손잡이 켬');
  ok(zero(A, ['wood']), '나무 인출 0', sh(A));
  ok(took(A, ['stone', 'honey']), '돌 · 꿀은 종전 그대로');
  ok(O && A && O.tg === A.tg && O.tg > 0, '나무 목표(_targetV2)는 끔과 같은 수', A && A.tg.toFixed(3));
  console.log('[③ T1725 와 함께]');
  const B = run({ T2203_SUBSIST_NO_WOOD: '1', T1725_WOOD_NEED: '1' }), C = run({ T1725_WOOD_NEED: '1' });
  ok(zero(B, ['wood']) && zero(C, ['wood']) && B.tg === C.tg, 'T1725 켬이면 그쪽 그대로(나무 인출 0 · 목표 같음)', B && `${B.tg.toFixed(3)} ↔ ${C && C.tg.toFixed(3)}`);
  const D = run({ T1725_WOOD_NEED: null });
  ok(zero(D, ['wood']) && took(D, ['stone', 'honey']), '[T2203 켬 커밋] T1725 미설정 = 켬(켬 기본 · 나무 인출 0 · 되돌림 \'0\')', sh(D));
  console.log('[미끼 — 빨강이어야 한다]');
  const M = run({ T2203_SUBSIST_NO_WOOD: '1', T2203_MUTANT: 'skip' });
  ok(M && !zero(M, ['wood']), '미끼 skip(건너뛰는 줄 없음) — ② 가 문다(바꾼 자리 economy-sim-v2.js tickSubsistence)', sh(M));
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
