const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const Y='/tmp/t1791/y/';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);
const STAPLE=new Set(['food','fish','meat','cooked_food']);
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b)=>b>0?f(100*a/b,1)+' %':'—';
const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const sumFood=t=>{let s=0;if(t)for(const r in t)if(FOOD.has(r))s+=t[r];return s;};
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.6;}return g;};
const WHY=['자리','문턱','이익 문','팔 쪽 식량 없음','섰으나 20 % 밑','20 % 넘음','그 밖'];
function load(arm){const P=Y+arm+'.jsonl';return {L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse),DV:JSON.parse(fs.readFileSync(P+'.dv.json')),CW:JSON.parse(fs.readFileSync(P+'.cw.json')),RX:JSON.parse(fs.readFileSync(P+'.rx.json')),CL:JSON.parse(fs.readFileSync(P+'.cl.json')),YX:JSON.parse(fs.readFileSync(P+'.yx.json'))};}
function stat(arm,seed,yr){const X=load(arm),thin=thinOf(seed);const cw={};for(const r of X.CW)cw[r[0]+'|'+r[1]]=r;
 let fd=0;for(const n in X.YX){const x=X.YX[n][yr];if(x)fd+=(x.fd1||0)-(x.fd0||0);}
 const st=X.DV.filter(r=>r[4]>0);const hold=st.filter(r=>r[10]!=null&&r[10]>30);
 const B=WHY.map(()=>0);for(const r of hold){const x=cw[r[0]+'|'+r[1]];const n=r[2];const tag=x?x[9]:{};const fr=n>0?(sumFood(tag.vimp)+sumFood(tag.home))/n:0;let w;
  if(fr>=0.2)w=5;else if(x&&x[7].length)w=x[7].some(l=>FOOD.has(l[3])||FOOD.has(l[4]))?4:3;else if(!x)w=6;else if(x[4]==null)w=0;else if(x[4]==='nocand'||x[5]===0)w=1;else if(x[4]==='nobest'||x[4]==='opp')w=2;else w=6;B[w]++;}
 let fi=0,we=0;for(const r of X.RX){if(FOOD.has(r[2])&&r[3]==='imp')fi+=r[4];if(r[2]==='wood'&&r[3]==='exp')we+=r[4];}
 const set=X.CL.filter(r=>r[12]!=null);const lo=set.filter(r=>r[8]<0).length,lr=set.filter(r=>r[8]+r[9]<0).length,lm=set.filter(r=>r[8]+r[9]-(r[14]||0)<0).length;
 const td=X.CL.reduce((s,r)=>s+r[7],0);const births=X.DV.reduce((s,r)=>s+(r[3]||0),0);
 const yl=X.L.filter(l=>l.year!=null).pop();let p=0,q=0;for(const x of yl.vil){if(!thin[x[0]]||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}
 const ev=X.CL.reduce((s,r)=>s+r[5],0),evo=X.CL.reduce((s,r)=>s+r[6],0);
 const ret=X.CL.filter(r=>r[10]);const retFood=ret.filter(r=>FOOD.has(r[10])).length;
 return {fd,st:st.length,hold:hold.length,B,launch:X.CL.length,fi,we,set:set.length,lo,lr,lm,td,pop:yl.pop,births,thin:p/q,stand:yl.standRatio,ev,evo,retFood,ret:ret.length,unsettled:X.CL.length-set.length};}
const R={};let out='';
const ARMS=[['b','㉲ 부팅 365날','1'],['a','㉰ 부팅 365날','1']].concat(process.env.NOF?[]:[['f','뜬 세계(T1744 날 1,825) ㉲ 365날','6']]);
for(const [k,name,yr] of ARMS)for(const seed of ['1020','7']){const o=stat(k+seed+'off',seed,+yr),n=stat(k+seed+'on',seed,+yr);R[k+seed]={off:o,on:n};
 out+=`\n### ${name} · 시드 ${seed} — 끔 ↔ 켬(T1791_RET_EV=1)\n\n| 칸 | 끔 | 켬 |\n|---|---|---|\n`;
 const row=(t,fn)=>out+=`| ${t} | ${fn(o)} | ${fn(n)} |\n`;
 row('굶어 죽음(그 해)',x=>f(x.fd));row('굶는 사람 있는 마을-날',x=>f(x.st));row('그중 나무 > 땔감 30날치',x=>f(x.hold));
 for(let i=0;i<WHY.length;i++)row('　막는 까닭 · '+WHY[i],x=>`${f(x.B[i])} · ${pc(x.B[i],x.hold)}`);
 row('떠난 원정 수',x=>f(x.launch));row('　받아 올 짐이 먹을 것인 원정',x=>`${f(x.retFood)} · ${pc(x.retFood,x.ret)}`);
 row('식량 들여옴 합',x=>f(x.fi));row('나무 내보냄 합',x=>f(x.we));
 row('정산된 원정 가운데 실제 이익 < 0 · 나감만',x=>`${f(x.lo)} · ${pc(x.lo,x.set)}`);row('　나감 + 귀환',x=>`${f(x.lr)} · ${pc(x.lr,x.set)}`);row('　나감 + 귀환 − 품(가장 싼 생산자 하루 값 × 오간 날)',x=>`${f(x.lm)} · ${pc(x.lm,x.set)}`);
 row('교역 나간 사람-날',x=>f(x.td));row('사람(그 해 끝)',x=>f(x.pop));row('출생',x=>f(x.births));row('얇은 숲(해 끝 · 얇은 마을 S0 가중)',x=>f(x.thin,2));row('세계 숲 서 있는 몫',x=>f(x.stand,3));
}
fs.writeFileSync('/tmp/t1791/an/an91.md',out);fs.writeFileSync('/tmp/t1791/an/an91.res.json',JSON.stringify(R));console.log(out);
