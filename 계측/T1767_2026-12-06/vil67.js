// T1767 ① — 1020 끔 날 301 ~ 400 굶은 마을마다 끔 ↔ 켬(T1757 원자료 · 새 판 0)
const fs=require('fs'), E=require('/home/user/wt-farm/sim/economy-sim');
const isFood=r=>E.t1113IsFood(null,r)||/fish|meat|grain|bean|millet|rice|wheat|barley|soy|corn|potato|sorghum|adlay|perilla|gourd|red_bean|cooked/.test(r);
const L=a=>JSON.parse(fs.readFileSync(`/home/user/t1757/${a}.obs.json`));
const A=L('off400'),B=L('on400');
const FOODJ=['farmer','fisher','forager','hunter'];
const meta=A.meta; const vi={}; (A.names||[]).forEach((n,i)=>vi[n]=i);
function row(O,v){const G=O.ledger[v]; if(!G) return null; const blk=G.blk;
 const jobs=(lo,hi)=>{const J={};for(let b=lo;b<=hi;b++){const x=blk[b];if(!x)continue;for(const k in x.jobs)J[k]=(J[k]||0)+x.jobs[k];}return J;};
 const J=jobs(4,7); const days=200; const fj=FOODJ.reduce((n,k)=>n+(J[k]||0),0)/days, mj=(J.miner||0)/days, all=Object.values(J).reduce((a,b)=>a+b,0)/days;
 let food=0; for(let b=4;b<=7;b++){const p=(blk[b]||{}).prod||{}; for(const k in p) if(isFood(k)) food+=p[k];}
 let imp=0,expOre=0,expBz=0,impMetal=0; for(const r of O.tlog){const d=r[0]; if(d<201) continue; const [_,from,to,sr,sa,,bk,rb,bo]=r;
  const inTo=[[sr,sa],...(bk||[])], back=[...(rb||[]),...(bo?[bo]:[])];
  const add=(arr,sign,who)=>{for(const [res,amt] of arr){ if(!res) continue; if(who===v){ if(sign>0&&isFood(res)) imp+=amt; if(sign<0&&/^ore_/.test(res)) expOre+=amt; if(sign<0&&/bronze|copper|^tin$/.test(res)) expBz+=amt; if(sign>0&&/bronze|copper|^tin$|ore_/.test(res)) impMetal+=amt;}}};
  add(inTo,+1,to); add(inTo,-1,from); add(back,+1,from); add(back,-1,to);}
 const fd=(d)=>G.fd[d]!=null?G.fd[d]:null; const st=(fd(400)||0)-(fd(300)||0);
 const fds=(blk[5]||{}).foodDaySum/50; let born=0; for(let b=0;b<=5;b++) born+=(blk[b]||{}).born||0;
 let tool=0,weap=0; for(let b=4;b<=7;b++){const p=(blk[b]||{}).prod||{}; tool+=p.tool||0; weap+=p.weapon||0;}
 const sn=O.snaps.find(s=>s[0]===400), sn2=O.snaps.find(s=>s[0]===200), i=vi[v]; const bzW=sn&&i!=null?sn[1][i][6]-(sn2?sn2[1][i][6]:0):null;
 return {pop:[G.pop[200],G.pop[300],G.pop[400]],st,fj,mj,oj:all-fj-mj,food,imp,expOre,expBz,impMetal,fds,born,tool,weap,bzW};}
const vs=Object.keys(A.ledger).map(v=>[v,row(A,v).st]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
const tot=vs.reduce((n,x)=>n+x[1],0); const top5=vs.slice(0,5).reduce((n,x)=>n+x[1],0);
const ml=(v)=>{const i=vi[v]; const m=(meta.oreMix&&meta.oreMix[i])||{}; return ((m.tin||0)>0||(m.copper||0)>0)?'금속':'';};
const f=x=>x==null?'-':(Math.round(x*10)/10).toLocaleString('en-US');
console.log(`끔 날 301 ~ 400 굶어 죽음(_fdDeadTot) 합 ${tot} · 마을 ${vs.length} · 위 다섯 ${top5} (${(100*top5/tot).toFixed(1)} %)`);
console.log('| 마을 | 땅 | 사람 200 · 300 · 400 | 굶어 죽음 301–400 | 식량 일꾼 · 광부 · 그 밖(201–400 날 평균) | 거둔 먹을 것 201–400 | 들여온 먹을 것 | 내보낸 원석 · 구리/주석/청동 | 들여온 금속 | 도구 · 무기 만든 201–400 | 청동 날붙이 201–400 | 곳간 날치(251–300 평균) | 출생 1–300 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const [v] of vs){const a=row(A,v),b=row(B,v);const P=(x,y)=>`${x} ↔ ${y}`;
 console.log(`| ${v} | ${ml(v)} | ${a.pop.join(' · ')} ↔ ${b.pop.join(' · ')} | ${P(a.st,b.st)} | ${f(a.fj)} · ${f(a.mj)} · ${f(a.oj)} ↔ ${f(b.fj)} · ${f(b.mj)} · ${f(b.oj)} | ${P(f(a.food),f(b.food))} | ${P(f(a.imp),f(b.imp))} | ${f(a.expOre)} · ${f(a.expBz)} ↔ ${f(b.expOre)} · ${f(b.expBz)} | ${P(f(a.impMetal),f(b.impMetal))} | ${f(a.tool)} · ${f(a.weap)} ↔ ${f(b.tool)} · ${f(b.weap)} | ${P(f(a.bzW),f(b.bzW))} | ${P(f(a.fds),f(b.fds))} | ${P(a.born,b.born)} |`);}
// 금속 땅 마을과 그 밖
let metal=[0,0],other=[0,0]; for(const v of Object.keys(A.ledger)){const a=row(A,v),b=row(B,v); const g=ml(v)?metal:other; g[0]+=a.st; g[1]+=b.st;}
console.log('날 301–400 굶어 죽음 금속 땅 마을',metal.join(' ↔ '),'· 그 밖',other.join(' ↔ '));
