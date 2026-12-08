#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t1929-famine-mf.js — T1929 기근 블록이 다 찬 어장으로 사람을 보내지 않게(켬 기본 `T1929_FAMINE_MF` · 되돌림 `=0` · T1935) ===
//   기근 마을(곳간 0 · 자리 열림) · 땅 무게는 어부(물 1.49 × 1.2 = 1.79)가 농부(비옥 1.11 × 1.5 = 1.67)를 이김 · 도구 넉넉(석공 문 안 탐).
//   ① 끔 — 어장이 다 찬(`fishSustain` 아주 작음) 마을에서도 새 사람은 어부(종전 바이트 = 땅 무게만).
//   ② 켬 — 같은 마을에서 새 사람은 농부(어부 무게 × 한 사람 더 몫 `_t1624MF` = 0).
//   ③ 켬 — 어장이 열린(`fishSustain` 없음 = 상한 없음) 마을은 끔과 같은 답(어부) — 곱은 상한이 있을 때만 깎는다.
//   ④ 켬 — 어장 상한이 어부 한 사람 반 몫이면(한 사람 더 몫 0.5 × 1.79 = 0.89 < 1.67) 농부 · 열 사람 몫이면 어부(문턱 아님 · 한 사람 더 몫으로).
//   미끼 둘(제품 한 곳씩 · 판마다 자식 프로세스):
//     nomf    곱을 뺀 사본(켬 = 끔)                → ② 빨강
//     offdiff 끔에서도 켜진 사본(손잡이를 늘 켬)    → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  nomf: { file: 'sim/economy-sim.js', from: "o[1] *= _t1624MF(v, o[0], counts[o[0]] || 0);", to: "o[1] *= 1;" },
  offdiff: { file: 'sim/economy-sim.js', from: "process.env.T1929_FAMINE_MF !== '0');", to: "true);" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T1929_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1929_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const E = require('../sim/economy-sim');
  const mk = (fishSustain) => {
    const v = E.createVillage({ name: 't1929', fertility: 1.11, wood: 0.48, water: 1.49, game: 0.46, stone: 0.64, ore: 0, size: 40 });
    for (const k in v.storage) v.storage[k] = 0;
    v.storage.tool = 40; v.storage.stone = 40; v.storage.wood = 40;
    const jobs = ['farmer', 'farmer', 'fisher', 'fisher', 'fisher', 'forager', 'forager', 'hunter'];
    v.npcs.forEach((n, i) => { n.currentJob = jobs[i % jobs.length]; n.lastJobChangeDay = -999; n.skills = {}; });
    v.counts = {}; for (const n of v.npcs) v.counts[n.currentJob] = (v.counts[n.currentJob] || 0) + 1;
    if (fishSustain === null) delete v.land.fishSustain; else v.land.fishSustain = fishSustain;
    return v;
  };
  const per = (() => { const v = mk(null); return E.JOBS.fisher.base * v.land.water * ((v._toolQ != null) ? v._toolQ : 1.4); })();   // 도구 넉넉 = 평균 몫 1
  const pick = (s) => E._pickDeficitJobRationalForTest(mk(s), undefined);
  const nf = mk(null).counts.fisher;
  const out = { on: E.T1929_FAMINE_MF, full: pick(0.01), open: pick(null), half: pick((nf + 0.5) * per), ten: pick((nf + 10) * per), N: mk(null).npcs.length, nf };
  process.stdout.write('\n@@T1929@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T1929_FAMINE_MF; delete env.T1929_BAIT;
  if (flag != null) env.T1929_FAMINE_MF = flag; if (bait) env.T1929_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const i = (r.stdout || '').indexOf('@@T1929@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const A = {
  off: (off) => { assert.strictEqual(off.on, false); assert.strictEqual(off.full, 'fisher', '끔 = 다 찬 어장에도 어부(땅 무게)'); assert.strictEqual(off.open, 'fisher'); assert.strictEqual(off.half, 'fisher'); },
  onFull: (on) => { assert.strictEqual(on.on, true); assert.strictEqual(on.full, 'farmer', '켬 = 다 찬 어장이면 농부'); },
  onOpen: (on, off) => { assert.strictEqual(on.open, off.open, '상한 없는 어장은 끔과 같은 답'); },
  onMarg: (on) => { assert.strictEqual(on.half, 'farmer', '한 사람 더 몫 0.5 → 농부'); assert.strictEqual(on.ten, 'fisher', '한 사람 더 몫 1 → 어부'); },
};
console.log('=== test-t1929-famine-mf ===');
const R0 = run('0'), R1 = run('1'), Ru = run(null);   // ★[T1935] 켬 기본 — `=0` 이 끔 · 미설정 = 켬
console.log('  끔', JSON.stringify(R0.o), '\n  켬', JSON.stringify(R1.o));
check('① 끔(`=0`) — 다 찬 어장에서도 기근 블록은 어부(종전 · 땅 무게만)', () => A.off(R0.o));
check('① 미설정 = 켬(기본 · `=1` 과 같은 답)', () => assert.deepStrictEqual(Ru.o, R1.o));
check('② 켬 — 다 찬 어장이면 새 사람은 농부', () => A.onFull(R1.o));
check('③ 켬 — 상한 없는 어장은 끔과 같은 답(어부)', () => A.onOpen(R1.o, R0.o));
check('④ 켬 — 한 사람 더 몫 0.5 이면 농부 · 1 이면 어부(문턱 아님)', () => A.onMarg(R1.o));
check('[자명 통과 금지] 판 마을이 기근 블록 안이다(곳간 0 · 사람 8 · 어부 셋)', () => { assert.strictEqual(R0.o.N, 8); assert.strictEqual(R0.o.nf, 3); });
const EXPECT = { nomf: 'onFull', offdiff: 'off' };
function baitRed(b) {
  const r1 = run('1', b), r0 = run('0', b);
  assert(r1.stderr.includes('T1929_BAIT_SITES=1') && r0.stderr.includes('T1929_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  let red = false; try { A[EXPECT[b]](b === 'offdiff' ? r0.o : r1.o, r0.o); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + EXPECT[b]);
}
check('미끼 nomf — 바꾼 자리 1곳(곱 뺌): ② "다 찬 어장이면 농부" 빨강', () => baitRed('nomf'));
check('미끼 offdiff — 바꾼 자리 1곳(손잡이 늘 켬): ① "끔 = 어부" 빨강', () => baitRed('offdiff'));
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
