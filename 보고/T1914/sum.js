const r=JSON.parse(require("fs").readFileSync(process.argv[2]));
if(r.err)console.log("ERR",r.err);
const gc=r.rows.map(w=>w.gc).filter(x=>x!=null);
const fw=r.rows.reduce((a,w)=>a+Object.values(w.fw||{}).reduce((x,y)=>x+y,0),0)+Object.values(r.fwEnd||{}).reduce((x,y)=>x+y,0);
console.log(JSON.stringify({qTick:r.qTick,gcMax:Math.max(...gc),gc:gc,ticks:r.rows.map(w=>w.ticks),tmax:r.rows.map(w=>w.tmax),forcedRows:fw,t1899:r.t1899}));
const agg={};for(const w of r.rows)for(const k in w.fw)agg[k]=(agg[k]||0)+w.fw[k];for(const k in r.fwEnd||{})agg["END "+k]=r.fwEnd[k];
for(const [k,v] of Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,6))console.log(v,k);
