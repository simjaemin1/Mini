const fs=require('fs');const F=require('/home/user/Mini/sim/t1650-forest.json').villages;
const thinOf=(seed)=>{const L=seed==='1020'?fs.readFileSync('/tmp/t1732/y/on32.jsonl','utf8'):fs.readFileSync('/tmp/t1744/y/c7off.jsonl','utf8');const y=L.trim().split('\n').map(JSON.parse).filter(l=>l.year===10).pop();return new Set(y.vil.filter(x=>x[1]>0&&x[7]!=null&&x[7]<0.4).map(x=>x[0]));};
const R=19.5/6.9; const bins=[['1 밑',0,1],['1 ~ 2',1,2],['2 ~ R*',2,R],['R* 위',R,Infinity]];
const f=(x,d=1)=>(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
let s='';
for(const [seed,arms] of [['1020',process.argv[2]?process.argv[2].split(','):['cap','mat']],['7',process.argv[3]?process.argv[3].split(','):['cap','mat']]]){const T=thinOf(seed);
 for(const a of arms){const P=`/tmp/t1746/y/${a.startsWith('o')||a.startsWith('d')?a:'o'+seed+a}.jsonl.cv.json`;if(!fs.existsSync(P))continue;const C=require(P).filter(r=>T.has(r[1]));
  for(const [lab,ix] of [['그날 값(오늘 벤 몫 넣기 전)',4],['벤 뒤 값',5]]){
  const tot={s:0,m:0,ds:0,dm:0};const B=bins.map(()=>({s:0,m:0,ds:0,dm:0,sh:0,dsh:0}));
  for(const r of C){const x=r[ix];if(x==null)continue;const i=bins.findIndex(b=>x>=b[1]&&x<b[2]);const b=B[i];b.s+=r[2];b.m+=r[3];if(r[2]>0){b.ds++;if(r[6]!=null&&r[6]<0.9995)b.dsh++;}if(r[3]>0)b.dm++;tot.s+=r[2];tot.m+=r[3];tot.ds+=r[2]>0?1:0;tot.dm+=r[3]>0?1:0;}
  s+=`\n### ${seed} ${a} · 얇은 ${T.size} · 열째 해 · ${lab}\n\n| 값 ÷ 바탕 | 어린나무 kg 몫 | 어린나무 벤 마을-날 | 그중 땔감 모자란 날 | 다 자란 나무 kg 몫 | 다 자란 나무 벤 마을-날 |\n|---|---|---|---|---|---|\n`;
  bins.forEach((bn,i)=>{const b=B[i];s+=`| ${bn[0]} | ${f(b.s/tot.s*100)} % | ${b.ds} | ${b.ds?f(b.dsh/b.ds*100)+' %':'—'} | ${f(b.m/tot.m*100)} % | ${b.dm} |\n`;});
  const sk=C.filter(r=>r[2]>0&&r[ix]!=null).map(r=>r[ix]).sort((p,q)=>p-q);s+=`\n어린나무 kg 합 ${f(tot.s,0)} · 다 자란 나무 kg 합 ${f(tot.m,0)} · 어린나무 벤 날 값 비 가운데 ${sk.length?f(sk[Math.floor(sk.length/2)],2):'—'}\n`;}
 }}
console.log(s);
