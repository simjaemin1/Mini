const {R,byDay,ser,sows}=require('./load');
const vids=Object.keys(R.ser).map(Number).sort((a,b)=>a-b);
const E=120, S0=30, S1=117;
const rows=[];
for(const v of vids){
  const r=byDay[E][v]; if(!r)continue;
  let pk=0,pkd=0;for(let d=S0;d<=S1;d++){const x=byDay[d]&&byDay[d][v];if(x&&x[4]>pk){pk=x[4];pkd=d}}
  let ef=0;for(let d=S0;d<=S1;d++){const x=ser[v][d];if(x&&x[2]>ef)ef=x[2]}
  const pl=sows.filter(s=>s.vid===v&&s.day<=S1).length;
  const r91=byDay[91][v]||[], s91=ser[v][91]||[];
  rows.push({v,pop120:r[11],ef120:(ser[v][E]||[])[2],b120:r[4],fs120:r[18],N120:r[1],pop91:r91[11],ef91:s91[2],b91:r91[4],fs91:r91[18],N91:r91[1],bpk:pk,efpk:ef,pl});
}
module.exports=rows;
if(require.main===module){console.log(JSON.stringify(rows.slice(0,5)));
const t=k=>rows.reduce((s,x)=>s+(x[k]||0),0);
for(const k of ['pop91','ef91','b91','fs91','N91','pop120','ef120','b120','fs120','N120','bpk','efpk','pl'])console.log(k,t(k));}
