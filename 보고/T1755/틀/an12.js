const fs=require('fs');const V=require('/home/user/Mini/sim/economy-sim-v2.js');const cold=d=>V.coldStressOfNight(V.temperatureAt(d+1,null,0)-V.CLIMATE.diurnalAmp);
const SEV=['어촌6','어촌13','어촌8','어촌15','어촌16','농촌19','농촌4'];const pc=(a,b)=>b>0?(a/b*100).toFixed(1)+' %':'—';
for(const seed of ['1020','7'])for(const a of ['val','mat']){const D=JSON.parse(fs.readFileSync(`/tmp/t1755/y/r${seed}${a}.jsonl.daily.json`));
 const B={use:0,val:0,stand:0,day:0,sap:0,free:0,zero:0};let n=0,cut=0,rt=[];
 for(const r of D){if(!SEV.includes(r[1])||!(r[2]>0)||cold(r[0])!==0)continue;const p=r[24];if(!p)continue;n++;cut+=r[17];rt.push(r[33]);
  const Dd=Math.max(1,p[1]),use=Math.max(0,p[0]-p[3]),rest=Math.max(0,p[3]-p[0]),wU=use/Dd,wV=Math.max(0,p[2]-rest)/Dd,want=wU+wV,stn=Math.max(0,p[4]),dc=p[13],sc=p[14];
  const dcc=dc==null?null:(sc==null?dc:Math.min(dc,sc));const cap=dcc!=null?Math.min(stn,Math.max(0,dcc)):stn/Dd,fu=p[6]*p[5];const m0=Math.min(want,cap,fu);
  if(!(m0>1e-9))B.zero++;else if(m0===fu&&fu<Math.min(want,cap))B.free++;else if(cap<want){if(sc!=null&&sc<dc&&sc<stn)B.sap++;else if(dc!=null&&Math.max(0,dc)<stn)B.day++;else B.stand++;}else if(wU>=wV)B.use++;else B.val++;}
 rt.sort((p,q)=>p-q);
 console.log(seed,a,'no-cold days',n,'cut kg/day',(cut/n).toFixed(1),'price med',rt[Math.floor(rt.length/2)].toFixed(2),Object.entries(B).map(([k,x])=>k+' '+pc(x,n)).join(' · '));}
// net imports
for(const seed of ['1020','7'])for(const a of ['mat','val']){const YS=JSON.parse(fs.readFileSync(`/tmp/t1755/y/r${seed}${a}.jsonl.ys.json`));let imp=0,exp=0,use=0;for(const n of SEV)for(let y=11;y<=15;y++){const s=YS[n][y];imp+=s.imp;exp+=s.exp;use+=s.fuel+s.house+s.build+s.smelt+s.kiln+s.bow;}console.log(seed,a,'gross imp/use',(imp/use*100).toFixed(1),'net',((imp-exp)/use*100).toFixed(1));}
