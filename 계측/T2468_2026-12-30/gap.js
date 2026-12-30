const R=[];for(const f of process.argv.slice(3))for(const l of require('fs').readFileSync(f,'utf8').trim().split('\n')){const r=JSON.parse(l);if(r.now)R.push(r)}const k=process.argv[2];
const T=(q)=>q.why==='끝'?q.t:9999;
const p=(t,L)=>{console.log('--',t);for(const r of L.slice(0,12))console.log(r.v,r.w,r.i,r.b,r.rest,'최적',r.opt&&r.opt.how,Math.round(r.opt&&r.opt.가),'앞',Math.round(r.now['앞'].t),r.now['앞'].log.join(),'|',r.now[k].why,Math.round(r.now[k].t),r.now[k].log.join())};
p('느려짐',R.filter(r=>r.now['앞'].why==='끝'&&T(r.now[k])>r.now['앞'].t+1).sort((a,b)=>(T(b.now[k])-b.now['앞'].t)-(T(a.now[k])-a.now['앞'].t)));
p('최적과 먼 것',R.filter(r=>r.opt&&T(r.now[k])<9999).sort((a,b)=>(b.now[k].t-b.opt.가)-(a.now[k].t-a.opt.가)));
