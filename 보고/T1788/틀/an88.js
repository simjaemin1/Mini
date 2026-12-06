const fs=require('fs');
const FOOD=new Set(['food','wheat','rice','meat','fish','barley','millet','beans','cooked_food','fruit','nuts','shellfish','seaweed']);
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const Y='/tmp/t1788/y/';let out='';const RES={};
const sumFood=t=>{let s=0;if(t)for(const r in t)if(FOOD.has(r))s+=t[r];return s;};
const WHY=['자리 없음','나무가 후보에 없음(문턱)','이익 문(값 · 기회비용)','팔 쪽 식량 없음(떠났으나 귀환 짐이 식량 아님)','섰으나 들여온 식량 < 먹을 것 20 %','들여온 식량 ≥ 먹을 것 20 %','그 밖'];
for(const seed of ['1020','7']){RES[seed]={};
 for(const k of ['cb','ca']){const DV=JSON.parse(fs.readFileSync(`${Y}${k}${seed}.jsonl.dv.json`)),CW=JSON.parse(fs.readFileSync(`${Y}${k}${seed}.jsonl.cw.json`));
  const cw={};for(const r of CW)cw[r[0]+'|'+r[1]]=r;
  const rows=DV.filter(r=>r[0]<365&&r[4]>0&&r[10]!=null&&r[10]>30);
  const B=WHY.map(()=>({n:0,hold:[],fr:[],sub:{}}));
  for(const r of rows){const x=cw[r[0]+'|'+r[1]];const n=r[2];let why,sub='';
   const tag=x?x[9]:{};const fin=sumFood(tag.vimp)+sumFood(tag.home);const fr=n>0?fin/n:0;
   if(fr>=0.2)why=5;
   else if(x&&x[7].length){why=x[7].some(l=>FOOD.has(l[3])||FOOD.has(l[4]))?4:3;sub=x[7].map(l=>l[0]+'→'+(l[3]||'∅')).join(',');}
   else if(!x){why=6;sub='관찰 줄 없음(사람 < 2 · 고립)';}
   else if(x[4]==null){why=0;sub=`cap ${x[2]} · 나가 있음 ${x[3]}`;}
   else if(x[4]==='nocand'||x[5]===0){why=1;sub=x[4];}
   else if(x[4]==='nobest'||x[4]==='opp'){why=2;sub=x[4];}
   else {why=6;sub=x[4];}
   const b=B[why];b.n++;b.hold.push(r[10]);b.fr.push(fr);b.sub[sub.split(',')[0]]=(b.sub[sub.split(',')[0]]||0)+1;}
  RES[seed][k]={tot:rows.length,B:B.map(b=>({n:b.n,hold:med(b.hold),fr:med(b.fr),sub:Object.entries(b.sub).sort((p,q)=>q[1]-p[1]).slice(0,4)}))};
  out+=`\n### ${seed} ${k==='cb'?'㉲':'㉰'} — 해 1 · 굶는 사람 있고 곳간 나무 > 땔감 바람 30날치인 마을-날 ${rows.length}\n\n| 까닭 | 마을-날 | 몫 | 쥔 나무 날치 가운데 | 들여온 식량 ÷ 먹을 것 가운데 | 잦은 가지 |\n|---|---|---|---|---|---|\n`;
  B.forEach((b,i)=>{out+=`| ${WHY[i]} | ${b.n} | ${rows.length?f(b.n/rows.length*100,1)+' %':'—'} | ${f(med(b.hold),1)} | ${f(med(b.fr),3)} | ${Object.entries(b.sub).sort((p,q)=>q[1]-p[1]).slice(0,3).map(([a,c])=>a+' '+c).join(' · ')} |\n`;});
 }
 // 표 ㉯: top 6 starving villages in cb year 1
 const DVb=JSON.parse(fs.readFileSync(`${Y}cb${seed}.jsonl.dv.json`)),DVa=JSON.parse(fs.readFileSync(`${Y}ca${seed}.jsonl.dv.json`));
 const CWb=JSON.parse(fs.readFileSync(`${Y}cb${seed}.jsonl.cw.json`)),CWa=JSON.parse(fs.readFileSync(`${Y}ca${seed}.jsonl.cw.json`));
 const RXb=JSON.parse(fs.readFileSync(`${Y}cb${seed}.jsonl.rx.json`)),RXa=JSON.parse(fs.readFileSync(`${Y}ca${seed}.jsonl.rx.json`));
 const by=(D)=>{const m={};for(const r of D){(m[r[1]]||(m[r[1]]=[])).push(r);}return m;};
 const Bb=by(DVb),Ba=by(DVa);
 const top=Object.keys(Bb).map(n=>{const a=Bb[n];return [n,a[a.length-1][5]-a[0][5]];}).sort((p,q)=>q[1]-p[1]).slice(0,6);
 out+=`\n### ${seed} 표 ㉯ — ㉲ 해 1 가장 굶은 여섯 마을 · 날 0 → ㉲ 첫 굶는 날 누계(㉲ / ㉰)\n\n| 마을 · 해 1 굶어 죽음 ㉲ / ㉰ | 첫 굶는 날 ㉲ / ㉰ | 나무 내보냄 | 식량 들여옴 | 제 캐러밴 떠남 | 나무 일 명-날 | 식량 일꾼 명-날 | 출생 | 그날 곳간 식량 날치 |\n|---|---|---|---|---|---|---|---|---|\n`;
 const agg=[];
 for(const [n,t] of top){const b=Bb[n],a=Ba[n];const fs1=(A)=>{const r=A.find(r=>r[4]>0);return r?r[0]:null;};const d1=fs1(b),d1a=fs1(a);const ta=a[a.length-1][5]-a[0][5];
  const cum=(D,CW,RX)=>{let we=0,fi=0,lc=0,L=0,fw=0,bi=0;for(const r of D){if(r[0]>=d1)break;L+=r[8];fw+=r[7];bi+=r[3];}for(const r of RX){if(r[1]!==n||r[0]>=d1)continue;if(r[2]==='wood'&&r[3]==='exp')we+=r[4];if(FOOD.has(r[2])&&r[3]==='imp')fi+=r[4];}for(const r of CW){if(r[1]!==n||r[0]>=d1)continue;lc+=r[7].length;}const fd=(D.find(r=>r[0]===d1)||[])[6];return {we,fi,lc,L,fw,bi,fd};};
  const cb=cum(b,CWb,RXb),ca=cum(a,CWa,RXa);agg.push({n,cb,ca});const J=(k,d=0)=>f(cb[k],d)+' / '+f(ca[k],d);
  out+=`| ${n} · ${t} / ${ta} | ${d1} / ${d1a==null?'—':d1a} | ${J('we')} | ${J('fi')} | ${J('lc')} | ${J('L')} | ${J('fw')} | ${J('bi')} | ${J('fd',1)} |\n`;}
 const S=(x,k)=>agg.reduce((s,o)=>s+o[x][k],0);out+=`\n여섯 마을 합: 식량 들여옴 ㉲ ${f(S('cb','fi'))} ↔ ㉰ ${f(S('ca','fi'))}(${f((S('cb','fi')/S('ca','fi')-1)*100,0)} %) · 나무 내보냄 ${f(S('cb','we'))} ↔ ${f(S('ca','we'))} · 떠남 ${S('cb','lc')} ↔ ${S('ca','lc')}\n`;
 RES[seed].top=agg;}
console.log(out);fs.writeFileSync('/tmp/t1788/an/an88.res.json',JSON.stringify(RES));
