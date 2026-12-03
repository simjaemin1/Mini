const raw=require('./raw2_all.json'),after=require('./after2_400_t17.json'),before=require('./before_T1569_t17.json'),B=require('../T1569_2026-12-03/raw.json'),A1=require('./after_400_t17.json');
const V='농촌10';const rows=raw.days.filter(x=>x.v===V);const at=d=>rows.find(r=>r.day===d);const fm=d=>{const r=at(d);return r?(r.jobs.farmer||0):'-'};
const w=rows.filter(r=>r.day>=150&&r.day<=200);const mn=w.reduce((a,r)=>(r.jobs.farmer||0)<a.v?{v:r.jobs.farmer||0,d:r.day}:a,{v:1e9,d:0});
console.log('농촌10 농부 162='+fm(162)+' 165='+fm(165)+' min='+mn.v+'@'+mn.d+' 400='+fm(400)+' N162='+(at(162)||{}).N);
const sw=raw.sw.filter(e=>e.v===V&&e.day>=140&&e.day<=200&&e.from==='farmer');console.log('농부 이탈 전직 140~200',sw.length);
const c=(k,f)=>console.log(k,'before',f(before),'판1',f(A1),'판2',f(after));
c('인구',j=>j.base.pop);c('빈 마을',j=>j.vpop.filter(x=>!x.pop).length+'['+j.vpop.filter(x=>!x.pop).map(x=>x.name)+']');c('굶어 죽음',j=>j.fdDeadTot);c('도구 재고/부족',j=>j.tool.stock+'/'+j.tool.short);
console.log('stat',JSON.stringify(raw.stat));
const bm=new Map(before.vpop.map(x=>[x.name,x.pop]));const d=after.vpop.map(x=>[x.name,bm.get(x.name),x.pop,x.pop-bm.get(x.name)]).sort((p,q)=>p[3]-q[3]);
console.log('인구 하락 top6',JSON.stringify(d.slice(0,6)));
// per-village starve deaths after vs before (농촌 + 임업4 after only)
const cnt=(R)=>{const m={};R.deaths.filter(e=>/starve|famine/.test(e.cause)).forEach(e=>m[e.v]=(m[e.v]||0)+1);return m};
const ca=cnt(raw),cb=cnt(B);const inc=Object.keys(ca).map(v=>[v,cb[v]||0,ca[v],ca[v]-(cb[v]||0)]).sort((x,y)=>y[3]-x[3]);console.log('굶음 증가 top6 (전,후,Δ)',JSON.stringify(inc.slice(0,6)),'기록된 마을 합 전',Object.values(cb).reduce((a,b)=>a+b,0),'후',Object.values(ca).reduce((a,b)=>a+b,0));
const L=raw.last;const cov=L.filter(x=>x.N>0&&x.stock<x.td*0.7),sh=cov.filter(x=>x.stone<x.work);console.log('마을',L.length,'cov<0.7',cov.length,'∧돌모자람',sh.length,sh.map(x=>x.v+' N'+x.N+' 돌'+x.stone.toFixed(0)+'<'+x.work.toFixed(0)+' 도구'+x.stock.toFixed(0)+'/'+x.td).join('; '));
const jb=j=>['farmer','forager','hunter','lumberjack','mason'].map(k=>k[0]+(j[k]||0)).join('');
for(const [n,R] of [['판2',raw],['전',B]]){const r=R.days.find(x=>x.v==='농촌13'&&x.day===220);console.log('농촌13 220',n,r?'N'+r.N+' 농부'+(r.jobs.farmer||0)+' 채집'+(r.jobs.forager||0)+' '+jb(r.jobs):'-');}
