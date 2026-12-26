#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 7   ← [T1383] 옛 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
// === scripts/test-t1243-farm-on.js — 밭 세계 한 손잡이 · 한 번 거둔 식량 = 작물 낱개 값 · NPC 마을 첫 곳간 · 밭 일괄 걷음(T1243 · ★재민 11-09 족보 796 · 797) ==========
//
// 지키는 것:
//   ① `T1243_FARM_ON` 끔(미설정 · '0' · 그 밖 값) = 묶음 다섯 각자 손잡이 그대로 · 켬(`1`) = 다섯 다 켬(econ `T100_FIELD_YIELD` · `T368_FARM_ACT` · `T1221_FARM_LABOR` ·
//      작물 `T1215_FIELD_M2` · `T1201_BRONZE_CROPS` · `T1221_FARM_LABOR`) + 텃밭 하한 걷음(`T100_GARDEN` 거짓)
//   ② ⓑ 켬 — 작물을 단 수확은 낱개 × 그 작물 식량 값(`t368FoodPer` — 열량 정본 주입 · 생곡은 econ 정본) · 작물 없는 수확(`n × T100_K`)은 0 ·
//      ★자명 통과 금지: 끈 판의 작물 없는 수확은 `T100_K` 그대로(0 이 아니다)
//   ③ ⓒ 첫 곳간 — 식량 = 창설 곳간(사람 × 첫 수확까지) 그대로 · 품목 = 마을 밭 철 작물(청동기 묶음 안 · 식량 값 > 0) · Σ 낱개 × 값 = 그 식량(질량 보존) ·
//      첫 수확 = 청동기 묶음의 첫 수확(`crops.daysToFirstHarvest` 켬 갈래) · 겨울 창설은 다음 수확까지(더 길다) · 플레이어 마을(사람 0) 0 · 끔 = 무동작 · 복원 갈래는 안 부른다(서버 첫 시작만)
//   ④ 797 — 켬 + 라이브(존 주입) = 밭 일괄 셋(몸이 못 한 몫 · 몸 없는 econ 농부 · 존이 잔 날) 안 돈다 · 존 없는 판(랩 · CLI)은 종전
//
// 실행: node scripts/test-t1243-farm-on.js   (존 안 띄움 · 몇 초)
'use strict';
const LB = require('./lib-bait');   // [T1383] 미끼 사본을 지으며 바꾼 자리를 센다
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿지 않는 주소를 준다
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); };
const KNOBS = ['T1351_MINE_CLOCK', 'T1326_HUNT_CLOCK', 'T325_WOOD_ACT', 'T1195_HUNT_REAL', 'T1316_BODY_CLOCK', 'T1316_SUBSTEP', 'T1295_FARM_CLOCK', 'T1295_GOURD', 'T1284_FARM_YIELD', 'T1276_FARM_K', 'T1243_FARM_ON', 'T100_FIELD_YIELD', 'T368_FARM_ACT', 'T1201_BRONZE_CROPS', 'T1215_FIELD_M2', 'T1221_FARM_LABOR', 'T100_GARDEN', 'T227_EVEN'];
const sub = (env, code) => {
  const e = Object.assign({}, process.env); delete e.NODE_OPTIONS; for (const k of KNOBS) delete e[k]; Object.assign(e, env);
  return JSON.parse(execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20 }).trim().split('\n').filter((l) => l.startsWith('{')).pop());
};
//   ★[T2406] ⑩ ⑪ ⑫ 의 서버 판(켬 · 미끼)을 묶음마다 둘씩 나란히 — 시계가 가상(`T745_VCLOCK`)이라 짐이 답을 안 바꾼다 · 판마다 제 폴더 · 제 포트. 차례로 = `T1243_PAR=1`.
//     판 자의 종료 코드는 안 본다 — 탐침 JSON 을 본다(종전 그대로).
const PAR_CODE = `const {spawn}=require('child_process');const J=JSON.parse(require('fs').readFileSync(0,'utf8'));let i=0;
const next=()=>{const j=J.jobs[i++];if(!j)return;spawn(process.execPath,[J.runner,String(j.days),'1020'],{cwd:J.root,env:j.env,stdio:'ignore',timeout:j.cap}).on('close',next);};
for(let k=0;k<J.par;k++)next();`;
const go = (jobs) => { try { execFileSync(process.execPath, ['-e', PAR_CODE], { cwd: ROOT, input: JSON.stringify({ jobs, root: ROOT, runner: path.join(ROOT, 'scripts', 't577-server-run.js'), par: +(process.env.T1243_PAR || 2) }), stdio: ['pipe', 'ignore', 'ignore'] }); } catch (err) { /* 탐침 JSON 을 본다 */ }
  return jobs.map((j) => { try { return JSON.parse(fs.readFileSync(j.js, 'utf8')); } catch (err) { return { err: 'no probe' }; } }); };
console.log('\n=== T1243 — 밭 세계 켬 ===');
const Q = `const E=require('./sim/economy-sim');const C=require('./server/crops');const V=require('./server/villages');const B=V.__p3Bind({});
const o={on:E.T1243_FARM_ON,con:C.T1243_FARM_ON,fy:E.T100_FIELD_YIELD,fa:E.T368_FARM_ACT,el:E.T1221_FARM_LABOR,g:E.T100_GARDEN,m2:C.T1215_FIELD_M2,br:C.T1201_BRONZE_CROPS,cl:C.T1221_FARM_LABOR,K:E.T100_K,bron:[...C.T1201_BRONZE_SET]};
const W={villages:[]};
const mk=(pop,born)=>{const v=E.createVillage({initialPop:pop,name:'h'+pop+'_'+born,bornDay:born});v._world=W;return v;};
const v1=mk(20,0);const f0=v1.storage.food;const r=B._t1243Seed(v1,7);
o.grp=Object.fromEntries(C.IDS.map(id=>[id,C.get(id).group]));o.seed={food0:f0,ret:r,foodAfter:v1.storage.food,crops:(v1._t1243Seed||{}).crops||[],sum:((v1._t1243Seed||{}).crops||[]).reduce((a,id)=>a+v1.storage[id]*E.t368FoodPer(v1,id),0),days:f0/20,d0:C.daysToFirstHarvest(0)};
const v1b=mk(20,0);B._t1243Seed(v1b,7);o.seedSame=JSON.stringify((v1b._t1243Seed||{}).crops)===JSON.stringify(o.seed.crops)&&o.seed.crops.every(id=>v1b.storage[id]===v1.storage[id]);
const v2=mk(20,250);o.winter={days:v2.storage.food/20,d:C.daysToFirstHarvest(250)};
const v3=mk(0,0);o.player={ret:B._t1243Seed(v3,9),food:v3.storage.food};
const h=mk(20,0);const s0=h.storage.food||0;const u=E.harvestToGranary(h,1,1);o.noCrop={ret:u,dFood:(h.storage.food||0)-s0+((h._t100Pend)||0),cnt:h._t1243NoCrop||0};
const h2=mk(20,0);B._t1243Seed(h2,7);const id='foxtail_millet';const a0=(h2.storage[id]||0)+((h2.treasury||{})[id]||0);const u2=E.harvestToGranary(h2,10,1,id);o.crop={ret:u2,per:E.t368FoodPer(h2,id),kc:require('./server/kcal').econUnitsOf(id,1),fe:h2._t368FoodTot||0,got:(h2.storage[id]||0)+((h2.treasury||{})[id]||0)-a0+((h2._t368Pend||{})[id]||0)};
o.live0=B._t1243Live();V.__p3Bind({deps:Object.assign({},B.state.deps||{},{zoneAwake:()=>true})});o.live1=B._t1243Live();
console.log(JSON.stringify(o));`;
const off = sub({}, Q), z = sub({ T1243_FARM_ON: '0' }, Q), x = sub({ T1243_FARM_ON: 'yes' }, Q), on = sub({ T1243_FARM_ON: '1' }, Q);
// ── ① ──
ok(!off.on && !z.on && !x.on && on.on && on.con && !off.con, '① 미설정 · 0 · 그 밖 값 = 끔 · `1` = 켬(econ · 작물 정본 같은 env 칸)');
ok(on.fy && on.fa && on.el && on.m2 && on.br && on.cl && !on.g, '① 켬 = 묶음 다섯 켬 + 텃밭 하한 걷음');
ok(!off.fy && !off.fa && !off.el && !off.m2 && !off.br && !off.cl && off.g && JSON.stringify(off) === JSON.stringify(z), '① 끔 = 각 손잡이 글자 그대로(다섯 끔 · 하한 켬 — 미설정과 `0` 같은 답)');
const one = sub({ T100_FIELD_YIELD: '1' }, Q);
ok(one.fy && !one.fa && !one.on, '① 끔이어도 각 손잡이 `=1` 은 종전대로 홀로 켜진다');
// ── ② ⓑ ──
ok(on.noCrop.ret === 0 && on.noCrop.cnt === 1 && on.noCrop.dFood === 0, '② 켬 — 작물 없는 수확 = 0(`n × T100_K` 갈래 닫힘 · 계측 칸만 하나)');
ok(off.noCrop.ret === 0 && one.noCrop.ret > 0 && Math.abs(one.noCrop.ret - one.K) < 1e-9, '② ★자명 통과 금지 — 끈 묶음 + 밭 산출만 켠 판의 작물 없는 수확 = `T100_K` 그대로', `${one.noCrop.ret.toFixed(3)} = K ${one.K.toFixed(3)}`);
ok(on.crop.ret === 10 && Math.abs(on.crop.per - on.crop.kc) < 1e-9 && Math.abs(on.crop.got - 10) < 1e-9 && Math.abs(on.crop.fe - 10 * on.crop.per) < 1e-9, '② 켬 — 작물 단 수확 = 낱개 그대로(곳간 + 세금 · 고르게면 대기 칸) · 식량 = 낱개 × 값 · 낱개 값 = 열량 정본(`kcal.econUnitsOf`)', `조 낱개 ${on.crop.per.toFixed(4)}`);
// ── ③ ⓒ ──
const S = on.seed;
ok(S.ret > 0 && S.foodAfter === 0 && Math.abs(S.sum - S.food0) < 1e-6 && S.days === S.d0, '③ 첫 곳간 — 식량 = 사람 × 첫 수확까지(정본) · `food` → 곡식 품목 · Σ 낱개 × 값 = 그 식량', `${S.food0} = 20 × ${S.d0} · 품목 ${S.crops.length}`);
ok(S.crops.length > 0 && S.crops.every((id) => on.bron.includes(id) && (on.grp[id] === '곡물' || on.grp[id] === '콩류')) && on.seedSame, '③ 품목 = 마을 밭 철 곡식(청동기 묶음 안 · 곡물 · 콩류 — 박 · 들깨는 곡식이 아니다) · 같은 마을 = 같은 답(결정론)', S.crops.join(' · '));
ok(S.d0 > off.seed.d0, '③ 켬 = 첫 수확이 마을이 심는 작물(청동기 묶음)의 첫 수확 — 끔 = 34종 그대로', `켬 ${S.d0} · 끔 ${off.seed.d0} 날`);
ok(on.winter.days === on.winter.d && on.winter.d > S.d0, '③ 겨울 창설 = 다음 수확까지(봄 창설보다 길다)', `${on.winter.d} > ${S.d0}`);
ok(on.player.ret === 0 && on.player.food === 0, '③ 플레이어 마을(사람 0) = 빈 곳간');
ok(off.seed.ret === 0 && off.seed.foodAfter === off.seed.food0 && off.seed.crops.length === 0, '③ 끔 = 무동작(`food` 그대로)');
const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(/ev\._world = world;\s*if \(!row\.econ_state\) _t1243Seed\(ev, row\.id\);/.test(VS) && /if \(row\.econ_state\) \{\s*ev = restoreEcon\(row\.econ_state, econ\);/.test(VS), '③ 서버 첫 시작만(`econ_state` 없는 행) — 재시작 · 이어받기(복원 갈래)는 다시 안 준다');
// ── ④ 797 ──
ok(!on.live0 && on.live1, '④ 라이브 = 존 주입(`zoneAwake`)이 있는 판 · 없으면(랩 · CLI · 하네스) 종전');
ok(/const _cut = _t1243On\(\) && _t1243Live\(\);/.test(VS) && /if \(T1224_ECON_FARM && !_cut\)/.test(VS) && /if \(_body && T1212_FARM_REST && !_cut\)/.test(VS), '④ 켬 + 라이브 = 몸 없는 econ 농부(T1224) · 몸이 못 한 몫(T1212 ②) 안 돈다');
//   ★[T1252] 주석 글자(`몸만 — 일괄 0`)로 갈래를 짚지 않는다 — `_cut` 갈래가 **코드 0**(주석만 · 빈 몸)이고 바로 뒤가 일괄(`else if (!_body) lifeFarmDay(`)인 꼴을 본다.
//     미끼: 그 갈래에 일괄 한 줄을 넣은 사본은 빨강이어야 한다(글자만 맞추는 자명 통과 금지).
const CUT_EMPTY = /if \(_cut\) \{\s*(?:\/\*[^*]*(?:\*(?!\/)[^*]*)*\*\/\s*)?\}\s*else if \(!_body\) \{? ?lifeFarmDay\(/;   // ★[T1284] 일괄 갈래가 `{ lifeFarmDay(…); if (_t84) _lifeClearDay(…); }` 로 감싸였다(같은 갈래)
ok(/if \(!_body && !_cut && !_t84\) _lifeClearDay\(vil, farmerN\);/.test(VS) && CUT_EMPTY.test(VS), '④ 켬 + 라이브 = 존이 잔 날의 개간 · 작물 일괄도 안 돈다(몸이 못 한 일은 0 · `_cut` 갈래 코드 0)');
{ const A = /if \(_cut\) \{\s*(\/\*[^*]*(?:\*(?!\/)[^*]*)*\*\/)?\s*\}/, n = LB.count(VS, A);
  const bait = VS.replace(A, (m, c) => `if (_cut) { ${c || ''} lifeFarmDay(vil, _farmDay(vil, day), farmerN); }`);
  ok(n === 1 && bait !== VS && !CUT_EMPTY.test(bait), '④ 미끼 — `_cut` 갈래에 일괄(`lifeFarmDay`)을 넣은 사본은 잡힌다(빈 갈래만 지나간다)', `바꾼 자리 ${n}`); }
// ── ⑤ 추신 ──
const Q5 = `const E=require('./sim/economy-sim');const C=require('./server/crops');const V=require('./server/villages');const K=require('./server/kcal');
const o={g:['rice','wheat','barley'].map(r=>[E.rawGrainF(r),K.econUnitsOf(r,1),E.RAW_GRAIN_FOOD_FACTOR]),st:E.T1243_GRAIN_STATE,
gd:['barnyard_millet','millet','foxtail_millet'].map(i=>C.growDaysOf(i)),keep:C.keepDaysOf('barnyard_millet'),kh:C.T1221_KG_HA.barnyard_millet||null,k15:C.T1215_KG_HA.barnyard_millet||null};
const mk=(id,fert)=>{const fs=new Set(),ds=new Set();for(let i=0;i<12;i++){const k=(id*100+i)+',5';fs.add(k);if(i>=4)ds.add(k);}const st={};for(const c of C.T1201_BRONZE_SET)st[C.seedOf(c)]=100;return {dbId:id,name:'v'+id,_farmSet:fs,_drySet:ds,_crop:new Map(),econ:{land:{fertility:fert},storage:st}};};
const vs=[mk(1,0.3),mk(2,1.2),mk(3,0.8),mk(4,0.9)];const B=V.__p3Bind({villages:vs,world:{day:0}});const F=V.__farmBind();
let seedReturnV1=0;const log=[];for(let day=0;day<365*3;day++){B.state.world.day=day;for(const v of vs.slice(0,2))for(const k of v._farmSet){const e0=v._crop.get(k),sd0=Object.entries(v.econ.storage).filter(([k])=>k.startsWith('seed_')).reduce((n,[k,u])=>n+u,0);if(F._cellTask(v,k,day)>0&&F._lifeDoTask0(v,null,k,day)){const e=v._crop.get(k);if(!e0&&e)log.push([v.dbId,k,day,e.c]);else if(e0&&!e){log.push([v.dbId,k,day,'H:'+e0.c]);if(v.dbId===1)seedReturnV1+=Object.entries(v.econ.storage).filter(([k])=>k.startsWith('seed_')).reduce((n,[k,u])=>n+u,0)-sd0;}}}}
o.seedReturnV1=seedReturnV1;o.log=log;o.stat=B._t1243PStat;o.bron=[...C.T1201_BRONZE_SET];
const SD=new Set([...C.T1201_BRONZE_SET].map(c=>C.seedOf(c)));o.seedEnd=Object.fromEntries(Object.entries(vs[0].econ.storage).filter(([k,n])=>SD.has(k)&&n!==100));
const w=mk(7,0.5);for(const c of C.T1201_BRONZE_SET)w.econ.storage[C.seedOf(c)]=0;w.econ.storage[C.seedOf('millet')]=1;
o.noSeed=[];for(const k of w._farmSet){const d=40;if(F._cellTask(w,k,d)>0&&F._lifeDoTask0(w,null,k,d))o.noSeed.push(w._crop.get(k).c);}o.noSeedLeft=w.econ.storage[C.seedOf('millet')];
const v9=mk(9,0.5);v9._crop.set('900,5',{c:'soybean',p:0,td:0,w:0,wd:6,ps:0,q:1});v9._crop.set('904,5',{c:'foxtail_millet',p:0,td:0,w:0,wd:6,ps:0,q:1});
o.hc=[B._t1243HarvH?B._t1243HarvH(v9,'900,5'):null,B._t1243HarvH?B._t1243HarvH(v9,'904,5'):null];o.c5=[B._t1221Cost(5),B._t1221Cost(5,v9,'900,5')];
console.log(JSON.stringify(o));`;
const p5 = sub({ T1243_FARM_ON: '1' }, Q5), p50 = sub({}, Q5);
ok(p5.g.every(([f, u]) => Math.abs(f - u) < 1e-12) && p50.g.every(([f, , r]) => f === r && r === 0.72), '⑤ 추신 1 — 켬 = 생곡 셋 낱개 값 = 열량 정본 × 상태 몫(0.72 를 또 곱하지 않는다) · 끔 = 0.72', p5.g.map((x) => x[0].toFixed(3)).join(' · '));
ok(p5.st.rice.st === '확인' && p5.st.wheat.st === '미확인' && p5.st.barley.st === '미확인' && [p5.st.rice, p5.st.wheat, p5.st.barley].every((x) => x.ratio === 1), '⑤ 추신 1 — 상태 표(벼 확인 · 밀 · 보리 미확인 = 몫 1 · 새 수 0)');
ok(p5.hc[0] > 0 && p5.hc[1] > 0 && Math.abs(p5.c5[1] - p5.hc[0] * 60) < 1e-9 && p5.c5[0] !== p5.c5[1], '⑤ 추신 2 — 수확 + 털기 = 산물 t 당(칸을 주면) · 칸을 모르면 종전 h/ha', `콩 칸 ${p5.hc[0].toFixed(2)} h · 조 칸 ${p5.hc[1].toFixed(2)} h`);
const sown = p5.log.filter((x) => !String(x[3]).startsWith('H:')), reap = p5.log.filter((x) => String(x[3]).startsWith('H:'));
ok(sown.length > 0 && sown.every((x) => p5.bron.includes(x[3])), '⑤ 추신 6 — 고른 작물은 청동기 묶음 · 철(그 달 심을 수 있는 것)만', `심음 ${sown.length}`);
const byCell = {}; for (const x of p5.log) (byCell[x[0] + '|' + x[1]] = byCell[x[0] + '|' + x[1]] || []).push(x);
let yearOk = true;
for (const L of Object.values(byCell)) { const H = L.filter((x) => String(x[3]).startsWith('H:')); for (let i = 1; i < H.length; i++) if (H[i][2] - H[i - 1][2] < 365) yearOk = false; }
ok(yearOk && reap.length > 0, '⑤ 추신 3 — 한 칸 두 수확 사이 ≥ 한 해(365날)', `거둠 ${reap.length}`);
const v1M = sown.filter((x) => x[0] === 1 && +x[1].split(',')[0] < 104 && x[2] < 200).map((x) => x[3]), v2M = sown.filter((x) => x[0] === 2 && +x[1].split(',')[0] < 204 && x[2] < 200).map((x) => x[3]);
ok(v1M[0] === 'barnyard_millet' && v2M[0] === 'rice', '⑤ 추신 6 — 땅을 본다: 가장 척박한 마을 논의 첫 작물 = 피 · 가장 비옥한 마을 = 벼(번호 홀짝이 아니다)', `척박 ${v1M.join(',')} · 비옥 ${v2M.join(',')}`);
ok(new Set(v1M).size > 1, '⑤ 추신 6 — 나눠 심기(한 작물이 그 자리 칸의 1/후보 수를 넘지 않는다)');
const p5b = sub({ T1243_FARM_ON: '1' }, Q5);
ok(JSON.stringify(p5b.log) === JSON.stringify(p5.log), '⑤ 추신 6 — 결정론(같은 입력 = 같은 답)');
ok(/if \(_t1243On\(\)\) return _t1243Pick\(vil, k, day\) \? 2 : 0;/.test(VS) && /const cr = _P \? _t1243Pick\(vil, k, day\) : _villageCropFor\(/.test(VS), '⑤ 추신 6 — 끔 = `_villageCropFor` 해시 그대로');
ok(p5.gd[0] === 123 && p5.gd[1] === 83 && p50.gd[0] === 60 && p50.gd[1] === 48 && p5.gd[0] >= 100 && p5.gd[0] <= 140 && p5.gd[1] >= 75 && p5.gd[1] <= 90, '⑤ 추신 7 — 켬 = 피 · 기장 자라는 날 고증(S10 100 ~ 140 · R13 75 ~ 90 안) · 끔 = 카탈로그(60 · 48)', `켬 ${p5.gd[0]} · ${p5.gd[1]}`);
ok(p5.keep === p50.keep && p5.keep >= 180, '⑤ 추신 8 — 피 저장성 5(xlsx → crops.json) · 켬 · 끔 같은 값', `${p5.keep}일`);
ok(JSON.stringify(p5.kh) === '[747,1020]' && p5.k15 === 883.5, '⑤ 추신 9 — 피 747 ~ 1,020 kg/ha(T1221 범위) · 칸 넓이 갈래는 그 가운데');
ok(p5.bron.includes('perilla') && p5.bron.includes('gourd') && p5.bron.length === 12, '⑥ 추신 4 · 12 — 청동기 묶음에 들깨 · 박(근거 하나라도 있으면 넣는다)', `${p5.bron.length}종`);
ok(p5.noSeed.length === 1 && p5.noSeed[0] === 'millet' && p5.noSeedLeft === 0, '⑥ 추신 14 — 씨가 없는 작물은 후보에서 빠진다 · 심으면 곳간 씨 하나(씨 하나뿐이면 한 칸만)', JSON.stringify(p5.noSeed));
{ const sown1 = p5.log.filter((x) => x[0] === 1 && !String(x[3]).startsWith('H:')).length, reap1 = p5.log.filter((x) => x[0] === 1 && String(x[3]).startsWith('H:')).length;
  const used = Object.values(p5.seedEnd).reduce((a, n) => a + (100 - n), 0);
  ok(used === sown1 - p5.seedReturnV1, '⑥ T1245 씨 셈: 심은 씨 − 실제 부족분 반환 = 곳간 씨가 준 수(재고 충분이면 반환 0)', `심음 ${sown1} · 거둠 ${reap1} · 줄어든 씨 ${used}`); }
ok(/if \(!row\.econ_state\) _t1243SeedCells\(state\.villages\[state\.villages\.length - 1\]\);/.test(VS), '⑥ 추신 14 — 첫 해 씨는 서버 첫 시작만(곳간 첫 곡식과 같은 자리)');
// ── ⑦ 추신 5 — 밭 내기 ──
const Q7 = `const T=require('./server/terr-cost');const V=require('./server/villages');const B=V.__p3Bind({villages:[]});
const v={_t1243Cl:new Set(['3,4'])};console.log(JSON.stringify({f0:T.fieldClearMin(0),f1:T.fieldClearMin(1),map:T.cellM2('map'),fld:T.cellM2('field'),rate:T.clearMinPerM2(),a:B._t1221ClearS(v,'3,4'),b:B._t1221ClearS(v,'9,9'),c:B._t1221ClearS()}));`;
const c7 = sub({ T1243_FARM_ON: '1' }, Q7), c70 = sub({}, Q7);
ok(c7.f0 === c7.rate * c7.fld && Math.abs(c7.f0 - 360) < 1e-9 && Math.abs(c7.f1 - (360 - c7.rate * c7.map)) < 1e-9 && c7.map === 1 && c7.fld === 250, '⑦ 추신 5 — 밭 내기 = 개간 1.44 사람·분/m² × (밭 250 m² − 이미 개간한 넓이) · 영토 칸은 지도 1 m²', `${c7.f0} · ${c7.f1.toFixed(2)} 분`);
ok(Math.abs(c7.a - c7.f1) < 1e-9 && Math.abs(c7.b - 360) < 1e-9 && Math.abs(c7.c - 360) < 1e-9, '⑦ 추신 5 — 켬: NPC 칸 개간 = 같은 정본(영토 넓히기에서 몸이 개간한 칸은 그 넓이를 뺀다 · 칸을 모르면 뺄 것 없음)');
ok(Math.abs(c70.a - 250 / (5000 * 0.09290304 / 12) * 60) < 1e-9 && c70.a === c70.c, '⑦ 추신 5 — 끔: T1221 그대로(38.7 m²/사람-시간 · 387.5 분)');
ok(/if \(T1207_TERR_REAL && _t1243On\(\)\) \{ if \(!vil\._t1243Cl\) vil\._t1243Cl = new Set\(\); for \(const k of keys\) vil\._t1243Cl\.add\(k\); \}/.test(VS) && /'_t1243Prev', '_t1243Cl'\];/.test(VS), '⑦ 추신 5 — 몸이 개간해 넓힌 칸 표식은 영토 넓히기 문(`_terrAdd` · 영토 실물화 켬) 한 곳 · 재기동 곁 칸');
const ZS = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
ok(/if \(Crops\.T1243_FARM_ON\) \{   \/\/ ★\[T1243 추신 5\] 켬 = 새 밭은 몸으로 먼저 일군다/.test(ZS) && /if \(b\.data && b\.data\.clr\) continue;/.test(ZS) && /if \(Crops\.T1243_FARM_ON\) \{ const _cb = _t1243ClrNear\(player\); if \(_cb\) \{ _t1243ClrWork\(player, _cb\); return; \} \}/.test(ZS) && /SimVillages\.t1243FieldClearMinAt\(cx, cy\)/.test(ZS), '⑦ 추신 5 — 플레이어 같은 규칙: 새 밭 = 일굴 밭(씨 안 씀) · 곁에서 E 손짓 시간이 쌓여야 빈 밭 · 같은 정본 · 끔 = 종전');
// ── ⑧ T1276 — 밭 세계 부양력 = 몸이 일군 밭 ──
const Q8 = `const E=require('./sim/economy-sim');const V=require('./server/villages');const C=require('./server/crops');const B=V.__p3Bind({villages:[]});
const v={_t368FoodTot:0};const out={on:E.T1276_FARM_K};
for(let d=0;d<400;d++){v._t368FoodTot+=(d%100===50?3650:0);if(E.t1276Note)E.t1276Note(v);}
out.H=v._t1276H;out.hist=(v._t1276Hist||[]).length;v._t1276Stand=1000;out.f1=E.t1276FieldFlow?E.t1276FieldFlow(v):null;v._t1276Stand=99999;out.f2=E.t1276FieldFlow?E.t1276FieldFlow(v):null;
const W={villages:[]};const ev=E.createVillage({initialPop:5,name:'s'});ev._world=W;const vil={econ:ev,_drySet:new Set(['1,1','2,1']),_crop:new Map([['1,1',{c:'foxtail_millet',p:0,td:0,w:0,wd:6,ps:0,q:1}],['2,1',{c:'soybean',p:0,td:0,w:0,wd:6,ps:0,q:0.5}]])};
B.state.villages=[vil];out.S=B._t1276Stand(vil);const it1=V.__farmBind?null:null;
out.exp=['1,1','2,1'].reduce((a,k)=>{const e=vil._crop.get(k);const u=Math.max(0,Math.floor(C.harvestUnits(e.c,{supply:1,seedFresh:1,fert:0.5})*e.q+1e-9));return a+u*E.t368FoodPer(ev,e.c);},0);
console.log(JSON.stringify(out));`;
const k0 = sub({ T1243_FARM_ON: '1' }, Q8), kx = sub({ T1276_FARM_K: '1' }, Q8), k1 = sub({ T1243_FARM_ON: '1', T1276_FARM_K: '1' }, Q8);
ok(!k0.on && !kx.on && k1.on, '⑧ T1276 — `T1276_FARM_K` 끔 기본 · `=1` 이어도 밭 세계(`T1243_FARM_ON`) 켬일 때만 선다');
ok(k1.H === 3650 * 4 && k1.hist === 366 && Math.abs(k1.f1 - k1.H / 365) < 1e-9 && Math.abs(k1.f2 - 99999 / 365) < 1e-9, '⑧ T1276 — 밭 흐름 = max(지난 한 해 거둔 식량(지금 − 365날 전 · 400날 중 100날마다 거둔 넷이 다 창 안) · 선 작물이 낼 식량) ÷ 365(한 해 창 366 칸)', `H ${k1.H} · ${k1.f1.toFixed(2)} 단위/날`);
ok(k0.H === undefined && k0.hist === 0, '⑧ T1276 — 끔 = 기록 0(종전)');
ok(k1.S > 0 && Math.abs(k1.S - k1.exp) < 1e-9 && k0.S === 0, '⑧ T1276 — 선 작물 식량 = 심은 칸마다 정본 수확 낱개(비옥 · 물 · 품질) × 낱개 값 · 끔 = 0', `${k1.S.toFixed(2)} 단위`);
const ES = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
const capRe = /(?:const _capFlow|let _farmC) = \(T1276_FARM_K \? t1276FieldFlow\(v\) : farmFlowPerDay\(v, _cf\.farmer \|\| 0\) \* _paddyMul \* \(v\._clearedFrac != null \? v\._clearedFrac : 1\)\)/;   // ★[T1846] S5 가지는 이 다리를 `_capOf` 안 `let _farmC = …` 로 옮김(T1753 · T1777) — 같은 식 · 이름만
const strawRe = /\+ \(T1276_FARM_K \? t1276FieldFlow\(v\) : \(dailyProductionPotential\.food \|\| 0\)\) \* STRAW_FUEL_PER_FOOD/;
ok(capRe.test(ES) && strawRe.test(ES), '⑧ T1276 — K 의 식량 흐름(prodK 농사 몫) · 땔감 볏짚 몫이 밭 흐름 하나를 읽는다(사본 0)');
{ const B = LB.swap(ES, '(T1276_FARM_K ? t1276FieldFlow(v) : farmFlowPerDay(v, _cf.farmer || 0) * _paddyMul * (v._clearedFrac != null ? v._clearedFrac : 1))', 'farmFlowPerDay(v, _cf.farmer || 0) * _paddyMul * (v._clearedFrac != null ? v._clearedFrac : 1)'), bait = B.src;
  ok(B.n === 1 && bait !== ES && !capRe.test(bait), '⑧ T1276 미끼 — 켬 세계에서 K 가 econ 농사 셈(농부 × 1.33)만 읽는 사본이면 빨강', `바꾼 자리 ${B.n}`); }
ok(/function _lifeHeadlessDay\(vil\) \{\n  _t1276Stand\(vil\);/.test(VS) && /_t1276Stand\(vil\);   \/\/ ★\[T1276\] 랩 하루도 같은 함수/.test(VS), '⑧ T1276 — 선 작물 셈은 라이브(헤드리스 하루) · 랩(작물 탐침 하루) 같은 함수');
// ── ⑨ T1284 — 밭이 한 해에 먹이는 사람(고증과 맞대 고친 칸) ──
const Q9 = `const E=require('./sim/economy-sim');const C=require(process.env.T1284_CROPS||'./server/crops');const V=require('./server/villages');const B=V.__p3Bind({villages:[]});const TC=require('./server/terr-cost');
const o={on:E.T1284_FARM_YIELD,con:C.T1284_FARM_YIELD,keep:{},kd:C.KEEP_DAYS};for(const id of ['foxtail_millet','millet','rice','soybean','barley','gourd'])o.keep[id]={d:C.keepDaysOf(id),k:(C.get(id)||{}).keep,g:(C.get(id)||{}).group};
o.y=[];for(const id of Object.keys(C.T1221_KG_HA||{}))for(const f of [0,0.5,1]){const u=C.harvestUnits(id,{supply:5,seedFresh:1,fert:f});const r=C.T1221_KG_HA[id];o.y.push([id,f,u*C.kgOf(id),r[0]/10000*C.FIELD_CELL_M2,r[1]/10000*C.FIELD_CELL_M2,C.kgOf(id)]);}
o.cs=B._t1221ClearS();o.fc=TC.fieldClearMin(0);o.ds=B._t1221DayS();
const vil={_farmSet:new Set(),_crop:new Map(),_drySet:new Set()};const b0=B._t1221Stat.budgetS;
const LF=V.__farmBind().lifeFarmDay||null;o.hasLF=!!LF;if(LF){LF(vil,100,3);o.dB=B._t1221Stat.budgetS-b0;o.left=vil._t1284Left;}
console.log(JSON.stringify(o));`;
const y0 = sub({ T1243_FARM_ON: '1' }, Q9), yx = sub({ T1284_FARM_YIELD: '1' }, Q9), y1 = sub({ T1243_FARM_ON: '1', T1284_FARM_YIELD: '1' }, Q9);
ok(!y0.on && !yx.on && !yx.con && y1.on && y1.con, '⑨ T1284 — `T1284_FARM_YIELD` 끔 기본 · `=1` 이어도 밭 세계(`T1243_FARM_ON`) 켬일 때만 선다(econ · 작물 정본 같은 답)');
const g9 = (o, id) => o.keep[id];
ok(g9(y1, 'foxtail_millet').d === Math.floor(9 * 365.25) && ['millet', 'rice', 'soybean', 'barley'].every((id) => g9(y1, id).d === Math.floor(3 * 365.25)) && g9(y1, 'gourd').d === y1.kd[g9(y1, 'gourd').k],
  '⑨ T1284 ② 마른 낟알 저장 = 唐六典 太倉署(조 9년 · 쌀 · 잡곡 3년) · 곡물 · 콩류만(박 = 카탈로그 그대로)', `조 ${g9(y1, 'foxtail_millet').d} · 기장 ${g9(y1, 'millet').d} · 박 ${g9(y1, 'gourd').d}날`);
ok(Object.keys(y0.keep).every((id) => y0.keep[id].d === y0.kd[y0.keep[id].k]), '⑨ T1284 ② 끔 = 카탈로그 저장성 축(`KEEP_DAYS`) 그대로');
const CS = fs.readFileSync(path.join(ROOT, 'server', 'crops.js'), 'utf8');
ok(/唐六典 卷19 太倉署 「凡粟支九年，米及雜種三年」\(T1247 K01/.test(CS) && /T1284_GRAIN_KEEP_Y = \{ foxtail_millet: 9 \};/.test(CS), '⑨ T1284 ② 출처 줄 — 새 수(9 · 3)는 출처 줄과 함께만');
ok(Math.abs(y1.cs - y1.fc) < 1e-9 && Math.abs(y1.cs - 1.44 * 250) < 1e-6 && y1.ds > 0, '⑨ T1284 ③ 개간 칸 시간 = `terr-cost.fieldClearMin`(드라베드 1.44분/m² × 250 m²) · 농부 낮 = T1221 정본', `${y1.cs}분 · 낮 ${y1.ds}분`);
ok(/\/\/   고증: 칸 개간 360분\(드라베드 1\.44분\/m² × 250 m² · `terr-cost\.fieldClearMin`\) · 농부 하루 낮 1,008분\(T1221\)/.test(VS)
  && /if \(_t1284On\(\) && _t1221On\(\) && vil\._t1284Left != null\) \{ n = Math\.floor\(vil\._t1284Left \/ _t1221ClearS\(\)\);/.test(VS),
  '⑨ T1284 ③ 개간 칸 수 = 그날 작물 일을 하고 남은 낮 ÷ 칸 개간 시간(크루 상한 2 없음 · 배수 0 · 출처 줄)');
ok(y1.hasLF && Math.abs(y1.dB - 3 * y1.ds) < 1e-6 && Math.abs(y1.left - 3 * y1.ds) < 1e-6 && y0.left === undefined,
  '⑨ T1284 ③ 몸 일관 — 작물 일이 그날 낮을 먼저 쓰고 남은 초만 개간 몫(일감 없는 날 = 농부 셋의 낮 전부) · 끔 = 남은 초 기록 0', `켬 남은 ${y1.left} = 3 × ${y1.ds}`);
ok(/else if \(!_body\) \{ lifeFarmDay\(vil, _farmDay\(vil, day\), farmerN\); if \(_t84\) _lifeClearDay\(vil, farmerN\); \}/.test(VS) && /if \(!_body && !_cut && !_t84\) _lifeClearDay\(vil, farmerN\);/.test(VS)
  && /if \(CL && !_T84\) clearedTot \+= CL\.tickDay\(vils\)/.test(fs.readFileSync(path.join(ROOT, 'scripts', 't176-ab.js'), 'utf8')),
  '⑨ T1284 ③ 차례 — 켬 = 개간은 작물 뒤(라이브 헤드리스 하루 · 랩 자 같은 차례) · 끔 = 종전 차례(개간 → 작물)');
ok(/    if \(_t1284On\(\)\) return Cal\.springYearOf\(day\) > Cal\.springYearOf\(P\.hd\);\n    const r = C\.readyDay\(id, day\); return r != null && r - P\.hd >= Cal\.yearLen\(Cal\.dateOf\(P\.hd\)\.year\); \}\);/.test(VS)
  && /T1239 · T1215 "사람당 \*\*심는\*\* 밭 3,000 m²"/.test(VS), '⑨ T1284 ① 한 칸 1년 1작 = 앞 수확과 다른 농사 해(봄 해 · 달력 정본) · 끔 = 종전 365날 줄 그대로(출처 줄)');
{ const Q1 = `const Cal=require('./server/calendar');const o={};o.sy=[0,59,60,364,365,424,425].map(d=>Cal.springYearOf(d));console.log(JSON.stringify(o));`;
  const c1 = sub({}, Q1); ok(Array.isArray(c1.sy) && c1.sy.every((x, i, A) => i === 0 || x >= A[i - 1]) && new Set(c1.sy).size >= 2, '⑨ T1284 ① 농사 해는 날이 가면 줄지 않고 바뀐다(한 칸이 해마다 한 번 다시 심긴다)', c1.sy.join(' · ')); }
ok(/  if \(_t1284On\(\)\) return vil\._farmSet\.size < e\.npcs\.length \* _landNeed\(\);\n  const fert = /.test(VS) && /T1215 고증 "사람당 \*\*심는\*\* 밭 3,000 m²" ÷ 250 m²/.test(VS) && /const LAND_NEED = 12;/.test(fs.readFileSync(path.join(ROOT, 'server', 'village-layout.js'), 'utf8')),
  '⑨ T1284 ④ 개간 목표 = 사람 × LAND_NEED 12칸(T1215 · 비옥은 칸 소출에만 — 보즈럽 몫을 두 번 안 곱한다) · 끔 = 종전 줄(출처 줄)');
const yOk = (o) => o.y.length >= 15 && o.y.every(([, , kg, lo, hi, per]) => kg <= hi + 1e-9 && kg > lo - per - 1e-9);
ok(yOk(y1) && yOk(y0), '⑨ T1284 — 몸이 거둔 칸의 소출 = 고증 kg/ha 범위(T1221 · 비옥 자리 0 · ½ · 1 · 물 넉넉 · 발아 1) — 칸 넓이 250 m² 를 넘어 늘리는 배수 0', y1.y.filter((x) => x[1] === 0.5).map((x) => `${x[0]} ${x[2].toFixed(1)}kg`).join(' · '));
{ const bp = path.join(ROOT, 'server', '.t1284-bait-crops.js');
  const B9 = LB.swap(CS, 'return per > 0 ? Math.max(0, Math.floor(kg / per * w * germ + 1e-9)) : 0;', 'return per > 0 ? Math.max(0, Math.floor(kg / per * w * germ * 1.5 + 1e-9)) : 0;'), bait = B9.src;
  let yb = null; try { fs.writeFileSync(bp, bait); yb = sub({ T1243_FARM_ON: '1', T1284_FARM_YIELD: '1', T1284_CROPS: bp }, Q9); } finally { try { fs.unlinkSync(bp); } catch (e) { /* 없음 */ } }
  ok(B9.n === 1 && bait !== CS && yb && !yOk(yb), '⑨ T1284 미끼 — 수확에 배수(× 1.5)를 건 작물 정본 사본은 빨강', `바꾼 자리 ${B9.n}`); }
ok(!/harvestToGranary|_t368FoodTot/.test(VS.slice(VS.indexOf('function _lifeClearDay('), VS.indexOf('const _t1284Stat'))), '⑨ T1284 — 개간은 칸만 낸다(곳간에 식량을 넣지 않는다 · 식량은 몸이 거둔 칸에서만 — 캐논 797)');
// ── ⑩ T1295 — 판 시계(250 ms/날)에서 밭 세계 농부 몸의 시계 축 하나 · 박 칸 ──
const Q10 = `const V=require('./server/villages');const B=V.__p3Bind({});const W=require('./server/zone-config').WORLD;
const o={knob:V.T1295_FARM_CLOCK,gourd:V.T1295_GOURD,L:W.dayLengthMs};const F={simJob:'farmer',simVillageId:1},H={simJob:'hunter',simVillageId:1};
o.s0=V.t1295S(F);B.state.deps=Object.assign({},B.state.deps||{},{zoneAwake:()=>true});B.state.dayMs=250;B.state.epoch=1000;
o.s1=V.t1295S(F);o.sH=V.t1295S(H);o.sNoVil=V.t1295S({simJob:'farmer'});o.wp=V.t1295Wp(F,1000+250*7+100);o.wpH=V.t1295Wp(H,1000+300);
B.state.dayMs=W.dayLengthMs;o.sLive=V.t1295S(F);o.wpLive=V.t1295Wp(F,5000);B.state.dayMs=250;
const vil={_farmSet:new Set(),_drySet:new Set(),_crop:new Map(),econ:{land:{fertility:0.5}}};B.state.villages=[vil];
const M=B._t1243Memo(vil,65);o.cand=M.cand['밭'].map(x=>x[0]);
console.log(JSON.stringify(o));`;
const z0 = sub({ T1243_FARM_ON: '1' }, Q10), zN = sub({}, Q10), zK = sub({ T1243_FARM_ON: '1', T1295_FARM_CLOCK: '0' }, Q10), zG = sub({ T1243_FARM_ON: '1', T1295_GOURD: '1' }, Q10);
ok(z0.knob && z0.s1 === z0.L / 250 && z0.s0 === 1 && z0.sH === 1 && z0.sNoVil === 1 && z0.sLive === 1 && zN.s1 === 1 && zK.s1 === 1 && !zK.knob,
  '⑩ T1295 — 배율 = 운영 하루 ÷ 판 하루(밭 세계 · 존 · 농부 몸 · 판 시계만) · 그 밖(존 없음 · 사냥꾼 · 운영 시계 · 밭 끔 · `T1295_FARM_CLOCK=0`) = 1', `${z0.s1}`);
ok(Math.abs(z0.wp - 0.4) < 1e-9 && z0.wpH === null && z0.wpLive === null && zN.wp === null, '⑩ T1295 — 해 몫 = 몸의 날 축((지금 − 기점) ÷ 판 하루의 남은 몫) · 배율 1 이면 null(종전 하늘 `worldPhase`)', `${z0.wp}`);
const ZS10 = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
//   ★[T1638 · T1615 회부 1] 다섯 자리 읽기 = "서로 붙어 있는 줄"이 아니라 **"다섯 자리가 같은 배율 식(`SimVillages.t1295S`) 하나를 읽는다"** — 줄 사이에 한 줄이 끼어도(T1518 이 결정 박자 두 줄 사이에 한 줄을 끼워 이 단언이
//   낡은 글자를 읽어 빨강이 됐다 — 제품 탓이 아니었다) 안 깨지고 · 한 자리가 다른 식을 읽으면 빨강이다. 자리마다 제 줄 하나(또는 둘) 글자를 따로 센다(붙어 있음 · 앞뒤 줄은 안 본다).
const PLACES10 = [   // [자리, 글자, 셀 수]
  ['결정 박자', /const _s = SimVillages\.t1295S\(npc\); if \(_s > 1\) npc\.nextDecisionAt = now \+ \(npc\.nextDecisionAt - now\) \/ _s;/g, 1],
  ['A* 간격', /now - npc\._lastAStarAt < \(isVil && SimVillages\.t1295S \? 2000 \/ SimVillages\.t1295S\(npc\) : 2000\)/g, 1],
  ['길 묵음 둘', /now - npc\._pathAt > _t1295Stale\(npc\)/g, 2],
  ['길 묵음 식', /function _t1295Stale\(npc\) \{ const s = \(npc\.simVillageId && SimVillages\.t1295S\) \? SimVillages\.t1295S\(npc\) : 1; return s > 1 \? 5000 \/ s : 5000; \}/g, 1],
  ['밤 귀가 해 몫', /_ph95 = _w95 != null \? _w95 : _t670Ph;/g, 1],
  ['이동 문', /if \(p\.simVillageId && _t1295Walk\(p, moveDt\)\) \{/g, 1],
  ['걸음 식', /function _t1295Walk\(p, dt, sub\) \{\n[\s\S]{0,400}?const s = SimVillages\.t1295S \? SimVillages\.t1295S\(p\) : 1;/g, 1],
];
const five10 = (ZS10) => PLACES10.every(([, re, n]) => (ZS10.match(re) || []).length === n);
ok(five10(ZS10),
  '⑩ T1295 — 존 다섯 자리(결정 박자 · A* 간격 · 길 묵음 둘 · 밤 귀가 해 몫 · 이동 문)가 같은 배율 하나를 읽는다(같은 굴림 · 배율 1 = 종전 값)');
{ const B = LB.swap(ZS10, 'if (_s > 1) npc.nextDecisionAt = now + (npc.nextDecisionAt - now) / _s; }', 'if (_s > 1) npc.nextDecisionAt = now + (npc.nextDecisionAt - now); }');   // [T1615] 결정 박자만 배율을 안 읽는 사본(다섯 중 한 자리)
  ok(B.n === 1 && B.src !== ZS10 && !five10(B.src), '⑩ T1295 미끼 — 존 다섯 자리 중 결정 박자 한 자리만 배율을 안 나누는 사본은 빨강(T1518 줄을 끼워도 허용 정규식이 느슨하지 않다)', `바꾼 자리 ${B.n}`); }
{ const mid = ZS10.replace(/(npc\.nextDecisionAt = now \+ 500 \+ _dn\(\) \* 1000;\n)/, '$1  /* 끼운 줄 */ void 0;\n'); ok(mid !== ZS10 && five10(mid), '⑩ T1295 — 결정 박자 둘레에 줄이 더 끼어도(T1518 꼴) 다섯 자리 읽기는 안 깨진다(붙은 줄을 안 읽는다)', `끼운 사본 ${mid !== ZS10}`); }
ok(/now - t\.at < \(t\.draw \? G_DRAWW : G_STOREW\) \/ t1295S\(npc\)/.test(VS) && /now - S\.at < G_STOREW \/ t1295S\(npc\)/.test(VS) && VS.includes("now + (9000 + (_pidHash(npc.pid) % 7) * 1500) / t1295S(npc);") && VS.includes('npc._jobT = now + (9000 + (h % 7) * 1500) / t1295S(npc);')
  && /const _w95 = t1295Wp\(npc, now\);/.test(VS) && /const _w95g = t1295Wp\(npc, now\);/.test(VS),
  '⑩ T1295 — 생활층 넷(곳간 사다리 머묾 둘 · 일감 없는 쉼 둘)과 해 몫 둘이 같은 축 · 일 머묾(`_t1243MinMs`)은 종전 그대로');
// 걸음 — zone.js 의 `_t1295Walk` 본문 그대로(사본 0)를 떼어 내 몫을 견준다
{ const i0 = ZS10.indexOf('function _t1295Walk(p, dt, sub) {'), i1 = ZS10.indexOf('\nfunction _t1295Stale', i0);
  const src = ZS10.slice(i0, i1);
  const mk = (s) => new Function('SimVillages', '_desSpeed', '_desPut', 'Roads', 'T1499_VW', src + '\nreturn _t1295Walk;')(
    { t1295S: () => s, _t1295Stat: { walks: 0, walkPx: 0 } }, () => 38.4, (p, x, y) => { p.x = x; p.y = y; }, { stampEntityPx() {} }, false);   // T1499_VW = 판 자 걸음 손잡이 끔(종전 줄)
  const P = [{ x: 100, y: 0 }, { x: 100, y: 100 }, { x: 300, y: 100 }];
  const a = { x: 0, y: 0, vx: 5, vy: 5, path: P, pathIndex: 0 }, wk = mk(5760);
  const r1 = wk(a, 0.001);   // 38.4 × 0.001 × 5,760 = 221.184 px — 두 점을 지나 셋째 다리 위
  const onSeg = Math.abs(a.y - 100) < 1e-9 && a.x > 100 && a.x < 300;
  ok(i0 > 0 && r1 === true && a.pathIndex === 2 && onSeg && Math.abs(a.x - (100 + 21.184)) < 1e-6 && a.vx === 0 && a.vy === 0,
    '⑩ T1295 — 걸음 = 그 자리 빠르기 × dt × 배율을 길 점 차례로(점을 지나면 다음 다리 · 길 밖 0 · 속도 칸 0)', `${a.x.toFixed(3)},${a.y}`);
  wk(a, 1); ok(a.x === 300 && a.y === 100 && a.pathIndex === 3, '⑩ T1295 — 길 끝에서 선다(넘어 가지 않는다)');
  const b = { x: 0, y: 0, vx: 1, vy: 0, path: P, pathIndex: 0 }; ok(mk(1)(b, 0.5) === false && b.x === 0 && b.vx === 1, '⑩ T1295 — 배율 1(운영 시계 · 끔)이면 손대지 않는다(종전 이동 문)'); }
ok(z0.cand.includes('gourd') && !zG.cand.includes('gourd') && zG.gourd && !z0.gourd && zG.cand.length === z0.cand.length - 1,
  '⑩ T1295 ④ `T1295_GOURD`(끔 기본) 켬 = 박만 마을 밭 후보 밖(그 밖 후보 그대로)', `5월 밭 ${z0.cand.length} → ${zG.cand.length}`);
ok(/김세빈 · 김민구 2024 「한반도 선·역사시대 박의 재배와 이용」/.test(VS), '⑩ T1295 ④ 출처 줄');
// 판 시계 서버 판 — 몸이 밭에 닿아 거두고 · 일괄 밭 일 0(캐논 797) · 미끼(일괄 걷음을 끈 사본 = 몸 없이 밭 일) → 빨강
if (process.env.T1295_SKIP_RUN === '1') console.log('  · ⑩ T1295 서버 판 건너뜀(T1295_SKIP_RUN=1) — 통과로 세지 않는다');
else {
  const os = require('os'), D = fs.mkdtempSync(path.join(os.tmpdir(), 't1295h-')); require('./lib-tmp').own(D);   // [T1400] lib-tmp — 판 끝(빨강 · 상한 포함)에 지운다
  const run = (days, out, extra) => { const e = Object.assign({}, process.env); for (const k of KNOBS) delete e[k]; delete e.NODE_OPTIONS;
    Object.assign(e, { T1243_FARM_ON: '1', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T745_VCLOCK: '1', T577_PAR: '1', T577_DIR: path.join(D, out), T577_TAG: out, T1295_PROBE_OUT: path.join(D, out + '.json'),
      NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 't745-vclock.js')} -r ${path.join(ROOT, 'scripts', 't1295-probe.js')}` }, extra || {});
    return { days, env: e, js: path.join(D, out + '.json'), cap: 1800000 }; };
  const bodyOnly = (r) => r && !r.err && r.batchTasks === 0 && r.batchClear === 0 && r.ghostBatch === 0 && r.cutDays > 0;
  const [R, Bt] = go([run(112, 'on'), run(45, 'bait', { T1295_PROBE_BAIT: 'batch' })]);
  ok(bodyOnly(R) && R.walks > 0 && R.reaped > 0 && R.harvN > 0 && R.pick > 0,
    '⑩ T1295 — 판 시계 112날(밭 켬 · 몸 전부): 몸이 밭 칸에 닿아 심고 거둔다 · 곳간에 든 수확 > 0 · 일괄 밭 일 0', R.err || `심은 ${R.pick} · 거둔 ${R.reaped} · 곳간 수확 ${R.harvN} · 몸 개간 ${R.bodyCells} · 걸음 ${R.walks}`);
  ok(Bt && !Bt.err && Bt.baitN === 1 && !bodyOnly(Bt) && Bt.batchTasks > 0, '⑩ T1295 미끼 — 밭 길 일괄 걷음을 끈 사본(몸 없이 밭 일을 세는 판)은 빨강', Bt.err || `바꾼 자리 ${Bt.baitN} · 일괄 일감 ${Bt.batchTasks}`);
}
// ── ⑪ T1316 — 판 시계 몸 축을 농부 밖 마을 몸(나무꾼 · 어부 · 광부 · 곳간 인출)으로 · 틱 토막 ──
const Q11 = `const V=require('./server/villages');const B=V.__p3Bind({});
const o={k:V.T1316_BODY_CLOCK,ks:V.T1316_SUBSTEP};const J=(j)=>({simJob:j,simVillageId:1});
const run=()=>({f:V.t1295S(J('farmer')),l:V.t1295S(J('lumberjack')),fi:V.t1295S(J('fisher')),m:V.t1295S(J('miner')),h:V.t1295S(J('hunter')),K:V.t1316K(J('miner'),1/30),KF:V.t1316K(J('farmer'),1/30)});
o.noZone=run();B.state.deps=Object.assign({},B.state.deps||{},{zoneAwake:()=>true});B.state.dayMs=250;o.fast=run();B.state.dayMs=require('./server/zone-config').WORLD.dayLengthMs;o.live=run();
o.minTask=B._t1221Cost(1);console.log(JSON.stringify(o));`;
const u0 = sub({ T1243_FARM_ON: '1' }, Q11), u1 = sub({ T1243_FARM_ON: '1', T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1' }, Q11), uN = sub({ T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1' }, Q11);
ok(!u0.k && !u0.ks && u0.fast.f === 5760 && u0.fast.l === 1 && u0.fast.fi === 1 && u0.fast.m === 1 && u0.fast.K === 1,
  '⑪ T1316 — 끔 기본 = 농부만 배율(T1295 그대로) · 나무꾼 · 어부 · 광부 1 · 토막 1');
ok(u1.fast.l === 5760 && u1.fast.fi === 5760 && u1.fast.m === 5760 && u1.fast.h === 1 && u1.live.l === 1 && u1.noZone.l === 1 && uN.fast.l === 1 && uN.fast.f === 1,
  '⑪ T1316 — 켬 = 나무꾼 · 어부 · 광부도 같은 배율(사냥꾼 뺌) · 운영 시계 · 존 없음 · 밭 끔 = 1', `${u1.fast.l}`);
ok(u1.fast.K === Math.ceil((u1.fast.m / 30) / u1.minTask) && u1.fast.K === 3 && u1.fast.KF === 3 && u1.live.K === 1 && u0.fast.K === 1,
  '⑪ T1316 ③ 토막 K = ⌈틱의 게임 분 ÷ 김매기 한 번(T1221 정본)⌉ — 판 시계 3 · 운영 시계 · 끔 1', `K ${u1.fast.K} · 김매기 ${u1.minTask.toFixed(1)}분`);
{ const VS11 = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), ZS11 = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
  const spots = ['if (now - npc._t561Hall.at < G_STOREW / t1295S(npc))', 'npc._jobT = now + (6000 + (h % 5) * 1000) / t1295S(npc);', 'npc._fishT = now + (9000 + (h % 5) * 2000) / t1295S(npc);',
    'now - npc._vgSince > SCH_VG_STUCK / t1295S(npc)', 'npc._jobT = now + (7000 + (h2 % 5) * 1200) / t1295S(npc);', 'if (now - leg.at >= G_DRAWW / t1295S(npc))',
    'const _SW = S.MINE_SWING_MS / t1295S(npc);   // ★[T1316] 한 타', 'const swH = Math.floor(state.dayMs / 24 / _SW);', "/ sp * 1000 / t1295S(npc) : 0;"];
  const miss = spots.filter((x) => !VS11.includes(x));
  ok(!miss.length, '⑪ T1316 — 농부 밖 몸의 실 ms 박자 자리(회관 머묾 · 작업 스윙 · 낚시 머묾 · 정체 판정 · 회관 서성임 · 집 크루 사다리 · 광부 한 타 · 한 시간 타수 · 짐 왕복)가 같은 배율', miss.join(' / '));
  ok(/const _K95 = \(npc\.simVillageId && SimVillages\.t1316K\) \? SimVillages\.t1316K\(npc, dt\) : 1;/.test(ZS11) && /if \(_K95 > 1\) \{ for \(let k = _K95 - 1; k >= 0; k--\) \{ npcStep\(npc, dt \/ _K95, now - k \* dt \* 1000 \/ _K95\); if \(k > 0\) _t1295Walk\(npc, dt \/ _K95, 1\); \} \}/.test(ZS11)
    && /if \(!sub && SimVillages\.t1316K\) \{ const K = SimVillages\.t1316K\(p, dt\); if \(K > 1\) dt \/= K; \}/.test(ZS11),
    '⑪ T1316 ③ 결정 문 = 토막마다 결정 · 걸음(합 = dt — 이동 문은 마지막 토막만)'); }
if (process.env.T1295_SKIP_RUN === '1') console.log('  · ⑪ T1316 서버 판 건너뜀(T1295_SKIP_RUN=1) — 통과로 세지 않는다');
else {
  const os = require('os'), D = fs.mkdtempSync(path.join(os.tmpdir(), 't1316h-')); require('./lib-tmp').own(D);   // [T1400] lib-tmp — 판 끝(빨강 · 상한 포함)에 지운다
  const run = (days, out, extra) => { const e = Object.assign({}, process.env); for (const k of KNOBS) delete e[k]; delete e.NODE_OPTIONS;
    Object.assign(e, { T1243_FARM_ON: '1', T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T400_BUILD_ACT: '0', T745_VCLOCK: '1', T577_PAR: '1', T577_DIR: path.join(D, out), T577_TAG: out, T1295_PROBE_OUT: path.join(D, out + '.json'),
      NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 't745-vclock.js')} -r ${path.join(ROOT, 'scripts', 't1295-probe.js')}` }, extra || {});
    return { days, env: e, js: path.join(D, out + '.json'), cap: 2400000 }; };
  const L = (r, job, labs) => labs.reduce((a, l) => a + ((r.lab || {})[job + '|' + l] || 0), 0);
  const [R, Bm] = go([run(60, 'on'), run(60, 'bait', { T1295_PROBE_BAIT: 'mine' })]);
  const n = R.err ? null : { fish: L(R, 'fisher', ['낚시', '드리움', '낚음']), mine: L(R, 'miner', ['채광']), draw: Object.keys(R.lab || {}).filter((k) => k.endsWith('|인출')).reduce((a, k) => a + R.lab[k], 0), farm: L(R, 'farmer', ['파종', '김매기', '개간']) };
  ok(n && n.fish > 0 && n.mine > 0 && n.draw > 0 && n.farm > 0 && R.mineKg > 0 && R.batchTasks === 0,
    '⑪ T1316 — 판 시계 60날(밭 켬 · 몸 전부 · 켬): 어부 · 광부 · 농부 몸이 일터에서 일하고(라벨 몸-틱) · 곳간 인출 > 0 · 광부 몸이 캔 kg > 0 · 일괄 밭 일 0', R.err || `낚시 ${n.fish} · 채광 ${n.mine} · 인출 ${n.draw} · 밭 ${n.farm} · 광부 ${R.mineKg} kg`);
  console.log('  · ⑪ [상황] 나무꾼 · 채집꾼은 이 세계(`T325_WOOD_ACT` · `T347_FORAGE_ACT` 끔 기본)에서 econ 식이 낸다 — 몸 일 라벨 없음(벌목 ' + L(R, 'lumberjack', ['벌목']) + ')');
  ok(Bm && !Bm.err && Bm.baitN === 1 && R.mineKg > 0 && !(Bm.mineKg > R.mineKg * 0.1), '⑪ T1316 미끼 — 광부 한 타만 실 ms 축으로 되돌린 사본은 빨강(광부 몸 kg 이 켬 판의 10분의 1 아래)', Bm.err || `바꾼 자리 ${Bm.baitN} · ${Bm.mineKg} : ${R.mineKg} kg`);
}
// ── ⑫ T1326 — 다섯 직업 축(농부 · 나무꾼 · 어부 · 광부 · 사냥꾼)이 판 시계 몸 축 하나 · 몸 축 직업은 일괄 명부가 몸을 안 든다 ──
const Q12 = `const V=require('./server/villages');const B=V.__p3Bind({});const J=(j)=>({simJob:j,simVillageId:1});
const o={k:V.T1326_HUNT_CLOCK};B.state.deps=Object.assign({},B.state.deps||{},{zoneAwake:()=>true,moveSpeed:120,dayPhaseRatio:0.6});
const run=()=>({f:V.t1295S(J('farmer')),l:V.t1295S(J('lumberjack')),fi:V.t1295S(J('fisher')),m:V.t1295S(J('miner')),h:V.t1295S(J('hunter')),cs0:V._t1202ClockShort(),csL:V._t1202ClockShort({dbId:1},'lumberjack'),csH:V._t1202ClockShort({dbId:1},'hunter')});
B.state.dayMs=250;o.fast=run();B.state.dayMs=require('./server/zone-config').WORLD.dayLengthMs;o.live=run();console.log(JSON.stringify(o));`;
const B12 = { T1243_FARM_ON: '1', T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1' };
const w0 = sub(B12, Q12), w1 = sub(Object.assign({ T1326_HUNT_CLOCK: '1' }, B12), Q12), wF = sub({ T1243_FARM_ON: '1' }, Q12);
ok(!w0.k && w0.fast.h === 1 && w0.fast.l === 5760, '⑫ T1326 — 끔 기본 = 사냥꾼 배율 1(T1316 그대로 · 나무꾼 5760)');
ok(w1.k && [w1.fast.f, w1.fast.l, w1.fast.fi, w1.fast.m, w1.fast.h].every((x) => x === 5760) && [w1.live.f, w1.live.l, w1.live.h].every((x) => x === 1),
  '⑫ T1326 — 켬 = 다섯 직업이 같은 배율(판 시계) · 운영 시계 1', `${w1.fast.h}`);
ok(w1.fast.cs0 === true && w1.fast.csL === false && wF.fast.csL === true && w1.live.cs0 === false && w1.live.csL === false,
  '⑫ T1326 ③ 일괄 명부 시계 문턱 — 몸 축에 든 직업(판 시계 · T1316 켬)은 왕복할 수 있다(명부가 그 몸을 안 든다) · 인자 없음 · 몸 축 끔 = 종전(판 시계 짧음)',
  `${w1.fast.cs0}/${w1.fast.csL}/${wF.fast.csL}`);
{ const WS12 = fs.readFileSync(path.join(ROOT, 'server', 'wildlife.js'), 'utf8'), ZS12 = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), VS12 = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  ok(WS12.includes('const _s95 = _t1326S(pr._real);') && WS12.includes('_hunterBrain(pr, S, _s95 > 1 ? _s95 / H.TICK_HZ : 1 / H.TICK_HZ);'),
    '⑫ T1326 ② 사냥꾼 두뇌(추적 · 짐승 쫓기) dt = 같은 배율 × 틱(배율 1 = 종전 1/TICK_HZ) · 짐승 장부는 안 건드린다');
  ok(ZS12.includes('(p._huntSpd > 0 ? p._huntSpd : 1)') && VS12.includes("(npc.simJob !== 'hunter' || T1326_HUNT_CLOCK)") && VS12.includes('const bodies = _t1202ClockShort(vil, job) ?'),
    '⑫ T1326 — 걸음은 사냥꾼 뜀 배수를 그대로 곱한다 · 문은 사냥꾼을 켬일 때만 · 명부는 직업 인자로 문턱을 본다'); }
if (process.env.T1295_SKIP_RUN === '1') console.log('  · ⑫ T1326 서버 판 건너뜀(T1295_SKIP_RUN=1) — 통과로 세지 않는다');
else {
  const os = require('os'), D = fs.mkdtempSync(path.join(os.tmpdir(), 't1326h-')); require('./lib-tmp').own(D);   // [T1400] lib-tmp — 판 끝(빨강 · 상한 포함)에 지운다
  const run = (days, out, extra) => { const e = Object.assign({}, process.env); for (const k of KNOBS) delete e[k]; delete e.NODE_OPTIONS;
    Object.assign(e, { T1243_FARM_ON: '1', T325_WOOD_ACT: '1', T1195_HUNT_REAL: '1', T1316_BODY_CLOCK: '1', T1316_SUBSTEP: '1', T1326_HUNT_CLOCK: '1', VILLAGE_NPC_CAP: 'Infinity', VILLAGE_CARAVAN_MAX: '0', T745_VCLOCK: '1', T577_PAR: '1', T577_DIR: path.join(D, out), T577_TAG: out, T1295_PROBE_OUT: path.join(D, out + '.json'),
      NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 't745-vclock.js')} -r ${path.join(ROOT, 'scripts', 't1295-probe.js')}` }, extra || {});
    return { days, env: e, js: path.join(D, out + '.json'), cap: 2400000 }; };
  const L = (r, job, labs) => labs.reduce((a, l) => a + ((r.lab || {})[job + '|' + l] || 0), 0);
  const [R, Bh] = go([run(40, 'on'), run(40, 'bait', { T1295_PROBE_BAIT: 'hunt' })]), h = (r) => (r && r.hunt && r.hunt.reachN) || 0;
  const wd = R.err ? null : { cut: L(R, 'lumberjack', ['벌목']), got: (R.got || {}).wood || 0, body: R.woodBody || 0, ros: R.t1202 ? R.t1202.roster.lumberjack : -1 };
  ok(wd && h(R) > 0 && wd.cut > 0 && wd.body > 0 && Math.abs(wd.got - wd.body) < 1e-3 && wd.ros === 0 && L(R, 'fisher', ['낚시']) > 0 && R.mineKg > 0 && R.batchTasks === 0,
    '⑫ T1326 — 판 시계 40날(밭 · 나무꾼 몸 · 사냥 몸 켬 · 몸 전부): 사냥꾼이 짐승에 닿고 · 나무꾼 몸이 베어 곳간에 든 통나무 = 몸이 든 몫(일괄 명부 0) · 어부 · 광부 몸 일',
    R.err || `닿음 ${h(R)} · 벌목 ${wd.cut} · 통나무 ${wd.got.toFixed(1)}(몸 ${wd.body.toFixed(1)}) · 명부 ${wd.ros}`);
  ok(Bh && !Bh.err && Bh.baitN === 1 && h(R) > 0 && !(h(Bh) > h(R) * 0.1), '⑫ T1326 미끼 — 사냥꾼만 실 초 축으로 되돌린 사본은 빨강(닿음이 켬 판의 10분의 1 아래)', Bh.err || `바꾼 자리 ${Bh.baitN} · ${h(Bh)} : ${h(R)}`);
}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
