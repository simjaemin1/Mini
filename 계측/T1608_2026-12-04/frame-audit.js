'use strict';
if(!process.env.T577_SEED||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
const fs=require('fs'),path=require('path'),Module=require('module'),crypto=require('crypto');
const log=process.env.T1608_AUDIT;if(!log)return;let V,first=true,frames=0,bad=0;
// Keep the already-committed checkpoint (including observer state/phase) before
// this child restores it. This is a read-only branch source, never a live DB.
if(process.env.T577_RESUMED==='1'&&process.env.T1608_KEEP_CHECKPOINT!=='0')try{
 const D=path.dirname(log),ck=path.join(D,'ck'),day=fs.readFileSync(path.join(ck,'day'),'utf8').trim(),to=path.join(D,'checkpoint-'+day);
 if(!fs.existsSync(to))fs.cpSync(ck,to,{recursive:true});
}catch(e){fs.appendFileSync(log,JSON.stringify({checkpointError:String(e.message)})+'\n');}
let lastAuditDay=-1;
function sites(S){return S.villages.filter(v=>v._site).map(v=>({id:v.dbId,cx:v._site.cx,cy:v._site.cy,stage:v._site.stage,bo:v._site.bo}));}
function counts(S){return {bandits:[...S.deps.players.values()].filter(p=>p.simJob==='bandit').length,caravans:S.caravanBodies?.size||0,warBodies:S.warBodies?.size||0};}

const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function snap(stage,full=false){const S=V?.__t740();if(!S?.ready)return;let issues=[];
 for(const v of S.villages){if(v.pop!==v.econ.npcs.length)issues.push([v.dbId,'pop',v.pop,v.econ.npcs.length]);if(v._drySet instanceof Set&&v._dryN!==v._drySet.size)issues.push([v.dbId,'_dryN',v._dryN,v._drySet.size]);}
 bad+=issues.length;
 const o={stage,resumed:process.env.T577_RESUMED==='1',frames,day:S.world.day,issues,bad};
 if(full){o.bodyGraph=[...S.deps.players.values()].filter(p=>p.isNpc).map(p=>({pid:p.pid,vil:p.simVillageId,econ:p._econId,job:p.simJob,x:p.x,y:p.y,hp:p.hp,inventory:p.inventory,sh:p._sh,hd:p._hd}));Object.assign(o,counts(S));o.siteObjects=sites(S);o.playerOrder=[...S.deps.players.keys()];o.npcOrder=[...S.deps.npcs];o.rosters=S.villages.map(v=>({id:v.dbId,pop:v.pop,dryN:v._dryN,dry:v._drySet?.size,pids:v.npcPids}));o.sites=S.villages.filter(v=>v._site).map(v=>({id:v.dbId,dbId:v._site.bo?.dbId,boId:v._site.bo?.id,cx:v._site.cx,cy:v._site.cy,stage:v._site.stage}));}
 if(stage!=='frame'||issues.length)fs.appendFileSync(log,JSON.stringify(o)+'\n');
}
const load=Module._load;let installed=false;
Module._load=function(){const ex=load.apply(this,arguments);if(!installed&&ex&&typeof ex.onGameTick==='function'&&typeof ex.__t740==='function'){installed=true;V=ex;const tick=ex.onGameTick;ex.onGameTick=function(){if(first&&V.__t740()?.ready){first=false;snap('boot',true);}const r=tick.apply(this,arguments);frames++;snap('frame');const S=V.__t740();if(S?.ready&&S.world.day!==lastAuditDay){lastAuditDay=S.world.day;fs.appendFileSync(log,JSON.stringify({stage:'site-day',day:S.world.day,...counts(S),sites:sites(S)})+'\n');}return r;};}return ex;};
process.on('SIGTERM',()=>snap('pre-shutdown',true));process.on('exit',()=>snap('exit',true));
