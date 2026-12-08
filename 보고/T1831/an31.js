// T1831 표 · 덧붙임
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==='clothes'?'옷':r==='wood'?'나무':r==='stone'?'돌':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':'그 밖';const G=['옷','나무','돌','먹을 것','도구','그 밖'];
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
function trade(P){const CL=J(P+'.cl.json');if(!CL)return null;const HD=J(P+'.hd.json')||{};const RX=J(P+'.rx.json')||[];const S={};
 for(let y=1;y<=10;y++)S[y]={n:0,amt:0,by:{},bail:0,bailH:0,bailR:0,bailBy:{},dOut:0,dRet:0,rOut:0,rRet:0,nSet:0,clExp:0,clBack:0,hasB:false};
 for(const r of CL){const y=yD(r[0]);const s=S[y];s.n++;s.amt+=r[4];const g=grp(r[3]);s.by[g]=(s.by[g]||0)+1;s.dOut+=r[6];s.dRet+=r[5]-r[6];if(r[8]!=null){s.rOut+=r[8];s.rRet+=r[9]||0;s.nSet++;}
  if(r.length>19){s.hasB=true;if(r[19]>0){s.bail++;if(r[19]===1)s.bailH++;else s.bailR++;s.bailBy[g]=(s.bailBy[g]||0)+1;}}}
 for(const r of RX)if(r[2]==='clothes'&&r[3]==='exp')S[yD(r[0])].clExp+=r[4];
 for(let y=1;y<=10;y++){const h=HD[y]||{};for(const k in h){const p=k.split('|');if(p[0]==='clothes'&&p[4]==='1')S[y].clBack+=h[k];}}
 return S;}
const RUNS=[['1020','바탕(켬 + 팔 + 문)','/tmp/t1828/y/g1020armD.jsonl','/tmp/t1831/y/k1020base.jsonl'],['1020','+ 나가는 다리 적분','/tmp/t1831/y/k1020out.jsonl',null],['7','바탕(켬 + 팔 + 문)','/tmp/t1828/y/g7armD.jsonl','/tmp/t1831/y/k7base.jsonl'],['7','+ 나가는 다리 적분','/tmp/t1831/y/k7out.jsonl',null]];
let out=`### 교역 표(해 1 · 5 · 10)\n\n| 시드 | 판 | 해 | 온 원정 | 첫 화물 옷 · 나무 · 돌 · 먹을 것 · 도구 · 그 밖 | 실어 낸 양 | 못 팔고 되돌아옴(집으로 · 다른 마을로) | 되돌아옴 옷 · 나무 · 돌 · 먹을 것 · 도구 | 나간 옷 · 되돌아온 옷(몫) | 떠날 때 값 합 나간 다리 · 받아 올 다리 | 정산 값 합 나간 다리 · 받아 온 다리(정산된 원정) |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
const T={};
for(const [seed,lab,P,PB] of RUNS){const S=trade(P);if(!S){out+=`| ${seed} | ${lab} | (판 도는 중) |\n`;continue;}const SB=PB?trade(PB):null;T[seed+lab]=S;
 for(const y of [1,5,10]){const s=S[y];if(!s.n)continue;const b=(s.hasB?s:(SB&&SB[y]&&SB[y].n?SB[y]:null));
  out+=`| ${seed} | ${lab} | ${y} | ${f(s.n)} | ${G.map(g=>f(s.by[g]||0)).join(' · ')} | ${f(s.amt)} | ${b?f(b.bail)+' ('+f(b.bailH)+' · '+f(b.bailR)+')'+(b===s?'':' ※'):'—'} | ${b?G.slice(0,5).map(g=>f(b.bailBy[g]||0)).join(' · '):'—'} | ${f(s.clExp)} · ${f(s.clBack)} (${f(s.clExp>0?100*s.clBack/s.clExp:null,1)} %) | ${f(s.dOut)} · ${f(s.dRet)} | ${f(s.rOut)} · ${f(s.rRet)} (${f(s.nSet)}) |\n`;}}
out+=`\n※ 바탕 열 해 판(T1828)엔 되돌아옴 칸이 없어 같은 팔을 다섯 해 다시 돈 판(해 1 · 5)의 값.\n`;
// 몰려감 덧붙임
for(const [seed,P] of [['1020','/tmp/t1831/y/k1020base.jsonl'],['7','/tmp/t1831/y/k7base.jsonl'],['1020 팔','/tmp/t1831/y/k1020out.jsonl']]){const CL=J(P+'.cl.json');if(!CL)continue;
 out+=`\n### 몰려감 — ${seed}(해 1 ~ 5 · 옷 · 돌 · 나무 원정)\n\n| 품목 | 떠날 때 같은 곳 · 같은 품목 길 위 원정 | 원정 수 | 되돌아온 몫 | 그 가운데 제 마을 것 있음 | 떠날 때 받는 곳간 ÷ 목표 가운데 | 닿을 때 가운데 |\n|---|---|---|---|---|---|---|\n`;
 const sum={};
 for(const res of ['clothes','stone','wood']){const rows=CL.filter(r=>r[3]===res&&r.length>19&&yD(r[0])<=5);
  for(const k of [0,1,2,3]){const a=rows.filter(r=>{const c=r[15]+r[16];return k<3?c===k:c>=3;});if(!a.length)continue;const b=a.filter(r=>r[19]>0);
   out+=`| ${res} | ${k<3?k:'3 위'} | ${f(a.length)} | ${f(100*b.length/a.length,1)} % | ${f(a.filter(r=>r[15]>0).length)} | ${f(med(a.map(r=>r[17])),2)} | ${f(med(a.map(r=>r[18])),2)} |\n`;
   const s=sum[res]||(sum[res]={n:0,b:0,b0:0});s.n+=a.length;s.b+=b.length;if(k===0)s.b0+=b.length;}}
 out+='\n'+Object.entries(sum).map(([r,s])=>`${r}: 되돌아옴 ${f(s.b)} / ${f(s.n)} · 길 위 0 일 때 되돌아옴 ${f(s.b0)}(${f(s.b?100*s.b0/s.b:null,1)} %) · 길 위 ≥ 1 ${f(s.b-s.b0)}(${f(s.b?100*(s.b-s.b0)/s.b:null,1)} %)`).join('\n')+'\n';}
fs.writeFileSync('/tmp/t1831/an31.md',out);console.log(out);
