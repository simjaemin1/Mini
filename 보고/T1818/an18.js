// T1818 표 2 · 표 3
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':r==='clothes'?'옷':r==='wood'?'나무':'그 밖';const G=['먹을 것','도구','옷','나무','그 밖'];
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;
const qt=(a,q)=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[Math.min(a.length-1,Math.floor(q*a.length))]:null;};
function stats(P,tyP){const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const YL={};for(const l of L)if(l.year!=null)YL[l.year-5]=l;
 const done=fs.existsSync(P.replace('.jsonl','.done'))?fs.readFileSync(P.replace('.jsonl','.done'),'utf8').match(/(\d+)s/):null;
 const S={};for(let y=1;y<=10;y++)S[y]={fd:0,launch:0,cl:0,tl:0,we:0,home:{},sap:0,mat:0,sap5:0,mat5:0,sap13:0,mat13:0,short:0,zp:[],worn:null,homeC:0};
 const YX=J(P+'.yx.json');for(const n in YX)for(let y=1;y<=10;y++){const x=YX[n][5+y];if(!x)continue;if(x.fd1!=null)S[y].fd+=x.fd1-x.fd0;S[y].sap+=x.sapCut||0;S[y].mat+=x.matCut||0;if(n==='농촌5'){S[y].sap5+=x.sapCut||0;S[y].mat5+=x.matCut||0;}if(n==='어촌13'){S[y].sap13+=x.sapCut||0;S[y].mat13+=x.matCut||0;}}
 for(const r of J(P+'.cl.json'))S[yD(r[0]-1)].launch++;
 for(const r of J(P+'.rx.json')){if(r[3]!=='exp')continue;const y=yD(r[0]);if(r[2]==='clothes')S[y].cl+=r[4];else if(TOOL.has(r[2]))S[y].tl+=r[4];}
 for(const r of J(P+'.cw.json')){const h=(r[9]||{}).home;if(!h)continue;const y=yD(r[0]);for(const k in h){const g=grp(k);S[y].home[g]=(S[y].home[g]||0)+h[k];if(k==='clothes')S[y].homeC+=h[k];}}
 const Z={};for(let y=1;y<=10;y++){if(!YL[y])continue;Z[y]=new Set(YL[y].vil.filter(x=>x[7]!=null&&x[7]<0.1).map(x=>x[0]));S[y].pop=YL[y].pop;S[y].stand=YL[y].standRatio;S[y].we=YL[y].vil.reduce((s,x)=>s+(x[6]||0),0);S[y].nz=Z[y].size;S[y].pz=YL[y].vil.filter(x=>Z[y].has(x[0])).reduce((s,x)=>s+x[1],0)/YL[y].pop;}
 const zp={};for(const r of J(P+'.dv.json')){const y=yD(r[0]);if(r[2]>0&&r[12]!=null&&r[12]<1)S[y].short++;if(Z[y]&&Z[y].has(r[1])&&r[15]!=null){const o=zp[y]||(zp[y]=[0,0]);o[0]+=r[15];o[1]++;}}
 for(const y in zp)S[y].zpr=zp[y][0]/zp[y][1];
 const TY=tyP&&J(tyP);if(TY)for(let y=1;y<=10;y++){S[y].worn=TY.filter(r=>r[0]===y).reduce((s,r)=>s+r[10],0);}
 return {S,min:done?(+done[1]/60):null};}
const RUNS=[['1020','끔','/tmp/t1802/y/f1020off.jsonl','/tmp/t1809/y/g1020off.jsonl.ty.json'],['1020','켬','/tmp/t1818/y/h1020on.jsonl','/tmp/t1818/y/h1020on.jsonl.ty.json'],['1020','켬 + 팔','/tmp/t1818/y/h1020arm.jsonl','/tmp/t1818/y/h1020arm.jsonl.ty.json'],
 ['7','끔','/tmp/t1802/y/f7off.jsonl',null],['7','켬','/tmp/t1802/y/f7on.jsonl',null],['7','켬 + 팔','/tmp/t1818/y/h7arm.jsonl','/tmp/t1818/y/h7arm.jsonl.ty.json']];
let out='';const R={};
out+=`\n### 표 3 — 끔 / 켬 / 켬 + 팔(T1818_RET_HOME_IMPACT=1)\n\n| 시드 | 판 | 해 | 사람 | 굶어 죽음 | 원정 수 | 옷 오감 | 도구 오감 | 닳은 옷 ÷ 받아 온 옷 | 나무 내보냄 | 받아 온 짐 먹을 것 · 도구 · 옷 · 나무 · 그 밖 | 숲 0 마을 · 사람 몫 | 어린나무 벰 / 큰 나무 벰 세계 · 농촌5 · 어촌13 | 숲 0 마을 제 나무 값 ÷ 바탕 | 땔감 모자란 마을-날 | 세계 숲 몫 | 판 분 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for(const [seed,lab,P,ty] of RUNS){if(!fs.existsSync(P)){out+=`| ${seed} | ${lab} | (판 없음) |\n`;continue;}const {S,min}=stats(P,ty&&fs.existsSync(ty)?ty:null);R[seed+lab]=S;
 for(const y of [1,5,10]){const s=S[y];if(s.pop==null)continue;const ht=G.reduce((a,g)=>a+(s.home[g]||0),0);
  out+=`| ${seed} | ${lab} | ${y} | ${f(s.pop)} | ${f(s.fd)} | ${f(s.launch)} | ${f(s.cl)} | ${f(s.tl)} | ${s.worn==null?'—':(s.homeC>0?f(100*s.worn/s.homeC,1)+' %':'— (받아 온 옷 0 · 닳음 '+f(s.worn)+')')} | ${f(s.we)} | ${G.map(g=>f(100*(s.home[g]||0)/ht,0)).join(' · ')} % | ${s.nz} · ${f(100*s.pz,1)} % | ${f(s.sap)}/${f(s.mat)} · ${f(s.sap5)}/${f(s.mat5)} · ${f(s.sap13)}/${f(s.mat13)} | ${f(s.zpr,2)} | ${f(s.short)} | ${f(s.stand,3)} | ${y===10&&min?f(min,0):''} |\n`;}}
// 표 2 — 팔 없는 켬 · 해 5
{const P='/tmp/t1818/y/h1020on.jsonl';if(fs.existsSync(P+'.cl.json')){const CL=J(P+'.cl.json');const F={};let n2=0;
 for(const r of CL){if(yD(r[0]-1)!==5)continue;if(r[3]==='clothes'){const k=r[1]+'>'+r[2];F[k]=F[k]||{o:0,r:0};F[k].o+=r[4];}if(r[13]==='clothes')n2++;if(r[10]==='clothes'&&r[11]>0){const k=r[2]+'>'+r[1];F[k]=F[k]||{o:0,r:0};F[k].r+=r[11];}}
 const pairs={};for(const k in F){const [a,b]=k.split('>');const key=[a,b].sort().join('↔');const p=pairs[key]||(pairs[key]={});p[k]=F[k];}
 let tot=0,sw=0;const rows=[];for(const key in pairs){const [x,y]=key.split('↔');const ab=pairs[key][x+'>'+y]||{o:0,r:0},ba=pairs[key][y+'>'+x]||{o:0,r:0};const A=ab.o+ab.r,B=ba.o+ba.r;tot+=A+B;sw+=2*Math.min(A,B);rows.push([key,x,y,ab,ba,A+B,(A+B)>0?2*Math.min(A,B)/(A+B):0]);}
 rows.sort((p,q)=>q[5]-p[5]);
 out+=`\n### 표 2 — 팔 없는 켬(1020 · 해 5) 옷을 가장 많이 주고받은 마을 쌍 위 열\n\n| 쌍 A ↔ B | A → B (나간 다리 / 받아 온 다리) | B → A (나간 다리 / 받아 온 다리) | 맞바꿈 몫 |\n|---|---|---|---|\n`;
 for(const r of rows.slice(0,10))out+=`| ${r[1]} ↔ ${r[2]} | ${f(r[3].o)} / ${f(r[3].r)} | ${f(r[4].o)} / ${f(r[4].r)} | ${f(100*r[6],1)} % |\n`;
 out+=`\n세계(첫 짐 · 받아 온 짐 기준) 옷 흐름 ${f(tot)} · 맞바꿈 몫 ${f(100*sw/tot,1)} % · 둘째 짐이 옷인 원정 ${n2}건(양이 원정 줄에 없어 셈 밖) · 쌍 ${rows.length}\n`;
 const TY=J(P+'.ty.json');const RX=J(P+'.rx.json');let ex=0;for(const r of RX)if(r[2]==='clothes'&&r[3]==='exp'&&yD(r[0])===5)ex+=r[4];const st=TY.filter(r=>r[0]===5).reduce((s,r)=>s+r[6],0);
 out+=`옷 한 벌이 곳간에 머문 날(세계 해 5 끝 옷 곳간 ${f(st)} ÷ 하루 나감 ${f(ex/365)}) = ${f(st/(ex/365),1)}날\n`;
 const C=J(P+'.c18.json').filter(r=>yD(r[0]-1)===5&&r[5]==='clothes');const ra=C.map(r=>r[7]>0?r[8]/r[7]:null);
 out+=`결정 때 읽은 옷 집 값(그날 값 · 한 벌) 가운데 ${f(qt(C.map(r=>r[7]),0.5),3)} · 위 10 % ${f(qt(C.map(r=>r[7]),0.9),3)} ↔ 같은 순간 적분 값 가운데 ${f(qt(C.map(r=>r[8]),0.5),3)} · 위 10 % ${f(qt(C.map(r=>r[8]),0.9),3)} · 적분 ÷ 그날 값 가운데 ${f(qt(ra,0.5),3)} · 위 10 % ${f(qt(ra,0.9),3)} · 받아 올 옷 양 가운데 ${f(qt(C.map(r=>r[6]),0.5))} (원정 ${C.length}건)\n`;}}
fs.writeFileSync('/tmp/t1818/an18.md',out);console.log(out);
