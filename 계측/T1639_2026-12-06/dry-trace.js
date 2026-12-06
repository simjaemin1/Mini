'use strict';
// Read-only observer: native Set operations and the published diagnostic counter.
if (process.env.T577_OUT) {
 const fs=require('fs'),path=require('path'),Module=require('module');
 const root=path.resolve(__dirname,'../..'),events=[],days=[],watched=new WeakSet();let V,tick=0;
 const st=()=>V&&V.__t740(),day=()=>st()&&st().world&&st().world.day;
 const emit=o=>events.push({tick,day:day(),...o});
 const stack=()=>new Error().stack.split('\n').slice(2).join('\n');
 function install(){const S=st();if(!S||!S.villages)return;for(const v of S.villages){
  if(v.name!=='광산1'||watched.has(v)||!(v._drySet instanceof Set))continue;
  watched.add(v);emit({kind:'install',name:v.name,N:v._dryN,keys:[...v._drySet],cap:process.env.VILLAGE_NPC_CAP??'unset'});
  for(const field of ['_drySet','_farmSet']) {const set=v[field];for(const op of ['add','delete','clear'])Object.defineProperty(set,op,{configurable:true,writable:true,value:function(...args){const before=this.size,had=this.has(args[0]),call=stack(),r=Set.prototype[op].apply(this,args);emit({kind:'set',field,op,args,before,after:this.size,had,N:v._dryN,call});return r;}});}
  let n=v._dryN;Object.defineProperty(v,'_dryN',{configurable:true,enumerable:true,get:()=>n,set:x=>{if(x!==n)emit({kind:'counter',before:n,after:x,size:v._drySet.size,call:stack()});n=x;}});
 }}
 const compile=Module.prototype._compile;Module.prototype._compile=function(src,file){const r=compile.call(this,src,file);if(file===path.join(root,'server/villages.js')){V=this.exports;const f=V.onGameTick;V.onGameTick=function(...a){tick++;install();return f.apply(this,a);};}return r;};
 const E=require(path.join(root,'server/events')),mk=E.createLedger;
 E.createLedger=function(...a){const L=mk.apply(this,a),f=L.scanDay;L.scanDay=function(w,d,...r){install();const S=st(),v=S&&S.villages.find(v=>v.name==='광산1');if(v){const row={day:d,tick,N:v._dryN,size:v._drySet.size};if(d>=31&&d<=34){const all=S.db.getVillageBuildings(v.dbId);row.dbCells=all.filter(b=>b.type==='dryfield').map(b=>({id:b.id,cx:b.cx,cy:b.cy,type:b.type}));row.keys=[...v._drySet];row.farmTypes=all.filter(b=>b.type==='farmland'||b.type==='dryfield').map(b=>[b.cx,b.cy,b.type]);row.live=[];const cm=S.deps&&S.deps.chunkManager;if(cm)for(const c of cm.chunks.values())for(const b of c.buildings.values())if((b.villageId===v.dbId||b.ownerId===`npc_simvil_${v.dbId}`)&&b.type==='farmland')row.live.push({id:b.id,x:b.x,y:b.y,dry:b.data&&b.data.dry});}days.push(row);}return f.call(this,w,d,...r);};return L;};
 process.on('exit',()=>fs.writeFileSync(process.env.T577_OUT+'.dry.json',JSON.stringify({resumed:process.env.T577_RESUMED==='1',events,days})));
}
