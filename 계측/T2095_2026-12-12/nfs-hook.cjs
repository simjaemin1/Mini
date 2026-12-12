const Module=require('module'),fs=require('fs');
const V2F='/home/user/bg/sim/economy-sim-v2.js'; const OUT=process.env.DH_OUT; if(!OUT||!/zone\.js$/.test(process.argv[1]||'')) return;
const R={days:[],bad:{}};
const scan=(o,p,seen)=>{ if(o==null) return; if(typeof o==='number'){ if(!Number.isFinite(o)||Object.is(o,-0)){const k=p+':'+String(Object.is(o,-0)?'-0':o); R.bad[k]=(R.bad[k]||0)+1;} return;} if(typeof o!=='object'||seen.has(o)) return; seen.add(o);
  if(o instanceof Map){ for(const [k,v] of o) scan(v,p+'.M',seen); return;} for(const k in o){ if(o[k]===undefined){const kk=(p+'.'+k+'=undef'); R.bad[kk]=(R.bad[kk]||0)+1;} scan(o[k],p+'.'+(/^\d+$/.test(k)?'#':k),seen);} };
const _l=Module._load;
Module._load=function(req,parent,isMain){const m=_l.apply(this,arguments); try{ const f=Module._resolveFilename(req,parent); if(f===V2F&&!m.__nf){ m.__nf=1; const p0=m.tickWorldV2Parts; m.tickWorldV2Parts=function(w){ if(w.day%10===0&&w._t1625){ R.days.push(w.day); const seen=new Set(); const L=w._t1625; scan({today:L.today,know:L.know,snap0:L.snap0,stat:L.stat},'L',seen); for(const c of w.caravans||[]) scan({S:c._t1625S,K:c._t1625K,B:c._t1625B},'car',seen); fs.writeFileSync(OUT,JSON.stringify(R)); } return p0.apply(this,arguments);}; } }catch(e){} return m;};
