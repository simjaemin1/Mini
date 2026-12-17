// an53.js 끔=tag 켬=tag [켬2=tag ...] — 세계 표 · 차 큰 마을 다섯 · 답 ⓐ ⓑ 셈
const fs=require('fs');const D='/home/user/t2053/';
const ld=(t)=>{const f=fs.readdirSync(D).find(x=>x.startsWith(t+'.o53.')&&!x.endsWith('err'));const O=JSON.parse(fs.readFileSync(D+f));let S={};try{const s=D+'sbc/'+t;const g=fs.readdirSync(s).find(x=>/^sbc-\d+\.json$/.test(x));const j=JSON.parse(fs.readFileSync(s+'/'+g));S={pop:j.eight.pop,empty:j.empty,be:j.bodyExit,tk:j.tradersKilled,bandit:j.bandit};try{S.fd=JSON.parse(fs.readFileSync(s+'/'+g.replace('.json','.fd-deaths.json'))).fdDeadTot}catch(e){}}catch(e){}return {t,O,S};};
const runs=process.argv.slice(2).map(a=>{const [l,t]=a.split('=');return Object.assign(ld(t),{l});});
const names=Object.keys(runs[0].O.D[runs[0].O.D.length-1][1]);
const at=(R,d)=>{const r=R.O.D.find(q=>q[0]===d);return r?r[1]:null;};
const sumAt=(R,d,i)=>{const r=at(R,d);return r?Object.values(r).reduce((q,x)=>q+x[i],0):null;};
const born=(R,n)=>R.O.D.reduce((q,[d,row])=>q+(d>1&&row[n]?row[n][14]:0),0);
const f0=x=>x==null?'-':Math.round(x).toLocaleString('en-US');
console.log('## 세계 수\n\n| 판 | 사람 100 · 200 · 300 · 400 | 판 사람 | 출생 누계 | 죽음 econ 누계 | 굶음 | 싸움(_warDeadTot) | 늙음(_natDeadTot) | 떠남 누계 | 몸 죽음(굶 · 늙 · 싸움 · 도적 손) | 행상 피살 | 집 덫 100 · 250 · 400 | 빈 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for(const R of runs){const L=R.O.D[R.O.D.length-1][0];const tr=d=>{const x=R.O.TRAP.find(q=>q[0]===d);return x?x[1]:'-'};const B=names.reduce((q,n)=>q+born(R,n),0);const be=(R.S.be&&R.S.be.died)||{};
 console.log(`| ${R.l} | ${[100,200,300,400].map(d=>f0(sumAt(R,d,0))).join(' · ')} | ${f0(R.S.pop)} | ${f0(B)} | ${f0(sumAt(R,L,19))} | ${f0(sumAt(R,L,20))} | ${f0(sumAt(R,L,21))} | ${f0(sumAt(R,L,23))} | ${f0(sumAt(R,L,22))} | ${[be.starve,be.old,be.war,be.bandit_other].join(' · ')} | ${R.S.tk??'-'} | ${tr(100)} · ${tr(250)} · ${tr(400)} | ${R.S.empty??'-'} |`);}
console.log('\n## 세계 나무 짐(50날 걸음 · tradeLog 나무 줄 = 끝난 길 · 털림 = raided)\n\n| 판 | '+[50,100,150,200,250,300,350,400].map(d=>'~'+d).join(' | ')+' | 합 |\n|---|'+'---|'.repeat(9));
for(const R of runs){const c=[];let tn=0,ta=0,tr=0;for(let d=50;d<=400;d+=50){let n=0,a=0,r=0;for(const w of R.O.WW)if(w[0]>d-50&&w[0]<=d){n+=w[1];a+=w[2];r+=w[3];}tn+=n;ta+=a;tr+=r;c.push(`${n} · ${f0(a)} · ${r}`);}console.log(`| ${R.l} | ${c.join(' | ')} | ${tn} · ${f0(ta)} · ${tr} |`);}
console.log('\n(칸 = 짐 수 · 양 · 털린 수)');
// 쌍 견줌
const pair=(A,B)=>{const LA=at(A,400),LB=at(B,400);const rows=names.map(n=>{const gB=B.O.D.filter(([d,r])=>d>100&&r[n]).reduce((q,[d,r])=>q+r[n][3],0),nB=B.O.D.filter(([d,r])=>d>100&&r[n]).length;const gA=A.O.D.filter(([d,r])=>d>100&&r[n]).reduce((q,[d,r])=>q+r[n][3],0);return {n,dN:(LB[n]?LB[n][0]:0)-(LA[n]?LA[n][0]:0),dB:born(B,n)-born(A,n),gB:gB/nB,gA:gA/nB,dDead:(LB[n][19]-LA[n][19]),dWar:(LB[n][21]-LA[n][21]),dFd:(LB[n][20]-LA[n][20]),dEm:(LB[n][22]-LA[n][22])};});
 const tot=k=>rows.reduce((q,r)=>q+r[k],0);console.log(`\n### ${A.l} → ${B.l}\n\n사람 Δ ${tot('dN')} · 출생 Δ ${tot('dB')} · econ 죽음 Δ ${tot('dDead')}(굶음 ${tot('dFd')} · 싸움 ${tot('dWar')}) · 떠남 Δ ${tot('dEm')}`);
 const g=rows.filter(r=>r.gB>=0.5),ng=rows.filter(r=>r.gB<0.5);const s=(a,k)=>a.reduce((q,r)=>q+r[k],0);
 console.log(`집 문이 날 101 ~ 400 의 절반 넘게 닫힌 마을(${B.l}) ${g.length} 곳: 출생 Δ ${s(g,'dB')} · 사람 Δ ${s(g,'dN')} / 나머지 ${ng.length} 곳: 출생 Δ ${s(ng,'dB')} · 사람 Δ ${s(ng,'dN')}`);
 const neg=rows.filter(r=>r.dB<0),gn=neg.filter(r=>r.gB>=0.5);console.log(`출생이 준 마을 ${neg.length} 곳의 준 출생 ${s(neg,'dB')} 가운데 집 문 절반 넘게 닫힌 마을 몫 ${s(gn,'dB')}(${neg.length?Math.round(100*s(gn,'dB')/s(neg,'dB')):0} %)`);
 const top=rows.slice().sort((a,b)=>a.dN-b.dN).slice(0,5);console.log('가장 준 다섯: '+top.map(r=>`${r.n} ${r.dN}(출생 ${r.dB} · 문 ${A.l} ${Math.round(r.gA*100)} % → ${B.l} ${Math.round(r.gB*100)} %)`).join(' · '));return top.map(r=>r.n);};
const tops=[];for(let k=1;k<runs.length;k++){if(runs[k].l.startsWith(runs[0].l.slice(0,-1))||true){}}
module.exports={pair};
const pairs=(process.env.PAIRS||'').split(',').filter(Boolean).map(p=>p.split('>').map(l=>runs.find(r=>r.l===l)));
const V=new Set();for(const [A,B] of pairs){for(const n of pair(A,B))V.add(n+'|'+A.l+'|'+B.l);}
// 마을 날 줄
console.log('\n## 차 큰 마을 날 줄(50날 걸음)\n');
for(const key of V){const [n,la,lb]=key.split('|');console.log(`\n### ${n} (${la} ↔ ${lb})\n\n| 판 | 날 | 사람 | 집 칸 | 집 문 닫힌 날 | 곳간 나무(평균) | 들어온 나무(실어 옴 · 되사 옴) | 털린 나무 | 나무꾼(평균) | 출생 | 싸움 죽음 누계 |\n|---|---|---|---|---|---|---|---|---|---|---|`);
 for(const R of runs.filter(r=>r.l===la||r.l===lb)){const Dd=R.O.D;for(let d=50;d<=400;d+=50){const W=Dd.filter(q=>q[0]>d-50&&q[0]<=d&&q[1][n]);if(!W.length)continue;const e=W[W.length-1][1][n];let g=0,wd=0,inn=0,own=0,rd=0,lj=0,b=0;for(const [dd,Rw] of W){const x=Rw[n];g+=x[3];wd+=x[7];inn+=x[8];own+=x[9];rd+=x[10];lj+=x[11];if(dd>1)b+=x[14];}const k=W.length;
  console.log(`| ${R.l} | ${d} | ${e[0]} | ${e[1].toFixed(1)} | ${g}/${k} | ${(wd/k).toFixed(1)} | ${inn.toFixed(0)} · ${own.toFixed(0)} | ${rd.toFixed(0)} | ${(lj/k).toFixed(1)} | ${b} | ${e[21]} |`);}}}
