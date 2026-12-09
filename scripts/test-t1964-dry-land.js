#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
// === scripts/test-t1964-dry-land.js — T1964 마른 들 땅 수 손잡이(`T1964_DRY_LAND=<지력>` · ★T1976 켬 기본 0.72 · 되돌림 `=0`) ===
//   마른 들 = 돌 · 광맥이 바닥값뿐인 평지(land.stone ≤ 0.25 · land.ore ≤ 0.10)이면서 지력이 0.6 아래인 땅 → 지력을 손잡이 값으로.
//   ① `=0` = 마른 들 마을의 지력이 창설 값 그대로(T1964 앞 바이트) · `_t1964From` 칸 없음 · 숫자 아님도 끔 · ⑥ 미설정 = 켬 0.72 와 같은 답.
//   ② 켬(0.72) — 마른 들(지력 0.42 평지)은 0.72 로 · 창설 지력은 열거 안 되는 칸에 남음(저장 줄 `Object.keys` 무변).
//   ③ 켬 — 가르는 것은 땅이다(이름 아님): 같은 지력 0.42 라도 돌이 많은 땅(광산 · 임업 꼴) · 광맥이 있는 땅 · 지력 0.75 평지는 안 바뀜 · 이름이 '농촌'이 아니어도 마른 들이면 바뀜.
//   ④ 값보다 이미 높은 지력은 내리지 않는다(0.55 평지에 문을 0.5 로 직접 불러도 그대로) · 0 · 숫자 아님 = 끔.
//   ⑤ 서버 · 랩이 같은 문(`createVillage`)을 읽는다 — 브라우저 번들(`sim/economy-engine.browser.js`) · 랩 두 장에 같은 손잡이 글자가 있다.
//   미끼 하나(제품 한 곳 · 자식 프로세스): noland  땅 조건을 뺀 사본(지력 0.6 아래면 다 올림) → ③ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  noland: { file: 'sim/economy-sim.js', from: "return !!L && (L.stone || 0) <= STONE_FLOOR_LAND + 1e-9 && (L.ore || 0) <= T1964_ORE_FLOOR + 1e-9 && (L.fertility || 0) < T1964_DRY_CUT;", to: "return !!L && (L.fertility || 0) < T1964_DRY_CUT;" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T1964_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1964_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const E = require('../sim/economy-sim');
  const lands = {
    dry: { name: '농촌X', fertility: 0.42, stone: 0.25, ore: 0.1, wood: 0.68, water: 0.08, game: 0.6 },
    dryOther: { name: '마을Y', fertility: 0.44, stone: 0.25, ore: 0.1, wood: 1.03, water: 0.25, game: 0.6 },
    rocky: { name: '농촌R', fertility: 0.42, stone: 1.53, ore: 0.1, wood: 2.42, water: 0.08, game: 0.6 },
    orey: { name: '농촌O', fertility: 0.42, stone: 0.25, ore: 0.94, wood: 0.6, water: 0.08, game: 0.6 },
    wet: { name: '농촌16', fertility: 0.75, stone: 0.25, ore: 0.1, wood: 0.65, water: 0.73, game: 0.6 },
    mid: { name: '농촌M', fertility: 0.55, stone: 0.25, ore: 0.1, wood: 0.6, water: 0.3, game: 0.6 },
  };
  const out = { on: E.T1964_DRY_LAND };
  for (const [k, L] of Object.entries(lands)) {
    const v = E.createVillage(Object.assign({ size: 40 }, L));
    out[k] = { f: v.land.fertility, from: v._t1964From == null ? null : v._t1964From, keys: Object.keys(v).includes('_t1964From') };
  }
  out.lowVal = (() => { const v = E.createVillage(Object.assign({ size: 40 }, lands.mid)); const ok = E.t1964DryLand(v, 0.5); return { ok, f: v.land.fertility }; })();
  process.stdout.write('\n@@T1964@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T1964_DRY_LAND; delete env.T1964_BAIT;
  if (flag != null) env.T1964_DRY_LAND = flag; if (bait) env.T1964_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  const i = (r.stdout || '').indexOf('@@T1964@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const A = {
  off: (o) => { assert.strictEqual(o.on, 0); for (const k of ['dry', 'dryOther', 'rocky', 'orey', 'wet', 'mid']) assert.strictEqual(o[k].from, null, k + ' 끔 = 칸 없음'); assert.strictEqual(o.dry.f, 0.42); assert.strictEqual(o.dryOther.f, 0.44); },
  onDry: (o) => { assert.strictEqual(o.on, 0.72); assert.strictEqual(o.dry.f, 0.72); assert.strictEqual(o.dry.from, 0.42); assert.strictEqual(o.dry.keys, false, '창설 지력 칸은 열거 안 됨'); },
  onLand: (o) => { assert.strictEqual(o.dryOther.f, 0.72, '이름이 농촌이 아니어도 마른 들이면 바뀜'); assert.strictEqual(o.rocky.f, 0.42, '돌 많은 땅은 안 바뀜'); assert.strictEqual(o.orey.f, 0.42, '광맥 있는 땅은 안 바뀜'); assert.strictEqual(o.wet.f, 0.75, '지력 0.75 평지는 안 바뀜'); },
  onNoLower: (o) => { assert.strictEqual(o.lowVal.ok, false); assert.strictEqual(o.lowVal.f, 0.55, '값보다 높은 지력은 안 내림'); },
};
console.log('=== test-t1964-dry-land ===');
const Ru = run(null), R0 = run('0'), Rx = run('abc'), R1 = run('0.72');
console.log('  끔', JSON.stringify(R0.o), '\n  켬', JSON.stringify(R1.o));
check('① `=0` = 마른 들 지력 창설 값 그대로 · 칸 없음', () => A.off(R0.o));
check('① 숫자 아님 = `=0` 과 같은 답(끔)', () => assert.deepStrictEqual(Rx.o, R0.o));
check('⑥ 미설정 = 켬 0.72(기본 · `=0.72` 와 같은 답)', () => assert.deepStrictEqual(Ru.o, R1.o));
check('② 켬 0.72 — 마른 들 0.42 → 0.72 · 창설 값은 열거 안 되는 칸에', () => A.onDry(R1.o));
check('③ 켬 — 땅으로 가른다(돌 · 광맥 · 물가 평지는 그대로 · 이름 무관)', () => A.onLand(R1.o));
check('④ 값보다 높은 지력은 내리지 않는다(문을 0.5 로 직접 부름)', () => A.onNoLower(R0.o));
check('⑤ 번들 · 랩 두 장에 같은 손잡이 글자', () => {
  const needle = 'function t1964IsDry(L) {';
  for (const f of ['sim/economy-engine.browser.js', 'lab/마을실험실.html', 'lab/전쟁실험실.html']) assert(fs.readFileSync(path.join(ROOT, f), 'utf8').includes(needle), f);
});
function baitRed(b) {
  const r1 = run('0.72', b);
  assert(r1.stderr.includes('T1964_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  let red = false; try { A.onLand(r1.o); } catch (e) { red = true; }
  assert(red, '③ 이 빨강이어야 한다');
}
check('미끼 noland — 바꾼 자리 1곳(땅 조건 뺌): ③ "땅으로 가른다" 빨강', () => baitRed('noland'));
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
