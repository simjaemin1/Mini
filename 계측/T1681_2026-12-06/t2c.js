const {R,byDay}=require('./load');const rows=require('./t2b');
const clr={};for(const e of R.clearEv){const k=e[1];(clr[k]=clr[k]||[]).push(e[4]);}
const hSow=9.5,hWeed=350/6*0.025,hHarv=7.125,hClr=6,hOther=5/3600;
let tot={need:0,bd:0};const per=[];
for(const x of rows){let bd=0,need=0,sow=0,weed=0,harv=0;
 for(let d=30;d<=117;d++){const r=byDay[d][x.v];if(!r)continue;bd+=r[4];sow+=r[6];weed+=r[7];harv+=r[5];need+=r[6]*hSow+r[7]*hWeed+r[5]*hHarv+(r[8]+r[9])*hOther;}
 const c=(clr[x.v]||[]).filter(d=>d>=30&&d<=117).length;need+=c*hClr;
 per.push({v:x.v,bd,need,c,sow,weed,harv});tot.need+=need;tot.bd+=bd;}
console.log('world body-days',tot.bd,'need h',tot.need.toFixed(0),'avail@8h',tot.bd*8,'avail@12h',tot.bd*12,'util@8',(tot.need/(tot.bd*8)).toFixed(3),'util@12',(tot.need/(tot.bd*12)).toFixed(3));
const u12=per.filter(p=>p.bd>0).map(p=>p.need/(p.bd*12));u12.sort((a,b)=>a-b);
console.log('villages with bodies',u12.length,'median util12',u12[Math.floor(u12.length/2)].toFixed(3),'>=1:',u12.filter(x=>x>=1).length,'>=0.8:',u12.filter(x=>x>=0.8).length);
const u8=per.filter(p=>p.bd>0).map(p=>p.need/(p.bd*8));console.log('util8 >=1:',u8.filter(x=>x>=1).length);
console.log(JSON.stringify(per.filter(p=>p.bd>0&&p.need/(p.bd*12)>=0.8).map(p=>[p.v,p.bd,Math.round(p.need),(p.need/(p.bd*12)).toFixed(2)])));
// sow counts days 30-117 total
console.log('sow total',per.reduce((s,p)=>s+p.sow,0),'weed',per.reduce((s,p)=>s+p.weed,0),'harv(30-117)',per.reduce((s,p)=>s+p.harv,0),'clear events',per.reduce((s,p)=>s+p.c,0));
module.exports=per;
