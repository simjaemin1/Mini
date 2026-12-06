const fs=require('fs');const FA=require('/tmp/t1755/fa.json');const DIR=process.env.DIR||'/tmp/t1746/y',PFX=process.env.PFX||'d';
const SEV=['어촌6','어촌13','어촌8','어촌15','어촌16','농촌19','농촌4'];
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{const b=a.filter(x=>isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
let s='';const res={};
for(const seed of ['1020','7']){const vils=fs.readFileSync('/tmp/t1755/vils'+seed,'utf8').trim().split(',');const A={};
 for(const a of ['mat','val']){const P=`${DIR}/${PFX}${seed}${a}.jsonl`;A[a]={YS:JSON.parse(fs.readFileSync(P+'.ys.json')),YX:JSON.parse(fs.readFileSync(P+'.yx.json')),L:fs.readFileSync(P,'utf8').trim().split('\n').map(JSON.parse)};}
 // comparison villages: thin, not in SEV, shNC val-mat <=0 over years 11-15, biggest pop
 const dd=vils.filter(n=>!SEV.includes(n)).map(n=>{let m=0,v=0;for(let y=11;y<=15;y++){m+=A.mat.YX[n][y].shNC;v+=A.val.YX[n][y].shNC;}const p=A.mat.L.find(z=>z.year===15).vil.find(z=>z[0]===n)[1];return {n,d:v-m,p};});
 const cmp=(process.env['CMP'+seed]?process.env['CMP'+seed].split(','):dd.filter(x=>x.d<=0).sort((p,q)=>q.p-p.p).slice(0,3).map(x=>x.n));
 res[seed]={cmp};
 s+=`\n### 시드 ${seed} — 마을-해(켠 뒤 해 6 ~ 10 = 세계 해 11 ~ 15 · ㉰ / ㉱ · kg)\n\n견줄 마을(얇고 ㉱ 에서 추위 없는 모자람이 안 는 곳 · 사람 많은 셋): ${cmp.join(' · ')}\n\n| 마을 · 켠 뒤 해 | 사람 | 땔감으로 땐 나무 | 목재로 쓴 나무(집 · 짓기 · 제련 · 가마 · 활) | ⓐ 다 자란 뒤 돌림 | 그해 다시 자란 kg(지금 꼴) | 벤 kg | 벤 그루 어린나무 몫 | 들여온 | 내보낸 | 해 끝 숲 | (땐 + 쓴) ÷ ⓐ |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
 const ratios={sev:[],cmp:[]};const impSh={mat:[0,0],val:[0,0]};
 for(const n of SEV.concat(cmp)){for(let y=11;y<=15;y++){const row=['mat','val'].map(a=>{const ys=A[a].YS[n][y],yx=A[a].YX[n][y],l=A[a].L.find(z=>z.year===y).vil.find(z=>z[0]===n);const burn=ys.fuel*3,tim=(ys.house+ys.build+ys.smelt+ys.kiln+ys.bow)*3;return {pop:l[1],burn,tim,rg:ys.rgKg,cut:ys.cutKg,sap:yx.sapCut/(yx.sapCut+yx.matCut||1),imp:ys.imp*3,exp:ys.exp*3,end:l[7],r:(burn+tim)/FA[n][1]};});
   ['mat','val'].forEach((a,i)=>{(SEV.includes(n)?ratios.sev:ratios.cmp).push(row[i].r);if(SEV.includes(n)){impSh[a][0]+=row[i].imp;impSh[a][1]+=row[i].burn+row[i].tim;}});
   const J=(fn,d=0)=>row.map(o=>f(fn(o),d)).join(' / ');
   s+=`| ${n} · ${y-10+5} | ${J(o=>o.pop)} | ${J(o=>o.burn)} | ${J(o=>o.tim)} | ${f(FA[n][1])} | ${J(o=>o.rg)} | ${J(o=>o.cut)} | ${J(o=>o.sap*100)} % | ${J(o=>o.imp)} | ${J(o=>o.exp)} | ${J(o=>o.end,2)} | ${J(o=>o.r,2)} |\n`;}}
 s+=`\n(땐 + 쓴) ÷ ⓐ 가운데: 일곱 마을 ${f(med(ratios.sev),2)} · 견줄 마을 ${f(med(ratios.cmp),2)} · 일곱 마을 들여온 ÷ (땐 + 쓴) ㉰ ${f(impSh.mat[0]/impSh.mat[1]*100,1)} % / ㉱ ${f(impSh.val[0]/impSh.val[1]*100,1)} %\n`;
 res[seed].sev=med(ratios.sev);res[seed].cmp2=med(ratios.cmp);res[seed].imp=[impSh.mat[0]/impSh.mat[1],impSh.val[0]/impSh.val[1]];}
console.log(s);fs.writeFileSync('/tmp/t1755/yt.res.json',JSON.stringify(res));
