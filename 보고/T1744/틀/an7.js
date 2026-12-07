process.env.T1617_WOOD_DAY='2';process.env.T1642_WOOD_SHARE='1';process.env.T1650_WOOD_VALUE='1';process.env.T1135_FUEL_EQ='1';process.env.T1135_REGROW_K='32';
const fs=require('fs');const U=3;const E=require('/home/user/Mini/sim/economy-sim.js');const FW=require('/home/user/Mini/server/fell-work');
const ARMS=['off','cap','mat'],NAME={off:'㉮ 끔',cap:'㉯ T1734',mat:'㉰ T1734+T1741'};
const SEED=process.env.SEED||'1020', PRE=process.env.PRE||('/tmp/t1744/y/s'+SEED), DIR=process.env.DIR||'/tmp/t1744/y';
const lastN=(P,n)=>{const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);return L.slice(-n);};
const PreL=lastN(PRE+'.jsonl',5), PreYX=JSON.parse(fs.readFileSync(PRE+'.jsonl.yx.json')), PreYS=JSON.parse(fs.readFileSync(PRE+'.jsonl.ys.json'));
const mergeY=(a,b)=>{const o={};for(const n of new Set([...Object.keys(a),...Object.keys(b)])){o[n]={};for(const y in (a[n]||{}))if(+y<=5)o[n][y]=a[n][y];for(const y in (b[n]||{}))if(+y>=6)o[n][y]=b[n][y];}return o;};
const A={};for(const a of ARMS){const P=`${DIR}/c${SEED}${a}.jsonl`;const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);A[a]={L:PreL.concat(L.slice(-5)),D:JSON.parse(fs.readFileSync(P+'.daily.json')),YS:mergeY(PreYS,JSON.parse(fs.readFileSync(P+'.ys.json'))),YX:mergeY(PreYX,JSON.parse(fs.readFileSync(P+'.yx.json'))),T:{fdDeadTot:'—'}};}
const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const O=process.env.GRP==='self'?A.off.L:fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8').trim().split('\n').map(JSON.parse);const y10=O.find(l=>l.year===10);const grp={};for(const x of y10.vil){if(!(x[1]>0)||x[7]==null)continue;grp[x[0]]=x[7]<0.4?'thin':x[7]<0.6?'mid':'ample';}
console.log('GROUP',SEED,Object.values(grp).filter(x=>x==='thin').length,Object.values(grp).filter(x=>x==='ample').length);
const G=(n,g)=>g==='world'?F[n]&&F[n].S0>0:grp[n]===g;
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});const pc=(a,b,d=1)=>b>0?f(a/b*100,d)+' %':'—';
const T=E.T1617,q=E.t1642Q(),v=E.t1642V();function band(kind){let cs=0,m=0;for(let r=T.R_MIN;r<=T.R_MAX;r++){const rr=kind==='sapling'?r*0.45:r;const mm=FW.massKg(rr,kind,1,U);const S=FW.sectionCm2(rr,kind,'oak',1,U);cs+=S*(1+(mm/U-1)/3);m+=mm;}return {k:cs/m,kg:m/(T.R_MAX-T.R_MIN+1)};}
const BS=band('sapling'),BM=band('tree');
function yr(a,g,y){const o={pop:0,vd:0,pd:0,shNC:0,nc:0,shC:0,c:0,L:0,stump:0,sap:0,S0d:0,sapCut:0,matCut:0,fd:0,cut:0,rg:0};
 for(const n in A[a].YX){if(!G(n,g))continue;const x=A[a].YX[n][y];if(!x)continue;for(const k of ['vd','pd','shNC','nc','shC','c','L','stump','sap','S0d','sapCut','matCut'])o[k]+=x[k];const p=A[a].YX[n][y-1];o.fd+=(x.fd1||0)-(p?(p.fd1||0):0);const s=A[a].YS[n]&&A[a].YS[n][y];if(s){o.cut+=s.cutKg;o.rg+=s.rgKg;}}
 const l=A[a].L.find(z=>z.year===y);o.pop=g==='world'?l.pop:l.vil.filter(z=>G(z[0],g)).reduce((t,z)=>t+z[1],0);return o;}
let s='';
for(const g of ['thin','ample','world']){s+=`\n## ${g==='thin'?'얇은 38':g==='ample'?'넉넉한 6':'세계'} — 해마다 (${ARMS.map(a=>NAME[a]).join(' / ')})\n\n| 해 | 해 끝 숲 몫 | 서 있는 몫 | 그루터기 몫 | 어린나무 몫 | 벤 그루의 어린나무 몫 | 벰 ÷ 자람 | 모자란 마을-날 추위 0 | 추위 있음 | 사람 | 굶어 죽음 | 나무 일 명-날/날 |\n|`+'---|'.repeat(11)+'\n';
 for(let y=1;y<=10;y++){const R=ARMS.map(a=>yr(a,g,y));const J=(fn)=>R.map(fn).join(' / ');
  s+=`| ${y} | ${ARMS.map(a=>{const l=A[a].L[y-1];let p=0,q=0;for(const x of l.vil){if(!G(x[0],g)||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}return f(p/q,2);}).join(' / ')} | ${J(o=>f(1-o.stump/o.S0d,2))} | ${J(o=>f(o.stump/o.S0d,2))} | ${J(o=>f(o.sap/o.S0d,2))} | ${J(o=>pc(o.sapCut,o.sapCut+o.matCut,0))} | ${J(o=>f(o.cut/o.rg,2))} | ${J(o=>pc(o.shNC,o.nc))} | ${J(o=>pc(o.shC,o.c))} | ${J(o=>f(o.pop))} | ${J(o=>f(o.fd))} | ${J(o=>f(o.L/365,1))} |\n`;}
 const fd1=ARMS.map(a=>yr(a,g,1).fd),fdr=ARMS.map(a=>{let t=0;for(let y=2;y<=10;y++)t+=yr(a,g,y).fd;return t;});s+=`\n굶어 죽음 해 1: ${fd1.map(x=>f(x)).join(' / ')} · 해 2 ~ 10: ${fdr.map(x=>f(x)).join(' / ')} · 켠 뒤(해 6 ~ 10): ${ARMS.map(a=>{let t=0;for(let y=6;y<=10;y++)t+=yr(a,g,y).fd;return f(t);}).join(' / ')}\n`;}
// 열째 해 묶은 항 · 품 셈
for(const g of ['thin','world']){s+=`\n## 열째 해 ${g==='thin'?'얇은 38':'세계'} — 묶은 항 · kg 당 품(셈)\n\n| | ${ARMS.map(a=>NAME[a]).join(' | ')} |\n|---|---|---|---|\n`;const R={};
 for(const a of ARMS){const z={vd:0,b:{use:0,val:0,stand:0,day:0,free:0,zero:0},kg:0,cost:0,costS:0,costM:0,kgS:0,kgM:0};
  // 마을 열째 해 어린나무 kg 몫
  const fs10={};for(const n in A[a].YX){const x=A[a].YX[n][10];if(x){const kS=x.sapCut*BS.kg,kM=x.matCut*BM.kg;fs10[n]=kS+kM>0?kS/(kS+kM):0;}}
  for(const r of A[a].D){if(!G(r[1],g)||!(r[2]>0)||!r[24])continue;z.vd++;const p=r[24];const Dd=Math.max(1,p[1]),use=Math.max(0,p[0]-p[3]),rest=Math.max(0,p[3]-p[0]),wU=use/Dd,wV=Math.max(0,p[2]-rest)/Dd,want=wU+wV,st=Math.max(0,p[4]),dc=p[13];const cap=dc!=null?Math.min(st,Math.max(0,dc)):st/Dd,fu=p[6]*p[5];const m0=Math.min(want,cap,fu);
   if(!(m0>1e-9))z.b.zero++;else if(m0===fu&&fu<Math.min(want,cap))z.b.free++;else if(cap<want){if(dc!=null&&Math.max(0,dc)<st)z.b.day++;else z.b.stand++;}else if(wU>=wV)z.b.use++;else z.b.val++;
   const e=F[r[1]],lg=r[29];if(!lg||!e)continue;const stf=lg[0]/e.S0,spf=lg[1]/e.S0;const kg=r[17];const cutT=Math.max(1e-9,kg/BM.kg)/e.S0;
   const dS=E.t1642QMean(e.Q,stf,stf+Math.max(spf,0)),dM=E.t1642QMean(e.Q,stf+spf,Math.min(1,stf+spf+cutT));const cS=BS.k/8+2*dS/(v*q),cM=BM.k/8+2*dM/(v*q);const fsh=fs10[r[1]]||0;
   z.kg+=kg;z.cost+=kg*(fsh*cS+(1-fsh)*cM);z.kgS+=kg*fsh;z.kgM+=kg*(1-fsh);z.costS+=kg*fsh*cS;z.costM+=kg*(1-fsh)*cM;}
  R[a]=z;}
 const row=(lab,fn)=>{s+=`| ${lab} | ${ARMS.map(a=>fn(R[a])).join(' | ')} |\n`;};
 row('묶은 항: 쓸 양 · 값 · 서 있는 그루(끔 ÷ D) · 하루 양 · 일손 · 0',z=>['use','val','stand','day','free','zero'].map(k=>pc(z.b[k],z.vd,1)).join(' · '));
 row('kg 당 품(셈 · 석기 · 토막까지 · 분/kg)',z=>f(z.cost/z.kg,3));
 row('벤 kg 중 어린나무 몫',z=>pc(z.kgS,z.kg));
 row('한 해 벤 kg',z=>f(z.kg));
 row('그 벰에 든 품(셈 · 사람-날 = 분 ÷ 1,008)',z=>f(z.cost/1008));
 s+=`\n㉰ 가 ㉯ 보다 더 든 품(셈): kg 당 ${pc(R.mat.cost/R.mat.kg-R.cap.cost/R.cap.kg,R.cap.cost/R.cap.kg)} · 한 해 합 ${pc(R.mat.cost-R.cap.cost,R.cap.cost)}\n`;}
console.log(s);
