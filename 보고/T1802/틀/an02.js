// T1802 해 표 · 마을 줄 · 덧붙임(받아 온 짐) — 뜬 세계 ㉲ 날 1,825 → 5,475 · 끔 ↔ 켬(T1794_RETURN_VALUE=1)
const fs=require('fs');const F=require('/tmp/t1802wt/sim/t1650-forest.json').villages;const Y=process.env.Y||'/tmp/t1802/y/';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);
const TOOL=new Set(['tool','bronze_tool','iron_tool','clothes']);
const grp=r=>FOOD.has(r)?'먹을 것':r==='wood'?'나무':r==='stone'?'돌':TOOL.has(r)?'도구':'그 밖';const G=['먹을 것','나무','돌','도구','그 밖'];
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b)=>b>0?f(100*a/b,1)+' %':'—';
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;if(x[7]<0.6)g[x[0]]=1;}return g;};
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));   // DV · CW 날 D(절대) — 날 1,825 ~ 2,189 = 해 1(T1794 끔 판 DV 와 맞춤) · CL 날 = econ 날 = D+1 · RX 날 = __DAY = D
function load(arm){const P=Y+arm+'.jsonl';const J=x=>JSON.parse(fs.readFileSync(P+x));return {L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse),DV:J('.dv.json'),CW:J('.cw.json'),RX:J('.rx.json'),CL:J('.cl.json'),YX:J('.yx.json'),YS:J('.ys.json')};}
function stats(arm,seed){const X=load(arm),thin=thinOf(seed);const S=[];for(let y=1;y<=10;y++)S[y]={fd:0,pop:null,short:0,st:0,hold:0,launch:0,we:0,fi:0,set:0,lm:0,td:0,pd:0,cut:0,rg:0,thin:null,stand:null,home:{},homeSt:{},homeStN:0};
 for(const n in X.YX)for(let y=1;y<=10;y++){const x=X.YX[n][5+y];if(x&&x.fd1!=null)S[y].fd+=(x.fd1||0)-(x.fd0||0);}
 for(const n in X.YS)for(let y=1;y<=10;y++){const x=X.YS[n][5+y];if(x){S[y].cut+=x.cutT||0;S[y].rg+=x.rgT||0;}}
 const stK=new Set();for(const r of X.DV){const y=yD(r[0]);S[y].pd+=r[2];if(r[12]!=null&&r[12]<0.999)S[y].short++;if(r[4]>0){S[y].st++;stK.add(r[0]+'|'+r[1]);if(r[10]!=null&&r[10]>30)S[y].hold++;}}
 for(const r of X.RX){const y=yD(r[0]);if(FOOD.has(r[2])&&r[3]==='imp')S[y].fi+=r[4];}   // RX 날 = 관찰기 __DAY(하루 늦음 · 절대)
 for(const r of X.CL){const y=yD(r[0]-1);S[y].launch++;S[y].td+=r[7];if(r[12]!=null){S[y].set++;if(r[8]+r[9]-(r[14]||0)<0)S[y].lm++;}}
 for(const r of X.CW){const y=yD(r[0]);const h=(r[9]||{}).home;if(!h)continue;const st=stK.has(r[0]+'|'+r[1]);for(const res in h){const g=grp(res);S[y].home[g]=(S[y].home[g]||0)+h[res];if(st){S[y].homeSt[g]=(S[y].homeSt[g]||0)+h[res];}}}
 const YL=X.L.filter(l=>l.year!=null);for(let y=1;y<=10;y++){const yl=YL.find(l=>l.year===5+y);if(!yl)continue;S[y].pop=yl.pop;S[y].stand=yl.standRatio;let p=0,q=0;for(const x of yl.vil){if(!thin[x[0]]||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}S[y].thin=q?p/q:null;S[y].vil=yl.vil;S[y].we=yl.vil.reduce((s,x)=>s+(x[6]||0),0);}   // 나무 내보냄 = 마을 해 줄 exp 합
 const vd={};for(const n in X.YX){let fd=0;for(let y=1;y<=10;y++){const x=X.YX[n][5+y];if(x&&x.fd1!=null)fd+=x.fd1-x.fd0;}(vd[n]||(vd[n]={})).fd=fd;}
 return {S,vd};}
const tag=process.argv[2]||'';let out='';const RES={};
for(const seed of ['1020','7']){let o,n;try{o=stats('f'+seed+'off'+tag,seed);n=stats('f'+seed+'on'+tag,seed);}catch(e){out+=`\n(시드 ${seed} 판 없음: ${e.message})\n`;continue;}RES[seed]={o:o.S,n:n.S};
 out+=`\n### 시드 ${seed} — 해 표(끔 / 켬)\n\n| 해 | 굶어 죽음 | 사람(해 끝) | 땔감 모자란 마을-날 | 나무 쥔 채 굶는 마을-날 | 원정 수 | 나무 내보냄 | 먹을 것 들여옴 | 손해 원정 몫 | 상인 사람-날 몫 | 벤 그루 | 다시 선 그루 | 얇은 숲 몫 | 세계 서 있는 몫 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
 const c=(a,b,fn)=>`${fn(a)} / ${fn(b)}`;
 for(let y=1;y<=10;y++){const a=o.S[y],b=n.S[y];if(a.pop==null&&b.pop==null)continue;
  out+=`| ${y} | ${c(a,b,x=>f(x.fd))} | ${c(a,b,x=>f(x.pop))} | ${c(a,b,x=>f(x.short))} | ${c(a,b,x=>f(x.hold))} | ${c(a,b,x=>f(x.launch))} | ${c(a,b,x=>f(x.we))} | ${c(a,b,x=>f(x.fi))} | ${c(a,b,x=>pc(x.lm,x.set))} | ${c(a,b,x=>pc(x.td,x.pd))} | ${c(a,b,x=>f(x.cut))} | ${c(a,b,x=>f(x.rg))} | ${c(a,b,x=>f(x.thin,3))} | ${c(a,b,x=>f(x.stand,3))} |\n`;}
 // 마을 줄: 열째 해 끝 켬 서 있는 몫이 끔보다 가장 많이 낮은 다섯
 const last=y=>{for(let k=10;k>=1;k--)if(y[k].vil)return k;return null;};const ko=last(o.S),kn=last(n.S),k=Math.min(ko||0,kn||0);
 if(k){const vo=Object.fromEntries(o.S[k].vil.map(x=>[x[0],x])),vn=Object.fromEntries(n.S[k].vil.map(x=>[x[0],x]));
  const L=Object.keys(vo).filter(m=>vo[m][7]!=null&&vn[m]&&vn[m][7]!=null).map(m=>[m,vo[m][7],vn[m][7]]).sort((p,q)=>(p[2]-p[1])-(q[2]-q[1])).slice(0,5);
  out+=`\n마을 줄(해 ${k} 끝 · 켬이 끔보다 가장 많이 깎인 다섯 · 끔 / 켬)\n\n| 마을 | 서 있는 몫 | 해 ${k} 나무 내보냄 | 열 해 굶어 죽음 |\n|---|---|---|---|\n`;
  for(const [m,a,b] of L)out+=`| ${m} | ${f(a,3)} / ${f(b,3)} | ${f(vo[m][6])} / ${f(vn[m][6])} | ${f(o.vd[m]&&o.vd[m].fd)} / ${f(n.vd[m]&&n.vd[m].fd)} |\n`;}
 // 덧붙임
 out+=`\n덧붙임 — 받아 온 짐(제 캐러밴 귀환 · 재화 묶음별 양 · 몫 · 끔 / 켬)\n\n| 해 | ${G.join(' | ')} | 굶는 마을-날이 받아 온 짐(먹을 것 몫) |\n|---|${G.map(()=>'---|').join('')}---|\n`;
 for(const y of [1,10]){const a=o.S[y],b=n.S[y];const ta=G.reduce((s,g)=>s+(a.home[g]||0),0),tb=G.reduce((s,g)=>s+(b.home[g]||0),0);
  const sa=G.reduce((s,g)=>s+(a.homeSt[g]||0),0),sb=G.reduce((s,g)=>s+(b.homeSt[g]||0),0);
  out+=`| ${y} | ${G.map(g=>`${f(a.home[g]||0)} (${pc(a.home[g]||0,ta)}) / ${f(b.home[g]||0)} (${pc(b.home[g]||0,tb)})`).join(' | ')} | ${f(sa)} (${pc(a.homeSt['먹을 것']||0,sa)}) / ${f(sb)} (${pc(b.homeSt['먹을 것']||0,sb)}) |\n`;}
}
fs.writeFileSync('/tmp/t1802/an02'+tag+'.md',out);fs.writeFileSync('/tmp/t1802/an02'+tag+'.json',JSON.stringify(RES));console.log(out);
