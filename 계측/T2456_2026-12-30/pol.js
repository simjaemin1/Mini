// T2456 — 어디서 모을지 고르는 법 견줌(길 위 어느 자리에서 갈라설까). 쓰는 법: B=0,14,22 W=<json 폴더> node pol.js <이름>   (json = route-hook.js 가 뱉은 것)
const fs=require('fs');const CV=[[1,1],[1.15,.95],[1.5,.8],[2,.6],[3,.4]];const mul=r=>{for(let i=1;i<CV.length;i++)if(r<=CV[i][0])return CV[i-1][1]+(CV[i][1]-CV[i-1][1])*Math.max(0,r-CV[i-1][0])/(CV[i][0]-CV[i-1][0]);return .4};
const CAP=25,W={wood:3,stone:4},RES={wood:'tree',stone:'rock'},VR=47,Y=6;const H=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1]},avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
for(const w of [process.argv[2]]){const D=JSON.parse(fs.readFileSync(`${process.env.W||"."}/${w}.json`)),G={};for(const t of ['tree','rock']){const g=G[t]=new Map();for(const p of D.res[t]){const k=(p[0]>>5)+'_'+(p[1]>>5);if(!g.has(k))g.set(k,[]);g.get(k).push(p)}}
const vis=(t,c,used)=>{const o=[];const X=c[0]>>5,Q=c[1]>>5;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)for(const p of G[t].get((X+i)+'_'+(Q+j))||[])if(Math.abs(p[0]-c[0])<=VR&&Math.abs(p[1]-c[1])<=VR&&!used.has(p))o.push(p);return o};
const far=(t,c)=>{let b=null;for(const p of D.res[t]){const d=H(p,c);if(!b||d<b)b=d}return b};const FV={};for(const id in D.V){FV[id]={tree:far('tree',[D.V[id].cx,D.V[id].cy]),rock:far('rock',[D.V[id].cx,D.V[id].cy])}}
const POL={old:()=>false,first:c=>c.now<c.there,firstH:c=>c.now<c.there,bestH:c=>c.best<c.there,bestT:c=>c.best<c.there,
 // 기다림: 이웃 둘레 끝(R=D)에서 지금만 한 우회로 얻는다고 볼 때보다 비싸면 더 간다
 };
const out={};let seats=0;
const rows=[];for(const id in D.V)for(const r of D.V[id].nbr)if(r.way&&r.min<=15&&W[r.item]&&D.R[id+'_'+r.vid])rows.push([id,r]);
for(const base of process.env.B.split(',').map(Number))for(const P in POL)for(const it of ['wood','stone']){const T=[],hit=[];for(const [id,r] of rows){if(r.item!==it)continue;const n0=r.remain!=null?r.remain:r.qty,R=D.R[id+'_'+r.vid],path=R.cells,V=[D.V[r.vid].cx,D.V[r.vid].cy],t=RES[it],De=FV[r.vid][t],Dg=/H$/.test(P)?FV[id][t]:De;
 const cum=[0];for(let i=1;i<path.length;i++)cum.push(cum[i-1]+H(path[i],path[i-1]));const L=cum[cum.length-1];
 let kg=base,n=n0,T0=0,i=0,used=new Set(),got=false,on=false;
 const v=x=>mul(x/CAP);
 while(i<path.length-1){const me=path[i],Rm=L-cum[i];
  if(n>0&&Rm>24){const L1=vis(t,me,used).map(p=>[H(p,me),p]).sort((a,b)=>a[0]-b[0]);if(L1.length){const v0=v(kg),v1=v(kg+n*W[it]),mV=H(me,V),there=Rm/v0+Dg/v0+Dg/v1;const cost=q=>q[0]/v0+(Rm+H(q[1],V)-mV)/v1;const now=cost(L1[0]);let best=1e9,bq=null;for(const q of L1.slice(0,400)){const c=cost(q);if(c<best){best=c;bq=q}}
   const dt=L1[0][0];const late=Rm>De?(Rm-De)/v0+De/v1+dt/v0+dt/v1:1e9;
   if(on||POL[P]({now,there,best,late,dt,Rm})){on=true;const q=/^best/.test(P)?bq:L1[0];T0+=q[0]/v0;const g=Math.min(n,Y);kg+=g*W[it];n-=g;used.add(q[1]);
     // 길로 돌아오기: 남은 길 가운데 가장 가까운 칸
     let bj=i,bd=1e9;for(let j=Math.max(0,i-40);j<Math.min(path.length,i+60);j++){const d=H(path[j],q[1]);if(d<bd){bd=d;bj=j}}T0+=H(path[bj],q[1])/v(kg);i=bj;continue}}}
  T0+=(cum[i+1]-cum[i])/v(kg);i++}
 got=n<=0;let me=V;if(n>0){while(n>0){let b=null,bd=1e9;for(const p of D.res[t]){if(used.has(p))continue;const d=H(p,me);if(d<bd){bd=d;b=p}}T0+=bd/v(kg);const g=Math.min(n,Y);kg+=g*W[it];n-=g;used.add(b);me=b}T0+=H(me,V)/v(kg)}
 T.push(T0/1.967/60);hit.push(got?1:0)}
 if(T.length)console.log(w,'짐',base,it,P.padEnd(6),T.length,'분 평균',avg(T).toFixed(2),'가운데',med(T).toFixed(2),'이웃에 닿을 때 가짐',hit.reduce((a,b)=>a+b,0))}}
