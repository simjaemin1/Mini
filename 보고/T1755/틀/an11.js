const fs=require('fs');const V=require('/home/user/Mini/sim/economy-sim-v2.js');
const OFF=+(process.env.OFF||0);
const cold=(d)=>V.coldStressOfNight(V.temperatureAt(d+OFF,null,0)-V.CLIMATE.diurnalAmp);
const SEV=['어촌6','어촌13','어촌8','어촌15','어촌16','농촌19','농촌4'];
const f=(x,d=0)=>x==null||!isFinite(x)?'—':(+x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const med=a=>{const b=a.filter(x=>x!=null&&isFinite(x)).sort((p,q)=>p-q);return b.length?b[Math.floor(b.length/2)]:null;};
const pc=(a,b)=>b>0?f(a/b*100,1)+' %':'—';
let s='';const RES={};
for(const seed of ['1020','7']){const D={};for(const a of ['mat','val'])D[a]=JSON.parse(fs.readFileSync(`/tmp/t1755/y/r${seed}${a}.jsonl.daily.json`));
 // check cold set: count no-cold days per year for one village
 const one=D.val.filter(r=>r[1]==='어촌6'&&r[0]>=3650&&r[0]<4015);const nc=one.filter(r=>cold(r[0])===0).length;
 s+=`\n### 시드 ${seed} (추위 0 날 검산: 해 11 어촌6 ${nc}날 · YX 202)\n`;
 for(const a of ['val','mat']){
  const rows=D[a].filter(r=>SEV.includes(r[1])&&r[2]>0&&cold(r[0])===0);
  const sh=rows.filter(r=>r[30]!=null&&r[30]<0.9995);
  const B={use:0,val:0,stand:0,day:0,sap:0,free:0,zero:0};const st=[],sd=[],rt=[],tg=[],tgd=[],ex=[];let storeLess=0,car=0,carOut=0,flowZ=0,subsBind=0;
  for(const r of sh){const fc=r[31],tw=r[32],p=r[24];
   if(fc){st.push(fc[4]*3);const rem=fc[0]-fc[1]-fc[2];sd.push(fc[4]/Math.max(1e-9,fc[0]));if(fc[4]<rem-1e-9)storeLess++;}
   rt.push(r[33]);if(tw){tg.push(tw[7]*3);if(fc)tgd.push(tw[7]/fc[0]);if(!(tw[3]>0))flowZ++;if(tw[0]*tw[1]>=Math.max(tw[2],tw[3],tw[4]))subsBind++;}
   if(r[34]){if(r[34][0]>0)car++;if(r[34][1]>0)carOut++;}
   if(p){const Dd=Math.max(1,p[1]),use=Math.max(0,p[0]-p[3]),rest=Math.max(0,p[3]-p[0]),wU=use/Dd,wV=Math.max(0,p[2]-rest)/Dd,want=wU+wV,stn=Math.max(0,p[4]),dc=p[13],sc=p[14];
    const dcc=dc==null?null:(sc==null?dc:Math.min(dc,sc));const cap=dcc!=null?Math.min(stn,Math.max(0,dcc)):stn/Dd,fu=p[6]*p[5];const m0=Math.min(want,cap,fu);
    if(!(m0>1e-9))B.zero++;else if(m0===fu&&fu<Math.min(want,cap))B.free++;else if(cap<want){if(sc!=null&&sc<dc&&sc<stn)B.sap++;else if(dc!=null&&Math.max(0,dc)<stn)B.day++;else B.stand++;}else if(wU>=wV)B.use++;else B.val++;}}
  const n=sh.length;const all=rows.length;
  s+=`\n**${a==='val'?'㉱':'㉰'} 일곱 마을 · 켠 뒤 해 6 ~ 10 · 추위 없는 날 ${all} 중 땔감 모자란 날 ${n}(${pc(n,all)})**\n`;
  if(n){s+=`- 그날 곳간 나무(땔감 때기 앞) 가운데 ${f(med(st))} kg = 그날 땔감 바람의 ${f(med(sd),2)}날치 · 모자란 날 중 곳간이 그날 땔 몫(바람 − 짚 − 잔가지)보다 적은 날 ${pc(storeLess,n)}\n`;
   s+=`- 값 비(그날 끝) 가운데 ${f(med(rt),2)} · 값 목표 가운데 ${f(med(tg))} kg = 땔감 바람의 ${f(med(tgd),1)}날치 · 목표 항 중 흐름 flowT = 0 인 날 ${pc(flowZ,n)} · 목표가 생존 몫(subs × 30)으로 정해진 날 ${pc(subsBind,n)}\n`;
   s+=`- 그날 벰을 묶은 항: 쓸 양 ${pc(B.use,n)} · 값 ${pc(B.val,n)} · 서 있는 그루 ${pc(B.stand,n)} · 하루 양 ${pc(B.day,n)} · 어린나무 값 상한 ${pc(B.sap,n)} · 일손 ${pc(B.free,n)} · 0 ${pc(B.zero,n)}\n`;
   s+=`- 나무 캐러밴: 그날 이 마을로 오는 나무 짐이 길에 있던 날 ${pc(car,n)} · 이 마을에서 나가는 나무 짐 ${pc(carOut,n)}\n`;}
  RES[seed+a]={n,all,st:med(st),sd:med(sd),rt:med(rt),tg:med(tg),tgd:med(tgd),B,storeLess:storeLess/n,flowZ:flowZ/n,subsBind:subsBind/n,car:car/n,carOut:carOut/n};
  // same days compare
 }
 // ㉰ on the days ㉱ was short
 const key=r=>r[0]+'|'+r[1];const vs=new Set(D.val.filter(r=>SEV.includes(r[1])&&r[2]>0&&cold(r[0])===0&&r[30]<0.9995).map(key));
 const mr=D.mat.filter(r=>vs.has(key(r)));const msh=mr.filter(r=>r[30]<0.9995).length;
 s+=`\n**같은 마을-날 ㉰:** ${mr.length} 날 중 모자란 날 ${msh} · 곳간 나무 가운데 ${f(med(mr.map(r=>r[31]&&r[31][4]*3)))} kg(${f(med(mr.map(r=>r[31]&&r[31][4]/r[31][0])),2)}날치) · 값 비 가운데 ${f(med(mr.map(r=>r[33])),2)} · 벤 kg 가운데 ${f(med(mr.map(r=>r[17])))} ↔ ㉱ ${f(med(D.val.filter(r=>vs.has(key(r))).map(r=>r[17])))}\n`;
}
console.log(s);fs.writeFileSync('/tmp/t1755/an11.res.json',JSON.stringify(RES));
