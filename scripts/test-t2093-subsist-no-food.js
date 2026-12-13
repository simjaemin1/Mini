#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t2093-subsist-no-food.js — 식단이 먹는 칸은 자급 인출을 건너뛴다(T2093 · 손잡이 `T2093_SUBSIST_NO_FOOD=1` 켬 · 끔 기본) · 정본 모듈 · 자식 판 · 미끼 하나 =====
//
// ★왜 [T2081 봇] v2 `tickSubsistence` 가 특산 `contributes.subsistence` 로 저절로 선 칸(`meat_game` 0.035 · `smoked_meat` 0.04 …)과 손으로 단 `cooked_food` 0.05 를
//   사람당 날마다 **열량 없이** 뺐다 — 판 사냥 고기는 첫 마감에 사라졌고, 훈제 · 조리식은 식단이 먹는 것과 따로 또 빠졌다.
//   PM 결정 = 먹을 것은 먹은 만큼 열량 → 식단이 먹는 칸(`economy-sim.t2093DietEats` — `consumeFood` 갈래 그대로)은 인출을 건너뛴다(T1725 나무와 같은 꼴 · 새 수 0).
//   ① [상황] 끔 = 종전: 칸마다 사람 × 사람당 하루만큼 빠짐(식량 칸 · 아닌 칸 다)
//   ② 켬 = 식량 칸(조리식 · 훈제 · 연어 · 버섯 · 생곡) 인출 0 · 먹을 것이 아닌 칸(나무 · 돌 · 가죽 · 소금)은 종전 그대로 · `meat_game` 은 `T2081_GAME_EAT` 켬일 때만 건너뜀
//   ③ 켬 = 날마다 조리식을 넣는 마을 14날(정본 `consumeFood` · `tickSubsistence` · `tickDecay` 차례) — ★넣은 열량 = 먹은 + 남은 + 썩은 (끔 = 인출로 사라진 몫만큼 모자람)
// 미끼(MUT · 빨강이어야 한다 · 바꾼 자리): skip(v2 건너뛰는 줄이 없음 → ② ③)
// 실행: node scripts/test-t2093-subsist-no-food.js   (존 0 · DB 0 · 몇 초)
'use strict';
const path = require('path'), Module = require('module'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const MODE = process.env.T2093_TB_MODE || '';
const MUT_SWAP = { skip: ['economy-sim-v2.js', '    if (v1.T2093_SUBSIST_NO_FOOD && v1.t2093DietEats(v, r)) continue;', '    void 0;'] };
if (MODE) child(); else parent();

function child() {
  const MUT = process.env.T2093_MUTANT || '';
  if (MUT) {   // 메모리 안 글자 바꿈(정본 파일 무접촉)
    const [f, needle, rep] = MUT_SWAP[MUT];
    const orig = Module.prototype._compile;
    Module.prototype._compile = function (src, fn) { if (fn.endsWith(path.sep + f)) { if (src.indexOf(needle) < 0) throw new Error('미끼 바꾼 자리 못 찾음 ' + MUT); src = src.split(needle).join(rep); } return orig.call(this, src, fn); };
  }
  const E = require(path.join(ROOT, 'sim/economy-sim.js')), E2 = require(path.join(ROOT, 'sim/economy-sim-v2.js'));
  const S = E2.SUBSISTENCE_PER_NPC, DAY = 2450;
  const mkV = (n, st) => { const v = E.createVillage({ name: '시험마을', size: n }); for (const k of Object.keys(v.storage)) v.storage[k] = 0; Object.assign(v.storage, st); delete v._priceCache; return v; };
  const out = { on: !!E.T2093_SUBSIST_NO_FOOD, game: !!E.T2081_GAME_EAT, per: {} };
  const KS = ['cooked_food', 'smoked_meat', 'salmon', 'mushroom', 'wheat', 'meat_game', 'wood', 'stone', 'hide', 'salt'];
  { const st = {}; for (const k of KS) st[k] = 100; const v = mkV(20, st), N = v.npcs.length; E2.tickSubsistence(v, 1);
    for (const k of KS) out.per[k] = { took: +(100 - v.storage[k]).toFixed(6), want: +Math.min(100, N * (S[k] || 0)).toFixed(6), diet: E.t2093DietEats(v, k) }; }
  { const v = mkV(10, { food: 30 }), N = v.npcs.length; let dep = 0, eat = 0, rot = 0;
    for (let d = 1; d <= 14; d++) {
      v.storage.cooked_food = (v.storage.cooked_food || 0) + 15; dep += 15 * 1.12 * DAY;   // 조리식 15 단위(NPC 단위 1.12 하루치 · 사람 10 이 다 못 먹게 — 남는 몫에 인출이 닿는다)
      if ((v.storage.food || 0) < N) v.storage.food = 30;
      E.consumeFood(v, N); eat += ((v._foodEaten || {}).cooked_food || 0) * 1.12 * DAY;
      E2.tickSubsistence(v, d);
      const c1 = v.storage.cooked_food || 0; E2.tickDecay(v); rot += (c1 - (v.storage.cooked_food || 0)) * 1.12 * DAY;
    }
    out.flow = { dep, eat, rot, left: (v.storage.cooked_food || 0) * 1.12 * DAY };
  }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

function parent() {
  let pass = 0, fail = 0;
  const ok = (c, msg, ex) => { if (c) { pass++; console.log(`  ✓ ${msg}${ex != null ? '  ' + ex : ''}`); } else { fail++; console.log(`  ✗ ${msg}${ex != null ? '  ' + ex : ''}`); } };
  const run = (env) => {
    const E0 = Object.assign({}, process.env, { T2093_TB_MODE: '1', T2093_SUBSIST_NO_FOOD: '0', T2112_SUBSIST_NO_DUP: '0', T1725_WOOD_NEED: '0', T2081_GAME_EAT: '' }, env); for (const k of Object.keys(E0)) if (E0[k] === null) delete E0[k];   // ★[T2140] 켬 기본 — 끔 팔은 '0' · null = 미설정
    const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env: E0, encoding: 'utf8', maxBuffer: 1 << 26 });
    const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
    if (!line) { console.log(String(r.stderr || '').slice(-1500)); return null; }
    return JSON.parse(line.slice(2));
  };
  const FOOD = ['cooked_food', 'smoked_meat', 'salmon', 'mushroom', 'wheat'], NON = ['wood', 'stone', 'hide', 'salt'];
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const vSkip = (A) => !!A && FOOD.every((k) => A.per[k].took === 0 && A.per[k].diet) && NON.every((k) => near(A.per[k].took, A.per[k].want) && A.per[k].want > 0 && !A.per[k].diet);
  const rel = (a, b) => Math.abs(a - b) <= 1e-3 * Math.max(1, Math.abs(b));
  const vFlow = (A) => !!A && A.flow.eat > 0 && rel(A.flow.eat + A.flow.left + A.flow.rot, A.flow.dep);
  const sh = (A) => A && Object.entries(A.per).map(([k, x]) => `${k} ${x.took}`).join(' · ');
  console.log("[① 끔('0') — 종전 인출]");
  const O = run({});
  ok(O && !O.on, '손잡이 끔');
  ok(O && Object.values(O.per).every((x) => near(x.took, x.want) && x.want > 0), '칸마다 사람 × 사람당 하루만큼 빠짐(식량 칸도)', sh(O));
  ok(O && !vFlow(O) && O.flow.eat + O.flow.left + O.flow.rot < O.flow.dep * 0.99, '조리식 넣은 열량 > 먹은 + 남은 + 썩은(인출로 사라짐)', O && `넣은 ${Math.round(O.flow.dep)} · 먹은 ${Math.round(O.flow.eat)} · 남은 ${Math.round(O.flow.left)} · 썩은 ${Math.round(O.flow.rot)}`);
  console.log('[② 켬 — 식량 칸만 건너뜀]');
  const A = run({ T2093_SUBSIST_NO_FOOD: '1' });
  ok(A && A.on, '손잡이 켬');
  ok(vSkip(A), '식량 칸 인출 0 · 먹을 것이 아닌 칸은 종전 그대로', sh(A));
  ok(A && near(A.per.meat_game.took, A.per.meat_game.want) && !A.per.meat_game.diet, '`T2081_GAME_EAT` 끔이면 판 사냥 고기는 식단 밖 → 종전대로 빠짐', A && A.per.meat_game.took);
  const B = run({ T2093_SUBSIST_NO_FOOD: '1', T2081_GAME_EAT: '1' });
  ok(B && B.per.meat_game.took === 0 && B.per.meat_game.diet, '`T2081_GAME_EAT` 도 켜면 판 사냥 고기도 건너뜀', B && B.per.meat_game.took);
  const U = run({ T2093_SUBSIST_NO_FOOD: null });
  ok(U && U.on && vSkip(U), '[T2140] 미설정 = 켬(켬 기본)', sh(U));
  console.log('[③ 켬 — 날마다 조리식 넣는 마을 14날]');
  ok(vFlow(A), '넣은 열량 = 먹은 + 남은 + 썩은', A && `넣은 ${Math.round(A.flow.dep)} · 먹은 ${Math.round(A.flow.eat)} · 남은 ${Math.round(A.flow.left)} · 썩은 ${Math.round(A.flow.rot)}`);
  console.log('[미끼 — 빨강이어야 한다]');
  const M = run({ T2093_SUBSIST_NO_FOOD: '1', T2093_MUTANT: 'skip' });
  ok(M && !vSkip(M) && !vFlow(M), '미끼 skip(건너뛰는 줄 없음) — ② ③ 이 문다(바꾼 자리 economy-sim-v2.js tickSubsistence)', sh(M));
  console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
