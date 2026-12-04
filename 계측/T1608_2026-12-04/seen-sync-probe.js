'use strict';
const assert=require('assert'),path=require('path'),H=require('../../scripts/test-t1587-midday-resume');
function run(cold){
 const M=H.loadV(null,null),T=H.world(M),v=T.vils[0];
 H.quiet(()=>{for(const q of T.vils)for(const n of q.econ.npcs)T.H.spawnOneNpc(q);for(const q of T.vils)T.H.syncVillagePop(q,Infinity);});
 assert(v._bxSeen);const before={...v._bxSeen};if(cold)delete v._bxSeen;
 for(const p of T.players.values())p.inventory={seed_berry:1};
 const victim=v.econ.npcs.splice(1,1)[0];v.econ._deadTot=(v.econ._deadTot||0)+1;v.econ._natDeadTot=(v.econ._natDeadTot||0)+1;
 const beforeSync={seen:v._bxSeen?{...v._bxSeen}:null,pids:v.npcPids.slice(),population:v.econ.npcs.length,dead:v.econ._deadTot};
 H.quiet(()=>T.H.syncVillagePop(v,2));
 return {cold,flags:{meal:M.econ.T1197_MEAL_BODY,birth:M.econ.T1198_BIRTH_BODY},before,beforeSync,afterSeen:v._bxSeen,pids:v.npcPids,exits:[...T.H.state.bodyExits].map(([pid,r])=>({pid,k:r.k,cat:r.cat,untilDay:r.untilDay})),bodies:[...T.players].filter(([pid])=>+pid.slice(1)<=6).map(([pid,p])=>({pid,hp:p.hp,isDown:p.isDown||false,exit:p._bxExit,inventory:p.inventory}))};
}
function queue(cold){
 const M=H.loadV(null,null),T=H.world(M),v=T.vils[0];H.quiet(()=>{for(const q of T.vils)for(const n of q.econ.npcs)T.H.spawnOneNpc(q);for(const q of T.vils)T.H.syncVillagePop(q,Infinity);});
 for(const p of T.players.values())p.inventory={seed_berry:1};v.econ.npcs.splice(0,3);T.H.noteBodyExit(v,'old',3);H.quiet(()=>T.H.syncVillagePop(v,1));
 const remaining=JSON.parse(JSON.stringify(v._bxQ));T.H.state._t1340Shut=true;const saved=M.V.__labProbe._t740Probe.pack(v);T.H.state._t1340Shut=false;
 if(cold)delete v._bxQ;H.quiet(()=>T.H.syncVillagePop(v,1));
 return {cold,remaining,savedHasBodyExitBook:!!saved.bodyExit,pids:v.npcPids.slice(),exits:[...T.H.state.bodyExits].map(([pid,r])=>({pid,k:r.k,cat:r.cat}))};
}
console.log(JSON.stringify({warm:run(false),cold:run(true),queuedWarm:queue(false),queuedCold:queue(true)},null,2));
