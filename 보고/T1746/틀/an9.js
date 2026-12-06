const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.4?'thin':x[7]<0.6?'mid':'ample';}return g;};
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});const pc=(a,b,d=1)=>b>0?f(a/b*100,d)+' %':'—';
const R=19.5/6.9;let out='';const SUM={};
for(const seed of ['1020','7']){const grp=thinOf(seed);const ARMS=['mat','val'];const A={};
 for(const a of ARMS){const P=`/tmp/t1746/y/d${seed}${a}.jsonl`;if(!fs.existsSync(P+'.yx.json'))continue;A[a]={L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse),YX:JSON.parse(fs.readFileSync(P+'.yx.json')),YS:JSON.parse(fs.readFileSync(P+'.ys.json')),CV:JSON.parse(fs.readFileSync(P+'.cv.json'))};}
 if(Object.keys(A).length<2)continue;
 for(const g of ['thin','world']){const G=(n)=>g==='world'?(F[n]&&F[n].S0>0):grp[n]===g;const nG=Object.values(grp).filter(x=>x==='thin').length;
  const yr=(a,y)=>{const o={vd:0,pd:0,shNC:0,nc:0,shC:0,c:0,L:0,stump:0,S0d:0,sap:0,sapCut:0,matCut:0,fd:0,pop:0,end:null};for(const n in A[a].YX){if(!G(n))continue;const x=A[a].YX[n][y];if(!x)continue;for(const k of ['vd','pd','shNC','nc','shC','c','L','stump','S0d','sap','sapCut','matCut'])o[k]+=x[k];o.fd+=(x.fd1||0)-(x.fd0||0);}
   const l=A[a].L.find(z=>z.year===y);let p=0,q=0;if(l){for(const x of l.vil){if(!G(x[0])||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}o.pop=l.vil.filter(z=>G(z[0])).reduce((t,z)=>t+z[1],0);}o.end=q?p/q:null;return o;};
  out+=`\n### ${seed} ${g==='thin'?'얇은 '+nG:'세계'} — 켠 뒤 해마다 (㉰ / ㉱)\n\n| 켠 뒤 해 | 해 끝 숲 몫 | 서 있는 몫 | 어린나무 몫 | 벤 그루의 어린나무 몫 | 모자란 마을-날 추위 0 | 추위 있음 | 사람 | 굶어 죽음 | 나무 일 명-날/날 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  const ends={mat:[],val:[]};let fdT={mat:0,val:0};
  for(let y=6;y<=15;y++){const r=ARMS.map(a=>yr(a,y));const J=(fn)=>r.map(fn).join(' / ');ARMS.forEach((a,i)=>{ends[a].push(r[i].end);fdT[a]+=r[i].fd;});
   out+=`| ${y-5} | ${J(o=>f(o.end,2))} | ${J(o=>f(1-o.stump/o.S0d,2))} | ${J(o=>f(o.sap/o.S0d,2))} | ${J(o=>pc(o.sapCut,o.sapCut+o.matCut,0))} | ${J(o=>pc(o.shNC,o.nc))} | ${J(o=>pc(o.shC,o.c))} | ${J(o=>f(o.pop))} | ${J(o=>f(o.fd))} | ${J(o=>f(o.L/365,1))} |\n`;}
  const stood=(e)=>{for(let i=1;i+1<e.length;i++){if(Math.abs(e[i]-e[i-1])<=0.01&&Math.abs(e[i+1]-e[i])<=0.01)return i;}return null;};
  const st=ARMS.map(a=>stood(ends[a]));
  out+=`\n숲이 선 해(해 끝 숲 몫이 두 해 내리 ±0.01 안 · 켠 뒤 몇째 해부터): ${st.map(x=>x==null?'안 섬':'해 '+x).join(' / ')} · 켠 뒤 굶어 죽음 합 ${f(fdT.mat)} / ${f(fdT.val)}\n`;
  if(g==='thin'){const med=(a,ix)=>{const z=A[a].CV.filter(r=>grp[r[1]]==='thin'&&r[ix]!=null).map(r=>r[ix]).sort((p,q)=>p-q);return z.length?z[Math.floor(z.length/2)]:null;};
   const below=(a)=>{let s=0,t=0;for(const r of A[a].CV){if(grp[r[1]]!=='thin'||r[4]==null)continue;t+=r[2];if(r[4]<R)s+=r[2];}return t?s/t:null;};
   out+=`켠 뒤 열째 해 얇은 마을 벤 날 나무 값 ÷ 바탕 가운데(그날 값): ${f(med('mat',4),2)} / ${f(med('val',4),2)} · 어린나무 kg 중 값 비 R* 밑에서 베인 몫 ${f(below('mat')*100,1)} % / ${f(below('val')*100,1)} % · 어린나무 kg 합 ${ARMS.map(a=>f(A[a].CV.filter(r=>grp[r[1]]==='thin').reduce((t,r)=>t+r[2],0))).join(' / ')}\n`;}
  SUM[seed+g]={ends,st,fdT};}}
console.log(out);
