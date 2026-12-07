// T1842 표 — node an42.js(판 /tmp/t1842/y · 바탕 /tmp/t1828/y)
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
const med=a=>{a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
const CRAFT=['tailor','mason','smith','armorsmith','cook'];
function stats(P){if(!fs.existsSync(P))return null;const L=fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse);const YL={};for(const l of L)if(l.year!=null)YL[l.year-5]=l;
 const S={};for(let y=1;y<=10;y++)S[y]={fd:0};
 const YX=J(P+'.yx.json')||{};for(const n in YX)for(let y=1;y<=10;y++){const x=YX[n][5+y];if(x&&x.fd1!=null)S[y].fd+=x.fd1-x.fd0;}
 for(let y=1;y<=10;y++){const s=S[y];if(!YL[y]){s.none=true;continue;}s.pop=YL[y].pop;s.nz=YL[y].vil.filter(x=>x[7]!=null&&x[7]<0.1).length;}
 const TY=J(P+'.ty.json')||[];for(const r of TY){const s=S[r[0]];if(!s)continue;s.st=(s.st||0)+r[6];s.tg=(s.tg||0)+Math.max(2,r[2]*1.2);s.worn=(s.worn||0)+r[10];(s.pc||(s.pc=[])).push(r[12]);}
 const J42=J(P+'.j42.json');if(J42)for(const r of J42){const s=S[r[0]];if(!s)continue;s.j=true;s.tl=(s.tl||0)+r[6];s.made=(s.made||0)+r[4];s.cov=(s.cov||0)+r[5]*r[2];if(r[2]>0)s.cmin=Math.min(s.cmin==null?9:s.cmin,r[5]);s.covN=(s.covN||0)+r[2];(s.fdays||(s.fdays=[])).push(r[7]);const c=s.jobs||(s.jobs={});for(const k in r[3])c[k]=(c[k]||0)+r[3][k];}
 const CL=J(P+'.cl.json')||[];for(const r of CL){if(r[3]!=='clothes')continue;const s=S[yD(r[0])];s.cc=(s.cc||0)+1;if(r.length>19&&r[19]>0)s.cb=(s.cb||0)+1;if(r.length>19)s.hasB=true;}
 const dn=P.replace('.jsonl','.done');const done=fs.existsSync(dn)?fs.readFileSync(dn,'utf8').match(/(\d+)s/):null;
 return {S,min:done?Math.round(+done[1]/60):null};}
const RUNS=[['1020','바탕 켬 + 팔 + 문(T1828 판)','/tmp/t1828/y/g1020armD.jsonl'],['1020','바탕 켬 + 팔 + 문(이 판틀 다시)','/tmp/t1842/y/b1020arm.jsonl'],['1020','ⓑ + T1842','/tmp/t1842/y/w1020arm.jsonl'],
 ['7','바탕 켬 + 팔 + 문(T1828 판)','/tmp/t1828/y/g7armD.jsonl'],['7','ⓒ + T1842','/tmp/t1842/y/w7arm.jsonl'],
 ['1020','바탕 끔 + 문(T1828 판)','/tmp/t1828/y/g1020offD.jsonl'],['1020','ⓓ 끔 + 문 + T1842','/tmp/t1842/y/w1020off.jsonl']];
const R={};let out=`### 표 — 해 1 · 2 · 3 · 5 · 10(해 = 날 1,825 뒤 365날)\n\n| 시드 | 판 | 해 | 사람 | 굶어 죽음 | 숲 0 마을 | 재봉사(하루 평균) | 옷 만듦 · 닳음 | 옷 곳간 ÷ 목표 | 옷 값 ÷ 기준(마을 가운데) | 옷 덮임(사람 가중 · ≤ 1) | 곳간 식량 일(마을 가운데) | 옷 원정 · 되돌아옴 | 판 분 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for(const [seed,lab,P] of RUNS){const X=stats(P);if(!X){out+=`| ${seed} | ${lab} | (없음) |\n`;continue;}R[seed+lab]=X;
 for(const y of [1,2,3,5,9,10]){const s=X.S[y];if(s.none)continue;
  out+=`| ${seed} | ${lab} | ${y} | ${f(s.pop)} | ${f(s.fd)} | ${f(s.nz)} | ${s.j?f(s.tl,0):'—'} | ${s.j?f(s.made):'—'} · ${f(s.worn)} | ${s.tg?f(s.st/s.tg,2):'—'} | ${f(med(s.pc||[]),3)} | ${s.j?f(s.cov/s.covN,3)+' (가장 낮은 마을 '+f(s.cmin,3)+')':'—'} | ${s.j?f(med(s.fdays),1):'—'} | ${f(s.cc||0)} · ${s.hasB?f(s.cb||0):'—'} | ${y===10&&X.min!=null?X.min:''} |\n`;}}
// 풀린 일손: 해 끝 직업 셈 차(켬 − 바탕 다시)
const A=R['1020ⓑ + T1842'],B=R['1020바탕 켬 + 팔 + 문(이 판틀 다시)'];
if(A&&B){out+=`\n### 풀린 일손 — 1020 해 끝 직업 셈 차(ⓑ − 바탕 다시 · 다섯 칸 크게)\n\n| 해 | 차 |\n|---|---|\n`;
 for(const y of [1,3,5,10]){const a=A.S[y].jobs,b=B.S[y].jobs;if(!a||!b)continue;const ks=new Set([...Object.keys(a),...Object.keys(b)]);const d=[...ks].map(k=>[k,(a[k]||0)-(b[k]||0)]).filter(x=>x[1]).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1])).slice(0,8);
  out+=`| ${y} | ${d.map(x=>x[0]+' '+(x[1]>0?'+':'')+x[1]).join(' · ')} · 장인(${CRAFT.map(k=>k+' '+(a[k]||0)+'/'+(b[k]||0)).join(' · ')}) |\n`;}}
fs.writeFileSync('/tmp/t1842/an42.md',out);console.log(out);
