#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2112-subsist-no-dup.js — 두 번 잡히던 살림 몫 여섯은 자급 인출을 건너뛴다(T2112 · 손잡이 `T2112_SUBSIST_NO_DUP` · 끔 기본) · 정본 모듈 · 자식 판 · 미끼 하나 =====
//
// ★왜 [T2107 전수 표 · 정본 1020:400] v2 `tickSubsistence` 가 옷감 넷(hide · leather · fur · hemp) · 소금 · 도구를 사람당 날마다 뺐다 —
//   같은 쓰임이 실제 길(재봉 → 옷 닳음 · T17 소금 먹음 · 연장 닳음 · 삭음)로 이미 나가므로 두 번 잡혔다(만든 합의 11 ~ 50 %).
//   ① [상황] 끔 = 종전: 칸마다 사람 × 사람당 하루만큼 빠짐(여섯 · 다른 칸 다)
//   ② 켬('1') = 여섯 인출 0 · 돌 · 나무 · 꿀(㉡ — 이 카드 밖)은 종전 그대로 · 목표(`_targetV2`)는 끔과 같은 수(살림 몫을 수요로 그대로 읽음)
//   ③ 갈래 인자('tool' · 'cloth' · 'salt') = 그 갈래만 건너뜀
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): skip(v2 건너뛰는 줄이 없음 → ② ③)
// 실행: node scripts/test-t2112-subsist-no-dup.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2112_TB_MODE || '';
const MUT_SWAP = { skip: ['economy-sim-v2.js', '    if (T2112_SUBSIST_NO_DUP !== null && T2112_SUBSIST_NO_DUP.has(r)) continue;', '    void 0;'] };
const SIX = ['hide', 'leather', 'fur', 'hemp', 'salt', 'tool'], KEEP = ['stone', 'wood', 'honey'];
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2112_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const E = require(path.join(ROOT, 'sim/economy-sim.js')), E2 = require(path.join(ROOT, 'sim/economy-sim-v2.js'));
  const S = E2.SUBSISTENCE_PER_NPC;
  const v = E.createVillage({ name: '시험마을', size: 20 }); for (const k of Object.keys(v.storage)) v.storage[k] = 0; delete v._priceCache;
  for (const k of SIX.concat(KEEP)) v.storage[k] = 100;
  const N = v.npcs.length, ctx = E2._targetCtxV2(v), tg = {};
  for (const k of SIX) tg[k] = +E2._targetV2(v, k, ctx).target;
  E2.tickSubsistence(v, 1);
  const per = {}; for (const k of SIX.concat(KEEP)) per[k] = { took: +(100 - v.storage[k]).toFixed(6), want: +Math.min(100, N * (S[k] || 0)).toFixed(6) };
  process.stdout.write('@@' + JSON.stringify({ on: E2.T2112_SUBSIST_NO_DUP ? [...E2.T2112_SUBSIST_NO_DUP].sort() : null, per, tg }) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    const E0 = Object.assign({}, process.env, { T2112_TB_MODE: '1', T2112_SUBSIST_NO_DUP: '0', T2093_SUBSIST_NO_FOOD: '0', T1725_WOOD_NEED: '0' }, env); for (const k of Object.keys(E0)) if (E0[k] === null) delete E0[k];   // ★[T2140] 켬 기본 — 끔 팔은 '0' · null = 미설정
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
  ok(O && O.on === null, '손잡이 끔(null)');
  ok(took(O, SIX.concat(KEEP)), '칸마다 사람 × 사람당 하루만큼 빠짐(여섯 · 돌 · 나무 · 꿀)', sh(O));
  const U = run({ T2112_SUBSIST_NO_DUP: null });
  ok(U && JSON.stringify(U.on) === JSON.stringify(SIX.slice().sort()) && zero(U, SIX), '[T2140] 미설정 = 켬(여섯 다 · 켬 기본)', sh(U));
  console.log("[② 켬('1') — 여섯만 건너뜀 · 목표 그대로]");
  const A = run({ T2112_SUBSIST_NO_DUP: '1' });
  ok(A && JSON.stringify(A.on) === JSON.stringify(SIX.slice().sort()), '손잡이 켬 = 여섯', A && A.on);
  ok(zero(A, SIX), '여섯 인출 0', sh(A));
  ok(took(A, KEEP), '돌 · 나무 · 꿀은 종전 그대로(㉡ 밖)');
  ok(O && A && SIX.every((k) => O.tg[k] === A.tg[k] && O.tg[k] > 0), '목표(_targetV2)는 끔과 같은 수', A && SIX.map((k) => `${k} ${A.tg[k].toFixed(2)}`).join(' · '));
  console.log('[③ 갈래 인자]');
  const T = run({ T2112_SUBSIST_NO_DUP: 'tool' }), C = run({ T2112_SUBSIST_NO_DUP: 'cloth' }), L = run({ T2112_SUBSIST_NO_DUP: 'salt' });
  ok(zero(T, ['tool']) && took(T, ['hide', 'leather', 'fur', 'hemp', 'salt']), "'tool' = 도구만", sh(T));
  ok(zero(C, ['hide', 'leather', 'fur', 'hemp']) && took(C, ['salt', 'tool']), "'cloth' = 옷감 넷만", sh(C));
  ok(zero(L, ['salt']) && took(L, ['hide', 'leather', 'fur', 'hemp', 'tool']), "'salt' = 소금만", sh(L));
  console.log('[미끼 — 빨강이어야 한다]');
  const M = run({ T2112_SUBSIST_NO_DUP: '1', T2112_MUTANT: 'skip' });
  ok(M && !zero(M, SIX), '미끼 skip(건너뛰는 줄 없음) — ② 가 문다(바꾼 자리 economy-sim-v2.js tickSubsistence)', sh(M));
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
