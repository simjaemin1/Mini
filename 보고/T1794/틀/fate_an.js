// 덧붙임: 들인 1.5날치의 행방 — 손님 짐(vimp)은 장 정산(settleMarketsV2 · 날 머리 = 마을 틱 앞)에, 제 캐러밴 귀환(home)은 캐러밴 단계에 곳간에 든다.
// 들어온 양을 날 D · D+1 두 날 동안 곳간 한 웅덩이 몫 나눔(같은 재화 안에서 들어온 몫 = 나간 몫 비율)으로 따라간다.
const [,,tag]=process.argv;
const F=require(`/tmp/t1794/y/fate${tag}.jsonl.fate.json`);const CWA=require(`/tmp/t1794/y/fate${tag}.jsonl.cw.json`);
const K=require(`/tmp/t1794/fate_${tag}.json`);const FOOD=F.FOOD;const TAX=0.03;
const CW=new Map();for(const r of CWA)CW.set(r[0]+'|'+r[1],r[9]||{});
const tg=(k,key,res)=>(((CW.get(k)||{})[key]||{})[res]||0);
const S={X:0,eat:0,conv:0,rot:0,own:0,vexp:0,tax:0,gap:0,rem:0};const C1=[0,0],C2=[0,0];const byRes={};let n=0,miss=0;
// 맞춤 검사(꼬리표 ↔ 곳간): ① 날 머리 s0(T) − s4(T−1) = 손님 짐(vimp) − 손님 사 감(vexp) ② 캐러밴 단계 s4 − s3 = 0.97×home (손님 사 감 vexp 는 장 정산 = 날 머리 ①)
for(const k in F.FR){const [T,name]=k.split('|');const r=F.FR[k],p=F.FR[(+T-1)+'|'+name];
  if(r.s3&&r.s4)FOOD.forEach((res,i)=>{C2[0]+=r.s4[i]-r.s3[i];C2[1]+=(1-TAX)*tg(k,'home',res);});
  if(p&&p.s4&&r.s0)FOOD.forEach((res,i)=>{C1[0]+=r.s0[i]-p.s4[i];C1[1]+=tg(k,'vimp',res)-tg(k,'vexp',res);});}
function dayFlow(r,k,i,res,a,R){ // a = 날 머리 뒤 곳간 속 들어온 몫 · 그날 나간 몫을 빼서 돌려준다
  const prod=r.s1[i]-r.s0[i]+r.eat[i];const pool=r.s0[i]+Math.max(prod,0);
  if(pool>0&&a>0){const q=Math.min(1,a/pool);const o={eat:r.eat[i],conv:Math.max(-prod,0),rot:Math.max(r.s1[i]-r.s2[i],0),own:Math.max(r.s2[i]-r.s3[i],0)};
    for(const kk in o){S[kk]+=q*o[kk];a-=q*o[kk];R[kk]=(R[kk]||0)+q*o[kk];}}
  return Math.max(0,a);}
function headFlow(r,k,i,res,a,R){ // 장 정산(날 머리): 손님 짐 내림 뒤 손님이 사 감 — 웅덩이 = s0 + 사 간 양
  const vx=tg(k,'vexp',res);const pool=r.s0[i]+vx;if(vx>0&&a>0&&pool>0){const q=Math.min(1,a/pool);S.vexp+=q*vx;R.vexp=(R.vexp||0)+q*vx;a-=q*vx;}
  return a;}
for(const [d,name] of K){const k0=d+'|'+name,k1=(d+1)+'|'+name;const a=F.FR[k0],b=F.FR[k1];if(!a||!b||!a.s4||!b.s4){miss++;continue;}n++;
 FOOD.forEach((res,i)=>{const vi=tg(k0,'vimp',res),ho=tg(k0,'home',res);if(!(vi+ho>0))return;const R=byRes[res]||(byRes[res]={X:0});
   S.X+=vi+ho;R.X+=vi+ho;
   let x=headFlow(a,k0,i,res,vi,R);const xg=Math.min(x,a.s0[i]);S.gap+=x-xg;x=xg;   // 손님 짐: 날 D 머리(장 정산)에 듦 · 같은 정산에서 손님이 사 감
   x=dayFlow(a,k0,i,res,x,R);
   S.tax+=TAX*ho;R.tax=(R.tax||0)+TAX*ho;x+=(1-TAX)*ho;          // 제 캐러밴 짐: 날 D 캐러밴 단계(3% 길드세)
   let x1=headFlow(b,k1,i,res,x,R);const x2=Math.min(x1,b.s0[i]);S.gap+=x1-x2;x=dayFlow(b,k1,i,res,x2,R);
   S.rem+=x;R.rem=(R.rem||0)+x;});}
const p=v=>+(100*v/S.X).toFixed(1);const sum=S.eat+S.conv+S.rot+S.own+S.vexp+S.tax+S.gap+S.rem;
console.log(JSON.stringify({tag,keys:K.length,used:n,miss,X:+S.X.toFixed(1),'먹음':p(S.eat),'제캐러밴':p(S.own),'손님사감':p(S.vexp),'썩음':p(S.rot),'환산·틱안빠짐':p(S.conv),'길드세':p(S.tax),'날사이틈':p(S.gap),'남음(D+1끝)':p(S.rem),'합':p(sum),
 '맞춤①날머리(Δ곳간,vimp)':[+C1[0].toFixed(1),+C1[1].toFixed(1),(100*(C1[0]-C1[1])/C1[1]).toFixed(2)+'%'],'맞춤②캐러밴(Δ곳간,꼬리표)':[+C2[0].toFixed(1),+C2[1].toFixed(1),(100*(C2[0]-C2[1])/Math.abs(C2[1])).toFixed(2)+'%'],
 byRes:Object.fromEntries(Object.entries(byRes).map(([r,v])=>[r,Object.fromEntries(Object.entries(v).map(([a,b])=>[a,+b.toFixed(1)]))]))}));
