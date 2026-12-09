// T1863 표 — node an63.js(판 /tmp/t1863/y: off · on · fk × 1020 · 7 · 날 1,825 뒤 730날)
const fs=require('fs');const f=(x,d=2)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const TAU=0.03;const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const Y=process.env.Y||'/tmp/t1863/y/';
const qs=a=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);if(!a.length)return null;const q=p=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)))];return {n:a.length,p25:q(0.25),p50:q(0.5),p75:q(0.75)};};
const med=a=>{const Q=qs(a);return Q?Q.p50:null;};const yD=d=>Math.max(1,Math.floor((d-1825)/365)+1);
const price=(t,T,s)=>t[7]*Math.max(0.01,Math.min(t[6],Math.pow(T/Math.max(1e-9,s),t[5])));
function load(arm){const P=Y+arm+'.jsonl';const X0=J(P+'.x52.json');if(!X0)return null;
 const X=X0.map(x=>{ if(x.arr){ x.arr=[x.arr[0],x.arr[1],x.arr[2].filter(z=>!z||z[0]!=='__s')]; } return x; });
 const R=[];for(const x of X){ if(x.r8==null) continue; let ret=0; if(x.set){ if(!x.home) continue; ret=x.home[2]*x.home[3]*(1-TAU)-x.set[3]*(1+TAU)-(x.tc||0)*x.set[2]; } R.push({x,y:yD(x.d),D:x.dep[0],Do:x.dep[1],Ro:x.r8,Rr:ret,Rt:x.r8+ret}); }
 const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const W={};for(const l of L)if(l.year!=null){const y=l.year-5;W[y]={pop:l.pop,nz:l.vil.filter(v=>v[7]!=null&&v[7]<0.1).length,fd:0,car:0,bail:0,val:0,b:0};}
 const YX=J(P+'.yx.json')||{};for(const n in YX)for(const y in W){const x=YX[n][5+ +y];if(x&&x.fd1!=null)W[y].fd+=x.fd1-x.fd0;}
 const YB=J(P+'.yb.json')||{};for(const n in YB)for(const y in W){const x=YB[n][5+ +y];if(x)W[y].b+=x.b;}
 for(const r of J(P+'.j42.json')||[]){const w=W[r[0]];if(!w)continue;w.cov=(w.cov||0)+r[5]*r[2];w.covN=(w.covN||0)+r[2];}
 for(const r of J(P+'.cl.json')||[]){const w=W[yD(r[0])];if(!w)continue;w.car++;if(r[19]>0)w.bail++;if(r[8]>0)w.val+=r[8];}
 const done=fs.existsSync(Y+arm+'.done')?fs.readFileSync(Y+arm+'.done','utf8').trim():'(안 끝남)';return {X,R,W,done,fake:J(P+'.fake.json')};}
const ARMS=['off1020','on1020','fk1020','off7','on7','fk7'];const A={};for(const k of ARMS)A[k]=load(k);
const pc=(a,b)=>b?(a/b-1)*100:null;const sg=x=>x==null?'—':(x>=0?'+':'')+f(x,2)+' %';
let out=`### 세계 줄(해 = 날 1,825 뒤 365날 · 끔 → 켬 · 가짜 일)\n\n| 시드 | 해 | 사람 끔 → 켬(차) · 가짜 일(차) | 굶어 죽음 끔 · 켬 · 가짜 | 숲 0 마을 | 떠난 원정 끔 → 켬 | 빈손 · 돌림 몫 끔 → 켬 | 교역 값 끔 → 켬(차) · 가짜(차) | 출생 끔 → 켬(차) · 가짜(차) | 옷 덮임 끔 · 켬 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
for(const s of ['1020','7']){const B=A['off'+s],O=A['on'+s],F=A['fk'+s];if(!B||!O)continue;
 for(let y=1;y<=2;y++){const b=B.W[y],o=O.W[y],k=F&&F.W[y];if(!b||!o)continue;
  out+=`| ${s} | ${y} | ${f(b.pop,0)} → ${f(o.pop,0)}(${sg(pc(o.pop,b.pop))}) · ${k?f(k.pop,0)+'('+sg(pc(k.pop,b.pop))+')':'—'} | ${f(b.fd,0)} · ${f(o.fd,0)} · ${k?f(k.fd,0):'—'} | ${f(b.nz,0)} · ${f(o.nz,0)} | ${f(b.car,0)} → ${f(o.car,0)} | ${f(100*b.bail/b.car,1)} → ${f(100*o.bail/o.car,1)} % | ${f(b.val,0)} → ${f(o.val,0)}(${sg(pc(o.val,b.val))}) · ${k?sg(pc(k.val,b.val)):'—'} | ${f(b.b,0)} → ${f(o.b,0)}(${sg(pc(o.b,b.b))}) · ${k?sg(pc(k.b,b.b)):'—'} | ${b.covN?f(b.cov/b.covN,3):'—'} · ${o.covN?f(o.cov/o.covN,3):'—'} |\n`;}}
out+=`\n### 두 해 끝 차 — 켬 ↔ 가짜 일 흔들림 띠(끔 대비 %)\n\n| 시드 | 칸 | 켬 − 끔 | 가짜 일 − 끔 | 켬이 띠 안? |\n|---|---|---|---|---|\n`;
for(const s of ['1020','7']){const B=A['off'+s],O=A['on'+s],F=A['fk'+s];if(!B||!O||!F)continue;
 const tot=(a,k)=>(a.W[1]?a.W[1][k]:0)+(a.W[2]?a.W[2][k]:0);
 for(const [l,g] of [['사람(해 2 끝)',a=>a.W[2]&&a.W[2].pop],['교역 값(두 해 합)',a=>tot(a,'val')],['출생(두 해 합)',a=>tot(a,'b')]]){const on=pc(g(O),g(B)),fk=pc(g(F),g(B));out+=`| ${s} | ${l} | ${sg(on)} | ${sg(fk)} | ${Math.abs(on)<=Math.abs(fk)?'안':'밖'} |\n`;}}
out+=`\n### 원정 머리 칸(두 해 통)\n\n| 칸 | ${ARMS.join(' | ')} |\n|---|${ARMS.map(()=>'---').join('|')}|\n`;
const line=(l,fn)=>{out+=`| ${l} | ${ARMS.map(k=>A[k]?fn(A[k]):'—').join(' | ')} |\n`;};
line('나가는 다리 떠날 때 ÷ 실제(둘 다 > 0 · 가운데 · 사분)',a=>{const Q=qs(a.R.filter(r=>r.Do>0&&r.Ro>0).map(r=>r.Do/r.Ro));return Q?`${f(Q.p50)} (${f(Q.p25)} ~ ${f(Q.p75)})`:'—';});
line('실제 ≤ 0 몫',a=>f(100*a.R.filter(r=>r.Rt<=0).length/a.R.length,1)+' %');
line('실제 합 · 나가는 다리',a=>f(a.R.reduce((s,r)=>s+r.Ro,0),0));
line('실제 합 · 받아 올 다리',a=>f(a.R.reduce((s,r)=>s+r.Rr,0),0));
line('떠날 때 합',a=>f(a.R.reduce((s,r)=>s+r.D,0),0));
line('정산 원정 수',a=>a.R.length.toLocaleString());
line('떠날 때 제 마을 돌아오는 같은 품목 > 0 인 원정(관찰기 장부 q0)',a=>{const S=a.X.filter(x=>x.q63!=null);const p=S.filter(x=>x.q63>0);return `${p.length.toLocaleString()} / ${S.length.toLocaleString()}(${f(100*p.length/S.length,1)} %) · q0 합 ${f(p.reduce((s,x)=>s+x.q63,0),0)}`;});
// 하루 떨어짐
out+=`\n### 받는 곳 값 닿은 날 ÷ 떠날 때(식으로 다시 셈 · 두 해 · 정산 원정)\n\n떨어짐 = 값 비 < 0.8 · "q0 넣은 떠날 때" = 떠날 때 곳간에 그 마을 제 캐러밴이 우리보다 먼저 들고 올 같은 품목(q0)을 더한 값(켬 판이 실제로 본 값)\n\n| 판 | 원정 | 값 비 가운데 | < 0.8 몫 | q0 넣은 떠날 때 대비 가운데 | q0 넣고도 < 0.8 몫 | q0 > 0 원정의 값 비 가운데 → q0 넣으면 | 상위 다섯 품목(원정 · 값 비 가운데 · q0 넣은) |\n|---|---|---|---|---|---|---|---|\n`;
const DD={};
for(const k of ARMS){const a=A[k];if(!a)continue;const S=a.R.filter(r=>r.y<=2&&r.x.t0&&r.x.t1&&r.x.t0[0]!=='cap'||(r.x.t0&&r.x.t1&&r.x.t0[0]==='cap')).map(r=>{const t0=r.x.t0,t1=r.x.t1;const p0=price(t0,t0[2],t0[3]),p1=price(t1,t1[2],t1[3]),pq=price(t0,t0[2],t0[3]+(r.x.q63||0));return {r,res:r.x.res,q:r.x.q63||0,a:p1/p0,b:p1/pq};}).filter(z=>isFinite(z.a)&&isFinite(z.b));
 DD[k]=S;const Q=S.filter(z=>z.q>0);const it={};for(const z of S)(it[z.res]||(it[z.res]=[])).push(z);
 const top=Object.entries(it).sort((p,q)=>q[1].length-p[1].length).slice(0,5).map(([r,L])=>`${r} ${L.length.toLocaleString()} · ${f(med(L.map(z=>z.a)))} · ${f(med(L.map(z=>z.b)))}`).join(' / ');
 out+=`| ${k} | ${S.length.toLocaleString()} | ${f(med(S.map(z=>z.a)),3)} | ${f(100*S.filter(z=>z.a<0.8).length/S.length,1)} % | ${f(med(S.map(z=>z.b)),3)} | ${f(100*S.filter(z=>z.b<0.8).length/S.length,1)} % | ${Q.length.toLocaleString()}: ${f(med(Q.map(z=>z.a)),3)} → ${f(med(Q.map(z=>z.b)),3)} | ${top} |\n`;}

// 남는 떨어짐 가름(T1856 꼴): q0 넣고도 < 0.8 인 원정 — 목표 몫 · 곳간 몫(Shapley) · 곳간 는 양 까닭
out+=`\n### q0 넣고도 남는 떨어짐(< 0.8)의 가름 — 목표 ↔ 곳간 · 곳간 는 양의 까닭\n\n＊ = 그 가운데 떠난 뒤 닿기 전 같은 곳에 같은 품목을 판 캐러밴 0 인 원정(T1856 거름)\n\n| 판 | 남는 원정 | 그 가운데 먼저 같은 품목 판 캐러밴 0 | ln 합 목표 몫 · 곳간 몫 | 곳간 는 원정 | 는 양 합 | 만든 것 | 제 캐러밴 집에 부림(전체) | 그 가운데 q0 로 안 몫 | 남의 캐러밴 판 것 | − 쓴 것 | 못 가름 |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for(const k of ARMS.flatMap(k=>[k,k+"＊"])){const S=DD[k.replace("＊","")];if(!S)continue;const D1=S.filter(z=>z.b<0.8);const D=k.endsWith("＊")?D1.filter(z=>z.r.x.c0&&z.r.x.c1&&(z.r.x.c1[0]-z.r.x.c0[0])<=1e-9):D1;const D0=D.filter(z=>z.r.x.c0&&z.r.x.c1&&(z.r.x.c1[0]-z.r.x.c0[0])<=1e-9);
 let tl=0,tT=0,tS=0;for(const z of D){const x=z.r.x,t0=x.t0,t1=x.t1;const s0=t0[3]+(x.q63||0);const p0=price(t0,t0[2],s0),p1=price(t1,t1[2],t1[3]),pT=price(t0,t1[2],s0),pS=price(t0,t0[2],t1[3]);if(!(p0>0&&p1>0))continue;tl+=Math.log(p1/p0);tT+=0.5*(Math.log(pT/p0)+Math.log(p1/pS));tS+=0.5*(Math.log(pS/p0)+Math.log(p1/pT));}
 const SD=D.filter(z=>z.r.x.k0&&z.r.x.k1&&z.r.x.t1[4]>z.r.x.t0[4]+1e-6);let sp=0,sh=0,ss=0,sc=0,sd=0,sq=0;for(const z of SD){const x=z.r.x,k0=x.k0,k1=x.k1;sp+=k1[0]-k0[0];sc+=k1[1]-k0[1];sh+=k1[2]-k0[2];ss+=k1[3]-k0[3];sd+=x.t1[4]-x.t0[4];sq+=x.q63||0;}
 const P=v=>`${f(v,0)}(${f(100*v/sd,1)} %)`;
 out+=`| ${k} | ${D.length.toLocaleString()} | ${D0.length.toLocaleString()} | ${f(100*tT/tl,1)} % · ${f(100*tS/tl,1)} % | ${SD.length.toLocaleString()} | ${f(sd,0)} | ${P(sp)} | ${P(sh)} | ${f(sq,0)} | ${P(ss)} | ${P(sc)} | ${P(sd-sp-sh-ss+sc)} |\n`;}
for(const k of ARMS)if(A[k])out+=`\n판 ${k}: ${A[k].done}${A[k].fake?' · 가짜 일 '+JSON.stringify(A[k].fake):''}`;
fs.writeFileSync(Y+'an63.md',out);console.log(out);
