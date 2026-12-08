// T1682: T1679 표 스크립트(t1679tab.js)를 팔 이름만 받게 고친 사본. node t79tab.js <판 폴더> <out.md> <팔>
const fs=require('fs'),zlib=require('zlib'),path=require('path');
const Crops=require('/home/user/Mini/server/crops');
const dir=process.argv[2], outp=process.argv[3], ARM=process.argv[4]||'inf400';
const rd=(fn)=>{ if(fs.existsSync(fn)) return fs.readFileSync(fn); if(fs.existsSync(fn+'.gz')) return zlib.gunzipSync(fs.readFileSync(fn+'.gz')); throw new Error('없음 '+fn); };
const R=JSON.parse(rd(path.join(dir,'t1655-'+ARM+'-1020.json')));
const DAYS=rd(path.join(dir,'t1655-'+ARM+'-1020.days79.jsonl')).toString().trim().split('\n').map(JSON.parse);
const T=R.t79, last=R.lastDay, day0=R.day0||1;
const out=[]; const P=(s)=>out.push(s);
const f=(x,d=0)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b,d=1)=>b>0?f(100*a/b,d)+' %':'-';
const q=(a,p)=>{ if(!a.length) return NaN; a=a.slice().sort((x,y)=>x-y); return a[Math.min(a.length-1,Math.floor(p*(a.length-1)+0.5))]; };
const med=(a)=>q(a,0.5);
const vids=Object.keys(R.ser);
const endPop={}; for(const v of vids){const a=R.ser[v],l=a[a.length-1];endPop[v]=(l[0]>=last)?l[1]:0;}
const E=new Set(vids.filter(v=>endPop[v]===0)), S=new Set(vids.filter(v=>endPop[v]>0));
const G={'세계':new Set(vids),'끝에 빈':E,'남은':S};
P(`# T1679 표 — 판 ${dir.split('/').slice(-1)[0]} · 마지막 날 ${last} · 마을 ${vids.length} · 끝에 빈 ${E.size} · 남은 ${S.size} · err ${R.err}`);
P(`끝에 빈 마을 id: ${[...E].join(',')}`);
P(`T1679 관찰기 켬 ${T&&T.on} · 칸 익음 검사(관찰기 셈 ↔ 제품 \`_cropRipe\`) ${JSON.stringify(T.check)} · 몸 수확 ${R.tot.harvB} · 헤드리스 수확 ${R.tot.harvH} · 몸 심음 ${R.tot.sowB} · 헤드리스 심음 ${R.tot.sowH}`);
const isPer=(c)=>{try{return !!Crops.isPerennial(c);}catch(e){return false;}};
// ═══ 표 1 ═══
P(`\n## 표 1 — 익은 칸의 행방 (칸 수 · kg)`);
P(`익은 칸 = 거둔 칸(몸) + 판 끝에 익은 채 서 있는 칸. kg: 몸이 거둔 것은 수확 한 건의 손에 든 kg, 못 거둔 칸은 그 칸의 한 번 수확 기대 kg(\`cellKgAt\`). 익은 날 = \`readyDay\`(수확 날과 하루 어긋날 수 있다 — 음수는 0).`);
function t1(filter,name){
  const rows={}; for(const g in G) rows[g]={hN:0,hKg:0,nvN:0,nvKg:0,unN:0,unKg:0,waits:[]};
  for(const h of T.h){ if(!filter.h(h)) continue; const v=String(h[0]); for(const g in G) if(G[g].has(v)){ const r=rows[g]; r.hN++; r.hKg+=h[7]; if(h[4]!=null) r.waits.push(Math.max(0,h[5]-h[4])); } }
  for(const s of (T.standEnd||[])){ if(!filter.s(s)) continue; const v=String(s[0]); for(const g in G) if(G[g].has(v)){ const r=rows[g]; if(s[5]){ r.nvN++; r.nvKg+=s[6]; } else { r.unN++; r.unKg+=s[6]; } } }
  P(`\n### ${name}`);
  P(`| 묶음 | 익은 칸 | 몸이 거둠 칸 | 몸 kg | 헤드리스(셈)이 거둠 | 못 거둠(끝에 익은 채) 칸 | 못 거둠 kg | 아직 안 익음(끝) 칸 | 익음→거둠 날 가운데 · 90% · 최대 | 거둠 날 ≤ 0 · ≤ 3 · ≤ 10 · > 10 몫 |`);
  P('|---|---:|---:|---:|---:|---:|---:|---:|---|---|');
  for(const g in G){ const r=rows[g], N=r.hN+r.nvN, w=r.waits; const b=(lo,hi)=>w.filter(x=>x>=lo&&x<=hi).length;
    P(`| ${g} | ${f(N)} | ${f(r.hN)} (${pc(r.hN,N)}) | ${f(r.hKg)} (${pc(r.hKg,r.hKg+r.nvKg)}) | 0 (0 %) | ${f(r.nvN)} (${pc(r.nvN,N)}) | ${f(r.nvKg)} (${pc(r.nvKg,r.hKg+r.nvKg)}) | ${f(r.unN)} | ${f(med(w))} · ${f(q(w,0.9))} · ${f(Math.max(...w,0))} | ${pc(b(0,0),w.length,0)} · ${pc(b(0,3),w.length,0)} · ${pc(b(0,10),w.length,0)} · ${pc(b(11,1e9),w.length,0)} |`); }
  return rows;
}
const lim=day0+364;
const t1all=t1({h:()=>true,s:()=>true},'400날 전체');
t1({h:(h)=>h[5]<=lim,s:(s)=>s[4]!=null&&s[4]<=lim},'첫 365날(익은 날 ≤ '+lim+')');
// 칸 균형
{ const annualH=T.h.filter(h=>!isPer(h[2])).length, started=R.tot.sowB+((T.stand0||[]).length), standing=(T.standEnd||[]).length;
  P(`\n칸 균형(세계): 시작한 칸-사이클 = 몸 심음 ${f(R.tot.sowB)} + 판 첫날 선 칸 ${f((T.stand0||[]).length)} = ${f(started)} · 한해살이 거둠 ${f(annualH)} · 끝에 선 칸 ${f(standing)} ⇒ 거두지 못하고 사라진 칸(영토 밖 등) = ${f(started-annualH-standing)}`);
  const ripeStand=(T.standEnd||[]).filter(s=>s[5]).length; P(`끝에 선 칸 가운데 익은 채 ${f(ripeStand)} · 안 익음 ${f(standing-ripeStand)}(대개 날 ~213 에 심은 겨울 밀 · 보리와 해 끝에 심은 둘째 해 작물)`); }
// 마을 가운데: 칸 몫
{ const per={}; for(const v of vids) per[v]={h:0,n:0}; for(const h of T.h) per[h[0]]&&per[h[0]].h++; for(const s of (T.standEnd||[])) if(s[5]&&per[s[0]]) per[s[0]].n++;
  const sh=(set)=>med([...set].map(v=>per[v].h+per[v].n>0?per[v].n/(per[v].h+per[v].n):NaN).filter(x=>isFinite(x)));
  P(`마을 가운데 못 거둠 칸 몫(끝 기준): 세계 ${f(100*sh(G['세계']),1)} % · 끝에 빈 ${f(100*sh(E),1)} % · 남은 ${f(100*sh(S),1)} %`); }
// 날마다 익은 채 남은 칸(R) 셈
{ let cd=0,kg=0,vd=0,tot=0; const perV={}; for(const d of DAYS) for(const r of d.v){ tot++; if(r[2]>0){cd+=r[2];kg+=r[3];vd++;} perV[r[0]]=(perV[r[0]]||0)+r[2]; }
  P(`\n날마다 끝(=다음 날 첫 틱 앞)에 익은 채 선 칸 R: 마을-날 ${f(tot)} 가운데 R>0 인 날 ${f(vd)} (${pc(vd,tot)}) · 칸-날 합 ${f(cd)} · 그 기대 kg-날 ${f(kg)}`);
  const cells=(T.h.length+(T.standEnd||[]).filter(s=>s[5]).length); P(`칸당 익은 채 기다린 평균 날(칸-날 ÷ 익은 칸) ${f(cd/Math.max(1,cells),2)}`); }
// 밭 칸 가운데 작물이 선 칸 몫(심지 않은 칸 = 쉬는 칸)
{ P(`\n밭 칸(\`_farmSet\`) 가운데 작물이 서 있는 칸 — 날 · 세계 합(밭 칸 / 작물 선 칸 / 익은 채 선 칸 / 빈 칸 몫) · 마을 가운데 빈 칸 몫(세계 · 끝에 빈 · 남은):`);
  for(const dd of [30,60,90,120,150,200,250,300,365,last]){ const d=DAYS.find(x=>x.day===dd); if(!d) continue; let F=0,N=0,Rr=0; const sh={}; for(const r of d.v){ F+=r[18]||0; N+=r[1]; Rr+=r[2]; if(r[18]>0) sh[r[0]]=1-r[1]/r[18]; }
    const m=(set)=>f(100*med([...set].map(v=>sh[v]).filter(x=>x!=null)),0)+' %'; P(`- 날 ${dd}: ${f(F)} / ${f(N)} / ${f(Rr)} / ${pc(F-N,F,0)} · ${m(G['세계'])} · ${m(E)} · ${m(S)}`); } }
// ═══ 표 2 · 3 ═══
const REST=new Set(['취침','휴식','요양','귀가']), DELIV=new Set(['운반','저장']), WORKL=new Set(['파종','모내기','김매기','논매기','방제','물대기','개간','건축']);
function cat(key){ const mv=key.endsWith('>'), l=key.slice(0,-1);
  if(REST.has(l)) return '쉼'; if(DELIV.has(l)) return '손참';
  if(l==='수확') return '거둠';
  if(l==='경작') return mv?'걸음':'가만';
  if(WORKL.has(l)) return '다른일'; return mv?'걸음':'다른일'; }
const CATS=['거둠','다른일','걸음','손참','가만','쉼'];
P(`\n## 표 2 — 못 거둔 칸의 까닭(칸-날 몫)`);
P(`**방법(풀이):** 칸마다 까닭을 찍은 것이 아니다. 끝에 익은 채 선 칸이 있는 마을-날(R>0)마다, 그날 그 마을 몸 농부들이 \`npcStep\` 마다 단 행동 라벨의 분을 갈래로 모아 R 을 그 분 몫대로 나눈다 — ③ 그날 몸 농부 0 이면 R 전부 · ① 다른 일(파종 · 김매기 · 물대기 · 방제 · 개간 · 건축 · 곁일) 분 · ④ 걸음(경작 · 출근 길에 움직인 분) · ⑤ 손 참(운반 · 저장 라벨 분) · ⑥ 그 밖 = 거두는 중(수확 라벨 분 — 일손이 거두기에 꽉 참) + 가만(경작 라벨 · 안 움직임) + 쉼(취침 · 휴식 · 귀가 · 요양). ② 거둘 수 있는 날이 지남은 코드에 없다: 익은 작물은 거둘 때까지 칸에 서 있고(\`cropTaskOf\` — 익으면 5 · 겨울에도 거둔다) 잃는 창이 없어 0 으로 둔다.`);
const tot2={}; function add(o,k,n){o[k]=(o[k]||0)+n;}
const per2={}, per3all=[], per3=[]; const NB0=[];
for(const d of DAYS) for(const r of d.v){ const [vid,N,Rr,Rkg,nB]=r; if(!(Rr>0)) continue; const lab=r[17]; const g=per2[vid]||(per2[vid]={cd:0,c:{}});
  g.cd+=Rr;
  if(nB===0||!lab){ add(g.c,'③ 몸 없음',Rr); NB0.push([vid,d.day,Rr,r[11]]); continue; }
  const m={}; let tt=0; for(const k in lab){ const c=cat(k); add(m,c,lab[k]); tt+=lab[k]; }
  for(const c of CATS) add(g.c,'m_'+c,Rr*(m[c]||0)/tt);
  per3all.push({vid,day:d.day,nB,R:Rr,Rkg,m,tt,hv:r[5],sow:r[6],oth:r[7]+r[8]+r[9]+r[10],valid:(tt/nB>=1080&&tt/nB<=1940)}); }
for(const x of per3all) if(x.valid) per3.push(x);
const NAMES={'③ 몸 없음':'③ 몸 없음','m_다른일':'① 다른 일','m_걸음':'④ 걸음','m_손참':'⑤ 손 참','m_거둠':'⑥ᵃ 거두는 중(일손 꽉)','m_가만':'⑥ᵇ 가만(경작 정지)','m_쉼':'⑥ᶜ 쉼 · 잠 · 귀가'};
const KEYS=Object.keys(NAMES);
P(`| 묶음 | 칸-날 합 | ${KEYS.map(k=>NAMES[k]).join(' | ')} | ② 창 지남 |`); P('|---|---:|'+KEYS.map(()=>'---:|').join('')+'---:|');
for(const g in G){ let cd=0; const c={}; for(const v of G[g]){ const o=per2[v]; if(!o) continue; cd+=o.cd; for(const k in o.c) add(c,k,o.c[k]); }
  P(`| ${g} | ${f(cd)} | ${KEYS.map(k=>pc(c[k]||0,cd)).join(' | ')} | 0 % |`); }
{ const row=(set)=>KEYS.map(k=>{ const a=[...set].map(v=>per2[v]&&per2[v].cd>0?(per2[v].c[k]||0)/per2[v].cd:NaN).filter(isFinite); return f(100*med(a),1)+' %'; }).join(' | ');
  P(`| 마을 가운데 · 세계 | - | ${row(G['세계'])} | 0 % |`); P(`| 마을 가운데 · 끝에 빈 | - | ${row(E)} | 0 % |`); P(`| 마을 가운데 · 남은 | - | ${row(S)} | 0 % |`); }
// ③ 자세히
{ const sv=(v,d)=>{ const a=R.ser[v]; let x=null; for(const r of a){ if(r[0]<=d) x=r; else break; } return x; };
  const ef=NB0.map(x=>{const s=sv(x[0],x[1]);return s?s[2]:NaN;}).filter(isFinite), pp=NB0.map(x=>x[3]);
  P(`\n③ 자세히 — 몸 농부 0 인 마을-날 ${f(NB0.length)}개(익은 채 선 칸 ${f(NB0.reduce((s,x)=>s+x[2],0))} 칸-날): 그날 econ 농부 수(\`counts.farmer\`) 가운데 ${f(med(ef),0)} · 0 인 날 몫 ${pc(ef.filter(x=>x===0).length,ef.length,0)} · 인구 가운데 ${f(med(pp),0)} · 마을 ${new Set(NB0.map(x=>x[0])).size}곳 · 처음 생긴 날 가운데(마을별) ${f(med([...new Set(NB0.map(x=>x[0]))].map(v=>Math.min(...NB0.filter(x=>x[0]===v).map(x=>x[1])))),0)}`);
  // 농부가 옮겨 간 곳(rec.sw) 합
  const sw={}; for(const v of vids){ const a=R.sw[v]; if(!a) continue; for(const w in a) for(const k in a[w]) add(sw,k,a[w][k]); }
  P(`직업 옮김 건수(400날 · 세계 · 상위): ${Object.entries(sw).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+' '+f(v)).join(' · ')}`);
  const jd=new Set(); for(const v of vids) if(R.jobs[v]) for(const d in R.jobs[v]) jd.add(+d); const days=[...jd].sort((a,b)=>a-b);
  P(`직업 구성(세계 합 · 날마다 · 농부 / 사냥꾼 / 채집꾼 / 그 밖 합):`);
  P(`| 날 | 인구(econ 직업 합) | 농부 | 상위 직업 |`); P('|---:|---:|---:|---|');
  for(const d of days){ const c={}; for(const v of vids){ const o=R.jobs[v]&&R.jobs[v][d]; if(o) for(const k in o) add(c,k,+o[k]||0); } const tt=Object.values(c).reduce((a,b)=>a+b,0); P(`| ${d} | ${f(tt)} | ${f(c.farmer||0)} (${pc(c.farmer||0,tt,0)}) | ${Object.entries(c).filter(([k])=>k!=='farmer').sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,v])=>k+' '+f(v)).join(' · ')} |`); } }
P(`\n## 표 3 — 거둠 철 농부 하루 (익은 채 선 칸이 있고 몸 농부가 있는 마을-날 ${f(per3.length)}개(걸음 표본이 하루 1,080 ~ 1,940 분/몸이라 24 h 안팎인 날만 · 전체 ${f(per3all.length)}개 가운데) · 몸 농부 1 명 하루 시간 h)`);
P(`한 행 = 마을-날 하나 · 시간 = 그 마을 몸 농부 라벨 분 ÷ 몸 농부 수 ÷ 60. 합이 24 h 에 못 미치면 걸음 표본이 빠진 분(몸이 자는 틱 등)이다.`);
P(`| 묶음 | 마을-날 | 합 h 가운데 | 거둠 일 h | 다른 일 h | 걸음 h | 손 참 h | 가만 h | 쉼 h | 몸당 익은 채 칸 R/몸 가운데 · 90% | 그날 몸 수확 건/몸 | 그날 몸 심음 건/몸 |`); P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|');
for(const g in G){ const a=per3.filter(x=>G[g].has(String(x.vid))); if(!a.length){P(`| ${g} | 0 |`);continue;}
  const h=(c)=>a.map(x=>(x.m[c]||0)/x.nB/60);
  P(`| ${g} | ${f(a.length)} | ${f(med(a.map(x=>x.tt/x.nB/60)),1)} | ${CATS.slice(0,6).map(c=>f(med(h(c)),2)+' ('+f(q(h(c),0.1),2)+'~'+f(q(h(c),0.9),2)+')').join(' | ')} | ${f(med(a.map(x=>x.R/x.nB)),2)} · ${f(q(a.map(x=>x.R/x.nB),0.9),2)} | ${f(med(a.map(x=>x.hv/x.nB)),2)} | ${f(med(a.map(x=>x.sow/x.nB)),2)} |`); }
// 일손 남나 · 모자라나: 거둘 칸 R 의 거두는 시간 vs 그날 거둔 시간 · 다른 일에 쓴 시간
{ const cellHa=(R.FIELD_CELL_M2||250)/10000, hCell=(210+75)*cellHa; // h/칸 (수확 210 + 탈곡 75 h/ha)
  P(`\n일손 대조: 칸 하나 거두는 시간 = (수확 210 + 탈곡 75) h/ha × ${cellHa} ha = ${f(hCell,2)} h(\`_T1221_HA_H\` · 고증 한 줄). 마을-날마다 「익은 채 선 칸 R 을 다 거두는 데 드는 몸-시간(R × ${f(hCell,2)})」 ↔ 「그날 몸 농부가 다른 일 · 가만 · 쉼에 쓴 낮 시간」.`);
  P(`| 묶음 | R 거두기 필요 몸-시간 가운데 | 그날 거둠 h 가운데 | 다른 일 + 가만 h 가운데(몸 합) | 필요 ≤ (다른 일+가만) 인 마을-날 몫 | 필요 ≤ 거둠 h 인 몫 |`); P('|---|---:|---:|---:|---:|---:|');
  for(const g in G){ const a=per3.filter(x=>G[g].has(String(x.vid))); if(!a.length) continue; const need=a.map(x=>x.R*hCell), hv=a.map(x=>(x.m['거둠']||0)/60), sp=a.map(x=>((x.m['다른일']||0)+(x.m['가만']||0))/60);
    P(`| ${g} | ${f(med(need),1)} | ${f(med(hv),1)} | ${f(med(sp),1)} | ${pc(a.filter((x,i)=>need[i]<=sp[i]).length,a.length,0)} | ${pc(a.filter((x,i)=>need[i]<=hv[i]).length,a.length,0)} |`); } }
// 한 일(라벨) 분 몫
{ const lab={}; for(const d of DAYS) for(const r of d.v) if(r[17]&&r[4]>0) for(const k in r[17]) add(lab,k,r[17][k]); const tt=Object.values(lab).reduce((a,b)=>a+b,0);
  P(`\n한 일(라벨 · 분 몫 · 거둠 철 마을-날 전체): ${Object.entries(lab).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+f(100*v/tt,1)+'%').join(' · ')}  (라벨 끝 \`>\` = 움직임 · \`=\` = 선 채)`); }
// ═══ 표 4 ═══
P(`\n## 표 4 — 세계 먹을 것 맞춤 (식량 환산 fe · 1 = 사람 하루)`);
P(`흐름 = 곳간(\`storage\`) 값이 바뀔 때 바깥 함수 태그(\`consumeFood\` · \`tickSubsistence\` = 먹음 · \`tickDecay\` = 썩음 · \`_t368Credit\`/\`harvestToGranary\` = 몸 수확 · \`huntToGranary\` · \`forageToGranary\` · \`fishToGranary\` · 거래 함수 = 짐 · \`tickVillage\` 안의 \`addProduce\` = 셈(econ 산출))로 센 값. 호출 스택 라벨 아님. 태그 없는 것 = 그 밖.`);
const tags=['harvB','prod','hunt','forage','fish','trade','untag','eat','spoil'];
function flowYear(d0,d1,vset){ // 합: tag -> [in,out]
  const o={}; for(const d of DAYS){ if(d.day<d0||d.day>d1) continue; for(const v in d.f){ if(vset&&!vset.has(v)) continue; for(const k in d.f[v]){ const t=k.split(':')[0], c=k.split(':')[1]; const kk=t+(t==='prod'?':'+c:''); const a=o[kk]||(o[kk]=[0,0]); a[0]+=d.f[v][k][0]; a[1]+=d.f[v][k][1]; } } } return o; }
function feAt(day,vset){ const d=DAYS.find(x=>x.day===day); if(!d) return null; let s=0,pop=0; for(const r of d.v){ if(vset&&!vset.has(String(r[0]))) continue; s+=r[12]; pop+=r[11]; } return {fe:s,pop}; }
function need(d0,d1,vset){ let n=0; for(const d of DAYS){ if(d.day<d0||d.day>d1) continue; for(const r of d.v){ if(vset&&!vset.has(String(r[0]))) continue; n+=r[11]; } } return n; }
function bal(d0,d1,vset,label){
  const o=flowYear(d0,d1,vset), g=(k,i)=>(o[k]?o[k][i]:0);
  const harv=g('harvB',0), prodG=g('prod:g',0), prodO=['prod:f','prod:m','prod:w','prod:x'].reduce((s,k)=>s+g(k,0),0), hunt=g('hunt',0)+g('hunt:m',0), forage=g('forage',0), fish=g('fish',0);
  let tr=0; for(const k in o) if(k==='trade') tr=o[k][0]-o[k][1];
  const eat=g('eat',1)-g('eat',0), spoil=g('spoil',1)-g('spoil',0);
  let other=0; for(const k in o){ if(/^(harvB|prod|hunt|forage|fish|trade|eat|spoil)/.test(k)) continue; other+=o[k][0]-o[k][1]; }
  const nd=need(d0,d1,vset), a=feAt(d0,vset), b=feAt(d1,vset), delta=(a&&b)?b.fe-a.fe:NaN;
  return {label,harv,prodG,prodO,hunt,forage,fish,tr,other,eat,spoil,nd,delta,net:harv+prodG+prodO+hunt+forage+fish+tr+other-eat-spoil};
}
// tag 별 합은 prod 가 ':클래스' 로 쪼개져 있어 별도 처리
function sumTag(d0,d1,vset,tag){ let a=0,b=0; for(const d of DAYS){ if(d.day<d0||d.day>d1) continue; for(const v in d.f){ if(vset&&!vset.has(v)) continue; for(const k in d.f[v]) if(k.split(':')[0]===tag){ a+=d.f[v][k][0]; b+=d.f[v][k][1]; } } } return [a,b]; }
function bal2(d0,d1,vset){
  const T_=(t)=>sumTag(d0,d1,vset,t), nd=need(d0,d1,vset);
  const hb=T_('harvB'), pr=T_('prod'), hu=T_('hunt'), fo=T_('forage'), fi=T_('fish'), tr=T_('trade'), un=T_('untag'), ea=T_('eat'), sp=T_('spoil');
  let prG=0; for(const d of DAYS){ if(d.day<d0||d.day>d1) continue; for(const v in d.f){ if(vset&&!vset.has(v)) continue; const x=d.f[v]['prod:g']; if(x) prG+=x[0]-x[1]; } }
  const a=feAt(d0,vset), b=feAt(d1,vset);
  const net=(h)=>h[0]-h[1];
  return {nd,harv:net(hb),prod:net(pr),prG,hunt:net(hu),forage:net(fo),fish:net(fi),trade:net(tr),untag:net(un),eat:-net(ea),spoil:-net(sp),delta:(a&&b)?b.fe-a.fe:NaN};
}
P(`| 묶음 · 기간 | 먹을 양(사람×날) | 거둠(몸) | 셈 산출(econ · 곡물 몫) | 사냥 | 채집 | 낚시 | 짐(거래 순) | 그 밖 | 먹음 | 썩음 | 합계(들어옴−나감) | 곳간 차(끝−처음) | 잔차 |`); P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const [nm,d0,d1] of [['첫 365날',1,365],['전체 400날',1,last]]) for(const g in G){ const b=bal2(d0,d1,G[g]); const net=b.harv+b.prod+b.hunt+b.forage+b.fish+b.trade+b.untag-b.eat-b.spoil; const pn=(x)=>f(x)+' ('+pc(x,b.nd)+')';
  P(`| ${g} · ${nm} | ${f(b.nd)} | ${pn(b.harv)} | ${pn(b.prod)} (${f(b.prG)}) | ${pn(b.hunt)} | ${pn(b.forage)} | ${pn(b.fish)} | ${pn(b.trade)} | ${pn(b.untag)} | ${pn(b.eat)} | ${pn(b.spoil)} | ${pn(net)} | ${f(b.delta)} | ${f(b.delta-net)} |`); }
{ const set=G['세계']; const nm=(d0,d1)=>{ const b=bal2(d0,d1,set); const net=b.harv+b.prod+b.hunt+b.forage+b.fish+b.trade+b.untag-b.eat-b.spoil; return {b,net}; };
  const y=nm(1,365); P(`\n한 해 맞춤(첫 365날 · 세계): (거둠 ${f(y.b.harv)} + 그 밖 ${f(y.b.prod+y.b.hunt+y.b.forage+y.b.fish+y.b.trade+y.b.untag)}) − 먹음 ${f(y.b.eat)} − 썩음 ${f(y.b.spoil)} = ${f(y.net)} ⇒ 먹을 양(${f(y.b.nd)})의 ${f(100*y.net/y.b.nd,1)} % · 거둠 ÷ 먹을 양 ${f(100*y.b.harv/y.b.nd,1)} % · 먹음 ÷ 먹을 양 ${f(100*y.b.eat/y.b.nd,1)} %`); }
// 마을 가운데
{ const perV={}; for(const v of vids){ const set=new Set([v]); const b=bal2(1,365,set); const net=b.harv+b.prod+b.hunt+b.forage+b.fish+b.trade+b.untag-b.eat-b.spoil; perV[v]={b,net}; }
  const m=(set,fn)=>med([...set].map(v=>fn(perV[v])).filter(isFinite));
  P(`마을 가운데(첫 365날) 몫 ÷ 먹을 양 — 거둠(몸) / 셈 산출 / 먹음 / 썩음 / 합계: 세계 ${[(x)=>x.b.harv,(x)=>x.b.prod,(x)=>x.b.eat,(x)=>x.b.spoil,(x)=>x.net].map(fn=>f(100*m(G['세계'],(x)=>fn(x)/x.b.nd),1)+' %').join(' / ')} · 끝에 빈 ${[(x)=>x.b.harv,(x)=>x.b.prod,(x)=>x.b.eat,(x)=>x.b.spoil,(x)=>x.net].map(fn=>f(100*m(E,(x)=>fn(x)/x.b.nd),1)+' %').join(' / ')} · 남은 ${[(x)=>x.b.harv,(x)=>x.b.prod,(x)=>x.b.eat,(x)=>x.b.spoil,(x)=>x.net].map(fn=>f(100*m(S,(x)=>fn(x)/x.b.nd),1)+' %').join(' / ')}`); }
if(T.items){ const it=Object.entries(T.items).map(([k,v])=>[k,v[0]-v[1]]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,16); P(`\n태그|품목 별 큰 순(400날 · 세계 순 fe): ${it.map(([k,v])=>k+' '+f(v)).join(' · ')}`); }
// ═══ 표 5 ═══
P(`\n## 표 5 — 출생 (출생 문이 읽은 것 · 멎음 ↔ 첫 굶어 죽음)`);
const FL=T.flags||{}; P(`이 판틀에서 켜진 출생 문 손잡이(\`economy-sim.js\` 모듈 상수를 판 안에서 읽음): ${Object.entries(FL).map(([k,v])=>k+'='+v).join(' · ')}. 곳간 식량 문(T1297 · T1306 · T1374 · T1149 · T1421 · T1346 · T1619 · T1555 · T1419)은 **모두 꺼짐**이라 이 판에는 「문의 곳간 몫」이 없다 — 문 줄(\`gate\`)을 낸 마을-날 ${DAYS.some(d=>d.v.some(r=>r[16]&&r[16].length))?'있음':'0'}. 출생은 인구 식(\`dP\`: 로지스틱 · 행복 · 건강 항) 뒤 **집 상한**(\`_gated\`: 집(침상)이 다 찼으면 늘림 0)만 거친다(\`economy-sim.js\` 6634 ~ 6660 줄). 굶주림 항 \`hunger\` 는 이 판 모든 마을-날에 0 이었다: ${(()=>{ let n=0,z=0; for(const d of DAYS) for(const r of d.v){ n++; if(r[14]===0||r[14]==null) z++; } return pc(z,n,1); })()}.`);
const peak={},first={};
for(const v of vids){ const a=R.ser[v]; let pk=0,pd=0; for(const r of a){ if(r[1]>pk){pk=r[1];pd=r[0];} } peak[v]=[pk,pd]; let fs=null; for(let i=1;i<a.length;i++) if(a[i][5]>a[i-1][5]){fs=a[i][0];break;} first[v]=fs; }
const dpSer={}; for(const d of DAYS) for(const r of d.v){ (dpSer[r[0]]||(dpSer[r[0]]=[])).push([d.day,r[13],r[14],r[15],r[11],r[12],r[16]]); }
const bornAt=(v,d)=>{ const a=R.ser[v]; let x=0; for(const r of a){ if(r[0]<=d) x=r[8]; else break; } return x; };
const rowAt=(v,d)=>{ const a=dpSer[v]||[]; return a.find(x=>x[0]===d)||null; };
const rowsT5=[];
for(const v of vids){ const s=dpSer[v]||[], fd=first[v];
  let gd=0,gn=0; for(const x of s){ if(x[0]>300) break; gn++; if(x[3]) gd++; }
  let lastBirth=null; { const a=R.ser[v]; for(let i=1;i<a.length;i++) if(a[i][8]>a[i-1][8]) lastBirth=a[i][0]; }
  let o={v,pk:peak[v],first:fd,gShare:gn?gd/gn:null,lastBirth,end:endPop[v],born:bornAt(v,last)};
  if(fd!=null){ const r=rowAt(v,fd); o.pre30=bornAt(v,fd)-bornAt(v,Math.max(0,fd-30)); o.post30=bornAt(v,Math.min(last,fd+30))-bornAt(v,fd); o.gAt=r?r[3]:null; o.dPAt=r?r[1]:null; o.dpp=r&&r[4]>0?r[5]/r[4]:null; o.pre90=bornAt(v,fd)-bornAt(v,Math.max(0,fd-90)); }
  rowsT5.push(o); }
P(`\n첫 굶어 죽음(\`_fdDeadTot\` 가 처음 오른 날 · 마을마다) 앞뒤의 출생 — 출생이 굶음보다 앞서 멎었는가:`);
P(`| 묶음 | 마을 | 굶어 죽음이 난 마을 | 첫 굶음 날 가운데 | 첫 굶음 앞 30날 출생 0 인 마을 | 앞 30날 출생 합 | 앞 90날 출생 합 | 첫 굶음 뒤 30날 출생 합 | 첫 굶음 날 집 상한 닫힘 | 첫 굶음 날 \`dP\` > 0 (출생 압력 열림) | 첫 굶음 날 곳간 일수/사람 가운데 | 마지막 출생이 첫 굶음보다 앞인 마을 |`); P('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for(const g in G){ const a=rowsT5.filter(x=>G[g].has(x.v)), st=a.filter(x=>x.first!=null);
  P(`| ${g} | ${a.length} | ${st.length} | ${f(med(st.map(x=>x.first)))} | ${st.filter(x=>x.pre30===0).length} / ${st.length} | ${f(st.reduce((s,x)=>s+x.pre30,0))} | ${f(st.reduce((s,x)=>s+x.pre90,0))} | ${f(st.reduce((s,x)=>s+x.post30,0))} | ${st.filter(x=>x.gAt===1).length} / ${st.length} | ${st.filter(x=>x.dPAt>0).length} / ${st.length} | ${f(med(st.map(x=>x.dpp).filter(x=>x!=null)),1)} | ${st.filter(x=>x.lastBirth!=null&&x.lastBirth<x.first).length} / ${st.length} |`); }
P(`\n집 상한이 닫힌 날 몫(날 1 ~ 300 · 마을 가운데): 세계 ${f(100*med(rowsT5.map(x=>x.gShare).filter(x=>x!=null)),0)} % · 끝에 빈 ${f(100*med(rowsT5.filter(x=>E.has(x.v)).map(x=>x.gShare).filter(x=>x!=null)),0)} % · 남은 ${f(100*med(rowsT5.filter(x=>S.has(x.v)).map(x=>x.gShare).filter(x=>x!=null)),0)} %`);
// 30날 창: 인구 · 출생 · 굶어 죽음 · 집 상한 · 곳간 일수/사람
P(`\n세계 30날 창(마을 합): 인구 끝 · 출생 · 굶어 죽음 · 떠남 · 집 상한 닫힌 마을-날 몫 · 곳간 일수/사람(끝) — 출생과 굶음이 같은 창에 겹치는가:`);
P(`| 창 | 인구 끝 | 출생 | 굶어 죽음 | 떠남 | 집 상한 닫힘 | 곳간 fe ÷ 인구 끝 |`); P('|---|---:|---:|---:|---:|---:|---:|');
for(const w of [...Array(Math.ceil(last/30)).keys()]){ const d0=w*30, d1=Math.min(last,d0+30); let pop=0,b=0,dd=0,em=0,fe=0;
  for(const v of vids){ const a0=R.ser[v].filter(x=>x[0]<=d0).pop(), a1=R.ser[v].filter(x=>x[0]<=d1).pop(); if(!a1) continue; const z=a0||[0,0,0,0,0,0,0,0,0]; if(a1[0]>=d1) pop+=a1[1]; b+=a1[8]-z[8]; dd+=a1[5]-z[5]; em+=a1[7]-z[7]; fe+=a1[0]>=d1?a1[3]:0; }
  let gn=0,gc=0; for(const d of DAYS) if(d.day>d0&&d.day<=d1) for(const r of d.v){ gn++; if(r[15]) gc++; }
  P(`| ${d0+1}~${d1} | ${f(pop)} | ${f(b)} | ${f(dd)} | ${f(em)} | ${pc(gc,gn,0)} | ${f(pop?fe/pop:NaN,1)} |`); }
P(`\n마을별(끝에 빈 먼저): 끝 인구 · 인구 꼭대기(인구 · 날) · 첫 굶음 날 · 그 앞 30날 출생 · 그날 집 상한 · 곳간 일수/사람 · 마지막 출생 날 · 출생 합`);
P(`| 마을 | 묶음 | 끝 인구 | 꼭대기 | 첫 굶음 | 앞 30날 출생 | 집 상한 | 곳간 일수 | 마지막 출생 | 출생 합 |`); P('|---|---|---:|---|---:|---:|---:|---:|---:|---:|');
for(const x of rowsT5.sort((a,b)=>(E.has(a.v)?0:1)-(E.has(b.v)?0:1)||a.v-b.v)) P(`| ${x.v} | ${E.has(x.v)?'빈':'남'} | ${x.end} | ${x.pk[0]} · ${x.pk[1]} | ${x.first==null?'-':x.first} | ${x.pre30==null?'-':x.pre30} | ${x.gAt==null?'-':x.gAt} | ${x.dpp==null?'-':f(x.dpp,1)} | ${x.lastBirth==null?'-':x.lastBirth} | ${x.born} |`);
// ═══ 표 6 ═══
P(`\n## 표 6 — 고증: 한 사람이 1.95 ha 를 거두는 데 드는 날 ↔ 판의 거둘 수 있는 날`);
{ const ha=1.95, hH=210+75, hAll=300+80+350+210+75, d8=8, dDay=5.5;
  P(`출처: \`server/villages.js\` \`_T1221_HA_H\` = {갈이 300, 파종 80, 김매기 350, 수확 210, 탈곡 75} h/ha, 합 ${hAll} h/ha(van Heemst · 보고/T1623 §2 ³ · 보고/T1539 한 칸 한 해 시간 25.4 h = 1,015 × 0.025 ha). 한 사람 1.95 ha = 78 칸(T1623 · T1539 고증 가운데 78.8칸 = 1.97 ha · 일 시간 2,000 h/해 = 250날 × 8 h ÷ 1,015 h/ha).`);
  P(`| 일 | h/ha | 1.95 ha 에 드는 시간 | 8 h 날로 | 5.5 h 날로(고증 하루 · T1667 몸 농부 실제 1.8 h) |`); P('|---|---:|---:|---:|---:|');
  P(`| 거두기만(수확 + 탈곡) | ${hH} | ${f(hH*ha)} h | ${f(hH*ha/d8,1)}날 | ${f(hH*ha/dDay,1)}날 |`); P(`| 한 해 전체(갈이 · 파종 · 김매기 · 수확 · 탈곡) | ${hAll} | ${f(hAll*ha)} h | ${f(hAll*ha/d8,1)}날 | ${f(hAll*ha/dDay,1)}날 |`);
  // 판: 거둘 수 있는 날 = 익음 ~ 거둠 끝
  const ws=T.h.filter(h=>h[4]!=null).map(h=>Math.max(0,h[5]-h[4]));
  const byV={}; for(const h of T.h) if(h[4]!=null&&h[5]<=lim){ (byV[h[0]]||(byV[h[0]]=[])).push(h); }
  const spans=[],spans2=[]; for(const v in byV){ const a=byV[v]; if(a.length<20) continue; const rds=a.map(h=>h[4]), hvs=a.map(h=>h[5]); spans.push(q(rds,0.9)-q(rds,0.1)); spans2.push(q(hvs,0.9)-q(hvs,0.1)); }
  P(`\n판(첫 365날 · 마을 ${spans.length}곳 · 거둔 칸 20 이상): **익은 뒤 거둘 수 있는 날**은 코드가 막지 않는다 — 익은 작물은 거둘 때까지 칸에 서 있고(잃는 창 0 · \`cropTaskOf\` 익으면 5) 그해 한 칸 한 작물이라 창은 그 칸의 다음 파종 때까지(1년 안 · 겨울에도 거둔다)다. 실제로 몸이 거둔 날: 익음 → 거둠 가운데 ${f(med(ws))}날 · 90% ${f(q(ws,0.9))}날 · 최대 ${f(Math.max(...ws,0))}날.`);
  P(`마을 안에서 칸들이 익는 날의 퍼짐(10 ~ 90 % 폭 · 마을 가운데) ${f(med(spans))}날 · 거두는 날의 퍼짐 ${f(med(spans2))}날 — 한 사람이 이 폭 안에서 1.95 ha 를 거두려면 거두기만 ${f(hH*ha/d8,1)}날(8 h) 이 들고 폭 ${f(med(spans))}날 안에 든다 ↔ 판의 몸 농부는 거둠 철 하루 거둠 일 ${(()=>{ const a=per3.map(x=>(x.m['거둠']||0)/x.nB/60); return a.length?f(med(a),2):'-'; })()} h.`); }
const txt=out.join('\n'); if(outp) fs.writeFileSync(outp,txt+'\n'); else console.log(txt);
