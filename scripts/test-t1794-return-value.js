#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
require('./lib-pin-pre1212').apply();   // ★[T2269] 앞 글자 세계 지문 — 그 뒤 켬 기본 손잡이를 되돌림 '0' 으로(단언 무변 · lib 머리 참고)
// === scripts/test-t1794-return-value.js — T1794: 원정 값에 받아 올 짐의 값 차를 넣는다(손잡이 `T1794_RETURN_VALUE` · 끔 기본 · 켬 후보) ===
//   식(sim/economy-sim-v2.js `_t1794RetValue` 머리 주석): 원정 값 = 나가는 짐 이익 + 그 판 값으로 되사 올 짐의 값 차(모든 마을 같은 식 · 굶는 마을 갈래 0).
//   받아 올 짐 = 떠날 때 고르는 함수(`_departRetResV2`) → 정산 때 고르는 함수(`_settleRetResV2`) · 양 = 정산의 매도 · 매수 함수 · 값 차 = `_legProfitPerUnit`.
//   ① 끔 = 종전 — 손잡이 없음 · '0' · 'yes' 가 두 고르는 줄을 이름만 올리기 전 글자(`_departRetResV2` 첫 커밋의 앞)와 세계 지문 · 출발 목록이 같다 · 켬은 세계를 바꾼다
//   ② 손 셈 꼴 셋 — 나가는 짐 이익 < 0 이나 받아 올 짐 값 차가 더 커 떠남(그런 출발 ≥ 1 · 출발한 것은 다 받아 올 값 > 0) /
//      둘 다 합쳐 0 이하는 안 떠남(출발한 원정 값 > 0) / 받아 올 것이 없는 갈 곳(곳간 빈 갈 곳)은 받아 올 값 0 = 종전 셈 그대로
//   ③ 같은 함수 — 원정 값이 부르는 두 고르는 함수의 부르는 자리 수(글자) · 떠날 때 원정 값이 고른 받아 올 짐 = 실제 출발한 캐러밴의 받아 올 짐
//   ④ 메모 켬 = 메모 끔 — 같은 60날 세계(세계 지문 · 출발 목록 · 원정 값 하나하나 · 메모는 한 마을 고리 내내 살고 떠나면 내보낸 재화만 다시 잰다)
//   ⑤ 굶는 마을 갈래 없음 — 원정 값 줄에 굶음 신호가 없다(글자) · 굶음 신호만 바꾸고 고른 받아 올 짐이 같으면 같은 원정 값
//   ⑥ 미끼 둘(메모리 안 글자 바꿈) — 받아 올 값을 0 으로 두는 사본은 ② 빨강 · 메모를 갈 곳 하나로 묶는 사본은 ④ 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT_A = ['  return _legProfitPerUnit(buy.cost / buy.qty,', '  return 0 * _legProfitPerUnit(buy.cost / buy.qty,'];
const BAIT_B = ['  let e = memo.m.get(b);\n  if (!e) memo.m.set(b, e =', '  let e = memo.m.get(0);\n  if (!e) memo.m.set(0, e ='];
// 아이: 5마을 60날 세계(같은 기계 `createWorldV2` + `tickWorldV2`) — 글자를 바꿔 끼울 수 있게(앞 커밋 글자 · 미끼)
const CHILD = (src, bait, seed, probe) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V2)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const E=m.exports;
const w=E.createWorldV2({ seed:${seed}, villageCount: 5, namePool: ['가','나','다','라','마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
const dep=[], opt=[], O={n:0,negLaunch:0,badLaunch:0,noRet:0,noRetBad:0,pickSame:0,pickDiff:0,crisisPair:0,crisisBad:0};const pick={};
${probe ? `
const T=E._t1794;
w.onT1794=(d,a,b,r,out,ret,tot,N,NU,loss,tc,mv,dist,cr)=>{ O.n++; opt.push(+ret.toFixed(9));
  pick[d+'|'+a.v.name+'|'+b.v.name+'|'+r]=T.departRet(a,b,N,r,cr);
  if(O.noRet<40){ const bv=Object.assign(Object.create(Object.getPrototypeOf(b.v)),b.v,{storage:{}}); const v0=T.retValue(w,a,{v:bv,prices:b.prices},N,r,NU,loss,tc,mv,dist,cr,d,null); O.noRet++; if(v0!==0||out+v0!==out) O.noRetBad++; }
  if(O.crisisPair<200){ const p1=T.departRet(a,b,N,r,true),p0=T.departRet(a,b,N,r,false); if(p1===p0){ O.crisisPair++; const v1=T.retValue(w,a,b,N,r,NU,loss,tc,mv,dist,true,d,null),v0=T.retValue(w,a,b,N,r,NU,loss,tc,mv,dist,false,d,null); if(v1!==v0) O.crisisBad++; } } };
w.onTradeLeg=(L)=>{ const out=L.profitPerUnit*L.units; if(out<0) O.negLaunch++; if(!(L.profit>0)||(out<0&&!(L.profit-out>0))) O.badLaunch++;
  const k=L.day+'|'+L.from+'|'+L.to+'|'+L.res; if(k in pick){ if(pick[k]===L.ret) O.pickSame++; else O.pickDiff++; } };` : ''}
const seen=new Set();
for(let d=0;d<60;d++){ E.tickWorldV2(w); for(const c of w.caravans||[]){ if(seen.has(c.id)) continue; seen.add(c.id); dep.push([c.departDay,c.from.name,c.to.name,c.giveRes,+c.giveAmt.toFixed(6),c.returnRes||null]); } }
const fp=w.villages.map(v=>v.name+':'+v.npcs.length+'/'+Object.keys(v.storage).sort().map(k=>k+'='+(+v.storage[k]).toFixed(6)).join(',')).join(' ');
console.log(JSON.stringify({on:!!(E._t1794&&E._t1794.on),fp,dep,opt,O}));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1794_RETURN_VALUE', 'T1794_NO_MEMO']) delete e[k]; Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const same = (x, y) => x.fp === y.fp && JSON.stringify(x.dep) === JSON.stringify(y.dep);
const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 't1794-'));
console.log('T1794 — 원정 값에 받아 올 짐의 값 차(손잡이 `T1794_RETURN_VALUE`)');
try {
  const SEEDS = [7, 1020];
  console.log('\n① 끔 = 종전(두 고르는 줄을 이름만 올리기 전 글자와)');
  { const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'function _departRetResV2', '--reverse', '--', 'sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];   // ★[T1791] 처음 올린 커밋
    const ref = first ? first + '~1' : 'HEAD';
    const old = path.join(tmpDir, 'v2-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim-v2.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
    for (const seed of SEEDS) {
      const o = run(CHILD(old, null, seed, false), {});
      for (const [lab, env] of [['없음', {}], ["'0'", { T1794_RETURN_VALUE: '0' }], ["'yes'", { T1794_RETURN_VALUE: 'yes' }]]) {
        const n = run(CHILD(null, null, seed, false), env);
        ok(!n.on && same(o, n), `시드 ${seed} · 손잡이 ${lab} = 앞 글자(${ref.slice(0, 9)}) 세계 지문 · 출발 ${n.dep.length}건 같음`);
      }
      const on = run(CHILD(null, null, seed, false), { T1794_RETURN_VALUE: '1' });
      ok(on.on && !same(o, on), `시드 ${seed} · 켬('1')은 세계를 바꾼다(출발 ${o.dep.length} → ${on.dep.length}건)`);
    } }
  console.log('\n② 손 셈 꼴 셋 · ③ 같은 함수 · ⑤ 굶는 마을 갈래 없음 (켬 · 훅으로 읽음)');
  const P = {};
  for (const seed of SEEDS) {
    const r = P[seed] = run(CHILD(null, null, seed, true), { T1794_RETURN_VALUE: '1' }); const O = r.O;
    ok(O.n > 0 && O.negLaunch >= 1, `시드 ${seed} · 나가는 짐 이익 < 0 인데 떠난 원정 ${O.negLaunch}건(받아 올 짐 값 차가 더 큼 · 살핀 갈 곳 ${O.n})`);
    ok(O.badLaunch === 0, `시드 ${seed} · 떠난 원정은 다 원정 값 > 0 · 나가는 짐이 밑진 것은 다 받아 올 값 > 0(어긋남 ${O.badLaunch})`);
    ok(O.noRet > 0 && O.noRetBad === 0, `시드 ${seed} · 곳간이 빈 갈 곳 = 받아 올 값 0 = 종전 셈(${O.noRet}곳 · 어긋남 ${O.noRetBad})`);
    ok(O.pickSame > 0 && O.pickDiff === 0, `시드 ${seed} · 원정 값이 고른 받아 올 짐 = 출발한 캐러밴의 받아 올 짐(${O.pickSame}건 · 다름 ${O.pickDiff})`);
    ok(O.crisisPair > 0 && O.crisisBad === 0, `시드 ${seed} · 굶음 신호만 다르고 고른 짐이 같으면 같은 원정 값(${O.crisisPair}쌍 · 다름 ${O.crisisBad})`);
  }
  { const s = fs.readFileSync(V2, 'utf8'); const body = s.slice(s.indexOf('function _t1794RetValue('), s.indexOf('\n}\n', s.indexOf('function _t1794RetValue(')));
    const n = (t, x) => t.split(x).length - 1;
    ok(n(body, '_departRetResV2(') === 1 && n(body, '_settleRetResV2(') === 1 && n(body, '_impactSellV2(') === 1 && n(body, '_impactBuyV2(') === 1 && n(body, '_legProfitPerUnit(') === 1,
      '원정 값 = 떠날 때 · 정산 때 고르는 함수 · 매도 · 매수 · 값 차 함수를 한 번씩 부른다(사본 0)');
    ok(n(s, '_departRetResV2(') === 3 && n(s, '_settleRetResV2(') === 3, `두 고르는 함수의 자리 = 정의 1 + 실제 출발 · 정산 1 + 원정 값 1(${n(s, '_departRetResV2(')} · ${n(s, '_settleRetResV2(')})`);
    const line = s.split('\n').find((l) => l.includes('const totalProfit = profitPerUnit * N_units + _ret94;')) || '';
    ok(line && !/_crisisA|surplusEMA|starv|굶/.test(line.split('//')[0]), '원정 값 줄(이익 문이 읽는 수)에 굶음 신호 없음 — 굶는 마을 갈래 0'); }
  console.log('\n④ 메모 켬 = 메모 끔');
  for (const seed of SEEDS) {
    const nm = run(CHILD(null, null, seed, true), { T1794_RETURN_VALUE: '1', T1794_NO_MEMO: '1' });
    ok(same(P[seed], nm) && JSON.stringify(P[seed].opt) === JSON.stringify(nm.opt), `시드 ${seed} · 세계 지문 · 출발 ${nm.dep.length}건 · 원정 값 ${nm.opt.length}개 같음`);
  }
  console.log('\n⑥ 미끼');
  { const b = run(CHILD(null, BAIT_A, 7, true), { T1794_RETURN_VALUE: '1' });
    ok(b.O.negLaunch === 0, `미끼 A(받아 올 값 0) — 바꾼 자리 1 · ② 첫 줄 빨강(나가는 짐이 밑진 출발 ${b.O.negLaunch})`); }
  { const b = run(CHILD(null, BAIT_B, 7, true), { T1794_RETURN_VALUE: '1' });
    ok(!(same(P[7], b) && JSON.stringify(P[7].opt) === JSON.stringify(b.opt)), '미끼 B(메모를 갈 곳 하나로 묶음) — 바꾼 자리 1 · ④ 빨강(메모 켬 ≠ 메모 끔)'); }
} catch (e) { fail++; bad.push(String(e && e.message || e)); console.log('  ✗ ' + (e && e.stack || e)); }
try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) { /* 정리 */ }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
