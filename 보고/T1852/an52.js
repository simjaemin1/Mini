// T1852 표 — node an52.js(판 /tmp/t1852/y)
const fs=require('fs');const f=(x,d=2)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const TAU=0.03;const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed','vegetable']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==='clothes'?'옷':r==='wood'?'나무':r==='stone'?'돌':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':'그 밖';const G=['옷','나무','돌','먹을 것','도구','그 밖','합'];
const qs=(a)=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);if(!a.length)return null;const q=p=>a[Math.min(a.length-1,Math.floor(p*(a.length-1)))];return {n:a.length,p10:q(0.1),p25:q(0.25),p50:q(0.5),p75:q(0.75),p90:q(0.9)};};
const row=(lab,Q)=>Q?`| ${lab} | ${Q.n.toLocaleString()} | ${f(Q.p10)} | ${f(Q.p25)} | ${f(Q.p50)} | ${f(Q.p75)} | ${f(Q.p90)} |\n`:`| ${lab} | 0 | | | | | |\n`;
const pops=P=>!fs.existsSync(P)?[]:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null).map(l=>[l.year,l.pop]);
let out='';
for(const [seed,arm,base] of [['1020','x1020arm','/tmp/t1842/y/w1020arm.jsonl'],['7','x7arm','/tmp/t1842/y/w7arm.jsonl']]){
 const P='/tmp/t1852/y/'+arm+'.jsonl';const X=J(P+'.x52.json');if(!X){out+=`\n(${seed} 없음)\n`;continue;}
 const a=pops(P),b=pops(base);out+=`\n## 시드 ${seed}\n\n해마다 사람(관찰기 판 ↔ T1842 판): ${a.map(([y,p])=>{const q=(b.find(z=>z[0]===y)||[])[1];return `${y-5}: ${p.toLocaleString()}${q===p?' =':' ≠ '+q}`;}).join(' · ')}\n\n`;
 // 실제 번 값
 const R=[];let bail=0,open=0;
 for(const x of X){ if(x.r8==null&&x.set==null){ if(x.arr) bail++; else open++; continue; }
   if(x.r8==null) { open++; continue; }
   let ret=0; if(x.set){ if(!x.home){ open++; continue; } ret=x.home[2]*x.home[3]*(1-TAU)-x.set[3]*(1+TAU)-(x.tc||0)*x.set[2]; }
   R.push({x,g:grp(x.res),D:x.dep[0],Do:x.dep[1],Dr:x.dep[2],Ro:x.r8,Rr:ret,Rt:x.r8+ret}); }
 out+=`정산 · 집에 닿은 원정 ${R.length.toLocaleString()} · 되돌려짐(정산 없음) ${bail.toLocaleString()} · 판 끝에 길 위 ${open.toLocaleString()} · 떠난 원정 ${X.length.toLocaleString()}\n\n`;
 out+=`### 표 1 — 떠날 때 값 ÷ 실제 번 값(둘 다 > 0 인 원정) · 실제 ≤ 0 몫\n\n| 칸 | 원정 | 1 할 | 사분 | 가운데 | 사분 | 9 할 |\n|---|---|---|---|---|---|---|\n`;
 for(const g of G){const S=g==='합'?R:R.filter(r=>r.g===g);out+=row(`원정 값 · ${g} (실제 ≤ 0 ${f(100*S.filter(r=>r.Rt<=0).length/Math.max(1,S.length),1)} %)`,qs(S.filter(r=>r.D>0&&r.Rt>0).map(r=>r.D/r.Rt)));}
 out+=row(`나가는 다리(둘 다 > 0 · 실제 ≤ 0 ${f(100*R.filter(r=>r.Ro<=0).length/R.length,1)} %)`,qs(R.filter(r=>r.Do>0&&r.Ro>0).map(r=>r.Do/r.Ro)));
 out+=row(`받아 올 다리(둘 다 > 0 · 실제 ≤ 0 ${f(100*R.filter(r=>r.Rr<=0).length/R.length,1)} %)`,qs(R.filter(r=>r.Dr>0&&r.Rr>0).map(r=>r.Dr/r.Rr)));
 const sD=R.reduce((s,r)=>s+(r.D-r.Rt),0),sO=R.reduce((s,r)=>s+(r.Do-r.Ro),0),sR=R.reduce((s,r)=>s+(r.Dr-r.Rr),0);
 out+=`\n어긋남 합(떠날 때 − 실제): 원정 ${f(sD,0)} = 나가는 다리 ${f(sO,0)}(${f(100*sO/sD,1)} %) + 받아 올 다리 ${f(sR,0)}(${f(100*sR/sD,1)} %) · 떠날 때 합 ${f(R.reduce((s,r)=>s+r.D,0),0)} · 실제 합 ${f(R.reduce((s,r)=>s+r.Rt,0),0)}\n`;
 { const ab=R.map(r=>[Math.abs(r.Do-r.Ro),Math.abs(r.Dr-r.Rr)]);const o=ab.reduce((s,z)=>s+z[0],0),t=ab.reduce((s,z)=>s+z[1],0);out+=`|떠날 때 − 실제| 합: 나가는 다리 ${f(o,0)}(${f(100*o/(o+t),1)} %) · 받아 올 다리 ${f(t,0)}(${f(100*t/(o+t),1)} %)\n`; }
 // 표 2 순위
 const A=X.filter(x=>x.arr&&x.alts.length>=1&&x.arr[2].length===1+x.alts.length&&x.arr[2].every(z=>z));
 let keep=0,n2=0;const rk={};for(const x of A){const v=x.arr[2].map(z=>z[1]+z[2]);let r=1;for(let i=1;i<v.length;i++)if(v[i]>v[0])r++;rk[r]=(rk[r]||0)+1;if(r===1)keep++;n2++;}
 out+=`\n### 표 2 — 떠날 때 첫째(고른 곳)가 닿은 날 다시 본 값으로도 첫째인가(둘째 · 셋째도 같은 식으로 다시 셈)\n\n원정 ${n2.toLocaleString()}(대안 1 ~ 2 곳) · 여전히 첫째 ${keep.toLocaleString()}(${f(100*keep/Math.max(1,n2),1)} %) · 순위 분포 ${Object.entries(rk).map(([k,v])=>k+'위 '+v.toLocaleString()).join(' · ')}\n`;
 { const Q=qs(A.map(x=>(x.arr[2][0][1]+x.arr[2][0][2])/Math.max(1e-9,x.dep[0])).filter(z=>x=>true)); }
 out+=`\n닿은 날 다시 본 고른 곳 값 ÷ 떠날 때 값(떠날 때 > 0):\n\n| 칸 | 원정 | 1 할 | 사분 | 가운데 | 사분 | 9 할 |\n|---|---|---|---|---|---|---|\n`;
 const AA=X.filter(x=>x.arr&&x.arr[2][0]&&x.dep[0]>0);
 out+=row('원정 값',qs(AA.map(x=>(x.arr[2][0][1]+x.arr[2][0][2])/x.dep[0])));
 out+=row('나가는 다리(떠날 때 > 0)',qs(AA.filter(x=>x.dep[1]>0).map(x=>x.arr[2][0][1]/x.dep[1])));
 out+=row('받아 올 다리(떠날 때 > 0)',qs(AA.filter(x=>x.dep[2]>0).map(x=>x.arr[2][0][2]/x.dep[2])));
 // 표 3 받아 올 짐
 const B=R.filter(r=>r.x.dep[3]&&r.x.set);const same=B.filter(r=>r.x.dep[3][0]===r.x.set[1]);const diff=B.filter(r=>r.x.dep[3][0]!==r.x.set[1]);
 const B2=X.filter(x=>x.dep[3]&&x.arr&&x.arr[2][0]&&x.arr[2][0][3]);const s2=B2.filter(x=>x.dep[3][0]===x.arr[2][0][3][0]).length;
 out+=`\n### 표 3 — 받아 올 짐: 떠날 때 고른 짐 = 실제로 산 짐\n\n정산 원정 ${B.length.toLocaleString()} 가운데 같음 ${same.length.toLocaleString()}(${f(100*same.length/Math.max(1,B.length),1)} %) · 바뀜 ${diff.length.toLocaleString()} · (닿은 날 떠날 때 식으로 다시 고른 짐 = 떠날 때 짐 ${f(100*s2/Math.max(1,B2.length),1)} % / ${B2.length.toLocaleString()})\n\n| 칸 | 원정 | 받아 올 다리 떠날 때 − 실제(가운데) | 사분 | 9 할 | 떠날 때 합 | 실제 합 |\n|---|---|---|---|---|---|---|\n`;
 for(const [lab,S] of [['같음',same],['바뀜',diff]]){const Q=qs(S.map(r=>r.Dr-r.Rr));out+=`| ${lab} | ${S.length.toLocaleString()} | ${Q?f(Q.p50,1):'—'} | ${Q?f(Q.p25,1)+' ~ '+f(Q.p75,1):'—'} | ${Q?f(Q.p90,1):'—'} | ${f(S.reduce((s,r)=>s+r.Dr,0),0)} | ${f(S.reduce((s,r)=>s+r.Rr,0),0)} |\n`;}
 // 표 4 집 값 적분
 out+=`\n### 표 4 — 집 값 적분(\`_t1818HomeP\`): 떠날 때 읽은 값 ↔ 집에 닿은 날 값(같은 짐 · 띠 = 닿은 날 집 유효 곳간 ÷ 목표)\n\n| 띠 | 원정 | 닿은 날 ÷ 떠날 때(가운데) | 1 할 | 9 할 | 값 비 > 2 또는 < 0.5 몫 | 닿은 날 값 ÷ 그날 값표(가운데) |\n|---|---|---|---|---|---|---|\n`;
 const H=X.filter(x=>x.home&&x.dep[3]&&x.dep[3][0]===x.home[1]&&x.dep[3][4]>0&&x.home[3]>0);
 for(const [lo,hi] of [[0,0.05],[0.05,0.2],[0.2,0.5],[0.5,1],[1,2],[2,1e9]]){const S=H.filter(x=>x.home[5]>=lo&&x.home[5]<hi);const Q=qs(S.map(x=>x.home[3]/x.dep[3][4]));const Q2=qs(S.map(x=>x.home[3]/Math.max(1e-9,x.home[4])));
  out+=`| ${lo} ~ ${hi>1e8?'':hi} | ${S.length.toLocaleString()} | ${Q?f(Q.p50):'—'} | ${Q?f(Q.p10):'—'} | ${Q?f(Q.p90):'—'} | ${f(100*S.filter(x=>{const r=x.home[3]/x.dep[3][4];return r>2||r<0.5;}).length/Math.max(1,S.length),1)} % | ${Q2?f(Q2.p50):'—'} |\n`;}
}
fs.writeFileSync('/tmp/t1852/an52.md',out);console.log(out);
