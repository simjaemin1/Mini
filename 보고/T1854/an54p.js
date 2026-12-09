// T1854 덧붙임 — 닿은 날 나가는 다리 떨어짐을 보내는 곳 값(짐을 뺀 뒤 오른 값) ↔ 받는 곳 값으로 가름(120날 판 p*)
const fs=require('fs');const f=(x,d=2)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{a=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};
let out='';
for(const [arm,full] of [['p1020arm','e1020arm'],['p7arm','f7arm']]){
 const X=JSON.parse(fs.readFileSync('/tmp/t1854/y/'+arm+'.jsonl.x52.json'));const F=JSON.parse(fs.readFileSync('/tmp/t1854/y/'+full+'.jsonl.x52.json'));
 let same=0,n=Math.min(X.length,F.length);for(let i=0;i<n;i++){if(X[i].d>=1825+119)break;if(JSON.stringify(X[i].dep)===JSON.stringify(F[i].dep))same++;else break;}
 const S=[];for(const x of X){if(!x.arr)continue;const s=x.arr[2].find(z=>z&&z[0]==='__s');const o=x.arr[2][0];if(!s||!o||s.length<7)continue;
  const [, , , pfA, ptA, pfD, ptD]=s;const drop=x.dep[1]-o[1];S.push({drop,src:(pfA-pfD)*x.amt,dst:(ptD-ptA)*x.amt,pfA,pfD,ptA,ptD});}
 const sd=S.reduce((a,z)=>a+z.drop,0),ss=S.reduce((a,z)=>a+z.src,0),st=S.reduce((a,z)=>a+z.dst,0);
 out+=`\n### ${arm}(120날 · 730날 판과 앞 ${same.toLocaleString()} 원정 떠날 때 값 같음)\n\n원정 ${S.length.toLocaleString()} · 떨어진 몫 합 ${f(sd,0)} · 보내는 곳 값 오름 × 양 합 ${f(ss,0)}(${f(100*ss/sd,1)} %) · 받는 곳 값 내림 × 양 합 ${f(st,0)}(${f(100*st/sd,1)} % · 0.95 · 신선도 · T1831 곱 전) \n`;
 out+=`보내는 곳 값 닿은 날 ÷ 떠날 때 가운데 ${f(med(S.filter(z=>z.pfD>0).map(z=>z.pfA/z.pfD)))} · 받는 곳 값 닿은 날 ÷ 떠날 때 가운데 ${f(med(S.filter(z=>z.ptD>0).map(z=>z.ptA/z.ptD)))}\n`;}
fs.writeFileSync('/tmp/t1854/an54p.md',out);console.log(out);
