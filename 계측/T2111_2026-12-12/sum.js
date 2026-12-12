const fs=require('fs');
for(const n of process.argv.slice(2)){const L=fs.readFileSync(n+'.live.jsonl','utf8').trim().split('\n').map(JSON.parse);
const lab={};let p99=[],p50=[],mx=0,errs=0;for(const x of L){for(const[k,v]of Object.entries(x.lab||{}))lab[k]=(lab[k]|0)+v;p99.push(x.loop.p99);p50.push(x.loop.p50);mx=Math.max(mx,x.loop.max);errs=x.errs;}
const s=a=>[...a].sort((x,y)=>x-y),med=a=>s(a)[a.length>>1];
const a=L[0],z=L[L.length-1];
console.log(n,{n:L.length,start:{d:a.d,pop:a.pop,fe:a.fe,wood:a.wood,farm:a.farm,sites:a.sites},end:{d:z.d,pop:z.pop,fd:z.fd,fe:z.fe,wood:z.wood,farm:z.farm,sites:z.sites,bodies:z.bodies},t1422:z.t1422&&{ask:z.t1422.ask,rest:z.t1422.rest,build:z.t1422.build,clear:z.t1422.clear,terr:z.t1422.terr,food:z.t1422.food,wood:z.t1422.wood,why:z.t1422.why,pd:z.t1422.pd},lab2s:lab,loopP50med:med(p50),loopP99med:med(p99),loopP99max:Math.max(...p99),loopMax:mx,errs});}
