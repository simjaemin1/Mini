// Draft fixture proposal; no product mutation. Promoted after diagnostic evidence.
const H = require('../../scripts/test-t1587-midday-resume');
const M=H.loadV(null,null), T=H.world(M);
for(const v of T.vils) for(const n of v.econ.npcs) T.H.spawnOneNpc(v);
const from=T.vils[0],to=T.vils[1],pid=from.npcPids.shift(),person=from.econ.npcs.shift();
to.econ.npcs.push(person);T.H.state.bodyExits.set(pid,{pid,t765:1});
if(!T.H._t765Join(pid,to,person)) throw Error('real join failed');
console.log(H.pidsOf(T));
T.H.state._t1340Shut=true;
const saved=T.vils.map(v=>T.H.serializeEcon(v.econ));
const M1=H.loadV(null,null),econs=saved.map(s=>M1.V.__p3Bind({}).restoreEcon(s,M1.econ)),T1=H.world(M1,econs);
H.quiet(()=>M1.V.__h1587.boot());
console.log(H.pidsOf(T1));
