const Module=require('module'),fs=require('fs');
const V2F='/home/user/bg/sim/economy-sim-v2.js'; const OUT=process.env.DH_OUT; if(!OUT||!/zone\.js$/.test(process.argv[1]||'')) return;
const DAYS=new Set([120,160,191]);
const ser=(root)=>{ const seen=new WeakMap(); let n=0; const villages=new Set((root.w.villages||[])); 
 const rep=function(k,v){ if(v&&typeof v==='object'){ if(villages.has(v)&&this!==root.w.villages&&k!=='') return '@V:'+v.name; if(v instanceof Map) return {$M:[...v.entries()]}; if(v instanceof Set) return {$S:[...v]}; if(seen.has(v)) return '@seen'; seen.set(v,1);} if(typeof v==='function') return '@fn'; if(typeof v==='number'&&!Number.isFinite(v)) return '@'+String(v); return v; };
 return JSON.stringify(root.x,rep); };
const _l=Module._load;
Module._load=function(req,parent,isMain){const m=_l.apply(this,arguments); try{ const f=Module._resolveFilename(req,parent); if(f===V2F&&!m.__dd){ m.__dd=1; const p0=m.tickWorldV2Parts; if(p0) m.tickWorldV2Parts=function(w){ if(DAYS.has(w.day)&&!fs.existsSync(OUT+'.'+w.day)){ try{ const cars=(w.caravans||[]); const vs=(w.villages||[]).filter(v=>v&&!v._xz).map(v=>{const o={};for(const k of Object.keys(v)){ if(k==='_world') continue; o[k]=v[k];} return o;});
   const wk={}; for(const k of Object.keys(w)){ if(k==='villages'||k==='caravans'||k==='_t1625') continue; const t=typeof w[k]; if(t!=='function') wk[k]=w[k]; }
   fs.writeFileSync(OUT+'.'+w.day, ser({w, x:{cars, vs, wk}})); }catch(e){ fs.writeFileSync(OUT+'.'+w.day+'.err', String(e.stack)); } } return p0.apply(this,arguments);}; } }catch(e){} return m;};
