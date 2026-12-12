#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t2045-cold-over.js — T2045 추위가 끝에 닿은 뒤에도 얼마나 더 추운지 읽기(`T2045_COLD_OVER` 끔 기본 · S16 · T2037 팔 ㉣) ===
//   제품 함수만 부른다(`server/body.js` coldStep · hpDebtStep · takeHpDamage · toSave · fromSave) — 식을 하네스가 다시 적지 않는다.
//   걸음 = T2037 봇 그대로(1 × 720 = 밤 18 ~ 6시 · 날 1,037 · 바람 0.48 · 밤 최저 −4 / −10 / −15 ℃ 는 고도 0 · 0.8895 · 1.6587 km · `T1518_FUEL_COLD=1 T1958_COLD_HOUSE=1.0`).
//   ① 미설정 = `0` = 지금 식 — 몸 걸음 값(cold · hpDebt · 깎인 HP)이 걸음마다 같다 · 저장 줄에 `coldU` 없음
//   ② 켬 — `계측/T2037_2026-12-11/팔표.md` 고른 팔(㉣ U 1.15 p 1) 칸을 제품 함수로 다시 내서 칸마다 HP 차 ≤ 1(죽음은 죽음 · 몇 시간째 ±0.2)
//   ③ 켬 — u 를 저장 → 새 몸에 되살려 이어 간 판 = 끊지 않은 판(아침 HP · 걸음마다 cold 같음)
//   ④ 켬 — cold 가 1 아래인 걸음에 u 칸이 남은 걸음 0(추위가 풀리면 u 가 cold 와 다시 만남)
//   ⑤ 켬 — 다른 극단 축(허기 · 갈증)의 빠르기 · 게이지 값(selfPayload.cold · 1 에 붙은 밤 중간) · 추위 단계는 안 바뀜(1 에서 내려오는 동안 게이지는 끔보다 늦다 — 보고)
//   미끼 둘(제품 한 곳씩):
//     nou    극단 정도를 u 대신 cold 로 읽는 사본   → ② 빨강
//     stick  cold 가 1 아래로 내려와도 u 를 안 지우는 사본 → ④ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  nou: { file: 'server/body.js', from: "const u = b && Number.isFinite(b.coldU) && b.coldU > 1 && c >= 1 ? b.coldU : c;", to: "const u = c;" },
  stick: { file: 'server/body.js', from: "if (uN > 1) b.coldU = uN; else delete b.coldU;", to: "if (uN > 1) b.coldU = uN;" },
};
const D = 1037, WIND = 0.48, EL = [0, 0.8895, 1.6587];
const ROWS = [
  { key: 'in0.2', mode: 'in', S: '0.2' }, { key: 'in0.3', mode: 'in', S: '0.3' }, { key: 'in0.4', mode: 'in', S: '0.4' },
  { key: 'out0', mode: 'out' }, { key: 'out30', mode: 'out', warmth: 30 }, { key: 'out55', mode: 'out', warmth: 55 },
];
// 고른 팔 ㉣ U 1.15 p 1 — `계측/T2037_2026-12-11/팔표.md` "## 덧 · 고른 팔" 의 ㉣ U 1.15 p 1 표(첫 밤 아침 HP · 死 = [몇 시간째])
const WANT = {
  'in0.2': [100, 14, ['d', 9.1]], 'in0.3': [100, 91, 16], 'in0.4': [100, 100, 99],
  out0: [['d', 9.9], ['d', 8.4], ['d', 8.0]], out30: [99, ['d', 10.3], ['d', 8.6]], out55: [100, 100, 50],
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T2045_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T2045_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const Bd = require('../server/body');
  const a = JSON.parse(process.env.T2045_JOB);
  const ctxAt = (s, el, row) => {
    const t = D + 0.75 + s / 1440, hr = (18 + (s / 1440) * 24) % 24, night = hr >= 18 || hr < 6;
    const base = { day: Math.floor(t), dayT: t, night, elevKm: el, warmth: row.warmth || 0, windExposure: WIND, cover: 0 };
    return row.mode === 'in' ? Object.assign(base, { villageShelter: 1, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 })
      : Object.assign(base, { villageShelter: 0, nearFire: false, indoor: false });
  };
  const out = { on: Bd.T2045_COLD_OVER, runs: {} };
  for (const row of ROWS) for (let i = 0; i < EL.length; i++) {
    const p = { hp: 100, body: null }; let dead = null, uLeft = 0; const trace = [];
    let q = null, midU = null;   // ③ 저장 → 되살린 몸(걸음 360 에서 갈라짐)
    for (let s = 0; s < 720; s++) {
      if (s === 360 && a.resume) { const sv = JSON.parse(JSON.stringify(Bd.toSave(p))); midU = sv.coldU === undefined ? null : sv.coldU; q = { hp: p.hp, body: null }; Bd.fromSave(q, sv); Bd.ensure(q).hpDebt = p.body.hpDebt; }
      for (const x of q ? [p, q] : [p]) { Bd.coldStep(x, 1, ctxAt(s, EL[i], row)); Bd.hpDebtStep(x, 1); const n = Bd.takeHpDamage(x); x.hp -= n; }
      if (p.body.cold < 1 && p.body.coldU !== undefined) uLeft++;
      if (p.hp <= 0 && dead == null) dead = s;
      trace.push([+p.body.cold.toFixed(9), +p.body.hpDebt.toFixed(9), p.hp]);
    }
    out.runs[row.key + '|' + i] = { hp: Math.max(0, p.hp), dead, uLeft, save: Bd.toSave(p), qhp: q ? Math.max(0, q.hp) : null, midU, qcold: q ? q.body.cold : null, pcold: p.body.cold,
      trace: a.trace ? trace : null };
  }
  // ⑤ 다른 축 · 게이지 · 단계 — 한데 맨몸 −15 ℃ 밤 중간 몸에 허기 · 갈증 극단을 얹어 빠르기 조각을 읽는다
  const p = { hp: 100, hunger: 2, thirst: 3, body: null };
  for (let s = 0; s < 300; s++) Bd.coldStep(p, 1, ctxAt(s, EL[2], ROWS[3]));
  const er = Bd.extremeHpRate ? Bd.extremeHpRate(p) : null;
  out.other = { parts: er ? er.parts.filter((x) => x.axis !== 'cold').map((x) => [x.axis, x.rate]) : null, gauge: Bd.selfPayload(p).cold, stage: Bd.stageOf ? Bd.stageOf(p, 'cold') : null };
  fs.writeFileSync(process.env.T2045_OUT, JSON.stringify(out));   // 큰 값은 파일로(파이프 잘림 방지)
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env0, job, bait) {
  const env = Object.assign({}, process.env);
  for (const k of ['T2045_COLD_OVER', 'T2045_U', 'T2045_BAIT', 'T1958_COLD_SHELTER']) delete env[k];
  Object.assign(env, { T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: '1.0', T2045_JOB: JSON.stringify(job || {}) }, env0); if (bait) env.T2045_BAIT = bait;
  // 집 몫은 모듈 적재 때 읽는 상수라 몫마다 자식을 따로 — 몫 칸은 아이 하나에 한 몫만 맞다 → 몫별로 돌려 합친다
  const res = { runs: {}, stderr: '' };
  for (const S of ['0.2', '0.3', '0.4']) {
    const OUT = path.join(require('os').tmpdir(), `t2045-${process.pid}-${S}.json`); try { fs.unlinkSync(OUT); } catch (e) {}
    const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env: Object.assign({}, env, { T1958_COLD_SHELTER: S, T2045_OUT: OUT }), encoding: 'utf8' });
    if (!fs.existsSync(OUT)) throw new Error('worker 실패: ' + (r.stderr || '').slice(-400));
    const o = JSON.parse(fs.readFileSync(OUT, 'utf8')); fs.unlinkSync(OUT); res.on = o.on; res.other = o.other; res.stderr += r.stderr || '';
    for (const [k, v] of Object.entries(o.runs)) if (k.startsWith('in' + S) || (S === '0.2' && k.startsWith('out'))) res.runs[k] = v;
  }
  return res;
}
const near = (got, want, k) => {
  if (Array.isArray(want)) { assert(got.dead != null, `${k} 죽어야(${want[1]}시간째) — 아침 ${got.hp}`); assert(Math.abs(got.dead / 60 - want[1]) <= 0.2, `${k} 죽은 때 ${(got.dead / 60).toFixed(1)} ≠ ${want[1]}`); }
  else { assert(got.dead == null, `${k} 살아야(${want}) — ${(got.dead / 60).toFixed(1)}시간째 죽음`); assert(Math.abs(got.hp - want) <= 1, `${k} 아침 ${got.hp} ≠ ${want}`); }
};
function table(R) { let mx = 0; for (const row of ROWS) for (let i = 0; i < 3; i++) { const k = row.key + '|' + i, g = R.runs[k], w = WANT[row.key][i]; near(g, w, k); if (!Array.isArray(w)) mx = Math.max(mx, Math.abs(g.hp - w)); } return mx; }
function noLeft(R) { const bad = Object.entries(R.runs).filter(([, v]) => v.uLeft > 0).map(([k, v]) => k + ' ' + v.uLeft); assert(!bad.length, '1 아래에서 u 가 남은 걸음 ' + bad.join(',')); }

console.log('\n=== T2045 잘리지 않은 추위(`T2045_COLD_OVER`) ===');
const R0 = run({}, { trace: true }), Rz = run({ T2045_COLD_OVER: '0' }, { trace: true }), R1 = run({ T2045_COLD_OVER: '1' }, { resume: true });
check('① 미설정 = 끔 · `=0` = 미설정 — 걸음마다 cold · 빚 · HP 같음 · 저장 줄에 coldU 없음', () => {
  assert.strictEqual(R0.on, false); assert.strictEqual(Rz.on, false);
  for (const k of Object.keys(R0.runs)) { assert.deepStrictEqual(R0.runs[k].trace, Rz.runs[k].trace, k); assert(!('coldU' in R0.runs[k].save), k); }
});
check('①b 끔 = 지금 식 표(`식후보표.md` 지금 식: 몫 0.3 = 100 / 71 / 死 · 한데 맨몸 −4 ℃ 死 8.9시간째)', () => {
  assert.strictEqual(R0.runs['in0.3|1'].hp, 71); assert(R0.runs['in0.3|2'].dead != null); assert(Math.abs(R0.runs['out0|0'].dead / 60 - 8.9) <= 0.2);
});
let MX = null;
check('② 켬 = 봇 팔표 ㉣ U 1.15 p 1 — 칸마다 HP 차 ≤ 1 · 죽음 때 ±0.2시간', () => { assert.strictEqual(R1.on, true); MX = table(R1); });
check('③ 켬 — 밤 중간(걸음 360) 저장 → 되살린 몸으로 이은 판 = 끊지 않은 판(아침 HP 같음 · 끝 cold 차 < 1e-3 = 저장 줄 넷째 자리 반올림 · 종전 그대로)', () => {
  for (const [k, v] of Object.entries(R1.runs)) { if (v.dead != null) continue; assert.strictEqual(v.qhp, v.hp, k + ' 아침 HP'); assert(Math.abs(v.qcold - v.pcold) < 1e-3, k + ' cold'); }
});
check('③b 켬 — 1 위로 저장된 u(coldU 칸)를 되살려 이은 판이 있다(자명 통과 금지 · 살아 남은 칸 가운데)', () => {
  const live = Object.entries(R1.runs).filter(([, v]) => v.dead == null && v.midU > 1).map(([k]) => k);
  assert(live.length >= 2, '저장 때 u > 1 이고 아침까지 산 칸 ' + live.join(','));
});
check('④ 켬 — cold < 1 인 걸음에 u 칸이 남은 걸음 0', () => noLeft(R1));
check('⑤ 켬 — 허기 · 갈증 빠르기 · 게이지 cold · 추위 단계 = 끔과 같음', () => {
  assert.deepStrictEqual(R1.other.parts, R0.other.parts); assert.strictEqual(R1.other.gauge, R0.other.gauge); assert.deepStrictEqual(R1.other.stage, R0.other.stage);
  assert(R0.other.parts && R0.other.parts.length >= 2, '자명 통과 금지 — 다른 축 조각이 있어야');
});
function baitRed(fn) { let red = false; try { fn(); } catch (e) { red = true; } assert(red, '그 단언이 빨강이어야 한다'); }
check('미끼 nou — 바꾼 자리 1곳(극단 정도를 cold 로): ② 빨강', () => { const r = run({ T2045_COLD_OVER: '1' }, {}, 'nou'); assert(r.stderr.includes('T2045_BAIT_SITES=1')); baitRed(() => table(r)); });
check('미끼 stick — 바꾼 자리 1곳(1 아래로 내려와도 u 를 안 지움): ④ 빨강', () => { const r = run({ T2045_COLD_OVER: '1' }, {}, 'stick'); assert(r.stderr.includes('T2045_BAIT_SITES=1')); baitRed(() => noLeft(r)); });
console.log(`  (켬 표 ↔ 봇 표 가장 큰 HP 차 ${MX})`);
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
