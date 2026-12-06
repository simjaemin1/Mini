#!/usr/bin/env node
// @regress
// @bait 1   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1741-cut-mature.js — T1741: 판정 재료용 팔 "큰 나무 먼저"(손잡이 `T1741_CUT_MATURE` · 끔 기본) ===
//   식(sim/economy-sim.js `T1741` 머리 주석): 켬 = `t1672Cut` 이 큰 나무(S0 − 그루터기 − 어린나무)를 먼저 베고 큰 나무가 없을 때만 어린나무.
//   ① 차례 — 어린나무가 선 무리 장부에서 켬은 어린나무를 안 건드리고 큰 나무만 줄인다 · 큰 나무를 다 베면 그다음 어린나무 · 끔은 어린나무부터
//   ② 끔 = 종전 — 같은 베기 줄을 이 커밋 앞 글자(`git show <앞>:sim/economy-sim.js`)와 손잡이 없음 · '0' · 'yes' 로 돌려 벤 그루 · 장부가 비트까지 같다
//   ③ 미끼 하나(메모리 안 글자 바꿈) — 켬 문을 닫은 사본(`if (false)`)은 ① 켬이 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SIM = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1135_FUEL_EQ: '1', T1135_REGROW_K: '32' };
// 자식: 마을 하나의 무리 장부로 베기 줄을 돈다 — 날 0 에 1,500 kg(어린나무 0 → 큰 나무) · 날 200 에 어린나무가 선 뒤 S kg 두 번
const BODY = (simPath, bait) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(simPath)};
let s=fs.readFileSync(P,'utf8');${bait ? `const a="if (T1741_CUT_MATURE) {";if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,"if (false) {");` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const V=m.exports;
const F=require(${JSON.stringify(path.join(ROOT, 'sim', 't1650-forest.json'))}).villages;const name=Object.keys(F).find(n=>F[n].S0>0);
const v={name};const out=[];const snap=(t)=>{const L=v._t1672;out.push([t,L.stump,L.sap,L.S0-L.stump-L.sap]);};
snap(V.t1672Cut(v,0,1500));V.t1672Advance(v,200);snap(null);snap(V.t1672Cut(v,200,300));
const big=(v._t1672.S0-v._t1672.stump-v._t1672.sap)*V.t1617Trees().Em;snap(V.t1672Cut(v,201,big+200));
console.log(JSON.stringify({on:V.T1741_CUT_MATURE===true,out}));`;
function child(env, simPath, bait) {
  const e = Object.assign({}, process.env, BASE, env); for (const k of Object.keys(env)) if (env[k] === null) delete e[k];
  if (!('T1741_CUT_MATURE' in env)) delete e.T1741_CUT_MATURE;
  const r = cp.spawnSync(process.execPath, ['-e', BODY(simPath || SIM, bait)], { cwd: ROOT, env: e, encoding: 'utf8' });
  if (r.status !== 0) { console.log(r.stderr.slice(-1500)); throw new Error('자식 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
function order(R) {   // out: [0] 날 0 베기 · [1] 날 200 단계 뒤 · [2] 300 kg · [3] 큰 나무 다 + 200 kg
  const a = R.out[1], b = R.out[2], c = R.out[3];
  return { sapBefore: a[2], sapAfter: b[2], matDrop: a[3] - b[3], sapAfterBig: c[2], matAfterBig: c[3] };
}
console.log('T1741 — 판정 재료용 팔 "큰 나무 먼저"(손잡이 `T1741_CUT_MATURE`)');
const on = child({ T1741_CUT_MATURE: '1' }), off = child({});
console.log('\n① 차례');
{ const o = order(on), f = order(off);
  ok(on.on && o.sapBefore > 0 && Math.abs(o.sapAfter - o.sapBefore) < 1e-12 && o.matDrop > 0, `켬 — 어린나무 ${o.sapBefore.toFixed(2)} 그대로 · 큰 나무만 ${o.matDrop.toFixed(2)} 그루 줆`);
  ok(o.matAfterBig < 1e-9 && o.sapAfterBig < o.sapBefore, `켬 — 큰 나무를 다 베면 그다음 어린나무(큰 나무 ${o.matAfterBig.toFixed(3)} · 어린나무 ${o.sapBefore.toFixed(2)} → ${o.sapAfterBig.toFixed(2)})`);
  ok(!off.on && f.sapAfter < f.sapBefore, `끔 — 어린나무부터(${f.sapBefore.toFixed(2)} → ${f.sapAfter.toFixed(2)})`); }
console.log('\n② 끔 = 종전(앞 커밋 글자와 비트까지)');
{ let prev = null; const base = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1741_CUT_MATURE', '--reverse', '--', 'sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];   // ★[T1746] 처음 넣은 커밋(`-1` 은 --reverse 앞에 걸려 마지막 커밋을 줬다)
  const ref = base ? base + '~1' : 'HEAD';
  const old = cp.spawnSync('git', ['show', ref + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 27 }).stdout;
  const tmp = path.join(ROOT, 'sim', '.t1741-old-economy-sim.js'); fs.writeFileSync(tmp, old);
  try { prev = child({}, tmp); } finally { fs.rmSync(tmp, { force: true }); }
  const same = (x) => JSON.stringify(x.out) === JSON.stringify(prev.out);
  ok(!old.includes('T1741_CUT_MATURE') && same(off), '손잡이 없음 = 앞 커밋(' + ref.slice(0, 9) + ') 글자와 같음');
  ok(same(child({ T1741_CUT_MATURE: '0' })), "'0' = 종전");
  ok(same(child({ T1741_CUT_MATURE: 'yes' })), "'yes' = 종전"); }
console.log('\n③ 미끼 — 켬 문을 닫은 사본');
{ const b = order(child({ T1741_CUT_MATURE: '1' }, null, true)); ok(!(Math.abs(b.sapAfter - b.sapBefore) < 1e-12 && b.matDrop > 0), '미끼 켬 문 닫음 — 바꾼 자리 1 · ① 켬 빨강(어린나무 ' + b.sapBefore.toFixed(2) + ' → ' + b.sapAfter.toFixed(2) + ')'); }
console.log(`\n=== T1741: 통과 ${pass} · 실패 ${fail} ===`);
if (fail) { console.log('실패: ' + bad.join(' | ')); process.exit(1); }
