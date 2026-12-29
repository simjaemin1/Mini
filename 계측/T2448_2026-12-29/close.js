// [T2448] 마을 자정(하늘 시각이 0시를 넘는 분)부터 온 마을 마감 창 길이(2.6분) 동안 손님 자리 · 칸 — node close.js <판 폴더>
const fs=require('fs'),d=process.argv[2],C={임업1:[891,3516],어촌1:[1296,2361],광산4:[1285,1330]};
for(const r of JSON.parse(fs.readFileSync(d+'/run.json')).guests){const h=s=>+s.split(':')[0]+ +s.split(':')[1]/60;let p=null;for(const s of r.segs){if(!s.sky)continue;if(p&&h(s.sky)<h(p.sky)-12){const m=p.start+(24-h(p.sky))*60;   // 하루 24분 → 한 시간 = 60초
 const at=t=>r.pos.filter(x=>x[0]<=t).pop(),D=x=>Math.round(Math.hypot(x[1]-C[r.vname][0],x[2]-C[r.vname][1])),a=at(m),b=at(m+156);console.log(r.vname,'자정',(m/60).toFixed(1),'한복판에서',D(a),'→',D(b),'칸 |',[...new Set(r.segs.filter(x=>x.start>=m-20&&x.start<=m+156).map(x=>x.item))].slice(0,7).join(' · '))}p=s}}
