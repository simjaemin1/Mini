'use strict';
// Pure scalar reads. Reuse the production now argument; never draw or restamp.
if(!process.env.T577_SEED||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
const fs=require('fs'),path=require('path'),Module=require('module');
const out=path.join(path.dirname(process.env.T1608_AUDIT),'near-valid.jsonl');
let V,first=true,lastNow=null,lastDay=-1,fightSeen=false;
const value=(o,k)=>o&&Object.getOwnPropertyDescriptor(o,k)?.value;
function snap(stage){
 const S=V?.__t740();if(!S?.ready)return;
 const rows=[];
 for(const v of S.villages)for(const kind of ['_t719N','_t427R']){const N=value(v,kind);if(!(N instanceof Map))continue;
  for(const [key,e]of N){const s=value(e,'S'),ax=value(s,'ax'),ay=value(s,'ay');if(!Number.isFinite(ax)||!Number.isFinite(ay))continue;
   const stamp=value(e,'stamp'),current=S.deps.collGenAround(ax,ay),pre=value(e,'pre'),ps=value(pre,'S');
   rows.push({kind,v:v.dbId,key,stamp,current,valid:stamp===current,ax,ay,done:value(s,'done'),pre:pre?{stamp:value(pre,'stamp'),current:S.deps.collGenAround(value(ps,'ax'),value(ps,'ay')),ax:value(ps,'ax'),ay:value(ps,'ay'),done:value(ps,'done')}:null});
  }
 }
 fs.appendFileSync(out,JSON.stringify({stage,at:lastNow,day:S.world.day,resumed:process.env.T577_RESUMED==='1',rows})+'\n');
}
const load=Module._load;let installed=false;
Module._load=function(){const ex=load.apply(this,arguments);if(!installed&&ex?.onGameTick&&ex?.__t740){installed=true;V=ex;const tick=ex.onGameTick;ex.onGameTick=function(now){lastNow=now;const boot=first&&V.__t740()?.ready;if(boot){first=false;snap('boot-before');}const r=tick.apply(this,arguments);if(boot)snap('boot-after');const S=V.__t740();if(!fightSeen&&S?.warBodies&&[...S.warBodies.values()].some(b=>b.fight)){fightSeen=true;snap('fight-first');const at=now;process.nextTick(()=>{if(lastNow===at)snap('fight-frame-end');});}if(S?.ready&&!S.tickJobs&&!S._t731&&S.world.day!==lastDay&&[40,41,45,46,60,66].includes(S.world.day)){lastDay=S.world.day;snap('idle-day');}return r;};}return ex;};
process.on('SIGTERM',()=>snap('sigterm'));
