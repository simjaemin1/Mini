// T1828 표(끔 / 끔 + 문 / 켬 + 팔 / 켬 + 팔 + 문) · 덧붙임(집 들임 길)
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;
const W=['농촌5','어촌13','농촌11'];
function stats(P){const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const YL={};for(const l of L)if(l.year!=null)YL[l.year-5]=l;
 const dn=P.replace('.jsonl','.done');const done=fs.existsSync(dn)?fs.readFileSync(dn,'utf8').match(/(\d+)s/):null;
 const S={};for(let y=1;y<=10;y++)S[y]={fd:0,sap:0,mat:0,st:0,sp:0,s0:0,L:0,short:0,fuel:0,imp:0,exp:0,w:{}};
 const YX=J(P+'.yx.json');for(const n in YX)for(let y=1;y<=10;y++){const x=YX[n][5+y];if(!x)continue;const s=S[y];if(x.fd1!=null)s.fd+=x.fd1-x.fd0;s.sap+=x.sapCut||0;s.mat+=x.matCut||0;s.st+=x.stump||0;s.sp+=x.sap||0;s.s0+=x.S0d||0;s.L+=(x.L||0)/365;if(W.includes(n)){const o=s.w[n]||(s.w[n]={});o.mat=x.S0d>0?(x.S0d-x.stump-x.sap)/x.S0d:null;}}
 const YS=J(P+'.ys.json');for(const n in YS)for(let y=1;y<=10;y++){const x=YS[n][5+y];if(!x)continue;S[y].fuel+=x.fuel||0;S[y].imp+=x.imp||0;S[y].exp+=x.exp||0;}
 const Z={};for(let y=1;y<=10;y++){if(!YL[y])continue;const s=S[y];Z[y]=new Set(YL[y].vil.filter(x=>x[7]!=null&&x[7]<0.1).map(x=>x[0]));s.pop=YL[y].pop;s.stand=YL[y].standRatio;s.nz=Z[y].size;s.pz=YL[y].vil.filter(x=>Z[y].has(x[0])).reduce((a,x)=>a+x[1],0)/YL[y].pop;for(const x of YL[y].vil)if(W.includes(x[0])){(s.w[x[0]]||(s.w[x[0]]={})).stand=x[7];}}
 const pw={};for(const r of J(P+'.dv.json')){const y=yD(r[0]);if(!S[y])continue;if(r[2]>0&&r[12]!=null&&r[12]<1)S[y].short++;if(W.includes(r[1])&&r[15]!=null){const k=y+'|'+r[1];const o=pw[k]||(pw[k]=[0,0]);o[0]+=r[15];o[1]++;}}
 for(const k in pw){const [y,n]=k.split('|');(S[y].w[n]||(S[y].w[n]={})).pr=pw[k][0]/pw[k][1];}
 return {S,min:done?(+done[1]/60):null};}
const RUNS=[['1020','끔','/tmp/t1802/y/f1020off.jsonl'],['1020','끔 + 문','/tmp/t1828/y/g1020offD.jsonl'],['1020','켬','/tmp/t1802/y/f1020on.jsonl'],['1020','켬 + 팔','/tmp/t1818/y/h1020arm.jsonl'],['1020','켬 + 팔 + 문','/tmp/t1828/y/g1020armD.jsonl'],['1020','켬 + 팔 + 문 + 나가는 적분','/tmp/t1831/y/k1020out.jsonl'],
 ['7','끔','/tmp/t1802/y/f7off.jsonl'],['7','켬','/tmp/t1802/y/f7on.jsonl'],['7','켬 + 팔','/tmp/t1818/y/h7arm.jsonl'],['7','켬 + 팔 + 문','/tmp/t1828/y/g7armD.jsonl'],['7','켬 + 팔 + 문 + 나가는 적분','/tmp/t1831/y/k7out.jsonl']];
let out=`\n### 표 — 끔 / 끔 + 문 / 켬 / 켬 + 팔 / 켬 + 팔 + 문(문 = T1828_SAP_FUTURE=1)\n\n| 시드 | 판 | 해 | 사람 | 굶어 죽음 | 숲 0 마을 · 사람 몫 | 어린나무 벰 / 큰 나무 벰(그루) | 세계 숲 몫 | 서 있는 큰 나무 몫 | 땔감 모자란 마을-날 | 땔감 탄 양 | 나무 들여옴 · 내보냄 | 농촌5 · 어촌13 · 농촌11 값 ÷ 바탕(해 평균) | 같은 셋 서 있는 몫 | 나무꾼(하루 평균) | 판 분 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
const R={};
for(const [seed,lab,P] of RUNS){if(!fs.existsSync(P+'.dv.json')){out+=`| ${seed} | ${lab} | (판 도는 중) |\n`;continue;}const {S,min}=stats(P);R[seed+lab]=S;
 for(const y of [1,5,10]){const s=S[y];if(s.pop==null){continue;}
  out+=`| ${seed} | ${lab} | ${y} | ${f(s.pop)} | ${f(s.fd)} | ${s.nz} · ${f(100*s.pz,1)} % | ${f(s.sap)} / ${f(s.mat)} | ${f(s.stand,3)} | ${f(s.s0>0?(s.s0-s.st-s.sp)/s.s0:null,3)} | ${f(s.short)} | ${f(s.fuel)} | ${f(s.imp)} · ${f(s.exp)} | ${W.map(n=>f((s.w[n]||{}).pr,2)).join(' · ')} | ${W.map(n=>f((s.w[n]||{}).stand,2)).join(' · ')} | ${f(s.L,0)} | ${y===10&&min?f(min,0):''} |\n`;}}
// 덧붙임
const HD=J('/tmp/t1828/y/g1020on5.jsonl.hd.json');
if(HD){out+=`\n### 덧붙임 — 집 곳간에 든 옷 · 길별(1020 켬 · 팔 없음 · 해 5 · \`_homeDepositV2\` 부름마다)\n\n| 길(slot) | 안 판 짐(unsold) | 바구니 원정 | 빈손 귀환(_abandoned) | 양 |\n|---|---|---|---|---|\n`;
 const y5=HD[5]||{};let tot=0;const rows=Object.entries(y5).filter(([k])=>k.startsWith('clothes|')).sort((a,b)=>b[1]-a[1]);for(const [k,a] of rows){tot+=a;const p=k.split('|');out+=`| ${p[1]} | ${p[2]} | ${p[3]} | ${p[4]} | ${f(a)} |\n`;}
 out+=`\n옷 합 ${f(tot)} · 모든 품목 합 ${f(Object.values(y5).reduce((a,b)=>a+b,0))}\n`;}
fs.writeFileSync('/tmp/t1831/an28b.md',out);console.log(out);
