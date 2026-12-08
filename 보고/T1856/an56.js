// T1856 표 — node an56.js(판 /tmp/t1856/y: e5 · f5 켬 · b5 · c5 바탕 · 1,825날)
const fs=require('fs');const f=(x,d=2)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const TAU=0.03;const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const Y=process.env.Y||'/tmp/t1856/y/';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed','vegetable']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==='clothes'?'옷':r==='wood'?'나무':r==='stone'?'돌':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':'그 밖';const G=['옷','나무','돌','먹을 것','도구','그 밖'];
const qs=a=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);if(!a.length)return null;const q=p=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)))];return {n:a.length,p25:q(0.25),p50:q(0.5),p75:q(0.75)};};
const med=a=>{const Q=qs(a);return Q?Q.p50:null;};const yD=d=>Math.max(1,Math.floor((d-1825)/365)+1);
const SRC={b5:['/tmp/t1842/y/w1020arm.jsonl','/tmp/t1852/y/x1020arm.jsonl']};
function load(arm){const P=SRC[arm]?SRC[arm][0]:Y+arm+'.jsonl';const X0=J((SRC[arm]?SRC[arm][1]:P)+'.x52.json');if(!X0)return null;
 const X=X0.map(x=>{ if(x.arr){ const s=x.arr[2].find(z=>z&&z[0]==='__s'); x.arrS=s||null; x.arr=[x.arr[0],x.arr[1],x.arr[2].filter(z=>!z||z[0]!=='__s')]; } return x; });
 const R=[];for(const x of X){ if(x.r8==null) continue; let ret=0; if(x.set){ if(!x.home) continue; ret=x.home[2]*x.home[3]*(1-TAU)-x.set[3]*(1+TAU)-(x.tc||0)*x.set[2]; } R.push({x,y:yD(x.d),D:x.dep[0],Do:x.dep[1],Dr:x.dep[2],Ro:x.r8,Rr:ret,Rt:x.r8+ret}); }
 const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const W={};for(const l of L)if(l.year!=null){const y=l.year-5;W[y]={pop:l.pop,nz:l.vil.filter(v=>v[7]!=null&&v[7]<0.1).length,fd:0,car:0,bail:0,val:0};}
 const YX=J(P+'.yx.json')||{};for(const n in YX)for(const y in W){const x=YX[n][5+ +y];if(x&&x.fd1!=null)W[y].fd+=x.fd1-x.fd0;}
 for(const r of J(P+'.j42.json')||[]){const w=W[r[0]];if(!w)continue;w.cov=(w.cov||0)+r[5]*r[2];w.covN=(w.covN||0)+r[2];if(r[2]>0)w.cmin=Math.min(w.cmin==null?9:w.cmin,r[5]);(w.fdays||(w.fdays=[])).push(r[7]);w.tl=(w.tl||0)+r[6];}
 for(const r of J(P+'.cl.json')||[]){const w=W[yD(r[0])];if(!w)continue;w.car++;if(r[19]>0)w.bail++;if(r[8]>0)w.val+=r[8];}
 const dn=SRC[arm]?SRC[arm][0].replace('.jsonl','.done'):Y+arm+'.done';const done=fs.existsSync(dn)?fs.readFileSync(dn,'utf8').trim():'(안 끝남)';return {X,R,W,done};}
const A={e5:load('e5'),f5:load('f5'),b5:load('b5'),c5:load('c5')};
let out=`### 세계 줄(해 = 날 1,825 뒤 365날 · 켬 ↔ 바탕)\n\n| 시드 | 해 | 사람 바탕 → 켬(차) | 굶어 죽음 | 숲 0 마을 | 떠난 원정 | 닿는 문에 걸림(돌림 + 빈손 · 차) | 교역 값(나가는 다리 > 0 합 · 차) | 옷 덮임(가장 낮은) | 곳간 식량 일 가운데(차) | 재봉사(하루 평균) |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
const pc=(a,b)=>b?(a/b-1)*100:null;const sg=x=>x==null?'—':(x>=0?'+':'')+f(x,1)+' %';
for(const [s,on,bs] of [['1020','e5','b5'],['7','f5','c5']]){const O=A[on],B=A[bs];if(!O||!B)continue;
 for(let y=1;y<=5;y++){const o=O.W[y],b=B.W[y];if(!o||!b)continue;
  out+=`| ${s} | ${y} | ${f(b.pop,0)} → ${f(o.pop,0)}(${sg(pc(o.pop,b.pop))}) | ${f(b.fd,0)} · ${f(o.fd,0)} | ${f(b.nz,0)} · ${f(o.nz,0)} | ${f(b.car,0)} → ${f(o.car,0)} | ${f(b.bail,0)} → ${f(o.bail,0)}(${sg(pc(o.bail,b.bail))}) | ${f(b.val,0)} → ${f(o.val,0)}(${sg(pc(o.val,b.val))}) | ${b.covN?f(b.cov/b.covN,3):'—'} · ${o.covN?f(o.cov/o.covN,3)+' ('+f(o.cmin,3)+')':'—'} | ${f(med(b.fdays||[]),1)} → ${f(med(o.fdays||[]),1)}(${sg(pc(med(o.fdays||[]),med(b.fdays||[])))}) | ${f(b.tl,0)} · ${f(o.tl,0)} |\n`;}}
out+=`\n### 머리 칸 넷 — 다섯 해 통(바탕 · 켬)\n\n| 칸 | 1020 바탕 | 1020 켬 | 7 바탕 | 7 켬 |\n|---|---|---|---|---|\n`;
const C=['b5','e5','c5','f5'].map(k=>A[k]);const line=(l,fn)=>{out+=`| ${l} | ${C.map(a=>a?fn(a):'—').join(' | ')} |\n`;};
line('나가는 다리 떠날 때 ÷ 실제(둘 다 > 0 · 가운데 · 사분)',a=>{const Q=qs(a.R.filter(r=>r.Do>0&&r.Ro>0).map(r=>r.Do/r.Ro));return Q?`${f(Q.p50)} (${f(Q.p25)} ~ ${f(Q.p75)})`:'—';});
line('실제 ≤ 0 몫 · 원정 값',a=>f(100*a.R.filter(r=>r.Rt<=0).length/a.R.length,1)+' %');
line('실제 합 · 원정',a=>f(a.R.reduce((s,r)=>s+r.Rt,0),0));
line('실제 합 · 받아 올 다리',a=>f(a.R.reduce((s,r)=>s+r.Rr,0),0));
line('실제 합 · 나가는 다리',a=>f(a.R.reduce((s,r)=>s+r.Ro,0),0));
line('떠날 때 합',a=>f(a.R.reduce((s,r)=>s+r.D,0),0));
for(let y=1;y<=5;y++) line(`해 ${y} 나가는 다리 비 가운데 · 실제 합`,a=>{const S=a.R.filter(r=>r.y===y);const m=med(S.filter(r=>r.Do>0&&r.Ro>0).map(r=>r.Do/r.Ro));return S.length?f(m)+' · '+f(S.reduce((s,r)=>s+r.Rt,0),0):'—';});
// 하루 떨어짐 가름
const price=(t,T,s)=>t[7]*Math.max(0.01,Math.min(t[6],Math.pow(T/Math.max(1e-9,s),t[5])));
const term=t=>{const z=t[8]||{};const c=[['subs',z.subs||0],['buffer',z.buffer||0],['flowT',z.flowT||0],['derivT',z.derivT||0]];c.sort((p,q)=>q[1]-p[1]);return {top:c[0][0],z};};
const TN={subs:'생존 몫(사람 수 × 날)',buffer:'보유(사람 수 × util)',flowT:'쓰임 흐름 EMA × 30',derivT:'파생(만드는 데 드는 것)',vt:'다양성 VARIETY',cap:'자본재 · 옷(일손 · 전사 · 사람 수)',fish:'물고기 목표',build:'짓기',N:'사람 수 줆(같은 항)',x:'그 밖 · 못 가름'};
for(const [s,on] of [['1020','e5'],['7','f5']]){const O=A[on];if(!O)continue;
 const S=O.R.filter(r=>r.y<=2&&r.x.c0&&r.x.c1&&r.x.t0&&r.x.t1&&r.x.k0&&r.x.k1&&(r.x.c1[0]-r.x.c0[0])<=1e-9).map(r=>{const x=r.x,t0=x.t0,t1=x.t1;const p0=price(t0,t0[2],t0[3]),p1=price(t1,t1[2],t1[3]);
  const pT=price(t0,t1[2],t0[3]),pS=price(t0,t0[2],t1[3]);const lp=Math.log(p1/p0);const aT=0.5*(Math.log(pT/p0)+Math.log(p1/pS)),aS=0.5*(Math.log(pS/p0)+Math.log(p1/pT));
  return {r,x,g:grp(x.res),p0,p1,lp,aT,aS,t0,t1};});
 const D=S.filter(z=>z.p0>0&&z.p1/z.p0<0.8);
 const tl=D.reduce((a,z)=>a+z.lp,0),tT=D.reduce((a,z)=>a+z.aT,0),tS=D.reduce((a,z)=>a+z.aS,0);
 out+=`\n### 하루 떨어짐 가름 — ${s} 켬 · 해 1 ~ 2 · 먼저 부린 짐 0 인 원정 ${S.length.toLocaleString()} 가운데 받는 곳 값(식으로 다시 셈) 닿은 날 ÷ 떠날 때 < 0.8 인 것 ${D.length.toLocaleString()}(${f(100*D.length/S.length,1)} %)\n\n`;
 out+=`ln 값 비 합 ${f(tl,1)} = 목표 몫 ${f(tT,1)}(${f(100*tT/tl,1)} %) + 곳간 몫 ${f(tS,1)}(${f(100*tS/tl,1)} %) · (Shapley 두 차례 평균 · 상한 · 바닥 걸림 포함)\n\n`;
 out+=`| 품목 | 원정 | 값 비 가운데 | 목표 몫 % | 곳간 몫 % | 목표 ÷ 떠날 때 가운데 | 곳간 ÷ 떠날 때 가운데 | 주된 목표 항(떠날 때 · 원정 수 상위 둘) |\n|---|---|---|---|---|---|---|---|\n`;
 for(const g of G.concat(['합'])){const T=g==='합'?D:D.filter(z=>z.g===g);if(!T.length){out+=`| ${g} | 0 | | | | | | |\n`;continue;}const l=T.reduce((a,z)=>a+z.lp,0);const tp={};for(const z of T){const k=z.t0[0]==='cap'?'cap':term(z.t0).top;tp[k]=(tp[k]||0)+1;}
  out+=`| ${g} | ${T.length.toLocaleString()} | ${f(med(T.map(z=>z.p1/z.p0)))} | ${f(100*T.reduce((a,z)=>a+z.aT,0)/l,1)} % | ${f(100*T.reduce((a,z)=>a+z.aS,0)/l,1)} % | ${f(med(T.map(z=>z.t1[2]/z.t0[2])))} | ${f(med(T.map(z=>z.t1[3]/z.t0[3])))} | ${Object.entries(tp).sort((p,q)=>q[1]-p[1]).slice(0,2).map(([k,v])=>TN[k]+' '+v).join(' · ')} |\n`;}
 // 목표가 내린 원정: 어느 항이 내렸나
 const TD=D.filter(z=>z.t1[2]<z.t0[2]*0.999);const why={};
 for(const z of TD){const a=z.t0,b=z.t1;let k;if(a[0]==='cap')k='cap';else{const za=a[8],zb=b[8];const ta=term(a),tb=term(b);
   if(za.vt>0&&a[2]>=za.vt*0.999&&!(zb.vt>0))k='vt';else if(a[2]>Math.max(za.subs,za.buffer,za.flowT,za.derivT)+za.buildT+1e-6&&za.fishT>a[2]-1e-6)k='fish';
   else if((za.buildT||0)>(zb.buildT||0)+1e-6&&(za.buildT-zb.buildT)>=0.5*(a[2]-b[2]))k='build';
   else if(b[1]<a[1]&&(ta.top==='subs'||ta.top==='buffer'))k='N';else{const d={};for(const q of ['subs','buffer','flowT','derivT'])d[q]=(za[q]||0)-(zb[q]||0);k=ta.top;if(!(d[k]>1e-6))k=Object.entries(d).sort((p,q)=>q[1]-p[1])[0][1]>1e-6?Object.entries(d).sort((p,q)=>q[1]-p[1])[0][0]:'x';}}
  const w=why[k]||(why[k]={n:0,l:0,dT:[]});w.n++;w.l+=z.aT;w.dT.push(b[2]/a[2]);}
 out+=`\n목표가 내린 원정 ${TD.length.toLocaleString()}(떨어진 원정의 ${f(100*TD.length/Math.max(1,D.length),1)} %) — 내린 항:\n\n| 항 | 원정 | 목표 몫 ln 합 | 목표 몫 가운데 그 몫 % | 목표 ÷ 떠날 때 가운데 |\n|---|---|---|---|---|\n`;
 for(const [k,w] of Object.entries(why).sort((p,q)=>p[1].l-q[1].l))out+=`| ${TN[k]||k} | ${w.n.toLocaleString()} | ${f(w.l,1)} | ${f(100*w.l/tT,1)} % | ${f(med(w.dT))} |\n`;
 // 곳간이 는 원정: 까닭
 const SD=D.filter(z=>z.x.t1[4]>z.x.t0[4]+1e-6);let sp=0,sh=0,ss=0,sc=0,sd=0;for(const z of SD){const k0=z.x.k0,k1=z.x.k1;sp+=k1[0]-k0[0];sc+=k1[1]-k0[1];sh+=k1[2]-k0[2];ss+=k1[3]-k0[3];sd+=z.x.t1[4]-z.x.t0[4];}
 out+=`\n곳간(실제 칸)이 는 원정 ${SD.length.toLocaleString()} — 는 양 합 ${f(sd,0)} = 그 마을이 만든 것 ${f(sp,0)}(${f(100*sp/sd,1)} %) + 제 캐러밴이 집에 부린 것(다른 품목 원정의 받아 온 짐 등) ${f(sh,0)}(${f(100*sh/sd,1)} %) + 같은 품목 캐러밴 판 것 ${f(ss,0)} − 쓴 것(_cons) ${f(sc,0)} + 못 가름(걸어 들어온 짐 · 썩음 · _cons 밖 쓰임) ${f(sd-sp-sh-ss+sc,0)}(${f(100*(sd-sp-sh-ss+sc)/sd,1)} %)\n`;
 out+=`(유효 곳간 sEff ≠ 실제 칸인 원정 ${D.filter(z=>Math.abs(z.x.t0[3]-z.x.t0[4])>1e-3).length.toLocaleString()} — 먹을 것 T859 식량 환산 · 굶는 마을 surplusEMA 등)\n`;}
// 되돌려진 원정
out+=`\n### 덧붙임 — 되돌려진 원정(닿았는데 정산 없이 돌아감)\n\n| 판 | 원정 | 닿은 날 떠날 때 식으로 다시 본 값 합(나가는 다리 + 받아 올 다리) | 그 가운데 > 0 인 원정 · 합 | 떠날 때 값 합 | 품목 상위 셋 |\n|---|---|---|---|---|---|\n`;
for(const k of ['b5','e5','c5','f5']){const a=A[k];if(!a)continue;const B=a.X.filter(x=>x.arr&&x.r8==null&&!x.set&&x.arr[2][0]);const v=B.map(x=>x.arr[2][0][1]+x.arr[2][0][2]);const pos=v.filter(z=>z>0);const it={};for(const x of B)it[x.res]=(it[x.res]||0)+1;
 out+=`| ${k} | ${B.length.toLocaleString()} | ${f(v.reduce((s,z)=>s+z,0),0)} | ${pos.length.toLocaleString()} · ${f(pos.reduce((s,z)=>s+z,0),0)} | ${f(B.reduce((s,x)=>s+x.dep[0],0),0)} | ${Object.entries(it).sort((p,q)=>q[1]-p[1]).slice(0,3).map(([r,n])=>r+' '+n).join(' · ')} |\n`;}
for(const k in A)if(A[k])out+=`\n판 ${k}: ${A[k].done}`;
fs.writeFileSync('/tmp/t1856/an56.md',out);console.log(out);
