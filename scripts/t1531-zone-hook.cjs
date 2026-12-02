'use strict';
// Explicit native input fixture / live-object observer, never a natural world.
if (!process.env.T1531_ZONE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1]||'')) return;
const fs=require('fs'),path=require('path'),Module=require('module'),zlib=require('zlib'),util=require('util');
const out=process.env.T1531_ZONE_OUT;fs.mkdirSync(out,{recursive:true});
const root=path.join(__dirname,'..'),db=require('../server/zone-local-db');
const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data));
let fixtureInput=false,spawnCalls=0,H=null,st=null,bandits=null,initialized=false,finished=false,firstSafe=false;
const get=db.getBanditState;
db.getBanditState=function(zone) {
 if(!fixtureInput)return get.apply(this,arguments);
 return {day:0,data:JSON.stringify({seq:17,denSeq:4,dens:[{id:1,cx:500,cy:500}],gangs:[15,16].map(id=>({id,camp:{cx:500+id,cy:500},n:4,born:0,food:150,zero:0,home:'T1531 explicit input',why:'native checkpoint fixture',lootN:0,lastLoot:0})),stats:{}})};
};
function live() {
 const bh=require('../server/villages').banditHost();
 return {day:st.world.day,players:[...st.deps.players.keys()],npcs:[...st.deps.npcs],actorPose:[...st.deps.players].map(([id,p])=>[id,p.x,p.y,p.hp,p.maxHp,p.name,p.simJob]),next:st.deps.t1372Pid.get(),rng:st.econ.rngState(),ready:bandits.t1544Ready(),registry:bandits.t1039(),
  bodies:[...st.deps.players].filter(([,p])=>p.simJob==='bandit').map(([id,p])=>({id,x:p.x,y:p.y,hp:p.hp,group:p._bdtGid})),
  aliases:bandits.gangs().map(g=>{const P=g._t1079,C=P&&bh.t1079Find(g.camp,g.id);return{id:g.id,pile:P&&P.pile.id,canonical:!!(P&&C&&P.pile===C.pile),foodGetter:typeof (Object.getOwnPropertyDescriptor(g,'food')||{}).get==='function',food:P&&g.food===P.pile.data.food,armsProxy:!!P&&util.types.isProxy(g.arms),arms:P&&Object.keys(g.arms).every(k=>g.arms[k]===P.pile.data[k])};})};
}
const load=Module._load;let vHooked=false,bHooked=false;
Module._load=function(request,parent,isMain) {
 const value=load.apply(this,arguments);let file;try{file=Module._resolveFilename(request,parent);}catch(_){return value;}
 if(file===path.join(root,'server/bandits.js')&&!bHooked&&value.t1544Finish) {
  bHooked=true;bandits=value;const finish=value.t1544Finish;
  value.t1544Finish=function(...args){
   const V=require('../server/villages');H=V.__p3Bind({});st=H.state;
   const before={spawnCalls,next:st.deps.t1372Pid.get(),rng:st.econ.rngState(),players:st.deps.players.size};
   const r=finish.apply(this,args);finished=true;
   const after={spawnCalls,next:st.deps.t1372Pid.get(),rng:st.econ.rngState(),players:st.deps.players.size};
   write('finish-'+st.world.day+'-'+process.pid+'.json',{restored:r,before,after,ready:value.t1544Ready()});return r;
  };
 }
 if(file===path.join(root,'server/villages.js')&&!vHooked&&value.init) {
  vHooked=true;const init=value.init;
  value.init=function(...args) {
   const spawn=args[0].spawnNpc;args[0].spawnNpc=function(...xs){spawnCalls++;return spawn.apply(this,xs);};
   const r=init.apply(this,args);H=value.__p3Bind({});st=H.state;
   if(st.ready&&st.world.day===0&&process.env.T1531_ZONE_FIXTURE==='1'&&!st.war.WARS.length) {
    let pair=null,dist=Infinity;
    for(const a of st.villages)for(const d of st.villages) {if(a===d||a.econ.npcs.length<12||d.econ.npcs.length<8)continue;const z=Math.hypot(a.ccx-d.ccx,a.ccy-d.ccy);if(z<dist){pair=[a,d];dist=z;}}
    if(!pair)throw Error('T1531 native fixture: no viable input pair');
    for(const v of pair){v.econ.storage.food=10000;v.econ.storage.weapon=100;v.econ.storage.armor=50;v.econ.storage.stone=1000;v.econ.counts={};for(let i=0;i<v.econ.npcs.length;i++){const n=v.econ.npcs[i],job=v===pair[0]?(i%2?'hunter':'warrior'):(i<2?'hunter':'farmer');n.currentJob=job;v.econ.counts[job]=(v.econ.counts[job]||0)+1;}}
    pair[1]._defPolicy='respond';if(!st.war.warMobilize(pair[0],pair[1],'feud',dist,st.world.day))throw Error('T1531 native input mobilization refused');st.war.WARS[st.war.WARS.length-1]._opPolicy='assault';
   }
   return r;
  };
  const tick=value.onGameTick;value.onGameTick=function(...args){const r=tick.apply(this,args);if(initialized&&!firstSafe&&!st.tickJobs&&!st._t731){firstSafe=true;write('first-safe-'+st.world.day+'-'+process.pid+'.json',live());}return r;};
 }
 if(file===path.join(root,'server/zone.js')&&isMain) {
  if(!finished)throw Error('T1531 observer missed zone finalization');
  H=require('../server/villages').__p3Bind({});st=H.state;bandits=require('../server/bandits');
  if(st.world.day===0&&process.env.T1531_ZONE_FIXTURE==='1') {
   // Create the explicitly labelled input through native Bandits.init after all
   // canonical building bindings exist; ordinary legacy boot is not patched.
   bandits._t1039Probe.reset();fixtureInput=true;try{bandits.init();}finally{fixtureInput=false;}
   for(const g of bandits.gangs())g.n=5; // Historical shape: ledger ten, eight embodied.
  }
  initialized=true;write('post-boot-'+st.world.day+'-'+process.pid+'.json',live());
  const snapshot=H._warSnapPack();if(snapshot)fs.writeFileSync(path.join(out,'post-boot-'+st.world.day+'-'+process.pid+'.json.gz'),zlib.gzipSync(JSON.stringify(snapshot)));
  const save=db.saveVillagesAndMeta;db.saveVillagesAndMeta=function(rows,zone,meta,day){const r=save.apply(this,arguments),m=JSON.parse(meta);if(m.t1517WarSnap){fs.writeFileSync(path.join(out,'saved-'+day+'-'+process.pid+'.json.gz'),zlib.gzipSync(JSON.stringify(m.t1517WarSnap)));write('saved-'+day+'-'+process.pid+'-live.json',live());}return r;};
 }
 return value;
};
