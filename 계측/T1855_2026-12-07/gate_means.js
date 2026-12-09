const fs=require('fs');
const C=["n","dead","fd","nat","war","wild","cap","tk","emig","born","in","gone","goneTo","dP","gated","hunger","happyT","K","risk","hap","food","warrior","merchant","carOut","raided"];
const ix=k=>C.indexOf(k);
for(const f of process.argv.slice(2)){
 const rows=fs.readFileSync(f,'utf8').trim().split('\n').map(JSON.parse).filter(r=>r.r);
 const out=[];
 for(const [a,b] of [[101,150],[151,200]]){
  const s={};let cnt=0;const keys=['dP','gated','hunger','happyT','K','risk','hap'];
  for(const k of keys)s[k]=0;let riskV=0,gV=0;
  for(const r of rows){if(r.d<a||r.d>b)continue;for(const v in r.r){cnt++;for(const k of keys)s[k]+=+r.r[v][ix(k)]||0;if(r.r[v][ix('risk')]>0)riskV++;}}
  out.push(a+'-'+b+' '+keys.map(k=>k+'='+(s[k]/cnt).toFixed(3)).join(' ')+' riskVD='+riskV);
 }
 console.log(f+'\n  '+out.join('\n  '));
}
