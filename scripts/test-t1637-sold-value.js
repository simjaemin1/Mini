#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1637-sold-value.js — 품목 값 = (먹힌 몫 × 먹는 값 + 팔린 몫 × 한 단위 더 장 값) ÷ (먹힘 + 팔림 + 썩음) [T1637 2026-12-05 · S5] ==
//
// ★사건(T1624 회부 ①): 직업 저울의 품목 값이 max(먹는 값, 시장 값)이라 "팔 수 있다면"의 그림자 값이 실제로 번 것의 9 ~ 15배였다(물고기 ÷ 식량 38.9 · 실제로 장에 나간 양 어부 1 % · 사냥 22 %).
//   고침(7794e08e): max 를 걷고 그 마을의 최근 실제 흐름 장부 `v._t1637L`{E 먹힘 · S 팔려 나간 양 · M 팔린 양 × 한 단위 더 값 · D 썩음}으로 값을 잇는다(`_t1602ItemVal`).
//
// ★재는 것(작은 세계 · 아이 프로세스 — 손잡이는 실을 때 읽힌다 · 미끼는 실을 때 글자를 바꾼다) — 장부를 하네스가 직접 세워 `_t1602ItemVal` 을 부른다.
//   ⚠ `_t1602ItemVal`(econ) · `_t1637Sold`(v2)는 모듈 내보내기에 없다 — 제품 파일을 안 건드리고 아이가 실을 때 글자 끝에 내보내기 한 줄을 붙인다(미끼가 같은 길로 글자를 바꾼다).
//   ⓐ 부호 — 같은 팔린 양에 M(장이 쳐 준 값)이 크면 값이 오른다 · 썩는 몫 D 가 늘면 내린다 · 먹힌 몫이 팔린 몫으로 옮겨 갈 때(분모 그대로) 한 단위 값이 먹는 값보다 크면 오르고 작으면 내리고 같으면 그대로.
//   ⓑ 튀는 자리 0 — E · S · M · D 를 1 % 걸음으로 0.01 ~ 100 배 훑으면 값의 가장 큰 걸음이 1 % 남짓(폭에 비례 · 문턱 없음) · 장부가 없다 · 0 이다 · E 만 아주 작다 → 먹는 값으로 이어진다.
//   ⓒ 먹을 것이 아닌 품목(`storageFoodPer` 0)은 장부와 상관없이 종전 값식(`oldFn`) 그대로.
//   ⓓ max 걷음 — 시장 값(oldFn)이 먹는 값의 100 배여도 값이 그 쪽으로 안 끌려 오른다(장부 몫만큼만).
//   ⓔ v2 `_t1637Sold` — 판 양 q 에서 한 단위 더 값(M ÷ q)은 q 가 늘수록 이어져 내려간다(`_impactSellV2` 오목 · 걸음 < 25 %) · 짐 신선도(≤ 1)를 곱해 쓴다.
//   미끼 둘(바꾼 자리 1곳 세기 · 빨강 줄 단언): (1) 분모에서 D 를 뺀 사본 → ⓐ(D 부호) · (2) max(먹는 값, …) 를 되살린 사본 → ⓓ.
//
// 실행: node scripts/test-t1637-sold-value.js
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ── 아이 ──
if (process.env.T1637_CHILD) {
  const MUT = process.env.T1637_MUT ? JSON.parse(process.env.T1637_MUT) : null;
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim.js'))) {
      if (MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      content += '\nif (typeof _t1602ItemVal === "function") module.exports._t1602ItemVal = _t1602ItemVal;';
    }
    if (filename.endsWith(path.join('sim', 'economy-sim-v2.js'))) content += '\nif (typeof _t1637Sold === "function") module.exports._t1637Sold = _t1637Sold;';
    return _c.call(this, content, filename);
  };
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js'));
  const out = { mut: globalThis.__mutN || 0, has: typeof E._t1602ItemVal === 'function' };
  const mkV = (nm) => E.createVillage({ name: nm, initialPop: 10, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
  if (out.has) {
    const v = mkV('시험'), W = (r) => (r === 'food' ? 3 : 1);
    const eat = E.storageFoodPer(v, 'fish') * W('food'); out.eat = eat;
    const val = (L, r, old) => { v._t1637L = L; return E._t1602ItemVal(v, W, r || 'fish', () => (old === undefined ? 1 : old)); };
    const mk = (E_, S, M, D) => ({ E: { fish: E_ }, S: { fish: S }, M: { fish: M }, D: { fish: D } });
    // ⓐ 부호
    out.mSeq = [1, 2, 4, 8].map((M) => val(mk(2, 1, M, 0.5)));          // 장이 깊다 = 같은 팔린 양(S = 1)에 M 이 크다
    out.dSeq = [0, 0.5, 1, 2, 4].map((D) => val(mk(2, 1, 4, D)));       // 썩는 몫이 는다
    const mv = (u) => { const d = 0.2; return val(mk(2 - d, 1 + d, 4 + d * u, 0.5)); };   // 먹힌 몫 d 가 팔린 몫으로 — 분모 그대로
    out.base = val(mk(2, 1, 4, 0.5)); out.shiftUp = mv(2 * eat); out.shiftDown = mv(0.5 * eat); out.shiftEq = mv(eat);
    // ⓑ 튀는 자리 — 한 칸씩 1 % 걸음으로 0.01 ~ 100 배
    const sw = {};
    for (const k of ['E', 'S', 'M', 'D']) {
      const B = { E: 2, S: 1, M: 4, D: 0.5 }, vals = [];
      for (let f = 0.01; f <= 100; f *= 1.01) { const x = Object.assign({}, B); x[k] = B[k] * f; vals.push(val(mk(x.E, x.S, x.M, x.D))); }
      let mx = 1; for (let i = 1; i < vals.length; i++) mx = Math.max(mx, vals[i] / vals[i - 1], vals[i - 1] / vals[i]);
      sw[k] = { n: vals.length, step: mx };
    }
    out.sw = sw;
    // 장부 없음 · 0 · E 만 아주 작다 → 먹는 값
    v._t1637L = null; out.noL = E._t1602ItemVal(v, W, 'fish', () => 99);
    out.zero = val(mk(0, 0, 0, 0), 'fish', 99);
    out.tinyE = [1e-3, 1e-6, 1e-9].map((e) => val(mk(e, 0, 0, 0), 'fish', 99));
    out.tinySold = val(mk(0, 1e-9, 1e-9 * 4, 0), 'fish', 99);   // 정보 — 팔린 몫만 있는 아주 작은 장부(분모 0 에 가까워도 비로 읽힌다)
    // ⓒ 먹을 것 아님
    out.nonfood = {}; for (const r of ['hide', 'stone', 'twig']) {
      out.nonfood[r] = { spf: E.storageFoodPer(v, r), a: val({ E: {}, S: {}, M: {}, D: {} }, r, 7), b: val({ E: { [r]: 5 }, S: { [r]: 5 }, M: { [r]: 50 }, D: { [r]: 5 } }, r, 7) };
    }
    // ⓓ max 걷음 — 시장 값 100 배(oldFn)
    out.maxBig = val(mk(2, 1, 4, 0.5), 'fish', 100 * eat); out.maxBigNoL = val(null, 'fish', 100 * eat);
  }
  // ⓔ v2 _t1637Sold
  out.hasSold = typeof V2._t1637Sold === 'function';
  if (out.hasSold) {
    const vA = mkV('a'), vB = mkV('b'); vB.storage.fish = 20;
    const rows = [];
    for (const day of [0, 4]) {
      const c = { from: vA, to: vB, departDay: 0 }, R = [];
      for (let q = 1; q <= 400; q *= 1.01) {
        vA._t1637B = null; V2._t1637Sold(c, 'fish', q, day);
        const M = vA._t1637B && vA._t1637B.M && vA._t1637B.M.fish;
        R.push([q, M / q, V2._impactSellV2(vB, 'fish', q + 1) - V2._impactSellV2(vB, 'fish', q)]);
      }
      rows.push(R);
    }
    out.sold = rows;
  }
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

const child = (env) => {
  const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1637_CHILD: '1', T1545_JOB_SCALE: '2', NODE_OPTIONS: '' }, env) });
  const s = String(r.stdout || ''); const i = s.indexOf('{"mut');
  try { return JSON.parse(s.slice(i)); } catch (e) { return { err: (r.stderr || '').slice(-400) }; }
};
const inc = (a) => a.every((x, i) => i === 0 || x > a[i - 1]), dec = (a) => a.every((x, i) => i === 0 || x < a[i - 1]);
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
// 판정 함수(바른 판과 미끼 판이 같은 식을 쓴다)
const signs = (o) => ({ m: !!o.mSeq && inc(o.mSeq), d: !!o.dSeq && dec(o.dSeq),
  shift: !!o.base && o.shiftUp > o.base && o.shiftDown < o.base && near(o.shiftEq, o.base) });
const maxOk = (o) => o.maxBig !== undefined && near(o.maxBig, o.base);

console.log('[T1637] 품목 값 — 먹힌 몫 · 팔린 몫(장이 쳐 준 값) · 썩은 몫');
const A = child({});
ok(A.has && A.hasSold && !A.err, '아이가 `_t1602ItemVal` · `_t1637Sold` 를 잡았다', A.err || '');
const S = signs(A);
ok(S.m, 'ⓐ 장이 깊어지면(같은 팔린 양에 M ↑) 값이 오른다', JSON.stringify((A.mSeq || []).map((x) => +x.toFixed(3))));
ok(S.d, 'ⓐ 썩는 몫 D 가 늘면 값이 내린다', JSON.stringify((A.dSeq || []).map((x) => +x.toFixed(3))));
ok(S.shift, 'ⓐ 먹힌 몫 → 팔린 몫: 한 단위 값 > 먹는 값 이면 오르고 < 이면 내리고 = 이면 그대로', `먹는 값 ${A.eat} · 기준 ${(A.base || 0).toFixed(4)} · 위 ${(A.shiftUp || 0).toFixed(4)} · 아래 ${(A.shiftDown || 0).toFixed(4)} · 같음 ${(A.shiftEq || 0).toFixed(4)}`);
for (const k of ['E', 'S', 'M', 'D']) {
  const s = (A.sw || {})[k] || {};
  ok(s.n > 900 && s.step > 1 && s.step <= 1.0101, `ⓑ ${k} 를 1 % 걸음으로 0.01 ~ 100 배 — 값의 가장 큰 걸음이 1 % 남짓(문턱 없음)`, `${s.n}점 · 가장 큰 걸음 비 ${(s.step || 0).toFixed(5)}`);
}
ok(near(A.noL, A.eat) && near(A.zero, A.eat), 'ⓑ 장부 없음 · 장부 0 → 먹는 값(oldFn 99 에 안 끌린다)', `${A.noL} · ${A.zero} · 먹는 값 ${A.eat}`);
ok((A.tinyE || []).length === 3 && A.tinyE.every((x) => near(x, A.eat)), 'ⓑ 장부가 E 만 아주 작게(1e-3 → 1e-9) 있어도 먹는 값으로 이어진다', JSON.stringify(A.tinyE));
const NF = A.nonfood || {};
ok(['hide', 'stone', 'twig'].every((r) => NF[r] && NF[r].spf === 0 && NF[r].a === 7 && NF[r].b === 7), 'ⓒ 먹을 것 아닌 품목(storageFoodPer 0 · 가죽 · 돌 · 잔가지)은 장부와 상관없이 종전 값식(oldFn 7)', JSON.stringify(NF));
ok(maxOk(A) && near(A.maxBigNoL, A.eat), 'ⓓ max 걷음 — 시장 값 100 × 먹는 값이어도 값은 장부 몫만(기준과 같다) · 장부 없으면 먹는 값', `기준 ${(A.base || 0).toFixed(4)} · 시장 100 배 ${(A.maxBig || 0).toFixed(4)}`);
// ⓔ v2
const SR = A.sold || [];
ok(SR.length === 2 && SR.every((R) => R.length > 500 && R.every((x) => x[1] > 0)), 'ⓔ `_t1637Sold` — 판 마을 장부 M 에 q × 한 단위 더 값을 더한다(q 500 점 이상 · 값 > 0)');
ok(SR.length === 2 && SR[0].every((x) => near(x[1], x[2])), 'ⓔ 신선도 1(떠난 날 = 닿은 날)이면 M ÷ q = `_impactSellV2(q + 1) − _impactSellV2(q)`');
ok(SR.length === 2 && SR[1].every((x) => x[1] <= x[2] * (1 + 1e-9) && x[1] > 0) && near(SR[1][0][1] / SR[1][0][2], SR[1][SR[1].length - 1][1] / SR[1][SR[1].length - 1][2]), 'ⓔ 길 위 4날 — 같은 신선도(≤ 1)가 q 에 안 상관없이 곱해진다', SR[1][0] ? `신선도 ${(SR[1][0][1] / SR[1][0][2]).toFixed(4)}` : '');
let dn = SR.length === 2 && SR[0].every((x, i) => i === 0 || x[1] <= SR[0][i - 1][1] + 1e-12), jmp = 0;
if (SR.length === 2) for (let i = 1; i < SR[0].length; i++) jmp = Math.max(jmp, 1 - SR[0][i][1] / SR[0][i - 1][1]);
ok(dn && jmp < 0.02, 'ⓔ 판 양 q 가 늘수록 한 단위 더 값이 이어져 내려간다(q 를 1 % 걸음 · 단조 비증가 · 걸음당 하락 < 2 % — 계단 없음)', `가장 큰 한 걸음 하락 ${(jmp * 100).toFixed(2)} % · q 1 → 400: ${SR[0] ? SR[0][0][1].toFixed(3) + ' → ' + SR[0][SR[0].length - 1][1].toFixed(4) : ''}`);

// ── 미끼 ──
const baitRun = (mut) => child({ T1637_MUT: JSON.stringify(mut) });
let b;
b = baitRun(['den = E + S + D;', 'den = E + S;']);
ok(b.mut === 1 && !signs(b).d && signs(b).m && maxOk(b), `미끼 ① 분모에서 D 를 뺀 사본 — ⓐ 의 D 줄만 빨강(바꾼 자리 ${b.mut})`, `D 값열 ${JSON.stringify((b.dSeq || []).map((x) => +x.toFixed(3)))}`);
b = baitRun(['return den > 0 ? (E * eat + M) / den : eat;\n}', 'const _t = den > 0 ? (E * eat + M) / den : eat; const _o = oldFn ? oldFn() : 0; return _t > _o ? _t : _o;\n}']);
ok(b.mut === 1 && !maxOk(b), `미끼 ② max(먹는 값, …) 를 되살린 사본 — ⓓ 줄이 빨강(바꾼 자리 ${b.mut})`, `시장 100 배 ${(b.maxBig || 0).toFixed(3)} vs 기준 ${(b.base || 0).toFixed(3)}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
