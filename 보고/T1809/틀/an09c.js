// T1809 다시 한 판(1020 · 끔 g1020off ↔ 켬 g1020on · 관찰기 hook09) — ② 원정 값 항 · 덧붙임 도구 · 옷
const fs=require('fs');const Y='/tmp/t1809/y/';const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(a,b)=>b>0?f(100*a/b,1)+' %':'—';
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);const TOOL=new Set(['tool','bronze_tool','iron_tool']);
const grp=r=>r==null?'없음':FOOD.has(r)?'먹을 것':TOOL.has(r)?'도구':r==='clothes'?'옷':r==='wood'?'나무':'그 밖';
const yD=D=>Math.min(10,Math.max(1,Math.floor((D-1825)/365)+1));
let out='';
// 지문
{const a=fs.readFileSync(Y+'g1020off.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null),b=fs.readFileSync('/tmp/t1802/y/f1020off.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null);
 for(const l of a.concat(b))delete l.arm;const same=JSON.stringify(a)===JSON.stringify(b);const dv=fs.readFileSync(Y+'g1020off.jsonl.dv.json','utf8')===fs.readFileSync('/tmp/t1802/y/f1020off.jsonl.dv.json','utf8');
 const a2=fs.readFileSync(Y+'g1020on.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null),b2=fs.readFileSync('/tmp/t1802/y/f1020on.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(l=>l.year!=null);for(const l of a2.concat(b2))delete l.arm;
 const dv2=fs.readFileSync(Y+'g1020on.jsonl.dv.json','utf8')===fs.readFileSync('/tmp/t1802/y/f1020on.jsonl.dv.json','utf8');
 out+=`지문: 끔 해 줄 열 해 = T1802 ${same?'같음':'다름'} · 끔 마을-날 줄 ${dv?'같음':'다름'} · 켬 해 줄 ${JSON.stringify(a2)===JSON.stringify(b2)?'같음':'다름'} · 켬 마을-날 줄 ${dv2?'같음':'다름'}\n`;}
// ② 원정 줄
out+=`\n### 숲 0 마을 원정 줄(켬 · 해별) — 나가는 짐 값 차 · 받아 올 짐 값(T1794) · 그날 제 나무 값 ÷ 바탕 · 나무 목표(T1725 하루 바람 × 30날) ÷ 곳간\n\n| 마을 | 해 | 원정 | 나무 내보낸 원정 | 나무 원정: 나가는 짐 값 차 평균 · 받아 올 짐 값 평균 · 제 나무 값 ÷ 바탕 · 목표 ÷ 곳간 | 그 밖 원정: 받아 올 짐 값 평균 · 제 나무 값 ÷ 바탕 | 받아 온 것(나무 원정) |\n|---|---|---|---|---|---|---|\n`;
const CV=JSON.parse(fs.readFileSync(Y+'g1020on.jsonl.cv9.json'));const CVo=JSON.parse(fs.readFileSync(Y+'g1020off.jsonl.cv9.json'));
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const vs=['농촌5','농촌11','농촌17','어촌11','어촌13'];
for(const n of vs)for(const y of [1,5,10]){const R=CV.filter(r=>r[1]===n&&yD(r[0]-1)===y);const W=R.filter(r=>r[3]==='wood'),O=R.filter(r=>r[3]!=='wood');const ret={};for(const r of W){const g=grp(r[12]);ret[g]=(ret[g]||0)+1;}
 const tgt=W.filter(r=>r[10]&&r[9]>0).map(r=>r[10][6]/r[9]);
 out+=`| ${n} | ${y} | ${R.length} | ${W.length} | ${f(mean(W.map(r=>r[6])),1)} · ${f(mean(W.map(r=>r[7]).filter(x=>x!=null)),1)} · ${f(mean(W.map(r=>r[8]).filter(x=>x!=null)),2)} · ${f(mean(tgt),2)} | ${f(mean(O.map(r=>r[7]).filter(x=>x!=null)),1)} · ${f(mean(O.map(r=>r[8]).filter(x=>x!=null)),2)} | ${Object.entries(ret).map(([k,v])=>k+' '+v).join(' · ')} |\n`;}
out+=`\n끔 판 같은 마을 나무 원정 수(해 1 · 5 · 10): `+vs.map(n=>n+' '+[1,5,10].map(y=>CVo.filter(r=>r[1]===n&&r[3]==='wood'&&yD(r[0]-1)===y).length).join('/')).join(' · ')+'\n';
// 덧붙임
const TY={off:JSON.parse(fs.readFileSync(Y+'g1020off.jsonl.ty.json')),on:JSON.parse(fs.readFileSync(Y+'g1020on.jsonl.ty.json'))};
const HM={};for(const a of ['off','on']){HM[a]={};for(const r of JSON.parse(fs.readFileSync(Y+'g1020'+a+'.jsonl.cw.json'))){const h=(r[9]||{}).home;if(!h)continue;const y=yD(r[0]);const k=y+'|'+r[1];const o=HM[a][k]||(HM[a][k]={t:0,c:0});for(const q in h){if(TOOL.has(q))o.t+=h[q];if(q==='clothes')o.c+=h[q];}}}
out+=`\n### 덧붙임 — 받아 온 도구 · 옷은 쓰이나(끔 / 켬 · 도구 = tool + bronze_tool + iron_tool)\n\n| 해 | 묶음 | 도구 곳간 ÷ 사람 | 옷 곳간 ÷ 사람 | 그해 쓰인 도구 ↔ 받아 온 도구 | 그해 쓰인 옷 ↔ 받아 온 옷 | 도구 값 ÷ 바탕 | 옷 값 ÷ 바탕 |\n|---|---|---|---|---|---|---|---|\n`;
for(const y of [1,5,10]){const top=Object.entries(HM.on).filter(([k])=>+k.split('|')[0]===y).sort((a,b)=>(b[1].t+b[1].c)-(a[1].t+a[1].c)).slice(0,5).map(([k])=>k.split('|')[1]);
 for(const [lab,set] of [['세계',null],['켬에서 도구 · 옷을 가장 많이 받아 온 다섯 ('+top.join(' · ')+')',new Set(top)]]){const s={};for(const a of ['off','on']){const R=TY[a].filter(r=>r[0]===y&&(!set||set.has(r[1])));const o={n:0,t:0,c:0,ut:0,uc:0,ht:0,hc:0,pt:[],pcl:[]};for(const r of R){o.n+=r[2];o.t+=r[3]+r[4]+r[5];o.c+=r[6];o.ut+=r[7]+r[8]+r[9];o.uc+=r[10];if(r[11]!=null&&r[2]>0)o.pt.push(r[11]);if(r[12]!=null&&r[2]>0)o.pcl.push(r[12]);const h=HM[a][y+'|'+r[1]]||{t:0,c:0};o.ht+=h.t;o.hc+=h.c;}s[a]=o;}
  const g=(fn)=>`${fn(s.off)} / ${fn(s.on)}`;
  out+=`| ${y} | ${lab} | ${g(o=>f(o.t/o.n,2))} | ${g(o=>f(o.c/o.n,2))} | ${g(o=>f(o.ut)+' ↔ '+f(o.ht))} | ${g(o=>f(o.uc)+' ↔ '+f(o.hc))} | ${g(o=>f(mean(o.pt),2))} | ${g(o=>f(mean(o.pcl),2))} |\n`;}}
fs.writeFileSync('/tmp/t1809/an09c.md',out);console.log(out);
