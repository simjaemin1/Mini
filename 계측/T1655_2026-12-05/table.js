// T1655 표: node table.js <t1655-ARM-1020.json> > out.md  — 읽기만
const fs=require('fs'); const R=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const f=(x,d=2)=>x==null||!isFinite(x)?'-':(+x).toFixed(d);
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:NaN;
function ols(x,y){const n=x.length;if(n<3)return{n,a:NaN,b:NaN,r:NaN,se:NaN};const mx=mean(x),my=mean(y);let sxx=0,sxy=0,syy=0;for(let i=0;i<n;i++){sxx+=(x[i]-mx)**2;sxy+=(x[i]-mx)*(y[i]-my);syy+=(y[i]-my)**2;}const b=sxy/sxx,a=my-b*mx,r=sxy/Math.sqrt(sxx*syy);let sse=0;for(let i=0;i<n;i++)sse+=(y[i]-a-b*x[i])**2;return{n,a,b,r,se:Math.sqrt(sse/(n-2)/sxx)};}
const out=[];const P=s=>out.push(s);
P(`# 표 (${process.argv[2].split('/').pop()}) — day0 ${R.day0} · 마지막 날 ${R.lastDay} · err ${R.err}`);
const ev=R.ev; // [pid,vil,k,crop,day,yr,units,kg,cellKg,cleared,p,p,0,q,dry,seedKg,pd,wl,pl,wt]
P(`몸 수확 건수 ${ev.length} · 몸 ${Object.keys(R.bodies).length}명 · 헤드리스 수확 ${R.tot.harvH} (q 바닥 ${R.hq?R.hq.q25:'-'}/${R.hq?R.hq.n:'-'} · 평균 q ${R.hq?f(R.hq.q/R.hq.n,3):'-'})`);
const late=e=>(e[17]+e[18]+e[19])>0;
// 전체
P(`\n## 1. 수확 전체 (몸)`);
P(`평균 q ${f(mean(ev.map(e=>e[13])),3)} · 바닥(≤0.2501) ${f(100*ev.filter(e=>e[13]<=0.2501).length/ev.length,1)} % · 늦은 돌봄 날이 하나라도 있던 칸 ${f(100*ev.filter(late).length/ev.length,1)} % · 밭(_drySet) ${f(100*ev.filter(e=>e[14]===1).length/ev.length,1)} % · 칸당 손 kg ${f(mean(ev.map(e=>e[7])),2)} · cellKg(정본) ${f(mean(ev.filter(e=>e[8]!=null).map(e=>e[8])),2)} · 건당 씨 kg ${f(mean(ev.map(e=>e[15])),4)}`);
P(`\n| 늦은 날 수(김+병+물) | 건 | 평균 q | 손 kg | cellKg | 손/cellKg |\n|---|---:|---:|---:|---:|---:|`);
const B=[[0,0],[1,3],[4,8],[9,15],[16,30],[31,9999]];
for(const [lo,hi] of B){const s=ev.filter(e=>{const n=e[17]+e[18]+e[19];return n>=lo&&n<=hi});if(!s.length)continue;P(`| ${lo}~${hi==9999?'':hi} | ${s.length} | ${f(mean(s.map(e=>e[13])),3)} | ${f(mean(s.map(e=>e[7])))} | ${f(mean(s.map(e=>e[8]||0)))} | ${f(mean(s.map(e=>e[7]))/mean(s.map(e=>e[8]||1)),3)} |`);}
P(`\n| 작물 | 건 | q | 늦음 % | 밭 % | 손 kg | cellKg |\n|---|---:|---:|---:|---:|---:|---:|`);
const cr={};ev.forEach(e=>(cr[e[3]]=cr[e[3]]||[]).push(e));
for(const c in cr){const s=cr[c];P(`| ${c} | ${s.length} | ${f(mean(s.map(e=>e[13])),3)} | ${f(100*s.filter(late).length/s.length,0)} | ${f(100*s.filter(e=>e[14]===1).length/s.length,0)} | ${f(mean(s.map(e=>e[7])))} | ${f(mean(s.map(e=>e[8]||0)))} |`);}
// 농부 표 (해 0)
P(`\n## 2. 농부별 (해 0 = 첫 365날) — 맡은 칸(일한 서로 다른 칸) ↔ 제때 돌본 칸 몫 ↔ q · 물 ↔ kg`);
P(`| pid | 마을 | 산 날 | 일한 칸 | 거둔 칸 | 수확 | 제때 몫(%) | 평균 q | 바닥 % | 밭 % | 손 kg | 칸당 kg | 씨 kg | 일 h | 개간 h | 일 분/칸 |\n|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|`);
const rows=[];
for(const pid in R.bodies){const b=R.bodies[pid],y=b.y[0];if(!y||y.harvN<5)continue;const e=ev.filter(x=>x[0]==pid&&x[5]===0);if(!e.length)continue;
 const workMin=Object.keys(y.min).filter(k=>k!=='other').reduce((s,k)=>s+y.min[k],0);
 const r={pid,vil:b.vil,alive:y.alive,cw:y.cw.length,ch:y.ch.length,n:e.length,ot:100*(1-e.filter(late).length/e.length),q:mean(e.map(x=>x[13])),fl:100*e.filter(x=>x[13]<=0.2501).length/e.length,dry:100*e.filter(x=>x[14]===1).length/e.length,kg:e.reduce((s,x)=>s+x[7],0),sk:e.reduce((s,x)=>s+x[15],0),h:workMin/60,hc:(y.min.clear||0)/60};
 r.kpc=r.kg/r.n;rows.push(r);
 P(`| ${pid} | ${r.vil} | ${r.alive} | ${r.cw} | ${r.ch} | ${r.n} | ${f(r.ot,0)} | ${f(r.q,3)} | ${f(r.fl,0)} | ${f(r.dry,0)} | ${f(r.kg,0)} | ${f(r.kpc)} | ${f(r.sk,3)} | ${f(r.h,0)} | ${f(r.hc,0)} | ${f(r.h*60/Math.max(1,r.cw),0)} |`);}
function slope(name,xs,ys){const o=ols(xs,ys);P(`- ${name}: n=${o.n} · 기울기 ${f(o.b,4)} (±${f(o.se,4)}) · 절편 ${f(o.a,3)} · r ${f(o.r,3)}`);return o;}
const xs=rows.map(r=>r.cw);
P(`\n농부-해 ${rows.length}명 · 일한 칸 평균 ${f(mean(xs),1)} (최소 ${Math.min(...xs)} · 최대 ${Math.max(...xs)})`);
slope('칸당 손 kg ~ 일한 칸',xs,rows.map(r=>r.kpc));slope('평균 q ~ 일한 칸',xs,rows.map(r=>r.q));slope('제때 몫 ~ 일한 칸',xs,rows.map(r=>r.ot));
// 마을 단위: 스냅 날마다 칸 ÷ econ 농부 ↔ 그 창의 몸 수확
P(`\n## 3. 마을 · 창 단위 (칸 수 = _farmSet ÷ econ 농부 — T1636 과 같은 셈 · 창 = 스냅 앞 100날의 몸 수확)`);
const days=Object.keys(R.vsnap).map(Number).sort((a,b)=>a-b);const vr=[];
P(`| 스냅 날 | 마을 수 | 몸 수확 있는 마을 | 평균 칸/econ농부 | 평균 q | 칸당 kg |\n|---|---:|---:|---:|---:|---:|`);
for(const d of days){const rs=R.vsnap[d];let nv=0;const ro=[];for(const r of rs){if(!r[2]||!r[1])continue;nv++;const e=ev.filter(x=>x[1]===r[0]&&x[4]>d-100&&x[4]<=d);if(e.length<3)continue;const o={d,vil:r[0],cells:r[1]/r[2],farmers:r[2],body:r[3],n:e.length,q:mean(e.map(x=>x[13])),kpc:mean(e.map(x=>x[7])),ot:100*(1-e.filter(late).length/e.length)};vr.push(o);ro.push(o);}
 P(`| ${d} | ${nv} | ${ro.length} | ${f(mean(ro.map(o=>o.cells)),1)} | ${f(mean(ro.map(o=>o.q)),3)} | ${f(mean(ro.map(o=>o.kpc)))} |`);}
const vx=vr.map(o=>o.cells);P(`\n마을-창 ${vr.length}개`);
const o1=slope('칸당 손 kg ~ 칸/econ농부',vx,vr.map(o=>o.kpc));slope('평균 q ~ 칸/econ농부',vx,vr.map(o=>o.q));slope('제때 몫 ~ 칸/econ농부',vx,vr.map(o=>o.ot));
// 빈 + MB=MC
function bins(xs,ys,cuts){const o=[];for(let i=0;i<cuts.length-1;i++){const ix=xs.map((x,j)=>j).filter(j=>xs[j]>=cuts[i]&&xs[j]<cuts[i+1]);if(ix.length)o.push({lo:cuts[i],hi:cuts[i+1],n:ix.length,x:mean(ix.map(j=>xs[j])),y:mean(ix.map(j=>ys[j]))});}return o;}
function mbmc(label,xs,ys,cuts){P(`\n### ${label} — 칸 수 칸막이별 칸당 kg와 한 사람 합(= 칸 × 칸당 kg)`);const bn=bins(xs,ys,cuts);P(`| 칸 수 | 개수 | 평균 칸 | 칸당 kg | 한 사람 합 kg |\n|---|---:|---:|---:|---:|`);bn.forEach(b=>P(`| ${b.lo}~${b.hi} | ${b.n} | ${f(b.x,1)} | ${f(b.y)} | ${f(b.x*b.y,0)} |`));
 // 칸당 kg 선형 a+bn (OLS on 칸막이 평균, 개수 가중 없이) → 합 = a n + b n² → MB=0 at n*=-a/(2b) ; MB = a+2bn
 const o=ols(bn.map(b=>b.x),bn.map(b=>b.y));P(`칸막이 평균 위 선형: 칸당 kg = ${f(o.a,3)} + ${f(o.b,5)} × 칸 (r ${f(o.r,2)}, 칸막이 ${o.n}개)`);
 if(o.b<0&&isFinite(o.b))P(`MB=MC (한 칸 더의 합 변화 = a+2b·n = 0) 칸 수 ≈ **${f(-o.a/(2*o.b),1)}**`);else P(`기울기가 음이 아님 → MB=MC 칸 수 없음 (칸 늘수록 한 사람 합이 계속 늚)`);
 // 칸막이 한 칸 더 (이산)
 for(let i=1;i<bn.length;i++){const a=bn[i-1],b=bn[i];P(`  - ${f(a.x,0)}→${f(b.x,0)}칸: 합 ${f(a.x*a.y,0)}→${f(b.x*b.y,0)} kg · 한 칸당 한계 ${f((b.x*b.y-a.x*a.y)/(b.x-a.x),2)} kg`);}}
mbmc('마을-창',vx,vr.map(o=>o.kpc),[0,40,80,120,160,200,300,1e9]);
if(rows.length>=6)mbmc('농부-해',xs,rows.map(r=>r.kpc),[0,60,100,140,180,220,1e9]);
// 하루를 24h에 묶음
P(`\n## 4. 하루 24 h 로 묶으면`);
const bd=R.bd;let nd=0,work=0,walk=0,rest=0,oth=0,field=0,noteMin=0;
for(const pid in bd)for(const d in bd[pid]){const r=bd[pid][d];if(r[4]<1200)continue;nd++;field+=r[0];walk+=r[1];rest+=r[2];oth+=r[3];noteMin+=r[5];}
P(`몸-날 ${nd}(표본 분 ≥ 1200) · 한 농부-날 평균: 밭 ${f(field/nd/60)} h · 걷기 ${f(walk/nd/60)} h · 쉼·잠 ${f(rest/nd/60)} h · 그 밖 ${f(oth/nd/60)} h · 일 분 ${f(noteMin/nd/60)} h`);
const sleepH=+(process.env.SLEEP_H||10.28);const awake=24-sleepH;
P(`T1636 의 쉼·잠 ${sleepH} h/날 을 그대로 쓰면 깨어 있는 시간 ${f(awake)} h/날 = 한 해 ${f(awake*365,0)} h. 거기서 걷기 ${f(walk/nd/60)} h/날 을 빼면 일에 쓸 수 있는 ${f(awake-walk/nd/60)} h/날 = 한 해 ${f((awake-walk/nd/60)*365,0)} h.`);
module.exports={};
fs.writeFileSync(process.argv[3]||'/dev/stdout',out.join('\n')+'\n');
