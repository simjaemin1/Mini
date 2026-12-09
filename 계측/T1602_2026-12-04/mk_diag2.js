'use strict';
// 진단2 표 뽑기 — pr2.json(probe2.js) → 진단2.md. 사용: node mk_diag2.js <pr2.json>
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const p=process.argv[2]; const buf=fs.readFileSync(p); const D=JSON.parse((p.endsWith('.gz')?zlib.gunzipSync(buf):buf).toString());
const f=(x,d=2)=>x==null||!isFinite(x)?'–':(+x).toFixed(d);
const out=[],P=s=>out.push(s);
const agg={}, mix={}, fa=[];
P('# T1602 진단2 — 채집 값은 왜 부풀었나 (켬 \'2\' · 시드 1020 · 200날 · HEAD e454cf0c · 제품 코드 고침 0)');
P('');
P('판: `T1545_JOB_SCALE=2 NODE_OPTIONS="--require 계측/T1602_2026-12-04/probe2.js" T17_JSON=… node scripts/t17-metrics.js 200 1020` → `node 계측/T1602_2026-12-04/mk_diag2.js pr2_raw.json.gz`. 손잡이 '+JSON.stringify(D.flags)+' (T1226 꺼짐 = 접은 일꾼 수 없음 → 나누는 수 n = 그날 머릿수).');
P('기록 = 150 · 175 · 200날 이후 `allocRealCandidates` 첫 부름(마을: 농촌13 · 18 · 12 · 어촌2 · 임업2 — 농촌12 는 200날 · 어촌2 는 200날 부름이 없어 빠짐). 몫 = e[r] × 쓸모값 ÷ n × period(100) = 채집꾼 1인의 100날 값. 쓸모값 iv = max(먹는 값 sfp × W(food), 시세 W(r)).');
P('');
for(const r of D.recs){
  const fg=r.terms.filter(t=>t.job==='forager'); const b=r.blend.find(x=>x.job==='forager'), bf=r.blend.find(x=>x.job==='farmer');
  const d=(t)=>(t.ne!=null?Math.max(1,t.ne):t.n);
  const tot=fg.reduce((s,t)=>s+t.e*t.iv/d(t)*t.period,0);
  const pot=D.pot[r.v]||{}; const days=Object.keys(pot).map(Number).filter(x=>x<=r.day&&x>r.day-30);
  const splitOf=(dayList,item)=>{ let fo=0,ot=0; const who={}; for(const dd of dayList){ const a=(pot[dd]||{})[item]||{}; for(const k in a){ const job=k.includes('|')?k.split('|')[1]:'층'+k; who[job]=(who[job]||0)+a[k]; if(k.endsWith('|forager')) fo+=a[k]; else ot+=a[k]; } } return {fo,ot,who}; };
  P(`## ${r.v} · ${r.tgt}날(${r.day}) — 채집 ${r.counts.forager}명 · 농부 ${r.counts.farmer}명 · W(food) ${f(fg[0]&&fg[0].Wf)} · h ${f(r.rk&&r.rk.h)}`);
  P('| 품목 | e[r] | W(r) 시세 | sfp 열량 | 먹는 값 sfp×W(food) | iv(큰 쪽) | 몫(100날) | 몫 % | 까닭 | 그날 낸 이: 채집 / 다른 직업(직업별) | 30날 평균 채집 몫 % |');
  P('|---|---|---|---|---|---|---|---|---|---|---|');
  const rows=fg.map(t=>({t,sh:t.e*t.iv/d(t)*t.period})).sort((a,b)=>b.sh-a.sh);
  for(const {t,sh} of rows){ const eat=t.sfp*t.Wf; const sell=t.old!=null?t.old:t.W; const why=(t.old==null&&t.job==='farmer'&&t.r!=='food')?'㉯ 먹는 값(낟알)':(t.iv===sell&&sell>=eat?'㉮ 시세(종전 값식)':'㉯ 먹는 값'); const s1=splitOf([r.day],t.r), s30=splitOf(days,t.r);
    const oth=Object.entries(s1.who).filter(([k])=>k!=='forager').map(([k,v])=>k+' '+f(v,2)).join(', ')||'0';
    const pc=100*sh/tot; const share30=(s30.fo+s30.ot)>0?100*s30.fo/(s30.fo+s30.ot):null;
    P(`| ${t.r} | ${f(t.e,3)} | ${f(t.W)} | ${f(t.sfp,3)} | ${f(eat)} | ${f(t.iv)} | ${f(sh,1)} | ${f(pc,1)} | ${why} | ${f(s1.fo,2)} / ${oth} | ${f(share30,0)} |`);
    const a=agg[t.r]=agg[t.r]||{pc:[],sh:[],why:{},W:[],eat:[]}; a.pc.push(pc); a.sh.push(sh); a.why[why]=(a.why[why]||0)+1; a.W.push(t.W); a.eat.push(eat);
    const m=mix[t.r]=mix[t.r]||{fo:0,ot:0,oth:{}}; m.fo+=s30.fo; m.ot+=s30.ot; for(const k in s30.who) if(k!=='forager') m.oth[k]=(m.oth[k]||0)+s30.who[k]; }
  P(''); P(`채집 항 합 g0 = ${f(tot,1)} (함수가 적은 g0 ${f(b&&b.g0,1)}) · s ${f(b&&b.s,3)} · 폴백 gain ${f(b&&b.gain,1)} · 블렌드 뒤 g ${f(b&&b.g,1)} · 피커 h 곱한 뒤 forager ${f((r.rk.list.find(x=>x[0]==='forager')||[])[1],1)} (h ${f(r.rk.h)})`);
  const ft=r.terms.filter(t=>t.job==='farmer'); const fi=r.terms.filter(t=>t.job==='fisher');
  const pf=pot[r.day]||{}; const crop=['wheat','rice','barley','hemp','ramie'].map(k=>[k,Object.values(pf[k]||{}).reduce((a,b)=>a+b,0)]); const food=Object.values(pf.food||{}).reduce((a,b)=>a+b,0);
  if(ft[0]){ const t=ft[0]; const cs=crop.reduce((a,x)=>a+x[1],0);
    P(`농부 항: e[food] ${f(t.e,2)} ÷ n ${t.n} = ${f(t.e/t.n,3)}/인·날 × W(food) ${f(t.W)} × 100 = g0 ${f(t.e*t.iv/t.n*100,1)} · 블렌드 s ${f(bf&&bf.s,3)} · 폴백 gain ${f(bf&&bf.gain,1)} → g ${f(bf&&bf.g,1)} · h 곱한 뒤 ${f((r.rk.list.find(x=>x[0]==='farmer')||[])[1],1)} · 도구 tr ${f(r.rk.tr,2)} · 그날 농부가 낸 잠재: food ${f(food,2)} + 곡·삼 품목 ${crop.map(x=>x[0]+' '+f(x[1],2)).join(' ')} (합 ${f(cs,2)}) → food 칸이 전체 수량의 ${f(100*food/(food+cs),0)}%`);
    fa.push({v:r.v,tgt:r.tgt,pc:100*food/(food+cs),tr:r.rk.tr,s:bf&&bf.s,g0:t.e*t.iv/t.n*100,gain:bf&&bf.gain,g:bf&&bf.g}); }
  if(fi[0]){ const t=fi[0]; P(`어부 항: e[fish] ${f(t.e,3)} ÷ n ${t.n} × W(fish) ${f(t.W)} × 100 = ${f(t.e*t.iv/t.n*100,1)} · 블렌드 g ${f((r.blend.find(x=>x.job==='fisher')||{}).g,1)}`); }
  P('');
}
P('## 요약 — 채집 값을 부풀린 품목(13 기록 평균 몫 %)');
P('| 품목 | 평균 몫 % | 평균 W(r) | 평균 먹는 값 | 까닭 | 30날 채집꾼 몫 % (합) | 다른 직업이 낸 몫 |'); P('|---|---|---|---|---|---|---|');
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const [r,a] of Object.entries(agg).sort((x,y)=>mean(y[1].pc)-mean(x[1].pc))){ const m=mix[r]; P(`| ${r} | ${f(mean(a.pc),1)} | ${f(mean(a.W))} | ${f(mean(a.eat))} | ${JSON.stringify(a.why)} | ${f(100*m.fo/(m.fo+m.ot||1),0)} | ${Object.entries(m.oth).map(([k,v])=>k+' '+f(v,1)).join(', ')||'0'} |`); }
P('');
P('## 농부 (기록별)'); P('| 마을·날 | food 칸 % | g0 | gain | 블렌드 뒤 g | tr |'); P('|---|---|---|---|---|---|');
for(const x of fa) P(`| ${x.v} ${x.tgt} | ${f(x.pc,0)} | ${f(x.g0,0)} | ${f(x.gain,0)} | ${f(x.g,0)} | ${f(x.tr,2)} |`);
fs.writeFileSync(path.join(__dirname,process.env.MK_OUT||'진단2.md'),out.join('\n')+'\n');
console.log(out.slice(out.indexOf('## 요약 — 채집 값을 부풀린 품목(13 기록 평균 몫 %)')).join('\n'));
