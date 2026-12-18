#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t2284-tree-kg.js — T2284 ㉢: 큰 나무 한 그루를 고증 무게로(끔 기본 시안 손잡이 `T2284_TREE_F` · 재민 판정 전) ==========
//   지키는 것:
//   ① 끔(미설정 · '0' · 음수 · 숫자 아님) = 1 · `massKg` 가 종전 식 U × (2.5 + r/3) 그대로(같은 수 — 바이트)
//   ② 켬 6.5 = 큰 나무 kg 만 × 6.5 · 어린나무 그대로 · 굵기(단면)가 커져 판정 111 타 수가 는다(같은 한 자리를 읽음)
//   ③ 존 전리품(판정 111 끔 플레이어 · 헤드리스 `t325LootOf` 가 같은 `lootOfResource`) — 끔 = `3 + floor(r/3)` 단 그대로 · 켬 = 반올림(단 × 6.5) ·
//      잔가지 · 어린나무 · 바위 그대로. 정본 글자를 떼어 돌린다(존 안 띄움).
//   ④ 곁일 몸이 곳간에 넣는 kg(`villages _t2154Kg`) · 판정 111 켬 단 수(`_t1616Wood`)가 같은 `massKg` 를 부른다(사본 0) · 랩(economy-sim)은 어린나무 무게만 읽는다(랩 무동작).
//   ⑤ 미끼 둘(메모리 안 사본 · 파일 무변) — ⓐ fell-work 의 배수 칸을 1 로 → ② 빨강 ⓑ 존 전리품 줄을 뺀 사본 → ③ 빨강.
//   실행: node scripts/test-t2284-tree-kg.js   (존 안 띄움 · 몇 초)
if (require.main === module) require('./lib-port').noCentral();   // [T1288] 존 안 띄움 — 가드만(lint ⑯d)
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
const KNOBS = ['T2284_TREE_F', 'T1135_FUEL_EQ', 'T1616_FELL_WORK'];
const sub = (env, code) => {
  const e = Object.assign({}, process.env, env); delete e.NODE_OPTIONS;
  for (const k of KNOBS) if (!(k in env)) delete e[k];
  return JSON.parse(execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20 }).trim().split('\n').pop());
};
const FW_SRC = fs.readFileSync(path.join(ROOT, 'server', 'fell-work.js'), 'utf8');
const Z_SRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
// 미끼 사본 표 — 한 곳만 바꾼다
const MUT = {
  fw: [FW_SRC, "(kind === 'sapling' ? 1 : T2284_TREE_F)", '1'],
  zone: [Z_SRC, '    if (FellWork.T2284_TREE_F !== 1) l.wood = Math.round(l.wood * FellWork.T2284_TREE_F);', '    '],
};
const mutate = (name) => { const [src, a, b] = MUT[name]; return { src: src.replace(a, b), n: src.split(a).length - 1 }; };

// fell-work 를 글자로 싣는다(정본이거나 미끼 사본) — 아이 프로세스에서 env 로 손잡이를 준다
const FW_LOAD = (src) => `const Module=require('module'),path=require('path');const f=path.join(process.cwd(),'server','fell-work.js');const m=new Module(f,module);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(${JSON.stringify(src)},f);const FW=m.exports;`;
const FW_Q = `console.log(JSON.stringify({F:FW.T2284_TREE_F,t4:FW.massKg(4,'tree'),t12:FW.massKg(12,'tree'),t20:FW.massKg(20,'tree'),t12F:FW.massKg(12,'tree',2.2),s12:FW.massKg(12,'sapling'),
  S12:FW.sectionCm2(12,'tree','oak'),h12:FW.hitsToFell(FW.sectionCm2(12,'tree','oak'),FW.perHit('stone',0)),hs:FW.hitsToFell(FW.sectionCm2(12,'sapling','oak'),FW.perHit('stone',0))}));`;
const fwRun = (env, src) => sub(env, FW_LOAD(src || FW_SRC) + FW_Q);

console.log('\n=== T2284 ㉢ — 큰 나무 한 그루 고증 무게(끔 기본 시안) ===');
// ── ① 끔 ──
const off = fwRun({}), off0 = fwRun({ T2284_TREE_F: '0' }), offN = fwRun({ T2284_TREE_F: '-3' }), offX = fwRun({ T2284_TREE_F: 'yes' });
const old = (r, off_) => 3 * (off_ + r / 3);
ok(off.F === 1 && [off0, offN, offX].every((o) => JSON.stringify(o) === JSON.stringify(off)), '① 미설정 · 0 · 음수 · 숫자 아님 = 끔(같은 답)', `F ${off.F}`);
ok(off.t4 === old(4, 2.5) && off.t12 === old(12, 2.5) && off.t20 === old(20, 2.5) && off.s12 === old(12, 0.5) && off.t12F === old(12, 2.5) * 2.2,
  '① 끔 = 종전 식 U × (offset + r/3) × F 그대로(같은 부동소수)', `r 4 · 12 · 20 = ${off.t4} · ${off.t12} · ${off.t20} kg · 어린나무 ${off.s12}`);
// ── ② 켬 ──
const on = fwRun({ T2284_TREE_F: '6.5' });
const twoOk = (o, b) => o.F === 6.5 && Math.abs(o.t12 - b.t12 * 6.5) < 1e-9 && Math.abs(o.t20 - b.t20 * 6.5) < 1e-9 && Math.abs(o.t12F - b.t12F * 6.5) < 1e-9 && o.s12 === b.s12;
ok(twoOk(on, off), '② 켬 6.5 = 큰 나무 kg × 6.5 · 어린나무 그대로', `r 12 ${off.t12} → ${on.t12} kg · 어린나무 ${off.s12} → ${on.s12}`);
ok(on.S12 > off.S12 && on.h12 > off.h12 && on.hs === off.hs, '② ★자명 통과 금지 — 같은 한 자리를 읽어 단면 · 판정 111 타 수가 는다(어린나무 타 수 그대로)', `돌도끼 초보 r 12 ${off.h12} → ${on.h12}타 · 단면 ${off.S12.toFixed(0)} → ${on.S12.toFixed(0)} cm²`);
// ── ③ 존 전리품 ──
const zoneRun = (env, zsrc) => {
  const i0 = zsrc.indexOf('const T1135_W_BAR'), i1 = zsrc.indexOf('function lootOfResource(r, ctx) {'), i2 = zsrc.indexOf("  if (t === 'berry_bush') {", i1);
  if (!(i0 > 0 && i1 > i0 && i2 > i1)) return null;
  const snip = zsrc.slice(i0, i2) + '  return null;\n}\n';
  return sub(env, `${FW_LOAD(FW_SRC)}const FellWork=FW;const Weights=require('./server/weights');const _gidHash=()=>1;const ACORN_BYPRODUCT=0;const T1616_FELL_WORK=false;
${snip.replace(/require\('\.\/chunk'\)/g, "require('./server/chunk')")}
console.log(JSON.stringify({t8:lootOfResource({type:'tree',r:8,x:0,y:0}),t20:lootOfResource({type:'tree',r:20,x:0,y:0}),s4:lootOfResource({type:'sapling',r:4,x:0,y:0}),rock:lootOfResource({type:'rock',x:0,y:0})}));`);
};
const threeOk = (a, b) => !!a && !!b && a.t8.wood === 5 && a.t20.wood === 9 && b.t8.wood === Math.round(5 * 6.5) && b.t20.wood === Math.round(9 * 6.5) && b.t8.twig === a.t8.twig && JSON.stringify(b.s4) === JSON.stringify(a.s4) && JSON.stringify(b.rock) === JSON.stringify(a.rock);
const zOff = zoneRun({}, Z_SRC), zOn = zoneRun({ T2284_TREE_F: '6.5' }, Z_SRC);
ok(threeOk(zOff, zOn), '③ 존 전리품 — 끔 3 + floor(r/3) 단 그대로 · 켬 반올림(단 × 6.5) · 잔가지 · 어린나무 · 바위 그대로', zOff && zOn ? `r 8 ${zOff.t8.wood} → ${zOn.t8.wood}단 · r 20 ${zOff.t20.wood} → ${zOn.t20.wood}단` : '정본 글자 못 찾음');
ok(/t325LootOf: \(r\) => lootOfResource\(r\)/.test(Z_SRC) && (Z_SRC.match(/FellWork\.T2284_TREE_F/g) || []).length === 2, '③ 몸 · 헤드리스가 같은 `lootOfResource` · 존이 읽는 자리는 그 한 줄(fell-work 값 · 사본 0)');
// ── ④ 같은 한 자리 · 랩 무동작 ──
{
  const V = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  const E = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
  ok(/function _t2154Kg\(ent\) \{ try \{ const FW = require\('\.\/fell-work'\); return FW\.massKg\(ent\.r, ent\.type, 1, FW\.U_WOOD\);/.test(V)
     && /const _t1616Wood = \(r, kind\) => FellWork\.units\(FellWork\.massKg\(r\.r, kind, _t1616F\(\)\), _t1616D\(r\)\);/.test(Z_SRC),
     '④ 곁일 몸 곳간 kg(`_t2154Kg`) · 판정 111 단 수(`_t1616Wood`)가 같은 `massKg` 를 부른다');
  const calls = E.split('\n').filter((l) => /FW\.massKg\(/.test(l.replace(/\/\/.*$/, '')));
  ok(calls.length > 0 && calls.every((l) => /'sapling'/.test(l)) && !/T2284/.test(E), '④ 랩은 어린나무 무게만 읽는다 · 손잡이를 안 읽는다(랩 무동작)', `부름 ${calls.length}`);
}
// ── ⑤ 미끼 ──
{
  const m = mutate('fw'), r = fwRun({ T2284_TREE_F: '6.5' }, m.src);
  ok(m.n === 1 && !twoOk(r, off), '미끼 ⓐ — fell-work 배수 칸을 1 로 바꾼 사본 → ② 빨강', `바꾼 자리 ${m.n}`);
}
{
  const m = mutate('zone'), a = zoneRun({}, m.src), b = zoneRun({ T2284_TREE_F: '6.5' }, m.src);
  ok(m.n === 1 && !threeOk(a, b), '미끼 ⓑ — 존 전리품 줄을 뺀 사본 → ③ 빨강', `바꾼 자리 ${m.n}`);
}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
