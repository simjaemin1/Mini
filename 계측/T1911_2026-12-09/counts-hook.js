'use strict';
if(process.env.T577_OUT){
 const fs=require('fs'),path=require('path'),root=process.env.T1911_ROOT||path.resolve(__dirname,'../..'),E=require(root+'/server/events'),mk=E.createLedger,days=[];
 E.createLedger=function(...a){const L=mk.apply(this,a),scan=L.scanDay;L.scanDay=function(w,d,...rest){
  const S=require(root+'/server/villages').__t740(),villages=w.villages.map(e=>{const v=S.villages.find(v=>v.econ===e),physical=new Set();let rows=0;
   S.db.eachVillageCell(v.dbId,'farm',(x,y,type)=>{if(type==='dryfield'){physical.add(x+','+y);rows++;}});
   const onlySet=[...v._drySet].filter(k=>!physical.has(k)),onlyPhysical=[...physical].filter(k=>!v._drySet.has(k));
   return{name:e.name,pop:v.pop,econ:e.npcs.length,roster:e.npcs.map(n=>n.id??n.pid).length,bodies:v.npcPids.length,dryN:v._dryN,drySet:v._drySet.size,physicalDry:physical.size,persistedDryRows:rows,onlySet,onlyPhysical};
  });days.push({d,villages});return scan.call(this,w,d,...rest);
 };return L;};
 process.on('exit',()=>fs.writeFileSync(process.env.T577_OUT+'.counts.json',JSON.stringify({actualDayMs:require(root+'/server/villages').__t740()?.dayMs,actualChildFlag:process.env.T1704_CLEAR_ONCE??'unset',sourceRoot:root,actualChildCap:process.env.VILLAGE_NPC_CAP??'unset',days})));
}
