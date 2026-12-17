const Module=require('module'),fs=require('fs');
const V2F='/home/user/bg/sim/economy-sim-v2.js', V1F='/home/user/bg/sim/economy-sim.js'; const OUT=process.env.DH_OUT; if(!OUT||!/zone\.js$/.test(process.argv[1]||'')) return;
const _l=Module._load;
Module._load=function(req,parent,isMain){const m=_l.apply(this,arguments); try{ const f=Module._resolveFilename(req,parent); if(f===V2F&&!m.__rg){ m.__rg=1; const p0=m.tickWorldV2Parts; m.tickWorldV2Parts=function(w){ if(w.day>=95){ let r=null; try{ r=require(V1F).rngState(); }catch(e){ r=String(e); } fs.appendFileSync(OUT,JSON.stringify({d:w.day,r,cid:w._caravanIdCounter})+'\n'); } return p0.apply(this,arguments);}; } }catch(e){} return m;};
