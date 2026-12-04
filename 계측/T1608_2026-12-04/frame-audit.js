'use strict';
if(!process.env.T577_SEED||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
const fs=require('fs'),path=require('path'),Module=require('module'),crypto=require('crypto');
const log=process.env.T1608_AUDIT;if(!log)return;let V,first=true,frames=0,bad=0;
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function snap(stage,full=false){const S=V?.__t740();if(!S?.ready)return;let issues=[];
 for(const v of S.villages){if(v.pop!==v.econ.npcs.length)issues.push([v.dbId,'pop',v.pop,v.econ.npcs.length]);if(v._drySet instanceof Set&&v._dryN!==v._drySet.size)issues.push([v.dbId,'_dryN',v._dryN,v._drySet.size]);}
 bad+=issues.length;
 const o={stage,resumed:process.env.T577_RESUMED==='1',frames,day:S.world.day,issues,bad};
 if(full){o.playerOrder=[...S.deps.players.keys()];o.npcOrder=[...S.deps.npcs];o.rosters=S.villages.map(v=>({id:v.dbId,pop:v.pop,dryN:v._dryN,dry:v._drySet?.size,pids:v.npcPids}));o.sites=S.villages.filter(v=>v._site).map(v=>({id:v.dbId,dbId:v._site.bo?.dbId,boId:v._site.bo?.id,cx:v._site.cx,cy:v._site.cy,stage:v._site.stage}));}
 if(stage!=='frame'||issues.length)fs.appendFileSync(log,JSON.stringify(o)+'\n');
}
const load=Module._load;let installed=false;
Module._load=function(){const ex=load.apply(this,arguments);if(!installed&&ex&&typeof ex.onGameTick==='function'&&typeof ex.__t740==='function'){installed=true;V=ex;const tick=ex.onGameTick;ex.onGameTick=function(){if(first&&V.__t740()?.ready){first=false;snap('boot',true);}const r=tick.apply(this,arguments);frames++;snap('frame');return r;};}return ex;};
process.on('SIGTERM',()=>snap('pre-shutdown',true));process.on('exit',()=>snap('exit',true));
