const path=require('path'),Module=require('module'),fs=require('fs'),crypto=require('crypto');
const V2F='/home/user/bg/sim/economy-sim-v2.js'; const OUT=process.env.DH_OUT; if(!OUT||!/zone\.js$/.test(process.argv[1]||'')) return;
const h=(o)=>crypto.createHash('sha1').update(String(JSON.stringify(o,(k,v)=>v instanceof Map?{M:[...v.entries()]}:v))).digest('hex').slice(0,10);
const _l=Module._load;
Module._load=function(req,parent,isMain){const m=_l.apply(this,arguments); try{ const f=Module._resolveFilename(req,parent); if(f===V2F&&m.tickWorldV2&&!m.__dh){ m.__dh=1; const t0=m.tickWorldV2;
 m.tickWorldV2=function(w){ fs.appendFileSync(OUT,JSON.stringify({k:'full',d:w.day,pre:snap(w)})+'\n'); return t0.apply(this,arguments);}; const p0=m.tickWorldV2Parts; if(p0) m.tickWorldV2Parts=function(w){ fs.appendFileSync(OUT,JSON.stringify({k:'parts',d:w.day,pre:snap(w)})+'\n'); return p0.apply(this,arguments);}; } }catch(e){} return m;};
function snap(w,tag){ const L=w._t1625||{}; const vs=(w.villages||[]).filter(v=>v&&!v._xz);
 const cars=(w.caravans||[]).map(c=>({id:c.id,f:c.from&&c.from.name,t:c.to&&c.to.name,st:c.state||c.phase,cg:c.cargo||c.goods,S:c._t1625S&&[c._t1625S.name,c._t1625S.day],K:c._t1625K&&[...c._t1625K.values()].map(s=>[s.name,s.day]),B:c._t1625B&&[...c._t1625B.values()].map(s=>[s.name,s.day])}));
 const v2=vs.find(v=>v.name==='어촌2');
 return { vord:h(vs.map(v=>v.name)), today:h(L.today), know:h(L.know), knowSorted:h([...(L.know||new Map()).entries()].map(([a,r])=>[a,[...r.entries()].sort()]).sort()), stat:h(L.stat), R:L.R, nb:h(L.nb), kc:L.kc?L.kc.day:null, cars:h(cars), ncar:cars.length, st:h(vs.map(v=>[v.name,v.storage])), tr:h(vs.map(v=>[v.name,v.treasury,v.gold])), pop:vs.reduce((a,v)=>a+((v.npcs&&v.npcs.length)||0),0), e2:v2&&h([v2.storage,v2.treasury,v2.gold]) };}
