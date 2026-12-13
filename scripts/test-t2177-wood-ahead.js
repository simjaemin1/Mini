#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2177-wood-ahead.js — 나무 목표가 다가오는 겨울 땔감을 읽게 `T2177_WOOD_AHEAD`(끔 기본) ===
//
// ★왜 [T2179 · S16 T2177]
//   나무 목표의 생존 몫 항(v2 `_t1725Subs` 나무 갈래 = 사람 × 0.05 × 30)은 사람 수만 읽어 12월 첫날 곳간이 겨울 석 달 땔감의 9 ~ 12 % 였다.
//   켜면 그 항이 max(종전, 그날 1인 땔감 바탕 `v._t2177B` × 다가오는 H 날 (1 + 한랭 가중 × 추위) 합 `v._t2177Ah`) — 한 자리.
//
// ★★이 하네스가 지키는 것
//   ⓐ 끔(미설정 · '0') = 종전: 손잡이 0 · `_t1725Subs` 나무 = subs × 30(바탕 · 합 칸이 서 있어도) · 마을 몸통 줄이 합 칸을 안 세움
//   ⓑ 켬 '1' = H 90 · 나무 = max(종전, 바탕 × 합) · 나무 밖 품목은 종전 · 바탕 칸이 없으면 종전
//   ⓒ 마을 몸통 줄 그대로: 여름 날(합 = 90 · 추위 0) ↔ 초겨울 날(합 > 90) · 합 = Σ(1 + 0.6 × coldStressAt(날 + t))
//   ⓓ 수를 준 꼴: '45' = H 45 · 'x' · '-3' = 끔
//   ⓔ 자리: 손잡이 읽기 하나 · 바탕 줄 하나 · 몸통 줄 하나 · 목표 갈래 하나 · 번들 · 랩 두 벌에 같은 글자
//   ⓕ 미끼: 목표 갈래를 종전으로 되돌린 사본 → ⓑ 빨강 · 몸통 줄의 추위 가중을 0 으로 바꾼 사본 → ⓒ 빨강
//
// 실행: node scripts/test-t2177-wood-ahead.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const V1 = path.join(ROOT, 'sim', 'economy-sim.js');
const V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const S1 = fs.readFileSync(V1, 'utf8'), S2 = fs.readFileSync(V2, 'utf8');
const cnt = (s, x) => s.split(x).length - 1;
const lineOf = (src, head) => { const i = src.indexOf(head); if (i < 0) return ''; const a = src.lastIndexOf('\n', i) + 1; return src.slice(a, src.indexOf('\n', i)); };
const BODY = lineOf(S2, 'if (v1.T2177_WOOD_AHEAD) { let _s = 0;');
const GATE = "if (v1.T2177_WOOD_AHEAD && r === 'wood' && v._t2177Ah > 0 && v._t2177B > 0) return Math.max(_t1725Subs0(v, r, subs), v._t2177B * v._t2177Ah);";

if (process.env.T2177_CHILD === '1') {
  const Module = require('module'); const _c = Module.prototype._compile;
  const MUT = process.env.T2177_MUT ? JSON.parse(process.env.T2177_MUT) : [];
  Module.prototype._compile = function (content, filename) {
    if (filename === V2) {
      for (const [a, b] of MUT) { const n = content.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n, a: a.slice(0, 80) })); process.exit(0); } content = content.replace(a, b); }
      const body = (() => { const i = content.indexOf('if (v1.T2177_WOOD_AHEAD) { let _s = 0;'); if (i < 0) return ''; return content.slice(i, content.indexOf('\n', i)); })();
      content += `\nmodule.exports.__t2177Subs = _t1725Subs;\nmodule.exports.__t2177Cs = coldStressAt;\nmodule.exports.__t2177Body = function (v, world, _elev) { ${body}\n return v._t2177Ah; };\n`;
    }
    return _c.call(this, content, filename);
  };
  const log = console.log; console.log = () => {};
  const v2 = require(V2), v1 = require(V1);
  console.log = log;
  const out = { H: v1.T2177_WOOD_AHEAD, W: v1.FUEL_COLD_W_T2179 };
  const N = 40, subs = 0.05 * N;
  const mk = (B, Ah) => ({ npcs: new Array(N).fill({}), storage: {}, _t2177B: B, _t2177Ah: Ah });
  out.woodOld = v2.__t2177Subs(mk(undefined, undefined), 'wood', subs);
  out.woodSet = v2.__t2177Subs(mk(3.4, 100), 'wood', subs);
  out.woodSmall = v2.__t2177Subs(mk(0.001, 100), 'wood', subs);
  out.foodSet = v2.__t2177Subs(mk(3.4, 100), 'food', subs);
  out.woodNoB = v2.__t2177Subs(mk(undefined, 100), 'wood', subs);
  const sum = (d) => { let s = 0; for (let t = 1; t <= (v1.T2177_WOOD_AHEAD || 90); t++) s += 1 + 0.6 * v2.__t2177Cs(d + t, 0); return s; };
  const v = {}; out.bodySummer = v2.__t2177Body(v, { day: 100 }, 0); out.sumSummer = sum(100);
  const w = {}; out.bodyWinter = v2.__t2177Body(w, { day: 250 }, 0); out.sumWinter = sum(250);
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) { pass++; console.log('  ✓ ' + m + (x !== undefined ? '  ' + x : '')); } else { fail++; console.log('  ✗ ' + m + (x !== undefined ? '  ' + x : '')); } };
function child(env, mut) {
  const e = Object.assign({}, process.env, { T2177_CHILD: '1', T1725_WOOD_NEED: '0' }); delete e.T2177_WOOD_AHEAD;   // ★[T2203] T1725 켬 기본 — 종전 팔은 `'0'`(끔 기본 때와 같은 판)
  Object.assign(e, env); if (mut) e.T2177_MUT = JSON.stringify(mut);
  const r = spawnSync(process.execPath, [__filename], { env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  try { return JSON.parse(r.stdout); } catch (x) { return { err: (r.stderr || '').slice(-400) }; }
}
const near = (a, b) => Math.abs(a - b) < 1e-9;

console.log('ⓐ 끔(미설정 · =0) = 종전');
for (const env of [{}, { T2177_WOOD_AHEAD: '0' }]) {
  const o = child(env); const tag = env.T2177_WOOD_AHEAD === undefined ? '미설정' : '=0';
  ok(o.H === 0, `${tag}: 손잡이 0`, o.H);
  ok(near(o.woodOld, 0.05 * 40 * 30) && near(o.woodSet, 0.05 * 40 * 30), `${tag}: 나무 목표 = subs × 30(바탕 · 합 칸이 서 있어도)`, `${o.woodOld} · ${o.woodSet}`);
  ok(o.bodySummer === undefined && o.bodyWinter === undefined, `${tag}: 마을 몸통 줄이 합 칸을 안 세움`);
}
console.log('ⓑ 켬 =1 → H 90 · max(종전, 바탕 × 합)');
const on = child({ T2177_WOOD_AHEAD: '1' });
ok(on.H === 90 && on.W === 0.6, 'H 90 · 한랭 가중 0.6(FUEL_COLD_W)', `${on.H} · ${on.W}`);
ok(near(on.woodSet, 340), '나무 = 바탕 3.4 × 합 100 = 340(> 종전 60)', on.woodSet);
ok(near(on.woodSmall, 60), '바탕 × 합이 종전보다 작으면 종전 60', on.woodSmall);
ok(near(on.foodSet, 60), '나무 밖 품목(food)은 종전', on.foodSet);
ok(near(on.woodNoB, 60), '바탕 칸이 아직 없으면(첫날) 종전', on.woodNoB);
console.log('ⓒ 마을 몸통 줄 — 여름 ↔ 초겨울');
ok(near(on.bodySummer, on.sumSummer) && near(on.bodyWinter, on.sumWinter), '몸통 줄 = Σ(1 + 0.6 × coldStressAt(날 + t))', `${on.bodySummer} · ${on.bodyWinter}`);
ok(on.bodySummer >= 90 && on.bodyWinter > on.bodySummer + 5, '여름 날 합 ≈ 90 · 초겨울 날 합이 더 큼', `${(+on.bodySummer).toFixed(2)} ↔ ${(+on.bodyWinter).toFixed(2)}`);
console.log('ⓓ 수를 준 꼴');
ok(child({ T2177_WOOD_AHEAD: '45' }).H === 45, "'45' = H 45");
ok(child({ T2177_WOOD_AHEAD: 'x' }).H === 0 && child({ T2177_WOOD_AHEAD: '-3' }).H === 0, "'x' · '-3' = 끔");
console.log('ⓔ 자리');
ok(cnt(S1, "process.env.T2177_WOOD_AHEAD") === 1, '손잡이 읽기 하나(economy-sim.js)');
ok(cnt(S1, 'if (T2177_WOOD_AHEAD) v._t2177B = _homeN * _firewoodPC();') === 1, '바탕 줄 하나(연료 단계)');
ok(BODY !== '' && cnt(S2, 'if (v1.T2177_WOOD_AHEAD) { let _s = 0;') === 1, '몸통 줄 하나(v2 마을 몸통)');
ok(cnt(S2, GATE) === 1, '목표 갈래 하나(`_t1725Subs`)');
const BUN = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(cnt(BUN, GATE) === 1 && cnt(BUN, 'if (T2177_WOOD_AHEAD) v._t2177B = _homeN * _firewoodPC();') === 1, '번들에 같은 글자');
for (const f of fs.readdirSync(path.join(ROOT, 'lab')).filter((x) => x.endsWith('.html'))) {
  const L = fs.readFileSync(path.join(ROOT, 'lab', f), 'utf8'); if (!L.includes('function _t1725Subs')) continue;
  ok(cnt(L, GATE) === 1, `랩 ${f} 에 같은 글자`);
}
console.log('ⓕ 미끼(바꾼 자리를 되돌린 사본이 빨강이어야)');
const b1 = child({ T2177_WOOD_AHEAD: '1' }, [[GATE, '']]);
ok(!b1.mutErr && !near(b1.woodSet, 340), '미끼 1: 목표 갈래를 종전으로 바꾼 자리 → ⓑ 빨강(340 아님)', b1.woodSet);
const b2 = child({ T2177_WOOD_AHEAD: '1' }, [['_s += 1 + v1.FUEL_COLD_W_T2179 * coldStressAt', '_s += 1 + 0 * coldStressAt']]);
ok(!b2.mutErr && !near(b2.bodyWinter, on.sumWinter), '미끼 2: 몸통 줄 추위 가중 0 으로 바꾼 자리 → ⓒ 빨강', b2.bodyWinter);
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
