#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t1537-ore-fix-on.js — T1249 고침(`T1249_ORE_FIX`) 켬 기본 전환 · 명시 '0' = 종전 끔 기본 바이트 (T1537) ===
//
// ★무엇을 보나(마을 하나 · econ 만 · 30날 · 같은 씨 — 판마다 자식 프로세스: 쪼개기 손잡이는 모듈 상수라 한 프로세스에서 못 바꾼다)
//   ① 기본(손잡이 안 줌) = 켬 — 조성 모르는 광산촌(`land.oreMix` 없음 = 랩 · CLI)에 광부가 선다 · 대장장이 0 · 곳간 목재가 산다
//   ② 명시 '0' = 종전 끔 기본과 바이트 같다 — 참조는 이 파일 안 옛 엔진 사본(`t1249On` 한 줄만 옛 글자로 되돌린 것)을 손잡이 없이 돌린 판
//   ③ 조성을 아는 마을(지도 · 서버)은 기본 ↔ '0' 같다 — 켬 전환이 서버 · 실지도 판을 안 건드린다
// ★미끼(이 파일 안 — 엔진 사본 · `t1249On` 한 줄만 바꿈): ⓐ 늘 끔 사본(광산촌 광부 0 = 종전) → ① 빨강
//   ⓑ '0' 을 무시하고 늘 켬 사본('0' 판이 옛 바이트와 다르다) → ② 빨강 — 둘 다 바꾼 자리 1 을 센다.
// 실행: node scripts/test-t1537-ore-fix-on.js   (몇 초)
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SIM = path.join(ROOT, 'sim', 'economy-sim.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// 지금 엔진의 `t1249On` 한 줄(켬 기본)과 옛 줄(끔 기본 — T1249 착지 글자 그대로)
const NEW_LINE = "function t1249On() { const x = _allocKnob('T1249_ORE_FIX'); return x !== '0'; }";
const OLD_LINE = "function t1249On() { const x = _allocKnob('T1249_ORE_FIX'); return x !== null && x !== '' && x !== '0'; }";

// 자식: (Q_FROM → Q_TO 로 한 줄 바꾼) 엔진을 진짜 경로 이름으로 싣고 → 마을 하나(광산촌 — 광맥 1.5 · 인구 40) 30날
//   → 직업 수 · 원석 합 · 곳간 목재 · 곳간 전부(바이트 견주기용) · 바꾼 자리 수
const KID = `
const Module=require('module'), fs=require('fs'), path=require('path');
const fn=${JSON.stringify(SIM)}; let src=fs.readFileSync(fn,'utf8'), n=0;
if(process.env.Q_FROM){ n=src.split(process.env.Q_FROM).length-1; src=src.split(process.env.Q_FROM).join(process.env.Q_TO); }
const m=new Module(fn,null); m.filename=fn; m.paths=Module._nodeModulePaths(path.dirname(fn)); require.cache[fn]=m; m._compile(src,fn); m.loaded=true;
const E=require(fn), V2=require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim-v2.js'))});
const OG=require(${JSON.stringify(path.join(ROOT, 'server', 'ore-goods'))});
const mix=process.env.Q_MIX==='1'?{copper:0.6,tin:0.4}:null;
if(E.setSeed)E.setSeed(7);
const w=V2.createWorldV2({seed:7,villageCount:1,picker:'rational',infoRange:5000,raidPer100:0.005}); w.villages=[]; w.events=[];
const v=E.createVillage({name:'광산촌',ore:1.5,fertility:0.6,wood:0.8,initialPop:40,size:258,oreMix:mix}); v._world=w; v.coord={x:0,y:0}; w.villages.push(v); w.day=0;
for(let d=0;d<30;d++)V2.tickWorldV2(w);
const j={}; for(const p of v.npcs) j[p.currentJob]=(j[p.currentJob]||0)+1;
const ks=Object.keys(j).sort(), jobs={}; for(const k of ks) jobs[k]=j[k];
const st={}; for(const k of Object.keys(v.storage).sort()) st[k]=v.storage[k];
process.stdout.write(JSON.stringify({n,jobs,ore:+(OG.total(v.storage)+(v.storage.ore||0)).toFixed(6),wood:+(v.storage.wood||0).toFixed(6),pop:v.npcs.length,st}));
`;
// knob: undefined = 손잡이 안 줌(기본) · 글자 = 그 값 · patch: [from, to] 엔진 한 줄 바꿈
const run = (knob, opt = {}) => {
  const env = Object.assign({}, process.env, { T1188_ORE_SPLIT: '1', Q_MIX: opt.mix ? '1' : '0', Q_FROM: '', Q_TO: '' });
  delete env.T1249_ORE_FIX;
  if (knob !== undefined) env.T1249_ORE_FIX = knob;
  if (opt.patch) { env.Q_FROM = opt.patch[0]; env.Q_TO = opt.patch[1]; }
  const r = spawnSync(process.execPath, ['-e', KID], { env, encoding: 'utf8', timeout: 120000 });
  try { return JSON.parse(String(r.stdout).trim().split('\n').pop()); } catch (e) { return { err: String(r.stderr).slice(0, 300) || 'no output' }; }
};
const jobsOf = (o) => JSON.stringify(o.jobs || {});
const body = (o) => JSON.stringify({ jobs: o.jobs, ore: o.ore, wood: o.wood, pop: o.pop, st: o.st });
// 판정(미끼도 같은 함수를 지난다)
const minersStand = (o) => !o.err && !!(o.jobs && o.jobs.miner > 0) && !(o.jobs && o.jobs.smith > 0) && o.wood > 0;
const sameBytes = (a, b) => !a.err && !b.err && body(a) === body(b);

console.log('\n=== [전제] 엔진 글자 ===');
const srcNow = fs.readFileSync(SIM, 'utf8');
const cNew = srcNow.split(NEW_LINE).length - 1;
ok(cNew === 1 && !srcNow.includes(OLD_LINE), '엔진에 켬 기본 줄이 꼭 하나 · 옛 끔 기본 줄 0(사본 바꿈이 자리를 찾는다)', `켬 줄 ${cNew}`);

console.log('\n=== ① 기본 = 켬 — 조성 모르는 광산촌 ===');
const A = run(undefined);
ok(!A.err, '판이 돌았다', A.err || '');
ok(minersStand(A), '★ 광부 > 0 · 대장장이 0 · 곳간 목재 > 0(손잡이 안 준 판)', `${jobsOf(A)} · 목재 ${A.wood}`);
const A1 = run('1');
ok(sameBytes(A, A1), "기본 = 명시 '1' 바이트 같음", '');

console.log("\n=== ② 명시 '0' = 종전 끔 기본 바이트 ===");
const R = run(undefined, { patch: [NEW_LINE, OLD_LINE] });   // 옛 엔진 사본 · 손잡이 없음 = 종전 기본
const Z = run('0');
ok(!R.err && R.n === 1 && !Z.err, '두 판이 돌았다 · 옛 사본 바꾼 자리 1', (R.err || '') + (Z.err || '') + ` · 바꾼 자리 ${R.n}`);
ok(!(R.jobs && R.jobs.miner > 0) && R.jobs && R.jobs.smith > 0, '자명 통과 금지 — 옛 기본은 실제로 광부 0 · 대장장이 > 0(결함 판)', jobsOf(R));
ok(sameBytes(Z, R), "★ '0' 판 = 옛 기본 판 — 직업 · 원석 · 목재 · 인구 · 곳간 전부 바이트 같다", `${jobsOf(Z)} · 목재 ${Z.wood}`);
ok(!sameBytes(A, Z), "자명 통과 금지 — 기본(켬) ↔ '0' 은 실제로 다르다", '');

console.log('\n=== ③ 조성을 아는 마을은 그대로 ===');
const D0 = run('0', { mix: true }), D1 = run(undefined, { mix: true });
ok(sameBytes(D0, D1), "기본 ↔ '0' 바이트 같음(지도 조성이 있는 마을 · 서버 · 실지도 51마을)", `${jobsOf(D1)} · 원석 ${D1.ore} · 목재 ${D1.wood}`);

console.log('\n=== ④ 미끼 — 엔진 사본(한 줄만 바꿈) ===');
{ const B = run(undefined, { patch: [NEW_LINE, 'function t1249On() { return false; }'] });
  ok(B.n === 1 && !B.err && !minersStand(B), '★④ⓐ [미끼] 늘 끔 사본(광산촌 광부 0 = 종전 끔) — ① "광부 > 0" 판정이 빨강', `바꾼 자리 ${B.n} · ${jobsOf(B)}`); }
{ const B = run('0', { patch: [NEW_LINE, 'function t1249On() { return true; }'] });
  ok(B.n === 1 && !B.err && !sameBytes(B, R), "★④ⓑ [미끼] '0' 을 무시하는 사본('0' 판이 옛 바이트와 다르다) — ② 바이트 판정이 빨강", `바꾼 자리 ${B.n} · ${jobsOf(B)}`); }

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
