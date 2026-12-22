#!/usr/bin/env node
// @regress
// @bait 1   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1746-sapling-value.js — T1746: 어린나무는 값으로 고른다(손잡이 `T1746_SAPLING_VALUE` · 끔 기본) ===
//   식(sim/economy-sim.js `T1746` 머리 주석): 켬(+ `T1734_CUT_CAP` + `T1741_CUT_MATURE`) = 그날 벰 상한에 하나 더 —
//   다 자란 그루 전부 + 어린나무는 그 몫을 곳간에 더한 뒤의 나무 값 ÷ 바탕이 R* (= 다 자란 kg ÷ 어린나무 kg) 로 내려올 때까지만.
//   ① 상한 함수 `t1746SapCap` — 값이 R* 밑이면 어린나무 0(상한 = 다 자란 그루) · 값이 높으면 R* 까지만(그 곳간에서 값 비 = R*) · 값이 아주 높으면 어린나무 전부 · 다 자란 그루는 늘 그대로
//   ② 끔 = 종전 — 랩 3날(T1734 + T1741 켬)을 "바꾼 줄만 이 커밋 앞 글자로 되돌린 사본"과 손잡이 없음 · '0' · 'yes' 로 돌려 t17 결과가 같다(★[T2345])
//   ③ 문 — 랩 3날에서 켬(셋 다)은 상한 함수를 부른다 · `T1741_CUT_MATURE` 가 꺼져 있으면 안 부른다
//   ④ 미끼 하나(메모리 안 글자 바꿈) — 어린나무 몫을 값으로 안 자르는 사본은 ① 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SIM = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1135_FUEL_EQ: '1', T1135_REGROW_K: '32', T1107_REGROW_K: '32', T1710_FUEL_FOREST: '1' };
const BAIT_A = 'return matU + Math.min(sapU, Math.max(0, (sR - S) / keep - matU));';
// ① 자식: 마을 하나의 무리 장부(날 0 에 벰 · 날 200 에 어린나무가 섬) + 값 곡선 꼴(p = base · (K ÷ S)) 로 상한을 묻는다
const BODY1 = (bait) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(SIM)};
let s=fs.readFileSync(P,'utf8');${bait ? `const a=${JSON.stringify(BAIT_A)};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,'return matU + sapU;');` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const V=m.exports;
const F=require(${JSON.stringify(path.join(ROOT, 'sim', 't1650-forest.json'))}).villages;const name=Object.keys(F).find(n=>F[n].S0>0);
const v={name};V.t1672Cut(v,0,1500);V.t1672Advance(v,200);
const T=V.t1617Trees(),Es=V.t1672SapKg(),R=T.Em/Es,L=v._t1672;const matU=(L.S0-L.stump-L.sap)*T.Em/T.U,sapU=L.sap*Es/T.U;
const curve=(K)=>({base:2,at:(S)=>2*Math.min(200,Math.max(0.05,K/Math.max(0.1,S))),hi:K/0.05});
const ask=(K,store)=>{v._world={t1650PriceFn:()=>curve(K)};return V.t1746SapCap(v,200,store);};
const store=50,keep=0.97;
const lo=ask(store*1.0,store), mid=ask((store+(matU+0.5*sapU)*keep)*R,store), hi=ask((store+(matU+sapU)*keep)*R*3,store);
const Kmid=(store+(matU+0.5*sapU)*keep)*R; const sMid=store+(mid)*keep; const rMid=curve(Kmid).at(sMid)/2;
console.log(JSON.stringify({R,matU,sapU,lo,mid,hi,rMid,sapBefore:L.sap}));`;
function run(args, env, opts) {
  const e = Object.assign({}, process.env, env); for (const k of Object.keys(env)) if (env[k] === null) delete e[k];
  const r = cp.spawnSync(process.execPath, args, Object.assign({ cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 26 }, opts || {}));
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('자식 실패'); }
  return r.stdout;
}
const last = (s) => JSON.parse(s.trim().split('\n').pop());
// ② ③ 자식: 랩 3날 — 글자를 바꿔 끼울 수 있게(앞 커밋 글자 · 문 셈)
const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 't1746-'));
function lab(env, swap, tag) {
  const pre = path.join(tmpDir, 'pre-' + tag + '.js'), out = path.join(tmpDir, 'out-' + tag + '.json');
  fs.writeFileSync(pre, `const fs=require('fs'),Module=require('module');const SW=${JSON.stringify(swap || {})};const orig=Module._extensions['.js'];
Module._extensions['.js']=function(m,fn){ if(SW[fn]!=null){ let s=SW[fn]; return m._compile(s,fn);} if(fn===${JSON.stringify(SIM)}){ let s=fs.readFileSync(fn,'utf8'); const a='function t1746SapCap(v, day, store) {'; if(s.includes(a)) s=s.replace(a,a+' global.__N1746=(global.__N1746||0)+1;'); return m._compile(s,fn);} return orig(m,fn); };
process.on('exit',()=>{ try{ const j=JSON.parse(fs.readFileSync(${JSON.stringify(out)},'utf8')); fs.writeFileSync(${JSON.stringify(out)}+'.n',String(global.__N1746||0)); }catch(e){} });`);
  const e = Object.assign({}, BASE, { T17_JSON: out, LAB_SEEDCACHE: process.env.LAB_SEEDCACHE || path.join(tmpDir, 'seedcache.json'), T1734_CUT_CAP: '1', T1741_CUT_MATURE: '1', T1746_SAPLING_VALUE: null }, env);
  run(['-r', pre, path.join(ROOT, 'scripts', 't17-metrics.js'), '3', '1020'], e);
  const j = JSON.parse(fs.readFileSync(out, 'utf8')); const n = +fs.readFileSync(out + '.n', 'utf8');
  return { j, n };
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
console.log('T1746 — 어린나무는 값으로 고른다(손잡이 `T1746_SAPLING_VALUE`)');
try {
  console.log('\n① 상한 함수');
  { const r = last(run(['-e', BODY1(false)], BASE));
    ok(r.sapU > 0 && Math.abs(r.lo - r.matU) < 1e-9, `값이 R* 밑 — 어린나무 0 · 상한 = 다 자란 그루 ${r.matU.toFixed(2)} 단(R* ${r.R.toFixed(3)})`);
    ok(r.mid > r.matU + 1e-6 && r.mid < r.matU + r.sapU - 1e-6 && Math.abs(r.rMid - r.R) < 1e-6, `값이 높음 — R* 까지만(어린나무 ${(r.mid - r.matU).toFixed(2)} / ${r.sapU.toFixed(2)} 단 · 더한 뒤 값 비 ${r.rMid.toFixed(4)})`);
    ok(Math.abs(r.hi - (r.matU + r.sapU)) < 1e-9, `값이 아주 높음 — 어린나무 전부(${r.hi.toFixed(2)} 단)`); }
  console.log('\n② 끔 = 종전(앞 커밋 글자와)');
  { const base = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1746_SAPLING_VALUE', '--reverse', '--', 'sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];   // ★[T1746] 처음 넣은 커밋(`-1` 은 --reverse 앞에 걸려 마지막 커밋을 줬다)
    const ref = base ? base + '~1' : 'HEAD';
    const show = (f) => cp.spawnSync('git', ['show', ref + ':' + f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 27 }).stdout;
    //   ★[T2345] 앞 커밋 파일을 통째로 끼우면 그 뒤 켬 기본이 된 다른 손잡이(T1964 마른 들 · T2112 …)까지 옛것이 되어 늘 빨강이다(12-09 land1132 부터 ·
    //     이 하네스는 CI 밖이라 안 보였다). 재는 뜻은 "이 손잡이가 끔이면 그 줄이 종전 글자와 같은 답"이다 → 지금 글자에서 T1746 이 바꾼 **그 줄만** 앞 커밋 글자로 되돌린 사본과 견준다.
    const LINE = /^  const L = t1650Labor\(.*$/mg, now = fs.readFileSync(SIM, 'utf8'), oldL = show('sim/economy-sim.js').match(LINE) || [], nowL = now.match(LINE) || [];
    const one = oldL.length === 1 && nowL.length === 1 && nowL[0].includes('T1746_SAPLING_VALUE') && !oldL[0].includes('T1746');
    const sw = { [SIM]: one ? now.replace(nowL[0], () => oldL[0]) : '' };
    if (!one) throw new Error(`종전 줄 자리 — 앞 커밋 ${oldL.length} · 지금 ${nowL.length}(1 · 1 이어야)`);
    const prev = lab({}, sw, 'prev'), cur = lab({}, null, 'none');
    const same = (x) => JSON.stringify(x.j) === JSON.stringify(prev.j);
    ok(one && same(cur) && cur.n === 0, '손잡이 없음 = 그 줄만 앞 커밋(' + ref.slice(0, 9) + ') 글자로 되돌린 사본과 같음 · 상한 함수 안 부름');
    ok(same(lab({ T1746_SAPLING_VALUE: '0' }, null, 'z')), "'0' = 종전");
    ok(same(lab({ T1746_SAPLING_VALUE: 'yes' }, null, 'y')), "'yes' = 종전"); }
  console.log('\n③ 문');
  { const on = lab({ T1746_SAPLING_VALUE: '1' }, null, 'on'), no41 = lab({ T1746_SAPLING_VALUE: '1', T1741_CUT_MATURE: null }, null, 'no41');
    ok(on.n > 0, `켬(T1734 + T1741 + T1746) — 상한 함수를 부름(${on.n} 번)`);
    ok(no41.n === 0, '`T1741_CUT_MATURE` 끔 — 안 부름'); }
  console.log('\n④ 미끼 — 어린나무 몫을 값으로 안 자르는 사본');
  { const b = last(run(['-e', BODY1(true)], BASE)); ok(!(Math.abs(b.lo - b.matU) < 1e-9), `미끼 — 바꾼 자리 1 · ① 값 낮음 빨강(상한 ${b.lo.toFixed(2)} ≠ 다 자란 그루 ${b.matU.toFixed(2)})`); }
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
console.log(`\n=== T1746: 통과 ${pass} · 실패 ${fail} ===`);
if (fail) { console.log('실패: ' + bad.join(' | ')); process.exit(1); }
