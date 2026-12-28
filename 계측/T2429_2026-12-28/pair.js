// T2429 짝 판 자 — node pair.js 켬=run.json 끔=run.json (임업1 손님)
// 짝 판 표: 큰 놈(창 111ms) · 던진 번 · 낚은 마리당 분 · 큰 놈 뺀 셈 · 먹기 미룬 분
const fs=require('fs');
for(const a of process.argv.slice(2)){const [n,f]=a.split('=');const j=JSON.parse(fs.readFileSync(f)),r=(j.guests||[j]).find(g=>g.vname==='임업1');
 const b=r.fish.bites,big=b.filter(x=>x.win<200),got=b.filter(x=>String(x.res).startsWith('낚음')).length,miss=b.filter(x=>x.win>=200&&!String(x.res).startsWith('낚음')).length;
 const S=r.segs.map(s=>({t:s.start??s[0],dur:s.dur,item:s.item,guide:s.guide||''}));
 for(let i=0;i<S.length;i++)if(S[i].dur==null)S[i].dur=((S[i+1]||{t:3600}).t-S[i].t);
 const fish=S.filter(s=>/물고기 낚기/.test(s.item)).reduce((t,s)=>t+s.dur,0)/60;
 const hu=r.sick.filter(q=>q[1]&&typeof q[1].hu==='number');const low=(k)=>hu.reduce((t,q,i)=>t+(q[1].hu<k&&hu[i+1]?hu[i+1][0]-q[0]:0),0)/60;
 const per=fish/b.length;
 const c={};(r.catches||[]).forEach(x=>c[x[1]]=(c[x[1]]||0)+1);
 console.log(n,'던짐',r.fish.casts,'문 것',b.length,'큰 놈',big.length,'낚음',got,'그밖 놓침',miss,'| 낚기 칸 분',fish.toFixed(1),'던진 번당',per.toFixed(2),'마리당',(fish/got).toFixed(2),'큰 놈 뺀 마리당',((fish-per*big.length)/got).toFixed(2),'| 허기<40 분',low(40).toFixed(1),'<45',low(45).toFixed(1),'평균',(hu.reduce((t,q)=>t+q[1].hu,0)/hu.length).toFixed(1),JSON.stringify(c));
 // 먹기 미룬 분 = 걸어 둔 것 없이 낚는 토막에서, 구울 만한 첫 마리를 낚은 때부터 그 토막이 끝날 때까지
 let hold=0,n2=0;const C=(r.catches||[]);
 for(let i=0;i<S.length;i++){ if(!(/물고기 낚기/.test(S[i].item)&&!/걸어 두었습니다/.test(S[i].guide)))continue; let k=i;while(S[k+1]&&/물고기 낚기|물가로 가기/.test(S[k+1].item)&&!/걸어 두었습니다/.test(S[k+1].guide))k++;
  const e=S[k].t+S[k].dur,c0=C.find(x=>x[0]>=S[i].t&&x[0]<=e+2&&x[1]!=='minnow');if(c0){hold+=Math.max(0,e-c0[0]);n2++} i=k;}
 console.log('   먹기 미룬 분',(hold/60).toFixed(1),'토막',n2,'낚은 kg',C.reduce((t,x)=>t+(+x[2]||0),0).toFixed(1),'낚기 칸 분당 kg',(C.reduce((t,x)=>t+(+x[2]||0),0)/fish).toFixed(2));
}
