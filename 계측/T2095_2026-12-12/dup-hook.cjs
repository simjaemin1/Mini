const Module=require('module'),fs=require('fs');
const V2F='/home/user/bg/sim/economy-sim-v2.js'; const OUT=process.env.DH_OUT; if(!OUT||!/zone\.js$/.test(process.argv[1]||'')) return;
const R={days:[],dup:{},ex:[]};
function chk(w,tag){ const L=w._t1625; if(!L) return; const P=new Map(); const see=(s,where)=>{ if(!s) return; const k=s.name+'|'+s.day; const o=P.get(k); if(!o) P.set(k,{s,where}); else if(o.s!==s){ const same=JSON.stringify(o.s)===JSON.stringify(s); const kk=tag+':'+o.where+'~'+where+(same?':same':':DIFF'); R.dup[kk]=(R.dup[kk]||0)+1; if(!same&&R.ex.length<6) R.ex.push({d:w.day,k,a:o.s,b:s,wa:o.where,wb:where}); } };
 for(const s of (L.today||new Map()).values()) see(s,'today'); for(const s of (L.snap0||new Map()).values()) see(s,'snap0'); for(const r of L.know.values()) for(const s of r.values()) see(s,'know');
 for(const c of w.caravans||[]){ see(c._t1625S,'carS'); if(c._t1625K) for(const s of c._t1625K.values()) see(s,'carK'); if(c._t1625B) for(const s of c._t1625B.values()) see(s,'carB'); } }
const _l=Module._load;
Module._load=function(req,parent,isMain){const m=_l.apply(this,arguments); try{ const f=Module._resolveFilename(req,parent); if(f===V2F&&!m.__dp){ m.__dp=1; const p0=m.tickWorldV2Parts; m.tickWorldV2Parts=function(w){ if(w.day%5===0){ R.days.push(w.day); chk(w,'head'); fs.writeFileSync(OUT,JSON.stringify(R)); } return p0.apply(this,arguments);}; } }catch(e){} return m;};
