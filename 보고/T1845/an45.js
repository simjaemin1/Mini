// T1845 표 — node an45.js(판 /tmp/t1845/y · 견줌 /tmp/t1842/y)
const fs=require('fs');const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const J=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):null;const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed','vegetable','salt_fish','dried_fish']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==='clothes'?'옷':r==='wood'?'나무':r==='stone'?'돌':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':'그 밖';const G=['옷','나무','돌','먹을 것','도구','그 밖','합'];
const pops=P=>{if(!fs.existsSync(P))return[];return fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null).map(l=>[l.year,l.pop]);};
let out='';
for(const [seed,arm,base] of [['1020','w1020arm','/tmp/t1842/y/w1020arm.jsonl'],['7','w7arm','/tmp/t1842/y/w7arm.jsonl']]){
 const P='/tmp/t1845/y/'+arm+'.jsonl';const R=J(P+'.t45.json');if(!R){out+=`\n(${seed} 판 없음)\n`;continue;}
 const a=pops(P),b=pops(base);out+=`\n## 시드 ${seed}\n\n해마다 사람(관찰기 판 ↔ T1842 판): ${a.map(([y,p])=>{const q=(b.find(z=>z[0]===y)||[])[1];return `${y-5}: ${f(p)}${q===p?' =':' ≠ '+f(q)}`;}).join(' · ')}\n\n`;
 out+=`| 해 | 품목 | 닿음 | 문: 팔고 사 옴 ㉠ · 다른 곳 ㉡ · 집으로 ㉢ | 가장 큰 값 ㉠ · ㉡ · ㉢ | 문 ≠ 가장 큼(몫) | 값 차 합 · 고른 값 합에 견준 몫 | 되돌렸는데 ㉠ 이 큼 | ㉠ 했는데 ㉡ 이 큼 | ㉡ 갔는데 ㉠ 이 큼 |\n|---|---|---|---|---|---|---|---|---|---|\n`;
 const S={};const tot={n:0,mis:0,home:0,homeA:0,trade:0,tradeB:0,tradeB13:0};
 for(const r of R){const y=yD(r[0]);const g=grp(r[3]);const A=r[7],B=r[10]==null?-Infinity:r[10],C=r[14];const ch=r[17]===1?2:r[17]===2?1:0;const V=[A,B,C];
  let bi=0;for(let i=1;i<3;i++)if(V[i]>V[bi])bi=i;
  for(const k of [g,'합']){const s=(S[y+'|'+k]||(S[y+'|'+k]={n:0,ch:[0,0,0],best:[0,0,0],mis:0,d:0,v:0,hA:0,aB:0,bA:0}));s.n++;s.ch[ch]++;s.best[bi]++;s.v+=Math.abs(V[ch]);
   if(bi!==ch){s.mis++;s.d+=V[bi]-V[ch];}
   if(ch===2&&A>C)s.hA++;if(ch===0&&B>A)s.aB++;if(ch===1&&A>B)s.bA++;}
  tot.n++;if(bi!==ch)tot.mis++;if(ch===2){tot.home++;if(A>C)tot.homeA++;}if(ch===0){tot.trade++;if(B>A)tot.tradeB++;if(B>A*1.0&&B>0)tot.tradeB13++;}}
 for(const y of [1,2,3,4,5])for(const g of G){const s=S[y+'|'+g];if(!s)continue;
  out+=`| ${y} | ${g} | ${f(s.n)} | ${s.ch.map(x=>f(x)).join(' · ')} | ${s.best.map(x=>f(x)).join(' · ')} | ${f(s.mis)} (${f(100*s.mis/s.n,1)} %) | ${f(s.d)} · ${f(100*s.d/Math.max(1,s.v),1)} % | ${f(s.hA)} | ${f(s.aB)} | ${f(s.bA)} |\n`;}
 out+=`\n다섯 해 합: 닿음 ${f(tot.n)} · 문 ≠ 가장 큼 ${f(tot.mis)}(${f(100*tot.mis/tot.n,1)} %) · 집으로 되돌림 ${f(tot.home)} 가운데 ㉠ > ㉢ ${f(tot.homeA)}(${f(100*tot.homeA/Math.max(1,tot.home),1)} %) · 팔고 사 옴 ${f(tot.trade)} 가운데 ㉡ > ㉠ ${f(tot.tradeB)}(${f(100*tot.tradeB/Math.max(1,tot.trade),1)} %)\n`;
 // 문 비율 띠별 ㉠ > ㉢ 몫
 const bands=[[0,0.25],[0.25,0.5],[0.5,0.75],[0.75,1],[1,2],[2,1e9]];out+=`\n문 비율(닿은 판 값 ÷ 떠날 때 값) 띠 — 닿음 · ㉠ > ㉢ 몫 · ㉡ > max(㉠,㉢) 몫\n\n| 띠 | 닿음 | ㉠ > ㉢ | ㉡ 이 가장 큼 |\n|---|---|---|---|\n`;
 for(const [lo,hi] of bands){const a=R.filter(r=>{const q=r[5]>0?r[4]/r[5]:Infinity;return q>=lo&&q<hi;});if(!a.length)continue;
  out+=`| ${lo} ~ ${hi>1e8?'':hi} | ${f(a.length)} | ${f(100*a.filter(r=>r[7]>r[14]).length/a.length,1)} % | ${f(100*a.filter(r=>r[10]!=null&&r[10]>Math.max(r[7],r[14])).length/a.length,1)} % |\n`;}
}
fs.writeFileSync('/tmp/t1845/an45.md',out);console.log(out);
