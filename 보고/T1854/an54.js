// T1854 표 — node an54.js(바탕 = T1852 판 /tmp/t1852/y/x* · 켬 = /tmp/t1854/y/e1020arm · f7arm)
const fs=require('fs');const f=(x,d=2)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const TAU=0.03;const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed','vegetable']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==='clothes'?'옷':r==='wood'?'나무':r==='stone'?'돌':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':'그 밖';const G=['옷','나무','돌','먹을 것','도구','그 밖'];
const qs=(a)=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);if(!a.length)return null;const q=p=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)))];return {n:a.length,p10:q(0.1),p25:q(0.25),p50:q(0.5),p75:q(0.75),p90:q(0.9)};};
const qf=Q=>Q?`${f(Q.p50)} (${f(Q.p25)} ~ ${f(Q.p75)})`:'—';
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
function load(P){const X0=J(P+'.x52.json');if(!X0)return null;
 const X=X0.map(x=>{ if(x.arr){ const s=x.arr[2].find(z=>z&&z[0]==='__s'); x.arrS=s||null; x.arr=[x.arr[0],x.arr[1],x.arr[2].filter(z=>!z||z[0]!=='__s')]; } return x; });
 const R=[];let bail=0,open=0;
 for(const x of X){ if(x.r8==null){ if(x.arr&&!x.set) bail++; else open++; continue; }
   let ret=0; if(x.set){ if(!x.home){ open++; continue; } ret=x.home[2]*x.home[3]*(1-TAU)-x.set[3]*(1+TAU)-(x.tc||0)*x.set[2]; }
   R.push({x,g:grp(x.res),D:x.dep[0],Do:x.dep[1],Dr:x.dep[2],Ro:x.r8,Rr:ret,Rt:x.r8+ret}); }
 // 세계 줄
 const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const W={};for(const l of L)if(l.year!=null){const y=l.year-5;W[y]={pop:l.pop,nz:l.vil.filter(v=>v[7]!=null&&v[7]<0.1).length,fd:0,car:0,bail:0,val:0};}
 const YX=J(P+'.yx.json')||{};for(const n in YX)for(const y in W){const x=YX[n][5+ +y];if(x&&x.fd1!=null)W[y].fd+=x.fd1-x.fd0;}
 const J42=J(P+'.j42.json')||[];for(const r of J42){const w=W[r[0]];if(!w)continue;w.cov=(w.cov||0)+r[5]*r[2];w.covN=(w.covN||0)+r[2];if(r[2]>0)w.cmin=Math.min(w.cmin==null?9:w.cmin,r[5]);(w.fdays||(w.fdays=[])).push(r[7]);}
 const yD=d=>Math.min(2,Math.max(1,Math.floor((d-1825)/365)+1));
 for(const x of X){const w=W[yD(x.d)];if(!w)continue;w.car++;}
 for(const r of R){const w=W[yD(r.x.d)];if(w)w.val+=r.Ro>0?r.Ro:0;}
 for(const x of X)if(x.arr&&x.r8==null&&!x.set){const w=W[yD(x.d)];if(w)w.bail++;}
 const dn=P.replace('.jsonl','.done');const done=fs.existsSync(dn)?fs.readFileSync(dn,'utf8'):'';
 return {X,R,bail,open,W,done};}
const RUNS=[['1020','바탕(T1852)','/tmp/t1852/y/x1020arm.jsonl'],['1020','ⓔ + T1831','/tmp/t1854/y/e1020arm.jsonl'],['7','바탕(T1852)','/tmp/t1852/y/x7arm.jsonl'],['7','ⓕ + T1831','/tmp/t1854/y/f7arm.jsonl']];
const D={};for(const [s,l,P] of RUNS)D[s+l]=load(P);
let out='';
out+=`### 세계 줄(해 = 날 1,825 뒤 365날)\n\n| 시드 | 판 | 해 | 사람 | 굶어 죽음 | 숲 0 마을 | 떠난 원정 | 되돌려짐 | 나가는 다리 실제 번 값(> 0 합) | 옷 덮임(가장 낮은 마을) | 곳간 식량 일(가운데) |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
for(const [s,l] of RUNS){const A=D[s+l];if(!A){out+=`| ${s} | ${l} | (없음) |\n`;continue;}for(const y of [1,2]){const w=A.W[y];if(!w)continue;out+=`| ${s} | ${l} | ${y} | ${f(w.pop,0)} | ${f(w.fd,0)} | ${f(w.nz,0)} | ${f(w.car,0)} | ${f(w.bail,0)} | ${f(w.val,0)} | ${w.covN?f(w.cov/w.covN,3)+' ('+f(w.cmin,3)+')':'—'} | ${f(med(w.fdays||[]),1)} |\n`;}}
out+=`\n### 표 1 ~ 3 — 바탕 옆에\n\n| 칸 | 1020 바탕 | 1020 ⓔ | 7 바탕 | 7 ⓕ |\n|---|---|---|---|---|\n`;
const C=[['1020','바탕(T1852)'],['1020','ⓔ + T1831'],['7','바탕(T1852)'],['7','ⓕ + T1831']].map(k=>D[k[0]+k[1]]);
const line=(lab,fn)=>{out+=`| ${lab} | ${C.map(A=>A?fn(A):'—').join(' | ')} |\n`;};
line('정산 · 집에 닿은 원정',A=>f(A.R.length,0));
line('떠날 때 ÷ 실제 · 원정 값(둘 다 > 0 · 가운데 · 사분)',A=>qf(qs(A.R.filter(r=>r.D>0&&r.Rt>0).map(r=>r.D/r.Rt))));
line('떠날 때 ÷ 실제 · 나가는 다리',A=>qf(qs(A.R.filter(r=>r.Do>0&&r.Ro>0).map(r=>r.Do/r.Ro))));
line('떠날 때 ÷ 실제 · 받아 올 다리',A=>qf(qs(A.R.filter(r=>r.Dr>0&&r.Rr>0).map(r=>r.Dr/r.Rr))));
for(const g of G) line('떠날 때 ÷ 실제 · '+g+'(가운데)',A=>{const Q=qs(A.R.filter(r=>r.g===g&&r.D>0&&r.Rt>0).map(r=>r.D/r.Rt));return Q?f(Q.p50)+' · n '+Q.n:'—';});
line('실제 ≤ 0 몫 · 원정 값',A=>f(100*A.R.filter(r=>r.Rt<=0).length/A.R.length,1)+' %');
line('실제 ≤ 0 몫 · 나가는 다리',A=>f(100*A.R.filter(r=>r.Ro<=0).length/A.R.length,1)+' %');
line('실제 ≤ 0 몫 · 받아 올 다리',A=>f(100*A.R.filter(r=>r.Rr<=0).length/A.R.length,1)+' %');
line('떠날 때 합',A=>f(A.R.reduce((s,r)=>s+r.D,0),0));
line('실제 합',A=>f(A.R.reduce((s,r)=>s+r.Rt,0),0));
line('실제 합 · 나가는 다리',A=>f(A.R.reduce((s,r)=>s+r.Ro,0),0));
line('실제 합 · 받아 올 다리',A=>f(A.R.reduce((s,r)=>s+r.Rr,0),0));
line('어긋남 중 나가는 다리 몫',A=>{const sD=A.R.reduce((s,r)=>s+(r.D-r.Rt),0),sO=A.R.reduce((s,r)=>s+(r.Do-r.Ro),0);return f(100*sO/sD,1)+' %';});
line('고른 곳이 닿은 날에도 첫째',A=>{const B=A.X.filter(x=>x.arr&&x.alts.length>=1&&x.arr[2].length===1+x.alts.length&&x.arr[2].every(z=>z));let k=0;for(const x of B){const v=x.arr[2].map(z=>z[1]+z[2]);if(v.slice(1).every(u=>u<=v[0]))k++;}return f(100*k/Math.max(1,B.length),1)+' % / '+B.length.toLocaleString();});
line('닿은 날 다시 본 ÷ 떠날 때 · 나가는 다리(떠날 때 > 0)',A=>qf(qs(A.X.filter(x=>x.arr&&x.arr[2][0]&&x.dep[1]>0).map(x=>x.arr[2][0][1]/x.dep[1]))));
line('받아 올 짐 같음',A=>{const B=A.R.filter(r=>r.x.dep[3]&&r.x.set);return f(100*B.filter(r=>r.x.dep[3][0]===r.x.set[1]).length/Math.max(1,B.length),1)+' %';});
// 남은 부풂 가르기(켬 판만 · 몰림 칸 c0 · c1)
for(const [s,l] of [['1020','ⓔ + T1831'],['7','ⓕ + T1831']]){const A=D[s+l];if(!A)continue;
 const S=A.R.filter(r=>r.x.c0&&r.x.c1&&r.x.arr&&r.x.arr[2][0]).map(r=>{const x=r.x;const own=x.c1[1]-x.c0[1],tot=x.c1[0]-x.c0[0],oth=tot-own,st=Math.max(0.1,x.c0[2]);return {r,own:own/st,oth:oth/st,all:tot/st,drop:x.dep[1]-x.arr[2][0][1],gap:r.Do-r.Ro,days:x.arr[0]-x.d};});
 const tg=S.reduce((a,z)=>a+z.gap,0),td=S.reduce((a,z)=>a+z.drop,0);
 out+=`\n### 남은 부풂 — ${s} ${l}: 떠난 뒤 닿기 전 같은 곳에 먼저 부려진 같은 품목(÷ 떠날 때 그곳 유효 곳간)\n\n원정 ${S.length.toLocaleString()} · 나가는 다리 남은 어긋남 합(떠날 때 − 실제) ${f(tg,0)} · 그 가운데 "닿은 날 값이 떨어진 몫"(떠날 때 − 닿은 날 다시 본 값) ${f(td,0)}(${f(100*td/tg,1)} %) · 나머지(닿은 날 값 − 실제 = 정산에서 잃음) ${f(tg-td,0)}\n\n| 몰림 띠(먼저 부려진 양 ÷ 곳간) | 원정 | 떨어진 몫 합 | 그 몫 % | 원정당 떨어짐(가운데) | 닿은 날 ÷ 떠날 때(가운데) | 길 날(가운데) |\n|---|---|---|---|---|---|---|\n`;
 for(const [lo,hi,lab] of [[-1,1e-9,'0(먼저 부린 짐 없음)'],[1e-9,0.1,'0 ~ 0.1'],[0.1,0.5,'0.1 ~ 0.5'],[0.5,1,'0.5 ~ 1'],[1,1e12,'1 ~']]){const T=S.filter(z=>z.all>lo&&z.all<=hi);const d=T.reduce((a,z)=>a+z.drop,0);
  out+=`| ${lab} | ${T.length.toLocaleString()} | ${f(d,0)} | ${f(100*d/td,1)} % | ${f(med(T.map(z=>z.drop)),1)} | ${f(med(T.filter(z=>z.r.x.dep[1]>0).map(z=>z.r.x.arr[2][0][1]/z.r.x.dep[1])),2)} | ${f(med(T.map(z=>z.days)),0)} |\n`;}
 const sp=(lab,fn)=>{const T=S.filter(fn);const d=T.reduce((a,z)=>a+z.drop,0);out+=`| ${lab} | ${T.length.toLocaleString()} | ${f(d,0)} | ${f(100*d/td,1)} % | ${f(med(T.map(z=>z.drop)),1)} | ${f(med(T.filter(z=>z.r.x.dep[1]>0).map(z=>z.r.x.arr[2][0][1]/z.r.x.dep[1])),2)} | ${f(med(T.map(z=>z.days)),0)} |\n`;};
 out+=`\n| 누가 먼저 부렸나 | 원정 | 떨어진 몫 합 | 그 몫 % | 원정당 떨어짐(가운데) | 닿은 날 ÷ 떠날 때(가운데) | 길 날(가운데) |\n|---|---|---|---|---|---|---|\n`;
 sp('아무도',z=>z.all<=1e-9);sp('제 마을 짐만',z=>z.own>1e-9&&z.oth<=1e-9);sp('남의 마을 짐만',z=>z.oth>1e-9&&z.own<=1e-9);sp('둘 다',z=>z.own>1e-9&&z.oth>1e-9);
 const tOwn=S.reduce((a,z)=>a+z.own,0),tOth=S.reduce((a,z)=>a+z.oth,0);out+=`\n먼저 부려진 양 합(÷ 곳간 · 원정마다 더함): 제 마을 ${f(tOwn,0)} · 남의 마을 ${f(tOth,0)}(남의 몫 ${f(100*tOth/(tOwn+tOth),1)} %)\n`;
 // 몰림 없는 원정의 떨어짐을 바탕 흐름으로 보고, 몰림 있는 원정의 초과 떨어짐 = 몰림이 설명하는 몫(어림)
 const z0=S.filter(z=>z.all<=1e-9),z1=S.filter(z=>z.all>1e-9);const m0=z0.reduce((a,z)=>a+z.drop,0)/Math.max(1,z0.length);const ex=z1.reduce((a,z)=>a+z.drop-m0,0);
 out+=`몰림 없는 원정의 원정당 평균 떨어짐 ${f(m0,1)} · 몰림 있는 원정의 그 위 떨어짐 합 ${f(ex,0)}(떨어진 몫 합의 ${f(100*ex/td,1)} % · 어림)\n`;}
for(const k in D){const A=D[k];if(A)out+=`\n판 ${k}: ${A.done.trim()}`;}
fs.writeFileSync('/tmp/t1854/an54.md',out);console.log(out);
