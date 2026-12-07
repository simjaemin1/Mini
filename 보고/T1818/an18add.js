// T1818 덧붙임: 어린나무 문이 열린 날(그날 어린나무 벰 > 0) 앞 사흘 — 누가 나무를 가져갔나(T1802 해 1 날 줄 · 끔 ↔ 켬 · 농촌5 · 어촌13)
const fs=require('fs');const Y='/tmp/t1802/y/';const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
let out='\n| 마을 | 판 | 어린나무 벤 날 | 어린나무 벤 양 | 앞 사흘 나감 합: 땔감 탐 · 손님이 사 감 · 제 원정 · 그 밖(자급 · 집 · 썩음) | 앞 사흘 들어옴: 받아 온 나무 · 손님이 내려놓음 · 벤 양 | 그날 곳간 · 값 ÷ 바탕(가운데) |\n|---|---|---|---|---|---|---|\n';
const J={};
for(const n of ['농촌5','어촌13'])for(const arm of ['off','on']){const P=Y+'f1020'+arm+'.jsonl';
 const D={};for(const r of JSON.parse(fs.readFileSync(P+'.daily.json')))if(r[1]===n)D[r[0]]=r;
 const T={};for(const r of JSON.parse(fs.readFileSync(P+'.cw.json')))if(r[1]===n)T[r[0]]=r[9]||{};
 const RX={};for(const r of JSON.parse(fs.readFileSync(P+'.rx.json')))if(r[1]===n&&r[2]==='wood'){const o=RX[r[0]]||(RX[r[0]]={exp:0,imp:0});o[r[3]]+=r[4];}
 const PR={};for(const r of JSON.parse(fs.readFileSync(P+'.dv.json')))if(r[1]===n)PR[r[0]]=r[15];
 const days=JSON.parse(fs.readFileSync(P+'.cv.json')).filter(r=>r[1]===n&&r[2]>1e-9).map(r=>[r[0]-1,r[2]]);
 const S={fuel:0,vexp:0,own:0,etc:0,home:0,vimp:0,cut:0};let sap=0;const st=[],pr=[];
 for(const [d,s] of days){sap+=s;for(let k=d-3;k<d;k++){const r=D[k];if(!r)continue;const t=T[k]||{};const vx=((t.vexp||{}).wood||0),hm=((t.home||{}).wood||0),vi=((t.vimp||{}).wood||0);const ex=(RX[k]||{}).exp||0;
   S.fuel+=r[16];S.vexp+=vx;S.own+=Math.max(0,ex-vx);S.etc+=r[19]+r[20]+r[18];S.home+=hm;S.vimp+=vi;S.cut+=r[17];}
  if(D[d]){st.push(D[d][11]);}if(PR[d]!=null)pr.push(PR[d]);}
 const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:null;};const out_=S.fuel+S.vexp+S.own+S.etc;const pc=x=>f(100*x/out_,0)+' %';
 J[n+arm]={days:days.length,sap,S};
 out+=`| ${n} | ${arm==='on'?'켬':'끔'} | ${days.length} | ${f(sap)} | ${f(S.fuel)} (${pc(S.fuel)}) · ${f(S.vexp)} (${pc(S.vexp)}) · ${f(S.own)} (${pc(S.own)}) · ${f(S.etc)} (${pc(S.etc)}) | ${f(S.home)} · ${f(S.vimp)} · ${f(S.cut)} | ${f(med(st))} · ${f(med(pr),2)} |\n`;}
fs.writeFileSync('/tmp/t1818/an18add.md',out);console.log(out);
