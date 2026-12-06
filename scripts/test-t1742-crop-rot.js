#!/usr/bin/env node
// @bait 1
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// === scripts/test-t1742-crop-rot.js — T1742: 밭 작물은 쌓인 양으로 더 빨리 안 썩는다(`T1742_CROP_ROT` · economy-sim-v2 `tickDecay`) ===
//  ① 켬 — 콩 곳간이 과잉 문턱(목표 × xm)의 열 배여도 하루 율 = 기본 율(0.001) · 보리는 기본 율 × 옹기 몫(진흙 충족 → 0.7)
//  ② 켬 — 새 작물 여섯이 썩는다(피 · 율무 · 조 = 기장 율 · 팥 · 들깨 = 콩 율 · 박 = 채소 율) — 표 `T1742_CROPS`
//  ③ 켬 — 작물 아닌 품목(food · fish · meat · wood · hide)은 끔과 같은 값(가속 그대로)
//  ④ 끔 — 콩은 가속을 받는다(율 > 기본 · 식 그대로) · 새 작물은 안 썩는다 · 손잡이 값 false
//  ⑤ 글자 — 손잡이 줄 · 과잉 줄의 켬 갈래 · 번들(economy-engine.browser.js)에도 같은 줄
//  미끼(파일 안): 과잉 줄의 켬 갈래를 뺀 사본(적재 때 글자를 바꿈)을 켬으로 돌리면 ① 콩 율이 기본 율이 아니어야 한다(빨강).
//  `T1742_MUTANT=1` 은 밖에서 거는 같은 미끼(이 판 전체가 빨강).
// 실행: node scripts/test-t1742-crop-rot.js
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const R9 = (x) => +(+x).toFixed(9);
if (process.argv[2] === '--kid') {
  if (process.env.T1742_BAIT === '1') {   // 미끼 사본 — economy-sim-v2.js 를 적재할 때 과잉 줄의 켬 갈래를 걷는다(파일은 안 바뀜)
    const M = require('module'), orig = M._extensions['.js'];
    M._extensions['.js'] = function (mod, fn) { if (fn.endsWith(path.join('sim', 'economy-sim-v2.js'))) { const t = fs.readFileSync(fn, 'utf8').replace('(_founding || (T1742_CROP_ROT && Object.prototype.hasOwnProperty.call(T1742_CROPS, r))) ? 0', '(_founding) ? 0'); return mod._compile(t, fn); } return orig(mod, fn); };
  }
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js'));
  const N = 10, mk = (st) => ({ name: 'x', npcs: Array.from({ length: N }, () => ({})), storage: Object.assign({}, st), _consEMA: {} });
  const big = { soybean: 5000, barley: 3000, sorghum: 4000, barnyard_millet: 900, adlay: 900, foxtail_millet: 900, azuki: 900, perilla: 900, gourd: 900,
    food: 4000, fish: 800, meat: 500, wood: 9000, hide: 600 };
  const v = mk(big); V2.tickDecay(v);
  const vc = mk(Object.assign({}, big, { clay: 1000 })); for (let i = 0; i < 1; i++) V2.tickDecay(vc);   // 진흙 충족(첫날 EMA = 1)
  process.stdout.write('@@T1742@@' + JSON.stringify({ on: V2.T1742_CROP_ROT, crops: V2.T1742_CROPS, mut: process.env.T1742_MUTANT === '1',
    a: Object.fromEntries(Object.entries(v.storage).map(([k, x]) => [k, R9(x)])), c: Object.fromEntries(Object.entries(vc.storage).map(([k, x]) => [k, R9(x)])), pot: R9(vc._potteryR) }));
  process.exit(0);
}
const kid = (env) => { const o = execFileSync(process.execPath, [__filename, '--kid'], { env: Object.assign({}, process.env, env), encoding: 'utf8' }); return JSON.parse(o.slice(o.indexOf('@@T1742@@') + 9)); };
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) bad++; };
const OFF = kid({ T1742_CROP_ROT: '' }), ON = kid({ T1742_CROP_ROT: '1' });
const mutant = process.env.T1742_MUTANT === '1';
const rate = (o, k, s0) => 1 - o.a[k] / s0;
// 미끼: 켬 판의 콩 값을 끔 꼴(가속)로 바꿔 끼운다
if (mutant) { ON.a.soybean = OFF.a.soybean; console.log('  (미끼: 켬 판 콩 값을 가속 꼴로 되살림)'); }
console.log('① 켬 — 과잉이어도 기본 율');
ok(Math.abs(rate(ON, 'soybean', 5000) - 0.001) < 1e-12, `콩 5,000(10명 문턱 120 의 ${Math.round(5000 / 120)}배) 하루 율 ${R9(rate(ON, 'soybean', 5000))} = 0.001`);
ok(Math.abs(rate(ON, 'sorghum', 4000) - 0.001) < 1e-12, `수수 하루 율 ${R9(rate(ON, 'sorghum', 4000))} = 0.001`);
ok(Math.abs((1 - ON.c.barley / 3000) - 0.0012 * (1 - 0.3 * Math.min(1, ON.pot))) < 1e-12, `보리(진흙 충족 ${ON.pot}) 율 ${R9(1 - ON.c.barley / 3000)} = 0.0012 × 옹기 몫`);
console.log('② 켬 — 새 작물 여섯이 가까운 품목 율로 썩는다');
const want = { barnyard_millet: 0.001, adlay: 0.001, foxtail_millet: 0.001, azuki: 0.001, perilla: 0.001, gourd: 0.0015 };
for (const [k, w] of Object.entries(want)) ok(Math.abs(rate(ON, k, 900) - w) < 1e-12, `${k} → ${ON.crops[k]} 율 ${R9(rate(ON, k, 900))} = ${w}`);
console.log('③ 켬 — 작물 아닌 품목은 끔과 같다');
for (const k of ['food', 'fish', 'meat', 'wood', 'hide']) ok(ON.a[k] === OFF.a[k] && ON.c[k] === OFF.c[k], `${k} ${ON.a[k]} = ${OFF.a[k]}`);
console.log('④ 끔 — 종전 꼴');
ok(OFF.on === false && ON.on === true, '손잡이 값 끔 false · 켬 true');
ok(rate(OFF, 'soybean', 5000) > 0.01, `끔 콩 하루 율 ${R9(rate(OFF, 'soybean', 5000))} > 기본(가속)`);
ok(['barnyard_millet', 'adlay', 'foxtail_millet', 'azuki', 'perilla', 'gourd'].every((k) => OFF.a[k] === 900), '끔 새 작물 여섯은 안 썩는다(900 그대로)');
console.log('⑤ 글자');
const src = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim-v2.js'), 'utf8'), bun = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
const L1 = "const T1742_CROP_ROT = (typeof process !== 'undefined' && process.env && process.env.T1742_CROP_ROT === '1');";
const L2 = '(_founding || (T1742_CROP_ROT && Object.prototype.hasOwnProperty.call(T1742_CROPS, r))) ? 0';
ok(src.includes(L1) && src.includes(L2), 'economy-sim-v2.js 손잡이 줄 · 과잉 줄 켬 갈래');
ok(bun.includes(L1) && bun.includes(L2), '번들에도 같은 줄(build-econ-bundle 다시 구움)');
console.log('⑥ 미끼');
{ const B = kid({ T1742_CROP_ROT: '1', T1742_BAIT: '1' }); const n = B.a.soybean !== ON.a.soybean ? 1 : 0, red = !(Math.abs(rate(B, 'soybean', 5000) - 0.001) < 1e-12);
  ok(n === 1 && red, `미끼 — 과잉 줄 켬 갈래를 뺀 사본 → ① 콩 율 빨강(${R9(rate(B, 'soybean', 5000))})`, `바꾼 자리 ${n}`); }
console.log(bad ? `✗ ${bad} 실패` : '✓ T1742 다 통과');
process.exit(bad ? 1 : 0);
