const {R,byDay,ser,sows}=require('./load');
const vids=Object.keys(R.ser).map(Number).sort((a,b)=>a-b);
const W0=30,W1=117,E=120;
// clear events per village
const clr={};for(const e of R.clearEv){(clr[e[1]]=clr[e[1]]||[]).push(e[4]);}
const rows=[];
for(const v of vids){
  const r=byDay[E][v];if(!r)continue;
  let bpk=0,bsum=0,efpk=0,nd=0;
  for(let d=W0;d<=W1;d++){const x=byDay[d]&&byDay[d][v];if(x){bsum+=x[4];if(x[4]>bpk)bpk=x[4];nd++}const s=ser[v][d];if(s&&s[2]>efpk)efpk=s[2];}
  const pl=sows.filter(s=>s.vid===v&&s.day<=W1).length;
  const pl2=sows.filter(s=>s.vid===v&&s.day>=213&&s.day<=274).length;
  const fs=r[18], pop=r[11];
  const c=clr[v]||[];const cl120=c.filter(d=>d<=E).length, clLate=c.filter(d=>d>E).length;
  // day first bodies 0 after peak
  let b0=null;for(let d=W0;d<=W1;d++){const x=byDay[d][v];if(x&&x[4]===0&&bpk>0&&d>W0){b0=d;break}}
  // sow after day 100 count
  rows.push({v,pop,pop91:byDay[91][v][11],ef91:ser[v][91][2],efE:ser[v][E][2],bE:r[4],bpk,bmean:bsum/Math.max(1,nd),fs,pl,U:fs-pl,pl2,cl120,clLate,N120:r[1]});
}
module.exports=rows;
if(require.main===module){
const T=k=>rows.reduce((s,x)=>s+x[k],0);
console.log('villages',rows.length);
for(const k of['pop91','pop','ef91','efE','bE','bpk','fs','pl','U','pl2','cl120','clLate'])console.log(k,T(k));
console.log('bmean sum',T('bmean').toFixed(1));
const U=rows.filter(x=>x.U>0);console.log('villages U>0',U.length,'U sum',U.reduce((s,x)=>s+x.U,0));
const noB=rows.filter(x=>x.bpk===0);console.log('villages no body at all in window',noB.length,'their fs',noB.reduce((s,x)=>s+x.fs,0),'planted',noB.reduce((s,x)=>s+x.pl,0),'pop',noB.reduce((s,x)=>s+x.pop,0));
const wB=rows.filter(x=>x.bpk>0);console.log('with bodies: fs',wB.reduce((s,x)=>s+x.fs,0),'planted',wB.reduce((s,x)=>s+x.pl,0),'U',wB.reduce((s,x)=>s+x.U,0), 'pop', wB.reduce((s,x)=>s+x.pop,0));
console.log('U among with-bodies by village (U>5):',JSON.stringify(wB.filter(x=>x.U>5).map(x=>[x.v,x.U,x.fs,x.pl,x.bpk,x.bE])));
console.log('per-person (pop120):',(T('pl')/T('pop')).toFixed(2),'(pop91):',(T('pl')/T('pop91')).toFixed(2),'per farmer-peak:',(T('pl')/T('bpk')).toFixed(2),'per mean body:',(T('pl')/T('bmean')).toFixed(2));
console.log('tilled per person pop120',(T('fs')/T('pop')).toFixed(2),'pop91',(T('fs')/T('pop91')).toFixed(2));
}
