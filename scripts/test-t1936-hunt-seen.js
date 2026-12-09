#!/usr/bin/env node
// @regress
// @bait 6
'use strict';
// === scripts/test-t1936-hunt-seen.js — T1936 사냥꾼은 잡히는 만큼만 나간다(켬 기본(T1955 · 되돌림 `=0`) `T1936_HUNT_SEEN` · 사냥 실물 `T1195_HUNT_REAL=1` 세계) ===
//   마을: 사냥 땅 무게가 가장 큼(game 2.5 × 0.7 > 비옥 0.3 × 1.5 · 물 0.2 × 1.2) · 행위 호스트 묶음(`bindProductionActs` — `huntActOn` 참).
//   서버가 싣는 칸 `v._t1936Game`(무리터 몸에서 읽은 사냥 땅 무게)을 0(짐승 0) · 2.5(짐승이 돌아옴)로 둔다.
//   ① 끔 — 네 줄(실현 배분 후보 · 실현 고기 0 폴백 · 기근 블록 · 강제 전환 · 무기 없는 전사) 모두 사냥꾼(종전 — `land.game` 만) · 칸을 둬도 같은 답.
//   ② 켬 · 짐승 0 — 다섯 자리 모두 사냥꾼을 안 뽑음.
//   ③ 켬 · 짐승이 돌아옴(2.5) — 다시 사냥꾼(실현 고기가 있으면 실현 배분도 사냥꾼).
//   ④ 켬 · 사냥꾼이 나갔는데 실제 고기 0 — 땅 무게가 커도 사냥꾼 아님(폴백 안 감).
//   ⑥ [T1949] 켬 · 사냥꾼 둘 · 실제 고기 0 — 전환 문이 옮길 사람으로 사냥꾼을 고른다(떠날 값 0) · 끔 = 사냥꾼 아닌 사람.
//   미끼 셋(제품 한 곳씩 · 판마다 자식 프로세스):
//     leave    떠날 값의 "실현 고기 0 = 0" 줄을 뺀 사본(땅 무게만 갈아 끼움) → ⑥ 빨강
//     fallback 실현 고기 0 자리의 켬 줄을 뺀 사본(종전 땅 식 폴백) → ④ 빨강
//     offdiff  끔에서도 켜진 사본(손잡이를 늘 켬)                  → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  fallback: { file: 'sim/economy-sim.js', from: "if (!any && job === 'hunter' && t1936On(v)) { out.push([job, 0]); continue; }", to: "" },
  offdiff: { file: 'sim/economy-sim.js', from: "process.env.T1936_HUNT_SEEN !== '0');", to: "true);" },
  leave: { file: 'sim/economy-sim.js', from: "const e = v._allocEma; if (!(e && e.meat > 0)) return 0;", to: "const e = v._allocEma || {};" },   // ★[T1994] 칸 선언은 남김(food 줄이 e 를 읽는다)
  t1973window: { file: 'sim/economy-sim.js', from: "if (T1973_HUNT_EMPTY === 'window' && typeof v._t1973Empty === 'number' && v._t1973Empty >= _t1973Win(v)) return 0;", to: "" },
  t1986food: { file: 'sim/economy-sim.js', from: "T1973_HUNT_EMPTY === 'food' ? storageFoodPer(v, 'meat') * (typeof w === 'function' ? w('food') : 1) : ", to: "" },
  t1973real: { file: 'sim/economy-sim.js', from: "if (h >= 1) return Math.min(r, e.meat / h * (T1973_HUNT_EMPTY", to: "if (false) return Math.min(r, e.meat / h * (T1973_HUNT_EMPTY" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T1936_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1936_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const E = require('../sim/economy-sim');
  const mk = (g, food, jobs) => {
    const world = { day: 70, picker: 'rational', villages: [] };
    const v = E.createVillage({ name: 't1936', fertility: 0.3, wood: 0.4, water: 0.2, game: 2.5, stone: 0.5, ore: 0, size: 40 });
    world.villages.push(v); v._world = world; E.bindProductionActs(world);
    for (const k in v.storage) v.storage[k] = 0;
    v.storage.tool = 40; v.storage.stone = 40; v.storage.wood = 40; v.storage.food = food;
    v.npcs.forEach((n, i) => { n.currentJob = jobs[i % jobs.length]; n.lastJobChangeDay = -999; n.skills = {}; });
    v.counts = {}; for (const n of v.npcs) v.counts[n.currentJob] = (v.counts[n.currentJob] || 0) + 1;
    if (g !== undefined) v._t1936Game = g;
    return { v, world };
  };
  const J = ['farmer', 'farmer', 'fisher', 'forager', 'forager', 'mason', 'farmer', 'forager'];
  const H = ['farmer', 'hunter', 'fisher', 'forager', 'hunter', 'mason', 'farmer', 'forager'];
  const W = ['farmer', 'warrior', 'fisher', 'forager', 'warrior', 'mason', 'farmer', 'forager'];
  const one = (g) => {
    const r = {};
    { const a = mk(g, 5000, J); r.cand = E._pickDeficitJobRationalForTest(a.v, a.world); r.on = E.t1936On(a.v); r.N = a.v.npcs.length; }   // 실현 배분 후보(첫 정산 전 = 후보 줄 · 사냥꾼 0 명)
    { const a = mk(g, 0, J); r.famine = E._pickDeficitJobRationalForTest(a.v, a.world); }                                              // 기근 블록
    for (const meat of [0, 3]) { const a = mk(g, 5000, H); a.v.dailyProductionBuf = meat ? { meat, food: 2, fish: 0.3 } : { food: 2, fish: 0.3 };
      E._pickDeficitJobRationalForTest(a.v, a.world); a.world.day += 7; r['real' + meat] = E._pickDeficitJobRationalForTest(a.v, a.world); }   // 사냥꾼 둘 · 실현 고기 0 / 3
    { const a = mk(g, 0, ['mason']); a.v.npcs.splice(1); E._autoSwitchJobForTest(a.v, 70, a.world); r.forced = a.v.npcs[0].currentJob; }   // 식량 일꾼 0 강제 전환
    { const a = mk(g, 5000, W); a.v.storage.weapon = 0; E._autoSwitchJobForTest(a.v, 70, a.world); r.unarmed = a.v.npcs.filter((n) => n.lastJobChangeDay === 70).map((n) => n.currentJob).join(','); }   // 무기 없는 전사
    { const a = mk(g, 5000, H); a.v.dailyProductionBuf = { food: 2, fish: 0.3 }; E._pickDeficitJobRationalForTest(a.v, a.world); a.world.day += 7;   // ⑥ 전환 문 · 옮길 사람
      E._autoSwitchJobForTest(a.v, a.world.day, a.world); const m = a.v.npcs.map((n, i) => [H[i % H.length], n.currentJob]).filter(([x, y]) => x !== y); r.leaveFrom = m.length ? m[0][0] : null; }
    return r;
  };
  // ★[T1973] 고기 기억 꼬리 — 사냥꾼 둘 · 첫 접힘에 고기 3 · 그 뒤 고기 0 접힘을 꼬리가 0.002 밑이 될 때까지(0 에는 안 닿음) · 서버 칸(빈손 날 · 사냥꾼 날)을 둔 뒤 전환 문
  const tail = (f, cap) => {   // ★[T1986] cap = 고기 값이 상한(200)에 붙은 마을(시세 표 · 재고 0 이면 값 곡선이 솟는 꼴 — 족보 1073) · 꼬리는 0.01 밑까지만
    const a = mk(2.5, 5000, H); a.world.autoSwitchInterval = 21; if (cap) a.world.priceFn = () => ({ meat: 200 });
    a.v.dailyProductionBuf = { meat: 3, food: 2, fish: 0.3 }; E._pickDeficitJobRationalForTest(a.v, a.world);
    a.v.dailyProductionBuf = { meat: 0, food: 2, fish: 0.3 }; for (let k = 0; k < 400 && !(a.v._allocEma.meat < (cap ? 0.01 : 0.002)); k++) { a.world.day += 21; E._pickDeficitJobRationalForTest(a.v, a.world); }
    Object.assign(a.v, f); a.world.day += 7; const m0 = a.v._allocEma.meat;
    E._autoSwitchJobForTest(a.v, a.world.day, a.world); const m = a.v.npcs.map((n, i) => [H[i % H.length], n.currentJob]).filter(([x, y]) => x !== y);
    return { from: m.length ? m[0][0] : null, meat: +m0.toFixed(5) };
  };
  const t73 = { knob: E.T1973_HUNT_EMPTY, none: tail({}), empty: tail({ _t1973Empty: 30, _t1973HDays: 30 }), fresh: tail({ _t1973Empty: 3, _t1973HDays: 3 }), cap: tail({ _t1973Empty: 30, _t1973HDays: 30 }, true) };
  const out = { t73, knob: E.T1936_HUNT_SEEN, none: one(undefined), zero: one(0), back: one(2.5) };
  process.stdout.write('\n@@T1936@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait, t73) {
  const env = Object.assign({}, process.env); delete env.T1936_HUNT_SEEN; delete env.T1936_BAIT; delete env.T1973_HUNT_EMPTY; env.T1195_HUNT_REAL = '1';
  if (t73) env.T1973_HUNT_EMPTY = t73;
  if (flag != null) env.T1936_HUNT_SEEN = flag; if (bait) env.T1936_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const i = (r.stdout || '').indexOf('@@T1936@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const KEYS = ['cand', 'famine', 'real0', 'real3', 'forced', 'unarmed'];
const allHunt = (r, keys) => { for (const k of keys) assert.strictEqual(r[k], 'hunter', k + ' = 사냥꾼이어야'); };
const A = {
  off: (o) => { assert.strictEqual(o.knob, false); for (const c of ['none', 'zero', 'back']) { allHunt(o[c], KEYS); assert.strictEqual(o[c].on, false); } },
  onZero: (o) => { assert.strictEqual(o.zero.on, true); for (const k of ['cand', 'famine', 'real0', 'forced', 'unarmed']) assert.notStrictEqual(o.zero[k], 'hunter', '짐승 0 · ' + k + ' 사냥꾼 안 뽑음'); },
  onBack: (o) => { allHunt(o.back, ['cand', 'famine', 'real3', 'forced', 'unarmed']); },
  onReal0: (o) => { assert.strictEqual(o.back.real0 !== 'hunter', true, '고기 0 이면 땅 무게가 커도 사냥꾼 아님'); },
  onLeave: (o) => { assert.strictEqual(o.back.leaveFrom, 'hunter', '켬 · 고기 0 = 사냥꾼이 먼저 빠짐'); },
  offLeave: (o) => { assert.notStrictEqual(o.back.leaveFrom, 'hunter', '끔 = 사냥꾼 아닌 사람이 옮김(종전)'); assert.notStrictEqual(o.back.leaveFrom, null); },
  onNone: (o, off) => { assert.deepStrictEqual(o.none, Object.assign({}, off.none), '서버 칸 없는 마을은 종전 답'); },
};
console.log('=== test-t1936-hunt-seen ===');
const R0 = run('0'), R1 = run('1'), Rn = run(null);   // ★[T1955] 켬 기본 — 끔 = `=0`
console.log('  끔', JSON.stringify(R0.o.zero), '\n  켬 짐승 0', JSON.stringify(R1.o.zero), '\n  켬 돌아옴', JSON.stringify(R1.o.back));
check('① 끔 — 다섯 자리 모두 사냥꾼(종전 · land.game) · 서버 칸 0/2.5 를 둬도 같은 답', () => A.off(R0.o));
check('① [T1955] 미설정 = 켬(`=1` 과 같은 답)', () => assert.deepStrictEqual(Rn.o, R1.o));
check('② 켬 · 짐승 0 — 후보 · 기근 블록 · 실현 폴백 · 강제 전환 · 무기 없는 전사 모두 사냥꾼 안 뽑음', () => A.onZero(R1.o));
check('③ 켬 · 짐승이 돌아옴 — 다시 사냥꾼(실현 고기 있음 포함)', () => A.onBack(R1.o));
check('④ 켬 · 사냥꾼이 나갔는데 실제 고기 0 — 땅 무게가 커도 사냥꾼 아님(폴백 안 감)', () => A.onReal0(R1.o));
check('⑤ 켬 · 서버 칸 없는 마을(몸 판 밖) — 종전 답', () => { const off = R0.o; const on = R1.o.none; const o2 = Object.assign({}, off.none); o2.on = false; assert.deepStrictEqual(on, o2); });
check('⑥ [T1949] 켬 · 사냥꾼이 나갔는데 실제 고기 0 — 전환 문이 사냥꾼을 먼저 옮김 · 끔 = 사냥꾼 아닌 사람', () => { A.onLeave(R1.o); A.offLeave(R0.o); });
const RW = run(null, null, 'window'), RR = run(null, null, 'real'), RF = run(null, null, 'food'), R73off = run(null, null, '0');   // ★[T1986] food · ★[T1994] 켬 기본 = 미설정이 food · 끔 = `'0'`   // ★[T1986] food   // ★[T1973] 두 팔(켬 길 `T1936_HUNT_SEEN` 기본 위)
console.log('  T1973 끔(=0)', JSON.stringify(R73off.o.t73), '\n  T1973 미설정', JSON.stringify(R1.o.t73), '\n  T1973 window', JSON.stringify(RW.o.t73), '\n  T1973 real', JSON.stringify(RR.o.t73), '\n  T1986 food', JSON.stringify(RF.o.t73));
A.t73Off = (o) => { assert.strictEqual(o.t73.knob, ''); assert(o.t73.empty.meat > 0 && o.t73.empty.meat < 0.01, '꼬리가 0 위 · 작음'); assert.notStrictEqual(o.t73.empty.from, 'hunter', '종전 = 꼬리 때문에 사냥꾼이 안 빠짐'); };
A.t73Win = (o) => { assert.strictEqual(o.t73.empty.from, 'hunter', '창 넘게 빈손 = 사냥꾼이 먼저'); assert.notStrictEqual(o.t73.fresh.from, 'hunter', '창 안 = 종전'); };
A.t73Real = (o) => { assert.strictEqual(o.t73.empty.from, 'hunter', '한 사람 몫(꼬리 ÷ 2) = 사냥꾼이 먼저'); assert.notStrictEqual(o.t73.fresh.from, 'hunter', '창 안 = 종전'); };
check('⑦ [T1973] 끔(`=0`) · 고기 기억 꼬리(0 위) — 서버 칸을 둬도 사냥꾼이 안 빠짐(종전 · T1969 뿌리)', () => A.t73Off(R73off.o));
check('⑦b [T1994] 미설정 = food(`=food` 과 같은 답)', () => { assert.strictEqual(R1.o.t73.knob, 'food'); assert.deepStrictEqual(R1.o.t73, RF.o.t73); });
check('⑧ [T1973 window] 창 넘게 든 짐승 0 = 사냥꾼이 먼저 · 창 안 = 종전', () => A.t73Win(RW.o));
check('⑨ [T1973 real] 사냥꾼 날이 창을 채움 = 한 사람 몫으로 사냥꾼이 먼저 · 창 안 = 종전', () => A.t73Real(RR.o));
A.t86Food = (o) => { assert.strictEqual(o.t73.cap.from, 'hunter', '고기 값 상한 마을 · 먹을 것 자 = 사냥꾼이 먼저'); assert.strictEqual(o.t73.empty.from, 'hunter'); assert.notStrictEqual(o.t73.fresh.from, 'hunter', '창 안 = 종전'); };
check('⑪ [T1986] 고기 값 상한(200) 마을 · 꼬리 0.01 — real 은 안 빠짐(몫 × 상한 값) · food 는 빠짐(몫 × 먹을 것 값) · food 창 안 = 종전', () => { assert.notStrictEqual(RR.o.t73.cap.from, 'hunter', 'real = 상한 고기 값이 몫을 키움(T1973 임업1 꼴)'); A.t86Food(RF.o); });
check('⑩ [T1973] 두 팔 · 서버 칸 없는 마을(none) · 손잡이 밖 답 = 미설정과 같음', () => { for (const R of [RW, RR, RF, R73off]) { assert.deepStrictEqual(R.o.t73.none, R1.o.t73.none); const a = Object.assign({}, R.o); const b = Object.assign({}, R1.o); delete a.t73; delete b.t73; assert.deepStrictEqual(a, b); } });
check('[자명 통과 금지] 판 마을: 사람 8 · 끔 후보가 사냥꾼(땅 무게 1위)', () => { assert.strictEqual(R0.o.zero.N, 8); assert.strictEqual(R0.o.zero.cand, 'hunter'); });
const EXPECT = { fallback: 'onReal0', offdiff: 'off', leave: 'onLeave' };
function baitRed(b) {
  const r1 = run('1', b), r0 = run('0', b);
  assert(r1.stderr.includes('T1936_BAIT_SITES=1') && r0.stderr.includes('T1936_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  let red = false; try { A[EXPECT[b]](b === 'offdiff' ? r0.o : r1.o); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + EXPECT[b]);
}
check('미끼 fallback — 바꾼 자리 1곳(실현 고기 0 켬 줄 뺌): ④ "고기 0 이면 사냥꾼 아님" 빨강', () => baitRed('fallback'));
check('미끼 leave — 바꾼 자리 1곳(떠날 값 고기 0 줄 뺌): ⑥ "켬 = 사냥꾼이 먼저 빠짐" 빨강', () => baitRed('leave'));
check('미끼 t1973window — 바꾼 자리 1곳(창 빈손 줄 뺌): ⑧ "창 넘게 빈손 = 사냥꾼이 먼저" 빨강', () => { const r = run(null, 't1973window', 'window'); assert(r.stderr.includes('T1936_BAIT_SITES=1')); let red = false; try { A.t73Win(r.o); } catch (e) { red = true; } assert(red); });
check('미끼 t1986food — 바꾼 자리 1곳(food 의 먹을 것 자 뺌 → 고기 값): ⑪ "상한 마을 food = 사냥꾼이 먼저" 빨강', () => { const r = run(null, 't1986food', 'food'); assert(r.stderr.includes('T1936_BAIT_SITES=1')); let red = false; try { A.t86Food(r.o); } catch (e) { red = true; } assert(red); });
check('미끼 t1973real — 바꾼 자리 1곳(한 사람 몫 줄 뺌): ⑨ "한 사람 몫 = 사냥꾼이 먼저" 빨강', () => { const r = run(null, 't1973real', 'real'); assert(r.stderr.includes('T1936_BAIT_SITES=1')); let red = false; try { A.t73Real(r.o); } catch (e) { red = true; } assert(red); });
check('미끼 offdiff — 바꾼 자리 1곳(손잡이 늘 켬): ① "끔 = 사냥꾼" 빨강', () => baitRed('offdiff'));
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
