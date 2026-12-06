// T1762 — 숲 묶음 ㉰ / ㉱ 끔(T1755 r 판) ↔ + T659(f) ↔ + T1725(g) · 얇은 숲 · 세계 · 일곱 마을
const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;const V=require('/home/user/Mini/sim/economy-sim-v2.js');
const cold=d=>V.coldStressOfNight(V.temperatureAt(d+1,null,0)-V.CLIMATE.diurnalAmp);
const SEV=['어촌6','어촌13','어촌8','어촌15','어촌16','농촌19','농촌4'];
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b,d=1)=>b>0?f(a/b*100,d)+' %':'—';const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const ARMS=(process.env.ARMS||'r:mat,r:val,f:mat,f:val').split(',');const NAME={'r:mat':'㉰','r:val':'㉱','f:mat':'㉰ + T659','f:val':'㉱ + T659','g:mat':'㉰ + T1725','g:val':'㉱ + T1725'};
const dirOf=p=>p==='r'?'/tmp/t1755/y':'/tmp/t1762/y';
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();const g={};for(const x of y.vil){if(!(x[1]>0)||x[7]==null)continue;g[x[0]]=x[7]<0.4?'thin':'other';}return g;};
let out='';const RES={};
for(const seed of ['1020','7']){const grp=thinOf(seed);const A={};
 for(const k of ARMS){const [p,a]=k.split(':');const P=`${dirOf(p)}/${p}${seed}${a}.jsonl`;const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);
  A[k]={L:L.slice(-10),YX:JSON.parse(fs.readFileSync(P+'.yx.json')),YS:JSON.parse(fs.readFileSync(P+'.ys.json')),D:JSON.parse(fs.readFileSync(P+'.daily.json'))};}
 const yr=(k,y,G)=>{const o={shNC:0,nc:0,shC:0,c:0,L:0,fd:0,pop:0,end:null};for(const n in A[k].YX){if(!G(n))continue;const x=A[k].YX[n][y];if(!x)continue;for(const q of ['shNC','nc','shC','c','L'])o[q]+=x[q];o.fd+=(x.fd1||0)-(x.fd0||0);}
  const l=A[k].L.find(z=>z.year===y);let p=0,q=0;if(l){for(const x of l.vil){if(!G(x[0])||x[7]==null)continue;p+=x[7]*F[x[0]].S0;q+=F[x[0]].S0;}o.pop=l.vil.filter(z=>G(z[0])).reduce((t,z)=>t+z[1],0);}o.end=q?p/q:null;return o;};
 const Gt=n=>grp[n]==='thin',Gw=n=>F[n]&&F[n].S0>0;
 out+=`\n### 시드 ${seed} — 켠 뒤 해마다 (${ARMS.map(k=>NAME[k]).join(' / ')})\n\n| 켠 뒤 해 | 얇은 숲 해 끝 몫 | 얇은 마을 추위 없는 날 모자람 | 세계 추위 없는 날 모자람 | 세계 추위 있는 날 모자람 | 세계 사람 | 세계 굶어 죽음 | 세계 나무 일 명-날/날 |\n|---|---|---|---|---|---|---|---|\n`;
 const R={};for(const k of ARMS)R[k]={fd:0};
 for(let y=6;y<=15;y++){const t=ARMS.map(k=>yr(k,y,Gt)),w=ARMS.map(k=>yr(k,y,Gw));ARMS.forEach((k,i)=>{R[k].fd+=w[i].fd;if(y===15){R[k].thin=t[i].end;R[k].shNCt=t[i].shNC/t[i].nc;R[k].shNC=w[i].shNC/w[i].nc;R[k].pop=w[i].pop;}});
  const J=(a,fn)=>a.map(fn).join(' / ');
  out+=`| ${y-5} | ${J(t,o=>f(o.end,2))} | ${J(t,o=>pc(o.shNC,o.nc))} | ${J(w,o=>pc(o.shNC,o.nc))} | ${J(w,o=>pc(o.shC,o.c))} | ${J(w,o=>f(o.pop))} | ${J(w,o=>f(o.fd))} | ${J(w,o=>f(o.L/365,1))} |\n`;}
 // 일곱 마을
 out+=`\n**일곱 마을 · 켠 뒤 해 6 ~ 10(세계 해 11 ~ 15) — ${ARMS.map(k=>NAME[k]).join(' / ')}**\n\n| 칸 | ${ARMS.map(k=>NAME[k]).join(' | ')} |\n|---|${ARMS.map(()=>'---').join('|')}|\n`;
 const S={};for(const k of ARMS){let imp=0,exp=0,use=0,imp15=0,exp15=0;for(const n of SEV)for(let y=11;y<=15;y++){const s=A[k].YS[n][y];imp+=s.imp*3;exp+=s.exp*3;use+=(s.fuel+s.house+s.build+s.smelt+s.kiln+s.bow)*3;if(y===15){imp15+=s.imp*3;exp15+=s.exp*3;}}
  const rows=A[k].D.filter(r=>SEV.includes(r[1])&&r[2]>0&&cold(r[0])===0);const sh=rows.filter(r=>r[30]!=null&&r[30]<0.9995);
  const gd=[],rt=[],tgd=[],flow=[],subsd=[];let sapC=0,sapN=0;
  for(const r of rows){const fc=r[31],tw=r[32],p=r[24];if(fc&&fc[0]>0)gd.push(fc[4]/fc[0]);if(r[33]!=null)rt.push(r[33]);if(tw&&fc&&fc[0]>0){tgd.push(tw[7]/fc[0]);flow.push(tw[3]/fc[0]);subsd.push(tw[0]*tw[1]/fc[0]);}
   if(p&&p[14]!=null){sapN++;const dc=p[13],stn=Math.max(0,p[4]);if(p[14]<Math.min(dc==null?Infinity:dc,stn)-1e-9)sapC++;}}
  S[k]={imp,exp,use,imp15,exp15,n:rows.length,sh:sh.length,gd:med(gd),rt:med(rt),tgd:med(tgd),flow:med(flow),subsd:med(subsd),sap:sapN?sapC/sapN:null};}
 const row=(lab,fn)=>{out+=`| ${lab} | ${ARMS.map(k=>fn(S[k],k)).join(' | ')} |\n`;};
 row('들여온 나무 다섯 해 kg',s=>f(s.imp));row('내보낸 나무 다섯 해 kg',s=>f(s.exp));row('내보낸 나무 열째 해 kg',s=>f(s.exp15));row('들여온 ÷ 쓴 · (들여온 − 내보낸) ÷ 쓴',s=>pc(s.imp,s.use,0)+' · '+pc(s.imp-s.exp,s.use,0));
 row('추위 없는 날 모자란 날',s=>`${s.sh} / ${s.n} (${pc(s.sh,s.n)})`);row('추위 없는 날 곳간 나무(땔감 앞) 가운데 · 땔감 바람 날치',s=>f(s.gd,2));
 row('추위 없는 날 값 비 가운데',s=>f(s.rt,2));row('값 목표 가운데 · 땔감 바람 날치',s=>f(s.tgd,1));row('  그중 생존 몫 항(subs × 30 · T1725 는 바람 × 30)',s=>f(s.subsd,1));row('  그중 흐름 항(flowT)',s=>f(s.flow,1));
 row('어린나무 값 상한이 닫은 날 몫(상한 < 하루 양 · 서 있는 그루)',s=>s.sap==null?'—':pc(s.sap,1));
 RES[seed]={R,S};}
console.log(out);fs.writeFileSync('/tmp/t1762/an/an62.res.json',JSON.stringify(RES));
