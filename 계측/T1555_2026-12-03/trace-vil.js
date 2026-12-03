'use strict';
const path=require('path'),fs=require('fs'),Module=require('module');
const OUT=process.env.TR_OUT, VIL=(process.env.TR_VIL||'농촌10').split(',');
const rows=[];
globalThis.__tr=function(v,day,fe){ if(!VIL.includes(v.name))return; const N=v.npcs.length; const dd=v._dpDebug||{};
 rows.push([v.name,day,N,+(fe/Math.max(N,1)).toFixed(2),v._t1555H!=null?+v._t1555H.toFixed(2):null,dd.K,dd.logi,dd.happy,dd.dP,dd.gated?1:0,v.housing!=null?+(+v.housing).toFixed(1):null,(v.counts&&v.counts.farmer)||0]); };
const SIM=path.join('sim','economy-sim.js'); const _c=Module.prototype._compile;
Module.prototype._compile=function(c,f){ if(f.endsWith(SIM)){const A='  const N_pop = v.npcs.length;\n'; if(c.split(A).length===2)c=c.replace(A,'  globalThis.__tr&&globalThis.__tr(v,day,totalFoodEquivalent(v));\n'+A); else console.error('TRACE 자리 없음');} return _c.call(this,c,f);};
process.on('exit',()=>{fs.writeFileSync(OUT,JSON.stringify(rows));});
