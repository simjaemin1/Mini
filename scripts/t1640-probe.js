'use strict';
// Read-only experiment preload; product source files remain unchanged.
const fs=require('fs'),path=require('path'),Module=require('module');
if(!process.env.T1640_OUT||!/server[\\/]zone\.js$/.test(process.argv[1]||''))return;
const ROOT=path.resolve(__dirname,'..'),OUT=process.env.T1640_OUT;
const targets=new Set(['농촌14','임업5','광산1']);
let state,day=-1,err=0;const daily=new Map(), totals={};
function row(v){const n=v.name;if(!daily.has(n))daily.set(n,{name:n,assigned:new Set(),arrived:new Set(),worked:new Set(),acts:{},attempts:{},labels:{},heldKg:0,deliveredKg:0,chosen:0,noChoice:0,lifeCalls:0});return daily.get(n);}
const G=global.__T1640={
 task(v,p,k,d,f){let r;if(targets.has(v.name))r=row(v);const ok=f();if(r){const tag=p?String(p._lifeAct||'none'):'headless';r.attempts[tag]=(r.attempts[tag]||0)+1;if(p){r.arrived.add(p.pid);if(ok){r.worked.add(p.pid);r.acts[tag]=(r.acts[tag]||0)+1;}}}return ok;},
 next(v,p,d,f){const k=f();if(targets.has(v.name)){const r=row(v);if(k){r.assigned.add(p.pid);r.chosen++;}else r.noChoice++;}return k;},
 hold(p,it,f){const result=f();const v=state&&state.byDbId.get(p.simVillageId);if(v&&targets.has(v.name))row(v).heldKg+=it.u*require('../server/weights').kgOfOrDefault(it.c);return result;},
 deliver(v,p,why,f){const before={...(p&&p._t368H||{})},inv={...(p&&p.inventory||{})};const result=f();if(targets.has(v.name)){let kg=0;for(const c in before)kg+=Math.min(before[c]||0,inv[c]||0)*require('../server/weights').kgOfOrDefault(c);row(v).deliveredKg+=kg;}return result;},
 econ(v,d,dp,fp,imp){if(!targets.has(v.name))return;const r=row(v);r.flow={day:d,production:{...dp},foodProd:fp,importEMA:imp,tradeImported:v.tradeStats&&v.tradeStats.foodImported||0,foodStock:require('../sim/economy-sim').totalFoodEquivalent(v),counts:{...v.counts},cap:require('../sim/economy-sim').jobCapacity(v),fd:v._fdDeadTot||0,pop:v.npcs.length,farmCredit:v._t368FoodTot||0,farmUnits:v._t368CredTot||0,huntGot:v._t1195Got||0};},
 get err(){return err;}
};
let _taskOf;
function emit(d){if(!state)return;for(const v of state.villages||[]){if(!targets.has(v.name))continue;const r=row(v),ps=state.deps.players;const farmers=(v.npcPids||[]).map(id=>ps.get(id)).filter(p=>p&&p.simJob==='farmer');const e=v.econ;const out={...r,day:d,assigned:r.assigned.size,arrived:r.arrived.size,worked:r.worked.size,bodies:farmers.length,econFarmers:(e.npcs||[]).filter(n=>n.currentJob==='farmer').length,farmCells:v._farmSet&&v._farmSet.size,crops:v._crop&&v._crop.size,carryKg:farmers.reduce((s,p)=>s+Object.entries(p._t368H||{}).reduce((s,[c,u])=>s+u*require('../server/weights').kgOfOrDefault(c),0),0)};fs.appendFileSync(OUT,JSON.stringify(out)+'\n');}daily.clear();}
const comp=Module.prototype._compile;
Module.prototype._compile=function(src,file){
 if(file===path.join(ROOT,'server/villages.js')){
 src+=`\n;global.__T1640.bindState=function(){return state;};global.__T1640.cap=NPC_CAP_PER_VILLAGE;global.__T1640.taskOf=(v,k,d)=>{const e=v._crop.get(k);return e?cropTaskOf(e,!v._drySet.has(k),d):2;};
 const _t1640task=_lifeDoTask;_lifeDoTask=function(v,p,k,d){return global.__T1640.task(v,p,k,d,()=>_t1640task(v,p,k,d));};
 const _t1640next=_lifeNextFarmCell;_lifeNextFarmCell=function(v,p,d){return global.__T1640.next(v,p,d,()=>_t1640next(v,p,d));};
 const _t1640hold=_t368Hold;_t368Hold=function(p,it){return global.__T1640.hold(p,it,()=>_t1640hold(p,it));};
 const _t1640deliver=_t368Deliver;_t368Deliver=function(v,p,w){return global.__T1640.deliver(v,p,w,()=>_t1640deliver(v,p,w));};`;
 }
 if(file===path.join(ROOT,'sim/economy-sim.js')){const needle='  v._prodKema = v._prodKema';if(src.split(needle).length!==2)throw Error('econ marker');src=src.replace(needle,'  global.__T1640.econ(v,day,dailyProduction,dailyFoodProd,dailyImport);\n'+needle);}
 const result=comp.call(this,src,file);
 if(file===path.join(ROOT,'server/villages.js')){state=G.bindState();_taskOf=G.taskOf;const tick=this.exports.onGameTick;this.exports.onGameTick=function(){const out=tick.apply(this,arguments);const d=state.world&&state.world.day;if(state.ready&&d!==day){if(day>=0)emit(day);day=d;}return out;};const life=this.exports.npcLifeTick;this.exports.npcLifeTick=function(p,now){const out=life.apply(this,arguments);if(p.simJob==='farmer'){const v=state.byDbId.get(p.simVillageId);if(v&&targets.has(v.name)){const r=row(v);r.lifeCalls++;const label=p._lifeAct||'none';r.labels[label]=(r.labels[label]||0)+1;}}return out;};}
 return result;
};
process.on('exit',()=>{emit(day);fs.writeFileSync(OUT+'.meta.json',JSON.stringify({cap:String(G.cap),childEnvCap:process.env.VILLAGE_NPC_CAP??null,day,err,cpu:process.cpuUsage()}));});
