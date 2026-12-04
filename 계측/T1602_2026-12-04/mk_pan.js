'use strict';
// T1602 표 뽑기 — raw.json.gz(probe.js 가 남긴 마을 × 날 줄)에서 표.md 를 만든다. 사용: node 계측/T1602_2026-12-04/mk.js [raw경로]
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const dir=__dirname, rawP=process.argv[2]||path.join(dir,'raw.json.gz');
const TO=+(process.env.PR_TO||250);
const buf=fs.readFileSync(rawP); const D=JSON.parse((rawP.endsWith('.gz')?zlib.gunzipSync(buf):buf).toString());
const J=['farmer','forager','fisher','hunter'], KO={farmer:'농부',forager:'채집',fisher:'어부',hunter:'사냥'};
D.rows=D.rows.filter(r=>r.day<TO); D.starve=D.starve.filter(x=>x[1]<TO);
const SICK=(process.env.T_SICK||'농촌13,농촌4,농촌18,광산7').split(','); const FROM=D.from;
const f=(x,d=3)=>x==null||!isFinite(x)?'–':(+x).toFixed(d);
const by={}; for(const r of D.rows)(by[r.v]=by[r.v]||[]).push(r);
const stv={}; for(const [n,day,job,cause] of D.starve)(stv[n]=stv[n]||[]).push(day);
const mean=(a)=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
// 멀쩡한 둘 — 굶어 죽음 0 · 농부와 채집꾼이 150~250 내내 있는 마을(둘 중 적은 쪽 평균 인원이 큰 둘)
const cand=Object.keys(by).filter(n=>!SICK.includes(n)&&!(stv[n]||[]).length).map(n=>{const R=by[n];const mf=mean(R.map(r=>r.c.farmer)),mg=mean(R.map(r=>r.c.forager));return{n,mf,mg,m:Math.min(mf,mg),min:Math.min(...R.map(r=>Math.min(r.c.farmer,r.c.forager)))};}).filter(x=>x.min>=1).sort((a,b)=>b.m-a.m);
const OK=(process.env.T_OK?process.env.T_OK.split(','):cand.slice(0,2).map(x=>x.n));
// 마을 × 창 × 직업
function win(n,k){ return by[n].filter(r=>Math.floor((r.day-FROM)/10)===k); }
function agg(R,j){ // R = 줄들(창 또는 전체) → 직업 j 집계
  const dd=R.filter(r=>r.c[j]>0); const pd=R.reduce((s,r)=>s+r.c[j],0), wk=R.reduce((s,r)=>s+(r.wk[j]||0),0), pr=R.reduce((s,r)=>s+(r.prod[j]||0),0);
  const t=(k)=>mean(dd.filter(r=>r.t&&r.t[j][k]!=null).map(r=>r.t[j][k]));
  // 한 사람 더(식): 채집 = 지속량 식(n·fsc−(n−1) 몫) · 농부 = 도구 몫(곳간 도구 ≥ 도구 일꾼이면 평균 · 아니면 0.25÷tb)
  const mg=[]; for(const r of dd){ const n=r.c[j], avg=(r.prod[j]||0)/n; let m=null;
    if(j==='forager'){ const fs=r.fsc==null?1:r.fsc; const mf=fs>=1?1:Math.max(0,Math.min(1,n*fs-(n-1))); m=(avg/(fs>0?fs:1))*mf; }
    else if(j==='farmer'){ m=avg*((r.tool>=r.td)?1:(r.tb>0?0.25/r.tb:1)); } else m=avg;
    mg.push(m); }
  return {pd,wk,pr,real:pd?pr/pd:null,realWk:wk?pr/wk:null,n:mean(R.map(r=>r.c[j])),opp:t('opp'),cand:t('cand'),gain:t('gain'),rk:t('rk'),opF:t('opF'),opS:t('opS'),mrg:mg.length&&pd?mg.reduce((a,b)=>a+b,0)/mg.length:null};
}
const out=[]; const P=(s)=>out.push(s);
const S={}; // 요약
function grp(names){ const g={}; for(const j of J){ const rs=names.map(n=>{const a=agg(by[n],j); return (a.real>0&&a.n>=0.5)?{n,a,opp:a.opp/a.real,opF:a.opF/a.real,cand:a.cand/a.real,gain:a.gain/a.real,pk:a.rk==null?null:a.rk/a.real,mrgR:a.mrg==null?null:a.gain/a.mrg}:null;}).filter(Boolean); g[j]={rs,mean:(k)=>mean(rs.filter(x=>x[k]!=null&&isFinite(x[k])).map(x=>x[k]))}; } return g; }
const GS=grp(SICK.filter(n=>by[n])), GO=grp(OK);
P('# T1602 판 — 고친 뒤 직업 저울 표 대 실현 (켬 \'2\' · 시드 1020 · 400날 판의 150~250날)');
P('');
P(`판: \`T1545_JOB_SCALE=2 NODE_OPTIONS="--require 계측/T1602_2026-12-04/probe.js" T17_JSON=… node scripts/t17-metrics.js 250 1020\` · 재는 날 ${FROM}~${FROM+99}(열흘 창 10개) · 손잡이 ${JSON.stringify(D.flags)}(작물 철 T1179 꺼짐 = 농부 산출이 **매일 곳간에 든다 · 거둠 날 없음**).`);
P('굶는 넷 = '+SICK.join(' · ')+' / 멀쩡한 둘(굶어 죽음 0 · 농부·채집꾼 상주) = '+OK.join(' · '));
P('');
P('## 요약 — 표 값 ÷ 실현 값 (식량 단위 · 1인 하루 · 150~250 전체 · 농부 = 전체 합 ÷ 농부 사람·날)');
P('실현 = 그 직업 일로 곳간에 든 먹을 것(세금 뗀 뒤 · `_t86Factor` 식량 환산)을 그 직업 사람·날로 나눔. 표 값 = 그날의 값 ÷ `w(food)`(h 는 양쪽에 곱해지니 뺌)을 날 평균. opp = `opportunityCost`(채집엔 돌 값 · 약초 값이, 사냥엔 가죽 값이 들어 있다) · 피커 값 = 피커가 실제로 부른 `_t1545Ranked` 목록의 그 직업 값 ÷ h ÷ 100 ÷ w(food)(채집은 h 를 채소·약초 몫에만 곱한 식이라 ÷h 는 근사) · opF = 그 식에서 먹을 것 몫만(채집 = 채소 값 몫 · 사냥 = 고기 몫 · opS = 채집 돌 몫) · cand = `_ratCandsOf` 후보 ÷ 100 · gain = 전환 문의 얻는 쪽 `t1580Val`(h=1 · 한 사람 더 · 지속량·도구 몫 반영) · 마을마다 낸 뒤 마을 평균.');
P('');
P('| 직업 | 마을군 | 실현 1인·날 | opp ÷ 실현 | 먹을 것 몫만 opF ÷ 실현 | 피커 값(rk÷h) ÷ 실현 | gain ÷ 실현 | gain ÷ 한사람더(식) | 마을 수(인원 0.5 이상) |');
P('|---|---|---|---|---|---|---|---|---|');
for(const j of J) for(const [nm,G] of [['굶는 넷',GS],['멀쩡한 둘',GO]]){ const g=G[j]; if(!g.rs.length) continue; P(`| ${KO[j]} | ${nm} | ${f(mean(g.rs.map(x=>x.a.real)))} | ${f(g.mean('opp'),2)} | ${f(g.mean('opF'),2)} | ${f(g.mean('pk'),2)} | ${f(g.mean('gain'),2)} | ${f(g.mean('mrgR'),2)} | ${g.rs.length} |`); }
P('');
P('마을별 같은 비(150~250 전체):');
P('');
P('| 마을 | 직업 | 인원 평균 | 실현 1인·날 | 표 opp | opF | opS | cand | gain | 한사람더(식) | opp÷실현 | opF÷실현 | gain÷실현 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const n of [...SICK,...OK]) if(by[n]) for(const j of J){ const a=agg(by[n],j); if(!(a.real>0)) continue; P(`| ${n}${OK.includes(n)?'(멀쩡)':''} | ${KO[j]} | ${f(a.n,1)} | ${f(a.real)} | ${f(a.opp)} | ${f(a.opF)} | ${f(a.opS)} | ${f(a.cand)} | ${f(a.gain)} | ${f(a.mrg)} | ${f(a.opp/a.real,2)} | ${f(a.opF/a.real,2)} | ${f(a.gain/a.real,2)} |`); }
P('');
P('## 마을 상태 (150~250 평균 · 범위)');
P('');
P('| 마을 | 굶어 죽음(누적 · 0~250 · 굶음 계열 훅) | 인구 시작→끝 | 곳간 먹을 것 시작→끝 | `_clearedFrac` | 도구 배수 tb(범위) | 곳간 도구 ÷ 도구일꾼 | 농부 산출이 0 인 날 | 농부 하루 최대÷평균 | 채집 지속량 몫 fsc(평균 · <1 인 날) | 4직업 밖 인원(시작→끝) | w(food) 평균 · h 평균 | 전 원인 죽음 150→250 |');
P('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const n of [...SICK,...OK]) { const R=by[n]; if(!R) continue; const cf=R.map(r=>r.cf).filter(x=>x!=null), tb=R.map(r=>r.tb), fa=R.map(r=>r.prod.farmer||0), fs=R.map(r=>r.fsc==null?1:r.fsc);
  P(`| ${n}${OK.includes(n)?'(멀쩡)':''} | ${(stv[n]||[]).length} | ${R[0].N}→${R[R.length-1].N} | ${f(R[0].fe,0)}→${f(R[R.length-1].fe,0)} | ${cf.length?f(Math.min(...cf),2)+'~'+f(Math.max(...cf),2):'없음(null=1)'} | ${f(Math.min(...tb),2)}~${f(Math.max(...tb),2)} | ${f(mean(R.map(r=>r.td?r.tool/r.td:0)),2)} | ${fa.filter(x=>x===0).length}/${fa.length} | ${f(Math.max(...fa)/(mean(fa)||1),2)} | ${f(mean(fs),2)} · ${fs.filter(x=>x<0.999).length}날 | ${R[0].N-J.reduce((q,j)=>q+R[0].c[j],0)}→${R[R.length-1].N-J.reduce((q,j)=>q+R[R.length-1].c[j],0)} | ${f(mean(R.map(r=>r.wf)),1)} · ${f(mean(R.filter(r=>r.rkh).map(r=>r.rkh)),1)} | ${R[0].dead}→${R[R.length-1].dead} |`); }
P('');
P('## 마을 × 열흘 창 × 직업');
P('');
P('인원 = 창 평균 머릿수(counts) · 실현 = 창 곳간 입고 ÷ (인원 · 날) · 한사람더 = 식으로 가른 몫(채집 지속량 · 농부 도구) · 표 값은 식량 단위 1인 하루(날 평균) · fsc = 채집 지속량 몫 · cf = 개간 완료율 · tb = 도구 배수 · 도구/일꾼 = 곳간 도구 ÷ 도구 일꾼 · 곳간 = 먹을 것 식량 환산 · 죽음 = 창 끝 누적 굶어 죽음.');
for(const n of [...SICK,...OK]){ if(!by[n]) continue; P(''); P(`### ${n}${OK.includes(n)?' (멀쩡)':''}`); P('');
  P('| 창 | 직업 | 인원 | 실현 | 한사람더 | opp | cand | gain | pick(rk÷h) | cf | tb | 도구/일꾼 | 곳간 | 인구 | 죽음 | fsc |'); P('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for(let k=0;k<10;k++){ const R=win(n,k); if(!R.length) continue; const day0=FROM+k*10, last=R[R.length-1];
    const cf=mean(R.filter(r=>r.cf!=null).map(r=>r.cf)), tb=mean(R.map(r=>r.tb)), tl=mean(R.map(r=>r.td?r.tool/r.td:0)), fs=mean(R.map(r=>r.fsc==null?1:r.fsc));
    const dead=(stv[n]||[]).filter(d=>d<=last.day).length;
    for(const j of J){ const a=agg(R,j); if(!(a.pd>0)) continue;
      P(`| ${day0}-${day0+9} | ${KO[j]} | ${f(a.n,1)} | ${f(a.real)} | ${f(a.mrg)} | ${f(a.opp)} | ${f(a.cand)} | ${f(a.gain)} | ${f(a.rk)} | ${cf==null?'–':f(cf,2)} | ${f(tb,2)} | ${f(tl,2)} | ${f(mean(R.map(r=>r.fe)),0)} | ${f(mean(R.map(r=>r.N)),1)} | ${dead} | ${f(fs,2)} |`); } } }
P('');
P('## 한계');
P('- "한 사람 더" = 식으로 갈랐다(채집: 지속량 식 `n·fsc−(n−1)` 몫 · 농부: 곳간 도구가 도구 일꾼에 모자라면 맨손 0.25 ÷ tb). 같은 날 n−1 로 판을 다시 돌린 것은 아니다(판이 하루 8초 · 마을끼리 얽혀 한 마을만 빼면 이웃이 달라진다). 포만(`satMul`) · 건강 · 생산 스탯은 평균과 같다고 뒀다.');
P('- 곳간 입고 = `addProduce` 에서 세금 뗀 뒤 곳간으로 가는 양 × `_t86Factor`(식량 환산 · 곡 = 1 · 생곡 = 수율 · 생선·고기 = 1 · 채집 믹스 = `FORAGE_FOOD_FACTOR`). 요리사 · 갈무리 · 교역은 센 직업이 아니다.');
fs.writeFileSync(path.join(dir,process.env.MK_OUT||'판_상세.md'),out.join('\n')+'\n');
console.log(out.slice(0,28).join('\n'));
