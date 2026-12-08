const {R,DAYS,byDay,ser}=require('./load');
const fday={};for(const o of DAYS)fday[o.day]=o.f;
const V=[46,22,32,25,33];
const avg=(v,tag,d0,d1)=>{let s=0,n=0;for(let d=d0;d<=d1;d++){const a=fday[d]&&fday[d][v]&&fday[d][v][tag];if(a)s+=a[0]-a[1];n++}return s/n};
for(const v of V){
  console.log('== village',v);
  for(const d of [91,106,121]){
    const r=byDay[d][v],s=ser[v][d];const j=R.jobs[v]&&R.jobs[v][d];
    const fisher=j?j.fisher:null;
    console.log(JSON.stringify({day:d,pop:s[1],econFarmer:s[2],bodies:r[4],fisherJobs:fisher,forager:j?j.forager:null,mason:j?j.mason:null,standN:r[1],ripeR:r[2],farmSet:r[18],fe:r[12],feDays:+(r[12]/s[1]).toFixed(1),fishProdPerDay15:+avg(v,'prod:f',d-14,d).toFixed(2),grainProdPerDay15:+avg(v,'prod:g',d-14,d).toFixed(2),fishPerFisher:fisher?+(avg(v,'prod:f',d-14,d)/fisher).toFixed(3):null,hSow:r[6],hHarv:r[5]}));
  }
  const sw=R.sw[v];if(sw){const o={};for(const w of [2,3,4]){if(sw[w])o[w]=sw[w]}console.log('sw windows(30d: w2=d61-90,w3=d91-120,w4=d121-150)',JSON.stringify(o))}
}
// ser farmer count when switched: when did econ farmers fall
for(const v of V){const a=[];for(let d=91;d<=125;d+=2)a.push(ser[v][d][2]);console.log(v,'econ farmers d91..125 step2:',a.join(','))}
// mismatch direction
let up=0,dn=0;for(const d in byDay)for(const v in byDay[d]){const s=ser[v]&&ser[v][d];if(!s)continue;const e=s[2],b=byDay[d][v][4];if(e>b)up++;else if(b>e)dn++}console.log('ef>bodies',up,'bodies>ef',dn);
